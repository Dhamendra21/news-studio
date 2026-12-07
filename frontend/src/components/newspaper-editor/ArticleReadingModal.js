"use client";

import React, { useState } from "react";
import {
  X,
  Share2,
  Bookmark,
  Printer,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
  Calendar,
  User,
  Clock,
  Sparkles,
} from "lucide-react";

export default function ArticleReadingModal({ isOpen, onClose, placement, edition }) {
  const [copied, setCopied] = useState(false);
  const [fontSizeOffset, setFontSizeOffset] = useState(0);

  if (!isOpen || !placement) return null;

  const snapshot = placement.editorialSnapshot || {};
  const headline = snapshot.headline || "समाचार शीर्षक";
  const subheadline = snapshot.subheadline || "";
  const byline = snapshot.byline || "विशेष संवाददाता";
  const body = snapshot.body || "";
  const category = snapshot.category || "GENERAL";
  const wordCount = snapshot.wordCount || body.split(/\s+/).filter(Boolean).length || 50;
  const readTimeMin = Math.max(1, Math.ceil(wordCount / 180));
  const imageLayout = placement.imageLayout || {};

  const handleCopy = () => {
    const fullText = `${headline}\n\n${subheadline ? subheadline + "\n\n" : ""}${byline}\n\n${body}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const paragraphs = body.split(/\n\n+/).filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#1A1A1E] border border-[#3B3B3F] w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Bar */}
        <div className="p-4 px-6 border-b border-[#3B3B3F] flex items-center justify-between bg-[#151518]">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5A36]/15 text-[#FF5A36] border border-[#FF5A36]/30 uppercase tracking-wider">
              {category}
            </span>
            <span className="text-[11px] text-[#AAA5A0] flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#AAA5A0]" />
              {readTimeMin} min read
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Font size adjustments */}
            <div className="flex items-center bg-[#25262B] rounded-xl border border-[#3B3B3F] p-0.5 mr-2">
              <button
                onClick={() => setFontSizeOffset((prev) => Math.max(-2, prev - 1))}
                className="p-1.5 text-xs font-bold text-[#AAA5A0] hover:text-white rounded-lg transition-colors"
                title="Decrease font size"
              >
                A-
              </button>
              <button
                onClick={() => setFontSizeOffset((prev) => Math.min(4, prev + 1))}
                className="p-1.5 text-xs font-bold text-[#AAA5A0] hover:text-white rounded-lg transition-colors"
                title="Increase font size"
              >
                A+
              </button>
            </div>

            <button
              onClick={handleCopy}
              className="p-2 rounded-xl bg-[#25262B] text-[#AAA5A0] hover:text-white hover:bg-white/10 border border-[#3B3B3F] transition-colors"
              title="Copy Story Text"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-[#25262B] text-[#AAA5A0] hover:text-white hover:bg-white/10 border border-[#3B3B3F] transition-colors"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Story Body Scrollable Viewport */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 text-[#F7F4EF]">
          {/* Main Headline */}
          <div className="space-y-3">
            <h1
              className="font-serif font-black text-2xl md:text-3xl leading-tight text-white tracking-tight"
              style={{ fontSize: `${28 + fontSizeOffset * 2}px` }}
            >
              {headline}
            </h1>

            {subheadline && (
              <p
                className="text-base text-[#D4D0C8] font-serif italic leading-relaxed border-l-2 border-[#FF5A36] pl-3"
                style={{ fontSize: `${16 + fontSizeOffset}px` }}
              >
                {subheadline}
              </p>
            )}

            {/* Byline / Dateline bar */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#AAA5A0] pt-2 border-t border-[#3B3B3F]/60">
              <span className="flex items-center gap-1.5 font-bold text-white">
                <User className="w-3.5 h-3.5 text-[#FF5A36]" />
                {byline}
              </span>
              <span>·</span>
              <span>
                {edition?.publicationName || "दैनिक नवभारत"}
                {edition?.editionCity ? ` · ${edition.editionCity}` : ""}
              </span>
              <span>·</span>
              <span>Word Count: {wordCount}</span>
            </div>
          </div>

          {/* Article Image (if present) */}
          {imageLayout.hasImage && (
            <div className="rounded-2xl overflow-hidden border border-[#3B3B3F] bg-[#111114]">
              <div className="h-64 md:h-72 w-full bg-[#1A1A1F] flex flex-col items-center justify-center text-[#6B7280]">
                {imageLayout.url ? (
                  <img
                    src={imageLayout.url}
                    alt={headline}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6 space-y-2">
                    <span className="text-3xl">📷</span>
                    <p className="text-xs font-mono text-[#AAA5A0]">संपादकीय छायाचित्र (News Photo)</p>
                  </div>
                )}
              </div>
              {imageLayout.caption && (
                <div className="p-3 bg-[#17171A] border-t border-[#3B3B3F] text-xs text-[#AAA5A0] italic">
                  {imageLayout.caption}
                  {imageLayout.credit && (
                    <span className="ml-2 not-italic font-bold text-[#888]">
                      (फोटो साभार: {imageLayout.credit})
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Body Paragraphs */}
          <div
            className="font-serif leading-relaxed space-y-4 text-[#E2DFD8]"
            style={{ fontSize: `${16 + fontSizeOffset}px`, lineHeight: 1.7 }}
          >
            {paragraphs.length > 0 ? (
              paragraphs.map((p, idx) => (
                <p key={idx} className="first-letter:text-3xl first-letter:font-bold first-letter:text-[#FF5A36] first-letter:mr-1">
                  {p}
                </p>
              ))
            ) : (
              <p className="text-[#AAA5A0] italic">संपादकीय सामग्री उपलब्ध नहीं है।</p>
            )}
          </div>

          {/* Footer note & Attribution */}
          <div className="p-4 rounded-2xl bg-[#141416] border border-[#2D2D32] flex items-center justify-between text-xs text-[#888]">
            <span>
              e-paper clipping · {edition?.editionTitle || "Newspaper Edition"}
            </span>
            <span className="font-mono text-[#AAA5A0]">
              Page {placement.pageNumber || 1}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
