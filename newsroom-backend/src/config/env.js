import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  CLIENT_URL: z.string().url().default("http://localhost:3000"),

  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),

  JWT_EXPIRES_IN: z.string().default("7d"),

  COOKIE_NAME: z.string().default("newsroom_token"),

  ENABLE_VOICE_SYNTHESIS: z
    .string()
    .transform((val) => val === "true")
    .default("true"),

  PIPER_PYTHON_PATH: z.string().default("python"),

  PIPER_MODEL_PATH: z.string().default("./models/hi_IN-priyamvada-medium.onnx"),

  PIPER_CONFIG_PATH: z
    .string()
    .default("./models/hi_IN-priyamvada-medium.onnx.json"),

  AUDIO_STORAGE_PATH: z.string().default("storage/audio"),

  ARTICLE_RETENTION_HOURS: z.coerce.number().positive().default(48),

  PEXELS_API_KEY: z.string().optional().default(""),

  PIXABAY_API_KEY: z.string().optional().default(""),

  MEDIA_STORAGE_PATH: z.string().default("storage/media"),

  VIDEO_STORAGE_PATH: z.string().default("storage/videos")
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");
  console.error(parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsedEnv.data;