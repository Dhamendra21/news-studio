import crypto from "node:crypto";
import { env } from "../../config/env.js";
import Article from "./article.model.js";
import ArticleMemory from "../memory/article-memory.model.js";
import ContentBrief from "../content-briefs/content-brief.model.js";
import ContentPackage from "../content-packages/content-package.model.js";
import NewspaperEdition from "../newspaper/newspaper-edition.model.js";
import TopicArticle from "../research/topic-article.model.js";
import ResearchTopic from "../research/research-topic.model.js";
import { updateTopicStatsBatch } from "../research/topic-clustering.service.js";

const TRACKING_PARAMS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "fbclid",
    "gclid",
];

export const normalizeArticleUrl = (rawUrl) => {
    const url = new URL(rawUrl);

    url.hash = "";

    for (const param of TRACKING_PARAMS) {
        url.searchParams.delete(param);
    }

    url.hostname = url.hostname.toLowerCase();

    if (url.pathname.length > 1) {
        url.pathname = url.pathname.replace(/\/+$/, "");
    }

    url.searchParams.sort();

    return url.toString();
};

const normalizeText = (value = "") => {
    return value
        .toLowerCase()
        .normalize("NFKC")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
        .replace(/\s+/g, " ");
};

export const createContentHash = (title, publishedAt) => {
    const normalizedTitle = normalizeText(title);

    const date = publishedAt
        ? new Date(publishedAt).toISOString().slice(0, 10)
        : "unknown-date";

    return crypto
        .createHash("sha256")
        .update(`${normalizedTitle}|${date}`)
        .digest("hex");
};

export const saveCollectedArticle = async ({
    sourceId,
    title,
    description = "",
    originalUrl,
    author = null,
    imageUrl = null,
    publishedAt = null,
    category = "GENERAL",
    language = "hi",
}) => {
    if (!title?.trim() || !originalUrl || !sourceId) {
        throw new Error("sourceId, title and originalUrl are required");
    }

    const normalizedUrl = normalizeArticleUrl(originalUrl);

    const parsedDate = publishedAt ? new Date(publishedAt) : null;

    const validPublishedAt =
        parsedDate && !Number.isNaN(parsedDate.getTime())
            ? parsedDate
            : null;

    const contentHash = createContentHash(title, validPublishedAt);

    const now = new Date();

    // First check: exact normalized URL.
    let article = await Article.findOne({ normalizedUrl });

    // Second check: same normalized headline and publication date.
    if (!article && validPublishedAt) {
        article = await Article.findOne({ contentHash });
    }
    if (article) {
        const alreadyLinked = article.articleSources.some(
            (item) =>
                item.sourceId.toString() === sourceId.toString() &&
                item.normalizedUrl === normalizedUrl
        );

        if (alreadyLinked) {
            const sourceEntry = article.articleSources.find(
                (item) => item.sourceId.toString() === sourceId.toString()
            );

            sourceEntry.lastSeenAt = now;
        } else {
            article.articleSources.push({
                sourceId,
                articleUrl: originalUrl,
                normalizedUrl,
                firstSeenAt: now,
                lastSeenAt: now,
            });
        }

        await article.save();

        return {
            article,
            isNew: false,
            duplicate: true,
        };
    }

    try {
        article = await Article.create({
            title: title.trim(),
            description,
            originalUrl,
            normalizedUrl,
            contentHash,
            author,
            imageUrl,
            publishedAt: validPublishedAt,
            category,
            language,
            articleSources: [

                {
                    sourceId,
                    articleUrl: originalUrl,
                    normalizedUrl,
                    firstSeenAt: now,
                    lastSeenAt: now,
                },

            ],
        });

        return {
            article,
            isNew: true,
            duplicate: false,
        };
    } catch (error) {
        // Handle simultaneous collection of the same URL.
        if (error.code === 11000) {
            const existing = await Article.findOne({ normalizedUrl });

            if (existing) {
                const linked = existing.articleSources.some(
                    (item) => item.sourceId.toString() === sourceId.toString()
                );

                if (!linked) {
                    existing.articleSources.push({
                        sourceId,
                        firstSeenAt: now,
                        lastSeenAt: now,
                    });
                } else {
                    const entry = existing.articleSources.find(
                        (item) => item.sourceId.toString() === sourceId.toString()
                    );

                    entry.lastSeenAt = now;
                }

                await existing.save();

                return {
                    article: existing,
                    isNew: false,
                    duplicate: true,
                };
            }
        }

        throw error;
    }
};

const CLEANUP_BATCH_SIZE = 1000;

/**
 * Permanently delete articles older than `maxAgeHours` (default 48h),
 * preserving APPROVED articles and any articles referenced by briefs,
 * content packages, or newspaper editions.
 */
