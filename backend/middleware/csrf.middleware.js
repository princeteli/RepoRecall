import crypto from "crypto";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const EXEMPT_PATHS = new Set([
  "/api/users/login",
  "/api/users/register",
  "/api/users/github",
  "/api/users/github/callback",
]);

/**
 * Issue a double-submit CSRF cookie (readable by JS so Axios can send X-CSRF-Token).
 */
export const issueCsrfToken = (res) => {
  const token = crypto.randomBytes(24).toString("hex");
  res.cookie("csrf_token", token, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  return token;
};

/**
 * Verify X-CSRF-Token header matches csrf_token cookie on state-changing cookie-auth requests.
 */
export const verifyCsrf = (req, res, next) => {
  if (SAFE_METHODS.has(req.method) || EXEMPT_PATHS.has(req.originalUrl.split("?")[0])) {
    return next();
  }

  // Only enforce CSRF when cookie-based auth is being used
  if (!req.cookies?.token) {
    return next();
  }

  const cookieToken = req.cookies?.csrf_token;
  const headerToken = req.headers["x-csrf-token"];

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken.length !== headerToken.length
  ) {
    return res.status(403).json({ msg: "Invalid or missing CSRF token" });
  }

  const isMatch = crypto.timingSafeEqual(
    Buffer.from(cookieToken),
    Buffer.from(headerToken)
  );

  if (!isMatch) {
    return res.status(403).json({ msg: "Invalid CSRF token" });
  }

  return next();
};
