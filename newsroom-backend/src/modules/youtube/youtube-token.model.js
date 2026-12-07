
import mongoose from "mongoose";

const youtubeTokenSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "primary",
            unique: true,
            required: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        accessTokenEncrypted: {
            type: String,
            required: true,
        },

        refreshTokenEncrypted: {
            type: String,
            required: true,
        },

        tokenExpiryDate: {
            type: Date,
            default: null,
        },

        tokenType: {
            type: String,
            default: "Bearer",
        },

        scopes: {
            type: [String],
            default: [],
        },

        connectedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

const YouTubeToken = mongoose.model(
    "YouTubeToken",
    youtubeTokenSchema
);

export default YouTubeToken;
