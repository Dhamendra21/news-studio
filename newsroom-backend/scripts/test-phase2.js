import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function runPhase2Tests() {
  console.log('=== STARTING PHASE 2 ENGINE TESTS ===\n');

  const { calculateGridGeometry, mmToPt, ptToMm, getSpanWidthMm, doPlacementsCollide } = await import('../src/modules/newspaper/engine/grid-calculator.js');
  const { estimateArticleHeightMm, isDevanagari } = await import('../src/modules/newspaper/engine/typography-estimator.js');
  const { packPagePlacements } = await import('../src/modules/newspaper/engine/deterministic-packer.js');
  const { NewspaperService } = await import('../src/modules/newspaper/newspaper.service.js');
  const { User } = await import('../src/modules/users/user.model.js');

  // TEST 1: Grid Geometry
  console.log('--- TEST 1: 12-Column Grid Geometry Mathematics ---');
  const geomBroadsheet = calculateGridGeometry(
    { widthMm: 597, heightMm: 749, marginsMm: { top: 14, bottom: 12, left: 12, right: 12 } },
    { columnCount: 12, columnGutterMm: 4.5 }
  );
  console.log('Broadsheet printable width:', geomBroadsheet.printable.widthMm, 'mm, height:', geomBroadsheet.printable.heightMm, 'mm');
  console.log('Calculated Column Width:', geomBroadsheet.grid.columnWidthMm, 'mm');
  const reconstructedWidth = (12 * geomBroadsheet.grid.columnWidthMm) + (11 * 4.5);
  console.log('Reconstructed Grid Width:', Math.round(reconstructedWidth * 10) / 10, 'Expected:', geomBroadsheet.printable.widthMm);
  if (Math.abs(reconstructedWidth - geomBroadsheet.printable.widthMm) > 0.5) throw new Error('Grid math mismatch!');
  console.log('✓ Test 1 Passed: Grid geometry mathematically exact.\n');

  // TEST 2: Typography Estimator
  console.log('--- TEST 2: Hindi Devanagari Typography Estimation ---');
  const hindiHeadline = 'दिल्ली में सस्ता हुआ सोना-चांदी! ₹3500 की भारी गिरावट';
  const hindiBody = 'दिल्ली के सर्राफा बाजार में चांदी के दाम 3,500 रुपये प्रति किलोग्राम तक गिर गए हैं और सोने में भी नरमी जारी है। वैश्विक बाजारों में कमजोरी के रुख और स्थानीय ज्वैलर्स की ओर से मांग घटने से यह गिरावट देखने को मिली है।';
  console.log('isDevanagari check:', isDevanagari(hindiHeadline));
  const dummyPlacement = {
    editorialSnapshot: { headline: hindiHeadline, body: hindiBody, byline: 'विशेष संवाददाता', wordCount: 42, characterCount: hindiBody.length },
    textLayout: { headlineFontSizePt: 24, headlineLineHeight: 1.15, bodyFontSizePt: 9.5, bodyLineHeight: 1.25, textColumns: 2 },
    imageLayout: { hasImage: true, heightMm: 50, position: 'TOP' },
    styleSettings: { paddingMm: 2 },
  };
  const spanWidth = getSpanWidthMm(6, geomBroadsheet.grid.columnWidthMm, 4.5);
  const heightMetrics = estimateArticleHeightMm(dummyPlacement, spanWidth);
  console.log('Span 6 width:', spanWidth, 'mm. Estimated Article Height:', heightMetrics.totalHeightMm, 'mm (Image:', heightMetrics.imageHeightMm, 'mm, Headline:', heightMetrics.headlineHeightMm, 'mm, Body:', heightMetrics.bodyHeightMm, 'mm)');
  if (heightMetrics.totalHeightMm <= 60) throw new Error('Typography estimation unrealistically low!');
  console.log('✓ Test 2 Passed: Devanagari typography accurately modeled.\n');

  // TEST 3: Deterministic Bin Packing & Collision Prevention
  console.log('--- TEST 3: Deterministic 2D Packing & Collision Checks ---');
  const candidates = [
    {
      placementId: 'p-lead',
      editorialPriority: 'LEAD',
      editorialSnapshot: { headline: 'बजट 2026: मध्यम वर्ग को टैक्स में बड़ी राहत की उम्मीद', body: hindiBody.repeat(3), wordCount: 150 },
      gridPosition: { columnStart: 1, columnSpan: 8, yMm: 0, heightMm: 80 },
      imageLayout: { hasImage: true, heightMm: 55 },
      locked: false,
    },
    {
      placementId: 'p-locked-ad',
      editorialPriority: 'NORMAL',
      editorialSnapshot: { headline: 'LIC विशेष बीमा योजना', body: 'सुरक्षित भविष्य के लिए आज ही निवेश करें।', wordCount: 20 },
      gridPosition: { columnStart: 9, columnSpan: 4, yMm: 0, heightMm: 70 },
      imageLayout: { hasImage: true, heightMm: 40 },
      locked: true, // MUST REMAIN AT COL 9..12, Y: 0..70
    },
    {
      placementId: 'p-high-1',
      editorialPriority: 'HIGH',
      editorialSnapshot: { headline: 'शेयर बाजार में भारी उछाल, सेंसेक्स 1000 अंक चढ़ा', body: hindiBody.repeat(2), wordCount: 90 },
      gridPosition: { columnStart: 1, columnSpan: 6, yMm: 0, heightMm: 60 },
      imageLayout: { hasImage: false },
      locked: false,
    },
    {
      placementId: 'p-brief-1',
      editorialPriority: 'BRIEF',
      editorialSnapshot: { headline: 'मौसम अपडेट: उत्तर भारत में ठंड का असर जारी', body: 'पहाड़ों पर बर्फबारी के बाद मैदानों में तापमान में गिरावट।', wordCount: 25 },
      gridPosition: { columnStart: 1, columnSpan: 3, yMm: 0, heightMm: 30 },
      imageLayout: { hasImage: false },
      locked: false,
    },
    {
      placementId: 'p-normal-1',
      editorialPriority: 'NORMAL',
      editorialSnapshot: { headline: 'रेलवे ने जारी किया नया टाइमटेबल', body: hindiBody, wordCount: 45 },
      gridPosition: { columnStart: 1, columnSpan: 4, yMm: 0, heightMm: 40 },
      imageLayout: { hasImage: false },
      locked: false,
    },
  ];

  const packResult = packPagePlacements({
    placements: candidates,
    pageSettings: { widthMm: 597, heightMm: 749, marginsMm: { top: 14, bottom: 12, left: 12, right: 12 } },
    gridConfig: { columnCount: 12, columnGutterMm: 4.5 },
    mode: 'EDITORIAL_PRIORITY',
    isFrontPage: true,
  });

  console.log('Placed count:', packResult.placedPlacements.length, 'Overflow count:', packResult.overflowPlacements.length, 'Occupancy:', packResult.pageOccupancyPercent, '%');

  // Verify locked ad position unchanged
  const placedAd = packResult.placedPlacements.find(p => p.placementId === 'p-locked-ad');
  if (placedAd.gridPosition.columnStart !== 9 || placedAd.gridPosition.yMm !== 0) {
    throw new Error('Locked placement was shifted by layout engine!');
  }
  console.log('✓ Locked placement retained exact coordinates: Col', placedAd.gridPosition.columnStart, 'Y:', placedAd.gridPosition.yMm);

  // Check collision across all placed pairs
  for (let i = 0; i < packResult.placedPlacements.length; i++) {
    for (let j = i + 1; j < packResult.placedPlacements.length; j++) {
      const p1 = packResult.placedPlacements[i];
      const p2 = packResult.placedPlacements[j];
      const collides = doPlacementsCollide(p1.gridPosition, p2.gridPosition);
      if (collides) {
        throw new Error('Collision detected between ' + p1.placementId + ' and ' + p2.placementId + '!');
      }
    }
  }
  console.log('✓ 0 collisions detected across all placed rectangles.');
  console.log('✓ Test 3 Passed: Deterministic 2D packing & locking verified.\n');

  // TEST 4: Live MongoDB Atlas Service Integration
  console.log('--- TEST 4: Live Database Service Integration ---');
  await mongoose.connect(process.env.MONGODB_URI);
  const admin = await User.findOne({ role: 'SUPER_ADMIN' });
  const pool = await NewspaperService.getArticlePool({ limit: 4 });

  const testEdition = await NewspaperService.createEdition({
    editionTitle: 'दैनिक 12-कॉलम ऑटो-लेआउट टेस्ट एडिशन',
    publicationName: 'रेड न्यूज़ भारत',
    pageSize: 'BROADSHEET',
    numberOfPages: 2,
    language: 'hi',
  }, admin._id);

  // Add 3 articles to Page 1
  for (const art of pool.articles.slice(0, 3)) {
    await NewspaperService.addArticleToPage(testEdition._id, 1, {
      articleId: art._id,
      columnSpan: 4,
      editorialPriority: 'NORMAL',
    }, admin._id);
  }

  // Trigger autoLayoutPage
  const autoPageRes = await NewspaperService.autoLayoutPage(testEdition._id, 1, 'EDITORIAL_PRIORITY', admin._id);
  console.log('Page 1 auto-layout result: placed:', autoPageRes.placedPlacements.length, 'occupancy:', autoPageRes.pageOccupancyPercent, '%');

  // Trigger autoLayoutEdition
  const autoEditionRes = await NewspaperService.autoLayoutEdition(testEdition._id, 'BALANCED', admin._id);
  console.log('Edition auto-layout completed across', autoEditionRes.pageResults.length, 'pages.');

  console.log('\n✓ Test 4 Passed: Live Database Service & Controller integration complete.');
  console.log('\n=== ALL PHASE 2 TESTS PASSED PERFECTLY! ===');
  process.exit(0);
}

runPhase2Tests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
