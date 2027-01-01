import express from "express";
import {
  syncRepos,
  getRepos,
  getRepoById,
} from "../controllers/repo.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/sync", protect, syncRepos);
router.get("/", protect, getRepos);
router.get("/:id", protect, getRepoById);

export default router;
