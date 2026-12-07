"use client";

import { useState } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  useGetContentPackagesQuery,
  useGetResearchTopicsQuery,
  useDiscoverResearchTopicsMutation,
} from "@/services/api/endpoints/contentEngineApi";
import {
  Sparkles,
  Plus,
  Play,
  Film,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

export default function ContentStudioDashboard() {
  const [formatFilter, setFormatFilter] = useState("ALL");
  const [languageFilter, setLanguageFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const [researchFeedback, setResearchFeedback] = useState(null);

  const {
    data: packagesData,
    isLoading: isPackagesLoading,
    isFetching: isPackagesFetching,
    refetch: refetchPackages,
  } = useGetContentPackagesQuery({
    format: formatFilter === "ALL" ? undefined : formatFilter,
    language: languageFilter === "ALL" ? undefined : languageFilter,
    search: searchTerm || undefined,
  });

  const {
    data: topicsData,
    isFetching: isTopicsFetching,
    refetch: refetchTopics,
  } = useGetResearchTopicsQuery({ limit: 5 });

  const [discoverTopicsTrigger, { isLoading: isDiscoveringTopics }] =
    useDiscoverResearchTopicsMutation();

  const totalActiveTopics =
    topicsData?.data?.pagination?.total ??
    (Array.isArray(topicsData?.data?.topics) ? topicsData.data.topics.length : 0);

  const handleRefreshAll = () => {
    refetchPackages();
    refetchTopics();
  };

  const handleDiscoverNewTopics = async () => {
    setResearchFeedback(null);
    try {
      const res = await discoverTopicsTrigger({ limit: 5 }).unwrap();
      await refetchTopics();
      const created = res?.data?.createdCount || 0;
      const collected = res?.data?.collectedNewArticles || 0;
      setResearchFeedback({
        type: "success",
        text:
          created > 0
            ? `AI researched ${created} new topic${created === 1 ? "" : "s"}${collected > 0 ? ` (${collected} new articles)` : ""}.`
            : "Wire scan complete — topics refreshed.",
      });
    } catch (err) {
      setResearchFeedback({
        type: "error",
        text: err?.data?.message || err?.message || "Failed to run AI research.",
      });
    }
  };

  const packages = Array.isArray(packagesData?.data?.packages)
    ? packagesData.data.packages
    : Array.isArray(packagesData?.data)
    ? packagesData.data
    : [];
  const topTopics = Array.isArray(topicsData?.data?.topics)
    ? topicsData.data.topics
    : Array.isArray(topicsData?.data)
    ? topicsData.data
    : [];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#2A2B2E]">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20">
                <Sparkles className="w-5 h-5" />
              </span>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                AI Content Creation Engine
              </h1>
            </div>
            <p className="text-sm text-[#A0A0A5] mt-1">
              Produce broadcast-grade Hindi & Hinglish scripts, scene directions, and YouTube packaging from verified news.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDiscoverNewTopics}
              disabled={isDiscoveringTopics}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#3A3B40] bg-[#1E1F23] hover:bg-[#2A2B2E] hover:border-[#FF5A36]/50 disabled:opacity-60 text-[#F7F4EF] font-medium text-xs transition-colors"
              title="Run RSS collection and AI research to discover new topics"
            >
              <Sparkles
                className={`w-3.5 h-3.5 text-[#FF5A36] ${isDiscoveringTopics ? "animate-pulse" : ""}`}
              />
              <span>{isDiscoveringTopics ? "Researching..." : "Research New Topics"}</span>
            </button>
            <button
              onClick={handleRefreshAll}
              disabled={isPackagesFetching || isTopicsFetching}
              className="p-2.5 rounded-lg border border-[#3A3B40] bg-[#1E1F23] hover:bg-[#2A2B2E] disabled:opacity-60 text-[#C0C0C5] transition-colors"
              title="Refresh packages & topics"
            >
              <RefreshCw
                className={`w-4 h-4 ${isPackagesFetching || isTopicsFetching ? "animate-spin text-[#FF5A36]" : ""}`}
              />
            </button>
            <Link
              href="/studio/create"
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF5A36] hover:bg-[#E04E2E] text-white font-medium text-sm transition-colors shadow-lg shadow-[#FF5A36]/20"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Script</span>
            </Link>
          </div>
        </div>

        {researchFeedback && (
          <div
            className={`px-4 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
              researchFeedback.type === "error"
                ? "bg-red-500/10 border-red-500/20 text-red-400"
                : "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {researchFeedback.type === "error" ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{researchFeedback.text}</span>
            </div>
            <Link
              href="/studio/create"
              className="font-semibold text-[#FF5A36] hover:underline shrink-0"
            >
              Select Topic →
            </Link>
          </div>
        )}

        {/* Workflow Quick Launcher Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <div className="text-xs font-semibold text-[#8E8F95] uppercase tracking-wider mb-1">
              Step 1: Discovery
            </div>
            <div className="text-sm font-medium text-white flex items-center justify-between">
              <span>Verified Topics</span>
              <span className="text-xs bg-[#24252A] px-2 py-0.5 rounded text-[#FF5A36]">
                {totalActiveTopics || topTopics.length} Active
              </span>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <div className="text-xs font-semibold text-[#8E8F95] uppercase tracking-wider mb-1">
              Step 2: Research
            </div>
            <div className="text-sm font-medium text-white">Fact Aggregation</div>
          </div>
          <div className="p-4 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <div className="text-xs font-semibold text-[#8E8F95] uppercase tracking-wider mb-1">
              Step 3: Generation
            </div>
            <div className="text-sm font-medium text-white">Shorts & Long-Form</div>
          </div>
          <div className="p-4 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <div className="text-xs font-semibold text-[#8E8F95] uppercase tracking-wider mb-1">
              Step 4: Studio
            </div>
            <div className="text-sm font-medium text-white">Scene Edit & Export</div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E8F95] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search packages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 rounded-lg bg-[#24252A] border border-[#3A3B40] text-sm text-white placeholder-[#8E8F95] focus:outline-none focus:border-[#FF5A36] w-64"
              />
            </div>

            <div className="flex items-center gap-1 bg-[#24252A] p-1 rounded-lg border border-[#3A3B40]">
              {["ALL", "SHORTS", "LONGFORM"].map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormatFilter(fmt)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    formatFilter === fmt
                      ? "bg-[#FF5A36] text-white"
                      : "text-[#A0A0A5] hover:text-white"
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-[#24252A] p-1 rounded-lg border border-[#3A3B40]">
              {["ALL", "HINDI", "HINGLISH"].map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguageFilter(lang)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    languageFilter === lang
                      ? "bg-[#FF5A36] text-white"
                      : "text-[#A0A0A5] hover:text-white"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-[#8E8F95]">
            Showing <span className="text-white font-semibold">{packages.length}</span> packages
          </div>
        </div>

        {/* Content Packages Grid */}
        {isPackagesLoading ? (
          <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <RefreshCw className="w-6 h-6 animate-spin text-[#FF5A36] mx-auto mb-2" />
            <p className="text-sm text-[#A0A0A5]">Loading content packages...</p>
          </div>
        ) : packages.length === 0 ? (
          <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <FileText className="w-12 h-12 text-[#5A5B60] mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white">No content packages created yet</h3>
            <p className="text-sm text-[#A0A0A5] max-w-md mx-auto mt-1 mb-6">
              Start by picking a verified news topic and let the AI draft research-backed Hindi & Hinglish scripts.
            </p>
            <Link
              href="/studio/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF5A36] hover:bg-[#E04E2E] text-white text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create First Script Package
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {packages.map((pkg) => {
              const isShorts = pkg.format === "SHORTS";
              const isHindi = pkg.language === "HINDI";

              return (
                <div
                  key={pkg._id}
                  className="flex flex-col justify-between p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] hover:border-[#3A3B40] transition-colors group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                            isShorts
                              ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                              : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          }`}
                        >
                          {pkg.format} ({pkg.durationTarget})
                        </span>
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#24252A] text-[#C0C0C5] border border-[#3A3B40]">
                          {isHindi ? "हिन्दी" : "Hinglish"}
                        </span>
                      </div>

                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          pkg.status === "APPROVED"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : pkg.status === "UNDER_REVIEW"
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            : pkg.status === "CHANGES_REQUESTED"
                            ? "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                            : "bg-[#2A2B2E] text-[#A0A0A5]"
                        }`}
                      >
                        {pkg.status}
                      </span>
                    </div>

                    <h3 className="font-semibold text-white group-hover:text-[#FF5A36] transition-colors line-clamp-2 mb-2 text-sm">
                      {pkg.selectedTitle || "Untitled Package"}
                    </h3>

                    <p className="text-xs text-[#8E8F95] line-clamp-3 mb-4">
                      {pkg.script ? pkg.script.substring(0, 140) + "..." : "No script generated yet."}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#2A2B2E] flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-[#8E8F95]">
                      <span>{pkg.scenes?.length || 0} Scenes</span>
                      <span>v{pkg.version}</span>
                    </div>

                    <Link
                      href={`/studio/editor/${pkg._id}`}
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#FF5A36] hover:text-[#FF7A5C] transition-colors"
                    >
                      <span>Open Studio</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
