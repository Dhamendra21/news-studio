
import mongoose from "mongoose";

const youtubeOAuthStateSchema = new mongoose.Schema(
    {
        state: {
            type: String,
            required: true,
            unique: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        expiresAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

youtubeOAuthStateSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const YouTubeOAuthState = mongoose.model(
    "YouTubeOAuthState",
    youtubeOAuthStateSchema
);

export default YouTubeOAuthState;