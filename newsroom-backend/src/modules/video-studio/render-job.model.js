import mongoose from "mongoose";

const renderJobSchema = new mongoose.Schema(
  {
    videoProjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VideoProject",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["QUEUED", "PROCESSING", "COMPLETED", "FAILED", "CANCELLED"],
      default: "QUEUED",
      index: true,
    },
    currentStage: {
      type: String,
      enum: [
        "QUEUED",
        "PREPARING_ASSETS",
        "VOICE_SYNTHESIS",
        "GENERATING_SUBTITLES",
        "RENDERING_CLIPS",
        "APPLYING_OVERLAYS",
        "AUDIO_MIXING",
        "FINAL_CONCATENATION",
        "COMPLETED",
        "FAILED",
      ],
      default: "QUEUED",
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    resolution: {
      type: String,
      default: "1080x1920",
    },
    qualityProfile: {
      type: String,
      enum: ["standard", "high", "master"],
      default: "high",
    },
    fps: {
      type: Number,
      default: 30,
    },
    outputPath: {
      type: String,
      default: null,
    },
    outputUrl: {
      type: String,
      default: null,
    },
    fileSizeBytes: {
      type: Number,
      default: 0,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    timelineDurationSeconds: {
      type: Number,
      default: 0,
    },
    expectedDurationSeconds: {
      type: Number,
      default: 0,
    },
    durationDifferenceSeconds: {
      type: Number,
      default: 0,
    },
    durationMatch: {
      type: Boolean,
      default: true,
    },
    error: {
      type: String,
      default: null,
    },
    ffmpegLogs: [
      {
        timestamp: { type: Date, default: Date.now },
        message: String,
      },
    ],
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

renderJobSchema.index({ status: 1, createdAt: 1 });

const RenderJob = mongoose.models.RenderJob || mongoose.model("RenderJob", renderJobSchema);
export default RenderJob;

