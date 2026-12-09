
import dns from "node:dns/promises";
import net from "node:net";

import { env } from "../../config/env.js";
import Source from "../sources/source.model.js";
import CollectionLog from "./collection-log.model.js";

import {
    parseRssFeed,
    extractArticleMedia,
} from "./rss-parser.js";

import {
    extractMediaFromHtml,
} from "./media-html-parser.js";

import {
    fetchArticleHtml,
} from "./secure-article-fetcher.js";

import {
    saveCollectedArticle,
} from "../articles/article.service.js";

import {
    mergeArticleMediaAssets,
} from "../memory/article-memory.service.js";

import { clusterArticle } from "../research/topic-clustering.service.js";

const MAX_FEED_SIZE = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const REQUEST_TIMEOUT = 15000;

const isPublicIPv4 = (ip) => {
    const parts = ip.split(".").map(Number);

    if (parts.length !== 4 || parts.some((n) => n < 0 || n > 255)) {
        return false;
    }

    const [a, b] = parts;

    return !(
        a === 0 ||
        a === 10 ||
        a === 127 ||
        a >= 224 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 192 && b === 0 && parts[2] === 2) ||
        (a === 198 && (b === 18 || b === 19))
    );
};

const validateFeedHost = async (hostname) => {
    if (
        hostname === "localhost" ||
        hostname.endsWith(".localhost") ||
        hostname.endsWith(".local")
    ) {
        throw new Error("Local network feed URLs are not allowed");
    }

    if (net.isIP(hostname)) {
        throw new Error("RSS feed must use a public DNS hostname");
    }

    const addresses = await dns.lookup(hostname, {
        family: 4,
        all: true,
    });

    if (!addresses.length) {
        throw new Error("Feed hostname has no IPv4 address");
    }

    if (addresses.some(({ address }) => !isPublicIPv4(address))) {
        throw new Error("Feed hostname resolves to a restricted IPv4 address");
    }
};

const fetchFeedXml = async (feedUrl) => {
    let currentUrl = new URL(feedUrl);

    for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect++) {
        if (
            currentUrl.protocol !== "https:" &&
            currentUrl.protocol !== "http:"
        ) {
            throw new Error("Only HTTP and HTTPS feeds are supported");
        }

        if (currentUrl.username || currentUrl.password) {
            throw new Error("Feed URLs must not contain credentials");
        }

        await validateFeedHost(currentUrl.hostname);

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            REQUEST_TIMEOUT
        );

        let response;

        try {
            response = await fetch(currentUrl, {
                method: "GET",
                redirect: "manual",
                signal: controller.signal,
                headers: {
                    "User-Agent": "NewsroomCollector/1.0",
                    Accept: "application/rss+xml, application/xml, text/xml, */*",
                },
            });
        } catch (error) {
            if (error.name === "AbortError") {
                throw new Error("RSS feed request timed out");
            }

            throw new Error(`RSS feed request failed: ${error.message}`);
        } finally {
            clearTimeout(timeout);
        }

        if ([301, 302, 303, 307, 308].includes(response.status)) {
            const location = response.headers.get("location");

            if (!location || redirect === MAX_REDIRECTS) {
                throw new Error("RSS feed exceeded redirect limit");
            }

            currentUrl = new URL(location, currentUrl);
            continue;
        }

        if (!response.ok) {
            throw new Error(`RSS server returned HTTP ${response.status}`);
        }

        const contentLength = Number(
            response.headers.get("content-length") || 0
        );

        if (contentLength > MAX_FEED_SIZE) {
            throw new Error("RSS feed exceeds maximum allowed size");
        }

        const xml = await response.text();

        if (Buffer.byteLength(xml, "utf8") > MAX_FEED_SIZE) {
            throw new Error("RSS feed exceeds maximum allowed size");
        }

        if (!xml.trim()) {
            throw new Error("RSS feed returned an empty response");
        }

        return xml;
    }

    throw new Error("Unable to fetch RSS feed");
};

