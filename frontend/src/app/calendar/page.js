"use client";

import { useState, useMemo } from "react";
import AppShell from "@/components/layout/AppShell";
import StatusBadge from "@/components/ui/StatusBadge";
import ErrorState from "@/components/ui/ErrorState";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useGetArticlesQuery } from "@/services/api/endpoints/articlesApi";
import {
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  Filter,
  Youtube,
  Radio,
  Clock,
  Sparkles,
  ExternalLink,
  Layers,
} from "lucide-react";

export default function ContentCalendarPage() {
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  // Map calendar schedule items directly from live approved/verified MongoDB articles
  const {
    data: articlesData,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetArticlesQuery({
    limit: 50,
    category: selectedCategory === "ALL" ? undefined : selectedCategory,
  });

  const articles = articlesData?.articles || [];

  // Group real articles into calendar slots
  const scheduledArticles = useMemo(() => {
    const baseTime = Date.now();
    return articles.map((article, idx) => ({
      id: article._id,
      title: article.title,
      category: article.category || "GENERAL",
      status: article.status || "NEW",
      originalUrl: article.originalUrl,
      publishedAt: article.publishedAt
        ? new Date(article.publishedAt)
        : new Date(baseTime - idx * 3600000),
    }));
  }, [articles]);

  return (
    <AppShell>
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              Broadcast Schedule & Editorial Calendar
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              MONGODB EDITORIAL PIPELINE
            </span>
          </div>
          <p className="text-xs text-[#AAA5A0]">
            Scheduled production & live broadcast slots mapped from verified wire articles
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto bg-[#202124] p-1.5 rounded-lg border border-[#3B3B3F]">
          {["ALL", "POLITICS", "TECHNOLOGY", "BUSINESS", "GENERAL", "SPORTS"].map(
            (cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  selectedCategory === cat
                    ? "bg-[#FF5A36] text-white"
                    : "text-[#AAA5A0] hover:text-[#F7F4EF]"
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner
          size="lg"
          message="Loading broadcast schedule from editorial pipeline..."
          fullScreen={true}
        />
      ) : isError ? (
        <ErrorState
          title="Could Not Load Calendar"
          message={error?.data?.message || "Failed to load editorial articles from backend."}
          onRetry={refetch}
        />
      ) : scheduledArticles.length === 0 ? (
        <div className="text-center py-16 bg-[#202124] border border-[#3B3B3F] rounded-xl p-6">
          <CalendarDays className="w-10 h-10 text-[#AAA5A0] mx-auto mb-3" />
          <h3 className="font-heading font-bold text-base text-[#F7F4EF] mb-1">
            No Scheduled Items in Pipeline
          </h3>
          <p className="text-xs text-[#AAA5A0] max-w-sm mx-auto">
            Collect wire stories in News Intelligence or approve stories in Editorial Approvals to populate the calendar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scheduledArticles.map((slot) => (
            <div
              key={slot.id}
              className="bg-[#202124] border border-[#3B3B3F] hover:border-[#FF5A36]/40 rounded-xl p-5 flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A36] bg-[#FF5A36]/10 px-2 py-0.5 rounded-full border border-[#FF5A36]/20">
                    {slot.category}
                  </span>
                  <StatusBadge status={slot.status} />
                </div>

                <h4 className="font-heading font-bold text-sm text-[#F7F4EF] line-clamp-2 leading-snug mb-3">
                  {slot.title}
                </h4>
              </div>

              <div className="pt-3 border-t border-[#3B3B3F] flex items-center justify-between text-xs text-[#AAA5A0]">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#AAA5A0]" />
                  <span>
                    {slot.publishedAt.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {" • "}
                    {slot.publishedAt.toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>

                {slot.originalUrl && (
                  <a
                    href={slot.originalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#FF5A36] hover:underline flex items-center gap-1"
                  >
                    Wire <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
