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

export const generateLongFormScript = async ({
  researchTopic,
  contentBrief,
  language = "HINDI",
  duration = "5-8 minutes",
}) => {
  const isHinglish = language === "HINGLISH";

  const prompt = `
You are a Principal Executive Producer & Documentarian for a premier YouTube news channel in India.
Write an in-depth, captivating long-form video script based on the following verified research and editorial brief.

LANGUAGE MANDATE:
${
  isHinglish
    ? "Generate in authentic Roman-script HINGLISH (Natural Hindi-English mix used in premium explainer journalism like Dhruv Rathee or Think School, e.g., 'Aaj ke is detailed analysis mein hum explore karenge ki aakhir is policy ka Indian economy par kya asar padega...')."
    : "Generate in formal yet engaging Devanagari HINDI (उच्च स्तरीय, विश्लेषणात्मक डिजिटल हिन्दी पत्रकारिता, e.g., 'इस विशेष विश्लेषण में हम विस्तार से समझेंगे कि केंद्र सरकार के इस बड़े फैसले का आम नागरिक के जीवन पर क्या प्रभाव पड़ेगा...')."
}

TOPIC & RESEARCH:
Title: ${researchTopic.title}
Summary: ${researchTopic.summary}
Brief Narrative: ${contentBrief?.coreStory || researchTopic.summary}
Target Duration: ${duration}
Tone: ${contentBrief?.tone || "Analytical, clear, insightful, investigative"}

STRICT GROUND-TRUTH RULES:
1. ONLY utilize verified details present in research. Do NOT fabricate numbers, timeline steps, or statements.
2. Structure the video into chronological and thematic chapters with realistic timestamp intervals.
3. Every chapter must feature voiceover narration, on-screen motion graphics directives, and specific archival/B-roll footage instructions.

OUTPUT REQUIREMENT:
Respond with ONLY a single valid JSON object strictly matching this schema (no markdown formatting, no preambles):

{
  "titleOptions": [
    "Compelling Explainer Title 1",
    "Investigative Title 2",
    "High-CTR SEO Title 3"
  ],
  "selectedTitle": "Best Title from the list",
  "hookOptions": [
    { "style": "Provocative Fact", "hook": "Stunning statistic or breaking event hook" },
    { "style": "Big Picture Question", "hook": "Why this changes the regional landscape hook" }
  ],
  "chapters": [
    { "timestamp": "00:00", "title": "Introduction & The Core Conflict" },
    { "timestamp": "01:15", "title": "Background: How We Got Here" },
    { "timestamp": "03:00", "title": "Key Developments & What Sources Reveal" },
    { "timestamp": "04:45", "title": "Ground Impact: What It Means For Citizens" },
    { "timestamp": "06:30", "title": "Conclusion & The Road Ahead" }
  ],
  "scenes": [
    {
      "sceneNumber": 1,
      "sectionTitle": "Chapter 1: Opening Hook & Thesis",
      "narration": "Full spoken voiceover text for the anchor / narrator",
      "onScreenText": "LOWER THIRD: TOPIC HEADLINE",
      "visualSuggestions": "Dynamic motion graphics timeline",
      "bRollSuggestions": "Newsroom anchor delivery cutting to drone shots",
      "estimatedDurationSeconds": 75,
      "transitionSuggestions": "Audio whoosh & dark wipe",
      "sourceReferences": ["Verified Wire"]
    },
    {
      "sceneNumber": 2,
      "sectionTitle": "Chapter 2: Context & History",
      "narration": "In-depth context explaining the origin of the event",
      "onScreenText": "HISTORICAL TIMELINE",
      "visualSuggestions": "Archival documents and interactive map",
      "bRollSuggestions": "Relevant archival footage and verified wire photos",
      "estimatedDurationSeconds": 105,
      "transitionSuggestions": "Cross dissolve",
      "sourceReferences": ["Verified Wire"]
    },
    {
      "sceneNumber": 3,
      "sectionTitle": "Chapter 3: The Turning Point",
      "narration": "Critical breakdown of the recent development with exact facts",
      "onScreenText": "KEY METRIC / OFFICIAL STATEMENT",
      "visualSuggestions": "Full-screen statistical graphic",
      "bRollSuggestions": "Press conference clips or field reportage",
      "estimatedDurationSeconds": 105,
      "transitionSuggestions": "Quick cut",
      "sourceReferences": ["Verified Wire"]
    },
    {
      "sceneNumber": 4,
      "sectionTitle": "Chapter 4: Citizen Impact & Analysis",
      "narration": "Real-world implications, legal/economic changes, and citizen impact",
      "onScreenText": "WHAT CHANGES FOR YOU",
      "visualSuggestions": "Comparison chart (Before vs After)",
      "bRollSuggestions": "Market, street, or public footage",
      "estimatedDurationSeconds": 105,
      "transitionSuggestions": "Smooth slide",
      "sourceReferences": ["Verified Wire"]
    },
    {
      "sceneNumber": 5,
      "sectionTitle": "Chapter 5: Conclusion & Editorial Takeaway",
      "narration": "Balanced closing summary and question to viewers with CTA",
      "onScreenText": "WHAT IS YOUR OPINION? COMMENT BELOW",
      "visualSuggestions": "Anchor on camera with end-screen layout",
      "bRollSuggestions": "Channel branding outro",
      "estimatedDurationSeconds": 60,
      "transitionSuggestions": "Fade to black",
      "sourceReferences": ["Verified Wire"]
    }
  ],
  "fullScriptText": "Complete concatenated script text across all chapters",
  "description": "Comprehensive YouTube long-form description with timestamps, summary, and source citations",
  "tags": ["explainer", "hindi analysis", "deep dive", "national news"],
  "hashtags": ["#NewsroomExplainer", "#IndiaNews", "#Analysis"],
  "thumbnailTextOptions": ["SHOCKING DETAILS", "EXPLAINED STEP-BY-STEP", "THE FULL TRUTH"],
  "thumbnailConcept": "Two-panel high contrast visual: Left shows key character/map, Right shows bold yellow text with question mark",
  "pinnedComment": "Share your thoughts on this development in the comments below. Let us know if you want part 2!"
}
`;

  const aiResult = await dispatchAITask({
    taskType: TASK_TYPES.LONGFORM_SCRIPT_GENERATION,
    prompt,
    format: "json",
  });
  return cleanAndParseJSON(aiResult.text);
};

