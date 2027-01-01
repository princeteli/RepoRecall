import express from "express";
import {
  syncRepos,
  getRepos,
  getRepoById,
  summarizeRepo,
  updateRepo,
} from "../controllers/repo.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/sync", protect, syncRepos);
router.get("/", protect, getRepos);
router.get("/:id", protect, getRepoById);
router.patch("/:id", protect, updateRepo);
router.post("/:id/summary", protect, summarizeRepo);

export default router;
