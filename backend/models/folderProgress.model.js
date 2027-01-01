import mongoose from "mongoose";

const folderProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    repo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repo",
      required: true,
    },
    folderPath: {
      type: String,
      required: true,
    },
    revisionCount: {
      type: Number,
      default: 0,
    },
    importance: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
    },
    lastScore: {
      type: Number,
      default: null,
    },
    intervalDays: {
      type: Number,
      default: 2,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    nextReviewAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

folderProgressSchema.index(
  { user: 1, repo: 1, folderPath: 1 },
  { unique: true }
);

const FolderProgress = mongoose.model("FolderProgress", folderProgressSchema);
export default FolderProgress;
