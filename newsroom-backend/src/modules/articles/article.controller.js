import mongoose from "mongoose";
import Article from "./article.model.js";
import { articleQuerySchema } from "./article.validation.js";
import { cleanupOldArticles } from "./article.service.js";

export const getArticles = async (req, res) => {
  const parsed = articleQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid query parameters",
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const {
    page,
    limit,
    status,
    category,
    language,
    q,
    sourceId,
    sort,
  } = parsed.data;

  const filter = {};

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (language) filter.language = language;

  if (sourceId) {
    filter["articleSources.sourceId"] = sourceId;
  }

  if (q) {
    filter.$text = { $search: q };
  }

  const sortOrder = sort === "oldest" ? 1 : -1;

  const [articles, total] = await Promise.all([
    Article.find(filter)
      .populate("articleSources.sourceId", "name category")
      .sort({ publishedAt: sortOrder, createdAt: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Article.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: articles,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getArticleById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid article ID",
    });
  }

  const article = await Article.findById(req.params.id).populate(
    "articleSources.sourceId",
    "name category feedUrl"
  );

  if (!article) {
    return res.status(404).json({
      success: false,
      message: "Article not found",
    });
  }

  return res.status(200).json({
    success: true,
    data: article,
  });
};

export const updateArticleStatus = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid article ID",
    });
  }

  const article = await Article.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!article) {
    return res.status(404).json({
      success: false,
      message: "Article not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Article status updated successfully",
    data: article,
  });
};

export const cleanupArticlesController = async (req, res) => {
  const { maxAgeHours, dryRun } = req.body || {};

  const result = await cleanupOldArticles({
    maxAgeHours,
    dryRun,
  });

  return res.status(200).json({
    success: true,
    message: dryRun
      ? `Dry run complete: ${result.deletableCount} articles eligible for cleanup`
      : `Cleaned up ${result.deletedCount} articles older than ${result.maxAgeHours} hours`,
    data: result,
  });
};