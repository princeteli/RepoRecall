import mongoose from "mongoose";
import Repo from "../models/repo.model.js";
import User from "../models/user.model.js";
import PracticeSession from "../models/practice.model.js";
import { decryptToken } from "../utils/crypto.js";
import {
  generatePracticePlan,
  gradePracticeSubmission,
} from "../utils/llm.js";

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
  let totalFolders = 1;
  let completedFoldersCount = 0;

  if (dirs.length > 0) {
    // Natural numeric sort so day-2 comes before day-10
    dirs.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
    totalFolders = dirs.length;

    const pastSessions = await PracticeSession.find({
      user: repo.user,
      repo: repo._id,
    })
      .select("folderPath status updatedAt")
      .sort({ updatedAt: -1 });

    // Count how many times each folder was completed
    const completionCountMap = new Map();
    const lastCompletedAtMap = new Map();
    const pendingSet = new Set();

    for (const s of pastSessions) {
      if (s.status === "completed") {
        completionCountMap.set(
          s.folderPath,
          (completionCountMap.get(s.folderPath) || 0) + 1
        );
        if (!lastCompletedAtMap.has(s.folderPath)) {
          lastCompletedAtMap.set(
            s.folderPath,
            new Date(s.updatedAt).getTime()
          );
        }
      } else if (s.status === "pending") {
        pendingSet.add(s.folderPath);
      }
    }

    // Current cycle = minimum completion count across all folders
    const minCompletions = Math.min(
      ...dirs.map((d) => completionCountMap.get(d.path) || 0)
    );

    completedFoldersCount = dirs.filter(
      (d) => (completionCountMap.get(d.path) || 0) > minCompletions
    ).length;

    // Pick next folder in natural order that hasn't been completed in the current cycle
    // and isn't already pending (unless all remaining ones in this cycle are pending)
    const remainingInCycle = dirs.filter(
      (d) => (completionCountMap.get(d.path) || 0) === minCompletions
    );
    const nextUnstarted = remainingInCycle.find((d) => !pendingSet.has(d.path));
    chosenPath = (nextUnstarted || remainingInCycle[0]).path;
  }

  // Check last commit date for the chosen folder
  let lastStudiedAt = repo.pushedAt || new Date();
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

    const chunks = [];
    for (const file of files) {
      const fRes = await ghGet(file.url, token);
      if (fRes.ok) {
        const fData = await fRes.json();
        if (fData?.content && fData.encoding === "base64") {
          const text = Buffer.from(fData.content, "base64").toString("utf8");
          chunks.push(`// File: ${file.path}\n${text.slice(0, 1800)}`);
        }
      }
    }
    folderSnippet = chunks.join("\n\n");
  }

  if (!folderSnippet) {
    folderSnippet = repo.summary || repo.description || "";
  }

  return {
    folderPath: chosenPath,
    totalFolders,
    completedFoldersCount,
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

    const repo = await Repo.findOne({ _id: repoId, user: req.user._id });
    if (!repo) {
      return res.status(404).json({ msg: "Repository not found" });
    }

    const user = await User.findById(req.user._id).select("+githubAccessToken");
    if (!user || !user.githubAccessToken) {
      return res.status(400).json({
        msg: "GitHub account not linked. Please log in with GitHub first.",
      });
    }

    const token = decryptToken(user.githubAccessToken);
    const {
      folderPath,
      totalFolders,
      completedFoldersCount,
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
      lastStudiedAt,
      daysSinceStudied,
      reminderMessage: plan.reminderMessage,
      topics: plan.topics,
      shortNotes: plan.shortNotes,
      questions: plan.questions,
      codingChallenge: plan.codingChallenge,
      status: "pending",
    });

    const populated = await session.populate("repo", "name url language");
    return res.status(201).json({
      session: populated,
      progress: {
        completedFoldersCount,
        totalFolders,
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

    return res.status(200).json({ session });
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
    const sessions = await PracticeSession.find({ user: req.user._id })
      .populate("repo", "name url language")
      .sort({ createdAt: -1 })
      .limit(15);

    return res.status(200).json({ sessions });
  } catch (error) {
    console.error("Get practice history error:", error);
    return res.status(500).json({ msg: "Server error fetching practice history" });
  }
};