const getSafeArticleUrl = (item) => {
    const rawUrl = item.link || item.guid;

    if (!rawUrl) return null;

    try {
        const url = new URL(rawUrl);

        if (
            !["http:", "https:"].includes(url.protocol) ||
            url.username ||
            url.password
        ) {
            return null;
        }

        return url.toString();
    } catch {
        return null;
    }
};

// Merge RSS and HTML media while avoiding duplicate URLs.
const deduplicateMediaAssets = (assets = []) => {
    const mediaMap = new Map();

    for (const asset of assets) {
        if (!asset?.url) continue;

        const normalizedUrl = asset.url.trim();

        if (!normalizedUrl) continue;

        if (!mediaMap.has(normalizedUrl)) {
            mediaMap.set(normalizedUrl, asset);
        }
    }

    return Array.from(mediaMap.values()).slice(0, 100);
};

// Fetch HTML media only for newly discovered articles.
// Failure here must not fail the RSS article collection.
const enrichArticleMedia = async ({
    articleId,
    articleUrl,
    rssMediaAssets,
    isNew,
}) => {
    let htmlMediaAssets = [];

    if (isNew) {
        try {
            const page = await fetchArticleHtml(articleUrl);

            htmlMediaAssets = extractMediaFromHtml(
                page.html,
                page.finalUrl
            );

            console.log("Article HTML media extracted:", {
                articleId,
                mediaCount: htmlMediaAssets.length,
                finalUrl: page.finalUrl,
            });
        } catch (error) {
            console.error("ARTICLE HTML MEDIA FETCH ERROR:", {
                articleId,
                articleUrl,
                error: error.message,
            });
        }
    }

    const combinedAssets = deduplicateMediaAssets([
        ...rssMediaAssets,
        ...htmlMediaAssets,
    ]);

    if (!articleId || combinedAssets.length === 0) {
        return {
            extractedCount: combinedAssets.length,
            savedCount: 0,
            status: "NO_MEDIA",
        };
    }

    try {
        const mediaResult = await mergeArticleMediaAssets(
            articleId,
            combinedAssets
        );

        const savedCount = mediaResult?.mediaCount ?? 0;

        console.log("Article media processed:", {
            articleId,
            rssMediaCount: rssMediaAssets.length,
            htmlMediaCount: htmlMediaAssets.length,
            combinedCount: combinedAssets.length,
            savedCount,
            status: mediaResult?.reason || "SUCCESS",
        });

        return {
            extractedCount: combinedAssets.length,
            savedCount,
            status: mediaResult?.reason || "SUCCESS",
        };
    } catch (error) {
        console.error("ARTICLE MEDIA SAVE ERROR:", {
            articleId,
            error: error.message,
        });

        return {
            extractedCount: combinedAssets.length,
            savedCount: 0,
            status: "MEDIA_SAVE_FAILED",
        };
    }
};

