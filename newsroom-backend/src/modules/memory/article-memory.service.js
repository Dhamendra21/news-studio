
import mongoose from "mongoose";
import Article from "../articles/article.model.js";
import ArticleMemory from "./article-memory.model.js";

const MEMORY_RETENTION_HOURS = 24;
const MEMORY_RETENTION_MS = MEMORY_RETENTION_HOURS * 60 * 60 * 1000;

// Calculate expiration using publication date.
// If publication date is unavailable, use article creation date.
const calculateMemoryExpiry = (article) => {
  const baseDate = article.publishedAt || article.createdAt;

  const referenceDate = baseDate
    ? new Date(baseDate)
    : new Date();

  if (Number.isNaN(referenceDate.getTime())) {
    throw new Error("Invalid article reference date");
  }

  return new Date(referenceDate.getTime() + MEMORY_RETENTION_MS);
};

// Create or update temporary article memory
export const saveArticleMemory = async (articleId, memoryData = {}) => {
  if (!mongoose.isValidObjectId(articleId)) {
    throw new Error("Invalid article ID");
  }

  const article = await Article.findById(articleId).select(
    "publishedAt createdAt"
  );

  if (!article) {
    throw new Error("Article not found");
  }

  const now = new Date();
  const expiresAt = calculateMemoryExpiry(article);

  // Do not create memory for an already expired article
  if (expiresAt <= now) {
    return {
      saved: false,
      reason: "ARTICLE_MEMORY_EXPIRED",
    };
  }

  // Remove expired memory if MongoDB TTL has not deleted it yet
  await ArticleMemory.deleteOne({
    articleId: article._id,
    expiresAt: { $lte: now },
  });

  const allowedData = {
    rawContent: memoryData.rawContent ?? "",
    summary: memoryData.summary ?? "",
    keyFacts: Array.isArray(memoryData.keyFacts)
      ? memoryData.keyFacts
      : [],
    entities: Array.isArray(memoryData.entities)
      ? memoryData.entities
      : [],
    researchNotes: memoryData.researchNotes ?? "",
    aiMetadata: {
      provider: memoryData.aiMetadata?.provider ?? "gemini",
      model: memoryData.aiMetadata?.model ?? null,
      generatedAt: memoryData.aiMetadata?.generatedAt ?? null,
    },
  };

  const memory = await ArticleMemory.findOneAndUpdate(
    {
      articleId: article._id,
      expiresAt: { $gt: now },
    },
    {
      $set: allowedData,
      $setOnInsert: {
        articleId: article._id,
        expiresAt,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return {
    saved: true,
    memory,
  };
};

// Retrieve memory only if it has not expired
export const getArticleMemory = async (articleId) => {
  if (!mongoose.isValidObjectId(articleId)) {
    throw new Error("Invalid article ID");
  }

  return ArticleMemory.findOne({
    articleId,
    expiresAt: { $gt: new Date() },
  });
};

// Manually delete expired memories.
// This will also be used by the scheduled cleanup job later.
export const cleanupExpiredMemories = async () => {
  const result = await ArticleMemory.deleteMany({
    expiresAt: { $lte: new Date() },
  });

  return {
    deletedCount: result.deletedCount || 0,
  };
};


export const mergeArticleMediaAssets = async (
  articleId,
  incomingAssets = []
) => {
  if (!mongoose.isValidObjectId(articleId)) {
    throw new Error("Invalid article ID");
  }

  if (!Array.isArray(incomingAssets) || incomingAssets.length === 0) {
    return {
      saved: false,
      reason: "NO_MEDIA_ASSETS",
      mediaCount: 0,
    };
  }

  const article = await Article.findById(articleId).select(
    "publishedAt createdAt"
  );

  if (!article) {
    throw new Error("Article not found");
  }

  const now = new Date();
  const baseDate = article.publishedAt || article.createdAt;

  const expiresAt = new Date(
    new Date(baseDate).getTime() + 24 * 60 * 60 * 1000
  );

  if (expiresAt <= now) {
    return {
      saved: false,
      reason: "ARTICLE_MEMORY_EXPIRED",
      mediaCount: 0,
    };
  }

  // Remove expired document if TTL has not deleted it yet.
  await ArticleMemory.deleteOne({
    articleId: article._id,
    expiresAt: { $lte: now },
  });

  const existingMemory = await ArticleMemory.findOne({
    articleId: article._id,
    expiresAt: { $gt: now },
  });

  const existingAssets = existingMemory?.mediaAssets || [];

  // Deduplicate by URL while preserving existing assets.
  const mediaMap = new Map();

  for (const asset of existingAssets) {
    if (asset.url) {
      mediaMap.set(asset.url, asset);
    }
  }

  for (const asset of incomingAssets) {
    if (
      asset.url &&
      ["IMAGE", "VIDEO", "AUDIO", "DOCUMENT", "INFOGRAPHIC", "OTHER"].includes(asset.type) &&
      !mediaMap.has(asset.url)
    ) {
      mediaMap.set(asset.url, asset);
    }
  }

  // Limit temporary media references per article.
  const mediaAssets = Array.from(mediaMap.values()).slice(0, 100);

  if (existingMemory) {
    await ArticleMemory.findByIdAndUpdate(
      existingMemory._id,
      {
        $set: { mediaAssets },
      },
      { runValidators: true }
    );
  } else {
    try {
      await ArticleMemory.create({
        articleId: article._id,
        expiresAt,
        mediaAssets,
      });
    } catch (error) {
      // Handle simultaneous creation for the same article.
      if (error.code !== 11000) {
        throw error;
      }

      const concurrentMemory = await ArticleMemory.findOne({
        articleId: article._id,
        expiresAt: { $gt: now },
      });

      if (!concurrentMemory) {
        throw error;
      }

      const mergedMap = new Map(
        (concurrentMemory.mediaAssets || []).map((asset) => [
          asset.url,
          asset,
        ])
      );

      for (const asset of mediaAssets) {
        if (!mergedMap.has(asset.url)) {
          mergedMap.set(asset.url, asset);
        }
      }

      await ArticleMemory.findByIdAndUpdate(
        concurrentMemory._id,
        {
          $set: {
            mediaAssets: Array.from(mergedMap.values()).slice(0, 100),
          },
        },
        { runValidators: true }
      );
    }
  }

  return {
    saved: true,
    mediaCount: mediaAssets.length,
    expiresAt,
  };
};

