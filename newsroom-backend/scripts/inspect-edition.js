import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import { NewspaperEdition } from '../src/modules/newspaper/newspaper-edition.model.js';

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);

  const targetId = '6b03304b91ff2675969975eb';
  let edition = await NewspaperEdition.findById(targetId);
  if (!edition) {
    console.log('Edition NOT found with id', targetId);
    const recent = await NewspaperEdition.find().sort({ updatedAt: -1 }).limit(5);
    console.log('Recent editions:', recent.map(e => ({ id: e._id.toString(), title: e.editionTitle, p1Placements: e.pages[0]?.placements?.length })));
  } else {
    console.log('Edition Found:', edition.editionTitle, 'ID:', edition._id.toString());
    console.log('Page Settings:', edition.pageSettings);
    console.log('Grid Config:', edition.gridConfig);
    console.log('Masthead Config:', edition.mastheadConfig);
    edition.pages.forEach((p, idx) => {
      console.log(`Page ${p.pageNumber} (${p.sectionName}): ${p.placements?.length || 0} placements, headerSettings:`, p.headerSettings);
      p.placements?.forEach((pl, i) => {
        console.log(`  Placement ${i+1}: [Col ${pl.gridPosition?.columnStart}, Span ${pl.gridPosition?.columnSpan}] y: ${pl.gridPosition?.yMm}mm, h: ${pl.gridPosition?.heightMm}mm - type: ${pl.placementType} - headline: "${pl.editorialSnapshot?.headline}"`);
      });
    });
  }

  await mongoose.disconnect();
}

check().catch(console.error);
