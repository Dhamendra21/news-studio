import { env } from "../../config/env.js";

export class MediaFinderService {
  /**
   * Universal media search across available providers
   * @param {Object} options
   * @param {string} options.query - Search query string
   * @param {string} [options.mediaType='all'] - 'all' | 'image' | 'video'
   * @param {string} [options.orientation='portrait'] - 'portrait' | 'landscape' | 'all'
   * @param {number} [options.limit=12] - Result limit per provider
   * @returns {Promise<Array<Object>>} Normalized media assets
   */
  static async searchMedia({
    query,
    mediaType = "all",
    orientation = "portrait",
    limit = 12,
  }) {
    if (!query || typeof query !== "string") {
      return [];
    }

    const cleanQuery = query.trim();
    let results = [];

    // Helper to query providers
    const queryProviders = async (q) => {
      const promises = [this.searchWikimediaCommons({ query: q, limit })];
      if (env.PEXELS_API_KEY) {
        promises.push(this.searchPexels({ query: q, mediaType, orientation, limit }));
      }
      if (env.PIXABAY_API_KEY) {
        promises.push(this.searchPixabay({ query: q, mediaType, orientation, limit }));
      }
      const settled = await Promise.allSettled(promises);
      const items = [];
      for (const res of settled) {
        if (res.status === "fulfilled" && Array.isArray(res.value)) {
          items.push(...res.value);
        }
      }
      return items;
    };

    // 1. Try full query first
    results = await queryProviders(cleanQuery);

    // 2. If no results and query contains multiple words, fallback to first 2-3 significant keywords
    if (results.length === 0) {
      const keywords = cleanQuery
        .split(/\s+/)
        .filter((w) => w.length > 2 && !["and", "the", "for", "with", "from", "into"].includes(w.toLowerCase()));

      if (keywords.length > 1) {
        // Try first 2 keywords (e.g. "indian tea" or "dairy products")
        const shortened = keywords.slice(0, 2).join(" ");
        results = await queryProviders(shortened);
      }
    }

    return results;
  }

