import mongoose from "mongoose";

const articleSourceSchema = new mongoose.Schema(
  {
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Source",
      required: true,
    },
    articleUrl: {
      type: String,
      required: true,
    },
    normalizedUrl: {
      type: String,
      required: true,
    },
    firstSeenAt: {
      type: Date,
      default: Date.now,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);
const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    description: {
      type: String,
      default: "",
      maxlength: 10000,
    },

    originalUrl: {
      type: String,
      required: true,
      trim: true,
    },

    normalizedUrl: {
      type: String,
      required: true,
      unique: true,
    },

    contentHash: {
      type: String,
      default: null,
      index: true,
    },

    author: {
      type: String,
      default: null,
      trim: true,
    },

    imageUrl: {
      type: String,
      default: null,
      trim: true,
    },

    publishedAt: {
      type: Date,
      default: null,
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
      lowercase: true,
      trim: true,
    },

    articleSources: {
      type: [articleSourceSchema],
      default: [],
    },

    status: {
      type: String,
      enum: [
        "NEW",
        "REVIEWING",
        "VERIFIED",
        "APPROVED",
        "ARCHIVED",
      ],
      default: "NEW",
    },

    isDuplicate: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

articleSchema.index({ publishedAt: -1 });
articleSchema.index({ status: 1, publishedAt: -1 });
articleSchema.index({ category: 1, publishedAt: -1 });
articleSchema.index(
  { title: "text", description: "text" },
  { default_language: "none", language_override: "none" }
);

const Article = mongoose.model("Article", articleSchema);

export default Article;