
import mongoose from "mongoose";

const growthReportSchema = new mongoose.Schema(
    {
        channelId: {
            type: String,
            required: true,
            index: true,
        },

        reportDate: {
            type: String,
            required: true,
        },

        timezone: {
            type: String,
            default: "Asia/Kolkata",
        },

        periodDays: {
            type: Number,
            default: 30,
        },

        status: {
            type: String,
            enum: ["GENERATING", "COMPLETED", "FAILED"],
            default: "GENERATING",
        },
        generationToken: {
            type: String,
            default: null,
        },

        lockExpiresAt: {
            type: Date,
            default: null,
        },
        analysis: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },

        dataAvailability: {
            totalModules: Number,
            successfulModules: Number,
            unavailableModules: Number,
            isComplete: Boolean,
        },

        ai: {
            provider: {
                type: String,
                default: "GEMINI",
            },
            model: String,
            usage: {
                promptTokenCount: Number,
                candidatesTokenCount: Number,
                totalTokenCount: Number,
            },
        },

        error: {
            type: String,
            default: null,
        },

        generatedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// One report per channel per IST calendar date.
growthReportSchema.index(
    { channelId: 1, reportDate: 1 },
    { unique: true }
);

growthReportSchema.index({
    channelId: 1,
    reportDate: -1,
});

growthReportSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 }
);

const YouTubeGrowthReport =
    mongoose.models.YouTubeGrowthReport ||
    mongoose.model("YouTubeGrowthReport", growthReportSchema);

export default YouTubeGrowthReport;
