
import { summarizeArticle } from "./article-ai.service.js";

export const summarizeArticleController = async (req, res) => {
  try {
    const result = await summarizeArticle(req.params.articleId);

    if (!result.generated) {
      return res.status(410).json({
        success: false,
        message: "Article is too old for AI memory processing",
        data: result,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Article summary generated and saved to temporary memory",
      data: result,
    });
  } catch (error) {
    console.error("Article summarization error:", error.message);

    if (error.message === "Invalid article ID") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message === "Article not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(502).json({
      success: false,
      message: "Article summarization failed",
    });
  }
};
