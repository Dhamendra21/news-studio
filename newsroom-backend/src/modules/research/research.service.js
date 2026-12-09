import mongoose from "mongoose";
import ResearchTopic from "./research-topic.model.js";
import TopicArticle from "./topic-article.model.js";
import Article from "../articles/article.model.js";
import Source from "../sources/source.model.js";
import { collectAllActiveSources } from "../collector/collector.service.js";
import { clusterUnassignedArticles } from "./topic-clustering.service.js";
import { dispatchAITask, TASK_TYPES } from "../ai/ai-gateway.service.js";

const VALID_CATEGORIES = new Set([
  "GENERAL",
  "LOCAL",
  "POLITICS",
  "BUSINESS",
  "SPORTS",
  "ENTERTAINMENT",
  "TECHNOLOGY",
  "EDUCATION",
  "HEALTH",
]);

const normalizeTitleText = (text = "") =>
  String(text)
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const cleanAndParseJSON = (text) => {
  if (!text) return null;
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    return null;
  }
};

export const getResearchTopics = async ({
  page = 1,
  limit = 20,
  status = "ACTIVE",
  category,
  search,
} = {}) => {
  const query = {};
  if (status && status !== "ALL") query.status = status;
  if (category && category !== "ALL") query.category = category;
  if (search) {
    query.title = { $regex: search, $options: "i" };
  }

  const skip = (page - 1) * limit;

  const [topics, total] = await Promise.all([
    ResearchTopic.find(query)
      .sort({ priorityScore: -1, lastUpdatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ResearchTopic.countDocuments(query),
  ]);

  const enrichedTopics = topics.map((t) => ({
    ...t,
    verifiedAt: t.lastClusteredAt || t.lastUpdatedAt || t.updatedAt || t.createdAt,
  }));

  return {
    topics: enrichedTopics,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getResearchReportByTopicId = async (topicId) => {
  if (!mongoose.isValidObjectId(topicId)) {
    throw new Error("Invalid topic ID");
  }

  const topic = await ResearchTopic.findById(topicId).lean();
  if (!topic) {
    throw new Error("Research topic not found");
  }

  // Fetch all articles clustered into this topic
  const topicArticles = await TopicArticle.find({ topicId })
    .sort({ relevanceScore: -1 })
    .lean();

  const articleIds = topicArticles.map((ta) => ta.articleId);

  let articles = await Article.find({ _id: { $in: articleIds } })
    .populate("articleSources.sourceId", "name feedUrl siteUrl category")
    .lean();

  // Fallback: if an AI-synthesized topic has no direct TopicArticle rows yet, match recent articles by keywords
  if (articles.length === 0 && Array.isArray(topic.keywords) && topic.keywords.length > 0) {
    const escaped = topic.keywords
      .slice(0, 6)
      .map((k) => String(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .filter(Boolean);
    if (escaped.length > 0) {
      const regex = new RegExp(escaped.join("|"), "i");
      articles = await Article.find({
        status: { $ne: "ARCHIVED" },
        $or: [{ title: regex }, { description: regex }],
      })
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(5)
        .populate("articleSources.sourceId", "name feedUrl siteUrl category")
        .lean();
    }
  }

  // Aggregate verified source references and timeline
  const sourceMap = new Map();
  const timeline = [];
  const importantQuotesAndStats = [];

  for (const art of articles) {
    timeline.push({
      articleId: art._id,
      title: art.title,
      publishedAt: art.publishedAt || art.createdAt,
      source: art.articleSources?.[0]?.sourceId?.name || "News Wire",
      url: art.originalUrl,
    });

    for (const as of art.articleSources || []) {
      const srcName = as.sourceId?.name || "News Wire";
      if (!sourceMap.has(srcName)) {
        sourceMap.set(srcName, {
          sourceName: srcName,
          sourceUrl: as.articleUrl || art.originalUrl,
          articleCount: 1,
        });
      } else {
        sourceMap.get(srcName).articleCount++;
      }
    }
  }

  // Sort timeline chronologically
  timeline.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  return {
    topic,
    articles: articles.map((a) => ({
      _id: a._id,
      title: a.title,
      description: a.description,
      originalUrl: a.originalUrl,
      publishedAt: a.publishedAt,
      category: a.category,
      language: a.language,
      sources: (a.articleSources || []).map((s) => ({
        name: s.sourceId?.name || "Verified Wire",
        url: s.articleUrl || a.originalUrl,
      })),
    })),
    sources: Array.from(sourceMap.values()),
    timeline,
    articleCount: articles.length,
    sourceCount: sourceMap.size,
  };
};

/**
 * Perform fresh RSS collection, cluster unassigned articles, and run AI topic research
 * to discover and score new grounded news topics.
 */
export const discoverResearchTopics = async ({
  focus = "",
  limit = 5,
  skipCollect = false,
} = {}) => {
  let collectedNewArticles = 0;
  let clusteredAssigned = 0;

  // 1. Collect fresh RSS wire articles (best-effort)
  if (!skipCollect) {
    try {
      const collectRes = await collectAllActiveSources();
      if (Array.isArray(collectRes?.results)) {
        collectedNewArticles = collectRes.results.reduce(
          (sum, r) => sum + (Number(r.newCount) || 0),
          0
        );
      }
    } catch (err) {
      console.warn("[AI Research] RSS collection warning:", err.message);
    }
  }

  // 2. Cluster any unassigned articles in DB
  try {
    const clusterRes = await clusterUnassignedArticles({ batchSize: 150 });
    clusteredAssigned = Number(clusterRes?.assigned) || 0;
  } catch (err) {
    console.warn("[AI Research] Unassigned clustering warning:", err.message);
  }

  // 3. Gather recent wire articles & existing active topics for AI synthesis
  const [recentArticles, existingTopics] = await Promise.all([
    Article.find({ status: { $ne: "ARCHIVED" } })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(50)
      .populate("articleSources.sourceId", "name")
      .lean(),
    ResearchTopic.find({ status: "ACTIVE" })
      .sort({ lastUpdatedAt: -1 })
      .limit(40)
      .select("_id title normalizedTitle summary priorityScore articleCount sourceCount")
      .lean(),
  ]);

  const now = new Date();
  const safeLimit = Math.max(1, Math.min(Number(limit) || 5, 8));
  const cleanFocus = typeof focus === "string" ? focus.trim() : "";

  const existingNormalizedSet = new Set(
    existingTopics.map((t) => t.normalizedTitle || normalizeTitleText(t.title))
  );

  // Track which articles are already assigned so we prioritize fresh/unrepresented stories
  const assignedDocs = await TopicArticle.find({
    articleId: { $in: recentArticles.map((a) => a._id) },
  })
    .select("articleId")
    .lean();
  const assignedArticleSet = new Set(assignedDocs.map((d) => d.articleId.toString()));

  const prioritizedArticles = [
    ...recentArticles.filter((a) => !assignedArticleSet.has(a._id.toString())),
    ...recentArticles.filter((a) => assignedArticleSet.has(a._id.toString())),
  ].slice(0, 35);

  const discoveredTopics = [];
  let enrichedCount = 0;

  // 4. Ask Gemini to synthesize new, non-duplicate, high-potential newsroom topics from wire articles
  if (prioritizedArticles.length > 0) {
    try {
      const articleListText = prioritizedArticles
        .map((art, idx) => {
          const src = art.articleSources?.[0]?.sourceId?.name || "Wire";
          const desc = (art.description || "").replace(/\s+/g, " ").slice(0, 180);
          return `[${idx}] ${art.title} | ${desc} (Source: ${src})`;
        })
        .join("\n");

      const existingTitlesText = existingTopics
        .slice(0, 25)
        .map((t) => `- ${t.title}`)
        .join("\n");

      const prompt = `
You are a Senior Indian Digital Newsroom Research Director.
Analyze the latest collected news wire articles below and synthesize up to ${safeLimit} NEW, high-impact verified news topics for Hindi/Hinglish YouTube Shorts & news explainers.

${cleanFocus ? `USER RESEARCH FOCUS: Prioritize topics related to "${cleanFocus}" if supported by the wire articles (or surface the strongest breaking angles).\n` : ""}
EXISTING TOPICS ALREADY IN STUDIO (DO NOT DUPLICATE THESE):
${existingTitlesText || "None yet"}

RECENT WIRE ARTICLES:
${articleListText}

RULES:
1. Each topic MUST be strictly grounded in one or more articles from the list above (cite their [index] numbers in articleIndices).
2. Do NOT repeat or slightly reword any topic listed under EXISTING TOPICS. Find uncovered stories, fresh developments, or distinct angles from the articles.
3. Write the topic "title" in crisp Hindi newsroom style (10-16 words max) and "summary" as a 1-2 sentence factual synthesis in Hindi/English.
4. Category MUST be one of: GENERAL, LOCAL, POLITICS, BUSINESS, SPORTS, ENTERTAINMENT, TECHNOLOGY, EDUCATION, HEALTH.
5. Score priorityScore (70-98) and trendScore (65-98) based on urgency, public impact, and multi-source evidence.

Respond ONLY with a single valid JSON object (no markdown):
{
  "topics": [
    {
      "title": "Crisp newsroom topic headline",
      "summary": "1-2 sentence factual summary grounded in the cited articles",
      "category": "GENERAL",
      "keywords": ["keyword1", "keyword2", "keyword3"],
      "priorityScore": 88,
      "trendScore": 85,
      "articleIndices": [0, 3]
    }
  ]
}
`;

      const aiRes = await dispatchAITask({
        taskType: TASK_TYPES.NEWS_RESEARCH,
        prompt,
        format: "json",
      });
      const parsed = cleanAndParseJSON(aiRes.text);
      const aiTopics = Array.isArray(parsed?.topics) ? parsed.topics : [];

      for (const item of aiTopics.slice(0, safeLimit)) {
        const rawTitle = String(item?.title || "").trim();
        if (!rawTitle) continue;

        const norm = normalizeTitleText(rawTitle);
        if (!norm || existingNormalizedSet.has(norm)) continue;

        const indices = Array.isArray(item.articleIndices)
          ? item.articleIndices.filter(
              (idx) => Number.isInteger(idx) && idx >= 0 && idx < prioritizedArticles.length
            )
          : [];
        const matchedArticles = indices.map((idx) => prioritizedArticles[idx]);

        const uniqueSources = new Set(
          matchedArticles
            .flatMap((a) => (a.articleSources || []).map((s) => s.sourceId?._id?.toString() || s.sourceId?.toString()))
            .filter(Boolean)
        );

        const category = VALID_CATEGORIES.has(String(item.category || "").toUpperCase())
          ? String(item.category).toUpperCase()
          : "GENERAL";

        const keywords = Array.isArray(item.keywords)
          ? item.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 10)
          : [];

        const latestPub = matchedArticles
          .map((a) => new Date(a.publishedAt || a.createdAt || now))
          .sort((a, b) => b - a)[0] || now;

        const newTopic = await ResearchTopic.create({
          title: rawTitle.slice(0, 300),
          normalizedTitle: norm.slice(0, 300),
          summary: String(item.summary || "").trim().slice(0, 3000),
          keywords,
          category,
          language: "hi",
          region: "India",
          articleCount: Math.max(1, matchedArticles.length),
          sourceCount: Math.max(1, uniqueSources.size),
          firstSeenAt: latestPub,
          latestArticleAt: latestPub,
          lastUpdatedAt: now,
          lastClusteredAt: now,
          priorityScore: Math.max(60, Math.min(99, Number(item.priorityScore) || 85)),
          trendScore: Math.max(50, Math.min(99, Number(item.trendScore) || 82)),
          status: "ACTIVE",
        });

        existingNormalizedSet.add(norm);

        // Link any unassigned matched articles to this new topic
        for (const art of matchedArticles) {
          if (!assignedArticleSet.has(art._id.toString())) {
            try {
              await TopicArticle.create({
                topicId: newTopic._id,
                articleId: art._id,
                relevanceScore: 90,
                matchMethod: "MANUAL",
              });
              assignedArticleSet.add(art._id.toString());
            } catch {
              // Ignore unique constraint if concurrently assigned
            }
          }
        }

        discoveredTopics.push({
          ...newTopic.toObject(),
          verifiedAt: now,
        });
      }
    } catch (err) {
      console.warn("[AI Research] Gemini topic synthesis failed:", err.message);
    }
  }

  // 5. Enrich recently clustered topics missing summary or priorityScore so they rank cleanly
  const unenrichedTopics = await ResearchTopic.find({
    status: "ACTIVE",
    $or: [{ priorityScore: { $lte: 0 } }, { summary: "" }, { lastClusteredAt: null }],
  })
    .sort({ lastUpdatedAt: -1 })
    .limit(10)
    .lean();

  for (const ut of unenrichedTopics) {
    const computedScore = Math.min(
      95,
      Math.max(70, 68 + (ut.sourceCount || 1) * 8 + (ut.articleCount || 1) * 3)
    );
    await ResearchTopic.updateOne(
      { _id: ut._id },
      {
        $set: {
          priorityScore: ut.priorityScore > 0 ? ut.priorityScore : computedScore,
          lastClusteredAt: ut.lastClusteredAt || now,
        },
      }
    );
    enrichedCount++;
  }

  return {
    createdCount: discoveredTopics.length,
    enrichedCount,
    collectedNewArticles,
    clusteredAssigned,
    topics: discoveredTopics,
  };
};

