import express from "express";
import { syncRepos } from "../controllers/repo.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/sync", protect, syncRepos);

export default router;
