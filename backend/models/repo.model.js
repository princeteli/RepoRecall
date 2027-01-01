import mongoose from "mongoose";

const repoSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    githubRepoId: {
      type: Number,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    url: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      default: "",
    },
    topics: {
      type: [String],
      default: [],
    },
    stars: {
      type: Number,
      default: 0,
    },
    pushedAt: {
      type: Date,
      default: null,
    },
    summary: {
      type: String,
      default: "",
    },
    techStack: {
      type: [String],
      default: [],
    },
    mainFeatures: {
      type: [String],
      default: [],
    },
    summarizedPushedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: [5000, "Notes cannot exceed 5000 characters"],
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

// Prevent duplicate repos for the same user on repeated syncs
repoSchema.index({ user: 1, githubRepoId: 1 }, { unique: true });
repoSchema.index({ user: 1, pushedAt: -1 });

// Text index on summary, notes, and tags only (disable language override since `language` stores programming language)
repoSchema.index(
  { summary: "text", notes: "text", tags: "text" },
  {
    name: "repo_recall_text_index",
    default_language: "english",
    language_override: "textSearchLanguage",
    weights: { tags: 3, summary: 2, notes: 2 },
  }
);

const Repo = mongoose.model("Repo", repoSchema);
export default Repo;
