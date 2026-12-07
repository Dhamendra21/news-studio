"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import {
  useGetNewspaperEditionsQuery,
} from "@/services/api/endpoints/newspaperApi";
import {
  Newspaper,
  Plus,
  BookOpen,
  Calendar,
  Layers,
  FileText,
  Clock,
  Sparkles,
  ArrowRight,
  Printer,
  ChevronRight,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function NewspaperStudioDashboardPage() {
  const router = useRouter();
  const { data: editionsData, isLoading, error } = useGetNewspaperEditionsQuery({ limit: 10 });
  const editions = editionsData?.data?.editions || [];
  const pagination = editionsData?.data?.pagination || { total: 0 };

  const draftCount = editions.filter((e) => e.status === "DRAFT" || e.status === "IN_COMPOSITION").length;
  const publishedCount = editions.filter((e) => e.status === "PUBLISHED").length;
  const totalPagesSum = editions.reduce((sum, e) => sum + (e.totalPages || 0), 0);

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
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#3B3B3F] pb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FF5A36] to-[#E44825] flex items-center justify-center shadow-lg shadow-[#FF5A36]/20">
                <Newspaper className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#F7F4EF] tracking-tight">
                  Newspaper Composition &amp; Publishing Studio
                </h1>
                <p className="text-xs text-[#AAA5A0]">
                  Automated 12-column broadsheet and tabloid publishing with live article pool integration
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/newspaper/publishing"
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#3B3B3F] bg-[#202124] hover:bg-[#292A2E] text-emerald-400 hover:text-emerald-300 transition-all flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Publishing Hub</span>
            </Link>
            <Link
              href="/newspaper/templates"
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#3B3B3F] bg-[#202124] hover:bg-[#292A2E] text-[#AAA5A0] hover:text-white transition-all flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Blueprints</span>
            </Link>
            <Link
              href="/newspaper/editions"
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#3B3B3F] bg-[#202124] hover:bg-[#292A2E] text-[#F7F4EF] transition-all"
            >
              All Editions ({pagination.total})
            </Link>
            <Link
              href="/newspaper/create"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#FF5A36] to-[#E44825] hover:opacity-90 text-white shadow-lg shadow-[#FF5A36]/20 flex items-center gap-2 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              New Edition
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#202124] border border-[#3B3B3F]">
            <span className="text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider block mb-1">Total Editions</span>
            <div className="text-2xl font-extrabold text-[#F7F4EF]">{pagination.total}</div>
            <span className="text-[10px] text-white/40 mt-1 block">Active publications</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#202124] border border-[#3B3B3F]">
            <span className="text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider block mb-1">In Composition</span>
            <div className="text-2xl font-extrabold text-amber-400">{draftCount}</div>
            <span className="text-[10px] text-white/40 mt-1 block">Editing 12-col layout</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#202124] border border-[#3B3B3F]">
            <span className="text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider block mb-1">Published</span>
            <div className="text-2xl font-extrabold text-emerald-400">{publishedCount}</div>
            <span className="text-[10px] text-white/40 mt-1 block">E-Paper &amp; Print Ready</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#202124] border border-[#3B3B3F]">
            <span className="text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider block mb-1">Total Pages Composed</span>
            <div className="text-2xl font-extrabold text-[#FF5A36]">{totalPagesSum}</div>
            <span className="text-[10px] text-white/40 mt-1 block">Physical broadsheets</span>
          </div>
        </div>

        {/* Quick Launch Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-[#202124] to-[#292A2E] border border-[#3B3B3F] flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-3 border border-amber-500/20">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[#F7F4EF] mb-1">12-Column Grid Architecture</h3>
              <p className="text-xs text-[#AAA5A0]">
                Physical millimeter precision for Broadsheet (597×749mm), Tabloid, A3, and A4 with modular vertical gutters.
              </p>
            </div>
            <Link
              href="/newspaper/create"
              className="mt-4 text-xs font-bold text-[#FF5A36] flex items-center gap-1.5 hover:underline"
            >
              Start New Page Composition <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-[#202124] to-[#292A2E] border border-[#3B3B3F] flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3 border border-blue-500/20">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[#F7F4EF] mb-1">Live Article Pool Picker</h3>
              <p className="text-xs text-[#AAA5A0]">
                Seamlessly assign verified newsroom stories to editions with isolated newspaper-specific copy snapshots.
              </p>
            </div>
            <Link
              href="/newspaper/editions"
              className="mt-4 text-xs font-bold text-[#FF5A36] flex items-center gap-1.5 hover:underline"
            >
              Browse Active Editions <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-[#202124] to-[#292A2E] border border-[#3B3B3F] flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3 border border-emerald-500/20">
                <Printer className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[#F7F4EF] mb-1">Print PDF &amp; Digital E-Paper</h3>
              <p className="text-xs text-[#AAA5A0]">
                High-resolution vector PDF export with embedded Devanagari fonts alongside interactive digital e-paper readers.
              </p>
            </div>
            <Link
              href="/newspaper/editions"
              className="mt-4 text-xs font-bold text-[#FF5A36] flex items-center gap-1.5 hover:underline"
            >
              View Publishing Desk <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Recent Editions Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#F7F4EF] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF5A36]" />
              Recent Newspaper Editions
            </h2>
            <Link
              href="/newspaper/editions"
              className="text-xs font-bold text-[#FF5A36] hover:underline flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {isLoading ? (
            <div className="p-12 rounded-2xl bg-[#202124] border border-[#3B3B3F] flex items-center justify-center gap-3 text-xs text-[#AAA5A0]">
              <Loader2 className="w-5 h-5 animate-spin text-[#FF5A36]" />
              Loading Newspaper Editions...
            </div>
          ) : error ? (
            <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>Failed to load editions: {error?.data?.message || error?.message || "Server Error"}</span>
            </div>
          ) : editions.length === 0 ? (
            <div className="p-12 rounded-2xl bg-[#202124] border border-[#3B3B3F] text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-[#AAA5A0]">
                <Newspaper className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#F7F4EF]">No Newspaper Editions Yet</h3>
                <p className="text-xs text-[#AAA5A0] mt-1 max-w-sm mx-auto">
                  Create your first newspaper edition to start composing broadsheet and tabloid pages using the 12-column grid.
                </p>
              </div>
              <Link
                href="/newspaper/create"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5A36] hover:bg-[#E44825] text-white font-bold text-xs shadow-lg shadow-[#FF5A36]/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                Create First Edition
              </Link>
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
                        <span className="text-[9px] text-white/40 uppercase block">Page Format</span>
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
                        <span className="text-[9px] text-white/40 uppercase block">Language</span>
                        <span className="font-bold text-[#F7F4EF]">Hindi (Devanagari)</span>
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
                    <span className="font-bold text-[#FF5A36] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Open Studio <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
