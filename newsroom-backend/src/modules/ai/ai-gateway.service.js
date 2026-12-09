import { generateAIText } from "./ai.service.js";
import {
  generateOllamaText,
  checkOllamaHealth,
  aiOutputValidationSchema,
} from "./ollama.service.js";

// Task routing definitions
export const TASK_TYPES = {
  // Lightweight tasks suitable for local Ollama inference
  TEXT_CLASSIFICATION: "TEXT_CLASSIFICATION",
  KEYWORD_EXTRACTION: "KEYWORD_EXTRACTION",
  SHORT_SUMMARY: "SHORT_SUMMARY",
  LANGUAGE_DETECTION: "LANGUAGE_DETECTION",
  CONTENT_FORMATTING: "CONTENT_FORMATTING",

  // Complex tasks routed to Gemini cloud
  NEWS_RESEARCH: "NEWS_RESEARCH",
  SHORTS_SCRIPT_GENERATION: "SHORTS_SCRIPT_GENERATION",
  LONGFORM_SCRIPT_GENERATION: "LONGFORM_SCRIPT_GENERATION",
  CONTENT_STRATEGY: "CONTENT_STRATEGY",
  HEADLINE_GENERATION: "HEADLINE_GENERATION",
  COMPLEX_REASONING: "COMPLEX_REASONING",
};

const OLLAMA_SUITABLE_TASKS = new Set([
  TASK_TYPES.TEXT_CLASSIFICATION,
  TASK_TYPES.KEYWORD_EXTRACTION,
  TASK_TYPES.SHORT_SUMMARY,
  TASK_TYPES.LANGUAGE_DETECTION,
  TASK_TYPES.CONTENT_FORMATTING,
]);

/**
 * Task-based AI Gateway Dispatcher
 * Dispatches to Ollama for lightweight tasks (if online and configured)
 * Dispatches to Gemini for complex editorial/scripting tasks or as fallback
 */
export const dispatchAITask = async ({
  taskType = TASK_TYPES.COMPLEX_REASONING,
  prompt,
  systemPrompt = "",
  format = undefined,
  preferredProvider = null, // 'ollama' | 'gemini' | 'auto'
}) => {
  const startTime = Date.now();
  const enableOllama = process.env.ENABLE_OLLAMA === "true";

  // Check if task qualifies for Ollama
  const isLightweight = OLLAMA_SUITABLE_TASKS.has(taskType);
  const wantsOllama =
    preferredProvider === "ollama" || (preferredProvider !== "gemini" && isLightweight);

  // If candidate for local inference, probe health first
  if (enableOllama && wantsOllama) {
    const health = await checkOllamaHealth();

    if (health.available) {
      try {
        console.info(`[AI Gateway] Routing task ${taskType} to local Ollama`);
        const result = await generateOllamaText({
          prompt,
          systemPrompt,
          format,
        });

        return {
          ...result,
          taskType,
          routedBy: "OLLAMA_LOCAL",
        };
      } catch (err) {
        console.warn(
          `[AI Gateway] Ollama inference failed for ${taskType}. Falling back to Gemini cloud:`,
          err.message
        );
      }
    } else {
      console.info(
        `[AI Gateway] Ollama is offline or unavailable. Routing ${taskType} to Gemini cloud.`
      );
    }
  }

  // Primary cloud route: Gemini
  console.info(`[AI Gateway] Routing task ${taskType} to Gemini Cloud`);
  const effectivePrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
  const geminiResult = await generateAIText(effectivePrompt);
  const latencyMs = Date.now() - startTime;

  const validatedOutput = aiOutputValidationSchema.parse({
    text: geminiResult.text,
    provider: "gemini",
    model: geminiResult.model,
    taskType,
    usage: geminiResult.usage || null,
    latencyMs,
    metadata: {
      usedFallback: geminiResult.usedFallback || false,
      attemptCount: geminiResult.attemptCount || 1,
    },
  });

  return {
    ...validatedOutput,
    routedBy: "GEMINI_CLOUD",
  };
};

export const getAIProvidersStatus = async () => {
  const ollamaHealth = await checkOllamaHealth();

  return {
    providers: {
      gemini: {
        status: "CONFIGURED",
        role: "PRIMARY_CLOUD",
        model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
        isAvailable: Boolean(process.env.GEMINI_API_KEY),
      },
      ollama: {
        status: ollamaHealth.status,
        role: "LOCAL_LIGHTWEIGHT",
        isAvailable: ollamaHealth.available,
        baseUrl: ollamaHealth.baseUrl,
        version: ollamaHealth.version || null,
        models: ollamaHealth.models || [],
        configuredModel: process.env.OLLAMA_DEFAULT_MODEL || "qwen2.5:1.5b",
        enabled: process.env.ENABLE_OLLAMA === "true",
      },
      groq: {
        status: process.env.GROQ_API_KEY ? "CONFIGURED" : "NOT_CONFIGURED",
        role: "FALLBACK_CLOUD",
        isAvailable: Boolean(process.env.GROQ_API_KEY),
      },
    },
    hardwareLimits: {
      maxThreads: 2,
      targetRamMaxGb: 8,
      gpuAvailable: false,
      recommendedLocalModels: ["qwen2.5:1.5b", "llama3.2:1b"],
    },
  };
};

