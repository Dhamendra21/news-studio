"use client";

import React, { useState, useEffect } from "react";
import { X, Layers, Settings, ChevronLeft, ChevronRight, CheckCircle2, Loader2, Trash2 } from "lucide-react";

export default function PageSettingsModal({
  isOpen,
  onClose,
  page,
  totalPages = 1,
  onUpdateSettings,
  onReorderPages,
  onDeletePage,
  isUpdating = false,
}) {
  const [sectionName, setSectionName] = useState(page?.sectionName || "News Section");
  const [pageTitle, setPageTitle] = useState(page?.pageTitle || "");
  const [leftText, setLeftText] = useState(page?.headerSettings?.leftText || "");
  const [centerText, setCenterText] = useState(page?.headerSettings?.centerText || "");
  const [showMasthead, setShowMasthead] = useState(Boolean(page?.headerSettings?.showMasthead));
  const [footerText, setFooterText] = useState(page?.footerSettings?.text || "रेड न्यूज़ भारत | सर्वाधिकार सुरक्षित");

  useEffect(() => {
    if (page) {
      setSectionName(page.sectionName || "News Section");
      setPageTitle(page.pageTitle || "");
      setLeftText(page.headerSettings?.leftText || "");
      setCenterText(page.headerSettings?.centerText || "");
      setShowMasthead(Boolean(page.headerSettings?.showMasthead));
      setFooterText(page.footerSettings?.text || "रेड न्यूज़ भारत | सर्वाधिकार सुरक्षित");
    }
  }, [page]);

  if (!isOpen || !page) return null;

  const SECTION_PRESETS = [
    "Front Page",
    "National",
    "State / Local",
    "Business & Markets",
    "Sports",
    "Editorial & Op-Ed",
    "World / International",
    "Entertainment & Culture",
  ];

  const handleSave = () => {
    onUpdateSettings({
      sectionName,
      pageTitle,
      headerSettings: {
        leftText,
        centerText,
        showMasthead,
      },
      footerSettings: {
        text: footerText,
      },
    });
  };

  const handleMovePage = (delta) => {
    const currentNum = page.pageNumber;
    const targetNum = currentNum + delta;
    if (targetNum < 1 || targetNum > totalPages) return;

    // Build new page order array: [1, 2, 3, 4] -> swap currentNum and targetNum
    const order = Array.from({ length: totalPages }, (_, i) => i + 1);
    const idxA = currentNum - 1;
    const idxB = targetNum - 1;
    const temp = order[idxA];
    order[idxA] = order[idxB];
    order[idxB] = temp;

    onReorderPages(order);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
      <div className="w-full max-w-lg bg-[#1E1E22] border border-[#3B3B3F] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-xs text-[#F7F4EF]">
        {/* Modal Header */}
        <div className="p-4 border-b border-[#3B3B3F] flex items-center justify-between bg-[#1B1B1E]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF5A36]/15 text-[#FF5A36] flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Page {page.pageNumber} Settings & Section
              </h2>
              <p className="text-[10px] text-[#AAA5A0]">
                Configure section branding, running headers, and page order
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto scrollbar-thin">
          {/* Section Presets */}
          <div>
            <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1.5">
              Section Preset
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SECTION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setSectionName(preset);
                    setCenterText(preset);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                    sectionName === preset
                      ? "bg-[#FF5A36] text-white border-[#FF5A36]"
                      : "bg-[#141416] text-[#AAA5A0] border-[#3B3B3F] hover:text-white"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Section Name
              </label>
              <input
                type="text"
                value={sectionName}
                onChange={(e) => setSectionName(e.target.value)}
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Page Title / Subtitle
              </label>
              <input
                type="text"
                value={pageTitle}
                onChange={(e) => setPageTitle(e.target.value)}
                placeholder="e.g. प्रादेशिक समाचार"
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
              />
            </div>
          </div>

          {/* Running Header Settings */}
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-3">
            <span className="text-[10px] font-bold text-[#FF5A36] uppercase tracking-wider block">
              Running Folio Header
            </span>

            {page.pageNumber === 1 && (
              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <span className="text-xs font-bold text-white block">Front Page Masthead Banner</span>
                  <span className="text-[10px] text-[#AAA5A0]">Renders grand publication masthead</span>
                </div>
                <input
                  type="checkbox"
                  checked={showMasthead}
                  onChange={(e) => setShowMasthead(e.target.checked)}
                  className="accent-[#FF5A36] w-4 h-4 cursor-pointer"
                />
              </label>
            )}

            <div>
              <label className="text-[10px] text-[#AAA5A0] block mb-1">Left Header Text (Date / Edition)</label>
              <input
                type="text"
                value={leftText}
                onChange={(e) => setLeftText(e.target.value)}
                placeholder="रेड न्यूज़ भारत · नई दिल्ली संस्करण"
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-[#AAA5A0] block mb-1">Footer Notice</label>
              <input
                type="text"
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          {/* Page Reordering */}
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Reorder Page Position</span>
              <span className="text-[10px] text-[#AAA5A0]">
                Currently Page {page.pageNumber} of {totalPages}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleMovePage(-1)}
                disabled={page.pageNumber <= 1}
                className="px-2.5 py-1.5 rounded-lg bg-[#26272B] hover:bg-[#323338] disabled:opacity-30 text-[#AAA5A0] hover:text-white border border-[#3B3B3F] flex items-center gap-1 font-bold"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Move Up
              </button>
              <button
                type="button"
                onClick={() => handleMovePage(1)}
                disabled={page.pageNumber >= totalPages}
                className="px-2.5 py-1.5 rounded-lg bg-[#26272B] hover:bg-[#323338] disabled:opacity-30 text-[#AAA5A0] hover:text-white border border-[#3B3B3F] flex items-center gap-1 font-bold"
              >
                Move Down
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-[#3B3B3F] bg-[#1B1B1E] flex items-center justify-between">
          {totalPages > 1 ? (
            <button
              type="button"
              onClick={() => onDeletePage(page.pageNumber)}
              className="px-3 py-1.5 rounded-xl text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Page
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-[#AAA5A0] hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isUpdating}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF5A36] text-white hover:opacity-90 flex items-center gap-1.5 shadow-md shadow-[#FF5A36]/20 transition-all"
            >
              {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              Save Page Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
