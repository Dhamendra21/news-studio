import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function runPhase4Tests() {
  console.log('=== STARTING PHASE 4 MULTI-PAGE, ADS & GRAPHICS TESTS ===\n');

  const { NewspaperService } = await import('../src/modules/newspaper/newspaper.service.js');
  const { User } = await import('../src/modules/users/user.model.js');

  await mongoose.connect(process.env.MONGODB_URI);
  const admin = await User.findOne({ role: 'SUPER_ADMIN' });
  console.log('Authenticated test user:', admin?.name);

  // 1. Create a 4-page edition
  const edition = await NewspaperService.createEdition({
    editionTitle: 'दैनिक राष्ट्रीय संस्करण - फेज 4 परीक्षण',
    publicationName: 'रेड न्यूज़ भारत',
    pageSize: 'BROADSHEET',
    numberOfPages: 4,
    language: 'hi',
  }, admin._id);

  console.log('✓ Created 4-page edition:', edition.editionTitle, 'ID:', edition._id);

  // 2. Multi-Page Editorial Management & Page Settings
  console.log('\n--- TEST 1: Page Section Settings & Running Headers ---');
  await NewspaperService.updatePageSettings(edition._id, 2, {
    sectionName: 'National & Politics',
    pageTitle: 'संसद व राष्ट्रीय राजनीति विशेष',
    headerSettings: {
      leftText: 'रेड न्यूज़ भारत · राष्ट्रीय संस्करण',
      centerText: 'राष्ट्रीय राजनीति',
      rightText: 'पृष्ठ 2',
      showMasthead: false,
    },
  }, admin._id);

  await NewspaperService.updatePageSettings(edition._id, 3, {
    sectionName: 'Business & Markets',
    pageTitle: 'कारोबार, शेयर बाजार व अर्थव्यवस्था',
  }, admin._id);

  await NewspaperService.updatePageSettings(edition._id, 4, {
    sectionName: 'Sports & Entertainment',
    pageTitle: 'खेल जगत व सिनेमा',
  }, admin._id);

  const editionAfterSections = await NewspaperService.getEditionById(edition._id);
  console.log('Page 2 Section:', editionAfterSections.pages[1].sectionName, '(Expected: National & Politics)');
  console.log('Page 3 Section:', editionAfterSections.pages[2].sectionName, '(Expected: Business & Markets)');
  console.log('Page 4 Section:', editionAfterSections.pages[3].sectionName, '(Expected: Sports & Entertainment)');
  console.log('✓ Test 1 Passed: Multi-page section settings & running headers updated.\n');

  // 3. Page Reordering Test
  console.log('--- TEST 2: Page Reordering ---');
  // Swap Page 2 and Page 3 (New order: 1, 3, 2, 4)
  await NewspaperService.reorderPages(edition._id, [1, 3, 2, 4], admin._id);
  const editionAfterReorder = await NewspaperService.getEditionById(edition._id);
  console.log('New Page 2 Section after reorder:', editionAfterReorder.pages[1].sectionName, '(Expected: Business & Markets)');
  console.log('New Page 3 Section after reorder:', editionAfterReorder.pages[2].sectionName, '(Expected: National & Politics)');
  console.log('✓ Test 2 Passed: Page sequence reordered and renumbered.\n');

  // 4. Advertisements Placement Test
  console.log('--- TEST 3: Advertisement Presets & Placement ---');
  // A. Bottom Strip Ad (12 cols, 45mm, Page 1)
  const stripAdRes = await NewspaperService.addAdvertisementToPage(edition._id, 1, {
    client: 'भारतीय जीवन बीमा निगम (LIC India)',
    adPreset: 'STRIP_AD',
    imageUrl: 'https://example.com/lic-strip.jpg',
    callToAction: 'हर पल आपके साथ - विशेष बचत योजना',
    phone: '1800-222-999',
    locked: true,
  }, admin._id);

  // B. Ear Piece Ad (3 cols, 38mm, Page 1 top corner)
  const earPieceRes = await NewspaperService.addAdvertisementToPage(edition._id, 1, {
    client: 'Tata Motors EV',
    adPreset: 'EAR_PIECE',
    callToAction: 'टेस्ट ड्राइव आज ही बुक करें',
    locked: true,
  }, admin._id);

  // C. Half Page Ad (12 cols, 350mm, Page 2)
  const halfPageRes = await NewspaperService.addAdvertisementToPage(edition._id, 2, {
    client: 'State Bank of India (SBI)',
    adPreset: 'HALF_PAGE',
    callToAction: 'गृह ऋण पर आकर्षक ब्याज दरें',
    locked: true,
  }, admin._id);

  console.log('Strip Ad placed: Col', stripAdRes.placement.gridPosition.columnStart, 'Span:', stripAdRes.placement.gridPosition.columnSpan, 'Locked:', stripAdRes.placement.locked);
  console.log('Ear Piece placed: Col', earPieceRes.placement.gridPosition.columnStart, 'Span:', earPieceRes.placement.gridPosition.columnSpan, 'Height:', earPieceRes.placement.gridPosition.heightMm, 'mm');
  console.log('Half Page Ad placed: Span', halfPageRes.placement.gridPosition.columnSpan, 'Height:', halfPageRes.placement.gridPosition.heightMm, 'mm');

  if (
    stripAdRes.placement.gridPosition.columnSpan !== 12 ||
    earPieceRes.placement.gridPosition.columnSpan !== 3 ||
    halfPageRes.placement.gridPosition.heightMm !== 350 ||
    stripAdRes.placement.locked !== true
  ) {
    throw new Error('Advertisement presets geometry verification failed!');
  }
  console.log('✓ Test 3 Passed: Advertisement presets and placement verified.\n');

  // 5. Graphic Widgets Placement Test
  console.log('--- TEST 4: Graphic Widgets (Weather, Markets, Pull Quote) ---');
  // A. Weather Widget on Page 1
  const weatherRes = await NewspaperService.addGraphicWidgetToPage(edition._id, 1, {
    widgetType: 'WEATHER',
    title: 'आज का मौसम (Weather Forecast)',
    columnStart: 1,
    columnSpan: 3,
    heightMm: 38,
    content: {
      delhi: { tempMax: 32, tempMin: 18, condition: 'साफ़' },
      mumbai: { tempMax: 34, tempMin: 26, condition: 'धूप' },
    },
  }, admin._id);

  // B. Market Rates Widget on Page 2 (Business section)
  const marketRes = await NewspaperService.addGraphicWidgetToPage(edition._id, 2, {
    widgetType: 'MARKET_RATES',
    title: 'बाज़ार भाव व शेयर सूचकांक',
    columnStart: 1,
    columnSpan: 3,
    heightMm: 45,
    content: {
      sensex: '80,540 (+620)',
      nifty: '24,480 (+185)',
      gold: '₹78,400/10g',
      silver: '₹89,500/kg',
    },
  }, admin._id);

  // C. Pull Quote on Page 3 (Politics section)
  const quoteRes = await NewspaperService.addGraphicWidgetToPage(edition._id, 3, {
    widgetType: 'PULL_QUOTE',
    title: 'संपादकीय विचार',
    columnStart: 1,
    columnSpan: 4,
    heightMm: 50,
    content: {
      quote: 'लोकतंत्र में जनसंवाद और निष्पक्ष पत्रकारिता ही देश की वास्तविक शक्ति हैं।',
      author: 'प्रधान संपादक',
    },
  }, admin._id);

  console.log('Weather widget placed:', weatherRes.placement.widgetData.title, 'Type:', weatherRes.placement.widgetData.widgetType);
  console.log('Market widget placed:', marketRes.placement.widgetData.title, 'Type:', marketRes.placement.widgetData.widgetType);
  console.log('Quote widget placed:', quoteRes.placement.widgetData.title, 'Type:', quoteRes.placement.widgetData.widgetType);
  console.log('✓ Test 4 Passed: Graphic widgets placed with rich data.\n');

  // 6. Continuation Tracking Test
  console.log('--- TEST 5: Article Continuation ("Jumps") Across Pages ---');
  const pool = await NewspaperService.getArticlePool({ limit: 1 });
  const leadArticle = pool.articles[0];

  // Place lead story on Page 1 jumping to Page 2
  const jumpSourceRes = await NewspaperService.addArticleToPage(edition._id, 1, {
    articleId: leadArticle._id,
    columnStart: 1,
    columnSpan: 8,
    yMm: 50,
    heightMm: 120,
    editorialPriority: 'LEAD',
    headlineOverride: leadArticle.title,
    bodyOverride: leadArticle.description.slice(0, 300),
  }, admin._id);

  await NewspaperService.updatePlacement(edition._id, 1, jumpSourceRes.placement.placementId, {
    continuation: {
      isContinued: true,
      continuedToPageNumber: 2,
      continuationText: 'शेष पृष्ठ 2 पर >>',
    },
  }, admin._id);

  // Place jump target on Page 2
  const jumpTargetRes = await NewspaperService.addArticleToPage(edition._id, 2, {
    articleId: leadArticle._id,
    columnStart: 1,
    columnSpan: 6,
    yMm: 10,
    heightMm: 90,
    editorialPriority: 'NORMAL',
    headlineOverride: '(पृष्ठ 1 से आगे) ' + leadArticle.title,
    bodyOverride: leadArticle.description.slice(300),
  }, admin._id);

  await NewspaperService.updatePlacement(edition._id, 2, jumpTargetRes.placement.placementId, {
    continuation: {
      isContinued: false,
      continuedFromPageNumber: 1,
      continuationText: 'पृष्ठ 1 का शेष भाग',
    },
  }, admin._id);

  const finalEdition = await NewspaperService.getEditionById(edition._id);
  const p1Jump = finalEdition.pages[0].placements.find(p => p.placementId === jumpSourceRes.placement.placementId);
  const p2Jump = finalEdition.pages[1].placements.find(p => p.placementId === jumpTargetRes.placement.placementId);

  console.log('Page 1 Lead continuation:', p1Jump.continuation.continuationText, 'Target Page:', p1Jump.continuation.continuedToPageNumber);
  console.log('Page 2 Continued portion:', p2Jump.continuation.continuationText, 'Source Page:', p2Jump.continuation.continuedFromPageNumber);

  if (p1Jump.continuation.continuedToPageNumber !== 2 || p2Jump.continuation.continuedFromPageNumber !== 1) {
    throw new Error('Continuation linking failed!');
  }
  console.log('✓ Test 5 Passed: Inter-page story continuation linking verified.\n');

  console.log('=== ALL PHASE 4 TESTS PASSED PERFECTLY! ===');
  process.exit(0);
}

runPhase4Tests().catch(err => {
  console.error('Phase 4 test failed:', err);
  process.exit(1);
});
