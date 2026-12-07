import { z } from "zod";

export const createContentBriefSchema = z.object({
  researchTopicId: z.string().min(1, "researchTopicId is required"),
  targetAudience: z.string().optional().default("General Hindi Digital Audience"),
  contentLanguage: z.enum(["HINDI", "HINGLISH", "BOTH"]).optional().default("HINDI"),
  contentFormat: z.enum(["SHORTS", "LONG_FORM", "BOTH"]).optional().default("SHORTS"),
  targetDuration: z.string().optional().default("60 seconds"),
  contentAngle: z.string().optional().default("Explainer"),
  tone: z.string().optional().default("Professional, informative, engaging, conversational newsroom style"),
  complexityLevel: z.enum(["SIMPLE", "MODERATE", "DETAILED"]).optional().default("SIMPLE"),
  primaryObjective: z.string().optional().default("Inform viewers of latest verified developments"),
  keyPointsToInclude: z.array(z.string()).optional().default([]),
  pointsToAvoid: z.array(z.string()).optional().default([]),
  ctaPreference: z.string().optional().default("Subscribe for daily news briefings"),
  editorialNotes: z.string().optional().default(""),
});

export const updateContentBriefSchema = z.object({
  title: z.string().optional(),
  coreStory: z.string().optional(),
  targetAudience: z.string().optional(),
  contentLanguage: z.enum(["HINDI", "HINGLISH", "BOTH"]).optional(),
  contentFormat: z.enum(["SHORTS", "LONG_FORM", "BOTH"]).optional(),
  targetDuration: z.string().optional(),
  contentAngle: z.string().optional(),
  tone: z.string().optional(),
  complexityLevel: z.enum(["SIMPLE", "MODERATE", "DETAILED"]).optional(),
  primaryObjective: z.string().optional(),
  keyPointsToInclude: z.array(z.string()).optional(),
  pointsToAvoid: z.array(z.string()).optional(),
  ctaPreference: z.string().optional(),
  editorialNotes: z.string().optional(),
});

