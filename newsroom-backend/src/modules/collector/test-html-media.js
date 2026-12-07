
import { extractMediaFromHtml } from "./media-html-parser.js";

const html = `
<html>
<head>
  <title>Test News Article</title>

  <meta property="og:title" content="Test News">
  <meta property="og:image"
        content="https://example.com/main.jpg">

  <meta property="og:video"
        content="https://example.com/video.mp4">

  <meta property="og:video:type"
        content="video/mp4">
</head>

<body>
  <article>
    <img
      src="https://example.com/photo-1.jpg"
      alt="News photograph"
    />

    <img
      data-src="https://example.com/photo-2.jpg"
      alt="Additional photograph"
    />

    <video poster="https://example.com/poster.jpg">
      <source
        src="https://example.com/clip.mp4"
        type="video/mp4"
      />
    </video>

    <iframe
      src="https://www.youtube.com/embed/VIDEO_ID"
    ></iframe>
  </article>
</body>
</html>
`;

const result = extractMediaFromHtml(
  html,
  "https://example.com/news/article"
);

console.log(JSON.stringify(result, null, 2));
