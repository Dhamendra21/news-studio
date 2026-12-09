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

export const generateShortsScript = async ({
  researchTopic,
  contentBrief,
  language = "HINDI",
  duration = "60 seconds",
}) => {
  const isHinglish = language === "HINGLISH";

  const prompt = `
You are an award-winning YouTube Shorts Scriptwriter for a premium digital newsroom in India.
Write an authentic, punchy, high-retention YouTube Short script based on the following verified research and brief.

LANGUAGE MANDATE:
${
  isHinglish
    ? "Generate in authentic Roman-script HINGLISH (Conversational Hindi-English mix as spoken naturally by modern Indian creators/anchors, e.g., 'Agar aap bhi train se travel karte hain, toh ye news aapke liye bohot important hai...')."
    : "Generate in pure, natural Devanagari HINDI (व्यावहारिक और स्पष्ट हिन्दी, e.g., 'अगर आप भी रोजाना रेल से सफर करते हैं, तो ये खबर आपके लिए बेहद जरूरी है...')."
}

TOPIC & RESEARCH:
Title: ${researchTopic.title}
Summary: ${researchTopic.summary}
Brief Narrative: ${contentBrief?.coreStory || researchTopic.summary}
Target Duration: ${duration} (30s, 45s, or 60s)
Tone: ${contentBrief?.tone || "Fast-paced, authoritative, informative"}

STRICT GROUND-TRUTH RULES:
1. ONLY use verified facts from the research. NEVER invent names, quotes, dates, or statistics.
2. NO generic clickbait like 'Namaskar dosto' or 'Aaj hum baat karenge'. Deliver the core news development in sentence #1.
3. Keep sentence structures crisp and easily speakable aloud.

OUTPUT REQUIREMENT:
Respond with ONLY a single valid JSON object strictly matching this schema (no markdown formatting, no preambles):

{
  "titleOptions": [
    "Punchy Title 1 with hook",
    "Curiosity-driven Title 2",
    "SEO-optimized Title 3"
  ],
  "selectedTitle": "Best Title from the list",
  "hookOptions": [
    { "style": "Question", "hook": "Compelling question hook" },
    { "style": "Breaking Fact", "hook": "Direct breaking news development hook" },
    { "style": "Citizen Impact", "hook": "Immediate audience relevance hook" }
  ],
  "scenes": [
    {
      "sceneNumber": 1,
      "sectionTitle": "Hook (0-5s)",
      "narration": "Exact spoken voice-over line delivering the opening hook",
      "onScreenText": "BOLD 3-WORD TEXT FOR SCREEN",
      "visualSuggestions": "Fast dynamic visual cue or anchor cut",
      "bRollSuggestions": "Specific B-roll footage description",
      "estimatedDurationSeconds": 5,
      "transitionSuggestions": "Fast zoom cut",
      "sourceReferences": ["Verified Wire"]
    },
    {
      "sceneNumber": 2,
      "sectionTitle": "What Happened (5-20s)",
      "narration": "Core facts of the development without fluff",
      "onScreenText": "CRUCIAL STAT / LOCATION",
      "visualSuggestions": "Infographic or newspaper headline overlay",
      "bRollSuggestions": "Footage related to the event",
      "estimatedDurationSeconds": 15,
      "transitionSuggestions": "Whip pan",
      "sourceReferences": ["Verified Wire"]
    },
    {
      "sceneNumber": 3,
      "sectionTitle": "Why It Matters (20-45s)",
      "narration": "Direct impact on public, rules, or future implications",
      "onScreenText": "KEY TAKEAWAY",
      "visualSuggestions": "Split screen or data highlight",
      "bRollSuggestions": "Reaction or ground-level B-roll",
      "estimatedDurationSeconds": 25,
      "transitionSuggestions": "Smooth slide",
      "sourceReferences": ["Verified Wire"]
    },
    {
      "sceneNumber": 4,
      "sectionTitle": "Closing & CTA (45-60s)",
      "narration": "Final takeaway and short engaging CTA",
      "onScreenText": "SUBSCRIBE FOR DAILY BRIEFINGS",
      "visualSuggestions": "Anchor on camera or channel badge",
      "bRollSuggestions": "Outro graphics",
      "estimatedDurationSeconds": 15,
      "transitionSuggestions": "Fade to logo",
      "sourceReferences": ["Verified Wire"]
    }
  ],
  "fullScriptText": "Complete continuous voiceover narration string",
  "description": "2-3 sentence SEO YouTube Shorts description with context",
  "tags": ["news", "hindi news", "breaking news"],
  "hashtags": ["#Shorts", "#News", "#HindiNews"],
  "thumbnailTextOptions": ["3-WORD PUNCH 1", "BIG UPDATE 2"],
  "thumbnailConcept": "Visual layout description for high-CTR thumbnail",
  "pinnedComment": "Question to engage audience in comment section"
}
`;

  const aiResult = await dispatchAITask({
    taskType: TASK_TYPES.SHORTS_SCRIPT_GENERATION,
    prompt,
    format: "json",
  });
  return cleanAndParseJSON(aiResult.text);
};

