"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import {
  useGetNewspaperEditionsQuery,
  useDeleteNewspaperEditionMutation,
} from "@/services/api/endpoints/newspaperApi";
import {
  Newspaper,
  Plus,
  Search,
  Calendar,
  Layers,
  Trash2,
  Edit3,
  ArrowLeft,
  ChevronRight,
  Filter,
  Loader2,
  AlertCircle,
  Eye,
} from "lucide-react";

export default function NewspaperEditionsListPage() {
  const router = useRouter();
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const { data: editionsData, isLoading, error, refetch } = useGetNewspaperEditionsQuery({
    status: selectedStatus === "ALL" ? undefined : selectedStatus,
    search: searchQuery || undefined,
    page,
    limit: 15,
  });

  const [deleteEdition, { isLoading: isDeleting }] = useDeleteNewspaperEditionMutation();

  const editions = editionsData?.data?.editions || [];
  const pagination = editionsData?.data?.pagination || { total: 0, totalPages: 1 };

  const handleDelete = async (e, id, title) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete edition "${title}"? This will delete all composed pages and placements.`)) {
      try {
        await deleteEdition(id).unwrap();
        refetch();
      } catch (err) {
        alert(err?.data?.message || err?.message || "Failed to delete edition");
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "PUBLISHED":
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">PUBLISHED</span>;
      case "READY_FOR_PRINT":
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">PRINT READY</span>;
      case "IN_COMPOSITION":
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">IN COMPOSITION</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">DRAFT</span>;
    }
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6 pb-12">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#3B3B3F] pb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/newspaper"
              className="p-2 rounded-xl bg-[#202124] border border-[#3B3B3F] text-[#AAA5A0] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-xl font-extrabold text-[#F7F4EF]">All Newspaper Editions</h1>
              <p className="text-xs text-[#AAA5A0]">
                Manage multi-page editions, editorial review status, and publication archives
              </p>
            </div>
          </div>

          <Link
            href="/newspaper/create"
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#FF5A36] to-[#E44825] text-white shadow-lg shadow-[#FF5A36]/20 flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            New Edition
          </Link>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-[#202124] border border-[#3B3B3F]">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#AAA5A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by edition title, volume..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] placeholder:text-[#AAA5A0]/60 focus:outline-none focus:border-[#FF5A36]"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 self-start md:self-auto">
            {["ALL", "DRAFT", "IN_COMPOSITION", "READY_FOR_PRINT", "PUBLISHED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setSelectedStatus(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                  selectedStatus === st
                    ? "bg-[#FF5A36] text-white shadow"
                    : "bg-black/20 text-[#AAA5A0] hover:text-white"
                }`}
              >
                {st.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Editions Grid / Table */}
        {isLoading ? (
          <div className="p-16 rounded-2xl bg-[#202124] border border-[#3B3B3F] flex items-center justify-center gap-3 text-xs text-[#AAA5A0]">
            <Loader2 className="w-5 h-5 animate-spin text-[#FF5A36]" />
            Loading Newspaper Editions...
          </div>
        ) : error ? (
          <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Failed to load editions: {error?.data?.message || error?.message || "Server Error"}</span>
          </div>
        ) : editions.length === 0 ? (
          <div className="p-16 rounded-2xl bg-[#202124] border border-[#3B3B3F] text-center space-y-4">
            <Newspaper className="w-10 h-10 mx-auto text-[#AAA5A0]/50" />
            <h3 className="text-sm font-bold text-[#F7F4EF]">No Editions Match Your Filter</h3>
            <p className="text-xs text-[#AAA5A0]">Try searching with different terms or create a new edition.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {editions.map((edition) => (
              <div
                key={edition._id}
                onClick={() => router.push(`/newspaper/edition/${edition._id}`)}
                className="p-5 rounded-2xl bg-[#202124] hover:bg-[#292A2E] border border-[#3B3B3F] hover:border-[#FF5A36]/40 transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-mono font-bold text-[#AAA5A0] bg-black/40 px-2 py-0.5 rounded border border-white/5">
                      {edition.editionNumber}
                    </span>
                    {getStatusBadge(edition.status)}
                  </div>

                  <h3 className="text-base font-bold text-[#F7F4EF] group-hover:text-[#FF5A36] transition-colors line-clamp-1 mb-1">
                    {edition.editionTitle}
                  </h3>
                  <p className="text-xs text-[#AAA5A0] line-clamp-1 mb-3">
                    {edition.publicationName}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-[#AAA5A0] bg-black/20 p-2.5 rounded-xl border border-white/5 mb-4">
                    <div>
                      <span className="text-[9px] text-white/40 uppercase block">Size Preset</span>
                      <span className="font-bold text-[#F7F4EF]">{edition.pageSettings?.pageSize}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-white/40 uppercase block">Pages</span>
                      <span className="font-bold text-[#F7F4EF]">{edition.totalPages || edition.pages?.length || 0} Pages</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-white/40 uppercase block">Grid Standard</span>
                      <span className="font-bold text-[#F7F4EF]">12 Columns</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-white/40 uppercase block">Created By</span>
                      <span className="font-bold text-[#F7F4EF]">{edition.createdBy?.name || "Editor"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#3B3B3F]/60 text-xs">
                  <span className="text-[11px] text-white/50 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(edition.publicationDate).toLocaleDateString("hi-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, edition._id, edition.editionTitle)}
                      disabled={isDeleting}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete Edition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-[#FF5A36] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Manage <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
