import express from "express";
import {
  syncRepos,
  getRepos,
  getRepoById,
  summarizeRepo,
} from "../controllers/repo.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/sync", protect, syncRepos);
router.get("/", protect, getRepos);
router.get("/:id", protect, getRepoById);
router.post("/:id/summary", protect, summarizeRepo);

export default router;
