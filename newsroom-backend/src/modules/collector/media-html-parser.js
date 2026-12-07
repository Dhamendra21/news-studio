
import { load } from "cheerio";

const MAX_MEDIA_ASSETS = 30;

const normalizeUrl = (value, baseUrl) => {
  if (!value || typeof value !== "string") return null;

  try {
    const url = new URL(value.trim(), baseUrl);

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
};

const getMeta = ($, selectors) => {
  for (const selector of selectors) {
    const value = $(selector).first().attr("content");

    if (value?.trim()) return value.trim();
  }

  return null;
};

const getNumber = (value) => {
  const number = Number(value);

  return Number.isFinite(number) && number > 0
    ? number
    : null;
};

const createAsset = ({
  type,
  url,
  sourceUrl,
  title = "",
  mimeType = null,
  thumbnailUrl = null,
  width = null,
  height = null,
  isPrimary = false,
}) => ({
  type,
  url,
  thumbnailUrl,
  title,
  description: "",
  mimeType,
  durationSeconds: null,
  width,
  height,
  sourceUrl,
  attribution: "",
  rightsStatus: "UNKNOWN",
  isPrimary,
  discoveredAt: new Date(),
});

const getBestSrcsetUrl = (srcset, baseUrl) => {
  if (!srcset) return null;

  const candidates = srcset
    .split(",")
    .map((entry) => {
      const parts = entry.trim().split(/\s+/);

      return {
        url: parts[0],
        descriptor: parts[1] || "1x",
      };
    })
    .filter((item) => item.url);

  candidates.sort((a, b) => {
    const getScore = (value) => {
      const number = parseFloat(value.descriptor) || 1;

      return value.descriptor.endsWith("w")
        ? number
        : number * 1000;
    };

    return getScore(b) - getScore(a);
  });

  return normalizeUrl(candidates[0]?.url, baseUrl);
};

export const extractMediaFromHtml = (html, articleUrl) => {
  if (typeof html !== "string" || !html.trim()) {
    return [];
  }

  const safeArticleUrl = normalizeUrl(articleUrl, articleUrl);

  if (!safeArticleUrl) {
    throw new Error("Invalid article URL");
  }

  const $ = load(html);
  const assets = [];
  const seenUrls = new Set();

  const pageTitle =
    getMeta($, [
      'meta[property="og:title"]',
      'meta[name="twitter:title"]',
    ]) ||
    $("title").first().text().trim() ||
    "";

  const ogImage = normalizeUrl(
    getMeta($, [
      'meta[property="og:image"]',
      'meta[property="og:image:url"]',
      'meta[name="twitter:image"]',
      'meta[name="twitter:image:src"]',
    ]),
    safeArticleUrl
  );

  const ogVideo = normalizeUrl(
    getMeta($, [
      'meta[property="og:video:secure_url"]',
      'meta[property="og:video:url"]',
      'meta[property="og:video"]',
      'meta[name="twitter:player:stream"]',
      'meta[name="twitter:player"]',
    ]),
    safeArticleUrl
  );

  const ogVideoType = getMeta($, [
    'meta[property="og:video:type"]',
  ]);

  const ogImageWidth = getNumber(
    getMeta($, ['meta[property="og:image:width"]'])
  );

  const ogImageHeight = getNumber(
    getMeta($, ['meta[property="og:image:height"]'])
  );

  const addAsset = (asset) => {
    if (!asset || seenUrls.has(asset.url)) return;

    if (assets.length >= MAX_MEDIA_ASSETS) return;

    seenUrls.add(asset.url);
    assets.push(asset);
  };

  // 1. Open Graph primary image
  if (ogImage) {
    addAsset(
      createAsset({
        type: "IMAGE",
        url: ogImage,
        sourceUrl: safeArticleUrl,
        title: pageTitle,
        width: ogImageWidth,
        height: ogImageHeight,
        isPrimary: true,
      })
    );
  }

  // 2. Open Graph video
  if (ogVideo) {
    addAsset(
      createAsset({
        type: "VIDEO",
        url: ogVideo,
        sourceUrl: safeArticleUrl,
        title: pageTitle,
        mimeType: ogVideoType,
        thumbnailUrl: ogImage,
      })
    );
  }

  // 3. Embedded images
  $("article img, main img").each((_, element) => {
    const $image = $(element);

    const rawUrl =
      $image.attr("data-src") ||
      $image.attr("data-original") ||
      $image.attr("src") ||
      getBestSrcsetUrl(
        $image.attr("srcset"),
        safeArticleUrl
      );

    const url = normalizeUrl(rawUrl, safeArticleUrl);

    if (!url) return;

    addAsset(
      createAsset({
        type: "IMAGE",
        url,
        sourceUrl: safeArticleUrl,
        title:
          $image.attr("alt") ||
          pageTitle,
        width: getNumber($image.attr("width")),
        height: getNumber($image.attr("height")),
        isPrimary: !ogImage && assets.length === 0,
      })
    );
  });

  // 4. Embedded video and audio
  $("video, audio").each((_, element) => {
    const $element = $(element);

    const rawUrl =
      $element.attr("src") ||
      $element.find("source").first().attr("src");

    const url = normalizeUrl(rawUrl, safeArticleUrl);

    if (!url) return;

    const type = element.tagName.toLowerCase() === "video"
      ? "VIDEO"
      : "AUDIO";

    const poster = normalizeUrl(
      $element.attr("poster"),
      safeArticleUrl
    );

    addAsset(
      createAsset({
        type,
        url,
        sourceUrl: safeArticleUrl,
        title: pageTitle,
        mimeType: $element.find("source").first().attr("type") || null,
        thumbnailUrl: poster,
      })
    );
  });

  // 5. YouTube and Vimeo embeds
  $("iframe").each((_, element) => {
    const rawUrl = $(element).attr("src");
    const url = normalizeUrl(rawUrl, safeArticleUrl);

    if (!url) return;

    const hostname = new URL(url).hostname.toLowerCase();

    const isVideoPlatform =
      hostname === "youtube.com" ||
      hostname.endsWith(".youtube.com") ||
      hostname === "youtu.be" ||
      hostname === "youtube-nocookie.com" ||
      hostname.endsWith(".youtube-nocookie.com") ||
      hostname === "vimeo.com" ||
      hostname.endsWith(".vimeo.com");

    if (!isVideoPlatform) return;

    addAsset(
      createAsset({
        type: "VIDEO",
        url,
        sourceUrl: safeArticleUrl,
        title: pageTitle,
        thumbnailUrl: ogImage,
      })
    );
  });

  return assets;
};
