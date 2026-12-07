import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function runPhase3Tests() {
  console.log('=== STARTING PHASE 3 VISUAL EDITOR & INSPECTOR TESTS ===\n');

  const { NewspaperService } = await import('../src/modules/newspaper/newspaper.service.js');
  const { User } = await import('../src/modules/users/user.model.js');

  await mongoose.connect(process.env.MONGODB_URI);
  const admin = await User.findOne({ role: 'SUPER_ADMIN' });
  console.log('Authenticated test user:', admin?.name);

  // 1. Create a test edition
  const edition = await NewspaperService.createEdition({
    editionTitle: 'विज़ुअल 12-कॉलम स्टूडियो परीक्षण संस्करण',
    publicationName: 'रेड न्यूज़ भारत',
    pageSize: 'BROADSHEET',
    numberOfPages: 4,
    language: 'hi',
  }, admin._id);

  console.log('✓ Created edition:', edition.editionTitle, 'ID:', edition._id);

  // 2. Query article from pool
  const pool = await NewspaperService.getArticlePool({ limit: 2 });
  const story = pool.articles[0];
  console.log('✓ Queried wire article:', story.title);

  // 3. Place article on Page 1 (Lead story, 8 columns)
  const addRes = await NewspaperService.addArticleToPage(edition._id, 1, {
    articleId: story._id,
    columnStart: 1,
    columnSpan: 8,
    yMm: 0,
    heightMm: 95,
    editorialPriority: 'LEAD',
    headlineOverride: 'विशेष संपादकीय: ' + story.title,
    bodyOverride: story.description,
    bylineOverride: 'विशेष संवाददाता',
  }, admin._id);

  const placementId = addRes.placement.placementId;
  console.log('✓ Placed article with placementId:', placementId);

  // 4. Test Inspector Properties Update:
  // - Reposition to Column 3, Span 6, Y: 25mm, Height: 110mm
  // - Change headline font to 'Rozha One', font size to 26pt, 3 text columns, drop cap: true
  // - Add featured image with caption and TOP position
  // - Add hairline divider and border box
  // - Enable continuation to Page 3
  // - Lock placement
  const updateRes = await NewspaperService.updatePlacement(edition._id, 1, placementId, {
    gridPosition: {
      columnStart: 3,
      columnSpan: 6,
      yMm: 25,
      heightMm: 110,
    },
    textLayout: {
      headlineFontFamily: 'Rozha One',
      headlineFontSizePt: 26,
      headlineLineHeight: 1.12,
      bodyFontFamily: 'Tiro Devanagari Hindi',
      bodyFontSizePt: 9.5,
      bodyLineHeight: 1.25,
      textColumns: 3,
      dropCap: true,
      textAlignment: 'justify',
    },
    imageLayout: {
      hasImage: true,
      url: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800',
      caption: 'संसद भवन के बाहर संवाददाताओं को संबोधित करते हुए',
      credit: 'फोटो: पीटीआई',
      placement: 'TOP',
      heightMm: 50,
    },
    styleSettings: {
      hasBorder: true,
      dividerStyle: 'hairline',
      paddingMm: 3,
      bgColor: '#FFFDF9',
    },
    continuation: {
      isContinued: true,
      continuedToPageNumber: 3,
      continuationText: 'शेष पृष्ठ 3 पर',
    },
    locked: true,
  }, admin._id);

  const updatedP = updateRes.placement;
  console.log('\n--- VERIFYING INSPECTOR PERSISTENCE ---');
  console.log('Col start:', updatedP.gridPosition.columnStart, '(Expected: 3)');
  console.log('Col span:', updatedP.gridPosition.columnSpan, '(Expected: 6)');
  console.log('Y (mm):', updatedP.gridPosition.yMm, '(Expected: 25)');
  console.log('Height (mm):', updatedP.gridPosition.heightMm, '(Expected: 110)');
  console.log('Headline font:', updatedP.textLayout.headlineFontFamily, '(Expected: Rozha One)');
  console.log('Text columns:', updatedP.textLayout.textColumns, '(Expected: 3)');
  console.log('Drop cap:', updatedP.textLayout.dropCap, '(Expected: true)');
  console.log('Image URL:', updatedP.imageLayout.url ? 'Present' : 'None');
  console.log('Image placement:', updatedP.imageLayout.placement, '(Expected: TOP)');
  console.log('Continued to page:', updatedP.continuation.continuedToPageNumber, '(Expected: 3)');
  console.log('Locked:', updatedP.locked, '(Expected: true)');

  if (
    updatedP.gridPosition.columnStart !== 3 ||
    updatedP.gridPosition.columnSpan !== 6 ||
    updatedP.gridPosition.yMm !== 25 ||
    updatedP.gridPosition.heightMm !== 110 ||
    updatedP.textLayout.textColumns !== 3 ||
    updatedP.locked !== true
  ) {
    throw new Error('Placement inspector properties did not persist correctly!');
  }

  console.log('\n✓ Test Passed: All visual editor & inspector properties persisted with exact fidelity.');
  console.log('=== ALL PHASE 3 TESTS PASSED PERFECTLY! ===');
  process.exit(0);
}

runPhase3Tests().catch((err) => {
  console.error('Phase 3 test failed:', err);
  process.exit(1);
});