  /**
   * Search Wikimedia Commons (Public domain & Creative Commons images)
   */
  static async searchWikimediaCommons({ query, limit = 10 }) {
    try {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        query
      )}&gsrlimit=${limit}&gsrnamespace=6&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=640&format=json&origin=*`;

      const response = await fetch(url, {
        headers: { "User-Agent": "AINewsroomGrowthOS/1.0 (editorial@newsroom.local)" },
        signal: AbortSignal.timeout(6000),
      });

      if (!response.ok) return [];
      const data = await response.json();
      const pages = data?.query?.pages;
      if (!pages) return [];

      const items = [];
      for (const pageId of Object.keys(pages)) {
        const page = pages[pageId];
        const info = page.imageinfo?.[0];
        if (!info || !info.url) continue;

        // Skip SVG, audio or obscure files
        const lowerUrl = info.url.toLowerCase();
        if (
          lowerUrl.endsWith(".svg") ||
          lowerUrl.endsWith(".ogg") ||
          lowerUrl.endsWith(".oga") ||
          lowerUrl.endsWith(".pdf")
        ) {
          continue;
        }

        const meta = info.extmetadata || {};
        const title = (meta.ObjectName?.value || page.title || "")
          .replace(/^File:/, "")
          .replace(/\.[^/.]+$/, "");

        const license = meta.LicenseShortName?.value || meta.License?.value || "Creative Commons / Public Domain";
        const artist = meta.Artist?.value?.replace(/<[^>]*>/g, "") || "Wikimedia Commons Contributor";

        // Prefer thumbnail URL for fast and secure client rendering
        const displayPreview = info.thumburl || info.url;

        items.push({
          provider: "wikimedia",
          assetId: `wiki_${pageId}`,
          mediaType: lowerUrl.endsWith(".webm") || lowerUrl.endsWith(".mp4") ? "video" : "image",
          title: title.slice(0, 80),
          creator: artist.slice(0, 50),
          url: info.url,
          previewUrl: displayPreview,
          sourcePageUrl: info.descriptionurl || `https://commons.wikimedia.org/?curid=${pageId}`,
          license,
          attribution: `${title} by ${artist} (${license}) via Wikimedia Commons`,
          width: info.width || 0,
          height: info.height || 0,
          orientation: info.height > info.width ? "portrait" : "landscape",
        });
      }

      return items;
    } catch (err) {
      console.warn("[MediaFinder] Wikimedia search failed:", err.message);
      return [];
    }
  }

  /**
   * Search Pexels API (Images & Videos)
   */
  static async searchPexels({ query, mediaType = "all", orientation = "portrait", limit = 10 }) {
    if (!env.PEXELS_API_KEY) return [];

    const items = [];
    const headers = { Authorization: env.PEXELS_API_KEY };
    const pexelsOrientation = orientation === "portrait" ? "portrait" : orientation === "landscape" ? "landscape" : "";

    try {
      // 1. Photos
      if (mediaType === "all" || mediaType === "image") {
        let photoUrl = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${limit}`;
        if (pexelsOrientation) photoUrl += `&orientation=${pexelsOrientation}`;

        const res = await fetch(photoUrl, { headers, signal: AbortSignal.timeout(6000) });
        if (res.ok) {
          const data = await res.json();
          (data.photos || []).forEach((photo) => {
            items.push({
              provider: "pexels",
              assetId: `pexels_img_${photo.id}`,
              mediaType: "image",
              title: photo.alt || "Pexels Photo",
              creator: photo.photographer || "Pexels Photographer",
              url: photo.src?.large2x || photo.src?.large || photo.src?.original,
              previewUrl: photo.src?.medium || photo.src?.small,
              sourcePageUrl: photo.url,
              license: "Pexels License (Free to use)",
              attribution: `Photo by ${photo.photographer} on Pexels`,
              width: photo.width,
              height: photo.height,
              orientation: photo.height > photo.width ? "portrait" : "landscape",
            });
          });
        }
      }

      // 2. Videos
      if (mediaType === "all" || mediaType === "video") {
        let videoUrl = `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=${limit}`;
        if (pexelsOrientation) videoUrl += `&orientation=${pexelsOrientation}`;

        const res = await fetch(videoUrl, { headers, signal: AbortSignal.timeout(6000) });
        if (res.ok) {
          const data = await res.json();
          (data.videos || []).forEach((vid) => {
            // Pick vertical / highest portrait video file
            const files = vid.video_files || [];
            const optimalFile =
              files.find((f) => f.height > f.width && f.quality === "hd") ||
              files.find((f) => f.quality === "hd") ||
              files[0];

            if (optimalFile) {
              items.push({
                provider: "pexels",
                assetId: `pexels_vid_${vid.id}`,
                mediaType: "video",
                title: `Video by ${vid.user?.name || "Creator"}`,
                creator: vid.user?.name || "Pexels Creator",
                url: optimalFile.link,
                previewUrl: vid.image,
                sourcePageUrl: vid.url,
                durationSeconds: vid.duration,
                license: "Pexels License (Free to use)",
                attribution: `Video by ${vid.user?.name} on Pexels`,
                width: optimalFile.width,
                height: optimalFile.height,
                orientation: optimalFile.height > optimalFile.width ? "portrait" : "landscape",
              });
            }
          });
        }
      }

      return items;
    } catch (err) {
      console.warn("[MediaFinder] Pexels search failed:", err.message);
      return items;
    }
  }

  /**
   * Search Pixabay API (Images & Videos)
   */
  static async searchPixabay({ query, mediaType = "all", orientation = "portrait", limit = 10 }) {
    if (!env.PIXABAY_API_KEY) return [];

    const items = [];
    const apiKey = env.PIXABAY_API_KEY;

    try {
      if (mediaType === "all" || mediaType === "image") {
        const url = `https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(
          query
        )}&image_type=photo&per_page=${limit}&orientation=${orientation === "portrait" ? "vertical" : "horizontal"}`;

        const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
        if (res.ok) {
          const data = await res.json();
          (data.hits || []).forEach((hit) => {
            items.push({
              provider: "pixabay",
              assetId: `pixabay_img_${hit.id}`,
              mediaType: "image",
              title: hit.tags || "Pixabay Image",
              creator: hit.user || "Pixabay Contributor",
              url: hit.largeImageURL || hit.webformatURL,
              previewUrl: hit.previewURL || hit.webformatURL,
              sourcePageUrl: hit.pageURL,
              license: "Pixabay Content License (Free for commercial use)",
              attribution: `Image by ${hit.user} from Pixabay`,
              width: hit.imageWidth,
              height: hit.imageHeight,
              orientation: hit.imageHeight > hit.imageWidth ? "portrait" : "landscape",
            });
          });
        }
      }

      return items;
    } catch (err) {
      console.warn("[MediaFinder] Pixabay search failed:", err.message);
      return items;
    }
  }
}

