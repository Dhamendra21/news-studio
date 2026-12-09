import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../.env") });

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const hoursArg = args.find((a) => a.startsWith("--hours="));
const maxAgeHours = hoursArg ? Number(hoursArg.split("=")[1]) : undefined;

async function main() {
  const { connectToDatabase } = await import("../src/config/database.js");
  const { cleanupOldArticles } = await import("../src/modules/articles/article.service.js");

  try {
    await connectToDatabase();
    const result = await cleanupOldArticles({ maxAgeHours, dryRun });
    console.log("Article cleanup result:", JSON.stringify(result, null, 2));
  } catch (error) {
    console.error("Article cleanup failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
