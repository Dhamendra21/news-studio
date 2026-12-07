
import { GoogleGenAI } from "@google/genai";

let geminiClient = null;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey });
  }

  return geminiClient;
};

// Read and validate configured models
const getGeminiModels = () => {
  const primaryModel =
    process.env.GEMINI_MODEL || "gemini-3.8-flash";

  const fallbackModels = (
    process.env.GEMINI_FALLBACK_MODELS ||
    [
      "gemini-3.7-flash",
      "gemini-3.6-flash",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ].join(",")
  )
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);

  // Remove duplicate model names
  return [...new Set([primaryModel, ...fallbackModels])];
};

// Extract HTTP status and error information
const getErrorDetails = (error) => {
  const status = Number(
    error?.status ||
    error?.code ||
    error?.response?.status ||
    error?.error?.code ||
    0
  );

  const message =
    error?.message ||
    error?.error?.message ||
    "Unknown Gemini error";

  const errorStatus =
    error?.error?.status ||
    error?.statusText ||
    "";

  return {
    status,
    message,
    errorStatus,
  };
};

// Decide whether another model should be attempted
const shouldTryNextModel = (error) => {
  const { status, message, errorStatus } =
    getErrorDetails(error);

  // Temporary server errors
  if ([408, 429, 500, 502, 503, 504].includes(status)) {
    return true;
  }

  // Invalid or unavailable model
  if (
    status === 404 ||
    /model.*not found|not supported|not available/i.test(
      `${message} ${errorStatus}`
    )
  ) {
    return true;
  }

  return false;
};

// Retry only temporary server failures on the same model
const isTemporaryServerError = (error) => {
  const { status } = getErrorDetails(error);

  return [408, 500, 502, 503, 504].includes(status);
};

const generateWithModel = async (ai, model, prompt) => {
  return ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [{ text: prompt.trim() }],
      },
    ],
  });
};

export const generateAIText = async (prompt) => {
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("AI prompt must be a non-empty string");
  }

  const ai = getGeminiClient();
  const models = getGeminiModels();

  const maxRetries = Math.max(
    0,
    Math.min(
      Number(process.env.GEMINI_MAX_RETRIES_PER_MODEL ?? 1),
      3
    )
  );

  const retryDelayMs = Math.max(
    250,
    Number(process.env.GEMINI_RETRY_DELAY_MS ?? 1000)
  );

  const attemptedModels = [];
  let totalAttempts = 0;

  for (const model of models) {
    let modelSucceeded = false;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      totalAttempts++;

      try {
        console.info(
          `[Gemini] Attempting model: ${model}, attempt: ${attempt + 1}`
        );

        const response = await generateWithModel(
          ai,
          model,
          prompt
        );

        const generatedText = response.text;

        if (
          typeof generatedText !== "string" ||
          !generatedText.trim()
        ) {
          throw new Error("Gemini returned an empty response");
        }

        attemptedModels.push({
          model,
          status: "SUCCESS",
          attempts: attempt + 1,
        });

        console.info(
          `[Gemini] Successfully generated response using: ${model}`
        );

        return {
          text: generatedText,
          usage: response.usageMetadata || null,
          provider: "gemini",
          model,
          usedFallback: attemptedModels.length > 1,
          attemptCount: totalAttempts,
          attemptedModels,
        };
      } catch (error) {
        const details = getErrorDetails(error);

        console.error("[Gemini] Model request failed:", {
          model,
          attempt: attempt + 1,
          status: details.status,
          errorStatus: details.errorStatus,
          message: details.message,
        });

        // Retry temporary server errors on the same model
        if (
          isTemporaryServerError(error) &&
          attempt < maxRetries
        ) {
          const delay =
            retryDelayMs * Math.pow(2, attempt);

          console.warn(
            `[Gemini] Retrying ${model} after ${delay}ms`
          );

          await sleep(delay);
          continue;
        }

        attemptedModels.push({
          model,
          status: "FAILED",
          attempts: attempt + 1,
          errorCode: details.status || null,
          errorStatus: details.errorStatus,
          message: details.message,
        });

        // Stop immediately for non-retryable errors
        if (!shouldTryNextModel(error)) {
          throw error;
        }

        console.warn(
          `[Gemini] Switching to next model after failure: ${model}`
        );

        modelSucceeded = false;
        break;
      }
    }

    if (modelSucceeded) {
      break;
    }
  }

  const failure = new Error(
    "All configured Gemini models failed. Please try again later."
  );

  failure.code = "GEMINI_ALL_MODELS_FAILED";
  failure.attemptedModels = attemptedModels;
  failure.totalAttempts = totalAttempts;

  throw failure;
};

export const testGeminiConnection = async () => {
  return generateAIText(
    "Reply with exactly this text: GEMINI_CONNECTION_OK"
  );
};
