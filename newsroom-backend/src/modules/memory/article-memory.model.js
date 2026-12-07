
import mongoose from "mongoose";

const entitySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        type: {
            type: String,
            default: "OTHER",
            trim: true,
        },
    },
    { _id: false }
);

const mediaAssetSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: [
                "IMAGE",
                "VIDEO",
                "AUDIO",
                "DOCUMENT",
                "INFOGRAPHIC",
                "OTHER",
            ],
            required: true,
        },

        url: {
            type: String,
            required: true,
            trim: true,
        },

        thumbnailUrl: {
            type: String,
            default: null,
        },

        title: {
            type: String,
            default: "",
        },

        description: {
            type: String,
            default: "",
        },

        mimeType: {
            type: String,
            default: null,
        },

        durationSeconds: {
            type: Number,
            default: null,
            min: 0,
        },

        width: {
            type: Number,
            default: null,
            min: 0,
        },

        height: {
            type: Number,
            default: null,
            min: 0,
        },

        sourceUrl: {
            type: String,
            default: null,
        },

        attribution: {
            type: String,
            default: "",
        },

        rightsStatus: {
            type: String,
            enum: [
                "UNKNOWN",
                "EDITORIAL_USE_ALLOWED",
                "LICENSE_REQUIRED",
                "PUBLIC_DOMAIN",
                "LICENSED",
                "RESTRICTED",
            ],
            default: "UNKNOWN",
        },

        isPrimary: {
            type: Boolean,
            default: false,
        },

        discoveredAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: true }
);


const articleMemorySchema = new mongoose.Schema(
    {
        articleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Article",
            required: true,
            unique: true,
            index:true
        },

        // Temporary extracted article content
        rawContent: {
            type: String,
            default: "",
        },

        // AI-generated temporary research data
        summary: {
            type: String,
            default: "",
        },

        keyFacts: {
            type: [String],
            default: [],
        },

        entities: {
            type: [entitySchema],
            default: [],
        },

        researchNotes: {
            type: String,
            default: "",
        },
        mediaAssets: {
            type: [mediaAssetSchema],
            default: [],
        },
        aiMetadata: {
            provider: {
                type: String,
                default: "gemini",
            },
            model: {
                type: String,
                default: null,
            },
            generatedAt: {
                type: Date,
                default: null,
            },
        },

        // MongoDB TTL expiration timestamp
        expiresAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// One temporary memory document per article
// articleMemorySchema.index(
//     { articleId: 1 },
//     { unique: true }
// );

// Automatically delete expired memory documents
articleMemorySchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const ArticleMemory = mongoose.model(
    "ArticleMemory",
    articleMemorySchema
);




export default ArticleMemory;
