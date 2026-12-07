
import mongoose from "mongoose";

const topicArticleSchema = new mongoose.Schema(
    {
        topicId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ResearchTopic",
            required: true,
            index: true,
        },

        articleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Article",
            required: true,
            unique: true,
        },

        relevanceScore: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        matchMethod: {
            type: String,
            enum: [
                "NEW_TOPIC",
                "KEYWORD_OVERLAP",
                "MANUAL",
            ],
            required: true,
        },

        assignedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

// Efficiently fetch all articles belonging to a topic.
topicArticleSchema.index({
    topicId: 1,
    assignedAt: -1,
});

// Prevent duplicate article-topic assignments.
// topicArticleSchema.index(
//     { articleId: 1 },
//     { unique: true }
// );

const TopicArticle = mongoose.model(
    "TopicArticle",
    topicArticleSchema
);

export default TopicArticle;
