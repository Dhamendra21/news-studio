import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    feedUrl: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      maxlength: 2048,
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

    country: {
      type: String,
      default: "India",
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    lastFetchedAt: {
      type: Date,
      default: null,
    },

    lastFetchStatus: {
      type: String,
      enum: ["SUCCESS", "PARTIAL", "FAILED", "PENDING"],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

sourceSchema.index({ isActive: 1, createdAt: -1 });
sourceSchema.index({ category: 1 });

const Source = mongoose.model("Source", sourceSchema);

export default Source;