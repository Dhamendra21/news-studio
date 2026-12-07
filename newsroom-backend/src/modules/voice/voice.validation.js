import { z } from "zod";

export const synthesizeVoiceSchema = z.object({
  text: z.string().min(1, "Text is required for voice synthesis").max(5000, "Text must be under 5000 characters"),
  speakerId: z.number().int().nonnegative().default(0),
  lengthScale: z.number().positive().max(3.0).default(1.0),
  noiseScale: z.number().min(0).max(2.0).default(0.667),
  noiseW: z.number().min(0).max(2.0).default(0.8),
  format: z.enum(["mp3", "wav"]).default("mp3")
});

