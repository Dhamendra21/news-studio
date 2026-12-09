import { z } from "zod";
import crypto from "node:crypto";
import { dispatchAITask, TASK_TYPES } from "../ai/ai-gateway.service.js";

// Strict Zod schema for validating Gemini scene output
const scenePlannerOutputSchema = z.object({
  scenes: z.array(
    z.object({
      order: z.number().int().positive(),
      sectionTitle: z.string().default(""),
      narrationText: z.string().min(1, "Narration text is required"),
      suggestedDuration: z.number().positive().min(1).max(30),
      visualDescription: z.string().default(""),
      suggestedMediaType: z.enum([
        "NEWS_FOOTAGE",
        "STOCK_VIDEO",
        "STOCK_IMAGE",
        "HISTORICAL_IMAGE",
        "AI_GENERATED_IMAGE",
        "AI_GENERATED_VIDEO",
        "INFOGRAPHIC",
        "MAP_ANIMATION",
        "TEXT_GRAPHIC",
      ]).default("STOCK_IMAGE"),
      searchQueries: z.object({
        en: z.string().min(1),
        hi: z.string().default(""),
      }),
      overlayHeadline: z.string().default(""),
      overlaySupportingText: z.string().default(""),
      transition: z
        .string()
        .transform((val) => {
          const lower = val.toLowerCase();
          if (lower.includes("cut")) return "cut";
          if (lower.includes("zoom")) return lower.includes("out") ? "zoom_out" : "zoom_in";
          if (lower.includes("slide")) return lower.includes("right") ? "slide_right" : "slide_left";
          return "fade";
        })
        .default("fade"),
    })
  ).min(3, "At least 3 scenes are required").max(12, "Maximum 12 scenes allowed"),
});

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

