import { z } from "zod";

export const aiOutputValidationSchema = z.object({
  text: z.string().min(1, "Generated AI text cannot be empty"),
  provider: z.enum(["gemini", "ollama", "groq"]),
  model: z.string().min(1),
  taskType: z.string().optional(),
  usage: z.any().nullable().optional(),
  latencyMs: z.number().nonnegative().optional(),
  metadata: z.record(z.any()).optional(),
});

export const checkOllamaHealth = async () => {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS || 2500);

  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/version`, {
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      return {
        available: false,
        status: "UNHEALTHY",
        statusCode: res.status,
        baseUrl,
        message: `Ollama returned HTTP status ${res.status}`,
      };
    }

    const data = await res.json();

    // Query available downloaded models
    let loadedModels = [];
    try {
      const tagsRes = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/tags`, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (tagsRes.ok) {
        const tagsData = await tagsRes.json();
        loadedModels = Array.isArray(tagsData.models)
          ? tagsData.models.map((m) => ({ name: m.name, size: m.size }))
          : [];
      }
    } catch {
      // Tags query non-fatal
    }

    return {
      available: true,
      status: "HEALTHY",
      version: data.version || "unknown",
      baseUrl,
      models: loadedModels,
      message: "Ollama server is active and reachable",
    };
  } catch (err) {
    return {
      available: false,
      status: "UNAVAILABLE",
      baseUrl,
      error: err.name === "TimeoutError" ? "Connection timed out" : err.message,
      message: "Ollama local HTTP service is offline or not reachable",
    };
  }
};

export const generateOllamaText = async ({
  prompt,
  systemPrompt = "",
  format = undefined, // 'json' or undefined
  model = undefined,
  temperature = 0.3,
}) => {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const selectedModel =
    model || process.env.OLLAMA_DEFAULT_MODEL || "qwen2.5:1.5b";
  const timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS || 30000);
  const maxRetries = Number(process.env.OLLAMA_MAX_RETRIES || 1);

  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("Prompt must be a non-empty string");
  }

  const startTime = Date.now();
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const payload = {
        model: selectedModel,
        prompt: prompt.trim(),
        system: systemPrompt,
        stream: false,
        options: {
          temperature,
          num_ctx: 2048, // Constrained for 2-core CPU, 8GB RAM host
          num_thread: 2, // Respect 2-core CPU hardware constraint
        },
      };

      if (format === "json") {
        payload.format = "json";
      }

      const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => "");
        throw new Error(
          `Ollama API error (HTTP ${res.status}): ${errorText || res.statusText}`
        );
      }

      const data = await res.json();
      const text = data.response?.trim() || "";

      if (!text) {
        throw new Error("Ollama returned an empty response");
      }

      const latencyMs = Date.now() - startTime;

      const output = {
        text,
        provider: "ollama",
        model: selectedModel,
        usage: {
          promptTokens: data.prompt_eval_count || 0,
          completionTokens: data.eval_count || 0,
          totalDurationNs: data.total_duration || 0,
        },
        latencyMs,
        metadata: {
          attempts: attempt + 1,
          endpoint: `${baseUrl}/api/generate`,
        },
      };

      // Zod validation
      return aiOutputValidationSchema.parse(output);
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
      }
    }
  }

  throw new Error(`Ollama generation failed: ${lastError?.message || "Unknown error"}`);
};

