
import mongoose from "mongoose";
import {
  getArticleMemory,
  cleanupExpiredMemories,
} from "./article-memory.service.js";

export const getArticleMemoryController = async (req, res) => {
  try {
    const { articleId } = req.params;

    if (!mongoose.isValidObjectId(articleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid article ID",
      });
    }

    const memory = await getArticleMemory(articleId);

    if (!memory) {
      return res.status(404).json({
        success: false,
        message: "Article memory not found or expired",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        articleId: memory.articleId,
        summary: memory.summary,
        keyFacts: memory.keyFacts,
        entities: memory.entities,
        researchNotes: memory.researchNotes,
        aiMetadata: memory.aiMetadata,
        expiresAt: memory.expiresAt,
      },
    });
  } catch (error) {
    console.error("Memory retrieval error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve article memory",
    });
  }
};


export const runMemoryCleanupController = async (req, res) => {
  try {
    const result = await cleanupExpiredMemories();

    return res.status(200).json({
      success: true,
      message: "Expired article memories cleaned successfully",
      data: result,
    });
  } catch (error) {
    console.error("Memory cleanup error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Memory cleanup failed",
    });
  }
};
