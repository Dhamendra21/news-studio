"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import { useCreateNewspaperEditionMutation } from "@/services/api/endpoints/newspaperApi";
import {
  Newspaper,
  ArrowLeft,
  Layers,
  Calendar,
  Sparkles,
  CheckCircle2,
  Loader2,
  Sliders,
  Maximize2,
  FileSpreadsheet,
} from "lucide-react";

export default function CreateNewspaperEditionPage() {
  const router = useRouter();
  const [createEdition, { isLoading }] = useCreateNewspaperEditionMutation();

  const [publicationName, setPublicationName] = useState("रेड न्यूज़ भारत (Red News Bharat)");
  const [editionTitle, setEditionTitle] = useState("दैनिक राष्ट्रीय संस्करण");
  const [editionNumber, setEditionNumber] = useState(
    () => `VOL-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}${String(new Date().getDate()).padStart(2, "0")}`
  );
  const [publicationDate, setPublicationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [price, setPrice] = useState("₹5.00");
  const [language, setLanguage] = useState("hi");
  const [category, setCategory] = useState("NATIONAL");

  // Page Presets in physical millimeters
  const PAGE_PRESETS = [
    {
      id: "BROADSHEET",
      name: "Broadsheet",
      widthMm: 597,
      heightMm: 749,
      desc: "Full-size national broadsheet (23.5 × 29.5 in)",
      tag: "Standard Daily",
    },
    {
      id: "TABLOID",
      name: "Tabloid",
      widthMm: 280,
      heightMm: 430,
      desc: "Compact metro and evening edition format",
      tag: "Compact",
    },
    {
      id: "A3",
      name: "A3 Tabloid",
      widthMm: 297,
      heightMm: 420,
      desc: "Standard European & Asian printing plate format",
      tag: "Regional",
    },
    {
      id: "A4",
      name: "A4 Newsletter",
      widthMm: 210,
      heightMm: 297,
      desc: "Executive bulletin or internal press digest",
      tag: "Mini",
    },
    {
      id: "CUSTOM",
      name: "Custom Size",
      widthMm: 350,
      heightMm: 500,
      desc: "Define custom millimeter plate dimensions",
      tag: "Custom",
    },
  ];

  const [selectedPreset, setSelectedPreset] = useState("BROADSHEET");
  const [customWidthMm, setCustomWidthMm] = useState(350);
  const [customHeightMm, setCustomHeightMm] = useState(500);
  const [orientation, setOrientation] = useState("PORTRAIT");
  const [numberOfPages, setNumberOfPages] = useState(4);
  const [columnCount, setColumnCount] = useState(12);
  const [columnGutterMm, setColumnGutterMm] = useState(4.5);
  const [marginMm, setMarginMm] = useState(12);
  const [errorMsg, setErrorMsg] = useState("");

  const activePreset = PAGE_PRESETS.find((p) => p.id === selectedPreset) || PAGE_PRESETS[0];
  const effectiveWidthMm = selectedPreset === "CUSTOM" ? customWidthMm : activePreset.widthMm;
  const effectiveHeightMm = selectedPreset === "CUSTOM" ? customHeightMm : activePreset.heightMm;

  // 12-Column Grid calculation
  const printableWidthMm = effectiveWidthMm - marginMm * 2;
  const totalGuttersWidthMm = (columnCount - 1) * columnGutterMm;
  const singleColumnWidthMm = Math.max(1, Math.round(((printableWidthMm - totalGuttersWidthMm) / columnCount) * 10) / 10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!editionTitle.trim()) {
      setErrorMsg("Edition title is required");
      return;
    }

    try {
      const res = await createEdition({
        publicationName,
        editionTitle,
        editionNumber,
        publicationDate: new Date(publicationDate),
        price,
        language,
        category,
        pageSize: selectedPreset,
        orientation,
        widthMm: effectiveWidthMm,
        heightMm: effectiveHeightMm,
        numberOfPages: Number(numberOfPages),
        columnCount: Number(columnCount),
        columnGutterMm: Number(columnGutterMm),
      }).unwrap();

      if (res?.data?._id) {
        router.push(`/newspaper/edition/${res.data._id}`);
      }
    } catch (err) {
      console.error("Create edition error:", err);
      setErrorMsg(err?.data?.message || err?.message || "Failed to create newspaper edition");
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        {/* Navigation */}
        <div className="flex items-center gap-3">
          <Link
            href="/newspaper"
            className="p-2 rounded-xl bg-[#202124] border border-[#3B3B3F] text-[#AAA5A0] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#F7F4EF]">Create Newspaper Edition</h1>
            <p className="text-xs text-[#AAA5A0]">
              Configure physical format, multi-page sections, and the 12-column composition grid
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Edition Metadata */}
          <div className="p-6 rounded-2xl bg-[#202124] border border-[#3B3B3F] space-y-4">
            <h2 className="text-sm font-bold text-[#F7F4EF] uppercase tracking-wider flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-[#FF5A36]" />
              Publication &amp; Edition Metadata
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Publication Name</label>
                <input
                  type="text"
                  value={publicationName}
                  onChange={(e) => setPublicationName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                  placeholder="e.g. रेड न्यूज़ भारत"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Edition Title</label>
                <input
                  type="text"
                  value={editionTitle}
                  onChange={(e) => setEditionTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                  placeholder="e.g. दैनिक राष्ट्रीय संस्करण"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Edition Number / Volume</label>
                <input
                  type="text"
                  value={editionNumber}
                  onChange={(e) => setEditionNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] font-mono focus:outline-none focus:border-[#FF5A36]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Publication Date</label>
                <input
                  type="date"
                  value={publicationDate}
                  onChange={(e) => setPublicationDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Edition Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                >
                  <option value="hi">Hindi (हिन्दी Devanagari)</option>
                  <option value="en">English</option>
                  <option value="hinglish">Hinglish</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Cover Price</label>
                <input
                  type="text"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Physical Page Size & Format */}
          <div className="p-6 rounded-2xl bg-[#202124] border border-[#3B3B3F] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#F7F4EF] uppercase tracking-wider flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-[#FF5A36]" />
                Physical Newspaper Page Presets
              </h2>
              <span className="text-[11px] text-[#AAA5A0]">Calibrated in physical millimeters (mm)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PAGE_PRESETS.map((p) => {
                const isSelected = selectedPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPreset(p.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      isSelected
                        ? "bg-[#FF5A36]/10 border-[#FF5A36] text-[#F7F4EF] shadow-lg shadow-[#FF5A36]/10"
                        : "bg-black/20 border-[#3B3B3F] text-[#AAA5A0] hover:text-white hover:border-[#4B4B4F]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-bold text-xs">{p.name}</span>
                        <span
                          className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${
                            isSelected ? "bg-[#FF5A36] text-white" : "bg-white/10 text-[#AAA5A0]"
                          }`}
                        >
                          {p.tag}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-white/50 mb-2">
                        {p.widthMm} × {p.heightMm} mm
                      </div>
                      <p className="text-[10px] text-white/40 leading-relaxed">{p.desc}</p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-1.5 text-[10px]">
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5A36]" />}
                      <span className={isSelected ? "font-bold text-[#FF5A36]" : "text-white/40"}>
                        {isSelected ? "Active Preset" : "Select Format"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedPreset === "CUSTOM" && (
              <div className="p-4 rounded-xl bg-black/30 border border-[#3B3B3F] grid grid-cols-2 gap-4 mt-3">
                <div>
                  <label className="block text-xs font-bold text-[#AAA5A0] mb-1">Width (mm)</label>
                  <input
                    type="number"
                    value={customWidthMm}
                    onChange={(e) => setCustomWidthMm(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[#3B3B3F] text-xs text-[#F7F4EF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#AAA5A0] mb-1">Height (mm)</label>
                  <input
                    type="number"
                    value={customHeightMm}
                    onChange={(e) => setCustomHeightMm(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[#3B3B3F] text-xs text-[#F7F4EF]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Number of Initial Pages</label>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 4, 8, 12].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setNumberOfPages(num)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        numberOfPages === num
                          ? "bg-[#FF5A36] text-white border-[#FF5A36]"
                          : "bg-black/20 text-[#AAA5A0] border-[#3B3B3F] hover:text-white"
                      }`}
                    >
                      {num} Pages
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA5A0] mb-1.5">Page Orientation</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "PORTRAIT", label: "Portrait (Vertical)" },
                    { id: "LANDSCAPE", label: "Landscape (Horizontal)" },
                  ].map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setOrientation(o.id)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        orientation === o.id
                          ? "bg-[#FF5A36] text-white border-[#FF5A36]"
                          : "bg-black/20 text-[#AAA5A0] border-[#3B3B3F] hover:text-white"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Master 12-Column Grid Setup */}
          <div className="p-6 rounded-2xl bg-[#202124] border border-[#3B3B3F] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#F7F4EF] uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#FF5A36]" />
                12-Column Mathematical Grid System
              </h2>
              <span className="text-[11px] font-bold text-emerald-400">Fixed 12-Column Standard</span>
            </div>

            <div className="p-4 rounded-xl bg-black/40 border border-[#3B3B3F] space-y-3">
              {/* Visual 12-Column representation */}
              <div className="grid grid-cols-12 gap-1.5 h-10 w-full p-1.5 rounded-lg bg-zinc-950 border border-white/10">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-full rounded bg-[#FF5A36]/20 border border-[#FF5A36]/40 flex items-center justify-center text-[9px] font-mono text-[#FF5A36]"
                  >
                    {i + 1}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-[#AAA5A0] pt-2">
                <div>
                  <span className="text-[10px] text-white/40 block">Total Page Width:</span>
                  <span className="font-mono font-bold text-[#F7F4EF]">{effectiveWidthMm} mm</span>
                </div>
                <div>
                  <span className="text-[10px] text-white/40 block">Outer Margins (L/R):</span>
                  <span className="font-mono font-bold text-[#F7F4EF]">{marginMm} mm</span>
                </div>
                <div>
                  <span className="text-[10px] text-white/40 block">Column Gutter:</span>
                  <span className="font-mono font-bold text-[#F7F4EF]">{columnGutterMm} mm</span>
                </div>
                <div>
                  <span className="text-[10px] text-white/40 block">Single Column Width:</span>
                  <span className="font-mono font-bold text-emerald-400">{singleColumnWidthMm} mm</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/newspaper"
              className="px-5 py-2.5 rounded-xl border border-[#3B3B3F] text-xs font-bold text-[#AAA5A0] hover:text-white transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5A36] to-[#E44825] hover:opacity-90 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-[#FF5A36]/20 flex items-center gap-2 transition-all active:scale-95"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Newspaper Edition...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Initialize Edition &amp; 12-Col Workspace
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
