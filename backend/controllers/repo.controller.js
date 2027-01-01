import mongoose from "mongoose";
import User from "../models/user.model.js";
import Repo from "../models/repo.model.js";
import { decryptToken, encryptToken } from "../utils/crypto.js";
import { generateRepoSummary } from "../utils/llm.js";
import {
  getCache,
  setCache,
  invalidateUserRepoCaches,
} from "../utils/cache.js";

const ALLOWED_SORT_FIELDS = new Set(["pushedAt", "stars", "name", "createdAt"]);

/**
 * Escape special regex characters in user-supplied strings.
 */
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Exchange stored GitHub refresh token for a new access token and persist both encrypted.
 */
const refreshGithubToken = async (user) => {
  if (!user.githubRefreshToken) {
    throw new ApiError(
      401,
      "GitHub session expired. Please log in with GitHub again."
    );
  }

  const refreshToken = decryptToken(user.githubRefreshToken);

  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  const data = await response.json();

  if (!response.ok || data.error || !data.access_token) {
    throw new ApiError(
      401,
      "GitHub token refresh failed. Please log in with GitHub again."
    );
  }

  user.githubAccessToken = encryptToken(data.access_token);
  if (data.refresh_token) {
    user.githubRefreshToken = encryptToken(data.refresh_token);
  }
  await user.save();

  return data.access_token;
};

/**
 * Call GitHub API with automatic token refresh on 401 and rate-limit handling.
 */
const githubFetch = async (url, tokenState, user) => {
  const makeRequest = (token) =>
    fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "RepoRecall",
      },
    });

  let response = await makeRequest(tokenState.token);

  if (response.status === 401 && !tokenState.hasRefreshed) {
    tokenState.hasRefreshed = true;
    tokenState.token = await refreshGithubToken(user);
    response = await makeRequest(tokenState.token);
  }

  if (response.status === 401) {
    throw new ApiError(
      401,
      "GitHub token is invalid or expired. Please log in with GitHub again."
    );
  }

  const rateRemaining = response.headers.get("x-ratelimit-remaining");
  if (
    response.status === 429 ||
    (response.status === 403 && rateRemaining === "0")
  ) {
    const resetEpoch = response.headers.get("x-ratelimit-reset");
    const resetTime = resetEpoch
      ? new Date(Number(resetEpoch) * 1000).toISOString()
      : "later";
    throw new ApiError(
      429,
      `GitHub API rate limit exceeded. Try again after ${resetTime}.`
    );
  }

  return response;
};

/**
 * Fetch all public repos for the authenticated GitHub user with pagination.
 */
const fetchAllPublicRepos = async (initialToken, user) => {
  const tokenState = { token: initialToken, hasRefreshed: false };
  let page = 1;
  const perPage = 100;
  const allRepos = [];

  while (true) {
    const url = `https://api.github.com/user/repos?visibility=public&affiliation=owner&sort=pushed&per_page=${perPage}&page=${page}`;
    const response = await githubFetch(url, tokenState, user);

    if (!response.ok) {
      throw new ApiError(
        502,
        `GitHub API error (${response.status}): failed to fetch repositories.`
      );
    }

    const repos = await response.json();
    allRepos.push(...repos);

    if (repos.length < perPage) {
      break;
    }
    page += 1;
  }

  return allRepos;
};

/**
 * Fetch decoded README text for a repository; returns empty string if missing.
 */
const fetchRepoReadme = async (githubRepoId, initialToken, user) => {
  const tokenState = { token: initialToken, hasRefreshed: false };
  const url = `https://api.github.com/repositories/${githubRepoId}/readme`;
  const response = await githubFetch(url, tokenState, user);

  if (response.status === 404) {
    return "";
  }

  if (!response.ok) {
    throw new ApiError(
      502,
      `GitHub API error (${response.status}): failed to fetch README.`
    );
  }

  const data = await response.json();
  if (!data?.content) return "";

  if (data.encoding === "base64") {
    return Buffer.from(data.content, "base64").toString("utf8");
  }
  return String(data.content);
};

