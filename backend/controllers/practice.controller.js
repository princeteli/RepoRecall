import mongoose from "mongoose";
import Repo from "../models/repo.model.js";
import User from "../models/user.model.js";
import PracticeSession from "../models/practice.model.js";
import FolderProgress from "../models/folderProgress.model.js";
import { decryptToken } from "../utils/crypto.js";
import {
  generatePracticePlan,
  gradePracticeSubmission,
} from "../utils/llm.js";

const IMPORTANCE_WEIGHT = { high: 3, medium: 2, low: 1 };
const BASE_INTERVALS = [2, 5, 10, 21, 45];

const computeNextSchedule = ({ revisionCount, importance, score }) => {
  if (score < 60) {
    return {
      intervalDays: 1,
      nextReviewAt: new Date(Date.now() + 86400000),
    };
  }
  const idx = Math.min(revisionCount - 1, BASE_INTERVALS.length - 1);
  const base = BASE_INTERVALS[Math.max(0, idx)];
  const impMultiplier =
    importance === "high" ? 0.7 : importance === "low" ? 1.4 : 1.0;
  const scoreMultiplier = score < 80 ? 0.85 : 1.2;
  const intervalDays = Math.max(
    1,
    Math.round(base * impMultiplier * scoreMultiplier)
  );
  return {
    intervalDays,
    nextReviewAt: new Date(Date.now() + intervalDays * 86400000),
  };
};

const ghGet = async (url, token) => {
  return fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "RepoRecall",
    },
  });
};

/**
 * Pick a folder due for revision, check its last commit date, and collect code/readme snippets.
 */
