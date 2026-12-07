import "dotenv/config";
import mongoose from "mongoose";

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const p = await db.collection("videoprojects").findOne({ _id: new mongoose.Types.ObjectId("6afbb9e4d274d6efc81833a0") });
  console.log("Project:", p?.title);
  p.scenes.forEach((s, idx) => {
    console.log(`--- Scene #${idx + 1} (${s.order}) ---`);
    console.log("MediaAsset:", JSON.stringify(s.mediaAsset, null, 2));
    console.log("SubtitleText:", s.subtitleText);
    console.log("NarrationText:", s.narrationText);
  });
  console.log("BrandingConfig:", JSON.stringify(p?.brandingConfig, null, 2));
  process.exit(0);
}
run();
