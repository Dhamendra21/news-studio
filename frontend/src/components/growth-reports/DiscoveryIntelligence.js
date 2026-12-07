"use client";

import React from "react";
import { Share2, Compass, ArrowUpRight, PieChart } from "lucide-react";

export default function DiscoveryIntelligence({ trafficSources, insights = [] }) {
  const sources = trafficSources || [];
  const discoveryInsights = insights.filter((i) => i.category === "DISCOVERY");

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
            Section C — Discovery Intelligence & Traffic Sources
          </h2>
          <p className="text-[11px] text-[#AAA5A0]">
            Audience acquisition pathways: algorithm recommendations vs organic search
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Distribution Bars */}
        <div className="lg:col-span-2 space-y-3.5">
          {sources.length > 0 ? (
            sources.map((src, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F7F4EF]">
                    {src.label || src.sourceType || src.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#AAA5A0]">
                      {(src.views ?? 0).toLocaleString()} views
                    </span>
                    <span className="font-mono font-bold text-[#FF5A36]">
                      {src.viewSharePercentage ?? 0}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-2 bg-[#171719] rounded-full overflow-hidden border border-[#3B3B3F]">
                  <div
                    className="h-full bg-gradient-to-r from-[#FF5A36] to-[#E44825] rounded-full"
                    style={{
                      width: `${Math.min(100, src.viewSharePercentage || 0)}%`,
                    }}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="py-10 text-center border border-dashed border-[#3B3B3F] rounded-xl text-xs text-[#AAA5A0]">
              <PieChart className="w-8 h-8 mx-auto mb-2 opacity-50" />
              Traffic sources currently unavailable from YouTube Analytics API.
            </div>
          )}
        </div>

        {/* Right Col: AI Discovery Observations */}
        <div className="bg-[#171719] border border-[#3B3B3F] rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[#3B3B3F]">
              <Compass className="w-4 h-4 text-[#FF5A36]" />
              <h4 className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wide">
                Discovery Observations
              </h4>
            </div>

            {discoveryInsights.length > 0 ? (
              <div className="space-y-3">
                {discoveryInsights.map((ins, idx) => (
                  <div key={idx} className="text-xs">
                    <p className="font-semibold text-[#F7F4EF] mb-0.5">
                      {ins.title}
                    </p>
                    <p className="text-[#AAA5A0] leading-relaxed">
                      {ins.description}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#AAA5A0] leading-relaxed">
                Shorts Feed and YouTube Search represent the primary discovery engines. Optimize search metadata and retention hooks to maximize audience discovery.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