// POST /api/repos/sync (protected)
export const syncRepos = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "+githubAccessToken +githubRefreshToken"
    );

    if (!user || !user.githubId || !user.githubAccessToken) {
      return res.status(400).json({
        msg: "GitHub account not linked. Please log in with GitHub first.",
      });
    }

    const accessToken = decryptToken(user.githubAccessToken);
    const githubRepos = await fetchAllPublicRepos(accessToken, user);

    if (githubRepos.length === 0) {
      return res.status(200).json({
        msg: "No public repositories found to sync.",
        syncedCount: 0,
        upsertedCount: 0,
        modifiedCount: 0,
      });
    }

    const operations = githubRepos.map((repo) => ({
      updateOne: {
        filter: { user: user._id, githubRepoId: repo.id },
        update: {
          $set: {
            user: user._id,
            githubRepoId: repo.id,
            name: repo.name,
            description: repo.description || "",
            url: repo.html_url,
            language: repo.language || "",
            topics: Array.isArray(repo.topics) ? repo.topics : [],
            stars: repo.stargazers_count || 0,
            pushedAt: repo.pushed_at ? new Date(repo.pushed_at) : null,
          },
        },
        upsert: true,
      },
    }));

    const result = await Repo.bulkWrite(operations, { ordered: false });
    await invalidateUserRepoCaches(user._id);

    return res.status(200).json({
      msg: "Repositories synced successfully",
      syncedCount: githubRepos.length,
      upsertedCount: result.upsertedCount || 0,
      modifiedCount: result.modifiedCount || 0,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return res.status(error.status).json({ msg: error.message });
    }
    console.error("Repo sync error:", error);
    return res.status(500).json({ msg: "Server error during repo sync" });
  }
};

// GET /api/repos (protected)
export const getRepos = async (req, res) => {
  try {
    const {
      search,
      q,
      language,
      saved,
      sort = "-pushedAt",
      order,
      page = "1",
      limit = "10",
    } = req.query;

    const filter = { user: req.user._id };
    const andConditions = [];

    const rawSearch = (search ?? q ?? "").trim();
    if (rawSearch) {
      const regex = new RegExp(escapeRegex(rawSearch), "i");
      andConditions.push({
        $or: [{ name: regex }, { description: regex }, { topics: regex }],
      });
    }

    if (String(saved) === "true") {
      andConditions.push({
        $or: [
          { notes: { $exists: true, $ne: "" } },
          { "tags.0": { $exists: true } },
          { summary: { $exists: true, $ne: "" } },
        ],
      });
    }

    if (andConditions.length === 1) {
      Object.assign(filter, andConditions[0]);
    } else if (andConditions.length > 1) {
      filter.$and = andConditions;
    }

    if (language && String(language).trim()) {
      filter.language = new RegExp(
        `^${escapeRegex(String(language).trim())}$`,
        "i"
      );
    }

    // Parse sorting (supports "-stars" or "stars" + order="asc"|"desc")
    const rawSort = String(sort).trim();
    const isPrefixDesc = rawSort.startsWith("-");
    const field = isPrefixDesc ? rawSort.slice(1) : rawSort;
    const sortField = ALLOWED_SORT_FIELDS.has(field) ? field : "pushedAt";
    const sortDirection =
      order === "asc" ? 1 : order === "desc" ? -1 : isPrefixDesc ? -1 : 1;

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(
      100,
      Math.max(1, Number.parseInt(limit, 10) || 10)
    );
    const skip = (pageNum - 1) * limitNum;

    const cacheKey = `repos:list:${req.user._id}:${JSON.stringify({
      search: rawSearch,
      language: language ? String(language).trim().toLowerCase() : "",
      saved: String(saved) === "true",
      sortField,
      sortDirection,
      pageNum,
      limitNum,
    })}`;

    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      res.set?.("X-Cache", "HIT");
      return res.status(200).json({ ...cachedData, cached: true });
    }

    const [repos, total] = await Promise.all([
      Repo.find(filter)
        .sort({ [sortField]: sortDirection })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Repo.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limitNum);
    const payload = {
      repos,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
    };

    await setCache(cacheKey, payload, 120);
    res.set?.("X-Cache", "MISS");

    return res.status(200).json({ ...payload, cached: false });
  } catch (error) {
    console.error("Get repos error:", error);
    return res.status(500).json({ msg: "Server error fetching repositories" });
  }
};

