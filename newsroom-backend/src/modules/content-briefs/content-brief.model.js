import mongoose from "mongoose";

const contentBriefSchema = new mongoose.Schema(
  {
    researchTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResearchTopic",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    coreStory: {
      type: String,
      required: true,
      trim: true,
    },
    targetAudience: {
      type: String,
      default: "General Hindi Digital Audience",
      trim: true,
    },
    contentLanguage: {
      type: String,
      enum: ["HINDI", "HINGLISH", "BOTH"],
      default: "HINDI",
    },
    contentFormat: {
      type: String,
      enum: ["SHORTS", "LONG_FORM", "BOTH"],
      default: "SHORTS",
    },
    targetDuration: {
      type: String,
      default: "60 seconds",
    },
    contentAngle: {
      type: String,
      default: "Explainer",
    },
    tone: {
      type: String,
      default: "Professional, engaging, conversational newsroom style",
    },
    complexityLevel: {
      type: String,
      enum: ["SIMPLE", "MODERATE", "DETAILED"],
      default: "SIMPLE",
    },
    primaryObjective: {
      type: String,
      default: "Inform viewers of latest verified developments",
    },
    keyPointsToInclude: {
      type: [String],
      default: [],
    },
    pointsToAvoid: {
      type: [String],
      default: [],
    },
    ctaPreference: {
      type: String,
      default: "Subscribe for daily news briefings",
    },
    suggestedStructure: {
      type: [String],
      default: [],
    },
    editorialNotes: {
      type: String,
      default: "",
    },
    sourceReferences: [
      {
        articleId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Article",
        },
        sourceName: String,
        sourceUrl: String,
        title: String,
        publishedAt: Date,
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

contentBriefSchema.index({ researchTopicId: 1, createdAt: -1 });

const ContentBrief =
  mongoose.models.ContentBrief ||
  mongoose.model("ContentBrief", contentBriefSchema);

export default ContentBrief;