const pickFolderAndSnippet = async (repo, token) => {
  const contentsRes = await ghGet(
    `https://api.github.com/repositories/${repo.githubRepoId}/contents`,
    token
  );

  if (!contentsRes.ok) {
    return {
      folderPath: "root",
      totalFolders: 1,
      completedFoldersCount: 0,
      lastStudiedAt: repo.pushedAt || repo.updatedAt || new Date(),
      daysSinceStudied: Math.max(
        1,
        Math.floor(
          (Date.now() -
            new Date(repo.pushedAt || repo.updatedAt || Date.now()).getTime()) /
            86400000
        )
      ),
      folderSnippet: repo.summary || repo.description || "",
    };
  }

  const rootItems = await contentsRes.json();
  const dirs = Array.isArray(rootItems)
    ? rootItems.filter(
        (item) =>
          item.type === "dir" &&
          !item.name.startsWith(".") &&
          item.name !== "node_modules"
      )
    : [];

  let chosenPath = "root";
  let mode = "new";
  let totalFolders = 1;
  let studiedCount = 0;
  let dueCount = 0;
  let chosenProgress = null;

  if (dirs.length > 0) {
    // Natural numeric sort so day-2 comes before day-10
    dirs.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
    totalFolders = dirs.length;

    const progressDocs = await FolderProgress.find({
      user: repo.user,
      repo: repo._id,
    }).lean();
    const progressMap = new Map(progressDocs.map((p) => [p.folderPath, p]));

    const now = Date.now();
    const dueFolders = [];
    const unstudiedFolders = [];

    for (const dir of dirs) {
      const p = progressMap.get(dir.path);
      if (p && p.revisionCount > 0) {
        studiedCount += 1;
        if (p.nextReviewAt && new Date(p.nextReviewAt).getTime() <= now) {
          dueFolders.push({ dir, progress: p });
        }
      } else {
        unstudiedFolders.push(dir);
      }
    }

    dueCount = dueFolders.length;

    if (dueFolders.length > 0) {
      // Prioritize high-importance, lower-score, most-overdue due folders
      dueFolders.sort((a, b) => {
        const impDiff =
          (IMPORTANCE_WEIGHT[b.progress.importance] || 2) -
          (IMPORTANCE_WEIGHT[a.progress.importance] || 2);
        if (impDiff !== 0) return impDiff;

        const scoreDiff =
          (a.progress.lastScore ?? 100) - (b.progress.lastScore ?? 100);
        if (scoreDiff !== 0) return scoreDiff;

        return (
          new Date(a.progress.nextReviewAt).getTime() -
          new Date(b.progress.nextReviewAt).getTime()
        );
      });
      chosenPath = dueFolders[0].dir.path;
      chosenProgress = dueFolders[0].progress;
      mode = "spaced_revision";
    } else if (unstudiedFolders.length > 0) {
      // Move forward sequentially in natural order without missing any topic
      chosenPath = unstudiedFolders[0].path;
      mode = "new";
    } else {
      // All folders studied & none due yet -> pick earliest upcoming review
      const sortedByNext = dirs
        .map((dir) => ({ dir, progress: progressMap.get(dir.path) }))
        .sort(
          (a, b) =>
            new Date(a.progress?.nextReviewAt || 0).getTime() -
            new Date(b.progress?.nextReviewAt || 0).getTime()
        );
      chosenPath = sortedByNext[0].dir.path;
      chosenProgress = sortedByNext[0].progress;
      mode = "spaced_revision";
    }
  }

  // Determine last studied date (from FolderProgress for spaced_revision, or GitHub commit for new)
  let lastStudiedAt =
    mode === "spaced_revision" && chosenProgress?.lastReviewedAt
      ? new Date(chosenProgress.lastReviewedAt)
      : repo.pushedAt || new Date();

  if (mode === "new") {
    const commitUrl =
      chosenPath === "root"
        ? `https://api.github.com/repositories/${repo.githubRepoId}/commits?per_page=1`
        : `https://api.github.com/repositories/${repo.githubRepoId}/commits?path=${encodeURIComponent(chosenPath)}&per_page=1`;

    const commitRes = await ghGet(commitUrl, token);
    if (commitRes.ok) {
      const commits = await commitRes.json();
      const commitDate = commits?.[0]?.commit?.author?.date;
      if (commitDate) {
        lastStudiedAt = new Date(commitDate);
      }
    }
  }

  const daysSinceStudied = Math.max(
    1,
    Math.floor((Date.now() - new Date(lastStudiedAt).getTime()) / 86400000)
  );

  // Fetch up to 3 small files inside the chosen folder
  let folderSnippet = "";
  const targetUrl =
    chosenPath === "root"
      ? `https://api.github.com/repositories/${repo.githubRepoId}/contents`
      : `https://api.github.com/repositories/${repo.githubRepoId}/contents/${encodeURIComponent(chosenPath)}`;

  const folderRes = await ghGet(targetUrl, token);
  if (folderRes.ok) {
    const items = await folderRes.json();
    const files = Array.isArray(items)
      ? items
          .filter((f) => f.type === "file" && f.size > 0 && f.size < 25000)
          .slice(0, 3)
      : [];

    const chunks = await Promise.all(
      files.map(async (file) => {
        const fRes = await ghGet(file.url, token);
        if (!fRes.ok) return null;
        const fData = await fRes.json();
        if (fData?.content && fData.encoding === "base64") {
          const text = Buffer.from(fData.content, "base64").toString("utf8");
          return `// File: ${file.path}\n${text.slice(0, 1800)}`;
        }
        return null;
      })
    );
    folderSnippet = chunks.filter(Boolean).join("\n\n");
  }

  if (!folderSnippet) {
    folderSnippet = repo.summary || repo.description || "";
  }

  return {
    folderPath: chosenPath,
    mode,
    totalFolders,
    completedFoldersCount: studiedCount,
    dueCount,
    lastStudiedAt,
    daysSinceStudied,
    folderSnippet,
  };
};

