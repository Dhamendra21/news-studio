
import mongoose from "mongoose";

const videoSnapshotSchema = new mongoose.Schema(
  {
    videoId: {
      type: String,
      required: true,
      index: true,
    },

    channelId: {
      type: String,
      required: true,
      index: true,
    },

    snapshotDate: {
      type: Date,
      required: true,
    },

    statistics: {
      views: {
        type: Number,
        default: 0,
      },
      likes: {
        type: Number,
        default: 0,
      },
      comments: {
        type: Number,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

// One snapshot per video per day
videoSnapshotSchema.index(
  { videoId: 1, snapshotDate: 1 },
  { unique: true }
);

// Useful for channel-level historical analytics
videoSnapshotSchema.index({
  channelId: 1,
  snapshotDate: -1,
});

const VideoSnapshot = mongoose.model(
  "VideoSnapshot",
  videoSnapshotSchema
);

export default VideoSnapshot;
