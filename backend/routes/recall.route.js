import express from "express";
import { recallRepos } from "../controllers/recall.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", protect, recallRepos);

export default router;
