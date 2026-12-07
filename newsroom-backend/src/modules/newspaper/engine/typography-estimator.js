import { mmToPt, ptToMm } from "./grid-calculator.js";

/**
 * Typographic Metrics & Height Estimator
 * Specifically calibrated for Hindi Devanagari (Tiro Devanagari Hindi, Rozha One)
 * and Latin typography in newspaper multi-column layouts.
 */

// Average character advance width ratios relative to font size (em)
const DEVANAGARI_CHAR_WIDTH_RATIO = 0.58; // Devanagari conjuncts and matras average ~0.58em
const LATIN_CHAR_WIDTH_RATIO = 0.50;      // Standard proportional sans/serif average ~0.50em

/**
 * Detect if text primarily contains Devanagari Unicode codepoints (\u0900-\u097F)
 */
export function isDevanagari(text) {
  if (!text) return false;
  const devanagariMatches = text.match(/[\u0900-\u097F]/g);
  return (devanagariMatches?.length || 0) > text.length * 0.2;
}

/**
 * Estimate required physical vertical height (in mm) for an article placement
 * @param {Object} placement - Article placement with editorialSnapshot, textLayout, imageLayout, gridPosition
 * @param {number} availableWidthMm - Physical width of the allocated column span
 * @returns {Object} { totalHeightMm, headlineHeightMm, bodyHeightMm, imageHeightMm, estimatedLines }
 */
export function estimateArticleHeightMm(placement, availableWidthMm) {
  const widthPt = mmToPt(availableWidthMm);
  const paddingMm = Number(placement.styleSettings?.paddingMm ?? 2);
  const usableWidthPt = Math.max(20, widthPt - mmToPt(paddingMm * 2));

  const snapshot = placement.editorialSnapshot || {};
  const textLayout = placement.textLayout || {};
  const imageLayout = placement.imageLayout || {};

  let totalHeightPt = 0;

  // 1. Headline Estimation
  const headline = snapshot.headline || "समाचार शीर्षक";
  const headlineFontPt = Number(textLayout.headlineFontSizePt) || 22;
  const headlineLineHeight = Number(textLayout.headlineLineHeight) || 1.15;
  const isDevHeadline = isDevanagari(headline);
  const headlineCharRatio = isDevHeadline ? DEVANAGARI_CHAR_WIDTH_RATIO : LATIN_CHAR_WIDTH_RATIO;

  // Average line capacity in characters
  const charsPerHeadlineLine = Math.max(10, Math.floor(usableWidthPt / (headlineFontPt * headlineCharRatio)));
  const headlineLines = Math.max(1, Math.ceil(headline.length / charsPerHeadlineLine));
  const headlineHeightPt = headlineLines * (headlineFontPt * headlineLineHeight);
  totalHeightPt += headlineHeightPt;

  // 2. Subheadline (Kicker/Deck) if present
  let subheadlineHeightPt = 0;
  if (snapshot.subheadline && snapshot.subheadline.trim()) {
    const subFontPt = Math.max(10, Math.round(headlineFontPt * 0.55));
    const charsPerSubLine = Math.max(15, Math.floor(usableWidthPt / (subFontPt * headlineCharRatio)));
    const subLines = Math.max(1, Math.ceil(snapshot.subheadline.length / charsPerSubLine));
    subheadlineHeightPt = subLines * (subFontPt * 1.25) + 4; // 4pt margin
    totalHeightPt += subheadlineHeightPt;
  }

  // 3. Byline & Dateline
  let bylineHeightPt = 0;
  if (snapshot.byline || snapshot.dateline) {
    bylineHeightPt = 14; // Standard 9pt font + 5pt spacing
    totalHeightPt += bylineHeightPt;
  }

  // 4. Image Height
  let imageHeightPt = 0;
  if (imageLayout.hasImage || imageLayout.url) {
    if (imageLayout.heightMm && imageLayout.heightMm > 0) {
      imageHeightPt = mmToPt(imageLayout.heightMm);
    } else {
      // Calculate from aspect ratio
      const arParts = (imageLayout.aspectRatio || "16:9").split(":").map(Number);
      const aspect = arParts[0] && arParts[1] ? arParts[0] / arParts[1] : 1.777;
      imageHeightPt = Math.min(usableWidthPt / aspect, 220); // cap max image height
    }
    // Add caption margin if caption present
    if (imageLayout.caption) {
      imageHeightPt += 18; // caption text + spacing
    }
    totalHeightPt += imageHeightPt;
  }

  // 5. Body Text Multi-Column Flow Estimation
  const bodyText = snapshot.body || "";
  const bodyFontPt = Number(textLayout.bodyFontSizePt) || 9.5;
  const bodyLineHeight = Number(textLayout.bodyLineHeight) || 1.25;
  const textColumns = Math.max(1, Math.min(6, Number(textLayout.textColumns) || 1));
  const isDevBody = isDevanagari(bodyText);
  const bodyCharRatio = isDevBody ? DEVANAGARI_CHAR_WIDTH_RATIO : LATIN_CHAR_WIDTH_RATIO;

  // Column width inside the article box
  const internalGutterPt = 10; // ~3.5mm
  const singleColWidthPt = Math.max(
    20,
    (usableWidthPt - (textColumns - 1) * internalGutterPt) / textColumns
  );

  const charsPerBodyLine = Math.max(12, Math.floor(singleColWidthPt / (bodyFontPt * bodyCharRatio)));

  // Estimate lines per paragraph
  const paragraphs = bodyText.split(/\n+/).filter((p) => p.trim().length > 0);
  let totalBodyLines = 0;

  if (paragraphs.length === 0) {
    // If no explicit paragraph breaks, estimate from overall length
    totalBodyLines = Math.max(1, Math.ceil(bodyText.length / charsPerBodyLine));
  } else {
    for (const para of paragraphs) {
      const paraLines = Math.max(1, Math.ceil(para.trim().length / charsPerBodyLine));
      totalBodyLines += paraLines;
    }
  }

  // Multi-column vertical height distribution
  const linesPerColumn = Math.ceil(totalBodyLines / textColumns);
  const paragraphSpacingTotalPt = Math.max(0, (paragraphs.length - 1) * Number(textLayout.paragraphSpacingPt || 3));
  const bodyHeightPt = linesPerColumn * (bodyFontPt * bodyLineHeight) + paragraphSpacingTotalPt;
  totalHeightPt += bodyHeightPt;

  // 6. Padding & Border Box
  totalHeightPt += mmToPt(paddingMm * 2) + 6; // internal breathing margin

  const totalHeightMm = Math.max(25, Math.ceil(ptToMm(totalHeightPt)));

  return {
    totalHeightMm,
    totalHeightPt: mmToPt(totalHeightMm),
    headlineHeightMm: ptToMm(headlineHeightPt),
    subheadlineHeightMm: ptToMm(subheadlineHeightPt),
    bylineHeightMm: ptToMm(bylineHeightPt),
    imageHeightMm: ptToMm(imageHeightPt),
    bodyHeightMm: ptToMm(bodyHeightPt),
    estimatedLines: {
      headline: headlineLines,
      bodyTotal: totalBodyLines,
      bodyPerCol: linesPerColumn,
    },
  };
}
