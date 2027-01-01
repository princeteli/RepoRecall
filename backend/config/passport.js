import passport from "passport";
import { Strategy as GitHubStrategy } from "passport-github2";
import User from "../models/user.model.js";
import { encryptToken } from "../utils/crypto.js";

const clientID = process.env.GITHUB_CLIENT_ID;
const clientSecret = process.env.GITHUB_CLIENT_SECRET;

if (clientID && clientSecret) {
  const port = process.env.PORT || 5000;
  const baseUrl =
    process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`;
  const callbackURL =
    process.env.GITHUB_CALLBACK_URL ||
    `${baseUrl.replace(/\/+$/, "")}/api/users/github/callback`;

  passport.use(
    new GitHubStrategy(
      {
        clientID,
        clientSecret,
        callbackURL,
        scope: ["user:email"],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const encryptedAccessToken = encryptToken(accessToken);
          const encryptedRefreshToken = refreshToken
            ? encryptToken(refreshToken)
            : "";

          let user = await User.findOne({ githubId: profile.id }).select(
            "+githubAccessToken +githubRefreshToken"
          );

          if (user) {
            user.githubAccessToken = encryptedAccessToken;
            if (encryptedRefreshToken) {
              user.githubRefreshToken = encryptedRefreshToken;
            }
            if (!user.avatar && profile.photos?.[0]?.value) {
              user.avatar = profile.photos[0].value;
            }
            await user.save();
            return done(null, user);
          }

          const rawEmail = profile.emails?.[0]?.value;
          if (!rawEmail) {
            return done(null, false, {
              message: "No email associated with this GitHub account",
            });
          }

          const email = rawEmail.trim().toLowerCase();

          // Do not auto-link if an account with the same email already exists
          if (await User.findOne({ email })) {
            return done(null, false, {
              message:
                "An account with this email already exists. Please log in with email and password.",
            });
          }

          user = await User.create({
            name: profile.displayName || profile.username || "GitHub User",
            email,
            githubId: profile.id,
            githubAccessToken: encryptedAccessToken,
            githubRefreshToken: encryptedRefreshToken,
            avatar: profile.photos?.[0]?.value || "",
          });

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );
} else {
  console.warn(
    "GitHub OAuth disabled: GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET is missing."
  );
}

export default passport;