import mongoose from "mongoose";

const generationJobSchema = new mongoose.Schema(
  {
    jobType: {
      type: String,
      enum: ["BRIEF_GENERATION", "PACKAGE_GENERATION", "SECTION_REGENERATION", "HEADLINE_GENERATION", "VOICE_SYNTHESIS"],
      required: true,
    },
    researchTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResearchTopic",
    },
    contentBriefId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ContentBrief",
    },
    contentPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ContentPackage",
    },
    language: {
      type: String,
      enum: ["HINDI", "HINGLISH"],
    },
    format: {
      type: String,
      enum: ["SHORTS", "LONG_FORM"],
    },
    duration: String,
    status: {
      type: String,
      enum: ["PENDING", "PROCESSING", "COMPLETED", "FAILED"],
      default: "PENDING",
      index: true,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    currentStage: {
      type: String,
      default: "Queued",
    },
    resultData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    error: {
      type: String,
      default: null,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

generationJobSchema.index({ status: 1, createdAt: -1 });

const GenerationJob =
  mongoose.models.GenerationJob ||
  mongoose.model("GenerationJob", generationJobSchema);

export default GenerationJob;

