import { z } from "zod";
import { dispatchAITask, TASK_TYPES } from "../ai/ai-gateway.service.js";
import { getGrowthIntelligenceData } from "./youtube-growth-intelligence.service.js";

// Supporting metric with explicit period and source
const supportingMetricSchema = z.object({
  metric: z.string().default("Observed metric"),
  value: z.union([z.string(), z.number()]).default("N/A"),
  period: z.string().default("Last 30 days"),
  source: z.string().optional().default("analytics"),
  // Backward compatibility: alias 'label' to 'metric'
  label: z.string().optional(),
});

// Normalized Action Plan Recommendation Schema
export const coachRecommendationSchema = z.object({
  id: z.string().optional().default(() => `rec-${Math.random().toString(36).substring(2, 9)}`),
  title: z.string().min(3),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  category: z.string().default("CONTENT"),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  evidenceType: z.enum(["MEASURED", "HYPOTHESIS"]).default("HYPOTHESIS"),
  summary: z.string().optional().default(""),

  dataBackedReason: z.object({
    explanation: z.string().min(5),
    supportingMetrics: z.array(supportingMetricSchema).default([]),
  }),

  suggestedAction: z.object({
    description: z.string().min(5),
    example: z.string().default(""),
    steps: z.array(z.string()).default([]),
  }),

  expectedOutcome: z.string().default("Evaluate potential impact on audience retention or discovery."),
  measurementMethod: z.string().default("Compare with previous comparable uploads over a 14-day window."),
  limitations: z.array(z.string()).default([]),

  // Backward compatibility fields
  whyThisMatters: z.any().optional(),
  learnTheConcept: z.any().optional(),
  practicalExample: z.any().optional(),
  implementationSteps: z.array(z.string()).optional(),
  commonMistakes: z.array(z.string()).optional(),
  experiment: z.any().optional(),
  successMetrics: z.any().optional(),
  reason: z.string().optional(),
  action: z.string().optional(),
});

export const growthReportSchema = z.object({
  headline: z.string().min(5),
  executiveSummary: z.object({
    summary: z.string().min(10),
    mainObservation: z.string().optional().default(""),
    highlights: z.array(z.string()).default([]),
  }),
  insights: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        impact: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
        category: z.string().default("GENERAL"),
        evidence: z
          .array(
            z.object({
              label: z.string(),
              value: z.union([z.string(), z.number()]),
            })
          )
          .optional()
          .default([]),
      })
    )
    .default([]),
  recommendations: z.array(coachRecommendationSchema).default([]),
  limitations: z.array(z.string()).default([]),
});

