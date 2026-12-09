import { z } from "zod";

const articleStatuses = [
  "NEW",
  "REVIEWING",
  "VERIFIED",
  "APPROVED",
  "ARCHIVED",
];

const articleCategories = [
  "GENERAL",
  "LOCAL",
  "POLITICS",
  "BUSINESS",
  "SPORTS",
  "ENTERTAINMENT",
  "TECHNOLOGY",
  "EDUCATION",
  "HEALTH",
];

export const updateArticleStatusSchema = z.object({
  status: z.enum(articleStatuses),
});

export const articleQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),

  status: z.enum(articleStatuses).optional(),
  category: z.enum(articleCategories).optional(),

  language: z.string().trim().min(2).max(10).optional(),
  q: z.string().trim().max(200).optional(),

  sourceId: z.string().regex(/^[a-f\d]{24}$/i).optional(),

  sort: z.enum(["newest", "oldest"]).default("newest"),
});

export const cleanupArticlesSchema = z.preprocess(
  (val) => (val && typeof val === "object" ? val : {}),
  z.object({
    maxAgeHours: z.coerce.number().positive().max(24 * 365).optional(),
    dryRun: z.coerce.boolean().optional().default(false),
  })
);