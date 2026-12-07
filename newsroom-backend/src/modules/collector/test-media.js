import { extractArticleMedia } from "./rss-parser.js";

const testItem = {
  title: "Test News",
  link: "https://example.com/news/123",

  enclosure: {
    url: "https://example.com/news.jpg",
    type: "image/jpeg",
  },

  mediaContent: [
    {
      $: {
        url: "https://example.com/video.mp4",
        medium: "video",
        type: "video/mp4",
      },
    },
  ],

  mediaThumbnail: [
    {
      $: {
        url: "https://example.com/thumb.jpg",
      },
    },
  ],

  contentEncoded: `
    <p>Test article</p>
    <img src="https://example.com/extra.jpg" />
  `,
};

const result = extractArticleMedia(testItem);

console.log(JSON.stringify(result, null, 2));