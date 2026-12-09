import mongoose from "mongoose";

const collectionLogSchema = new mongoose.Schema(
  {
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Source",
      required: true,
    },

    status: {
      type: String,
      enum: ["SUCCESS", "PARTIAL", "FAILED"],
      required: true,
    },

    fetchedCount: {
      type: Number,
      default: 0,
    },

    newCount: {
      type: Number,
      default: 0,
    },

    duplicateCount: {
      type: Number,
      default: 0,
    },

    skippedOldCount: {
      type: Number,
      default: 0,
    },

    failedCount: {
      type: Number,
      default: 0,
    },

    error: {
      type: String,
      default: null,
    },

    startedAt: {
      type: Date,
      required: true,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

collectionLogSchema.index({ sourceId: 1, createdAt: -1 });
collectionLogSchema.index({ status: 1, createdAt: -1 });

const CollectionLog = mongoose.model(
  "CollectionLog",
  collectionLogSchema
);

export default CollectionLog;