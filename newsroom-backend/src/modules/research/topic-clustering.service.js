
import mongoose from "mongoose";

import Article from "../articles/article.model.js";
import Source from "../sources/source.model.js";
import ResearchTopic from "./research-topic.model.js";
import TopicArticle from "./topic-article.model.js";

const CONFIG = {
  MIN_MATCH_SCORE: 35,
  MAX_CANDIDATE_TOPICS: 200,
  ARTICLE_BATCH_SIZE: 100,
  MAX_KEYWORDS_PER_ARTICLE: 30,
};

const STOP_WORDS = new Set([
  "और", "का", "की", "के", "में", "से", "को", "पर",
  "है", "हैं", "था", "थी", "थे", "लिए", "द्वारा",
  "एक", "यह", "वह", "अब", "भी", "तो", "तक",
  "ने", "इस", "उस", "अपना", "अपने", "अपनी",
  "साथ", "बाद", "पहले", "किया", "करने",
  "the", "a", "an", "and", "or", "of", "in", "on",
  "to", "for", "with", "by", "from", "is", "are",
  "was", "were", "has", "have", "had", "will",
  "this", "that", "these", "those", "as", "at",
]);

// Cache source country lookups during a clustering run.
const sourceCountryCache = new Map();

const normalizeText = (text = "") => {
  return String(text)
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const extractKeywords = (text = "") => {
  return [
    ...new Set(
      normalizeText(text)
        .split(" ")
        .filter(
          (word) =>
            word.length >= 2 &&
            !STOP_WORDS.has(word)
        )
    ),
  ].slice(0, CONFIG.MAX_KEYWORDS_PER_ARTICLE);
};

const calculateSimilarity = (articleKeywords, topicKeywords) => {
  if (!articleKeywords.length || !topicKeywords.length) {
    return 0;
  }

  const articleSet = new Set(articleKeywords);
  const topicSet = new Set(topicKeywords);

  let intersection = 0;

  for (const keyword of articleSet) {
    if (topicSet.has(keyword)) {
      intersection++;
    }
  }

  const union = new Set([
    ...articleSet,
    ...topicSet,
  ]).size;

  const jaccardScore = intersection / union;
  const overlapScore =
    intersection / Math.min(articleSet.size, topicSet.size);

  return Math.round(
    (jaccardScore * 0.6 + overlapScore * 0.4) * 100
  );
};

const buildArticleText = (article) => {
  return [
    article.title,
    article.description,
  ]
    .filter(Boolean)
    .join(" ");
};

const getSourceId = (source) => {
  if (!source) return null;

  // Handles both populated and unpopulated references.
  return source._id || source;
};

const getArticleRegion = async (article) => {
  const sourceIds = [
    ...new Set(
      (article.articleSources || [])
        .map((item) => getSourceId(item.sourceId))
        .filter(Boolean)
        .map((id) => id.toString())
    ),
  ];

  if (!sourceIds.length) {
    return "India";
  }

  const missingIds = sourceIds.filter(
    (id) => !sourceCountryCache.has(id)
  );

  if (missingIds.length) {
    const sources = await Source.find({
      _id: {
        $in: missingIds,
      },
    })
      .select("_id country")
      .lean();

    for (const source of sources) {
      sourceCountryCache.set(
        source._id.toString(),
        source.country || "India"
      );
    }

    for (const id of missingIds) {
      if (!sourceCountryCache.has(id)) {
        sourceCountryCache.set(id, "India");
      }
    }
  }

  return (
    sourceCountryCache.get(sourceIds[0]) || "India"
  );
};

const findBestMatchingTopic = async ({
  keywords,
  category,
  language,
  region,
}) => {
  const compatibleCategories = [
    ...new Set([category, "GENERAL", "LOCAL"]),
  ];

  const candidates = await ResearchTopic.find({
    status: "ACTIVE",
    language,
    region,
    category: {
      $in: compatibleCategories,
    },
  })
    .sort({ lastUpdatedAt: -1 })
    .limit(CONFIG.MAX_CANDIDATE_TOPICS)
    .lean();

  let bestTopic = null;
  let bestScore = 0;

  for (const topic of candidates) {
    const score = calculateSimilarity(
      keywords,
      topic.keywords || []
    );

    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  if (!bestTopic || bestScore < CONFIG.MIN_MATCH_SCORE) {
    return null;
  }

  return {
    topic: bestTopic,
    score: bestScore,
  };
};

const createTopic = async ({
  article,
  keywords,
  region,
}) => {
  return ResearchTopic.create({
    title: article.title,
    normalizedTitle: normalizeText(article.title),
    keywords,
    category: article.category || "GENERAL",
    language: (article.language || "hi").toLowerCase(),
    region,
    articleCount: 0,
    sourceCount: 0,
    firstSeenAt: article.publishedAt || new Date(),
    lastUpdatedAt: new Date(),
    latestArticleAt: article.publishedAt || new Date(),
    lastClusteredAt: new Date(),
    status: "ACTIVE",
  });
};

const assignArticleToTopic = async ({
  article,
  topic,
  relevanceScore,
  matchMethod,
}) => {
  try {
    await TopicArticle.create({
      topicId: topic._id,
      articleId: article._id,
      relevanceScore,
      matchMethod,
    });

    return true;
  } catch (error) {
    if (error.code === 11000) {
      return false;
    }

    throw error;
  }
};

// Add new keywords without replacing the existing topic keywords.
const updateTopicKeywords = async (topicId, keywords) => {
  if (!keywords.length) return;

  await ResearchTopic.updateOne(
    { _id: topicId },
    {
      $addToSet: {
        keywords: {
          $each: keywords,
        },
      },
    }
  );
};

// Recalculate statistics once for all affected topics.
// This avoids running a full aggregation for every article.
export const updateTopicStatsBatch = async (topicIds) => {
  const uniqueTopicIds = [
    ...new Map(
      topicIds.map((id) => [id.toString(), id])
    ).values(),
  ];

  if (!uniqueTopicIds.length) return;

  const stats = await TopicArticle.aggregate([
    {
      $match: {
        topicId: {
          $in: uniqueTopicIds.map(
            (id) => new mongoose.Types.ObjectId(id)
          ),
        },
      },
    },
    {
      $lookup: {
        from: Article.collection.name,
        localField: "articleId",
        foreignField: "_id",
        as: "article",
      },
    },
    {
      $unwind: "$article",
    },
    {
      $unwind: {
        path: "$article.articleSources",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $group: {
        _id: "$topicId",
        articleCount: {
          $sum: {
            $cond: [
              { $eq: ["$article.articleSources", null] },
              0,
              0,
            ],
          },
        },
        articleIds: {
          $addToSet: "$articleId",
        },
        sourceIds: {
          $addToSet: "$article.articleSources.sourceId",
        },
        latestArticleAt: {
          $max: "$article.publishedAt",
        },
        firstSeenAt: {
          $min: "$article.publishedAt",
        },
      },
    },
    {
      $project: {
        articleCount: {
          $size: "$articleIds",
        },
        sourceCount: {
          $size: {
            $setDifference: [
              "$sourceIds",
              [null],
            ],
          },
        },
        latestArticleAt: 1,
        firstSeenAt: 1,
      },
    },
  ]);

  if (!stats.length) return;

  const operations = stats.map((item) => ({
    updateOne: {
      filter: {
        _id: item._id,
      },
      update: {
        $set: {
          articleCount: item.articleCount,
          sourceCount: item.sourceCount,
          lastUpdatedAt: new Date(),
          lastClusteredAt: new Date(),
          ...(item.latestArticleAt && {
            latestArticleAt: item.latestArticleAt,
          }),
          ...(item.firstSeenAt && {
            firstSeenAt: item.firstSeenAt,
          }),
        },
      },
    },
  }));

  await ResearchTopic.bulkWrite(operations);
};

// Internal function lets batch processing defer statistics updates.
const clusterArticleInternal = async (
  article,
  affectedTopicIds
) => {
  if (!article?._id || !article.title) {
    return {
      success: false,
      reason: "INVALID_ARTICLE",
    };
  }

  const alreadyAssigned = await TopicArticle.exists({
    articleId: article._id,
  });

  if (alreadyAssigned) {
    return {
      success: true,
      skipped: true,
      reason: "ALREADY_CLUSTERED",
    };
  }

  const keywords = extractKeywords(
    buildArticleText(article)
  );

  if (!keywords.length) {
    return {
      success: false,
      reason: "INSUFFICIENT_KEYWORDS",
    };
  }

  const language = (
    article.language || "hi"
  ).toLowerCase();

  const category = article.category || "GENERAL";
  const region = await getArticleRegion(article);

  const match = await findBestMatchingTopic({
    keywords,
    category,
    language,
    region,
  });

  let topic;
  let relevanceScore;
  let matchMethod;
  let isNewTopic = false;

  if (match) {
    topic = match.topic;
    relevanceScore = match.score;
    matchMethod = "KEYWORD_OVERLAP";
  } else {
    topic = await createTopic({
      article,
      keywords,
      region,
    });

    relevanceScore = 100;
    matchMethod = "NEW_TOPIC";
    isNewTopic = true;
  }

  const assigned = await assignArticleToTopic({
    article,
    topic,
    relevanceScore,
    matchMethod,
  });

  if (!assigned) {
    // Clean up a newly created topic if another process
    // assigned this article first and the topic is still empty.
    if (isNewTopic) {
      const hasMappings = await TopicArticle.exists({
        topicId: topic._id,
      });

      if (!hasMappings) {
        await ResearchTopic.deleteOne({
          _id: topic._id,
        });
      }
    }

    return {
      success: true,
      skipped: true,
      reason: "ALREADY_CLUSTERED",
    };
  }

  if (!isNewTopic) {
    await updateTopicKeywords(topic._id, keywords);
  }

  affectedTopicIds.add(topic._id.toString());

  return {
    success: true,
    topicId: topic._id,
    topicTitle: topic.title,
    relevanceScore,
    isNewTopic,
  };
};

export const clusterArticle = async (article) => {
  const affectedTopicIds = new Set();

  const result = await clusterArticleInternal(
    article,
    affectedTopicIds
  );

  if (affectedTopicIds.size) {
    await updateTopicStatsBatch(
      [...affectedTopicIds]
    );
  }

  return result;
};

export const clusterArticles = async (articles = []) => {
  const results = {
    processed: 0,
    assigned: 0,
    newTopics: 0,
    skipped: 0,
    failed: 0,
  };

  const affectedTopicIds = new Set();

  for (const article of articles) {
    results.processed++;

    try {
      const result = await clusterArticleInternal(
        article,
        affectedTopicIds
      );

      if (result.success && !result.skipped) {
        results.assigned++;

        if (result.isNewTopic) {
          results.newTopics++;
        }
      } else {
        results.skipped++;
      }
    } catch (error) {
      results.failed++;

      console.error("Article clustering failed:", {
        articleId: article?._id,
        message: error.message,
      });
    }
  }

  if (affectedTopicIds.size) {
    await updateTopicStatsBatch(
      [...affectedTopicIds]
    );
  }

  return results;
};

export const clusterUnassignedArticles = async ({
  batchSize = CONFIG.ARTICLE_BATCH_SIZE,
} = {}) => {
  const safeBatchSize = Math.min(
    Math.max(
      Number(batchSize) || CONFIG.ARTICLE_BATCH_SIZE,
      1
    ),
    500
  );

  // Find articles without a TopicArticle mapping.
  // This avoids loading every assigned article ID into memory.
  const articles = await Article.aggregate([
    {
      $match: {
        status: {
          $ne: "ARCHIVED",
        },
      },
    },
    {
      $lookup: {
        from: TopicArticle.collection.name,
        let: {
          currentArticleId: "$_id",
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: [
                  "$articleId",
                  "$$currentArticleId",
                ],
              },
            },
          },
          {
            $limit: 1,
          },
        ],
        as: "topicMapping",
      },
    },
    {
      $match: {
        topicMapping: {
          $eq: [],
        },
      },
    },
    {
      $sort: {
        publishedAt: -1,
        _id: -1,
      },
    },
    {
      $limit: safeBatchSize,
    },
    {
      $project: {
        topicMapping: 0,
      },
    },
  ]);

  // Clear per-run cache to avoid stale source metadata.
  sourceCountryCache.clear();

  return clusterArticles(articles);
};
