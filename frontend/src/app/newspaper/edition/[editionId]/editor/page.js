"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  useGetNewspaperEditionByIdQuery,
  useUpdateNewspaperPlacementMutation,
  useRemoveNewspaperPlacementMutation,
  useAutoLayoutNewspaperPageMutation,
  useAddNewspaperPageMutation,
  useDeleteNewspaperPageMutation,
  useReorderNewspaperPagesMutation,
  useUpdateNewspaperPageSettingsMutation,
  useAddNewspaperAdvertisementMutation,
  useAddNewspaperGraphicWidgetMutation,
  useGetArticlePoolQuery,
  useAddArticleToNewspaperPageMutation,
} from "@/services/api/endpoints/newspaperApi";
import EditorToolbar from "@/components/newspaper-editor/EditorToolbar";
import NewspaperCanvas from "@/components/newspaper-editor/NewspaperCanvas";
import ArticleInspector from "@/components/newspaper-editor/ArticleInspector";
import PageSettingsModal from "@/components/newspaper-editor/PageSettingsModal";
import AddElementModal from "@/components/newspaper-editor/AddElementModal";
import ApplyTemplateModal from "@/components/newspaper-editor/ApplyTemplateModal";
import {
  Loader2,
  FileText,
  Plus,
  Search,
  Sparkles,
  Layers,
  ChevronLeft,
  ChevronRight,
  Sliders,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

export default function NewspaperVisualEditorPage() {
  const { editionId } = useParams();
  const router = useRouter();

  // Queries
  const {
    data: editionData,
    isLoading: isEditionLoading,
    refetch: refetchEdition,
  } = useGetNewspaperEditionByIdQuery(editionId);
  const edition = editionData?.data || null;

  // Active state
  const [activePageNumber, setActivePageNumber] = useState(1);
  const [selectedPlacementId, setSelectedPlacementId] = useState(null);
  const [zoom, setZoom] = useState(0.85);
  const [showGrid, setShowGrid] = useState(true);
  const [showGuidelines, setShowGuidelines] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [autoLayoutMode, setAutoLayoutMode] = useState("EDITORIAL_PRIORITY");

  // Modal states
  const [isPageSettingsModalOpen, setIsPageSettingsModalOpen] = useState(false);
  const [isAddElementModalOpen, setIsAddElementModalOpen] = useState(false);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);

  // Left Drawer: Unplaced Story Pool
  const [isStoryPoolOpen, setIsStoryPoolOpen] = useState(false);
  const [poolSearch, setPoolSearch] = useState("");
  const { data: poolData, isLoading: isPoolLoading } = useGetArticlePoolQuery({
    search: poolSearch || undefined,
    limit: 15,
  });
  const poolArticles = poolData?.data?.articles || [];

  // Notifications
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Mutations
  const [updatePlacement, { isLoading: isUpdatingPlacement }] = useUpdateNewspaperPlacementMutation();
  const [removePlacement] = useRemoveNewspaperPlacementMutation();
  const [autoLayoutPage, { isLoading: isAutoLayouting }] = useAutoLayoutNewspaperPageMutation();
  const [addPage, { isLoading: isAddingPage }] = useAddNewspaperPageMutation();
  const [addArticleToPage, { isLoading: isPlacingArticle }] = useAddArticleToNewspaperPageMutation();
  const [updatePageSettings, { isLoading: isUpdatingPageSettings }] = useUpdateNewspaperPageSettingsMutation();
  const [reorderPages] = useReorderNewspaperPagesMutation();
  const [deletePage] = useDeleteNewspaperPageMutation();
  const [addAdvertisement, { isLoading: isAddingAd }] = useAddNewspaperAdvertisementMutation();
  const [addGraphicWidget, { isLoading: isAddingWidget }] = useAddNewspaperGraphicWidgetMutation();

  const activePage = edition?.pages?.find((p) => p.pageNumber === Number(activePageNumber)) || edition?.pages?.[0];
  const selectedPlacement = activePage?.placements?.find((p) => p.placementId === selectedPlacementId) || null;

  // Handle Drag / Resize End -> Immediately persist to backend
  const handlePlacementDragEnd = async (placementId, newGridPosition) => {
    try {
      await updatePlacement({
        editionId,
        pageNumber: activePageNumber,
        placementId,
        gridPosition: newGridPosition,
      }).unwrap();
      showToast(`Position updated: Col ${newGridPosition.columnStart}, Span ${newGridPosition.columnSpan}`);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to update placement position");
    }
  };

  // Handle Full Placement Properties Update from Inspector
  const handleUpdatePlacementFromInspector = async (updateData) => {
    if (!selectedPlacementId) return;
    try {
      await updatePlacement({
        editionId,
        pageNumber: activePageNumber,
        placementId: selectedPlacementId,
        ...updateData,
      }).unwrap();
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to save placement settings");
    }
  };

  // Handle Removal
  const handleRemovePlacement = async (placementId, headline) => {
    if (confirm(`Remove "${headline}" from Page ${activePageNumber}? (Wire article remains safe in newsroom)`)) {
      try {
        await removePlacement({
          editionId,
          pageNumber: activePageNumber,
          placementId,
        }).unwrap();
        setSelectedPlacementId(null);
        showToast("Article removed from page");
      } catch (err) {
        alert(err?.data?.message || err?.message || "Failed to remove article");
      }
    }
  };

  // Handle Auto-Layout on Active Page
  const handleAutoLayout = async () => {
    try {
      const res = await autoLayoutPage({
        editionId,
        pageNumber: activePageNumber,
        mode: autoLayoutMode,
      }).unwrap();
      const placed = res.data.placedPlacements?.length || 0;
      const overflow = res.data.overflowPlacements?.length || 0;
      const occupancy = res.data.pageOccupancyPercent || 0;
      showToast(`Auto-composed Page ${activePageNumber} (${placed} placed, ${overflow} overflow, ${occupancy}% capacity)`);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to auto-compose page");
    }
  };

  // Handle Add New Page
  const handleAddPage = async () => {
    const nextNum = (edition?.pages?.length || 0) + 1;
    const name = prompt(`Enter section name for Page ${nextNum}:`, `Page ${nextNum} Section`);
    if (name) {
      try {
        await addPage({ editionId, sectionName: name }).unwrap();
        setActivePageNumber(nextNum);
        showToast(`Page ${nextNum} created`);
      } catch (err) {
        alert("Failed to add page");
      }
    }
  };

  // Handle Adding Story from Drawer to Active Page
  const handleAddStoryToPage = async (article) => {
    try {
      await addArticleToPage({
        editionId,
        pageNumber: activePageNumber,
        articleId: article._id,
        columnSpan: 4,
        editorialPriority: "NORMAL",
        headlineOverride: article.title,
        bodyOverride: article.description,
        bylineOverride: article.author || "विशेष संवाददाता",
      }).unwrap();
      showToast(`"${article.title.slice(0, 30)}..." placed on Page ${activePageNumber}`);
      setIsStoryPoolOpen(false);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to place story");
    }
  };

  // Handle Page Settings Update
  const handleUpdatePageSettings = async (settingsData) => {
    try {
      await updatePageSettings({
        editionId,
        pageNumber: activePageNumber,
        ...settingsData,
      }).unwrap();
      setIsPageSettingsModalOpen(false);
      showToast(`Page ${activePageNumber} settings saved`);
    } catch (err) {
      alert("Failed to update page settings");
    }
  };

  // Handle Page Reordering
  const handleReorderPages = async (pageOrder) => {
    try {
      await reorderPages({
        editionId,
        pageOrder,
      }).unwrap();
      showToast("Pages reordered successfully");
    } catch (err) {
      alert("Failed to reorder pages");
    }
  };

  // Handle Delete Page
  const handleDeletePage = async (pageNumber) => {
    if (edition?.pages?.length <= 1) {
      alert("An edition must have at least one page.");
      return;
    }
    if (confirm(`Are you sure you want to delete Page ${pageNumber}? All articles on this page will be removed.`)) {
      try {
        await deletePage({ editionId, pageNumber }).unwrap();
        setActivePageNumber(1);
        setIsPageSettingsModalOpen(false);
        showToast(`Page ${pageNumber} deleted`);
      } catch (err) {
        alert("Failed to delete page");
      }
    }
  };

  // Handle Adding Advertisement
  const handleAddAdvertisement = async (adData) => {
    try {
      await addAdvertisement({
        editionId,
        pageNumber: activePageNumber,
        ...adData,
      }).unwrap();
      setIsAddElementModalOpen(false);
      showToast(`Advertisement for "${adData.client}" placed on Page ${activePageNumber}`);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to add advertisement");
    }
  };

  // Handle Adding Graphic Widget
  const handleAddGraphicWidget = async (widgetData) => {
    try {
      await addGraphicWidget({
        editionId,
        pageNumber: activePageNumber,
        ...widgetData,
      }).unwrap();
      setIsAddElementModalOpen(false);
      showToast(`Widget "${widgetData.title}" placed on Page ${activePageNumber}`);
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to add graphic widget");
    }
  };

  if (isEditionLoading) {
    return (
      <div className="h-screen w-screen bg-[#171719] flex items-center justify-center text-xs text-[#AAA5A0]">
        <Loader2 className="w-6 h-6 animate-spin text-[#FF5A36] mr-2" />
        Loading 12-Column Newspaper Studio...
      </div>
    );
  }

  if (!edition) {
    return (
      <div className="h-screen w-screen bg-[#171719] flex flex-col items-center justify-center text-xs text-[#AAA5A0] space-y-4">
        <p className="text-rose-400 font-bold">Newspaper edition not found.</p>
        <Link
          href="/newspaper/editions"
          className="px-4 py-2 rounded-xl bg-[#202124] border border-[#3B3B3F] text-white hover:bg-white/5"
        >
          Return to Editions
        </Link>
      </div>
    );
  }

  return (
    <div
      style={{ backgroundColor: "#171719", color: "#F7F4EF" }}
      className="h-screen w-screen flex flex-col overflow-hidden"
    >
      {/* Top Application Toolbar */}
      <EditorToolbar
        edition={edition}
        activePageNumber={activePageNumber}
        setActivePageNumber={setActivePageNumber}
        zoom={zoom}
        setZoom={setZoom}
        showGrid={showGrid}
        setShowGrid={setShowGrid}
        showGuidelines={showGuidelines}
        setShowGuidelines={setShowGuidelines}
        isPreviewMode={isPreviewMode}
        setIsPreviewMode={setIsPreviewMode}
        onAutoLayout={handleAutoLayout}
        isAutoLayouting={isAutoLayouting}
        onAddPage={handleAddPage}
        autoLayoutMode={autoLayoutMode}
        setAutoLayoutMode={setAutoLayoutMode}
        onOpenPageSettings={() => setIsPageSettingsModalOpen(true)}
        onOpenAddElement={() => setIsAddElementModalOpen(true)}
        onOpenTemplates={() => setIsTemplatesModalOpen(true)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#202124] border border-emerald-500/30 text-emerald-300 text-xs shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Main Workspace: Left Story Pool Drawer + Center Canvas Viewport + Right Inspector */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Toggle Story Pool Drawer Button (Floating Left) */}
        {!isPreviewMode && (
          <button
            onClick={() => setIsStoryPoolOpen(!isStoryPoolOpen)}
            className={`absolute top-4 left-4 z-20 px-3 py-2 rounded-xl text-xs font-bold border shadow-xl flex items-center gap-2 transition-all ${
              isStoryPoolOpen
                ? "bg-[#FF5A36] text-white border-[#FF5A36]"
                : "bg-[#202124]/90 backdrop-blur-md text-[#AAA5A0] hover:text-white border-[#3B3B3F]"
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Story Pool ({poolArticles.length})</span>
          </button>
        )}

        {/* Story Pool Drawer */}
        {isStoryPoolOpen && !isPreviewMode && (
          <aside className="absolute top-16 left-4 bottom-4 w-80 bg-[#1E1E22] border border-[#3B3B3F] rounded-2xl shadow-2xl z-30 flex flex-col overflow-hidden animate-in fade-in slide-in-from-left-2 duration-150">
            <div className="p-3.5 border-b border-[#3B3B3F] flex items-center justify-between bg-[#1B1B1E]">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#FF5A36]" />
                <h3 className="text-xs font-bold text-white">Live News Article Pool</h3>
              </div>
              <button
                onClick={() => setIsStoryPoolOpen(false)}
                className="p-1 rounded-lg text-[#AAA5A0] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search */}
            <div className="p-3 border-b border-[#3B3B3F]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#AAA5A0]" />
                <input
                  type="text"
                  value={poolSearch}
                  onChange={(e) => setPoolSearch(e.target.value)}
                  placeholder="Search 660+ wire articles..."
                  className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                />
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-thin">
              {isPoolLoading ? (
                <div className="py-8 text-center text-xs text-[#AAA5A0]">
                  <Loader2 className="w-4 h-4 animate-spin mx-auto mb-1 text-[#FF5A36]" />
                  Loading Wire Articles...
                </div>
              ) : poolArticles.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#AAA5A0]">No articles found</div>
              ) : (
                poolArticles.map((article) => (
                  <div
                    key={article._id}
                    className="p-3 rounded-xl bg-black/30 border border-[#3B3B3F] hover:border-[#FF5A36]/50 transition-all space-y-2 group"
                  >
                    <div className="flex items-center justify-between text-[10px] text-[#AAA5A0]">
                      <span className="font-bold text-[#FF5A36] uppercase">{article.category || "GENERAL"}</span>
                      <span>{article.wordCount} words</span>
                    </div>
                    <h4 className="text-xs font-bold text-[#F7F4EF] line-clamp-2 leading-tight">
                      {article.title}
                    </h4>
                    <button
                      onClick={() => handleAddStoryToPage(article)}
                      disabled={isPlacingArticle}
                      className="w-full py-1.5 rounded-lg text-[11px] font-bold bg-[#FF5A36]/15 hover:bg-[#FF5A36] text-[#FF5A36] hover:text-white border border-[#FF5A36]/30 flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Place on Page {activePageNumber}
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}

        {/* Center: 12-Column Newspaper Canvas */}
        <NewspaperCanvas
          edition={edition}
          activePageNumber={activePageNumber}
          selectedPlacementId={selectedPlacementId}
          onSelectPlacement={setSelectedPlacementId}
          onPlacementDragEnd={handlePlacementDragEnd}
          zoom={zoom}
          showGrid={showGrid}
          showGuidelines={showGuidelines}
          isPreviewMode={isPreviewMode}
        />

        {/* Right: Article Inspector Drawer */}
        {selectedPlacement && !isPreviewMode && (
          <ArticleInspector
            placement={selectedPlacement}
            onUpdatePlacement={handleUpdatePlacementFromInspector}
            onRemovePlacement={handleRemovePlacement}
            onClose={() => setSelectedPlacementId(null)}
            totalPages={edition.pages?.length || 4}
            columnWidthMm={edition.gridConfig?.columnWidthMm || 43.6}
            gutterMm={edition.gridConfig?.columnGutterMm || 4.5}
          />
        )}
      </div>

      {/* Page Section Settings & Running Headers Modal */}
      <PageSettingsModal
        isOpen={isPageSettingsModalOpen}
        onClose={() => setIsPageSettingsModalOpen(false)}
        page={activePage}
        totalPages={edition.pages?.length || 1}
        onUpdateSettings={handleUpdatePageSettings}
        onReorderPages={handleReorderPages}
        onDeletePage={handleDeletePage}
        isUpdating={isUpdatingPageSettings}
      />

      {/* Insert Advertisement or Graphic Widget Modal */}
      <AddElementModal
        isOpen={isAddElementModalOpen}
        onClose={() => setIsAddElementModalOpen(false)}
        activePageNumber={activePageNumber}
        onAddAdvertisement={handleAddAdvertisement}
        onAddGraphicWidget={handleAddGraphicWidget}
        isSubmitting={isAddingAd || isAddingWidget}
      />

      {/* 12-Column Blueprint / Template Modal */}
      <ApplyTemplateModal
        isOpen={isTemplatesModalOpen}
        onClose={() => setIsTemplatesModalOpen(false)}
        editionId={editionId}
        activePageNumber={activePageNumber}
        onSuccess={(msg) => showToast(msg)}
      />
    </div>
  );
}
