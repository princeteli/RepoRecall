import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import passport from "./config/passport.js";
import { connectDB } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { startKeepAlive } from "./utils/keepAlive.js";
import { verifyCsrf } from "./middleware/csrf.middleware.js";
import { brotliCompression } from "./middleware/compression.middleware.js";
import userRoutes from "./routes/user.route.js";
import repoRoutes from "./routes/repo.route.js";
import recallRoutes from "./routes/recall.route.js";
import practiceRoutes from "./routes/practice.route.js";

const requiredEnvVars = ["MONGO_URI", "JWT_SECRET"];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

const port = process.env.PORT || 5000;
const app = express();

// Trust first proxy so secure cookies work behind Render/Vercel/Nginx HTTPS
app.set("trust proxy", 1);

// Basic security headers to protect cookies and prevent clickjacking/MIME sniffing
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(brotliCompression);
app.use(verifyCsrf);
app.use(passport.initialize());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/users", userRoutes);
app.use("/api/repos", repoRoutes);
app.use("/api/recall", recallRoutes);
app.use("/api/practice", practiceRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ msg: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({
    msg: err.message || "Internal server error",
  });
});

const startServer = async () => {
  await connectDB();
  await connectRedis();
  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
    startKeepAlive();
  });
};

startServer();