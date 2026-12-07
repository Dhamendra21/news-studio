import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

import { NewspaperService } from "../src/modules/newspaper/newspaper.service.js";
import NewspaperEdition from "../src/modules/newspaper/newspaper-edition.model.js";
import { User } from "../src/modules/users/user.model.js";

async function runPhase7Tests() {
  console.log("=== PHASE 7 VERIFICATION SUITE: DIGITAL E-PAPER & PUBLISHING LIFECYCLE ===\n");

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI not found in environment.");
  }

  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected successfully to MongoDB.");

  const admin = await User.findOne({ role: "SUPER_ADMIN" });
  console.log("Authenticated test admin:", admin?.name || "System Admin");
  const userId = admin?._id || new mongoose.Types.ObjectId();

  try {
    // 1. Locate test edition
    let edition = await NewspaperEdition.findOne().sort({ updatedAt: -1 });
    if (!edition) {
      throw new Error("No newspaper edition found for Phase 7 test.");
    }
    console.log(`\n[TEST 1] Using edition: "${edition.editionTitle}" (${edition._id})`);
    console.log(`  Initial status: ${edition.status}`);

    // 2. Test Publishing Lifecycle State Transitions
    console.log("\n[TEST 2] Testing Publishing Lifecycle Status Transitions...");

    // Transition A: IN_COMPOSITION
    const compEdition = await NewspaperService.updateStatus(edition._id, "IN_COMPOSITION", userId);
    console.log(`✓ Status transitioned to: ${compEdition.status}`);
    if (compEdition.status !== "IN_COMPOSITION") throw new Error("Expected IN_COMPOSITION");

    // Transition B: READY_FOR_PRINT
    const readyEdition = await NewspaperService.updateStatus(edition._id, "READY_FOR_PRINT", userId);
    console.log(`✓ Status transitioned to: ${readyEdition.status}`);
    if (readyEdition.status !== "READY_FOR_PRINT") throw new Error("Expected READY_FOR_PRINT");

    // Transition C: PUBLISHED
    const pubEdition = await NewspaperService.updateStatus(edition._id, "PUBLISHED", userId);
    console.log(`✓ Status transitioned to: ${pubEdition.status}`);
    if (pubEdition.status !== "PUBLISHED") throw new Error("Expected PUBLISHED");

    // 3. Test Digital E-Paper Reading Payload
    console.log("\n[TEST 3] Verifying Digital E-Paper Reading & Clipping Payload...");
    const epaperEdition = await NewspaperEdition.findById(edition._id);
    console.log(`  Publication: ${epaperEdition.publicationName}`);
    console.log(`  Edition Title: ${epaperEdition.editionTitle}`);
    console.log(`  Total Pages: ${epaperEdition.pages.length}`);

    let totalArticles = 0;
    let totalAds = 0;
    let totalWidgets = 0;

    epaperEdition.pages.forEach((p) => {
      p.placements.forEach((pl) => {
        if (pl.placementType === "ADVERTISEMENT") totalAds++;
        else if (pl.placementType === "GRAPHIC_WIDGET") totalWidgets++;
        else totalArticles++;
      });
    });

    console.log(`  Digital Composition Elements:`);
    console.log(`    - Editorial Articles: ${totalArticles}`);
    console.log(`    - Commercial Advertisements: ${totalAds}`);
    console.log(`    - Graphic Widgets: ${totalWidgets}`);

    if (epaperEdition.pages.length === 0) {
      throw new Error("Edition has no pages to publish as e-paper.");
    }

    // Verify sample article clipping for reader
    const samplePage = epaperEdition.pages[0];
    const sampleArticle = samplePage.placements.find((p) => p.placementType === "ARTICLE");
    if (sampleArticle) {
      console.log(`\n[TEST 4] Validating Article Reader Snapshot (Sample):`);
      console.log(`  Headline: "${sampleArticle.editorialSnapshot?.headline}"`);
      console.log(`  Byline: "${sampleArticle.editorialSnapshot?.byline}"`);
      console.log(`  Category: "${sampleArticle.editorialSnapshot?.category}"`);
      console.log(`  Grid Placement: Col ${sampleArticle.gridPosition.columnStart}, Span ${sampleArticle.gridPosition.columnSpan}`);
      console.log(`  Priority: ${sampleArticle.editorialPriority}`);
      console.log(`  Estimated Read Time: ~${Math.ceil((sampleArticle.editorialSnapshot?.wordCount || 100) / 180)} min`);
    }

    console.log("\n========================================================");
    console.log("ALL PHASE 7 VERIFICATION CHECKS PASSED (100%)!");
    console.log("========================================================");
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

runPhase7Tests().catch((err) => {
  console.error("PHASE 7 TEST FAILED:", err);
  process.exit(1);
});
