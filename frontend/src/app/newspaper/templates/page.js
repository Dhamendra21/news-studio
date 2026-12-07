"use client";

import React, { useState } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  useGetNewspaperTemplatesQuery,
} from "@/services/api/endpoints/newspaperApi";
import {
  LayoutTemplate,
  ArrowLeft,
  Search,
  Filter,
  Grid,
  Sparkles,
  Layers,
  Bookmark,
  CheckCircle2,
  Loader2,
  Calendar,
  ExternalLink,
} from "lucide-react";

export default function NewspaperTemplatesPage() {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: templatesData, isLoading, error } = useGetNewspaperTemplatesQuery(
    selectedCategory === "ALL" ? undefined : { category: selectedCategory }
  );

  const templates = templatesData?.data || [];

  const filteredTemplates = templates.filter((t) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      t.name.toLowerCase().includes(query) ||
      (t.description && t.description.toLowerCase().includes(query)) ||
      t.category.toLowerCase().includes(query)
    );
  });

  const CATEGORIES = [
    { id: "ALL", label: "All Blueprints" },
    { id: "FRONT_PAGE", label: "Front Page" },
    { id: "EDITORIAL", label: "Editorial & Op-Ed" },
    { id: "BUSINESS", label: "Business & Markets" },
    { id: "SPORTS", label: "Sports Action" },
    { id: "STANDARD_NEWS", label: "Standard News" },
  ];

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-8 pb-16">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#3B3B3F] pb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/newspaper"
              className="p-2 rounded-xl bg-[#202124] border border-[#3B3B3F] text-[#AAA5A0] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-bold tracking-widest uppercase text-[#FF5A36] bg-[#FF5A36]/10 px-2 py-0.5 rounded-full border border-[#FF5A36]/20">
                  Newspaper Blueprints
                </span>
              </div>
              <h1 className="text-2xl font-black text-[#F7F4EF]">12-Column Page Templates Library</h1>
              <p className="text-xs text-[#AAA5A0]">
                Pre-engineered layout blueprints conforming to national newspaper broadsheet standards.
              </p>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? "bg-[#FF5A36] text-white border-[#FF5A36] shadow-sm shadow-[#FF5A36]/20"
                    : "bg-[#202124] text-[#AAA5A0] border-[#3B3B3F] hover:text-white hover:border-[#4B4B4F]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#AAA5A0]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search blueprints..."
              className="w-full bg-[#202124] border border-[#3B3B3F] rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
            />
          </div>
        </div>

        {/* Templates Grid */}
        {isLoading ? (
          <div className="py-24 text-center text-xs text-[#AAA5A0]">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#FF5A36]" />
            Loading Page Templates...
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#202124] border border-[#3B3B3F] text-center space-y-3">
            <LayoutTemplate className="w-10 h-10 mx-auto text-[#AAA5A0]/40" />
            <h3 className="text-sm font-bold text-white">No blueprints match your filter</h3>
            <p className="text-xs text-[#AAA5A0]">Try searching for other categories or keywords.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTemplates.map((template) => (
              <div
                key={template._id}
                className="p-5 rounded-2xl bg-[#202124] border border-[#3B3B3F] hover:border-[#FF5A36]/40 transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold px-2 py-0.5 rounded-full bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20 uppercase">
                      {template.category}
                    </span>
                    <span className="font-mono text-[#AAA5A0] bg-black/40 px-2 py-0.5 rounded border border-white/5">
                      {template.slots?.length || 0} Slots
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#F7F4EF] group-hover:text-[#FF5A36] transition-colors leading-snug">
                    {template.name}
                  </h3>

                  <p className="text-xs text-[#AAA5A0] leading-relaxed line-clamp-2">
                    {template.description}
                  </p>
                </div>

                {/* 12-Column Visual Slot Matrix */}
                <div className="space-y-2 pt-2 border-t border-[#3B3B3F]/60">
                  <span className="text-[10px] font-mono font-bold text-[#AAA5A0] uppercase block">
                    12-Column Blueprint Structure
                  </span>
                  <div className="h-16 bg-[#141416] p-1.5 rounded-xl border border-white/5 grid grid-cols-12 gap-1 relative overflow-hidden">
                    {template.slots?.map((slot, idx) => (
                      <div
                        key={idx}
                        style={{
                          gridColumn: `${slot.columnStart} / span ${slot.columnSpan}`,
                        }}
                        className={`h-full rounded text-[9px] font-mono font-bold flex items-center justify-center transition-colors ${
                          slot.suggestedPriority === "LEAD"
                            ? "bg-rose-500/30 text-rose-300 border border-rose-500/40"
                            : slot.isAdvertisement
                            ? "bg-amber-500/25 text-amber-300 border border-amber-500/30"
                            : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                        }`}
                        title={`${slot.label || "Slot"} (${slot.columnSpan}c)`}
                      >
                        {slot.columnSpan}c
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-[11px] text-[#AAA5A0] border-t border-white/5">
                  <span className="font-mono">{template.pageSize}</span>
                  <Link
                    href="/newspaper/editions"
                    className="font-bold text-[#FF5A36] hover:underline flex items-center gap-1"
                  >
                    <span>Use in Edition</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
