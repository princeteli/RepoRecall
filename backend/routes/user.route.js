import express from "express";
import {
  userLogin,
  userRegister,
  userLogout,
  getCsrfToken,
  getMe,
  updateAvatar,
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

router.get("/csrf-token", getCsrfToken);
router.get("/me", protect, getMe);
router.patch("/avatar", protect, updateAvatar);
router.patch("/password", protect, changePassword);

router.post("/register", authLimiter, userRegister);
router.post("/login", authLimiter, userLogin);
router.post("/logout", userLogout);

router.get("/github", github);
router.get("/github/callback", githubCallback);

export default router;
