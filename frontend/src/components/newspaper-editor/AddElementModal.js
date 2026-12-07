"use client";

import React, { useState } from "react";
import {
  X,
  Megaphone,
  LayoutGrid,
  CloudSun,
  TrendingUp,
  Quote,
  HelpCircle,
  Plus,
  Loader2,
  Lock,
} from "lucide-react";

export default function AddElementModal({
  isOpen,
  onClose,
  activePageNumber,
  onAddAdvertisement,
  onAddGraphicWidget,
  isSubmitting = false,
}) {
  const [activeTab, setActiveTab] = useState("ADVERTISEMENT"); // "ADVERTISEMENT" | "WIDGET"

  // Advertisement form state
  const [adClient, setAdClient] = useState("भारतीय जीवन बीमा निगम (LIC)");
  const [adPreset, setAdPreset] = useState("STRIP_AD");
  const [adColStart, setAdColStart] = useState(1);
  const [adColSpan, setAdColSpan] = useState(12);
  const [adHeightMm, setAdHeightMm] = useState(45);
  const [adImageUrl, setAdImageUrl] = useState("");
  const [adCallToAction, setAdCallToAction] = useState("जीवन के साथ भी, जीवन के बाद भी - विशेष बचत योजना");
  const [adPhone, setAdPhone] = useState("1800-222-444");
  const [adLocked, setAdLocked] = useState(true);

  // Graphic Widget form state
  const [widgetType, setWidgetType] = useState("WEATHER");
  const [widgetTitle, setWidgetTitle] = useState("आज का मौसम (Weather Forecast)");
  const [widgetColStart, setWidgetColStart] = useState(1);
  const [widgetColSpan, setWidgetColSpan] = useState(3);
  const [widgetHeightMm, setWidgetHeightMm] = useState(38);

  if (!isOpen) return null;

  const AD_PRESETS = [
    {
      id: "STRIP_AD",
      label: "Bottom Strip Ad",
      desc: "12 cols × 45mm footer banner across all columns",
      span: 12,
      start: 1,
      height: 45,
    },
    {
      id: "EAR_PIECE",
      label: "Front Ear Piece",
      desc: "3 cols × 38mm top corner next to masthead",
      span: 3,
      start: 10,
      height: 38,
    },
    {
      id: "QUARTER_PAGE",
      label: "Quarter Page",
      desc: "6 cols × 175mm bottom half corner",
      span: 6,
      start: 7,
      height: 175,
    },
    {
      id: "HALF_PAGE",
      label: "Half Page Anchor",
      desc: "12 cols × 350mm full bottom half",
      span: 12,
      start: 1,
      height: 350,
    },
    {
      id: "CUSTOM",
      label: "Custom Ad Size",
      desc: "Custom column span and height",
      span: 4,
      start: 1,
      height: 60,
    },
  ];

  const handleSelectAdPreset = (preset) => {
    setAdPreset(preset.id);
    setAdColStart(preset.start);
    setAdColSpan(preset.span);
    setAdHeightMm(preset.height);
  };

  const handleSelectWidgetType = (type) => {
    setWidgetType(type);
    if (type === "WEATHER") {
      setWidgetTitle("आज का मौसम (Weather Forecast)");
      setWidgetColSpan(3);
      setWidgetHeightMm(38);
    } else if (type === "MARKET_RATES") {
      setWidgetTitle("बाज़ार भाव व सूचकांक (Markets)");
      setWidgetColSpan(3);
      setWidgetHeightMm(45);
    } else if (type === "PULL_QUOTE") {
      setWidgetTitle("संपादकीय विचार (Quote of the Day)");
      setWidgetColSpan(4);
      setWidgetHeightMm(50);
    } else {
      setWidgetTitle("रोचक तथ्य (Quick Fact)");
      setWidgetColSpan(3);
      setWidgetHeightMm(35);
    }
  };

  const handleSubmitAd = (e) => {
    e.preventDefault();
    onAddAdvertisement({
      client: adClient,
      adPreset,
      columnStart: adColStart,
      columnSpan: adColSpan,
      heightMm: adHeightMm,
      imageUrl: adImageUrl || undefined,
      callToAction: adCallToAction,
      phone: adPhone,
      locked: adLocked,
    });
  };

  const handleSubmitWidget = (e) => {
    e.preventDefault();
    onAddGraphicWidget({
      widgetType,
      title: widgetTitle,
      columnStart: widgetColStart,
      columnSpan: widgetColSpan,
      heightMm: widgetHeightMm,
      locked: false,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
      <div className="w-full max-w-lg bg-[#1E1E22] border border-[#3B3B3F] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-xs text-[#F7F4EF]">
        {/* Modal Header */}
        <div className="p-4 border-b border-[#3B3B3F] flex items-center justify-between bg-[#1B1B1E]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Insert Element on Page {activePageNumber}
              </h2>
              <p className="text-[10px] text-[#AAA5A0]">
                Add advertisements, market indices, or weather widgets to the 12-column grid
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

        {/* Modal Tabs */}
        <div className="flex border-b border-[#3B3B3F] bg-[#18191B] text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("ADVERTISEMENT")}
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === "ADVERTISEMENT"
                ? "border-amber-400 text-amber-400 bg-amber-400/5"
                : "border-transparent text-[#AAA5A0] hover:text-white"
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Advertisement</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("WIDGET")}
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === "WIDGET"
                ? "border-[#FF5A36] text-[#FF5A36] bg-[#FF5A36]/5"
                : "border-transparent text-[#AAA5A0] hover:text-white"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Graphic Widget</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 max-h-[72vh] overflow-y-auto scrollbar-thin">
          {activeTab === "ADVERTISEMENT" ? (
            <form onSubmit={handleSubmitAd} className="space-y-4">
              {/* Presets */}
              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1.5">
                  Ad Format Preset
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {AD_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectAdPreset(preset)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        adPreset === preset.id
                          ? "bg-amber-500/15 border-amber-400 text-white"
                          : "bg-[#141416] border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
                      }`}
                    >
                      <div className="font-bold text-xs text-white">{preset.label}</div>
                      <div className="text-[10px] text-white/60 line-clamp-1 mt-0.5">{preset.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Client Name */}
              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                  Advertiser / Client Name
                </label>
                <input
                  type="text"
                  required
                  value={adClient}
                  onChange={(e) => setAdClient(e.target.value)}
                  placeholder="e.g. LIC India, Tata Motors, SBI"
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Grid Placement */}
              <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-black/40 border border-white/5">
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Column Start</label>
                  <input
                    type="number"
                    min="1"
                    max={13 - adColSpan}
                    value={adColStart}
                    onChange={(e) => setAdColStart(Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Column Span (1-12)</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={adColSpan}
                    onChange={(e) => setAdColSpan(Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Height (mm)</label>
                  <input
                    type="number"
                    min="15"
                    step="5"
                    value={adHeightMm}
                    onChange={(e) => setAdHeightMm(Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
              </div>

              {/* Image URL & Call to Action */}
              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                  Creative Image URL (Optional)
                </label>
                <input
                  type="text"
                  value={adImageUrl}
                  onChange={(e) => setAdImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                    Call To Action
                  </label>
                  <input
                    type="text"
                    value={adCallToAction}
                    onChange={(e) => setAdCallToAction(e.target.value)}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={adPhone}
                    onChange={(e) => setAdPhone(e.target.value)}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={adLocked}
                  onChange={(e) => setAdLocked(e.target.checked)}
                  className="accent-amber-400 w-4 h-4"
                />
                <span className="text-[11px] text-[#AAA5A0]">
                  Lock position (prevents auto-layout engine from displacing advertisement)
                </span>
              </label>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-xl font-bold bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center gap-1.5 shadow-md shadow-amber-400/20 transition-all"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Place Advertisement on Page {activePageNumber}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmitWidget} className="space-y-4">
              {/* Widget Type Selector */}
              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1.5">
                  Widget Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "WEATHER", label: "Weather Forecast", icon: CloudSun },
                    { id: "MARKET_RATES", label: "Bullion & Markets", icon: TrendingUp },
                    { id: "PULL_QUOTE", label: "Quote of the Day", icon: Quote },
                    { id: "FACT_BOX", label: "Quick Fact Highlight", icon: HelpCircle },
                  ].map((w) => {
                    const Icon = w.icon;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handleSelectWidgetType(w.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                          widgetType === w.id
                            ? "bg-[#FF5A36]/15 border-[#FF5A36] text-white"
                            : "bg-[#141416] border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#FF5A36]" />
                        <span className="font-bold text-xs">{w.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                  Widget Title
                </label>
                <input
                  type="text"
                  required
                  value={widgetTitle}
                  onChange={(e) => setWidgetTitle(e.target.value)}
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                />
              </div>

              {/* Grid Placement */}
              <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-black/40 border border-white/5">
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Column Start</label>
                  <input
                    type="number"
                    min="1"
                    max={13 - widgetColSpan}
                    value={widgetColStart}
                    onChange={(e) => setWidgetColStart(Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Column Span (1-6)</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={widgetColSpan}
                    onChange={(e) => setWidgetColSpan(Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#AAA5A0] block mb-1">Height (mm)</label>
                  <input
                    type="number"
                    min="20"
                    step="5"
                    value={widgetHeightMm}
                    onChange={(e) => setWidgetHeightMm(Number(e.target.value))}
                    className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-xl font-bold bg-[#FF5A36] hover:bg-[#FF5A36]/90 text-white flex items-center justify-center gap-1.5 shadow-md shadow-[#FF5A36]/20 transition-all"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Place Graphic Widget on Page {activePageNumber}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