// GET /api/repos/:id (protected)
export const getRepoById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ msg: "Invalid repository ID" });
    }

    const cacheKey = `repos:detail:${req.user._id}:${id}`;
    const cachedRepo = await getCache(cacheKey);
    if (cachedRepo) {
      res.set?.("X-Cache", "HIT");
      return res.status(200).json({ repo: cachedRepo, cached: true });
    }

    const repo = await Repo.findOne({ _id: id, user: req.user._id }).lean();
    if (!repo) {
      return res.status(404).json({ msg: "Repository not found" });
    }

    await setCache(cacheKey, repo, 300);
    res.set?.("X-Cache", "MISS");
    return res.status(200).json({ repo, cached: false });
  } catch (error) {
    console.error("Get repo by ID error:", error);
    return res.status(500).json({ msg: "Server error fetching repository" });
  }
};

// POST /api/repos/:id/summary (protected)
export const summarizeRepo = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ msg: "Invalid repository ID" });
    }

    const repo = await Repo.findOne({ _id: id, user: req.user._id });
    if (!repo) {
      return res.status(404).json({ msg: "Repository not found" });
    }

    const pushedTime = repo.pushedAt ? new Date(repo.pushedAt).getTime() : null;
    const summarizedTime = repo.summarizedPushedAt
      ? new Date(repo.summarizedPushedAt).getTime()
      : null;

    // Reuse saved summary if repo has not changed since last summary
    if (repo.summary && pushedTime === summarizedTime) {
      return res.status(200).json({
        cached: true,
        summary: repo.summary,
        techStack: repo.techStack,
        mainFeatures: repo.mainFeatures,
        repo,
      });
    }

    const user = await User.findById(req.user._id).select(
      "+githubAccessToken +githubRefreshToken"
    );

    if (!user || !user.githubId || !user.githubAccessToken) {
      return res.status(400).json({
        msg: "GitHub account not linked. Please log in with GitHub first.",
      });
    }

    const accessToken = decryptToken(user.githubAccessToken);
    const readmeText = await fetchRepoReadme(
      repo.githubRepoId,
      accessToken,
      user
    );

    const { summary, techStack, mainFeatures } = await generateRepoSummary({
      repo,
      readmeText,
    });

    repo.summary = summary;
    repo.techStack = techStack;
    repo.mainFeatures = mainFeatures;
    repo.summarizedPushedAt = repo.pushedAt || null;
    await repo.save();
    await invalidateUserRepoCaches(req.user._id, repo._id);

    return res.status(200).json({
      cached: false,
      summary: repo.summary,
      techStack: repo.techStack,
      mainFeatures: repo.mainFeatures,
      repo,
    });
  } catch (error) {
    if (error instanceof ApiError || error.status) {
      return res
        .status(error.status || 500)
        .json({ msg: error.message || "Failed to summarize repository" });
    }
    console.error("Summarize repo error:", error);
    return res.status(500).json({ msg: "Server error summarizing repository" });
  }
};

// PATCH /api/repos/:id (protected) - update personal notes and tags only
export const updateRepo = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ msg: "Invalid repository ID" });
    }

    const { notes, tags } = req.body ?? {};
    const updates = {};

    if (notes !== undefined) {
      if (typeof notes !== "string") {
        return res.status(400).json({ msg: "Notes must be a string" });
      }
      const trimmedNotes = notes.trim();
      if (trimmedNotes.length > 5000) {
        return res
          .status(400)
          .json({ msg: "Notes cannot exceed 5000 characters" });
      }
      updates.notes = trimmedNotes;
    }

    if (tags !== undefined) {
      if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string")) {
        return res
          .status(400)
          .json({ msg: "Tags must be an array of strings" });
      }
      updates.tags = [
        ...new Set(tags.map((t) => t.trim()).filter(Boolean)),
      ];
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ msg: "Provide notes or tags to update" });
    }

    const repo = await Repo.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!repo) {
      return res.status(404).json({ msg: "Repository not found" });
    }

    await invalidateUserRepoCaches(req.user._id, repo._id);

    return res.status(200).json({
      msg: "Repository updated successfully",
      repo,
    });
  } catch (error) {
    console.error("Update repo error:", error);
    return res.status(500).json({ msg: "Server error updating repository" });
  }
};
