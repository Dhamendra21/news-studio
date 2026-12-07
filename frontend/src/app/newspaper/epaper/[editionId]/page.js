"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  useGetNewspaperEditionByIdQuery,
} from "@/services/api/endpoints/newspaperApi";
import NewspaperCanvas from "@/components/newspaper-editor/NewspaperCanvas";
import ArticleReadingModal from "@/components/newspaper-editor/ArticleReadingModal";
import { downloadNewspaperPdf, getEditionPdfUrl, getPagePdfUrl } from "@/utils/newspaperExport";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Printer,
  Download,
  Share2,
  Layers,
  ArrowLeft,
  FileText,
  Sliders,
  Check,
  Calendar,
  Loader2,
  BookOpen,
} from "lucide-react";

export default function NewspaperDigitalEpaperPage() {
  const { editionId } = useParams();
  const router = useRouter();

  const { data: editionData, isLoading } = useGetNewspaperEditionByIdQuery(editionId);
  const edition = editionData?.data || null;

  const [activePageNumber, setActivePageNumber] = useState(1);
  const [zoom, setZoom] = useState(0.85);
  const [selectedPlacement, setSelectedPlacement] = useState(null);
  const [isReadingModalOpen, setIsReadingModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const pages = edition?.pages || [];
  const activePage = pages.find((p) => p.pageNumber === Number(activePageNumber)) || pages[0];

  const handlePlacementClick = (placementId) => {
    const placement = activePage?.placements?.find((p) => p.placementId === placementId);
    if (placement && placement.placementType === "ARTICLE") {
      setSelectedPlacement(placement);
      setIsReadingModalOpen(true);
    }
  };

  const handleNextPage = () => {
    if (activePageNumber < pages.length) {
      setActivePageNumber((prev) => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (activePageNumber > 1) {
      setActivePageNumber((prev) => prev - 1);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-[#111114] flex flex-col items-center justify-center text-xs text-[#AAA5A0] space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-[#FF5A36]" />
        <p className="font-medium">Loading Digital E-Paper Edition...</p>
      </div>
    );
  }

  if (!edition) {
    return (
      <div className="h-screen w-screen bg-[#111114] flex flex-col items-center justify-center text-xs text-[#AAA5A0] space-y-4">
        <p className="text-rose-400 font-bold">Newspaper Edition not found.</p>
        <Link
          href="/newspaper/editions"
          className="px-4 py-2 rounded-xl bg-[#202124] border border-[#3B3B3F] text-white hover:bg-white/5"
        >
          Return to Editions
        </Link>
      </div>
    );
  }

  const pubDate = edition.publicationDate ? new Date(edition.publicationDate) : new Date();
  const dateFormatted = pubDate.toLocaleDateString("hi-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div
      style={{ backgroundColor: "#131316", color: "#F7F4EF" }}
      className="h-screen w-screen flex flex-col overflow-hidden"
    >
      {/* Top E-Paper Header Navigation Bar */}
      <header
        style={{ backgroundColor: "#18181C", borderBottom: "1px solid #2C2C32" }}
        className="h-14 px-4 flex items-center justify-between shrink-0 z-30"
      >
        <div className="flex items-center gap-3">
          <Link
            href={`/newspaper/edition/${editionId}`}
            style={{ backgroundColor: "#222228", borderColor: "#33333A", color: "#AAA5A0" }}
            className="p-2 rounded-xl hover:text-white border transition-colors"
            title="Return to Edition Overview"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FF5A36]/15 text-[#FF5A36] border border-[#FF5A36]/30 uppercase">
                e-paper
              </span>
              <h1 className="text-sm font-bold text-white truncate max-w-xs sm:max-w-md">
                {edition.editionTitle}
              </h1>
            </div>
            <p className="text-[11px] text-[#888890]">
              {edition.publicationName} · {dateFormatted}
            </p>
          </div>
        </div>

        {/* Page Switcher in Header */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevPage}
            disabled={activePageNumber <= 1}
            style={{ backgroundColor: "#222228", borderColor: "#33333A", color: "#AAA5A0" }}
            className="p-1.5 rounded-xl hover:text-white disabled:opacity-30 border transition-colors cursor-pointer"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-xs font-bold text-white px-2">
            Page {activePageNumber} of {pages.length}
          </span>

          <button
            onClick={handleNextPage}
            disabled={activePageNumber >= pages.length}
            style={{ backgroundColor: "#222228", borderColor: "#33333A", color: "#AAA5A0" }}
            className="p-1.5 rounded-xl hover:text-white disabled:opacity-30 border transition-colors cursor-pointer"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Tools (Zoom, Download, Edit Studio) */}
        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <div className="hidden sm:flex items-center bg-[#222228] rounded-xl border border-[#33333A] p-0.5">
            <button
              onClick={() => setZoom((prev) => Math.max(0.4, prev - 0.1))}
              className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono text-[#AAA5A0] w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((prev) => Math.min(1.8, prev + 0.1))}
              className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Download Print PDF */}
          <button
            onClick={async () => {
              setIsExporting(true);
              try {
                await downloadNewspaperPdf(
                  getEditionPdfUrl(edition._id),
                  `epaper_${edition._id}.pdf`
                );
              } finally {
                setIsExporting(false);
              }
            }}
            disabled={isExporting}
            className="px-3 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-950/30 transition-all cursor-pointer"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">PDF</span>
          </button>

          {/* Open in Studio Button */}
          <Link
            href={`/newspaper/edition/${editionId}/editor`}
            className="px-3 py-1.5 rounded-xl bg-[#222228] hover:bg-[#2C2C32] text-amber-400 border border-[#33333A] text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="Open In Studio"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Studio</span>
          </Link>
        </div>
      </header>

      {/* Main Canvas Viewport (Clickable Article Placements) */}
      <div className="flex-1 flex overflow-hidden relative">
        <NewspaperCanvas
          edition={edition}
          activePageNumber={activePageNumber}
          selectedPlacementId={selectedPlacement?.placementId}
          onSelectPlacement={handlePlacementClick}
          zoom={zoom}
          showGrid={false}
          showGuidelines={false}
          isPreviewMode={true}
        />
      </div>

      {/* Bottom Thumbnail Rail */}
      <footer
        style={{ backgroundColor: "#16161A", borderTop: "1px solid #2C2C32" }}
        className="h-20 px-4 py-2 flex items-center justify-center gap-3 shrink-0 z-20 overflow-x-auto"
      >
        {pages.map((p) => {
          const isActive = p.pageNumber === activePageNumber;
          return (
            <button
              key={p.pageNumber}
              onClick={() => setActivePageNumber(p.pageNumber)}
              style={{
                backgroundColor: isActive ? "#25252D" : "#1E1E24",
                borderColor: isActive ? "#FF5A36" : "#33333A",
              }}
              className={`h-full aspect-[3/4] rounded-lg border flex flex-col items-center justify-between p-1 transition-all cursor-pointer ${
                isActive ? "ring-2 ring-[#FF5A36]/40 shadow-lg" : "opacity-70 hover:opacity-100 hover:border-white/30"
              }`}
            >
              <div className="text-[9px] font-bold text-white truncate max-w-full">
                {p.sectionName ? p.sectionName.slice(0, 10) : `P ${p.pageNumber}`}
              </div>
              <span className="text-[10px] font-mono text-[#AAA5A0] font-bold">
                {p.pageNumber}
              </span>
            </button>
          );
        })}
      </footer>

      {/* Full Article Clipping / Reading Modal */}
      <ArticleReadingModal
        isOpen={isReadingModalOpen}
        onClose={() => {
          setIsReadingModalOpen(false);
          setSelectedPlacement(null);
        }}
        placement={selectedPlacement}
        edition={edition}
      />
    </div>
  );
}
