"use client";

import React, { useState } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  useGetNewspaperEditionsQuery,
  useUpdateNewspaperEditionStatusMutation,
} from "@/services/api/endpoints/newspaperApi";
import { downloadNewspaperPdf, getEditionPdfUrl } from "@/utils/newspaperExport";
import {
  Newspaper,
  BookOpen,
  Printer,
  Sliders,
  CheckCircle2,
  Clock,
  Layers,
  Calendar,
  Send,
  Loader2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Filter,
} from "lucide-react";

export default function NewspaperPublishingHubPage() {
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const { data, isLoading, refetch } = useGetNewspaperEditionsQuery({
    limit: 50,
  });
  const editions = data?.data?.editions || [];

  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateNewspaperEditionStatusMutation();
  const [updatingId, setUpdatingId] = useState(null);

  const handleStatusChange = async (editionId, newStatus) => {
    setUpdatingId(editionId);
    try {
      await updateStatus({ id: editionId, status: newStatus }).unwrap();
      refetch();
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to update edition status");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredEditions =
    selectedStatus === "ALL"
      ? editions
      : editions.filter((e) => e.status === selectedStatus);

  // Statistics
  const totalEditions = editions.length;
  const publishedCount = editions.filter((e) => e.status === "PUBLISHED").length;
  const readyForPrintCount = editions.filter((e) => e.status === "READY_FOR_PRINT").length;
  const inCompositionCount = editions.filter((e) => e.status === "IN_COMPOSITION" || e.status === "DRAFT").length;

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-8 pb-16 text-[#F7F4EF]">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#3B3B3F] pb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5A36]/15 text-[#FF5A36] border border-[#FF5A36]/30 uppercase tracking-wider">
                Production Release Hub
              </span>
            </div>
            <h1 className="text-2xl font-black text-white">E-Paper & Print Publishing</h1>
            <p className="text-xs text-[#AAA5A0] mt-1">
              Release approval, print plate generation, and interactive digital e-paper distribution.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/newspaper/editions"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#202124] hover:bg-[#2A2B30] text-[#AAA5A0] hover:text-white border border-[#3B3B3F] transition-colors"
            >
              All Editions
            </Link>
            <Link
              href="/newspaper/create"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF5A36] hover:opacity-90 text-white shadow-lg shadow-[#FF5A36]/20 transition-all"
            >
              + Create Edition
            </Link>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#1D1D21] border border-[#3B3B3F]/70 space-y-1">
            <p className="text-[11px] font-bold text-[#AAA5A0] uppercase tracking-wider">Total Editions</p>
            <p className="text-2xl font-black text-white">{totalEditions}</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#1D1D21] border border-emerald-500/20 space-y-1">
            <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Published E-Papers</p>
            <p className="text-2xl font-black text-emerald-400">{publishedCount}</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#1D1D21] border border-amber-500/20 space-y-1">
            <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Ready For Print</p>
            <p className="text-2xl font-black text-amber-400">{readyForPrintCount}</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#1D1D21] border border-[#3B3B3F]/70 space-y-1">
            <p className="text-[11px] font-bold text-[#AAA5A0] uppercase tracking-wider">In Composition</p>
            <p className="text-2xl font-black text-white">{inCompositionCount}</p>
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {["ALL", "READY_FOR_PRINT", "PUBLISHED", "IN_COMPOSITION", "DRAFT"].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                selectedStatus === status
                  ? "bg-[#FF5A36] text-white border-[#FF5A36]"
                  : "bg-[#1E1E22] text-[#AAA5A0] hover:text-white border-[#3B3B3F]"
              }`}
            >
              {status.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        {/* Editions List */}
        {isLoading ? (
          <div className="p-12 text-center text-xs text-[#AAA5A0] space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF5A36] mx-auto" />
            <p>Loading publishing hub data...</p>
          </div>
        ) : filteredEditions.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#AAA5A0] bg-[#1A1A1E] rounded-3xl border border-[#3B3B3F]">
            No editions found in status: {selectedStatus}.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEditions.map((edition) => {
              const pubDate = edition.publicationDate ? new Date(edition.publicationDate) : new Date();
              const dateStr = pubDate.toLocaleDateString("hi-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });

              return (
                <div
                  key={edition._id}
                  className="p-5 rounded-2xl bg-[#1B1B1F] border border-[#3B3B3F] hover:border-[#555] transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10px] bg-black/40 px-2 py-0.5 rounded text-[#AAA5A0] border border-white/5">
                        {edition.editionNumber || "ED-1"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                          edition.status === "PUBLISHED"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : edition.status === "READY_FOR_PRINT"
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                        }`}
                      >
                        {edition.status}
                      </span>
                      <span className="text-xs text-[#888] flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#AAA5A0]" />
                        {dateStr}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white hover:text-[#FF5A36] transition-colors">
                      <Link href={`/newspaper/edition/${edition._id}`}>{edition.editionTitle}</Link>
                    </h3>

                    <p className="text-xs text-[#AAA5A0]">
                      {edition.publicationName} · {edition.pageSettings?.pageSize} · {edition.pages?.length || 4} Pages · 12-Column Grid
                    </p>
                  </div>

                  {/* Actions & Lifecycle Stage Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Read E-Paper */}
                    <Link
                      href={`/newspaper/epaper/${edition._id}`}
                      className="px-3 py-1.5 rounded-xl bg-[#25252B] hover:bg-[#303036] text-white text-xs font-bold flex items-center gap-1.5 border border-[#3B3B3F] transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#FF5A36]" />
                      <span>Read E-Paper</span>
                    </Link>

                    {/* Download Print Plate PDF */}
                    <button
                      onClick={() => downloadNewspaperPdf(getEditionPdfUrl(edition._id), `edition_${edition._id}.pdf`)}
                      className="px-3 py-1.5 rounded-xl bg-[#25252B] hover:bg-[#303036] text-emerald-400 text-xs font-bold flex items-center gap-1.5 border border-[#3B3B3F] transition-colors cursor-pointer"
                      title="Download Print-Ready PDF"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Plate</span>
                    </button>

                    {/* Open 12-Col Visual Editor */}
                    <Link
                      href={`/newspaper/edition/${edition._id}/editor`}
                      className="p-2 rounded-xl bg-[#25252B] hover:bg-[#303036] text-[#AAA5A0] hover:text-white border border-[#3B3B3F] transition-colors"
                      title="Open 12-Col Composition Studio"
                    >
                      <Sliders className="w-4 h-4" />
                    </Link>

                    {/* Status Transitions */}
                    {edition.status !== "READY_FOR_PRINT" && edition.status !== "PUBLISHED" && (
                      <button
                        onClick={() => handleStatusChange(edition._id, "READY_FOR_PRINT")}
                        disabled={updatingId === edition._id}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        {updatingId === edition._id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        <span>Ready For Print</span>
                      </button>
                    )}

                    {edition.status !== "PUBLISHED" && (
                      <button
                        onClick={() => handleStatusChange(edition._id, "PUBLISHED")}
                        disabled={updatingId === edition._id}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-md shadow-emerald-900/30 transition-all cursor-pointer"
                      >
                        {updatingId === edition._id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        <span>Publish</span>
                      </button>
                    )}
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
