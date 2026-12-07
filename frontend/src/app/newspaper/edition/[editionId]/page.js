"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  useGetNewspaperEditionByIdQuery,
  useGetArticlePoolQuery,
  useAddNewspaperPageMutation,
  useDeleteNewspaperPageMutation,
  useAddArticleToNewspaperPageMutation,
  useRemoveNewspaperPlacementMutation,
  useMoveNewspaperPlacementMutation,
  useUpdateNewspaperPlacementMutation,
  useAutoLayoutNewspaperPageMutation,
  useAutoLayoutNewspaperEditionMutation,
} from "@/services/api/endpoints/newspaperApi";
import {
  Newspaper,
  ArrowLeft,
  Layers,
  Calendar,
  Sparkles,
  Plus,
  Trash2,
  MoveRight,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Loader2,
  FileText,
  Image as ImageIcon,
  Sliders,
  ChevronRight,
  Eye,
  AlertCircle,
  Lock,
  Unlock,
  Maximize2,
  ArrowRight,
  Edit3,
  Wand2,
  Printer,
  BookOpen,
} from "lucide-react";
import { getEditionPdfUrl, downloadNewspaperPdf } from "@/utils/newspaperExport";

export default function NewspaperEditionDetailPage() {
  const { editionId } = useParams();
  const router = useRouter();

  // Queries
  const { data: editionData, isLoading: isEditionLoading, refetch: refetchEdition } =
    useGetNewspaperEditionByIdQuery(editionId);
  const edition = editionData?.data || null;

  // Article Pool State
  const [poolCategory, setPoolCategory] = useState("ALL");
  const [poolSearch, setPoolSearch] = useState("");
  const [poolPage, setPoolPage] = useState(1);
  const [selectedArticleForPlacement, setSelectedArticleForPlacement] = useState(null);
  const [placementPriority, setPlacementPriority] = useState("NORMAL");
  const [placementColSpan, setPlacementColSpan] = useState(4);

  const { data: poolData, isLoading: isPoolLoading } = useGetArticlePoolQuery({
    category: poolCategory === "ALL" ? undefined : poolCategory,
    search: poolSearch || undefined,
    page: poolPage,
    limit: 12,
  });

  const poolArticles = poolData?.data?.articles || [];
  const poolPagination = poolData?.data?.pagination || { total: 0, totalPages: 1 };

  // Page selection
  const [selectedPageNum, setSelectedPageNum] = useState(1);

  // Mutations
  const [addPage, { isLoading: isAddingPage }] = useAddNewspaperPageMutation();
  const [deletePage, { isLoading: isDeletingPage }] = useDeleteNewspaperPageMutation();
  const [addArticleToPage, { isLoading: isPlacingArticle }] = useAddArticleToNewspaperPageMutation();
  const [removePlacement, { isLoading: isRemovingPlacement }] = useRemoveNewspaperPlacementMutation();
  const [movePlacement] = useMoveNewspaperPlacementMutation();
  const [updatePlacement] = useUpdateNewspaperPlacementMutation();
  const [autoLayoutPage, { isLoading: isAutoLayoutingPage }] = useAutoLayoutNewspaperPageMutation();
  const [autoLayoutEdition, { isLoading: isAutoLayoutingEdition }] = useAutoLayoutNewspaperEditionMutation();

  const [autoLayoutMode, setAutoLayoutMode] = useState("EDITORIAL_PRIORITY");
  const [layoutNotice, setLayoutNotice] = useState(null);

  const activePage = edition?.pages?.find((p) => p.pageNumber === Number(selectedPageNum)) || edition?.pages?.[0];
  const activePlacements = activePage?.placements || [];

  const handleAddPage = async () => {
    const nextNum = (edition?.pages?.length || 0) + 1;
    const name = prompt(`Enter section name for Page ${nextNum}:`, `Section ${nextNum}`);
    if (name) {
      try {
        await addPage({ editionId, sectionName: name }).unwrap();
        setSelectedPageNum(nextNum);
      } catch (err) {
        alert(err?.data?.message || err?.message || "Failed to add page");
      }
    }
  };

  const handleDeletePage = async (pageNumber) => {
    if (edition?.pages?.length <= 1) {
      alert("An edition must have at least one page.");
      return;
    }
    if (confirm(`Are you sure you want to delete Page ${pageNumber}? All placed articles on this page will be removed.`)) {
      try {
        await deletePage({ editionId, pageNumber }).unwrap();
        setSelectedPageNum(1);
      } catch (err) {
        alert(err?.data?.message || err?.message || "Failed to delete page");
      }
    }
  };

  const handleAssignArticle = async (article) => {
    try {
      await addArticleToPage({
        editionId,
        pageNumber: activePage.pageNumber,
        articleId: article._id,
        columnSpan: Number(placementColSpan),
        editorialPriority: placementPriority,
        headlineOverride: article.title,
        bodyOverride: article.description,
        bylineOverride: article.author || "विशेष संवाददाता",
      }).unwrap();
      setSelectedArticleForPlacement(null);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to assign article to page");
    }
  };

  const handleRemovePlacement = async (placementId, headline) => {
    if (confirm(`Remove "${headline}" from Page ${activePage.pageNumber}? (The original article in Newsroom remains safe)`)) {
      try {
        await removePlacement({
          editionId,
          pageNumber: activePage.pageNumber,
          placementId,
        }).unwrap();
      } catch (err) {
        alert(err?.data?.message || err?.message || "Failed to remove placement");
      }
    }
  };

  const handleToggleLock = async (placement) => {
    try {
      await updatePlacement({
        editionId,
        pageNumber: activePage.pageNumber,
        placementId: placement.placementId,
        locked: !placement.locked,
      }).unwrap();
    } catch (err) {
      alert("Failed to toggle lock status");
    }
  };

  const handleAutoLayoutPage = async () => {
    try {
      const res = await autoLayoutPage({
        editionId,
        pageNumber: activePage.pageNumber,
        mode: autoLayoutMode,
      }).unwrap();
      const placed = res.data.placedPlacements?.length || 0;
      const overflow = res.data.overflowPlacements?.length || 0;
      const occ = res.data.pageOccupancyPercent || 0;
      setLayoutNotice({
        type: "success",
        msg: `Page ${activePage.pageNumber} auto-composed with 12-col grid (${placed} placed, ${overflow} overflowed, ${occ}% space occupied).`,
      });
      setTimeout(() => setLayoutNotice(null), 6000);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to auto-compose page");
    }
  };

  const handleAutoLayoutEdition = async () => {
    try {
      const res = await autoLayoutEdition({
        editionId,
        mode: autoLayoutMode,
      }).unwrap();
      const pages = res.data.pageResults || [];
      const totalPlaced = pages.reduce((s, p) => s + p.placedCount, 0);
      const totalOverflow = res.data.unplacedOverflow?.length || 0;
      setLayoutNotice({
        type: "success",
        msg: `All ${pages.length} pages auto-composed (${totalPlaced} total stories placed, ${totalOverflow} overflow).`,
      });
      setTimeout(() => setLayoutNotice(null), 6000);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to auto-compose edition");
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case "LEAD":
        return <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">LEAD STORY</span>;
      case "BREAKING":
        return <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-red-600 text-white animate-pulse">BREAKING</span>;
      case "HIGH":
        return <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">HIGH</span>;
      case "BRIEF":
        return <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">BRIEF</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-zinc-500/20 text-zinc-400 border border-zinc-500/30">NORMAL</span>;
    }
  };

  if (isEditionLoading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-96 text-xs text-[#AAA5A0]">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF5A36] mr-2" />
          Loading Edition Details...
        </div>
      </AppShell>
    );
  }

  if (!edition) {
    return (
      <AppShell>
        <div className="p-8 text-center text-xs text-rose-400">
          Edition not found or has been deleted.
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6 pb-12">
        {/* Navigation & Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#3B3B3F] pb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/newspaper/editions"
              className="p-2 rounded-xl bg-[#202124] border border-[#3B3B3F] text-[#AAA5A0] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono font-bold text-[#AAA5A0] bg-black/40 px-2 py-0.5 rounded border border-white/5">
                  {edition.editionNumber}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {edition.status}
                </span>
              </div>
              <h1 className="text-xl font-extrabold text-[#F7F4EF]">{edition.editionTitle}</h1>
              <p className="text-xs text-[#AAA5A0]">
                {edition.publicationName} · {edition.pageSettings?.pageSize} ({edition.pageSettings?.widthMm} × {edition.pageSettings?.heightMm} mm) · 12-Column Grid
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={`/newspaper/epaper/${editionId}`}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#26272B] hover:bg-[#323338] text-white border border-[#3B3B3F] hover:border-white/30 flex items-center gap-2 transition-all"
            >
              <BookOpen className="w-4 h-4 text-[#FF5A36]" />
              <span>Read E-Paper</span>
            </Link>

            <button
              onClick={() => downloadNewspaperPdf(getEditionPdfUrl(editionId), `edition_${editionId}.pdf`)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#26272B] hover:bg-[#323338] text-emerald-400 border border-[#3B3B3F] hover:border-emerald-500/40 flex items-center gap-2 transition-all cursor-pointer"
              title="Download Full Print-Ready PDF"
            >
              <Printer className="w-4 h-4" />
              <span>Export PDF</span>
            </button>

            <button
              onClick={() => router.push(`/newspaper/edition/${editionId}/editor`)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#FF5A36] to-[#E44825] hover:opacity-90 text-white shadow-lg shadow-[#FF5A36]/20 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Sliders className="w-4 h-4" />
              Open 12-Col Visual Studio
            </button>
          </div>
        </div>

        {/* Layout Notification Toast */}
        {layoutNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              {layoutNotice.msg}
            </span>
            <button
              onClick={() => setLayoutNotice(null)}
              className="text-white/60 hover:text-white text-xs px-2 py-0.5"
            >
              ✕
            </button>
          </div>
        )}

        {/* 12-Column Automatic Layout Engine Controls */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#202124] to-[#18191c] border border-[#3B3B3F] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF5A36]/20 border border-[#FF5A36]/30 flex items-center justify-center text-[#FF5A36]">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-[#F7F4EF] flex items-center gap-2">
                Deterministic 12-Column Layout Engine
                <span className="text-[10px] font-normal text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Node.js Physical Packing
                </span>
              </h2>
              <p className="text-[11px] text-[#AAA5A0]">
                Auto-pack assigned articles into the 12-column grid using physical millimeter typography metrics.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1.5 rounded-xl border border-white/5 text-xs">
              <span className="text-[10px] text-[#AAA5A0] font-bold">MODE:</span>
              <select
                value={autoLayoutMode}
                onChange={(e) => setAutoLayoutMode(e.target.value)}
                className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
              >
                <option value="EDITORIAL_PRIORITY" className="bg-[#202124]">Editorial Priority</option>
                <option value="BALANCED" className="bg-[#202124]">Balanced Layout</option>
                <option value="COMPACT" className="bg-[#202124]">Compact Density</option>
                <option value="IMAGE_FOCUSED" className="bg-[#202124]">Image Focused</option>
              </select>
            </div>

            <button
              onClick={handleAutoLayoutPage}
              disabled={isAutoLayoutingPage || isAutoLayoutingEdition}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FF5A36]/15 hover:bg-[#FF5A36]/25 text-[#FF5A36] border border-[#FF5A36]/30 flex items-center gap-1.5 transition-all"
            >
              {isAutoLayoutingPage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Auto-Compose Page {activePage?.pageNumber}
            </button>

            <button
              onClick={handleAutoLayoutEdition}
              disabled={isAutoLayoutingPage || isAutoLayoutingEdition}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-[#F7F4EF] border border-[#3B3B3F] flex items-center gap-1.5 transition-all"
            >
              {isAutoLayoutingEdition ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Layers className="w-3.5 h-3.5" />}
              Auto-Compose All Pages
            </button>
          </div>
        </div>

        {/* Multi-Page Navigator Tabs */}
        <div className="p-4 rounded-2xl bg-[#202124] border border-[#3B3B3F] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#FF5A36]" />
              Edition Pages ({edition.pages?.length || 0})
            </span>
            <button
              onClick={handleAddPage}
              disabled={isAddingPage}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white/5 hover:bg-white/10 text-[#F7F4EF] border border-[#3B3B3F] flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Page
            </button>
          </div>

          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
            {edition.pages?.map((page) => {
              const isActive = page.pageNumber === Number(selectedPageNum);
              return (
                <button
                  key={page.pageNumber}
                  type="button"
                  onClick={() => setSelectedPageNum(page.pageNumber)}
                  className={`p-3 rounded-xl border text-left min-w-[180px] shrink-0 transition-all flex flex-col justify-between ${
                    isActive
                      ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF] shadow-md shadow-[#FF5A36]/10"
                      : "bg-black/20 border-[#3B3B3F] text-[#AAA5A0] hover:text-white hover:border-[#4B4B4F]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-bold text-xs">Page {page.pageNumber}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/40 text-white/60">
                      {page.placements?.length || 0} stories
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-white/90 line-clamp-1">{page.sectionName}</div>
                  {page.headerSettings?.showMasthead && (
                    <span className="text-[9px] text-[#FF5A36] font-bold mt-1 block">★ Masthead Header</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-Column Split: Active Page Placements (Left 5 Cols) & Article Pool (Right 7 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Placed Articles on Selected Page */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#F7F4EF] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#FF5A36]" />
                  Stories Placed on Page {activePage?.pageNumber}
                </h2>
                <p className="text-[11px] text-[#AAA5A0]">
                  {activePage?.sectionName} ({activePlacements.length} articles assigned)
                </p>
              </div>

              {edition.pages?.length > 1 && (
                <button
                  onClick={() => handleDeletePage(activePage.pageNumber)}
                  disabled={isDeletingPage}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors text-xs"
                  title="Delete Page"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {activePlacements.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#202124] border border-[#3B3B3F] text-center space-y-3">
                <FileText className="w-8 h-8 mx-auto text-[#AAA5A0]/40" />
                <h3 className="text-xs font-bold text-[#F7F4EF]">No Articles Placed on Page {activePage?.pageNumber}</h3>
                <p className="text-[11px] text-[#AAA5A0]">
                  Pick stories from the Article Pool on the right to assign them to this newspaper page.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activePlacements.map((placement, idx) => (
                  <div
                    key={placement.placementId}
                    className="p-4 rounded-2xl bg-[#202124] border border-[#3B3B3F] space-y-2 relative group hover:border-[#FF5A36]/30 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-mono text-white/50 bg-black/40 px-1.5 py-0.5 rounded">
                          Cols {placement.gridPosition?.columnStart}-{placement.gridPosition?.columnStart + placement.gridPosition?.columnSpan - 1} ({placement.gridPosition?.columnSpan} cols)
                        </span>
                        {getPriorityBadge(placement.editorialPriority)}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleLock(placement)}
                          className="p-1 rounded text-white/40 hover:text-white hover:bg-white/5 transition-colors"
                          title={placement.locked ? "Locked in place" : "Unlocked for auto-layout"}
                        >
                          {placement.locked ? (
                            <Lock className="w-3.5 h-3.5 text-amber-400" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5 text-white/40" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePlacement(placement.placementId, placement.editorialSnapshot?.headline)}
                          disabled={isRemovingPlacement}
                          className="p-1 rounded text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Remove from Page"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h4 className="font-bold text-xs text-[#F7F4EF] line-clamp-2 leading-snug">
                      {placement.editorialSnapshot?.headline}
                    </h4>

                    <p className="text-[11px] text-[#AAA5A0] line-clamp-2 leading-relaxed">
                      {placement.editorialSnapshot?.body}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] text-white/40">
                      <span>{placement.editorialSnapshot?.byline || "Reporter"}</span>
                      <span>{placement.editorialSnapshot?.wordCount || 0} words · {placement.gridPosition?.heightMm}mm height</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Live Article Pool Picker */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#F7F4EF] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF5A36]" />
                  Live Newsroom Article Pool ({poolPagination.total} stories)
                </h2>
                <p className="text-[11px] text-[#AAA5A0]">
                  Directly search and assign verified articles to Page {activePage?.pageNumber}
                </p>
              </div>

              {/* Placement settings pill */}
              <div className="flex items-center gap-2 bg-[#202124] p-1.5 rounded-xl border border-[#3B3B3F]">
                <div className="flex items-center gap-1 text-[10px] text-[#AAA5A0]">
                  <span>Span:</span>
                  <select
                    value={placementColSpan}
                    onChange={(e) => setPlacementColSpan(Number(e.target.value))}
                    className="bg-black/40 border border-[#3B3B3F] text-white text-[10px] rounded px-1.5 py-0.5"
                  >
                    <option value={12}>12 Cols (Banner)</option>
                    <option value={8}>8 Cols (Lead)</option>
                    <option value={6}>6 Cols (Half)</option>
                    <option value={4}>4 Cols (Standard)</option>
                    <option value={3}>3 Cols (Quarter)</option>
                    <option value={2}>2 Cols (Brief)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1 text-[10px] text-[#AAA5A0]">
                  <span>Priority:</span>
                  <select
                    value={placementPriority}
                    onChange={(e) => setPlacementPriority(e.target.value)}
                    className="bg-black/40 border border-[#3B3B3F] text-white text-[10px] rounded px-1.5 py-0.5"
                  >
                    <option value="LEAD">LEAD</option>
                    <option value="HIGH">HIGH</option>
                    <option value="NORMAL">NORMAL</option>
                    <option value="BRIEF">BRIEF</option>
                    <option value="BREAKING">BREAKING</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Filter and Search in Article Pool */}
            <div className="p-3 rounded-2xl bg-[#202124] border border-[#3B3B3F] space-y-2">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-[#AAA5A0] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={poolSearch}
                  onChange={(e) => {
                    setPoolSearch(e.target.value);
                    setPoolPage(1);
                  }}
                  placeholder="Search articles in Newsroom database..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] placeholder:text-[#AAA5A0]/60 focus:outline-none focus:border-[#FF5A36]"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin text-[10px]">
                {["ALL", "GENERAL", "POLITICS", "BUSINESS", "SPORTS", "ENTERTAINMENT", "TECHNOLOGY", "LOCAL"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setPoolCategory(cat);
                      setPoolPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition-all ${
                      poolCategory === cat
                        ? "bg-[#FF5A36] text-white"
                        : "bg-black/20 text-[#AAA5A0] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Article Cards Grid */}
            {isPoolLoading ? (
              <div className="p-12 rounded-2xl bg-[#202124] border border-[#3B3B3F] flex items-center justify-center gap-3 text-xs text-[#AAA5A0]">
                <Loader2 className="w-5 h-5 animate-spin text-[#FF5A36]" />
                Searching Article Database...
              </div>
            ) : poolArticles.length === 0 ? (
              <div className="p-12 rounded-2xl bg-[#202124] border border-[#3B3B3F] text-center text-xs text-[#AAA5A0]">
                No articles match your search criteria.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {poolArticles.map((article) => {
                  const isAlreadyPlaced = activePlacements.some((p) => String(p.articleId) === String(article._id));
                  return (
                    <div
                      key={article._id}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                        isAlreadyPlaced
                          ? "bg-[#202124]/50 border-emerald-500/30 opacity-70"
                          : "bg-[#202124] border-[#3B3B3F] hover:border-[#FF5A36]/40"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-2">
                          <span className="text-[9px] font-bold text-[#FF5A36] uppercase bg-[#FF5A36]/10 px-1.5 py-0.5 rounded">
                            {article.category || "GENERAL"}
                          </span>
                          <span className="text-[9px] text-white/40">
                            {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString("hi-IN") : ""}
                          </span>
                        </div>

                        <h4 className="font-bold text-xs text-[#F7F4EF] line-clamp-2 leading-snug mb-1">
                          {article.title}
                        </h4>

                        <p className="text-[11px] text-[#AAA5A0] line-clamp-2 leading-relaxed mb-3">
                          {article.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px]">
                        <span className="text-white/40">{article.wordCount} words</span>
                        {isAlreadyPlaced ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Placed
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isPlacingArticle}
                            onClick={() => handleAssignArticle(article)}
                            className="px-2.5 py-1 rounded-lg bg-[#FF5A36] hover:bg-[#E44825] disabled:opacity-50 text-white font-bold text-[10px] flex items-center gap-1 transition-all active:scale-95"
                          >
                            <Plus className="w-3 h-3" />
                            Assign to Page {activePage?.pageNumber}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {poolPagination.totalPages > 1 && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#202124] border border-[#3B3B3F] text-xs text-[#AAA5A0]">
                <span>Page {poolPage} of {poolPagination.totalPages}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={poolPage <= 1}
                    onClick={() => setPoolPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded bg-black/30 border border-[#3B3B3F] disabled:opacity-30 text-[#F7F4EF]"
                  >
                    Previous
                  </button>
                  <button
                    disabled={poolPage >= poolPagination.totalPages}
                    onClick={() => setPoolPage((p) => p + 1)}
                    className="px-2.5 py-1 rounded bg-black/30 border border-[#3B3B3F] disabled:opacity-30 text-[#F7F4EF]"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
