import crypto from "node:crypto";
import Article from "./article.model.js";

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