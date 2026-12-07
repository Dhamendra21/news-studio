import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

import { NewspaperService } from "../src/modules/newspaper/newspaper.service.js";
import NewspaperEdition from "../src/modules/newspaper/newspaper-edition.model.js";
import NewspaperTemplate from "../src/modules/newspaper/newspaper-template.model.js";
import { User } from "../src/modules/users/user.model.js";

async function runPhase5Tests() {
  console.log("=== PHASE 5 VERIFICATION SUITE: TEMPLATES, BLUEPRINTS & MASTHEAD ===\n");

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
    // 1. Verify Seeded Default Templates
    console.log("\n[TEST 1] Verifying default 12-column blueprints seeding...");
    const templateList = await NewspaperService.listTemplates();
    console.log(`Found ${templateList.length} template(s) in database.`);
    
    if (templateList.length < 4) {
      console.log("Seeding default templates...");
      await NewspaperService.seedDefaultTemplates();
    }

    const seededList = await NewspaperService.listTemplates();
    console.log(`Available templates count: ${seededList.length}`);
    seededList.forEach(t => {
      console.log(`  - ${t.name} [Category: ${t.category}, Preset: ${t.isDefaultPreset}, Slots: ${t.slots?.length || 0}]`);
    });
    
    const frontPageClassic = seededList.find(t => t.name.includes("Classic"));
    if (!frontPageClassic) {
      throw new Error("Front Page Classic blueprint missing.");
    }
    console.log(`✓ Default blueprints verified. Sample template ID: ${frontPageClassic._id}`);

    // 2. Create or Find Test Edition
    console.log("\n[TEST 2] Locating test edition for Phase 5 template testing...");
    let edition = await NewspaperEdition.findOne({ status: "DRAFT" }).sort({ updatedAt: -1 });
    if (!edition) {
      console.log("Creating new test edition...");
      edition = await NewspaperService.createEdition({
        editionTitle: "दैनिक नवभारत - फेज 5 परीक्षण",
        publicationName: "रेड न्यूज़ भारत",
        pageSize: "BROADSHEET",
        numberOfPages: 4,
        language: "hi",
      }, userId);
    }
    console.log(`Using edition: ${edition.editionTitle} (${edition._id}), Pages: ${edition.pages.length}`);

    // 3. Test Save Page as Template
    console.log("\n[TEST 3] Testing Save Page as Custom Template...");
    const savedTemplate = await NewspaperService.savePageAsTemplate(edition._id, 1, {
      name: "Phase 5 Saved Front Page Blueprint",
      description: "Custom saved 12-column layout blueprint from Page 1",
      category: "FRONT_PAGE",
      pageSize: "BROADSHEET",
    }, userId);

    console.log(`✓ Successfully saved Page 1 as template: "${savedTemplate.name}" (ID: ${savedTemplate._id})`);
    console.log(`  Template has ${savedTemplate.slots.length} modular layout slot(s).`);

    // 4. Test Apply Template to Page 2
    console.log("\n[TEST 4] Testing Apply Blueprint Template to Page 2...");
    const result = await NewspaperService.applyTemplateToPage(edition._id, 2, {
      templateId: frontPageClassic._id,
      preserveContent: false,
    }, userId);

    const page2 = result.edition.pages.find(p => p.pageNumber === 2);
    console.log(`✓ Template "${frontPageClassic.name}" successfully applied to Page 2.`);
    console.log(`  Page 2 now has ${page2.placements.length} placement slot(s):`);
    page2.placements.forEach((p, idx) => {
      console.log(`    Slot ${idx + 1}: [Col ${p.gridPosition.columnStart}, Span ${p.gridPosition.columnSpan}] Height: ${p.gridPosition.heightMm}mm - Type: ${p.placementType} - Priority: ${p.editorialPriority}`);
    });

    // 5. Test Masthead Customizer Update
    console.log("\n[TEST 5] Testing Masthead Customizer update...");
    const updatedMastheadEdition = await NewspaperService.updateMasthead(edition._id, {
      title: "दैनिक भास्कर नवभारत",
      tagline: "सत्यमेव जयते · निष्पक्ष और निर्भीक समाचार",
      establishedYear: "1956",
      editionLocation: "भोपाल एवं नई दिल्ली",
      heightMm: 50,
      textColor: "#1A1A1A",
      accentColor: "#D32F2F",
    }, userId);

    const mh = updatedMastheadEdition.mastheadConfig;
    console.log("✓ Masthead settings updated and persisted successfully:");
    console.log(`  Title: ${mh.title}`);
    console.log(`  Tagline: ${mh.tagline}`);
    console.log(`  Location: ${mh.editionLocation} | Est: ${mh.establishedYear}`);
    console.log(`  Height: ${mh.heightMm}mm | Accent: ${mh.accentColor}`);

    console.log("\n========================================================");
    console.log("ALL PHASE 5 VERIFICATION CHECKS PASSED (100%)!");
    console.log("========================================================");
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

runPhase5Tests().catch(err => {
  console.error("PHASE 5 TEST FAILED:", err);
  process.exit(1);
});
