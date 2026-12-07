
import mongoose from "mongoose";

const youtubeVideoAnalyticsSchema = new mongoose.Schema(
  {
    channelId: {
      type: String,
      required: true,
      index: true,
    },

    videoId: {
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

// One video report per day
youtubeVideoAnalyticsSchema.index(
  { videoId: 1, reportDate: 1 },
  { unique: true }
);

youtubeVideoAnalyticsSchema.index({
  channelId: 1,
  reportDate: -1,
});

const YouTubeVideoAnalytics = mongoose.model(
  "YouTubeVideoAnalytics",
  youtubeVideoAnalyticsSchema
);

export default YouTubeVideoAnalytics;
