import {
  calculateGridGeometry,
  getSpanWidthMm,
  doPlacementsCollide,
} from "./grid-calculator.js";
import { estimateArticleHeightMm } from "./typography-estimator.js";

/**
 * Priority weights for sorting candidate articles
 */
const PRIORITY_SCORES = {
  BREAKING: 100,
  LEAD: 90,
  HIGH: 70,
  NORMAL: 50,
  BRIEF: 30,
};

/**
 * Recommended default column spans based on editorial priority
 */
const DEFAULT_COLUMN_SPANS = {
  BREAKING: 12,
  LEAD: 8,
  HIGH: 6,
  NORMAL: 4,
  BRIEF: 2,
};

/**
 * Deterministic 12-Column Newspaper Layout Engine
 * Packs articles onto a physical newspaper page without overlapping, respecting
 * physical millimeter dimensions and editorial priority.
 *
 * @param {Object} options
 * @param {Array} options.placements - Candidate placements to layout
 * @param {Object} options.pageSettings - Physical page configuration (mm)
 * @param {Object} options.gridConfig - 12-column grid configuration
 * @param {string} options.mode - "EDITORIAL_PRIORITY" | "BALANCED" | "COMPACT" | "IMAGE_FOCUSED"
 * @param {boolean} options.isFrontPage - Whether page includes top masthead
 * @returns {Object} { placedPlacements, overflowPlacements, pageOccupancyPercent }
 */
