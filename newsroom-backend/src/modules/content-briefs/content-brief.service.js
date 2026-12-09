import ContentBrief from "./content-brief.model.js";
import { getResearchReportByTopicId } from "../research/research.service.js";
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

export const createOrGenerateBrief = async ({
  researchTopicId,
  targetAudience = "General Hindi Digital Audience",
  contentLanguage = "HINDI",
  contentFormat = "SHORTS",
  targetDuration = "60 seconds",
  contentAngle = "Explainer",
  tone = "Professional, informative, engaging, conversational newsroom style",
  complexityLevel = "SIMPLE",
  primaryObjective = "Inform viewers of latest verified developments",
  keyPointsToInclude = [],
  pointsToAvoid = [],
  ctaPreference = "Subscribe for daily news briefings",
  editorialNotes = "",
  userId,
}) => {
  // Normalize contentAngle
  const ANGLE_MAP = {
    EXPLAINER: "Explainer",
    INVESTIGATIVE: "News Analysis",
    DEBATE: "Trending Discussion",
    TIMELINE: "Background Story",
  };
  const normalizedAngle = ANGLE_MAP[contentAngle] || contentAngle || "Explainer";

  const research = await getResearchReportByTopicId(researchTopicId);

  const prompt = `
You are a senior Newsroom Editorial Architect.
Create a structured Content Brief based on the following verified research report.

RESEARCH TOPIC:
Title: ${research.topic.title}
Summary: ${research.topic.summary}
Category: ${research.topic.category}
Key Articles:
${research.articles
  .slice(0, 5)
  .map(
    (a, i) =>
      `${i + 1}. ${a.title} - ${a.description?.slice(0, 200)} (Source: ${
        a.sources?.[0]?.name || "Wire"
      })`
  )
  .join("\n")}

BRIEF CONFIGURATION:
- Target Audience: ${targetAudience}
- Language: ${contentLanguage}
- Format: ${contentFormat}
- Duration Target: ${targetDuration}
- Angle: ${contentAngle}
- Tone: ${tone}
- Complexity: ${complexityLevel}
- Objective: ${primaryObjective}
${keyPointsToInclude.length ? `- Must Include: ${keyPointsToInclude.join(", ")}` : ""}
${pointsToAvoid.length ? `- Must Avoid: ${pointsToAvoid.join(", ")}` : ""}

OUTPUT REQUIREMENT:
Respond with ONLY a valid JSON object matching this schema (no markdown, no backticks):
{
  "title": "Editorial Working Title for Brief",
  "coreStory": "Comprehensive 2-3 paragraph breakdown of the news development, context, and impact based ONLY on provided sources.",
  "keyPoints": [
    "Crucial point 1 supported by wire report",
    "Crucial point 2 supported by wire report",
    "Crucial point 3 supported by wire report"
  ],
  "suggestedStructure": [
    "1. Immediate hook with key fact",
    "2. Crucial background context",
    "3. Ground-level impact for citizen/viewer",
    "4. What happens next & verified takeaway"
  ],
  "recommendedDuration": "${targetDuration}",
  "viewerTakeaway": "Clear one-sentence value takeaway for the viewer"
}
`;

  const aiResult = await dispatchAITask({
    taskType: TASK_TYPES.CONTENT_STRATEGY,
    prompt,
    format: "json",
  });
  let parsed = null;
  try {
    parsed = cleanAndParseJSON(aiResult.text);
  } catch (e) {
    console.warn("Brief JSON parsing failed, using fallback:", e.message);
    parsed = {
      title: `${research.topic.title} (${contentAngle})`,
      coreStory: research.topic.summary || research.topic.title,
      keyPoints: research.topic.keywords || [],
      suggestedStructure: [
        "Hook",
        "Key News Development",
        "Impact",
        "Takeaway",
      ],
      recommendedDuration: targetDuration,
      viewerTakeaway: "Verified digital news bulletin",
    };
  }

  const brief = await ContentBrief.create({
    researchTopicId,
    title: parsed.title || research.topic.title,
    coreStory: parsed.coreStory || research.topic.summary,
    targetAudience,
    contentLanguage,
    contentFormat,
    targetDuration: parsed.recommendedDuration || targetDuration,
    contentAngle: normalizedAngle,
    tone,
    complexityLevel,
    primaryObjective,
    keyPointsToInclude:
      parsed.keyPoints?.length > 0 ? parsed.keyPoints : keyPointsToInclude,
    pointsToAvoid,
    ctaPreference,
    suggestedStructure: parsed.suggestedStructure || [],
    editorialNotes,
    sourceReferences: research.sources.map((s) => ({
      sourceName: s.sourceName,
      sourceUrl: s.sourceUrl,
      title: s.sourceName,
    })),
    createdBy: userId,
  });

  return brief;
};

export const getContentBriefs = async ({ page = 1, limit = 20, topicId }) => {
  const query = {};
  if (topicId) query.researchTopicId = topicId;

  const skip = (page - 1) * limit;
  const [briefs, total] = await Promise.all([
    ContentBrief.find(query)
      .populate("researchTopicId", "title category language")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContentBrief.countDocuments(query),
  ]);

  return {
    briefs,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getContentBriefById = async (id) => {
  const brief = await ContentBrief.findById(id)
    .populate("researchTopicId")
    .populate("createdBy", "name email")
    .lean();
  if (!brief) throw new Error("Content brief not found");
  return brief;
};

export const updateContentBrief = async (id, updateData) => {
  const updated = await ContentBrief.findByIdAndUpdate(id, updateData, {
    new: true,
  });
  if (!updated) throw new Error("Content brief not found");
  return updated;
};

export const deleteContentBrief = async (id) => {
  const deleted = await ContentBrief.findByIdAndDelete(id);
  if (!deleted) throw new Error("Content brief not found");
  return deleted;
};

