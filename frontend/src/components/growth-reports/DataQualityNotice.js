"use client";

import React from "react";
import { AlertTriangle, CheckCircle, HelpCircle } from "lucide-react";

export default function DataQualityNotice({ dataAvailability, limitations = [] }) {
  const avail = dataAvailability || {};
  const total = avail.totalModules ?? 6;
  const successful = avail.successfulModules ?? 0;
  const isComplete = avail.isComplete ?? false;

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#3B3B3F]">
        <AlertTriangle className="w-4 h-4 text-amber-400" />
        <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
          Section G — Data Availability & Telemetry Limitations
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Availability Status */}
        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <span className="block text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider mb-2">
            API Ingestion Completeness
          </span>
          <div className="flex items-center gap-3">
            <div className="font-heading font-bold text-lg text-[#F7F4EF]">
              {successful} / {total} Modules Active
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                isComplete
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-400 border-amber-500/20"
              }`}
            >
              {isComplete ? "100% Complete" : "Partial Telemetry"}
            </span>
          </div>
          <p className="text-[11px] text-[#AAA5A0] mt-2">
            Zero values are never treated as artificial performance. Missing metrics indicate unlinked or delayed reporting channels.
          </p>
        </div>

        {/* Limitations List */}
        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <span className="block text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider mb-2">
            Recorded Limitations
          </span>
          {limitations.length > 0 ? (
            <ul className="space-y-1 text-xs text-[#AAA5A0]">
              {limitations.map((lim, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-[#FF5A36]">•</span>
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#AAA5A0]">
              No data quality limitations noted for this reporting window.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

