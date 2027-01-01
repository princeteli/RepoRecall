const isProduction = () => process.env.NODE_ENV === "production";

export const getAuthCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction(),
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
});

export const getCsrfCookieOptions = () => ({
  httpOnly: false,
  sameSite: "lax",
  secure: isProduction(),
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
});

export const getOAuthStateCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction(),
  maxAge: 10 * 60 * 1000,
  path: "/",
});
