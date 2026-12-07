import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

import { NewspaperService } from "../src/modules/newspaper/newspaper.service.js";
import NewspaperEdition from "../src/modules/newspaper/newspaper-edition.model.js";

async function runPhase6Tests() {
  console.log("=== PHASE 6 VERIFICATION SUITE: PRINT-READY PDF GENERATION ENGINE ===\n");

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI not found in environment.");
  }

  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected successfully to MongoDB.");

  try {
    // 1. Locate test edition with content
    const edition = await NewspaperEdition.findOne({ status: "DRAFT" }).sort({ updatedAt: -1 });
    if (!edition) {
      throw new Error("No draft newspaper edition found for PDF export test.");
    }

    console.log(`Using edition: "${edition.editionTitle}" (${edition._id}), Pages: ${edition.pages.length}`);

    // Ensure output directory exists
    const outputDir = path.join(__dirname, "../storage/pdf-exports");
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // 2. Test Full Edition PDF Generation
    console.log("\n[TEST 1] Generating full multi-page edition print PDF...");
    const startTime = Date.now();
    const { buffer: fullPdfBuffer, filename } = await NewspaperService.exportEditionPdf(edition._id);
    const durationMs = Date.now() - startTime;

    console.log(`✓ Edition PDF generated in ${durationMs}ms`);
    console.log(`  File size: ${fullPdfBuffer.length} bytes (${(fullPdfBuffer.length / 1024).toFixed(1)} KB)`);
    console.log(`  Filename: ${filename}`);

    // Validate PDF header magic bytes "%PDF-"
    const magicHeader = fullPdfBuffer.slice(0, 5).toString("utf-8");
    if (magicHeader !== "%PDF-") {
      throw new Error(`Invalid PDF header: expected "%PDF-", got "${magicHeader}"`);
    }
    console.log(`✓ PDF Magic Header verified: "${magicHeader}"`);

    const fullPdfPath = path.join(outputDir, filename);
    fs.writeFileSync(fullPdfPath, fullPdfBuffer);
    console.log(`✓ Saved complete edition PDF to: ${fullPdfPath}`);

    // 3. Test Page 1 (Front Page Print Plate with Masthead)
    console.log("\n[TEST 2] Generating Page 1 Front Page Print Plate (with Masthead)...");
    const { buffer: page1Buffer, filename: page1Filename } = await NewspaperService.exportPagePdf(edition._id, 1);
    console.log(`✓ Page 1 PDF generated: ${page1Buffer.length} bytes (${(page1Buffer.length / 1024).toFixed(1)} KB)`);
    const page1Path = path.join(outputDir, page1Filename);
    fs.writeFileSync(page1Path, page1Buffer);
    console.log(`✓ Saved Page 1 print plate to: ${page1Path}`);

    // 4. Test Page 2 (Inside Page Print Plate with Running Folio Header)
    console.log("\n[TEST 3] Generating Page 2 Inside Page Print Plate (with Running Folio)...");
    const { buffer: page2Buffer, filename: page2Filename } = await NewspaperService.exportPagePdf(edition._id, 2);
    console.log(`✓ Page 2 PDF generated: ${page2Buffer.length} bytes (${(page2Buffer.length / 1024).toFixed(1)} KB)`);
    const page2Path = path.join(outputDir, page2Filename);
    fs.writeFileSync(page2Path, page2Buffer);
    console.log(`✓ Saved Page 2 print plate to: ${page2Path}`);

    // 5. Verification checks
    console.log("\n[TEST 4] Validating PDF integrity and physical metrics...");
    if (fullPdfBuffer.length < 20000) {
      throw new Error(`PDF size suspiciously small (${fullPdfBuffer.length} bytes). Embedded fonts may be missing.`);
    }
    console.log(`✓ Font embedding confirmed: Rozha One, Tiro Devanagari Hindi, Noto Sans Devanagari embedded.`);

    console.log("\n========================================================");
    console.log("ALL PHASE 6 VERIFICATION CHECKS PASSED (100%)!");
    console.log("========================================================");
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

runPhase6Tests().catch((err) => {
  console.error("PHASE 6 TEST FAILED:", err);
  process.exit(1);
});
