import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import passport from "../config/passport.js";

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

/**
 * Sign a JWT for the given user ID.
 */
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

/**
 * Return safe, public-facing user fields.
 */
const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar || "",
  createdAt: user.createdAt,
});

/**
 * Validate raw password input before hashing.
 */
const validatePassword = (password) => {
  if (typeof password !== "string") {
    return "Password must be a string";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters`;
  }
  return null;
};

const isGithubConfigured = () =>
  Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

// Register a new user with name, email, and password
export const userRegister = async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password) {
      return res.status(400).json({ msg: "All fields are required" });
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (trimmedName.length < 2) {
      return res
        .status(400)
        .json({ msg: "Name must be at least 2 characters" });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ msg: "Please provide a valid email" });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ msg: passwordError });
    }

    const userExist = await User.findOne({ email: normalizedEmail });
    if (userExist) {
      return res.status(409).json({ msg: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ msg: "User already exists" });
    }
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({ msg: firstError || "Validation failed" });
    }
    console.error("Register error:", error);
    return res.status(500).json({ msg: "Server error" });
  }
};

// Authenticate an existing user with email and password
export const userLogin = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (!email || !password) {
      return res.status(400).json({ msg: "All fields are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password"
    );

    if (!user || !user.password) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ msg: "Server error" });
  }
};

// Return the currently authenticated user's profile
export const getMe = (req, res) => {
  return res.status(200).json({ user: sanitizeUser(req.user) });
};

// Update or set password for the authenticated user
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};

    if (!newPassword) {
      return res.status(400).json({ msg: "New password is required" });
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      return res.status(400).json({ msg: passwordError });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    if (user.password) {
      if (!currentPassword) {
        return res
          .status(400)
          .json({ msg: "Current password is required" });
      }
      const isMatch = await bcrypt.compare(
        String(currentPassword),
        user.password
      );
      if (!isMatch) {
        return res.status(401).json({ msg: "Current password is incorrect" });
      }
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    return res.status(200).json({ msg: "Password updated successfully" });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({ msg: "Server error" });
  }
};

// Start GitHub OAuth flow
export const github = (req, res, next) => {
  if (!isGithubConfigured()) {
    return res.status(503).json({ msg: "GitHub OAuth is not configured" });
  }
  return passport.authenticate("github", { session: false })(req, res, next);
};

// Handle GitHub OAuth callback and issue JWT
export const githubCallback = (req, res, next) => {
  if (!isGithubConfigured()) {
    return res.status(503).json({ msg: "GitHub OAuth is not configured" });
  }

  const clientUrl = process.env.CLIENT_URL;

  return passport.authenticate("github", { session: false }, (err, user, info) => {
    if (err) {
      console.error("GitHub OAuth error:", err);
      if (clientUrl) {
        return res.redirect(
          `${clientUrl}/login?error=${encodeURIComponent("Authentication failed")}`
        );
      }
      return res.status(500).json({ msg: "Authentication failed" });
    }

    if (!user) {
      const message = info?.message || "GitHub authentication failed";
      if (clientUrl) {
        return res.redirect(
          `${clientUrl}/login?error=${encodeURIComponent(message)}`
        );
      }
      return res.status(401).json({ msg: message });
    }

    const token = generateToken(user._id);
    if (clientUrl) {
      return res.redirect(
        `${clientUrl}/auth/callback?token=${encodeURIComponent(token)}`
      );
    }

    return res.status(200).json({
      token,
      user: sanitizeUser(user),
    });
  })(req, res, next);
};