export const collectFromSource = async (sourceId) => {
    const source = await Source.findById(sourceId);

    const newlySavedArticles = [];

    if (!source) {
        throw new Error("RSS source not found");
    }

    const startedAt = new Date();

    const result = {
        fetchedCount: 0,
        newCount: 0,
        duplicateCount: 0,
        skippedOldCount: 0,
        failedCount: 0,
        status: "SUCCESS",
        error: null,
        itemErrors: [],
    };

    const retentionHours = Number(env.ARTICLE_RETENTION_HOURS) || 48;
    const cutoffMs = Date.now() - retentionHours * 60 * 60 * 1000;

    try {
        const xml = await fetchFeedXml(source.feedUrl);
        const feed = await parseRssFeed(xml);

        result.fetchedCount = feed.items.length;

        for (const item of feed.items) {
            try {
                const rawPublishedAt = item.isoDate || item.pubDate || null;
                if (rawPublishedAt) {
                    const parsedPubDate = new Date(rawPublishedAt);
                    if (
                        !Number.isNaN(parsedPubDate.getTime()) &&
                        parsedPubDate.getTime() < cutoffMs
                    ) {
                        result.skippedOldCount++;
                        continue;
                    }
                }

                const title = item.title?.trim();
                const originalUrl = getSafeArticleUrl(item);

                if (!title || !originalUrl) {
                    result.failedCount++;

                    if (result.itemErrors.length < 5) {
                        result.itemErrors.push({
                            title: title || "Unknown article",
                            error: "Missing title or valid article URL",
                        });
                    }

                    continue;
                }

                // Extract RSS media references.
                const rssMediaAssets = extractArticleMedia(item);

                // Keep primary image in Article model for compatibility.
                const primaryImage = rssMediaAssets.find(
                    (asset) => asset.type === "IMAGE"
                );

                // Save article using existing duplicate detection.
                const savedResult = await saveCollectedArticle({
                    sourceId: source._id,
                    title,
                    description:
                        item.contentSnippet ||
                        item.content ||
                        item.summary ||
                        "",
                    originalUrl,
                    author: item.creator || item.author || null,
                    imageUrl: primaryImage?.url || null,
                    publishedAt: item.isoDate || item.pubDate || null,
                    category: source.category,
                    language: source.language,
                });

                const savedArticle = savedResult.article || savedResult;
                const isNew = savedResult.isNew === true;

                if (isNew) {
                    result.newCount++;
                    newlySavedArticles.push(savedArticle);
                } else {
                    result.duplicateCount++;
                }

                // Enrich media separately.
                // Media errors must not mark the article as failed.
                if (savedArticle?._id) {
                    await enrichArticleMedia({
                        articleId: savedArticle._id,
                        articleUrl: originalUrl,
                        rssMediaAssets,
                        isNew,
                    });
                }
            } catch (error) {
                result.failedCount++;

                if (result.itemErrors.length < 5) {
                    result.itemErrors.push({
                        title: item.title || "Unknown article",
                        error: error.message,
                    });
                }

                console.error("RSS ARTICLE SAVE ERROR:", {
                    source: source.name,
                    title: item.title,
                    error: error.message,
                });
            }
        }

        // Cluster newly discovered articles in one batch.
        // Clustering failure must not fail RSS collection.
        if (newlySavedArticles.length > 0) {
            try {
                const clusteringResult = await clusterArticles(
                    newlySavedArticles
                );

                result.clustering = clusteringResult;
            } catch (error) {
                console.error("RSS TOPIC CLUSTERING ERROR:", {
                    source: source.name,
                    message: error.message,
                });

                result.clustering = {
                    failed: newlySavedArticles.length,
                    error: error.message,
                };
            }
        }

        if (result.failedCount > 0) {
            result.status =
                result.newCount + result.duplicateCount > 0
                    ? "PARTIAL"
                    : "FAILED";
        }
    } catch (error) {
        result.status = "FAILED";
        result.error = error.message;
        result.failedCount++;

        console.error("RSS FEED COLLECTION ERROR:", {
            source: source.name,
            error: error.message,
        });
    }

    const completedAt = new Date();

    await CollectionLog.create({
        sourceId: source._id,
        ...result,
        startedAt,
        completedAt,
    });

    await Source.findByIdAndUpdate(source._id, {
        lastFetchedAt: completedAt,
        lastFetchStatus: result.status,
    });

    return {
        source: {
            id: source._id,
            name: source.name,
        },
        ...result,
        startedAt,
        completedAt,
    };
};

export const collectAllActiveSources = async () => {
    const sources = await Source.find({ isActive: true })
        .select("_id name")
        .lean();

    const results = [];

    // Sequential execution avoids overloading the server.
    for (const source of sources) {
        const result = await collectFromSource(source._id);
        results.push(result);
    }

    return {
        totalSources: sources.length,
        successful: results.filter((r) => r.status === "SUCCESS").length,
        partial: results.filter((r) => r.status === "PARTIAL").length,
        failed: results.filter((r) => r.status === "FAILED").length,
        results,
    };
};
