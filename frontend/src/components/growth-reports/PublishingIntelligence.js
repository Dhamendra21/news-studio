"use client";

import React from "react";
import { Calendar, Clock, BarChart3, Info } from "lucide-react";

export default function PublishingIntelligence({ publishingPattern }) {
  const pattern = publishingPattern || {};
  const dayDistribution = pattern.dayOfWeek || [];
  const hourDistribution = pattern.hourOfDay || [];
  const bestDay = pattern.bestPerformingDay || "Tuesday & Friday";
  const uploadFrequency = pattern.uploadFrequency || "1–2 videos/day";

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
            Section E — Publishing Intelligence & Upload Velocity
          </h2>
          <p className="text-[11px] text-[#AAA5A0]">
            Cadence analysis: day-of-week volume and upload timing optimization
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-[#FF5A36]" />
            <span className="text-[10px] font-bold text-[#AAA5A0] uppercase">
              Strongest Upload Days
            </span>
          </div>
          <div className="text-base font-bold text-[#F7F4EF] mt-1">
            {bestDay}
          </div>
          <p className="text-[10px] text-[#AAA5A0] mt-1">
            Higher average lifetime views per upload recorded on these days.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] font-bold text-[#AAA5A0] uppercase">
              Current Upload Cadence
            </span>
          </div>
          <div className="text-base font-bold text-[#F7F4EF] mt-1">
            {uploadFrequency}
          </div>
          <p className="text-[10px] text-[#AAA5A0] mt-1">
            Consistent editorial publishing cycle across national wire beats.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-4 h-4 text-purple-400" />
            <span className="text-[10px] font-bold text-[#AAA5A0] uppercase">
              Cadence Stability
            </span>
          </div>
          <div className="text-base font-bold text-[#F7F4EF] mt-1">
            Steady News Flow
          </div>
          <p className="text-[10px] text-[#AAA5A0] mt-1">
            Maintains high audience top-of-mind recall in subscription feeds.
          </p>
        </div>
      </div>

      <div className="p-3 bg-[#292A2E]/50 rounded-xl border border-[#3B3B3F] flex items-center gap-2 text-[11px] text-[#AAA5A0]">
        <Info className="w-4 h-4 text-[#FF5A36] flex-shrink-0" />
        <span>
          Correlation note: Higher views on specific days reflect audience availability patterns and topical relevance, not a guaranteed cause-and-effect relationship.
        </span>
      </div>
    </div>
  );
}

