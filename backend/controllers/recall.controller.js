import crypto from "crypto";
import Repo from "../models/repo.model.js";
import { answerRecallQuestion } from "../utils/llm.js";
import { getCache, setCache } from "../utils/cache.js";

const MAX_QUESTION_LENGTH = 500;

// POST /api/recall (protected)
export const recallRepos = async (req, res) => {
  try {
    const rawQuestion = req.body?.question ?? req.body?.query;

    if (typeof rawQuestion !== "string" || !rawQuestion.trim()) {
      return res.status(400).json({ msg: "Question is required" });
    }

    const question = rawQuestion.trim().slice(0, MAX_QUESTION_LENGTH);
    const questionHash = crypto
      .createHash("sha256")
      .update(question.toLowerCase())
      .digest("hex");
    const cacheKey = `recall:${req.user._id}:${questionHash}`;

    const cachedResult = await getCache(cacheKey);
    if (cachedResult) {
      res.set?.("X-Cache", "HIT");
      return res.status(200).json({ ...cachedResult, cached: true });
    }

    // Search only the authenticated user's repos across summary, notes, and tags
    const matches = await Repo.find(
      {
        user: req.user._id,
        $text: { $search: question },
      },
      { score: { $meta: "textScore" } }
    )
      .sort({ score: { $meta: "textScore" } })
      .limit(5)
      .lean();

    if (matches.length === 0) {
      return res.status(200).json({
        answer:
          "No matching repositories were found in your summaries, notes, or tags.",
        repos: [],
        cached: false,
      });
    }

    const answer = await answerRecallQuestion({ question, matches });
    const payload = {
      answer,
      repos: matches.map((repo) => ({
        id: repo._id,
        name: repo.name,
        url: repo.url,
        summary: repo.summary,
        notes: repo.notes,
        tags: repo.tags,
      })),
    };

    await setCache(cacheKey, payload, 300);
    res.set?.("X-Cache", "MISS");

    return res.status(200).json({ ...payload, cached: false });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ msg: error.message });
    }
    console.error("Recall error:", error);
    return res.status(500).json({ msg: "Server error processing recall" });
  }
};
