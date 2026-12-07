"use client";

import { useState } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import StatusBadge from "@/components/ui/StatusBadge";
import ErrorState from "@/components/ui/ErrorState";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {
  useGetArticlesQuery,
  useUpdateArticleStatusMutation,
} from "@/services/api/endpoints/articlesApi";
import {
  useGetPendingApprovalsQuery,
  useApprovePackageMutation,
  useRequestChangesOnPackageMutation,
  useRejectPackageMutation,
} from "@/services/api/endpoints/contentEngineApi";
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Archive,
  Eye,
  Sparkles,
  Layers,
  ArrowRight,
  MessageSquare,
  RefreshCw,
} from "lucide-react";

export default function ApprovalsPage() {
  const [activeTab, setActiveTab] = useState("packages"); // 'packages' | 'articles'
  const [selectedStatus, setSelectedStatus] = useState("NEW");

  // Articles query
  const {
    data: articlesData,
    isLoading: isArticlesLoading,
    refetch: refetchArticles,
  } = useGetArticlesQuery({
    limit: 20,
    status: selectedStatus === "ALL" ? undefined : selectedStatus,
  });

  const [updateArticleStatusTrigger] = useUpdateArticleStatusMutation();

  // Content Packages pending approval query
  const {
    data: pendingPackagesData,
    isLoading: isPackagesLoading,
    refetch: refetchPackages,
  } = useGetPendingApprovalsQuery();

  const [approveTrigger, { isLoading: isApproving }] = useApprovePackageMutation();
  const [requestChangesTrigger, { isLoading: isRequestingChanges }] = useRequestChangesOnPackageMutation();
  const [rejectTrigger, { isLoading: isRejecting }] = useRejectPackageMutation();

  const [activePackageId, setActivePackageId] = useState(null);
  const [reviewComments, setReviewComments] = useState("");

  const articles = Array.isArray(articlesData?.articles) ? articlesData.articles : [];
  const packages = Array.isArray(pendingPackagesData?.data?.packages)
    ? pendingPackagesData.data.packages
    : Array.isArray(pendingPackagesData?.data)
    ? pendingPackagesData.data
    : [];
  const [activeArticle, setActiveArticle] = useState(null);

  const selectedItem = activeArticle || articles[0] || null;
  const activePackage =
    Array.isArray(packages) && packages.length > 0
      ? packages.find((p) => p._id === activePackageId) || packages[0]
      : null;

  const handleArticleStatusChange = async (id, newStatus) => {
    try {
      await updateArticleStatusTrigger({ id, status: newStatus }).unwrap();
      refetchArticles();
    } catch (err) {
      alert(`Status update failed: ${err?.data?.message || err.message}`);
    }
  };

  const handleApprovePackage = async (id) => {
    try {
      await approveTrigger({ id, comments: reviewComments || "Approved for broadcast" }).unwrap();
      setReviewComments("");
      alert("Content Package APPROVED!");
      refetchPackages();
    } catch (err) {
      alert(`Approval failed: ${err?.data?.message || err.message}`);
    }
  };

  const handleRequestChanges = async (id) => {
    if (!reviewComments.trim()) {
      alert("Please provide specific feedback/changes requested in comments.");
      return;
    }
    try {
      await requestChangesTrigger({ id, comments: reviewComments }).unwrap();
      setReviewComments("");
      alert("Changes requested sent back to writer/studio.");
      refetchPackages();
    } catch (err) {
      alert(`Request failed: ${err?.data?.message || err.message}`);
    }
  };

  const handleRejectPackage = async (id) => {
    if (!confirm("Are you sure you want to REJECT this content package?")) return;
    try {
      await rejectTrigger({ id, comments: reviewComments || "Package rejected by editor" }).unwrap();
      setReviewComments("");
      refetchPackages();
    } catch (err) {
      alert(`Reject failed: ${err?.data?.message || err.message}`);
    }
  };

  return (
    <AppShell>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              Editorial Approval & Review Desk
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20">
              STRICT HUMAN VERIFICATION
            </span>
          </div>
          <p className="text-xs text-[#AAA5A0]">
            Fact-check news packages and verify video scripts before final production and broadcast.
          </p>
        </div>

        {/* Tab switch: Scripts & Packages vs Wire Stories */}
        <div className="flex items-center gap-1.5 bg-[#202124] p-1 rounded-lg border border-[#3B3B3F]">
          <button
            onClick={() => setActiveTab("packages")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === "packages"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Scripts & Packages ({packages.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("articles")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === "articles"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Wire Articles ({articles.length})</span>
          </button>
        </div>
      </div>

      {/* VIEW A: Content Packages Review Queue */}
      {activeTab === "packages" && (
        <div>
          {isPackagesLoading ? (
            <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
              <RefreshCw className="w-6 h-6 animate-spin text-[#FF5A36] mx-auto mb-2" />
              <p className="text-xs text-[#8E8F95]">Loading pending scripts...</p>
            </div>
          ) : packages.length === 0 ? (
            <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-white">Editorial Queue is Clear</h3>
              <p className="text-xs text-[#8E8F95] mt-1 max-w-sm mx-auto">
                No scripts are currently awaiting review. Generated packages submitted from Studio will appear here.
              </p>
              <Link
                href="/studio"
                className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#FF5A36] hover:underline"
              >
                <span>Visit Content Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              {/* Packages List (w-full lg:w-96 lg:flex-shrink-0) */}
              <div className="w-full lg:w-96 lg:flex-shrink-0 space-y-2">
                <div className="text-xs font-semibold text-[#8E8F95] uppercase tracking-wider mb-2">
                  Packages Awaiting Verification
                </div>
                <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                  {packages.map((pkg) => {
                    const isSelected = activePackage?._id === pkg._id;
                    const isShorts = pkg.format === "SHORTS";
                    const isHindi = pkg.language === "HINDI";

                    return (
                      <div
                        key={pkg._id}
                        onClick={() => setActivePackageId(pkg._id)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? "border-[#FF5A36] bg-[#FF5A36]/5 ring-1 ring-[#FF5A36]"
                            : "border-[#2A2B2E] bg-[#1A1B1E] hover:border-[#3A3B40]"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isShorts
                                ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                                : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                            }`}
                          >
                            {pkg.format} ({pkg.durationTarget})
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#24252A] text-[#C0C0C5]">
                            {isHindi ? "हिन्दी" : "Hinglish"}
                          </span>
                          <span className="text-[10px] text-[#8E8F95]">v{pkg.version}</span>
                        </div>

                        <h4 className="text-xs font-bold text-white mb-1 line-clamp-2">
                          {pkg.selectedTitle}
                        </h4>

                        <div className="flex items-center justify-between pt-2 text-[10px] text-[#8E8F95] border-t border-[#2A2B2E]">
                          <span>{pkg.scenes?.length || 0} Scenes</span>
                          <span>{new Date(pkg.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Package Review Pane (flex-1 min-w-0) */}
              <div className="flex-1 w-full min-w-0">
                {activePackage ? (
                  <div className="p-5 md:p-6 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#2A2B2E]">
                      <div>
                        <h3 className="text-base font-bold text-white mb-1">
                          {activePackage.selectedTitle}
                        </h3>
                        <p className="text-xs text-[#8E8F95]">
                          Format: {activePackage.format} ({activePackage.durationTarget}) • Language: {activePackage.language}
                        </p>
                      </div>
                      <Link
                        href={`/studio/editor/${activePackage._id}`}
                        className="px-3.5 py-1.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs font-semibold text-white hover:bg-[#323338] transition-colors flex items-center gap-1.5 flex-shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#FF5A36]" />
                        <span>Open Studio</span>
                      </Link>
                    </div>

                    {/* Scene Script Summary */}
                    <div>
                      <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-2">
                        Narration & Scene Directions
                      </h4>
                      <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                        {activePackage.scenes?.map((s, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-lg bg-[#24252A] border border-[#2A2B2E] text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-[#8E8F95] text-[10px]">
                              <span className="font-bold text-white">
                                Scene {s.sceneNumber}: {s.sectionTitle}
                              </span>
                              <span className="font-mono bg-[#1A1B1E] px-1.5 py-0.5 rounded">~{s.estimatedDurationSeconds}s</span>
                            </div>
                            <p className="text-[#D0D0D5] leading-relaxed">
                              &ldquo;{s.narration}&rdquo;
                            </p>
                            {s.onScreenText && (
                              <div className="text-[11px] text-[#FF5A36]">
                                Text: [{s.onScreenText}]
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Editorial Actions & Comments */}
                    <div className="pt-3 border-t border-[#2A2B2E] space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-[#8E8F95] mb-1.5">
                          Editorial Feedback / Sign-off Comments
                        </label>
                        <textarea
                          rows={2}
                          value={reviewComments}
                          onChange={(e) => setReviewComments(e.target.value)}
                          placeholder="Add approval note or specific revisions required before re-submitting..."
                          className="w-full p-3 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white placeholder-[#8E8F95] focus:outline-none focus:border-[#FF5A36]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleRejectPackage(activePackage._id)}
                          disabled={isRejecting}
                          className="px-3.5 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs font-semibold text-red-400 transition-colors"
                        >
                          Reject
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRequestChanges(activePackage._id)}
                          disabled={isRequestingChanges}
                          className="px-3.5 py-2 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-xs font-semibold text-orange-400 transition-colors"
                        >
                          Request Revisions
                        </button>

                        <button
                          type="button"
                          onClick={() => handleApprovePackage(activePackage._id)}
                          disabled={isApproving}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors shadow-lg shadow-emerald-600/20"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve & Sign-Off</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW B: Wire Articles Review */}
      {activeTab === "articles" && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 bg-[#202124] p-1 rounded-lg border border-[#3B3B3F] w-fit">
            {["NEW", "REVIEWING", "VERIFIED", "APPROVED", "ARCHIVED", "ALL"].map(
              (status) => (
                <button
                  key={status}
                  onClick={() => {
                    setSelectedStatus(status);
                    setActiveArticle(null);
                  }}
                  className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    selectedStatus === status
                      ? "bg-[#FF5A36] text-white"
                      : "text-[#AAA5A0] hover:text-[#F7F4EF]"
                  }`}
                >
                  {status}
                </button>
              )
            )}
          </div>

          {isArticlesLoading ? (
            <LoadingSpinner size="lg" message="Loading stories pending editorial approval..." />
          ) : articles.length === 0 ? (
            <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
              <p className="text-xs text-[#8E8F95]">No articles found for status &quot;{selectedStatus}&quot;</p>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              <div className="w-full lg:w-96 lg:flex-shrink-0 space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {articles.map((item) => (
                  <div
                    key={item._id}
                    onClick={() => setActiveArticle(item)}
                    className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                      selectedItem?._id === item._id
                        ? "border-[#FF5A36] bg-[#FF5A36]/5"
                        : "border-[#2A2B2E] bg-[#1A1B1E] hover:border-[#3A3B40]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-[#8E8F95]">{item.source?.name || "Wire"}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h4 className="text-xs font-semibold text-white line-clamp-2 mb-1">
                      {item.title}
                    </h4>
                  </div>
                ))}
              </div>

              <div className="flex-1 w-full min-w-0">
                {selectedItem && (
                  <div className="p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-4">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2A2B2E]">
                      <div>
                        <h3 className="text-sm font-bold text-white mb-1">{selectedItem.title}</h3>
                        <div className="flex items-center gap-2 text-[10px] text-[#8E8F95]">
                          <span>{selectedItem.source?.name || "Wire"}</span>
                          {selectedItem.url && (
                            <a
                              href={selectedItem.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#FF5A36] hover:underline flex items-center gap-0.5"
                            >
                              <span>Original URL</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                      <StatusBadge status={selectedItem.status} />
                    </div>

                    <p className="text-xs text-[#D0D0D5] leading-relaxed max-h-72 overflow-y-auto">
                      {selectedItem.content || selectedItem.summary || "No full text available."}
                    </p>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#2A2B2E]">
                      {["REVIEWING", "VERIFIED", "APPROVED", "ARCHIVED"].map((st) => (
                        <button
                          key={st}
                          onClick={() => handleArticleStatusChange(selectedItem._id, st)}
                          className="px-2.5 py-1 rounded bg-[#24252A] hover:bg-[#323338] border border-[#3A3B40] text-[11px] font-semibold text-white transition-colors"
                        >
                          Mark {st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
