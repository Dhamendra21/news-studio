import { dispatchAITask, TASK_TYPES } from "../ai/ai-gateway.service.js";

const cleanAndParseJSON = (text) => {
  if (!text) return null;
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw err;
  }
};

export const generateHeadlinesAndSEO = async ({
  topicTitle,
  summary,
  language = "HINDI",
  format = "SHORTS",
}) => {
  const isHinglish = language === "HINGLISH";

  const prompt = `
You are a YouTube Metadata & Packaging Specialist for a news organization.
Generate high-CTR, strictly non-clickbait titles and SEO metadata for the following topic:

TOPIC: ${topicTitle}
SUMMARY: ${summary}
FORMAT: ${format}
LANGUAGE: ${isHinglish ? "HINGLISH (Roman Script)" : "HINDI (Devanagari)"}

STRICT GUIDELINES:
1. No fake urgency ("ALERT ALERT!").
2. No sensationalist falsehoods.
3. Informative, curiosity-driven, and truthful to the story.

OUTPUT FORMAT:
Respond with ONLY a valid JSON object:
{
  "informativeTitles": ["Title 1", "Title 2"],
  "curiosityTitles": ["Title 1", "Title 2"],
  "seoTitles": ["Title 1", "Title 2"],
  "shortTitles": ["Title 1", "Title 2"],
  "thumbnailTextOptions": ["3-4 WORD HOOK", "BIG UPDATE"],
  "tags": ["tag1", "tag2", "tag3"],
  "hashtags": ["#tag1", "#tag2"],
  "description": "2-3 sentence video description"
}
`;

  const aiResult = await dispatchAITask({
    taskType: TASK_TYPES.HEADLINE_GENERATION,
    prompt,
    format: "json",
  });
  return cleanAndParseJSON(aiResult.text);
};