export class ScenePlannerService {
  /**
   * Plan video scenes from an approved Content Package or raw script
   * @param {Object} params
   * @param {Object} params.contentPackage - ContentPackage document
   * @param {string} [params.language='HINDI'] - 'HINDI' or 'HINGLISH'
   * @param {number} [params.targetDuration=60] - Target video duration in seconds (30, 45, 60)
   * @returns {Promise<Array<Object>>} Validated scene array with computed timeline offsets
   */
  static async planScenes({ contentPackage, language = "HINDI", targetDuration = 60 }) {
    const isHinglish = language === "HINGLISH";

    // Build context from content package
    const title = contentPackage.selectedTitle || contentPackage.title || "News Story";
    const existingScenes = contentPackage.scenes || [];
    const scriptSummary = existingScenes.map((s) => `[Scene ${s.sceneNumber}]: ${s.narration}`).join("\n");

    const prompt = `
You are an expert AI Video Producer and Visual Director specializing in high-retention 9:16 vertical news videos (YouTube Shorts & Instagram Reels).
Transform the following verified news story into a structured visual scene plan for video production.

TARGET METRICS:
- Aspect Ratio: 9:16 vertical
- Language: ${isHinglish ? "Hinglish (Conversational Roman Hindi)" : "Devanagari Hindi (शुद्ध और स्पष्ट हिन्दी)"}
- Target Duration: Approximately ${targetDuration} seconds
- Scene Count: 5 to 8 crisp visual scenes

SOURCE NEWS STORY:
Title: ${title}
Script / Narration:
${scriptSummary || contentPackage.description || title}

GROUND TRUTH & PRODUCTION RULES:
1. Divide the narration into cohesive, impactful scenes (each 3 to 10 seconds long).
2. The narrationText MUST be the exact spoken Hindi voice-over line for that scene.
3. Every scene MUST have both an English ('en') and Hindi ('hi') media search query optimized for stock libraries (e.g., Pexels, Pixabay).
4. overlayHeadline should be an attention-grabbing 2 to 4 word news badge in Hindi.
5. Suggested media types must be realistic (STOCK_VIDEO, STOCK_IMAGE, NEWS_FOOTAGE, INFOGRAPHIC, etc.).
6. Do NOT invent unrelated facts or claim generic stock images represent specific breaking individuals without labeling.

OUTPUT REQUIREMENT:
Respond ONLY with a single valid JSON object strictly matching this schema:
{
  "scenes": [
    {
      "order": 1,
      "sectionTitle": "Opening Hook",
      "narrationText": "Exact spoken voice-over for opening scene",
      "suggestedDuration": 5,
      "visualDescription": "Fast dynamic camera push-in on subject",
      "suggestedMediaType": "STOCK_VIDEO",
      "searchQueries": {
        "en": "specific english search keywords",
        "hi": "सटीक हिन्दी खोज शब्द"
      },
      "overlayHeadline": "मुख्य ब्रेकिंग हेडलाइन",
      "overlaySupportingText": "महत्वपूर्ण जानकारी",
      "transition": "fade"
    }
  ]
}
`;

    let parsedOutput = null;
    let attempts = 0;
    const maxAttempts = 2;

    while (attempts < maxAttempts) {
      attempts++;
      try {
        const aiResponse = await dispatchAITask({
          taskType: TASK_TYPES.CONTENT_STRATEGY,
          prompt,
          format: "json",
        });

        const rawJson = cleanAndParseJSON(aiResponse.text);
        const validation = scenePlannerOutputSchema.safeParse(rawJson);

        if (validation.success) {
          parsedOutput = validation.data;
          break;
        } else {
          console.warn(`[ScenePlanner] Schema validation failed on attempt ${attempts}:`, validation.error.format());
        }
      } catch (err) {
        console.warn(`[ScenePlanner] Attempt ${attempts} failed:`, err.message);
      }
    }

    // Fallback deterministic planner if AI fails or package scenes are already defined
    if (!parsedOutput && existingScenes.length > 0) {
      parsedOutput = {
        scenes: existingScenes.map((s, idx) => ({
          order: s.sceneNumber || idx + 1,
          sectionTitle: s.sectionTitle || `Scene ${idx + 1}`,
          narrationText: s.narration,
          suggestedDuration: s.estimatedDurationSeconds || Math.round(targetDuration / existingScenes.length),
          visualDescription: s.visualSuggestions || "News broadcast graphic",
          suggestedMediaType: "STOCK_IMAGE",
          searchQueries: {
            en: title.replace(/[^\w\s]/gi, ""),
            hi: title,
          },
          overlayHeadline: s.onScreenText || title.slice(0, 30),
          overlaySupportingText: "",
          transition: "fade",
        })),
      };
    }

    if (!parsedOutput) {
      throw new Error("Failed to generate structured scene plan from AI. Please retry.");
    }

    // Node.js calculates and validates deterministic timeline timings
    let runningStartTime = 0;
    const finalScenes = parsedOutput.scenes.map((scene, idx) => {
      const duration = Math.max(2, Math.min(25, Number(scene.suggestedDuration) || 5));
      const startTime = runningStartTime;
      runningStartTime += duration;

      return {
        sceneId: crypto.randomUUID(),
        order: idx + 1,
        sectionTitle: scene.sectionTitle || `Scene ${idx + 1}`,
        narrationText: scene.narrationText,
        startTime: Math.round(startTime * 100) / 100,
        duration: Math.round(duration * 100) / 100,
        visualDescription: scene.visualDescription || "",
        suggestedMediaType: scene.suggestedMediaType || "STOCK_IMAGE",
        searchQueries: {
          en: scene.searchQueries?.en || "news background",
          hi: scene.searchQueries?.hi || "",
        },
        mediaAsset: {
          provider: null,
          assetId: null,
          mediaType: null,
          url: null,
          previewUrl: null,
          title: "",
          creator: "",
          sourcePageUrl: null,
          license: "Free to use",
          attribution: "",
        },
        overlayText: {
          headline: scene.overlayHeadline || "",
          supportingText: scene.overlaySupportingText || "",
          position: "lower_third",
        },
        subtitleText: scene.narrationText, // Default subtitle text matches narration
        transition: scene.transition || "fade",
        voiceAsset: {
          audioUrl: null,
          durationSeconds: 0,
          voice: "hi_IN-priyamvada-medium",
        },
        status: "DRAFT",
      };
    });

    return finalScenes;
  }
}
