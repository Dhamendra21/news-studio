
import mongoose from "mongoose";
import Article from "../articles/article.model.js";
import { dispatchAITask, TASK_TYPES } from "./ai-gateway.service.js";
import { saveArticleMemory } from "../memory/article-memory.service.js";

const RETENTION_MS = 24 * 60 * 60 * 1000;

export const summarizeArticle = async (articleId) => {
  if (!mongoose.isValidObjectId(articleId)) {
    throw new Error("Invalid article ID");
  }

  const article = await Article.findById(articleId);

  if (!article) {
    throw new Error("Article not found");
  }

  // Expiration is calculated from publication date,
  // or article creation date if publication date is unavailable.
  const referenceDate = article.publishedAt || article.createdAt;
  const expiresAt = new Date(
    new Date(referenceDate).getTime() + RETENTION_MS
  );

  if (expiresAt <= new Date()) {
    return {
      generated: false,
      reason: "ARTICLE_MEMORY_EXPIRED",
    };
  }

  const prompt = `
You are an editorial research assistant for a news organization.

Summarize the following news article.

Rules:
1. Do not invent facts or details.
2. Use only the information supplied below.
3. Preserve names, locations, dates and numbers accurately.
4. Clearly mention if information is incomplete.
5. Do not claim that the information is independently verified.
6. Write a concise, neutral summary.
7. Use Hindi if the article language is Hindi, otherwise use English.

ARTICLE TITLE:
${article.title}

ARTICLE DESCRIPTION:
${article.description || "No description available"}

CATEGORY:
${article.category}

LANGUAGE:
${article.language}

ORIGINAL SOURCE:
${article.originalUrl}
`;

  const aiResult = await dispatchAITask({
    taskType: TASK_TYPES.SHORT_SUMMARY,
    prompt,
  });

  const memoryResult = await saveArticleMemory(article._id, {
    summary: aiResult.text,
    rawContent: article.description || "",
    aiMetadata: {
      provider: aiResult.provider || "gemini",
      model: aiResult.model || process.env.GEMINI_MODEL || "gemini-2.5-flash",
      generatedAt: new Date(),
    },
  });

  if (!memoryResult.saved) {
    return {
      generated: false,
      reason: memoryResult.reason,
    };
  }

  return {
    generated: true,
    articleId: article._id,
    summary: aiResult.text,
    provider: aiResult.provider,
    model: aiResult.model,
    routedBy: aiResult.routedBy,
    expiresAt,
    usage: aiResult.usage,
  };
};
