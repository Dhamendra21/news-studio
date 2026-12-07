"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
import { Lock, Move, AlertTriangle, ArrowRight, CornerDownRight } from "lucide-react";

export default function NewspaperCanvas({
  edition,
  activePageNumber = 1,
  selectedPlacementId,
  onSelectPlacement,
  onUpdatePlacementLocal,
  onPlacementDragEnd,
  zoom = 0.8,
  showGrid = true,
  showGuidelines = true,
  isPreviewMode = false,
}) {
  const containerRef = useRef(null);

  // Dragging / Resizing State
  // dragAction: null | { type: 'MOVE' | 'RESIZE_RIGHT' | 'RESIZE_LEFT' | 'RESIZE_BOTTOM', placementId, startX, startY, initialGrid }
  const [dragAction, setDragAction] = useState(null);
  const [dragPreview, setDragPreview] = useState(null);

  const pageSettings = edition?.pageSettings || {
    widthMm: 597,
    heightMm: 749,
    marginsMm: { top: 14, bottom: 12, left: 12, right: 12 },
  };

  const gridConfig = edition?.gridConfig || {
    columnCount: 12,
    columnGutterMm: 4.5,
  };

  const activePage = edition?.pages?.find((p) => p.pageNumber === Number(activePageNumber)) || edition?.pages?.[0];
  const placements = activePage?.placements || [];

  // Scale: 1 mm -> pixels on screen
  // At zoom 1.0, 1 mm = 1.8 px (Broadsheet 597mm -> ~1075px wide)
  const pxPerMm = 1.8 * zoom;

  const widthMm = Number(pageSettings.widthMm) || 597;
  const heightMm = Number(pageSettings.heightMm) || 749;
  const margins = {
    top: Number(pageSettings.marginsMm?.top ?? 14),
    bottom: Number(pageSettings.marginsMm?.bottom ?? 12),
    left: Number(pageSettings.marginsMm?.left ?? 12),
    right: Number(pageSettings.marginsMm?.right ?? 12),
  };

  const columnCount = Number(gridConfig.columnCount) || 12;
  const gutterMm = Number(gridConfig.columnGutterMm) || 4.5;

  const printableWidthMm = Math.max(10, widthMm - (margins.left + margins.right));
  const columnWidthMm = (printableWidthMm - (columnCount - 1) * gutterMm) / columnCount;

  // Header offset: On Page 1 masthead takes ~45mm, on other pages running header takes ~14mm
  const isFrontPage = activePageNumber === 1;
  const headerOffsetMm = isFrontPage ? 46 : 14;

  const getColLeftMm = useCallback(
    (colStart) => {
      const idx = Math.max(1, Math.min(columnCount, colStart)) - 1;
      return margins.left + idx * (columnWidthMm + gutterMm);
    },
    [columnCount, columnWidthMm, gutterMm, margins.left]
  );

  const getSpanWidthMm = useCallback(
    (colSpan) => {
      const span = Math.max(1, Math.min(columnCount, colSpan));
      return span * columnWidthMm + (span - 1) * gutterMm;
    },
    [columnCount, columnWidthMm, gutterMm]
  );

  // Convert pixel displacement into column delta
  const pxToCols = useCallback(
    (deltaPx) => {
      const deltaMm = deltaPx / pxPerMm;
      return Math.round(deltaMm / (columnWidthMm + gutterMm));
    },
    [pxPerMm, columnWidthMm, gutterMm]
  );

  // Convert pixel displacement into vertical millimeters (snapped to 5mm)
  const pxToYMm = useCallback(
    (deltaPx) => {
      const deltaMm = deltaPx / pxPerMm;
      return Math.round(deltaMm / 5) * 5;
    },
    [pxPerMm]
  );

  // Pointer drag start
  const handlePointerDown = (e, placement, type) => {
    if (isPreviewMode || placement.locked) return;
    e.stopPropagation();

    // Select this placement
    onSelectPlacement(placement.placementId);

    // Capture pointer
    e.target.setPointerCapture?.(e.pointerId);

    setDragAction({
      type,
      placementId: placement.placementId,
      startX: e.clientX,
      startY: e.clientY,
      initialGrid: { ...placement.gridPosition },
    });

    setDragPreview({ ...placement.gridPosition });
  };

  // Pointer move
  const handlePointerMove = (e) => {
    if (!dragAction) return;

    const deltaX = e.clientX - dragAction.startX;
    const deltaY = e.clientY - dragAction.startY;
    const initial = dragAction.initialGrid;

    let updated = { ...initial };

    if (dragAction.type === "MOVE") {
      const colDelta = pxToCols(deltaX);
      const yDelta = pxToYMm(deltaY);

      const newCol = Math.max(1, Math.min(columnCount - initial.columnSpan + 1, initial.columnStart + colDelta));
      const newY = Math.max(0, initial.yMm + yDelta);

      updated = {
        ...updated,
        columnStart: newCol,
        yMm: newY,
      };
    } else if (dragAction.type === "RESIZE_RIGHT") {
      const colDelta = pxToCols(deltaX);
      const newSpan = Math.max(1, Math.min(columnCount - initial.columnStart + 1, initial.columnSpan + colDelta));
      updated = {
        ...updated,
        columnSpan: newSpan,
      };
    } else if (dragAction.type === "RESIZE_LEFT") {
      const colDelta = pxToCols(deltaX);
      const maxCol = initial.columnStart + initial.columnSpan - 1;
      const newStart = Math.max(1, Math.min(maxCol, initial.columnStart + colDelta));
      const newSpan = maxCol - newStart + 1;
      updated = {
        ...updated,
        columnStart: newStart,
        columnSpan: newSpan,
      };
    } else if (dragAction.type === "RESIZE_BOTTOM") {
      const yDelta = pxToYMm(deltaY);
      const newHeight = Math.max(25, initial.heightMm + yDelta);
      updated = {
        ...updated,
        heightMm: newHeight,
      };
    }

    setDragPreview(updated);
  };

  // Pointer up
  const handlePointerUp = () => {
    if (dragAction && dragPreview) {
      onPlacementDragEnd(dragAction.placementId, dragPreview);
    }
    setDragAction(null);
    setDragPreview(null);
  };

  // Font family mappings
  const getFontFamily = (family) => {
    switch (family) {
      case "Rozha One":
        return "'Rozha One', serif";
      case "Tiro Devanagari Hindi":
        return "'Tiro Devanagari Hindi', serif";
      case "Gotu":
        return "'Gotu', sans-serif";
      default:
        return "'Noto Sans Devanagari', sans-serif";
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={() => onSelectPlacement(null)}
      className="flex-1 overflow-auto bg-[#131416] p-8 flex items-start justify-center cursor-default select-none scrollbar-thin"
    >
      {/* Physical Paper Page */}
      <div
        style={{
          width: `${widthMm * pxPerMm}px`,
          minHeight: `${heightMm * pxPerMm}px`,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.08)",
          backgroundColor: "#FCFAF6",
          color: "#1E1E22",
        }}
        className="relative transition-all duration-75 shrink-0 overflow-hidden"
      >
        {/* Margin Guide Borders */}
        {showGuidelines && !isPreviewMode && (
          <div
            style={{
              top: `${margins.top * pxPerMm}px`,
              bottom: `${margins.bottom * pxPerMm}px`,
              left: `${margins.left * pxPerMm}px`,
              right: `${margins.right * pxPerMm}px`,
            }}
            className="absolute border border-dashed border-rose-400/40 pointer-events-none z-10"
          />
        )}

        {/* 12-Column Grid Lines Overlay */}
        {showGrid && !isPreviewMode && (
          <div
            style={{
              top: `${(margins.top + headerOffsetMm) * pxPerMm}px`,
              bottom: `${margins.bottom * pxPerMm}px`,
              left: `${margins.left * pxPerMm}px`,
              right: `${margins.right * pxPerMm}px`,
            }}
            className="absolute pointer-events-none z-10 flex"
          >
            {Array.from({ length: columnCount }).map((_, i) => (
              <React.Fragment key={i}>
                <div
                  style={{ width: `${columnWidthMm * pxPerMm}px` }}
                  className="h-full bg-cyan-500/[0.04] border-x border-cyan-500/20 relative"
                >
                  <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold text-cyan-600/60 bg-white/80 px-1 rounded shadow-xs">
                    {i + 1}
                  </span>
                </div>
                {i < columnCount - 1 && (
                  <div
                    style={{ width: `${gutterMm * pxPerMm}px` }}
                    className="h-full bg-transparent"
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Top Newspaper Masthead (Page 1) or Running Folio Header (Pages 2+) */}
        {isFrontPage ? (
          <div
            style={{
              top: `${margins.top * pxPerMm}px`,
              left: `${margins.left * pxPerMm}px`,
              right: `${margins.right * pxPerMm}px`,
              height: `${headerOffsetMm * pxPerMm}px`,
              borderBottom: "2px solid #111111",
              color: "#111111",
            }}
            className="absolute flex flex-col justify-between px-2 pb-1.5 z-10 select-none bg-transparent"
          >
            <div style={{ borderBottom: "1px solid rgba(0,0,0,0.35)", color: "#333333" }} className="flex items-center justify-between pb-0.5 text-[10px] font-bold">
              <span>{edition.editionNumber || "VOL-I NO. 01"}</span>
              <span>{edition.editionLocation || edition.editionCity || "नई दिल्ली संस्करण"}</span>
              <span>{edition.price || "₹5.00"}</span>
            </div>

            <div className="text-center my-auto py-1">
              <h1
                style={{
                  fontFamily: "'Rozha One', serif",
                  fontSize: `${Math.max(18, Math.round(36 * zoom))}px`,
                  letterSpacing: "-0.5px",
                  color: "#111111",
                }}
                className="font-black uppercase tracking-wider leading-none"
              >
                {edition.publicationName || "रेड न्यूज़ भारत"}
              </h1>
              <p style={{ color: "#555555" }} className="text-[10px] font-bold tracking-widest uppercase mt-0.5">
                {edition.tagline || "निष्पक्ष • निर्भीक • प्रमाणिक"}
              </p>
            </div>

            <div style={{ borderTop: "1px solid rgba(0,0,0,0.35)", color: "#333333" }} className="flex items-center justify-between pt-0.5 text-[9px] font-bold">
              <span>
                {new Date(edition.publicationDate || Date.now()).toLocaleDateString("hi-IN", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
              <span className="font-extrabold uppercase">
                {edition.editionTitle || "दैनिक राष्ट्रीय संस्करण"}
              </span>
              <span>Page {activePageNumber}</span>
            </div>
          </div>
        ) : (
          <div
            style={{
              top: `${margins.top * pxPerMm}px`,
              left: `${margins.left * pxPerMm}px`,
              right: `${margins.right * pxPerMm}px`,
              height: `${headerOffsetMm * pxPerMm}px`,
              borderBottom: "1px solid #111111",
              color: "#111111",
            }}
            className="absolute flex items-center justify-between px-2 text-[10px] font-bold z-10 bg-transparent"
          >
            <span className="uppercase" style={{ color: "#111111" }}>{edition.publicationName}</span>
            <span className="font-mono text-[9px]" style={{ color: "#444444" }}>
              {activePage?.sectionName || "SECTION"} · {edition.editionTitle}
            </span>
            <span className="font-mono font-bold" style={{ color: "#111111" }}>PAGE {activePageNumber}</span>
          </div>
        )}

        {/* Empty Page State when placements is empty */}
        {placements.length === 0 && (
          <div
            style={{
              top: `${(margins.top + headerOffsetMm + 25) * pxPerMm}px`,
              left: `${(margins.left + 25) * pxPerMm}px`,
              right: `${(margins.right + 25) * pxPerMm}px`,
              height: `${130 * pxPerMm}px`,
              border: "2px dashed #D0CCC4",
              borderRadius: "16px",
              backgroundColor: "rgba(0,0,0,0.02)",
              color: "#88847C",
            }}
            className="absolute flex flex-col items-center justify-center p-6 text-center select-none"
          >
            <p className="text-sm font-bold text-[#444] mb-1">
              पृष्ठ {activePageNumber} · {activePage?.sectionName || "समाचार अनुभाग"}
            </p>
            <p className="text-xs text-[#777]">
              इस पृष्ठ पर अभी कोई समाचार या विज्ञापन नहीं है। Studio में जाकर समाचार जोड़ें या Auto-Layout चलाएं।
            </p>
          </div>
        )}

        {/* Placed Articles */}
        {placements.map((placement) => {
          const isSelected = selectedPlacementId === placement.placementId;
          const isBeingDragged = dragAction && dragAction.placementId === placement.placementId;
          const effectiveGrid = isBeingDragged && dragPreview ? dragPreview : placement.gridPosition;

          const colLeftMm = getColLeftMm(effectiveGrid.columnStart);
          const spanWidthMm = getSpanWidthMm(effectiveGrid.columnSpan);

          const leftPx = colLeftMm * pxPerMm;
          const topPx = (margins.top + headerOffsetMm + effectiveGrid.yMm) * pxPerMm;
          const widthPx = spanWidthMm * pxPerMm;
          const heightPx = effectiveGrid.heightMm * pxPerMm;

          const snapshot = placement.editorialSnapshot || {};
          const textLayout = placement.textLayout || {};
          const imageLayout = placement.imageLayout || {};
          const styleSettings = placement.styleSettings || {};
          const continuation = placement.continuation || {};

          // Scaled Font Sizes
          const headlineFontSizePx = Math.max(12, (textLayout.headlineFontSizePt || 22) * 1.33 * zoom);
          const bodyFontSizePx = Math.max(8, (textLayout.bodyFontSizePt || 9.5) * 1.33 * zoom);
          const textColumns = Math.max(1, Number(textLayout.textColumns) || (effectiveGrid.columnSpan >= 8 ? 3 : effectiveGrid.columnSpan >= 5 ? 2 : 1));

          return (
            <div
              key={placement.placementId}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlacement(placement.placementId);
              }}
              style={{
                left: `${leftPx}px`,
                top: `${topPx}px`,
                width: `${widthPx}px`,
                height: `${heightPx}px`,
                padding: `${(styleSettings.paddingMm ?? 2) * pxPerMm}px`,
                backgroundColor: styleSettings.bgColor || "#FFFDF9",
                color: "#1E1E22",
                borderBottom: styleSettings.hasBorder ? "1px solid #111111" : "1px solid rgba(0,0,0,0.3)",
                border: styleSettings.hasBorder ? "1px solid #111111" : undefined,
              }}
              className={`absolute flex flex-col justify-between overflow-hidden transition-shadow select-none group ${
                isSelected && !isPreviewMode
                  ? "ring-2 ring-[#FF5A36] shadow-xl z-20"
                  : "hover:ring-1 hover:ring-black/30 z-10"
              } ${
                styleSettings.hasBorder ? "border border-black" : "border-b border-black/40 pb-2 mb-2"
              }`}
            >
              {/* Placement Content (Advertisement, Widget, or Article) */}
              {placement.placementType === "ADVERTISEMENT" || placement.isAdvertisement ? (
                /* 1. ADVERTISEMENT RENDERING */
                <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#FFFDF0] p-1 border border-black/40">
                  <div className="border-b border-black/30 pb-0.5 mb-1 flex items-center justify-between text-[8px] font-extrabold uppercase text-black/60 tracking-wider">
                    <span>विज्ञापन (ADVERTISEMENT)</span>
                    {placement.advertisementDetails?.isSponsored && (
                      <span className="text-[#FF5A36]">SPONSORED</span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-center items-center text-center px-1 my-auto">
                    {imageLayout.hasImage && imageLayout.url ? (
                      <div className="w-full h-full max-h-[85%] relative overflow-hidden rounded-xs my-auto">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imageLayout.url}
                          alt={placement.advertisementDetails?.client || "Advertisement"}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <>
                        <h3 className="font-extrabold text-sm text-[#1A1A1A] uppercase tracking-tight">
                          {placement.advertisementDetails?.client || snapshot.headline || "व्यावसायिक विज्ञापन"}
                        </h3>
                        <p className="text-[10px] text-black/75 mt-1 leading-snug line-clamp-3 font-medium">
                          {placement.advertisementDetails?.callToAction || snapshot.body || "विशेष ऑफर व बुकिंग के लिए संपर्क करें"}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="border-t border-black/30 pt-0.5 mt-1 flex items-center justify-between text-[9px] font-mono font-bold text-black/80">
                    <span>{placement.advertisementDetails?.client}</span>
                    <span>{placement.advertisementDetails?.phone || "Toll-Free Available"}</span>
                  </div>
                </div>
              ) : placement.placementType === "GRAPHIC_WIDGET" ? (
                /* 2. GRAPHIC WIDGET RENDERING */
                <div className="flex-1 flex flex-col justify-between overflow-hidden p-1 bg-[#FBF9F4] border border-black/30">
                  <div className="border-b-2 border-black pb-0.5 mb-1 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#1A1A1A] uppercase tracking-wide">
                      {placement.widgetData?.title || snapshot.headline || "सूचना"}
                    </span>
                    <span className="text-[8px] font-mono bg-black/10 px-1 rounded text-black/70">
                      {placement.widgetData?.widgetType || "WIDGET"}
                    </span>
                  </div>

                  {/* Widget Body Content */}
                  <div className="flex-1 flex flex-col justify-center text-xs">
                    {placement.widgetData?.widgetType === "WEATHER" ? (
                      <div className="grid grid-cols-3 gap-1 text-center py-1 font-mono text-[9px]">
                        <div className="p-1 rounded bg-black/5">
                          <div className="font-bold text-black">नई दिल्ली</div>
                          <div className="text-rose-600 font-bold">३२° / १८°</div>
                          <div className="text-[8px] text-black/60">साफ़</div>
                        </div>
                        <div className="p-1 rounded bg-black/5">
                          <div className="font-bold text-black">मुंबई</div>
                          <div className="text-rose-600 font-bold">३४° / २६°</div>
                          <div className="text-[8px] text-black/60">धूप</div>
                        </div>
                        <div className="p-1 rounded bg-black/5">
                          <div className="font-bold text-black">लखनऊ</div>
                          <div className="text-rose-600 font-bold">३०° / १६°</div>
                          <div className="text-[8px] text-black/60">धुंध</div>
                        </div>
                      </div>
                    ) : placement.widgetData?.widgetType === "MARKET_RATES" ? (
                      <div className="space-y-0.5 text-[9px] font-mono">
                        <div className="flex justify-between border-b border-black/10 pb-0.5">
                          <span className="font-bold">सेंसेक्स (BSE)</span>
                          <span className="text-emerald-700 font-bold">८०,५४० (+६२०)</span>
                        </div>
                        <div className="flex justify-between border-b border-black/10 pb-0.5">
                          <span className="font-bold">निफ्टी (NSE)</span>
                          <span className="text-emerald-700 font-bold">२४,४८० (+१८५)</span>
                        </div>
                        <div className="flex justify-between border-b border-black/10 pb-0.5">
                          <span className="font-bold">सोना (२४ कैरेट)</span>
                          <span className="font-bold">₹७८,४००/१०g</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold">चांदी</span>
                          <span className="font-bold">₹८९,५००/kg</span>
                        </div>
                      </div>
                    ) : placement.widgetData?.widgetType === "PULL_QUOTE" ? (
                      <div className="italic text-center px-2 py-1 my-auto">
                        <span className="text-2xl font-serif text-[#FF5A36] block leading-none">“</span>
                        <p className="font-serif text-[11px] font-bold text-black/90 leading-tight">
                          {snapshot.body || "लोकतंत्र में जनसंवाद और निष्पक्ष पत्रकारिता ही देश की वास्तविक शक्ति हैं।"}
                        </p>
                        <span className="text-[9px] font-sans font-bold text-black/60 block mt-1 uppercase">
                          — {snapshot.headline || "संपादकीय विचार"}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[10px] leading-relaxed text-black/80">
                        {snapshot.body}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* 3. STANDARD EDITORIAL ARTICLE RENDERING */
                <div className="flex-1 flex flex-col overflow-hidden">
                {/* Category Kicker */}
                {snapshot.category && (
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#FF5A36] mb-0.5 line-clamp-1">
                    {snapshot.category}
                  </span>
                )}

                {/* Main Headline */}
                <h2
                  style={{
                    fontFamily: getFontFamily(textLayout.headlineFontFamily),
                    fontSize: `${headlineFontSizePx}px`,
                    lineHeight: textLayout.headlineLineHeight || 1.15,
                    color: "#111111",
                  }}
                  className="font-bold tracking-tight mb-1"
                >
                  {snapshot.headline || "समाचार शीर्षक"}
                </h2>

                {/* Subheadline (Deck) */}
                {snapshot.subheadline && (
                  <p
                    style={{
                      fontFamily: "'Tiro Devanagari Hindi', serif",
                      fontSize: `${headlineFontSizePx * 0.58}px`,
                      color: "#333333",
                    }}
                    className="font-medium italic mb-1.5 leading-tight"
                  >
                    {snapshot.subheadline}
                  </p>
                )}

                {/* Byline / Dateline */}
                {(snapshot.byline || snapshot.dateline) && (
                  <div
                    style={{
                      color: "#555555",
                      borderTop: "1px solid rgba(0,0,0,0.15)",
                      borderBottom: "1px solid rgba(0,0,0,0.15)",
                    }}
                    className="flex items-center gap-2 text-[10px] font-bold py-0.5 my-1 uppercase"
                  >
                    {snapshot.dateline && <span>{snapshot.dateline}</span>}
                    {snapshot.dateline && snapshot.byline && <span>•</span>}
                    {snapshot.byline && <span>{snapshot.byline}</span>}
                  </div>
                )}

                {/* Featured Image (TOP or EMBEDDED) */}
                {imageLayout.hasImage && imageLayout.url && (
                  <div
                    style={{
                      height: `${(imageLayout.heightMm || 45) * pxPerMm}px`,
                    }}
                    className="w-full relative my-1 overflow-hidden bg-black/5 rounded-xs shrink-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageLayout.url}
                      alt={imageLayout.caption || "Story image"}
                      className="w-full h-full object-cover grayscale contrast-110"
                    />
                    {imageLayout.caption && (
                      <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[8px] p-0.5 line-clamp-1">
                        {imageLayout.caption}
                      </span>
                    )}
                  </div>
                )}

                {/* Multi-Column Flow Body Text */}
                <div
                  style={{
                    fontFamily: getFontFamily(textLayout.bodyFontFamily || "Tiro Devanagari Hindi"),
                    fontSize: `${bodyFontSizePx}px`,
                    lineHeight: textLayout.bodyLineHeight || 1.25,
                    columnCount: textColumns,
                    columnGap: "12px",
                    textAlign: textLayout.textAlignment || "justify",
                    color: "#222225",
                  }}
                  className="flex-1 overflow-hidden leading-snug pt-1"
                >
                  {snapshot.body || "समाचार विवरण..."}
                </div>
              </div>
            )}

            {/* Continuation Tag if enabled */}
              {continuation.isContinued && (
                <div className="text-right text-[9px] font-extrabold text-[#FF5A36] pt-1 border-t border-black/10 flex items-center justify-end gap-1">
                  <span>शेष पृष्ठ {continuation.continuedToPageNumber || 2} पर</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </div>
              )}

              {/* INTERACTIVE CONTROLS (Only visible when selected & not in preview mode) */}
              {isSelected && !isPreviewMode && (
                <>
                  {/* Top-Left Move Handle */}
                  {!placement.locked && (
                    <div
                      onPointerDown={(e) => handlePointerDown(e, placement, "MOVE")}
                      className="absolute top-1 left-1 p-1 bg-[#FF5A36] text-white rounded-md shadow-md cursor-grab active:cursor-grabbing hover:scale-110 transition-transform z-30"
                      title="Drag to reposition on 12-col grid"
                    >
                      <Move className="w-3.5 h-3.5" />
                    </div>
                  )}

                  {/* Priority / Lock Status Badge */}
                  <div className="absolute top-1 right-1 flex items-center gap-1 z-30">
                    {placement.locked && (
                      <span className="p-1 bg-amber-500 text-black rounded-md font-bold text-[9px] flex items-center gap-1 shadow-md">
                        <Lock className="w-3 h-3" />
                        LOCKED
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 bg-black/80 text-white rounded-md font-mono font-bold text-[9px]">
                      {effectiveGrid.columnSpan}c · {effectiveGrid.heightMm}mm
                    </span>
                  </div>

                  {/* Left Column Resize Handle */}
                  {!placement.locked && (
                    <div
                      onPointerDown={(e) => handlePointerDown(e, placement, "RESIZE_LEFT")}
                      className="absolute left-0 top-0 bottom-0 w-2.5 bg-[#FF5A36]/40 hover:bg-[#FF5A36] cursor-ew-resize transition-colors z-30"
                      title="Drag to expand/shrink left columns"
                    />
                  )}

                  {/* Right Column Resize Handle */}
                  {!placement.locked && (
                    <div
                      onPointerDown={(e) => handlePointerDown(e, placement, "RESIZE_RIGHT")}
                      className="absolute right-0 top-0 bottom-0 w-2.5 bg-[#FF5A36]/40 hover:bg-[#FF5A36] cursor-ew-resize transition-colors z-30"
                      title="Drag to adjust column span (1-12)"
                    />
                  )}

                  {/* Bottom Height Resize Handle */}
                  {!placement.locked && (
                    <div
                      onPointerDown={(e) => handlePointerDown(e, placement, "RESIZE_BOTTOM")}
                      className="absolute bottom-0 inset-x-0 h-2.5 bg-[#FF5A36]/40 hover:bg-[#FF5A36] cursor-ns-resize transition-colors z-30 flex items-center justify-center"
                      title="Drag to adjust physical height"
                    >
                      <div className="w-8 h-1 bg-white/80 rounded-full" />
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
