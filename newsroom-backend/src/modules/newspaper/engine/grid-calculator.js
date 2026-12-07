/**
 * 12-Column Physical Grid Calculator
 * Handles coordinate conversions between Physical Millimeters (mm),
 * PDF PostScript Points (pt), and Screen Display Pixels (px).
 */

// 1 inch = 25.4 mm = 72 pt (PostScript standard)
export const MM_TO_PT_FACTOR = 72 / 25.4; // ~2.83464567 pt per mm
export const PT_TO_MM_FACTOR = 25.4 / 72; // ~0.35277778 mm per pt

export function mmToPt(mm) {
  return Math.round(Number(mm) * MM_TO_PT_FACTOR * 100) / 100;
}

export function ptToMm(pt) {
  return Math.round(Number(pt) * PT_TO_MM_FACTOR * 100) / 100;
}

export function mmToPx(mm, dpi = 96) {
  return Math.round((Number(mm) * dpi) / 25.4);
}

export function pxToMm(px, dpi = 96) {
  return Math.round(((Number(px) * 25.4) / dpi) * 100) / 100;
}

/**
 * Calculate complete 12-column grid geometry for a page
 * @param {Object} pageSettings - { widthMm, heightMm, marginsMm: { top, bottom, left, right } }
 * @param {Object} gridConfig - { columnCount, columnGutterMm, headerRegionMm, footerRegionMm }
 * @returns {Object} Full grid metrics in millimeters and points
 */
export function calculateGridGeometry(pageSettings, gridConfig = {}) {
  const widthMm = Number(pageSettings?.widthMm) || 597;
  const heightMm = Number(pageSettings?.heightMm) || 749;

  const marginsMm = {
    top: Number(pageSettings?.marginsMm?.top ?? 14),
    bottom: Number(pageSettings?.marginsMm?.bottom ?? 12),
    left: Number(pageSettings?.marginsMm?.left ?? 12),
    right: Number(pageSettings?.marginsMm?.right ?? 12),
  };

  const columnCount = Number(gridConfig?.columnCount) || 12;
  const columnGutterMm = Number(gridConfig?.columnGutterMm) || 4.5;
  const headerRegionMm = Number(gridConfig?.headerRegionMm ?? 18);
  const footerRegionMm = Number(gridConfig?.footerRegionMm ?? 10);

  // Usable printable area inside margins
  const printableWidthMm = Math.max(10, widthMm - (marginsMm.left + marginsMm.right));
  const printableHeightMm = Math.max(10, heightMm - (marginsMm.top + marginsMm.bottom));

  // Content area between header line and footer line
  const contentHeightMm = Math.max(10, printableHeightMm - (headerRegionMm + footerRegionMm));

  // Single column width: (printableWidth - totalGutters) / columnCount
  const totalGuttersWidthMm = Math.max(0, (columnCount - 1) * columnGutterMm);
  const singleColumnWidthMm = Math.max(
    1,
    Math.round(((printableWidthMm - totalGuttersWidthMm) / columnCount) * 100) / 100
  );

  return {
    page: {
      widthMm,
      heightMm,
      widthPt: mmToPt(widthMm),
      heightPt: mmToPt(heightMm),
      marginsMm,
      marginsPt: {
        top: mmToPt(marginsMm.top),
        bottom: mmToPt(marginsMm.bottom),
        left: mmToPt(marginsMm.left),
        right: mmToPt(marginsMm.right),
      },
    },
    printable: {
      widthMm: printableWidthMm,
      heightMm: printableHeightMm,
      widthPt: mmToPt(printableWidthMm),
      heightPt: mmToPt(printableHeightMm),
      contentHeightMm,
      contentHeightPt: mmToPt(contentHeightMm),
      headerRegionMm,
      headerRegionPt: mmToPt(headerRegionMm),
      footerRegionMm,
      footerRegionPt: mmToPt(footerRegionMm),
    },
    grid: {
      columnCount,
      columnWidthMm: singleColumnWidthMm,
      columnWidthPt: mmToPt(singleColumnWidthMm),
      columnGutterMm,
      columnGutterPt: mmToPt(columnGutterMm),
    },
  };
}

/**
 * Calculate horizontal offset (xMm from left margin) for a given column start
 * @param {number} columnStart - 1 to 12
 * @param {number} columnWidthMm
 * @param {number} columnGutterMm
 * @returns {number} Offset in millimeters from left margin
 */
export function getColumnXOffsetMm(columnStart, columnWidthMm, columnGutterMm) {
  const colIndex = Math.max(0, Number(columnStart) - 1);
  return Math.round((colIndex * (columnWidthMm + columnGutterMm)) * 100) / 100;
}

/**
 * Calculate physical width spanning N columns including internal gutters
 * @param {number} columnSpan - 1 to 12
 * @param {number} columnWidthMm
 * @param {number} columnGutterMm
 * @returns {number} Total physical width in millimeters
 */
export function getSpanWidthMm(columnSpan, columnWidthMm, columnGutterMm) {
  const span = Math.max(1, Math.min(12, Number(columnSpan)));
  const totalWidth = span * columnWidthMm + (span - 1) * columnGutterMm;
  return Math.round(totalWidth * 100) / 100;
}

/**
 * Check if two rectangular placements overlap on the grid
 */
export function doPlacementsCollide(a, b) {
  // Horizontal check based on column range
  const aColEnd = a.columnStart + a.columnSpan - 1;
  const bColEnd = b.columnStart + b.columnSpan - 1;
  const horizontalOverlap = !(aColEnd < b.columnStart || bColEnd < a.columnStart);

  if (!horizontalOverlap) return false;

  // Vertical check based on yMm and heightMm
  const aYEnd = a.yMm + a.heightMm;
  const bYEnd = b.yMm + b.heightMm;
  const verticalOverlap = !(aYEnd <= b.yMm + 0.1 || bYEnd <= a.yMm + 0.1);

  return verticalOverlap;
}
