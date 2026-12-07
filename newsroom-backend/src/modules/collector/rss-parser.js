
import Parser from "rss-parser";

const parser = new Parser({
  timeout: 15000,

  headers: {
    "User-Agent": "NewsroomCollector/1.0",
    Accept: "application/rss+xml, application/xml, text/xml, */*",
  },

  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: true }],
      ["media:thumbnail", "mediaThumbnail", { keepArray: true }],
      ["content:encoded", "contentEncoded"],
    ],
  },
});

export const parseRssFeed = async (xml) => {
  const feed = await parser.parseString(xml);

  return {
    title: feed.title || "Unknown Feed",
    description: feed.description || "",
    items: feed.items || [],
  };
};

// Convert RSS media fields into a consistent array
const getArray = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

// Extract attributes from HTML elements
const getHtmlAttribute = (tag, attribute) => {
  const regex = new RegExp(
    `\\b${attribute}\\s*=\\s*["']([^"']+)["']`,
    "i"
  );

  return tag.match(regex)?.[1]?.trim() || null;
};

// Resolve and validate media URL format.
// Actual network security validation happens in the fetch layer.
const normalizeMediaUrl = (value, baseUrl) => {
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

const classifyMedia = (mimeType, medium, url) => {
  const type = (mimeType || "").toLowerCase();
  const mediaType = (medium || "").toLowerCase();
  const pathname = new URL(url).pathname.toLowerCase();

  if (mediaType === "image" || type.startsWith("image/")) {
    return "IMAGE";
  }

  if (mediaType === "video" || type.startsWith("video/")) {
    return "VIDEO";
  }

  if (mediaType === "audio" || type.startsWith("audio/")) {
    return "AUDIO";
  }

  if (type === "application/pdf" || pathname.endsWith(".pdf")) {
    return "DOCUMENT";
  }

  if (/\.(mp4|webm|mov|m3u8)$/i.test(pathname)) {
    return "VIDEO";
  }

  if (/\.(mp3|wav|ogg|m4a)$/i.test(pathname)) {
    return "AUDIO";
  }

  if (/\.(jpg|jpeg|png|webp|gif|avif)$/i.test(pathname)) {
    return "IMAGE";
  }

  return null;
};

const createMediaAsset = ({
  url,
  type,
  mimeType = null,
  sourceUrl,
  title = "",
  thumbnailUrl = null,
}) => ({
  type,
  url,
  thumbnailUrl,
  title,
  description: "",
  mimeType,
  durationSeconds: null,
  width: null,
  height: null,
  sourceUrl,
  attribution: "",
  rightsStatus: "UNKNOWN",
  isPrimary: false,
  discoveredAt: new Date(),
});

export const extractArticleMedia = (item) => {
  const sourceUrl = normalizeMediaUrl(
    item.link || item.guid,
    item.link || undefined
  );

  if (!sourceUrl) return [];

  const assets = [];
  const seenUrls = new Set();

  const addAsset = (asset) => {
    if (!asset || seenUrls.has(asset.url)) return;

    seenUrls.add(asset.url);
    assets.push(asset);
  };

  // 1. RSS enclosure
  for (const enclosure of getArray(item.enclosure)) {
    const url = normalizeMediaUrl(enclosure.url, sourceUrl);
    if (!url) continue;

    const mimeType = enclosure.type || null;
    const type = classifyMedia(mimeType, null, url);

    if (type) {
      addAsset(
        createMediaAsset({
          url,
          type,
          mimeType,
          sourceUrl,
          title: item.title || "",
        })
      );
    }
  }

  // 2. Media RSS content
  for (const media of getArray(item.mediaContent)) {
    const attributes = media?.$ || media || {};

    const url = normalizeMediaUrl(attributes.url, sourceUrl);
    if (!url) continue;

    const mimeType = attributes.type || null;
    const type = classifyMedia(
      mimeType,
      attributes.medium,
      url
    );

    if (type) {
      addAsset(
        createMediaAsset({
          url,
          type,
          mimeType,
          sourceUrl,
          title: item.title || "",
        })
      );
    }
  }

  // 3. Media RSS thumbnails
  for (const thumbnail of getArray(item.mediaThumbnail)) {
    const attributes = thumbnail?.$ || thumbnail || {};

    const url = normalizeMediaUrl(attributes.url, sourceUrl);
    if (!url) continue;

    addAsset(
      createMediaAsset({
        url,
        type: "IMAGE",
        sourceUrl,
        title: "Article thumbnail",
      })
    );
  }

  // 4. Extract embedded media from RSS HTML
  const html =
    item.contentEncoded ||
    item.content ||
    item.description ||
    "";

  if (typeof html === "string") {
    const tags = html.match(/<(img|video|source|audio|iframe)\b[^>]*>/gi) || [];

    for (const tag of tags) {
      const tagName = tag.match(/^<(\w+)/)?.[1]?.toLowerCase();

      const rawUrl =
        getHtmlAttribute(tag, "src") ||
        getHtmlAttribute(tag, "data-src");

      if (!rawUrl) continue;

      const url = normalizeMediaUrl(rawUrl, sourceUrl);
      if (!url) continue;

      let type = null;

      if (tagName === "img") {
        type = "IMAGE";
      } else if (tagName === "video" || tagName === "source") {
        type = classifyMedia(
          getHtmlAttribute(tag, "type"),
          null,
          url
        );

        if (!type && tagName === "video") {
          type = "VIDEO";
        }
      } else if (tagName === "audio") {
        type = "AUDIO";
      } else if (tagName === "iframe") {
        const hostname = new URL(url).hostname.toLowerCase();

        if (
          hostname === "youtube.com" ||
          hostname.endsWith(".youtube.com") ||
          hostname === "youtu.be" ||
          hostname === "vimeo.com" ||
          hostname.endsWith(".vimeo.com")
        ) {
          type = "VIDEO";
        }
      }

      if (type) {
        addAsset(
          createMediaAsset({
            url,
            type,
            mimeType: getHtmlAttribute(tag, "type"),
            sourceUrl,
            title: item.title || "",
          })
        );
      }
    }
  }

  // 5. Mark first image as primary
  const primaryImage = assets.find(
    (asset) => asset.type === "IMAGE"
  );

  if (primaryImage) {
    primaryImage.isPrimary = true;
  }

  return assets;
};

// Backward compatibility with existing collector
export const extractArticleImage = (item) => {
  const mediaAssets = extractArticleMedia(item);

  return (
    mediaAssets.find(
      (asset) => asset.type === "IMAGE"
    )?.url || null
  );
};
