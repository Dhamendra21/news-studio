"use client";

import { useState } from "react";
import AppShell from "@/components/layout/AppShell";
import StatusBadge from "@/components/ui/StatusBadge";
import ErrorState from "@/components/ui/ErrorState";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {
  useGetArticlesQuery,
  useUpdateArticleStatusMutation,
  useSummarizeArticleMutation,
  useCleanupOldArticlesMutation,
} from "@/services/api/endpoints/articlesApi";
import { useRunCollectorAllMutation } from "@/services/api/endpoints/collectorApi";
import {
  Search,
  Filter,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  Layers,
  Flame,
  Globe,
  Radio,
  AlertCircle,
} from "lucide-react";

const CATEGORIES = [
  "ALL",
  "GENERAL",
  "LOCAL",
  "POLITICS",
  "BUSINESS",
  "SPORTS",
  "ENTERTAINMENT",
  "TECHNOLOGY",
  "EDUCATION",
  "HEALTH",
];

export default function NewsIntelligencePage() {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  // RTK Query hooks directly bound to backend /api/v1/articles
  const {
    data: articlesResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetArticlesQuery({
    page,
    limit,
    category: selectedCategory,
    search: searchQuery,
  });

  const [runCollectorTrigger, { isLoading: isCollecting }] =
    useRunCollectorAllMutation();

  const [summarizeArticleTrigger, { isLoading: isSummarizing }] =
    useSummarizeArticleMutation();

  const [cleanupOldArticlesTrigger, { isLoading: isCleaningUp }] =
    useCleanupOldArticlesMutation();

  const [cleanupNotice, setCleanupNotice] = useState(null);

  const articlesList = articlesResponse?.articles || [];
  const pagination = articlesResponse?.pagination || {};

  const handleManualCollect = async () => {
    try {
      await runCollectorTrigger().unwrap();
      refetch();
    } catch (e) {
      console.warn("Manual collection failed:", e);
    }
  };

  const handleCleanupOldArticles = async () => {
    setCleanupNotice(null);
    try {
      const previewRes = await cleanupOldArticlesTrigger({
        maxAgeHours: 48,
        dryRun: true,
      }).unwrap();
      const preview = previewRes?.data || {};

      if (!preview.deletableCount) {
        setCleanupNotice({
          type: "info",
          text:
            preview.protectedCount > 0
              ? `No deletable articles older than 48h (${preview.protectedCount} protected approved/referenced kept).`
              : "No articles older than 48 hours found to clean up.",
        });
        return;
      }

      const confirmed = window.confirm(
        `Delete ${preview.deletableCount} articles older than 48 hours?\n(${preview.protectedCount} approved/referenced articles will be kept.)`
      );
      if (!confirmed) return;

      const execRes = await cleanupOldArticlesTrigger({
        maxAgeHours: 48,
        dryRun: false,
      }).unwrap();
      const result = execRes?.data || {};

      setCleanupNotice({
        type: "success",
        text: `Cleaned up ${result.deletedCount || 0} old articles (${result.protectedCount || 0} protected kept).`,
      });
      setPage(1);
      refetch();
    } catch (e) {
      setCleanupNotice({
        type: "error",
        text: `Cleanup failed: ${e?.data?.message || e.message}`,
      });
    }
  };

  const handleSummarize = async (articleId) => {
    try {
      const summaryResult = await summarizeArticleTrigger({
        articleId,
      }).unwrap();
      alert(`AI Summary Generated:\n${summaryResult.data?.summary || "Done"}`);
    } catch (e) {
      alert(`AI Summarize failed: ${e?.data?.message || e.message}`);
    }
  };

  return (
    <AppShell>
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              News Wire & Real-time Intelligence
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              MONGODB LIVE ARTICLES
            </span>
          </div>
          <p className="text-xs text-[#AAA5A0]">
            Continuous RSS wire aggregation, deduplication & NLP processing engine
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleCleanupOldArticles}
            disabled={isCleaningUp}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#292A2E] hover:bg-[#34353A] border border-[#3B3B3F] text-xs font-semibold text-[#F7F4EF] transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5 text-[#FF5A36]" />
            {isCleaningUp ? "Cleaning..." : "Cleanup >48h"}
          </button>

          <button
            onClick={handleManualCollect}
            disabled={isCollecting}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#292A2E] hover:bg-[#34353A] border border-[#3B3B3F] text-xs font-semibold text-[#F7F4EF] transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#FF5A36] ${
                isCollecting ? "animate-spin" : ""
              }`}
            />
            {isCollecting ? "Aggregating Feeds..." : "Run RSS Collector"}
          </button>
        </div>
      </div>

      {cleanupNotice && (
        <div
          className={`mb-4 px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between ${
            cleanupNotice.type === "error"
              ? "bg-red-500/10 border-red-500/30 text-red-300"
              : cleanupNotice.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-[#202124] border-[#3B3B3F] text-[#AAA5A0]"
          }`}
        >
          <span>{cleanupNotice.text}</span>
          <button
            onClick={() => setCleanupNotice(null)}
            className="ml-4 text-[11px] opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-[#202124] border border-[#3B3B3F] rounded-xl p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-[#FF5A36] text-white"
                  : "bg-[#292A2E] text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-[#34353A]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#AAA5A0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search wire headlines..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#171719] border border-[#3B3B3F] text-xs text-[#F7F4EF] placeholder:text-[#AAA5A0] focus:outline-none focus:border-[#FF5A36]"
          />
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <LoadingSpinner
          size="lg"
          message="Fetching latest wire stories from MongoDB..."
          fullScreen={true}
        />
      ) : isError ? (
        <ErrorState
          title="Failed to Load Live Articles"
          message={error?.data?.message || "Ensure MongoDB is connected and backend is running."}
          onRetry={refetch}
        />
      ) : articlesList.length === 0 ? (
        <div className="text-center py-16 bg-[#202124] border border-[#3B3B3F] rounded-xl p-6">
          <Radio className="w-10 h-10 text-[#FF5A36] mx-auto mb-3 animate-pulse" />
          <h3 className="font-heading font-bold text-base text-[#F7F4EF] mb-1">
            No Articles Found in Database
          </h3>
          <p className="text-xs text-[#AAA5A0] max-w-md mx-auto mb-4">
            The database currently has no articles matching your filter. Click "Run RSS Collector" above to fetch feeds from BBC Hindi, Google News, and configured sources.
          </p>
          <button
            onClick={handleManualCollect}
            disabled={isCollecting}
            className="px-4 py-2 rounded-lg bg-[#FF5A36] hover:bg-[#E44825] text-white text-xs font-bold transition-colors"
          >
            {isCollecting ? "Collecting..." : "Collect RSS Feeds Now"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {articlesList.map((article) => (
            <div
              key={article._id}
              className="bg-[#202124] border border-[#3B3B3F] hover:border-[#FF5A36]/50 rounded-xl p-5 flex flex-col justify-between transition-all group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A36] bg-[#FF5A36]/10 px-2 py-0.5 rounded-full border border-[#FF5A36]/20">
                    {article.category || "GENERAL"}
                  </span>
                  <StatusBadge status={article.status || "NEW"} />
                </div>

                <a
                  href={article.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-heading font-bold text-sm text-[#F7F4EF] group-hover:text-[#FF5A36] line-clamp-2 leading-snug mb-2 transition-colors flex items-start justify-between gap-2"
                >
                  <span>{article.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 flex-shrink-0 transition-opacity" />
                </a>

                <p className="text-xs text-[#AAA5A0] line-clamp-3 leading-relaxed mb-4">
                  {article.description || "Wire article processed by RSS collector"}
                </p>
              </div>

              <div className="pt-3 border-t border-[#3B3B3F] flex items-center justify-between">
                <span className="text-[10px] text-[#AAA5A0]">
                  {article.publishedAt
                    ? new Date(article.publishedAt).toLocaleDateString()
                    : "Live Wire"}
                </span>

                <button
                  onClick={() => handleSummarize(article._id)}
                  disabled={isSummarizing}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#292A2E] hover:bg-[#FF5A36] hover:text-white border border-[#3B3B3F] text-[11px] font-semibold text-[#F7F4EF] transition-all"
                >
                  <Sparkles className="w-3 h-3 text-[#FF5A36] group-hover:text-white" />
                  Summarize
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Bar */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between p-4 bg-[#202124] border border-[#3B3B3F] rounded-xl text-xs">
          <span className="text-[#AAA5A0]">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} articles)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg bg-[#292A2E] hover:bg-[#34353A] border border-[#3B3B3F] text-[#F7F4EF] disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page === pagination.totalPages}
              className="px-3 py-1.5 rounded-lg bg-[#292A2E] hover:bg-[#34353A] border border-[#3B3B3F] text-[#F7F4EF] disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
