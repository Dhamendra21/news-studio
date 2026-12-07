"use client";

import React from "react";
import { Sparkles, Compass, Lightbulb, CheckCircle2 } from "lucide-react";

export default function ExecutiveSummary({
  headline,
  summary,
  mainObservation,
  highlights = [],
  reportDate,
  periodDays = 30,
}) {
  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-[#3B3B3F]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/30 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
              Section A — Executive Growth Summary
            </h2>
            <p className="text-[11px] text-[#AAA5A0]">
              Strategic high-level synthesis for editorial leadership
            </p>
          </div>
        </div>

        <div className="text-[11px] text-[#AAA5A0] flex items-center gap-2">
          <span>Reporting Window: <strong>{periodDays} Days</strong></span>
          <span>•</span>
          <span>Recorded: <strong>{reportDate || "Today"}</strong></span>
        </div>
      </div>

      {/* Main Headline */}
      {headline && (
        <div className="mb-5">
          <span className="text-[10px] uppercase font-bold tracking-wider text-[#FF5A36]">
            Key Takeaway
          </span>
          <h3 className="font-heading font-black text-xl sm:text-2xl text-[#F7F4EF] mt-1 leading-snug">
            "{headline}"
          </h3>
        </div>
      )}

      {/* Executive Summary paragraph */}
      {summary && (
        <p className="text-xs sm:text-sm text-[#E5E5E5] leading-relaxed mb-5 bg-[#292A2E] p-4 rounded-xl border border-[#3B3B3F]">
          {summary}
        </p>
      )}

      {/* Main Observation & Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mainObservation && (
          <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
            <div className="flex items-center gap-2 mb-2">
              <Compass className="w-4 h-4 text-[#FF5A36]" />
              <h4 className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wide">
                Primary Growth Observation
              </h4>
            </div>
            <p className="text-xs text-[#AAA5A0] leading-relaxed">
              {mainObservation}
            </p>
          </div>
        )}

        {highlights && highlights.length > 0 && (
          <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
            <div className="flex items-center gap-2 mb-2">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wide">
                Period Highlights
              </h4>
            </div>
            <ul className="space-y-1.5">
              {highlights.map((h, i) => (
                <li
                  key={i}
                  className="text-xs text-[#AAA5A0] flex items-start gap-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

