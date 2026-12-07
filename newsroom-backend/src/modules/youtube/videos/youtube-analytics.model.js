
import mongoose from "mongoose";

const youtubeAnalyticsSchema = new mongoose.Schema(
  {
    channelId: {
      type: String,
      required: true,
      index: true,
    },

    reportDate: {
      type: Date,
      required: true,
    },

    metrics: {
      views: { type: Number, default: 0 },
      engagedViews: { type: Number, default: 0 },
      estimatedMinutesWatched: { type: Number, default: 0 },
      averageViewDuration: { type: Number, default: 0 },
      averageViewPercentage: { type: Number, default: 0 },

      subscribersGained: { type: Number, default: 0 },
      subscribersLost: { type: Number, default: 0 },

      likes: { type: Number, default: 0 },
      comments: { type: Number, default: 0 },
      shares: { type: Number, default: 0 },
    },

    lastSyncedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One channel report per day
youtubeAnalyticsSchema.index(
  { channelId: 1, reportDate: 1 },
  { unique: true }
);

const YouTubeAnalytics = mongoose.model(
  "YouTubeAnalytics",
  youtubeAnalyticsSchema
);

export default YouTubeAnalytics;
