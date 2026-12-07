import { z } from "zod";

const feedUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid RSS feed URL")
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);

      return (
        ["http:", "https:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  }, "Only HTTP and HTTPS feed URLs are allowed");

export const createSourceSchema = z.object({
  name: z.string().trim().min(2).max(150),
  feedUrl: feedUrlSchema,

  category: z
    .enum([
      "GENERAL",
      "LOCAL",
      "POLITICS",
      "BUSINESS",
      "SPORTS",
      "ENTERTAINMENT",
      "TECHNOLOGY",
      "EDUCATION",
      "HEALTH",
    ])
    .optional(),

  language: z.string().trim().min(2).max(10).optional(),
  country: z.string().trim().min(2).max(80).optional(),
});

export const updateSourceSchema = createSourceSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const updateSourceStatusSchema = z.object({
  isActive: z.boolean(),
});