export function packPagePlacements({
  placements = [],
  pageSettings,
  gridConfig,
  mode = "EDITORIAL_PRIORITY",
  isFrontPage = false,
}) {
  const geom = calculateGridGeometry(pageSettings, gridConfig);
  const columnCount = geom.grid.columnCount; // 12
  const colWidthMm = geom.grid.columnWidthMm;
  const gutterMm = geom.grid.columnGutterMm;
  const maxContentHeightMm = geom.printable.contentHeightMm;

  // Masthead offset on Front Page
  const mastheadOffsetMm = isFrontPage ? 45 : 0;
  const effectiveMaxHeightMm = Math.max(20, maxContentHeightMm - mastheadOffsetMm);

  // 1. Separate locked placements from dynamic placements
  const lockedPlacements = placements.filter((p) => p.locked);
  const unlockedPlacements = placements.filter((p) => !p.locked);

  // 2. Track occupied space across all 12 columns
  // colHeights tracks current Y position in mm from top of content area for columns 0..11
  const colHeights = new Array(columnCount).fill(0);

  // Populate colHeights with locked placements
  for (const locked of lockedPlacements) {
    const colStartIdx = Math.max(0, locked.gridPosition.columnStart - 1);
    const colSpan = Math.max(1, Math.min(columnCount - colStartIdx, locked.gridPosition.columnSpan));
    const endY = locked.gridPosition.yMm + locked.gridPosition.heightMm;

    for (let c = colStartIdx; c < colStartIdx + colSpan; c++) {
      if (endY > colHeights[c]) {
        colHeights[c] = endY;
      }
    }
  }

  // 3. Sort unlocked articles by priority score & word count
  const sortedCandidates = [...unlockedPlacements].sort((a, b) => {
    const scoreA = PRIORITY_SCORES[a.editorialPriority] || 50;
    const scoreB = PRIORITY_SCORES[b.editorialPriority] || 50;

    if (scoreB !== scoreA) return scoreB - scoreA;

    // Secondary sort: presence of lead image
    const imgA = a.imageLayout?.hasImage ? 1 : 0;
    const imgB = b.imageLayout?.hasImage ? 1 : 0;
    if (imgB !== imgA) return imgB - imgA;

    // Tertiary sort: word count
    const wordsA = a.editorialSnapshot?.wordCount || 0;
    const wordsB = b.editorialSnapshot?.wordCount || 0;
    return wordsB - wordsA;
  });

  const placedPlacements = [...lockedPlacements];
  const overflowPlacements = [];

  // 4. Deterministic Placement Loop
  for (const item of sortedCandidates) {
    const priority = item.editorialPriority || "NORMAL";
    let targetSpan = item.gridPosition?.columnSpan || DEFAULT_COLUMN_SPANS[priority] || 4;

    // Adjust column span according to layout mode
    if (mode === "COMPACT") {
      if (targetSpan > 6) targetSpan = 6;
      else if (targetSpan === 4) targetSpan = 3;
    } else if (mode === "IMAGE_FOCUSED" && item.imageLayout?.hasImage) {
      if (targetSpan < 6 && priority !== "BRIEF") targetSpan = 6;
    } else if (mode === "BALANCED") {
      if (targetSpan === 8 && priority !== "LEAD") targetSpan = 6;
    }

    targetSpan = Math.max(1, Math.min(columnCount, targetSpan));
    const spanWidthMm = getSpanWidthMm(targetSpan, colWidthMm, gutterMm);

    // Calculate actual typographic height requirement
    const heightMetrics = estimateArticleHeightMm(item, spanWidthMm);
    const requiredHeightMm = Math.max(25, heightMetrics.totalHeightMm);

    // Find best column start (colStart 1..12 - targetSpan + 1)
    let bestColStart = -1;
    let bestStartY = Infinity;

    const maxColStart = columnCount - targetSpan + 1;

    for (let cStart = 1; cStart <= maxColStart; cStart++) {
      const startIdx = cStart - 1;
      // Current max Y among the columns this span will cover
      let spanMaxY = 0;
      for (let c = startIdx; c < startIdx + targetSpan; c++) {
        if (colHeights[c] > spanMaxY) {
          spanMaxY = colHeights[c];
        }
      }

      // Check collision with any locked placement
      const candidateBox = {
        columnStart: cStart,
        columnSpan: targetSpan,
        yMm: spanMaxY,
        heightMm: requiredHeightMm,
      };

      const hasCollision = lockedPlacements.some((lp) =>
        doPlacementsCollide(candidateBox, {
          columnStart: lp.gridPosition.columnStart,
          columnSpan: lp.gridPosition.columnSpan,
          yMm: lp.gridPosition.yMm,
          heightMm: lp.gridPosition.heightMm,
        })
      );

      if (!hasCollision) {
        // Tie-breaker: choose slot with lowest Y, or more balanced left-right distribution
        if (spanMaxY < bestStartY) {
          bestStartY = spanMaxY;
          bestColStart = cStart;
        } else if (spanMaxY === bestStartY && mode === "BALANCED") {
          // In balanced mode, alternate columns to avoid heavy left-loading
          if (Math.abs(cStart - 1) < Math.abs(bestColStart - 1)) {
            bestColStart = cStart;
          }
        }
      }
    }

    // Check if the article fits vertically within page boundaries
    if (bestColStart !== -1 && bestStartY + requiredHeightMm <= effectiveMaxHeightMm) {
      // Place the article
      const placedItem = {
        ...item,
        gridPosition: {
          ...item.gridPosition,
          columnStart: bestColStart,
          columnSpan: targetSpan,
          yMm: Math.round(bestStartY * 10) / 10,
          heightMm: Math.round(requiredHeightMm * 10) / 10,
          isAutoHeight: true,
        },
        textLayout: {
          ...item.textLayout,
          textColumns: targetSpan >= 8 ? 3 : targetSpan >= 5 ? 2 : 1,
        },
      };

      placedPlacements.push(placedItem);

      // Update column height map
      const startIdx = bestColStart - 1;
      const newY = bestStartY + requiredHeightMm + 3; // 3mm vertical separation rule
      for (let c = startIdx; c < startIdx + targetSpan; c++) {
        colHeights[c] = newY;
      }
    } else {
      // Does not fit on this page -> queue for overflow
      overflowPlacements.push({
        ...item,
        overflowReason: bestColStart === -1 ? "NO_GRID_SPACE" : "EXCEEDS_PAGE_HEIGHT",
        requiredHeightMm,
        suggestedSpan: targetSpan,
      });
    }
  }

  // Calculate total page area occupancy percentage
  const totalPrintableAreaSqMm = (columnCount * colWidthMm + (columnCount - 1) * gutterMm) * effectiveMaxHeightMm;
  const occupiedAreaSqMm = placedPlacements.reduce((sum, p) => {
    const width = getSpanWidthMm(p.gridPosition.columnSpan, colWidthMm, gutterMm);
    return sum + width * p.gridPosition.heightMm;
  }, 0);

  const pageOccupancyPercent = Math.min(100, Math.round((occupiedAreaSqMm / totalPrintableAreaSqMm) * 100));

  return {
    placedPlacements,
    overflowPlacements,
    pageOccupancyPercent,
    columnHeightsMm: colHeights,
    metrics: {
      totalCandidates: placements.length,
      placedCount: placedPlacements.length,
      overflowCount: overflowPlacements.length,
    },
  };
}
