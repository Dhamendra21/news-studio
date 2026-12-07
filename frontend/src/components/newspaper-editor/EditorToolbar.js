"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid,
  Eye,
  Edit3,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Plus,
  Save,
  CheckCircle2,
  Loader2,
  Layers,
  Sliders,
  Megaphone,
  Settings,
  LayoutTemplate,
  Printer,
  Download,
  FileDown,
} from "lucide-react";
import { getEditionPdfUrl, getPagePdfUrl, downloadNewspaperPdf } from "@/utils/newspaperExport";

export default function EditorToolbar({
  edition,
  activePageNumber,
  setActivePageNumber,
  zoom,
  setZoom,
  showGrid,
  setShowGrid,
  showGuidelines,
  setShowGuidelines,
  isPreviewMode,
  setIsPreviewMode,
  onAutoLayout,
  isAutoLayouting,
  hasUnsavedChanges,
  onSave,
  isSaving,
  onAddPage,
  autoLayoutMode,
  setAutoLayoutMode,
  onOpenPageSettings,
  onOpenAddElement,
  onOpenTemplates,
}) {
  const pages = edition?.pages || [];
  const activePage = pages.find((p) => p.pageNumber === Number(activePageNumber)) || pages[0];

  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const zoomLevels = [0.4, 0.5, 0.65, 0.8, 1.0, 1.25, 1.5];

  const handleZoomChange = (delta) => {
    setZoom((prev) => {
      const next = Math.round((prev + delta) * 100) / 100;
      return Math.min(2.0, Math.max(0.3, next));
    });
  };

  const handleNextPage = () => {
    if (activePageNumber < pages.length) {
      setActivePageNumber(activePageNumber + 1);
    }
  };

  const handlePrevPage = () => {
    if (activePageNumber > 1) {
      setActivePageNumber(activePageNumber - 1);
    }
  };

  return (
    <header className="h-14 border-b border-[#3B3B3F] bg-[#1B1B1E] px-4 flex items-center justify-between gap-4 select-none shrink-0 z-30">
      {/* Left: Navigation & Edition Title */}
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href={`/newspaper/edition/${edition?._id}`}
          className="p-1.5 rounded-lg bg-[#26272B] hover:bg-[#323338] text-[#AAA5A0] hover:text-white transition-colors"
          title="Back to Edition Overview"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xs font-bold text-[#F7F4EF] truncate max-w-[200px] md:max-w-[320px]">
              {edition?.editionTitle || "Newspaper Studio"}
            </h1>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-[#AAA5A0] border border-white/5">
              {edition?.pageSettings?.pageSize} ({edition?.pageSettings?.widthMm}×{edition?.pageSettings?.heightMm}mm)
            </span>
          </div>
          <p className="text-[10px] text-[#AAA5A0] truncate">
            {edition?.publicationName} · Page {activePage?.pageNumber} ({activePage?.sectionName || "General"})
          </p>
        </div>
      </div>

      {/* Middle: Page Switcher & Auto-Compose */}
      <div className="flex items-center gap-2">
        <div className="flex items-center bg-[#26272B] rounded-xl border border-[#3B3B3F] p-0.5">
          <button
            onClick={handlePrevPage}
            disabled={activePageNumber <= 1}
            className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white disabled:opacity-30 disabled:hover:text-[#AAA5A0] transition-colors"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-2.5 py-0.5 text-xs font-bold text-[#F7F4EF] flex items-center gap-1.5">
            <span>Page</span>
            <select
              value={activePageNumber}
              onChange={(e) => setActivePageNumber(Number(e.target.value))}
              className="bg-transparent text-[#FF5A36] font-bold focus:outline-none cursor-pointer"
            >
              {pages.map((p) => (
                <option key={p.pageNumber} value={p.pageNumber} className="bg-[#202124] text-white">
                  {p.pageNumber} - {p.sectionName}
                </option>
              ))}
            </select>
            <span className="text-[#AAA5A0] font-normal">of {pages.length}</span>
          </div>

          <button
            onClick={handleNextPage}
            disabled={activePageNumber >= pages.length}
            className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white disabled:opacity-30 disabled:hover:text-[#AAA5A0] transition-colors"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onAddPage}
          className="p-1.5 rounded-xl bg-[#26272B] hover:bg-[#323338] text-[#AAA5A0] hover:text-white border border-[#3B3B3F] transition-colors"
          title="Add New Page"
        >
          <Plus className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenPageSettings}
          className="p-1.5 rounded-xl bg-[#26272B] hover:bg-[#323338] text-[#AAA5A0] hover:text-white border border-[#3B3B3F] transition-colors"
          title="Page Section Settings & Running Headers"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenAddElement}
          className="px-2.5 py-1.5 rounded-xl bg-[#26272B] hover:bg-[#323338] text-amber-400 hover:text-amber-300 border border-[#3B3B3F] flex items-center gap-1.5 text-xs font-bold transition-colors"
          title="Insert Advertisement or Graphic Widget"
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Ad / Widget</span>
        </button>

        <button
          onClick={onOpenTemplates}
          className="px-2.5 py-1.5 rounded-xl bg-[#26272B] hover:bg-[#323338] text-[#FF5A36] border border-[#3B3B3F] flex items-center gap-1.5 text-xs font-bold transition-colors"
          title="Apply 12-Column Blueprint Template"
        >
          <LayoutTemplate className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Blueprints</span>
        </button>

        {/* Auto-Compose Page Button */}
        <div className="hidden sm:flex items-center gap-1.5 bg-[#26272B] p-1 rounded-xl border border-[#3B3B3F]">
          <select
            value={autoLayoutMode}
            onChange={(e) => setAutoLayoutMode(e.target.value)}
            className="bg-transparent text-[11px] font-bold text-[#AAA5A0] focus:outline-none px-1.5 cursor-pointer"
            title="Auto-Layout Mode"
          >
            <option value="EDITORIAL_PRIORITY" className="bg-[#202124]">Editorial Priority</option>
            <option value="BALANCED" className="bg-[#202124]">Balanced</option>
            <option value="COMPACT" className="bg-[#202124]">Compact</option>
            <option value="IMAGE_FOCUSED" className="bg-[#202124]">Image Focused</option>
          </select>
          <button
            onClick={onAutoLayout}
            disabled={isAutoLayouting}
            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FF5A36]/15 hover:bg-[#FF5A36]/25 text-[#FF5A36] flex items-center gap-1.5 transition-all"
            title="Run 12-Column Automatic Composition"
          >
            {isAutoLayouting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Auto-Compose
          </button>
        </div>
      </div>

      {/* Right: Grid Overlays, Zoom & View Mode */}
      <div className="flex items-center gap-2">
        {/* 12-Col Grid Toggle */}
        <button
          onClick={() => setShowGrid(!showGrid)}
          className={`p-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
            showGrid
              ? "bg-[#FF5A36]/15 border-[#FF5A36]/40 text-[#FF5A36]"
              : "bg-[#26272B] border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
          }`}
          title="Toggle 12-Column Grid Lines"
        >
          <Grid className="w-4 h-4" />
          <span className="hidden lg:inline text-[11px]">12-Col Grid</span>
        </button>

        {/* Guidelines Toggle */}
        <button
          onClick={() => setShowGuidelines(!showGuidelines)}
          className={`p-1.5 rounded-lg border text-xs font-bold transition-colors ${
            showGuidelines
              ? "bg-blue-500/15 border-blue-500/40 text-blue-400"
              : "bg-[#26272B] border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
          }`}
          title="Toggle Margin & Header Guidelines"
        >
          <Layers className="w-4 h-4" />
        </button>

        {/* Print Preview Toggle */}
        <button
          onClick={() => setIsPreviewMode(!isPreviewMode)}
          className={`p-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
            isPreviewMode
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
              : "bg-[#26272B] border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
          }`}
          title="Toggle Clean Print Preview Mode"
        >
          <Eye className="w-4 h-4" />
          <span className="hidden lg:inline text-[11px]">Preview</span>
        </button>

        {/* Zoom Controls */}
        <div className="flex items-center bg-[#26272B] rounded-xl border border-[#3B3B3F] p-0.5">
          <button
            onClick={() => handleZoomChange(-0.1)}
            className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 text-[11px] font-mono text-[#F7F4EF] w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => handleZoomChange(0.1)}
            className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Export Print PDF Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
            disabled={isExporting}
            className="px-3 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-900/30 transition-all cursor-pointer"
            title="Export Print-Ready PDF"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Printer className="w-3.5 h-3.5" />
            )}
            <span>Export PDF</span>
          </button>

          {isExportMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-[#1E1E22] border border-[#3B3B3F] shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-2.5 py-1.5 border-b border-[#3B3B3F]/60 mb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#AAA5A0]">Print Export Studio</p>
              </div>

              <button
                onClick={async () => {
                  setIsExportMenuOpen(false);
                  setIsExporting(true);
                  try {
                    await downloadNewspaperPdf(
                      getEditionPdfUrl(edition._id),
                      `edition_${edition._id}.pdf`
                    );
                  } finally {
                    setIsExporting(false);
                  }
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <FileDown className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="font-bold">Full Edition (PDF)</div>
                  <div className="text-[10px] text-[#AAA5A0]">All {pages.length} pages in order</div>
                </div>
              </button>

              <button
                onClick={async () => {
                  setIsExportMenuOpen(false);
                  setIsExporting(true);
                  try {
                    await downloadNewspaperPdf(
                      getPagePdfUrl(edition._id, activePageNumber),
                      `edition_${edition._id}_page_${activePageNumber}.pdf`
                    );
                  } finally {
                    setIsExporting(false);
                  }
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors mt-1 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="font-bold">Current Page Plate</div>
                  <div className="text-[10px] text-[#AAA5A0]">Page {activePageNumber} single plate</div>
                </div>
              </button>

              <a
                href={getEditionPdfUrl(edition._id, true)}
                target="_blank"
                rel="noreferrer"
                onClick={() => setIsExportMenuOpen(false)}
                className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#AAA5A0] hover:text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors mt-1"
              >
                <Eye className="w-4 h-4 text-sky-400" />
                <div>
                  <div className="font-medium">Open in Browser Tab</div>
                  <div className="text-[10px] text-[#AAA5A0]">Inline print preview</div>
                </div>
              </a>
            </div>
          )}
        </div>

        {/* Save Placement Status */}
        {hasUnsavedChanges && (
          <button
            onClick={onSave}
            disabled={isSaving}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FF5A36] text-white hover:opacity-90 flex items-center gap-1.5 shadow-md shadow-[#FF5A36]/20 transition-all"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save
          </button>
        )}
      </div>
    </header>
  );
}
