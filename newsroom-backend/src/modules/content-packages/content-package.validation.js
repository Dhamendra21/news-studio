import { z } from "zod";

export const generateContentPackageSchema = z.object({
  researchTopicId: z.string().min(1, "researchTopicId is required"),
  contentBriefId: z.string().optional(),
  language: z.enum(["HINDI", "HINGLISH"]),
  format: z.enum(["SHORTS", "LONG_FORM", "LONGFORM"]),
  duration: z.string().optional(),
});

export const updateContentPackageSchema = z.object({
  selectedTitle: z.string().optional(),
  script: z.string().optional(),
  scenes: z.array(z.any()).optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  hashtags: z.array(z.string()).optional(),
  thumbnailTextOptions: z.array(z.string()).optional(),
  thumbnailConcept: z.string().optional(),
  pinnedComment: z.string().optional(),
  editorialNotes: z.string().optional(),
  changeSummary: z.string().optional(),
});

export const regenerateSectionSchema = z.object({
  sectionIndex: z.number().int().min(0),
  instructions: z.string().optional().default("Improve flow and make more punchy"),
});

export const approvalActionSchema = z.object({
  comments: z.string().optional().default(""),
});

