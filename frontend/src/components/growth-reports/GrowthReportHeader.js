"use client";

import React, { useState } from "react";
import {
  Printer,
  Copy,
  Check,
  Calendar,
  Sparkles,
  RefreshCw,
  Clock,
  Radio,
} from "lucide-react";
import PeriodFilter from "@/components/ui/PeriodFilter";

export default function GrowthReportHeader({
  report,
  selectedPeriod,
  onPeriodChange,
  onGenerate,
  isGenerating,
  channelTitle = "YouTube Channel",
}) {
  const [copied, setCopied] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    if (!report) return;
    const headline =
      typeof report.analysis === "object"
        ? report.analysis?.headline
        : "YouTube Growth Intelligence Debrief";
    const summary =
      typeof report.analysis === "object"
        ? report.analysis?.executiveSummary?.summary
        : typeof report.analysis === "string"
        ? report.analysis.slice(0, 500)
        : "";

    const text = `📰 [${channelTitle}] AI Growth Intelligence Report\n📅 Date: ${
      report.reportDate || "Recent"
    }\n🎯 Headline: ${headline}\n\n📝 Summary:\n${summary}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#3B3B3F] no-print">
      <div>
        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A36] bg-[#FF5A36]/10 px-2 py-0.5 rounded-full border border-[#FF5A36]/20">
            Executive Intelligence
          </span>
          <span className="text-xs text-[#AAA5A0] font-medium flex items-center gap-1">
            <Radio className="w-3 h-3 text-emerald-400" />
            {channelTitle}
          </span>
          {report?.ai?.model && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
              {report.ai.model}
            </span>
          )}
        </div>
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#F7F4EF] tracking-tight">
          YouTube Growth Intelligence Dashboard
        </h1>
        <p className="text-xs text-[#AAA5A0] mt-1">
          Algorithmic channel telemetry paired with Gemini AI strategic interpretation
        </p>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap">
        <PeriodFilter selected={selectedPeriod} onChange={onPeriodChange} />

        <button
          onClick={handleCopySummary}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#202124] hover:bg-[#292A2E] border border-[#3B3B3F] text-xs font-semibold text-[#F7F4EF] transition-colors"
          title="Copy executive summary to clipboard"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[#AAA5A0]" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>

        <button
          onClick={handlePrint}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#202124] hover:bg-[#292A2E] border border-[#3B3B3F] text-xs font-semibold text-[#F7F4EF] transition-colors"
          title="Print or Save as PDF"
        >
          <Printer className="w-3.5 h-3.5 text-[#AAA5A0]" />
          <span>Export PDF / Print</span>
        </button>

        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#FF5A36] hover:bg-[#E44825] text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50"
        >
          <Sparkles
            className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`}
          />
          <span>{isGenerating ? "Synthesizing..." : "Generate Today's Debrief"}</span>
        </button>
      </div>
    </div>
  );
}

