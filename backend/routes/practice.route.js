import express from "express";
import {
  generatePractice,
  submitPractice,
  getPracticeHistory,
} from "../controllers/practice.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", protect, getPracticeHistory);
router.post("/:repoId/generate", protect, generatePractice);
router.post("/:sessionId/submit", protect, submitPractice);

export default router;