// POST /api/practice/:repoId/generate (protected)
export const generatePractice = async (req, res) => {
  try {
    const { repoId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(repoId)) {
      return res.status(400).json({ msg: "Invalid repository ID" });
    }

    const repo = await Repo.findOne({ _id: repoId, user: req.user._id }).lean();
    if (!repo) {
      return res.status(404).json({ msg: "Repository not found" });
    }

    const user = await User.findById(req.user._id)
      .select("+githubAccessToken")
      .lean();
    if (!user || !user.githubAccessToken) {
      return res.status(400).json({
        msg: "GitHub account not linked. Please log in with GitHub first.",
      });
    }

    const token = decryptToken(user.githubAccessToken);
    const {
      folderPath,
      mode,
      totalFolders,
      completedFoldersCount,
      dueCount,
      lastStudiedAt,
      daysSinceStudied,
      folderSnippet,
    } = await pickFolderAndSnippet(repo, token);

    const plan = await generatePracticePlan({
      repo,
      folderPath,
      daysSinceStudied,
      folderSnippet,
    });

    const session = await PracticeSession.create({
      user: req.user._id,
      repo: repo._id,
      folderPath,
      importance: plan.importance,
      mode,
      lastStudiedAt,
      daysSinceStudied,
      reminderMessage: plan.reminderMessage,
      topics: plan.topics,
      shortNotes: plan.shortNotes,
      questions: plan.questions,
      codingChallenge: plan.codingChallenge,
      status: "pending",
    });

    const sessionObj = session.toObject();
    sessionObj.repo = {
      _id: repo._id,
      name: repo.name,
      url: repo.url,
      language: repo.language,
    };

    return res.status(201).json({
      session: sessionObj,
      progress: {
        completedFoldersCount,
        totalFolders,
        dueCount,
        mode,
        importance: plan.importance,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ msg: error.message });
    }
    console.error("Generate practice error:", error);
    return res.status(500).json({ msg: "Server error generating practice" });
  }
};

// POST /api/practice/:sessionId/submit (protected)
export const submitPractice = async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({ msg: "Invalid session ID" });
    }

    const session = await PracticeSession.findOne({
      _id: sessionId,
      user: req.user._id,
    }).populate("repo", "name url language");

    if (!session) {
      return res.status(404).json({ msg: "Practice session not found" });
    }

    const { answers = [], codeSolution = "" } = req.body ?? {};
    const hasAnyInput =
      (Array.isArray(answers) && answers.some((a) => String(a).trim())) ||
      String(codeSolution).trim();

    if (!hasAnyInput) {
      return res
        .status(400)
        .json({ msg: "Please answer the questions or submit code" });
    }

    const grade = await gradePracticeSubmission({
      session,
      answers,
      codeSolution,
    });

    session.userAnswers = {
      answers: Array.isArray(answers) ? answers.map((a) => String(a)) : [],
      codeSolution: String(codeSolution || ""),
    };
    session.grade = grade;
    session.status = "completed";
    await session.save();

    // Update spaced-repetition FolderProgress
    const existingProgress = await FolderProgress.findOne({
      user: req.user._id,
      repo: session.repo._id || session.repo,
      folderPath: session.folderPath,
    });

    const nextRevisionCount = (existingProgress?.revisionCount || 0) + 1;
    const importance =
      session.importance || existingProgress?.importance || "medium";
    const { intervalDays, nextReviewAt } = computeNextSchedule({
      revisionCount: nextRevisionCount,
      importance,
      score: grade.score,
    });

    await FolderProgress.findOneAndUpdate(
      {
        user: req.user._id,
        repo: session.repo._id || session.repo,
        folderPath: session.folderPath,
      },
      {
        $set: {
          revisionCount: nextRevisionCount,
          importance,
          lastScore: grade.score,
          intervalDays,
          lastReviewedAt: new Date(),
          nextReviewAt,
        },
      },
      { upsert: true, new: true }
    );

    return res.status(200).json({
      session,
      schedule: {
        intervalDays,
        nextReviewAt,
        revisionCount: nextRevisionCount,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ msg: error.message });
    }
    console.error("Submit practice error:", error);
    return res.status(500).json({ msg: "Server error grading submission" });
  }
};

// GET /api/practice (protected)
export const getPracticeHistory = async (req, res) => {
  try {
    const pageNum = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 5)
    );
    const skip = (pageNum - 1) * limitNum;

    const filter = { user: req.user._id };
    const [sessions, total] = await Promise.all([
      PracticeSession.find(filter)
        .populate("repo", "name url language")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      PracticeSession.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limitNum);

    return res.status(200).json({
      sessions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (error) {
    console.error("Get practice history error:", error);
    return res.status(500).json({ msg: "Server error fetching practice history" });
  }
};
