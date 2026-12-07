"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Type,
  Grid,
  Image as ImageIcon,
  Sliders,
  AlignLeft,
  AlignJustify,
  Lock,
  Unlock,
  Trash2,
  FileText,
  Sparkles,
  ExternalLink,
  BookOpen,
  ArrowRight,
  Maximize2,
  Minimize2,
} from "lucide-react";

export default function ArticleInspector({
  placement,
  onUpdatePlacement,
  onRemovePlacement,
  onClose,
  totalPages = 4,
  columnWidthMm = 43.6,
  gutterMm = 4.5,
}) {
  const [activeTab, setActiveTab] = useState("CONTENT"); // "CONTENT" | "GRID" | "TYPOGRAPHY" | "IMAGE" | "STYLE"

  if (!placement) return null;

  const snapshot = placement.editorialSnapshot || {};
  const gridPos = placement.gridPosition || { columnStart: 1, columnSpan: 4, yMm: 0, heightMm: 80 };
  const textLayout = placement.textLayout || {};
  const imageLayout = placement.imageLayout || {};
  const styleSettings = placement.styleSettings || {};
  const continuation = placement.continuation || {};

  // Handlers for updating sub-objects
  const handleSnapshotChange = (field, val) => {
    onUpdatePlacement({
      editorialSnapshot: {
        ...snapshot,
        [field]: val,
      },
    });
  };

  const handleGridChange = (field, val) => {
    onUpdatePlacement({
      gridPosition: {
        ...gridPos,
        [field]: Number(val),
      },
    });
  };

  const handleTextLayoutChange = (field, val) => {
    onUpdatePlacement({
      textLayout: {
        ...textLayout,
        [field]: val,
      },
    });
  };

  const handleImageLayoutChange = (field, val) => {
    onUpdatePlacement({
      imageLayout: {
        ...imageLayout,
        [field]: val,
      },
    });
  };

  const handleStyleChange = (field, val) => {
    onUpdatePlacement({
      styleSettings: {
        ...styleSettings,
        [field]: val,
      },
    });
  };

  const handleContinuationChange = (field, val) => {
    onUpdatePlacement({
      continuation: {
        ...continuation,
        [field]: val,
      },
    });
  };

  const wordCount = (snapshot.body || "").trim().split(/\s+/).filter(Boolean).length;
  const charCount = (snapshot.body || "").length;

  return (
    <aside className="w-80 md:w-96 border-l border-[#3B3B3F] bg-[#1E1E22] flex flex-col h-full shrink-0 select-none z-20 shadow-2xl">
      {/* Header */}
      <div className="p-3.5 border-b border-[#3B3B3F] flex items-center justify-between bg-[#1B1B1E]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#FF5A36]/15 text-[#FF5A36] flex items-center justify-center font-bold text-xs">
            {gridPos.columnSpan}c
          </div>
          <div>
            <h2 className="text-xs font-bold text-[#F7F4EF] flex items-center gap-1.5">
              Article Inspector
              {placement.locked && <Lock className="w-3 h-3 text-amber-400" />}
            </h2>
            <p className="text-[10px] text-[#AAA5A0]">
              Col {gridPos.columnStart}–{gridPos.columnStart + gridPos.columnSpan - 1} · {gridPos.heightMm}mm H
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onUpdatePlacement({ locked: !placement.locked })}
            className={`p-1.5 rounded-lg text-xs font-bold border transition-colors ${
              placement.locked
                ? "bg-amber-500/20 border-amber-500/40 text-amber-400"
                : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
            }`}
            title={placement.locked ? "Unlock Layout" : "Lock Position & Size"}
          >
            {placement.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#3B3B3F] bg-[#18191B] text-[11px] font-bold overflow-x-auto scrollbar-none">
        {[
          { id: "CONTENT", label: "Copy", icon: FileText },
          { id: "GRID", label: "12-Col Grid", icon: Grid },
          { id: "TYPOGRAPHY", label: "Typography", icon: Type },
          { id: "IMAGE", label: "Image", icon: ImageIcon },
          { id: "STYLE", label: "Frame", icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 px-2.5 flex items-center justify-center gap-1.5 whitespace-nowrap border-b-2 transition-colors ${
                isActive
                  ? "border-[#FF5A36] text-[#FF5A36] bg-[#FF5A36]/5"
                  : "border-transparent text-[#AAA5A0] hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs scrollbar-thin">
        {/* TAB 1: EDITORIAL COPY */}
        {activeTab === "CONTENT" && (
          <div className="space-y-3.5">
            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Headline
              </label>
              <textarea
                value={snapshot.headline || ""}
                onChange={(e) => handleSnapshotChange("headline", e.target.value)}
                rows={2}
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A36] resize-none"
                placeholder="समाचार शीर्षक दर्ज करें..."
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Subheadline / Deck (Optional)
              </label>
              <input
                type="text"
                value={snapshot.subheadline || ""}
                onChange={(e) => handleSnapshotChange("subheadline", e.target.value)}
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                placeholder="उप-शीर्षक / किकर"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                  Byline (Author)
                </label>
                <input
                  type="text"
                  value={snapshot.byline || ""}
                  onChange={(e) => handleSnapshotChange("byline", e.target.value)}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                  placeholder="विशेष संवाददाता"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                  Dateline (City)
                </label>
                <input
                  type="text"
                  value={snapshot.dateline || ""}
                  onChange={(e) => handleSnapshotChange("dateline", e.target.value)}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                  placeholder="नई दिल्ली"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase">
                  Story Body Text
                </label>
                <span className="text-[10px] font-mono text-[#AAA5A0]">
                  {wordCount} words · {charCount} chars
                </span>
              </div>
              <textarea
                value={snapshot.body || ""}
                onChange={(e) => handleSnapshotChange("body", e.target.value)}
                rows={9}
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl p-2.5 text-xs text-white/90 focus:outline-none focus:border-[#FF5A36] resize-y leading-relaxed"
                placeholder="खबर का मुख्य विवरण यहाँ लिखें..."
              />
              <p className="text-[9px] text-[#AAA5A0]/80 mt-1">
                💡 Editorial copy edits are isolated to this print edition. Original newsroom wire articles are protected.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: 12-COLUMN GRID & GEOMETRY */}
        {activeTab === "GRID" && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-3">
              <span className="text-[10px] font-bold text-[#FF5A36] uppercase tracking-wider block">
                12-Column Grid Placement
              </span>

              {/* Column Start */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-[#AAA5A0]">Column Start:</span>
                  <span className="font-bold text-white font-mono">Column {gridPos.columnStart}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max={13 - gridPos.columnSpan}
                  value={gridPos.columnStart}
                  onChange={(e) => handleGridChange("columnStart", e.target.value)}
                  disabled={placement.locked}
                  className="w-full accent-[#FF5A36] cursor-pointer"
                />
              </div>

              {/* Column Span */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-[#AAA5A0]">Column Span Width:</span>
                  <span className="font-bold text-white font-mono">{gridPos.columnSpan} of 12 columns</span>
                </div>
                <div className="grid grid-cols-6 gap-1 mt-1">
                  {[1, 2, 3, 4, 6, 8, 12].map((span) => (
                    <button
                      key={span}
                      onClick={() => handleGridChange("columnSpan", span)}
                      disabled={placement.locked}
                      className={`py-1 rounded text-xs font-bold border transition-colors ${
                        gridPos.columnSpan === span
                          ? "bg-[#FF5A36] text-white border-[#FF5A36]"
                          : "bg-[#18191B] text-[#AAA5A0] border-[#3B3B3F] hover:text-white"
                      }`}
                    >
                      {span}c
                    </button>
                  ))}
                </div>
              </div>

              {/* Visual 12-Column Mini Preview */}
              <div className="grid grid-cols-12 gap-0.5 h-4 bg-[#141416] p-0.5 rounded border border-[#3B3B3F]">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const colIdx = idx + 1;
                  const isOccupied =
                    colIdx >= gridPos.columnStart &&
                    colIdx < gridPos.columnStart + gridPos.columnSpan;
                  return (
                    <div
                      key={colIdx}
                      className={`h-full rounded-[1px] transition-colors ${
                        isOccupied ? "bg-[#FF5A36]" : "bg-white/5"
                      }`}
                      title={`Column ${colIdx}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Vertical Y & Physical Height */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                  Vertical Y (mm)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={gridPos.yMm}
                  onChange={(e) => handleGridChange("yMm", e.target.value)}
                  disabled={placement.locked}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#FF5A36]"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                  Box Height (mm)
                </label>
                <input
                  type="number"
                  min="20"
                  step="5"
                  value={gridPos.heightMm}
                  onChange={(e) => handleGridChange("heightMm", e.target.value)}
                  disabled={placement.locked}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#FF5A36]"
                />
              </div>
            </div>

            {/* Editorial Prominence Priority */}
            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Editorial Priority
              </label>
              <select
                value={placement.editorialPriority || "NORMAL"}
                onChange={(e) => onUpdatePlacement({ editorialPriority: e.target.value })}
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-2 text-xs text-white font-bold focus:outline-none focus:border-[#FF5A36]"
              >
                <option value="BREAKING">🔴 BREAKING (12-Col Banner)</option>
                <option value="LEAD">⭐ LEAD STORY (8-Col Anchor)</option>
                <option value="HIGH">🔥 HIGH IMPORTANCE (6-Col Prominence)</option>
                <option value="NORMAL">📄 NORMAL STORY (4-Col Standard)</option>
                <option value="BRIEF">⚡ BRIEF / SNIPPET (2-Col Sidebar)</option>
              </select>
            </div>
          </div>
        )}

        {/* TAB 3: TYPOGRAPHY & MULTI-COLUMN */}
        {activeTab === "TYPOGRAPHY" && (
          <div className="space-y-4">
            {/* Headline Typography */}
            <div className="space-y-2.5 p-3 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10px] font-bold text-[#FF5A36] uppercase tracking-wider block">
                Headline Typography
              </span>

              <div>
                <label className="text-[10px] text-[#AAA5A0] block mb-1">Font Family</label>
                <select
                  value={textLayout.headlineFontFamily || "Rozha One"}
                  onChange={(e) => handleTextLayoutChange("headlineFontFamily", e.target.value)}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                >
                  <option value="Rozha One">Rozha One (Newspaper Serif)</option>
                  <option value="Tiro Devanagari Hindi">Tiro Devanagari (Editorial Serif)</option>
                  <option value="Noto Sans Devanagari">Noto Sans Devanagari (Clean Modern)</option>
                  <option value="Gotu">Gotu (Stylized)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Font Size (pt)</label>
                  <input
                    type="number"
                    min="14"
                    max="64"
                    value={textLayout.headlineFontSizePt || 22}
                    onChange={(e) => handleTextLayoutChange("headlineFontSizePt", Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Line Height</label>
                  <input
                    type="number"
                    min="0.9"
                    max="2.0"
                    step="0.05"
                    value={textLayout.headlineLineHeight || 1.15}
                    onChange={(e) => handleTextLayoutChange("headlineLineHeight", Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2 py-1 text-xs text-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Body Text Multi-Column Flow */}
            <div className="space-y-2.5 p-3 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10px] font-bold text-[#FF5A36] uppercase tracking-wider block">
                Body Multi-Column Layout
              </span>

              <div>
                <label className="text-[10px] text-[#AAA5A0] block mb-1">
                  Internal Reading Columns ({textLayout.textColumns || 1} cols)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((col) => (
                    <button
                      key={col}
                      onClick={() => handleTextLayoutChange("textColumns", col)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        (textLayout.textColumns || 1) === col
                          ? "bg-[#FF5A36] text-white border-[#FF5A36]"
                          : "bg-[#18191B] text-[#AAA5A0] border-[#3B3B3F] hover:text-white"
                      }`}
                    >
                      {col} Col
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Body Font (pt)</label>
                  <input
                    type="number"
                    min="7"
                    max="14"
                    step="0.5"
                    value={textLayout.bodyFontSizePt || 9.5}
                    onChange={(e) => handleTextLayoutChange("bodyFontSizePt", Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2 py-1 text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Text Alignment</label>
                  <div className="flex rounded-xl bg-[#141416] border border-[#3B3B3F] p-0.5">
                    <button
                      onClick={() => handleTextLayoutChange("textAlignment", "justify")}
                      className={`flex-1 py-1 rounded-lg flex items-center justify-center ${
                        (textLayout.textAlignment || "justify") === "justify"
                          ? "bg-[#FF5A36] text-white"
                          : "text-[#AAA5A0]"
                      }`}
                      title="Justify"
                    >
                      <AlignJustify className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleTextLayoutChange("textAlignment", "left")}
                      className={`flex-1 py-1 rounded-lg flex items-center justify-center ${
                        textLayout.textAlignment === "left"
                          ? "bg-[#FF5A36] text-white"
                          : "text-[#AAA5A0]"
                      }`}
                      title="Left Align"
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Drop Cap */}
              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-[11px] text-[#AAA5A0]">Newspaper Drop Cap Letter</span>
                <input
                  type="checkbox"
                  checked={Boolean(textLayout.dropCap)}
                  onChange={(e) => handleTextLayoutChange("dropCap", e.target.checked)}
                  className="accent-[#FF5A36] w-4 h-4 cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {/* TAB 4: IMAGE & VISUAL ASSETS */}
        {activeTab === "IMAGE" && (
          <div className="space-y-3.5">
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-xl bg-black/40 border border-white/5">
              <div>
                <span className="text-xs font-bold text-white block">Include Featured Image</span>
                <span className="text-[10px] text-[#AAA5A0]">Render image box in layout</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(imageLayout.hasImage)}
                onChange={(e) => handleImageLayoutChange("hasImage", e.target.checked)}
                className="accent-[#FF5A36] w-4 h-4 cursor-pointer"
              />
            </label>

            {imageLayout.hasImage && (
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                    Image URL
                  </label>
                  <input
                    type="text"
                    value={imageLayout.url || ""}
                    onChange={(e) => handleImageLayoutChange("url", e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                      Placement
                    </label>
                    <select
                      value={imageLayout.placement || imageLayout.position || "TOP"}
                      onChange={(e) => handleImageLayoutChange("placement", e.target.value)}
                      className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2 py-1.5 text-xs text-white font-bold"
                    >
                      <option value="TOP">Top Banner</option>
                      <option value="EMBEDDED">Embedded</option>
                      <option value="SIDE">Side Column</option>
                      <option value="BACKGROUND">Background</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                      Height (mm)
                    </label>
                    <input
                      type="number"
                      min="20"
                      max="180"
                      step="5"
                      value={imageLayout.heightMm || 45}
                      onChange={(e) => handleImageLayoutChange("heightMm", Number(e.target.value))}
                      className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                    Caption Text
                  </label>
                  <input
                    type="text"
                    value={imageLayout.caption || ""}
                    onChange={(e) => handleImageLayoutChange("caption", e.target.value)}
                    placeholder="फोटो कैप्शन..."
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                    Photo Credit
                  </label>
                  <input
                    type="text"
                    value={imageLayout.credit || ""}
                    onChange={(e) => handleImageLayoutChange("credit", e.target.value)}
                    placeholder="फोटो: न्यूज़ डेस्क / रॉयटर्स"
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: FRAME & DIVIDER STYLES */}
        {activeTab === "STYLE" && (
          <div className="space-y-4">
            <div className="space-y-3 p-3 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10px] font-bold text-[#FF5A36] uppercase tracking-wider block">
                Separators & Dividers
              </span>

              <div>
                <label className="text-[10px] text-[#AAA5A0] block mb-1">Divider Rule Style</label>
                <select
                  value={styleSettings.dividerStyle || "hairline"}
                  onChange={(e) => handleStyleChange("dividerStyle", e.target.value)}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="hairline">Hairline Rule (Classic 0.5pt)</option>
                  <option value="thick">Thick Rule (1.5pt)</option>
                  <option value="double">Double Rule</option>
                  <option value="none">No Divider</option>
                </select>
              </div>

              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-[11px] text-[#AAA5A0]">Surrounding Border Box</span>
                <input
                  type="checkbox"
                  checked={Boolean(styleSettings.hasBorder)}
                  onChange={(e) => handleStyleChange("hasBorder", e.target.checked)}
                  className="accent-[#FF5A36] w-4 h-4 cursor-pointer"
                />
              </label>

              <div>
                <label className="text-[10px] text-[#AAA5A0] block mb-1">Internal Padding (mm)</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={styleSettings.paddingMm ?? 2}
                  onChange={(e) => handleStyleChange("paddingMm", Number(e.target.value))}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2 py-1 text-xs text-white font-mono"
                />
              </div>
            </div>

            {/* Continuation */}
            <div className="space-y-2.5 p-3 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10px] font-bold text-[#FF5A36] uppercase tracking-wider block">
                Story Continuation
              </span>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[11px] text-[#AAA5A0]">Continued to another page</span>
                <input
                  type="checkbox"
                  checked={Boolean(continuation.isContinued)}
                  onChange={(e) => handleContinuationChange("isContinued", e.target.checked)}
                  className="accent-[#FF5A36] w-4 h-4 cursor-pointer"
                />
              </label>

              {continuation.isContinued && (
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Target Page</label>
                  <select
                    value={continuation.continuedToPageNumber || 2}
                    onChange={(e) => handleContinuationChange("continuedToPageNumber", Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1.5 text-xs text-white"
                  >
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Page {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-3 border-t border-[#3B3B3F] bg-[#18191B] flex items-center justify-between gap-2">
        <button
          onClick={() => onRemovePlacement(placement.placementId, snapshot.headline || "Article")}
          className="px-3 py-2 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 flex items-center gap-1.5 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Remove
        </button>

        <button
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-white border border-[#3B3B3F] transition-colors"
        >
          Done
        </button>
      </div>
    </aside>
  );
}
