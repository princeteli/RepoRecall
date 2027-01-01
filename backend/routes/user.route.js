import express from "express";
import {
  userLogin,
  userRegister,
  getMe,
  changePassword,
  github,
  githubCallback,
} from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
});

router.get("/me", protect, getMe);
router.patch("/password", protect, changePassword);

router.post("/register", authLimiter, userRegister);
router.post("/login", authLimiter, userLogin);

router.get("/github", github);
router.get("/github/callback", githubCallback);

export default router;
