
import { fetchArticleHtml } from "./secure-article-fetcher.js";
import { extractMediaFromHtml } from "./media-html-parser.js";

const articleUrl =
  "https://www.bbc.com/hindi/articles/ckn9r98l32epo?at_medium=RSS&at_campaign=rss";

try {
  console.log("Fetching article page...");

  const result = await fetchArticleHtml(articleUrl);

  console.log("Fetch successful:", {
    finalUrl: result.finalUrl,
    contentType: result.contentType,
    bytes: result.bytes,
  });

  const media = extractMediaFromHtml(
    result.html,
    result.finalUrl
  );

  console.log("Extracted media:", JSON.stringify(media, null, 2));

} catch (error) {
  console.error("Secure fetch test failed:", error.message);
}
