import mongoose from "mongoose";

const practiceSessionSchema = new mongoose.Schema(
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
      default: "root",
    },
    importance: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
    },
    mode: {
      type: String,
      enum: ["new", "spaced_revision"],
      default: "new",
    },
    lastStudiedAt: {
      type: Date,
      default: null,
    },
    daysSinceStudied: {
      type: Number,
      default: 0,
    },
    reminderMessage: {
      type: String,
      default: "",
    },
    topics: {
      type: [String],
      default: [],
    },
    shortNotes: {
      type: [String],
      default: [],
    },
    questions: [
      {
        question: { type: String, required: true },
        expectedHint: { type: String, default: "" },
      },
    ],
    codingChallenge: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      starterHint: { type: String, default: "" },
    },
    userAnswers: {
      answers: { type: [String], default: [] },
      codeSolution: { type: String, default: "" },
    },
    grade: {
      score: { type: Number, default: null },
      letter: { type: String, default: "" },
      feedback: { type: String, default: "" },
      strengths: { type: [String], default: [] },
      improvements: { type: [String], default: [] },
    },
    status: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

practiceSessionSchema.index({ user: 1, createdAt: -1 });
practiceSessionSchema.index({ user: 1, repo: 1 });

const PracticeSession = mongoose.model(
  "PracticeSession",
  practiceSessionSchema
);
export default PracticeSession;
