
import mongoose from "mongoose";

const researchTopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    normalizedTitle: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 300,
    },

    summary: {
      type: String,
      default: "",
      maxlength: 3000,
    },

    keywords: {
      type: [String],
      default: [],
    },

    category: {
      type: String,
      enum: [
        "GENERAL",
        "LOCAL",
        "POLITICS",
        "BUSINESS",
        "SPORTS",
        "ENTERTAINMENT",
        "TECHNOLOGY",
        "EDUCATION",
        "HEALTH",
      ],
      default: "GENERAL",
    },

    language: {
      type: String,
      default: "hi",
      trim: true,
      lowercase: true,
    },

    region: {
      type: String,
      default: "India",
      trim: true,
    },

    articleCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    sourceCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    firstSeenAt: {
      type: Date,
      default: Date.now,
    },

    lastUpdatedAt: {
      type: Date,
      default: Date.now,
    },

    latestArticleAt: {
      type: Date,
      default: null,
    },

    lastClusteredAt: {
      type: Date,
      default: null,
    },

    priorityScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    trendScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "STALE", "ARCHIVED"],
      default: "ACTIVE",
    },

    clusteringVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

// Query active topics by latest activity.
researchTopicSchema.index({
  status: 1,
  lastUpdatedAt: -1,
});

// Filter topics by category.
researchTopicSchema.index({
  category: 1,
  status: 1,
});

// Filter topics by language and region.
researchTopicSchema.index({
  language: 1,
  region: 1,
  status: 1,
});

// Sort topics by priority.
researchTopicSchema.index({
  priorityScore: -1,
  lastUpdatedAt: -1,
});

// Search normalized topic titles.
researchTopicSchema.index({
  normalizedTitle: 1,
  language: 1,
});

researchTopicSchema.index({
  status: 1,
  language: 1,
  region: 1,
  category: 1,
  lastUpdatedAt: -1,
});

const ResearchTopic = mongoose.model(
  "ResearchTopic",
  researchTopicSchema
);

export default ResearchTopic;