export const cleanupOldArticles = async ({
    maxAgeHours = env.ARTICLE_RETENTION_HOURS || 48,
    dryRun = false,
} = {}) => {
    const retentionHours = Number(maxAgeHours);
    if (!Number.isFinite(retentionHours) || retentionHours <= 0) {
        throw new Error("maxAgeHours must be a positive number");
    }

    const cutoffDate = new Date(Date.now() - retentionHours * 60 * 60 * 1000);

    const candidates = await Article.find({
        status: { $ne: "APPROVED" },
        $or: [
            { publishedAt: { $ne: null, $lt: cutoffDate } },
            { publishedAt: null, createdAt: { $lt: cutoffDate } },
            { publishedAt: { $exists: false }, createdAt: { $lt: cutoffDate } },
        ],
    })
        .select("_id")
        .lean();

    const candidateIds = candidates.map((doc) => doc._id);
    if (candidateIds.length === 0) {
        return {
            cutoffDate: cutoffDate.toISOString(),
            maxAgeHours: retentionHours,
            dryRun,
            scannedCount: 0,
            protectedCount: 0,
            deletableCount: 0,
            deletedCount: 0,
            deletedMemoriesCount: 0,
            deletedTopicLinksCount: 0,
            updatedTopicsCount: 0,
        };
    }

    const [briefRefs, packageRefs, newspaperRefs] = await Promise.all([
        ContentBrief.distinct("sourceReferences.articleId", {
            "sourceReferences.articleId": { $in: candidateIds },
        }),
        ContentPackage.distinct("sourceArticleIds", {
            sourceArticleIds: { $in: candidateIds },
        }),
        NewspaperEdition.distinct("pages.placements.articleId", {
            "pages.placements.articleId": { $in: candidateIds },
        }),
    ]);

    const protectedIds = new Set(
        [...briefRefs, ...packageRefs, ...newspaperRefs]
            .filter(Boolean)
            .map((id) => id.toString())
    );

    const deletableIds = candidateIds.filter(
        (id) => !protectedIds.has(id.toString())
    );
    const protectedCount = candidateIds.length - deletableIds.length;

    if (dryRun || deletableIds.length === 0) {
        return {
            cutoffDate: cutoffDate.toISOString(),
            maxAgeHours: retentionHours,
            dryRun,
            scannedCount: candidateIds.length,
            protectedCount,
            deletableCount: deletableIds.length,
            deletedCount: 0,
            deletedMemoriesCount: 0,
            deletedTopicLinksCount: 0,
            updatedTopicsCount: 0,
        };
    }

    let deletedCount = 0;
    let deletedMemoriesCount = 0;
    let deletedTopicLinksCount = 0;
    const affectedTopicIds = new Set();

    for (let i = 0; i < deletableIds.length; i += CLEANUP_BATCH_SIZE) {
        const batchIds = deletableIds.slice(i, i + CLEANUP_BATCH_SIZE);

        const topicLinks = await TopicArticle.find({
            articleId: { $in: batchIds },
        })
            .select("topicId")
            .lean();

        for (const link of topicLinks) {
            if (link.topicId) {
                affectedTopicIds.add(link.topicId.toString());
            }
        }

        const [topicDelRes, memoryDelRes, articleDelRes] = await Promise.all([
            TopicArticle.deleteMany({ articleId: { $in: batchIds } }),
            ArticleMemory.deleteMany({ articleId: { $in: batchIds } }),
            Article.deleteMany({ _id: { $in: batchIds } }),
        ]);

        deletedTopicLinksCount += topicDelRes.deletedCount || 0;
        deletedMemoriesCount += memoryDelRes.deletedCount || 0;
        deletedCount += articleDelRes.deletedCount || 0;
    }

    let updatedTopicsCount = 0;
    if (affectedTopicIds.size > 0) {
        const topicIdList = Array.from(affectedTopicIds);
        await updateTopicStatsBatch(topicIdList);

        // Zero out any affected topics that now have no remaining TopicArticle links
        const remainingTopicIds = new Set(
            (
                await TopicArticle.distinct("topicId", {
                    topicId: { $in: topicIdList },
                })
            ).map((id) => id.toString())
        );

        const emptyTopicIds = topicIdList.filter(
            (id) => !remainingTopicIds.has(id)
        );
        if (emptyTopicIds.length > 0) {
            await ResearchTopic.updateMany(
                { _id: { $in: emptyTopicIds } },
                {
                    $set: {
                        articleCount: 0,
                        sourceCount: 0,
                        lastUpdatedAt: new Date(),
                    },
                }
            );
        }

        updatedTopicsCount = topicIdList.length;
    }

    return {
        cutoffDate: cutoffDate.toISOString(),
        maxAgeHours: retentionHours,
        dryRun,
        scannedCount: candidateIds.length,
        protectedCount,
        deletableCount: deletableIds.length,
        deletedCount,
        deletedMemoriesCount,
        deletedTopicLinksCount,
        updatedTopicsCount,
    };
};