const buildGrowthPrompt = (growthData) => {
  return `
You are an expert YouTube Growth Coach and Newsroom Content Strategist for an Indian digital news publication.
Analyze the following structured YouTube analytics data.

CRITICAL REQUIREMENT:
You MUST generate 3 to 5 highly practical, evidence-based recommendations for this news channel.
Every single recommendation MUST strictly include the exact fields "dataBackedReason" (with explanation + supportingMetrics) and "suggestedAction" (with description + example + steps). NEVER omit or leave them blank!

STRICT RULES:
1. "dataBackedReason.explanation": Explain exactly WHY this recommendation is warranted by the channel's observed telemetry.
2. "dataBackedReason.supportingMetrics": Provide 1-2 real observed metrics from the data (e.g. view count, watch time, top source). If no metric is available for this topic, set supportingMetrics to [] and set evidenceType="HYPOTHESIS".
3. "suggestedAction.description": Explain clearly WHAT the newsroom team should do in plain language.
4. "suggestedAction.example": Provide a concrete, realistic editorial example (e.g., "Instead of starting with 'Aaj ki badi khabar', start with 'Bhilai mein aaj ek bada faisla hua hai.'").
5. "suggestedAction.steps": Provide 3 to 4 sequential, actionable steps.
6. "evidenceType": Set to "MEASURED" if directly supported by observed numbers, or "HYPOTHESIS" if suggested by general content best practices.
7. NEVER invent view counts, watch time minutes, or subscriber counts. Only cite numbers present in ANALYTICS DATA.

OUTPUT FORMAT:
Respond with ONLY a single valid JSON object matching this schema (no markdown formatting, no backticks, no preambles):

{
  "headline": "A concise executive growth headline for the channel",
  "executiveSummary": {
    "summary": "2-3 sentences summarizing channel velocity.",
    "mainObservation": "Primary operational or audience finding.",
    "highlights": [
      "Highlight 1",
      "Highlight 2"
    ]
  },
  "insights": [
    {
      "title": "Insight title",
      "description": "Clear explanation grounded in data",
      "impact": "HIGH" | "MEDIUM" | "LOW",
      "category": "DISCOVERY" | "RETENTION" | "ENGAGEMENT",
      "evidence": [
        { "label": "e.g. Shorts Feed Views", "value": 15727 }
      ]
    }
  ],
  "recommendations": [
    {
      "id": "rec-1",
      "title": "Concise actionable title (e.g. Front-load local news hooks in the first 3 seconds of Shorts)",
      "priority": "HIGH" | "MEDIUM" | "LOW",
      "category": "CONTENT" | "FORMAT" | "SEARCH" | "SCHEDULE",
      "evidenceType": "MEASURED" | "HYPOTHESIS",
      "confidence": "HIGH" | "MEDIUM" | "LOW",
      "summary": "Short 1-sentence executive summary",
      "dataBackedReason": {
        "explanation": "Detailed explanation of why this recommendation is being made based on the observed data.",
        "supportingMetrics": [
          {
            "metric": "Top Video Views",
            "value": 1948,
            "period": "Last 30 days"
          }
        ]
      },
      "suggestedAction": {
        "description": "Detailed explanation of what the newsroom team should produce or test.",
        "example": "Instead of opening with 'Namaskar dosto, aaj hum baat karne wale hain...', start immediately with 'मौसम विभाग का बड़ा रेड अलर्ट: अगले 24 घंटों में 5 जिलों में भारी बारिश, स्कूल बंद!'.",
        "steps": [
          "Step 1: Identify the primary regional news hook.",
          "Step 2: Place the core development in the opening 3 seconds.",
          "Step 3: Keep total duration under 50 seconds.",
          "Step 4: Review audio clarity before broadcasting."
        ]
      },
      "expectedOutcome": "Improve viewer retention and reduce swipe-away rate on mobile news Shorts.",
      "measurementMethod": "Compare Average View Percentage with comparable previous uploads over a 14-day window.",
      "limitations": [
        "Past video performance does not guarantee future algorithm distribution."
      ]
    }
  ],
  "limitations": [
    "Baseline data limitations or unlinked analytics modules"
  ]
}

ANALYTICS DATA:
${JSON.stringify(growthData, null, 2)}
`;
};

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
      const sliced = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(sliced);
    }
    throw err;
  }
};

