
import mongoose from "mongoose";

const videoSchema = new mongoose.Schema(
    {
        videoId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },

        channelId: {
            type: String,
            required: true,
            index: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            default: "",
        },

        publishedAt: {
            type: Date,
            default: null,
            index: true,
        },

        thumbnails: {
            default: { type: String, default: null },
            medium: { type: String, default: null },
            high: { type: String, default: null },
            standard: { type: String, default: null },
            maxres: { type: String, default: null },
        },

        duration: {
            type: String,
            default: null,
        },

        categoryId: {
            type: String,
            default: null,
        },

        tags: {
            type: [String],
            default: [],
        },

        defaultLanguage: {
            type: String,
            default: null,
        },

        defaultAudioLanguage: {
            type: String,
            default: null,
        },

        privacyStatus: {
            type: String,
            enum: ["public", "private", "unlisted"],
            default: null,
        },

        liveBroadcastContent: {
            type: String,
            enum: ["live", "upcoming", "none"],
            default: "none",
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

        statisticsUpdatedAt: {
            type: Date,
            default: null,
        },

        lastSyncedAt: {
            type: Date,
            default: null,
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

videoSchema.index({
    channelId: 1,
    publishedAt: -1,
});

videoSchema.index({
    channelId: 1,
    "statistics.views": -1,
});

const Video = mongoose.model("Video", videoSchema);

export default Video;
