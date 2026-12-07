"use client";

import React, { useState } from "react";
import {
  Users,
  Globe,
  Smartphone,
  UserCheck,
  UserPlus,
  HelpCircle,
  AlertTriangle,
} from "lucide-react";

export default function AudienceIntelligenceSection() {
  const [activeSubTab, setActiveSubTab] = useState("devices");

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-[#FF5A36]" />
            <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
              Section C — Audience Demographics & Viewer Intelligence
            </h2>
          </div>
          <p className="text-[11px] text-[#AAA5A0]">
            Viewer characteristics, playback devices, and geographic distribution
          </p>
        </div>

        {/* Status indicator */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
            INTEGRATION PENDING
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#3B3B3F]/60 pb-3 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSubTab("devices")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            activeSubTab === "devices"
              ? "bg-[#FF5A36] text-white"
              : "text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-[#292A2E]"
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          Device Distribution
        </button>

        <button
          onClick={() => setActiveSubTab("subscribers")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            activeSubTab === "subscribers"
              ? "bg-[#FF5A36] text-white"
              : "text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-[#292A2E]"
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          Subscribed vs Non-Subscribed
        </button>

        <button
          onClick={() => setActiveSubTab("geography")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            activeSubTab === "geography"
              ? "bg-[#FF5A36] text-white"
              : "text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-[#292A2E]"
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Geographic Reach
        </button>
      </div>

      {/* Clean informative container without fake data */}
      <div className="p-8 rounded-xl bg-[#171719] border border-dashed border-[#3B3B3F] text-center flex flex-col items-center justify-center">
        <AlertTriangle className="w-8 h-8 text-amber-400 mb-2 opacity-80" />
        <h4 className="font-heading font-bold text-sm text-[#F7F4EF] mb-1">
          Audience Dimension Ingestion Pending
        </h4>
        <p className="text-xs text-[#AAA5A0] max-w-lg mb-4 leading-relaxed">
          The YouTube Analytics API requires querying the <code>deviceType</code> and <code>country</code> dimensions separately from channel summary reports. To uphold ground-truth integrity, no artificial demographic percentages are displayed.
        </p>
        <div className="inline-flex items-center gap-2 text-[11px] text-[#AAA5A0] bg-[#202124] px-3 py-1.5 rounded-lg border border-[#3B3B3F]">
          <HelpCircle className="w-3.5 h-3.5 text-[#FF5A36]" />
          <span>Status: Schema configured • Waiting for backend demographic pipeline synchronization</span>
        </div>
      </div>
    </div>
  );
}