// Normalize any recommendation (new or legacy) to ensure no blank boxes
export const normalizeRecommendation = (raw) => {
  if (!raw || typeof raw !== "object") return null;

  // Extract or synthesize dataBackedReason
  let reasonExplanation =
    raw.dataBackedReason?.explanation ||
    raw.whyThisMatters?.explanation ||
    raw.reason ||
    "";

  if (!reasonExplanation || reasonExplanation.trim().length === 0) {
    reasonExplanation =
      raw.summary ||
      "Insufficient analytics data — treat this recommendation as an editorial hypothesis and experiment.";
  }

  // Extract supporting metrics
  let rawMetrics =
    raw.dataBackedReason?.supportingMetrics ||
    raw.whyThisMatters?.supportingMetrics ||
    [];

  const supportingMetrics = rawMetrics.map((m) => ({
    metric: m.metric || m.label || "Observed metric",
    value: m.value ?? "N/A",
    period: m.period || "Last 30 days",
    source: m.source || "analytics",
  }));

  // Extract or synthesize suggestedAction
  let actionDescription =
    raw.suggestedAction?.description ||
    raw.action ||
    raw.learnTheConcept?.whyItWorks ||
    "";

  if (!actionDescription || actionDescription.trim().length === 0) {
    actionDescription =
      raw.summary ||
      "Test this editorial adjustment on upcoming news stories and compare audience response.";
  }

  let actionExample =
    raw.suggestedAction?.example ||
    (raw.practicalExample
      ? `Scenario: ${raw.practicalExample.scenario || "News Story"}. Before: "${raw.practicalExample.before || ""}" → After: "${raw.practicalExample.after || ""}"`
      : "");

  let actionSteps =
    raw.suggestedAction?.steps ||
    raw.implementationSteps ||
    [];

  if (!Array.isArray(actionSteps) || actionSteps.length === 0) {
    if (raw.action) {
      actionSteps = [raw.action];
    } else {
      actionSteps = [
        "Formulate a test news topic based on regional interest.",
        "Implement the proposed structure in a test broadcast or Short.",
        "Compare viewer engagement metrics after 7 and 14 days.",
      ];
    }
  }

  return {
    id: raw.id || `rec-${Math.random().toString(36).substring(2, 9)}`,
    title: raw.title || "Editorial Growth Recommendation",
    priority: raw.priority || "MEDIUM",
    category: raw.category || "CONTENT",
    confidence: raw.confidence || "MEDIUM",
    evidenceType: raw.evidenceType || (supportingMetrics.length > 0 ? "MEASURED" : "HYPOTHESIS"),
    summary: raw.summary || "",
    dataBackedReason: {
      explanation: reasonExplanation,
      supportingMetrics,
    },
    suggestedAction: {
      description: actionDescription,
      example: actionExample,
      steps: actionSteps,
    },
    expectedOutcome:
      raw.expectedOutcome ||
      "Evaluate potential improvement in audience engagement and retention.",
    measurementMethod:
      raw.measurementMethod ||
      (raw.experiment
        ? `${raw.experiment.durationDays || 14}-day test on ${raw.experiment.targetCount || 5} uploads (${raw.experiment.comparisonMethod || "compare with previous uploads"})`
        : "Compare retention curves with previous comparable uploads."),
    limitations: Array.isArray(raw.limitations) ? raw.limitations : [],
    // Preserve legacy fields
    learnTheConcept: raw.learnTheConcept,
    commonMistakes: raw.commonMistakes,
  };
};

export const analyzeChannelGrowth = async ({
  channelId,
  days = 30,
} = {}) => {
  const growthData = await getGrowthIntelligenceData({
    channelId,
    days,
  });

  const prompt = buildGrowthPrompt(growthData);
  const aiResult = await dispatchAITask({
    taskType: TASK_TYPES.COMPLEX_REASONING,
    prompt,
    format: "json",
  });

  let structuredAnalysis = null;

  try {
    const rawParsed = cleanAndParseJSON(aiResult.text);

    // Normalize recommendations before schema validation
    if (rawParsed && Array.isArray(rawParsed.recommendations)) {
      rawParsed.recommendations = rawParsed.recommendations
        .map(normalizeRecommendation)
        .filter(Boolean);
    }

    const validated = growthReportSchema.safeParse(rawParsed);

    if (validated.success) {
      structuredAnalysis = validated.data;
    } else {
      console.warn(
        "[Growth Analysis] Zod validation issues:",
        validated.error.flatten()
      );
      // Fallback: use rawParsed if it contains headline, else preserve as text
      structuredAnalysis = rawParsed?.headline ? rawParsed : aiResult.text;
    }
  } catch (parseError) {
    console.warn(
      "[Growth Analysis] Failed to parse AI JSON response, falling back to text:",
      parseError.message
    );
    structuredAnalysis = aiResult.text;
  }

  return {
    generatedAt: new Date().toISOString(),
    period: growthData.period,
    dataAvailability: growthData.dataAvailability,
    analysis: structuredAnalysis,
    ai: {
      provider: "GEMINI",
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      usage: aiResult.usage,
    },
  };
};
