"use client";

import React, { useState } from "react";
import {
  X,
  LayoutTemplate,
  CheckCircle2,
  Bookmark,
  Sparkles,
  Loader2,
  Grid,
  Layers,
  ArrowRight,
  Plus,
} from "lucide-react";
import {
  useGetNewspaperTemplatesQuery,
  useApplyNewspaperTemplateToPageMutation,
  useSaveNewspaperPageAsTemplateMutation,
} from "@/services/api/endpoints/newspaperApi";

export default function ApplyTemplateModal({
  isOpen,
  onClose,
  editionId,
  activePageNumber,
  onSuccess,
}) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [preserveContent, setPreserveContent] = useState(true);

  // Save As Template Sub-view
  const [isSavingAsTemplate, setIsSavingAsTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateCategory, setNewTemplateCategory] = useState("STANDARD_NEWS");
  const [newTemplateDescription, setNewTemplateDescription] = useState("");

  const { data: templatesData, isLoading } = useGetNewspaperTemplatesQuery(
    selectedCategory === "ALL" ? undefined : { category: selectedCategory }
  );
  const templates = templatesData?.data || [];

  const [applyTemplate, { isLoading: isApplying }] = useApplyNewspaperTemplateToPageMutation();
  const [saveAsTemplate, { isLoading: isSaving }] = useSaveNewspaperPageAsTemplateMutation();

  if (!isOpen) return null;

  const CATEGORIES = [
    { id: "ALL", label: "All Templates" },
    { id: "FRONT_PAGE", label: "Front Page" },
    { id: "EDITORIAL", label: "Editorial & Op-Ed" },
    { id: "BUSINESS", label: "Business & Markets" },
    { id: "SPORTS", label: "Sports" },
  ];

  const handleApply = async () => {
    if (!selectedTemplateId) return;
    try {
      await applyTemplate({
        editionId,
        pageNumber: activePageNumber,
        templateId: selectedTemplateId,
        preserveContent,
      }).unwrap();
      onSuccess("Template blueprint applied to page");
      onClose();
    } catch (err) {
      alert(err?.data?.message || err?.message || "Failed to apply template");
    }
  };

  const handleSavePageAsTemplate = async (e) => {
    e.preventDefault();
    if (!newTemplateName.trim()) return;
    try {
      await saveAsTemplate({
        editionId,
        pageNumber: activePageNumber,
        name: newTemplateName.trim(),
        category: newTemplateCategory,
        description: newTemplateDescription.trim(),
      }).unwrap();
      setIsSavingAsTemplate(false);
      setNewTemplateName("");
      onSuccess("Current page layout saved as reusable template");
    } catch (err) {
      alert("Failed to save template");
    }
  };

  const selectedTemplate = templates.find((t) => t._id === selectedTemplateId) || templates[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
      <div className="w-full max-w-2xl bg-[#1E1E22] border border-[#3B3B3F] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-xs text-[#F7F4EF]">
        {/* Header */}
        <div className="p-4 border-b border-[#3B3B3F] flex items-center justify-between bg-[#1B1B1E]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF5A36]/15 text-[#FF5A36] flex items-center justify-center">
              <LayoutTemplate className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {isSavingAsTemplate ? "Save Page as Blueprint Template" : `Page ${activePageNumber} Blueprints & Templates`}
              </h2>
              <p className="text-[10px] text-[#AAA5A0]">
                {isSavingAsTemplate
                  ? "Save current 12-column layout as a reusable newsroom preset"
                  : "Apply professional pre-engineered 12-column page blueprints"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#AAA5A0] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* View Switcher: Browse Templates vs Save As Template */}
        {isSavingAsTemplate ? (
          <form onSubmit={handleSavePageAsTemplate} className="p-5 space-y-4">
            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Template Name
              </label>
              <input
                type="text"
                required
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                placeholder="e.g. Special Election Front Page (8c + 4c + Strip)"
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF5A36]"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Section Category
              </label>
              <select
                value={newTemplateCategory}
                onChange={(e) => setNewTemplateCategory(e.target.value)}
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl px-3 py-2 text-xs text-white font-bold"
              >
                <option value="FRONT_PAGE">Front Page</option>
                <option value="STANDARD_NEWS">Standard News</option>
                <option value="EDITORIAL">Editorial & Op-Ed</option>
                <option value="BUSINESS">Business & Finance</option>
                <option value="SPORTS">Sports Action</option>
                <option value="LOCAL_NEWS">Local & Metro</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#AAA5A0] uppercase block mb-1">
                Description (Optional)
              </label>
              <textarea
                value={newTemplateDescription}
                onChange={(e) => setNewTemplateDescription(e.target.value)}
                rows={3}
                placeholder="Describe layout composition, anchor placement, and recommended content..."
                className="w-full bg-[#141416] border border-[#3B3B3F] rounded-xl p-2.5 text-xs text-white resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#3B3B3F]">
              <button
                type="button"
                onClick={() => setIsSavingAsTemplate(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-[#AAA5A0]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF5A36] text-white hover:opacity-90 flex items-center gap-1.5 shadow-md shadow-[#FF5A36]/20"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bookmark className="w-3.5 h-3.5" />}
                Save Template
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Category Filter Tabs */}
            <div className="flex border-b border-[#3B3B3F] bg-[#18191B] text-[11px] font-bold px-4 pt-1 gap-2 overflow-x-auto scrollbar-none">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`py-2 px-3 border-b-2 transition-colors whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? "border-[#FF5A36] text-[#FF5A36] bg-[#FF5A36]/5"
                      : "border-transparent text-[#AAA5A0] hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Template List & Mini Preview */}
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto scrollbar-thin">
              {isLoading ? (
                <div className="col-span-2 py-12 text-center text-xs text-[#AAA5A0]">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#FF5A36]" />
                  Loading Blueprints...
                </div>
              ) : templates.length === 0 ? (
                <div className="col-span-2 py-12 text-center text-xs text-[#AAA5A0]">
                  No templates found in this category
                </div>
              ) : (
                templates.map((tmpl) => {
                  const isSelected = (selectedTemplateId || templates[0]?._id) === tmpl._id;
                  return (
                    <div
                      key={tmpl._id}
                      onClick={() => setSelectedTemplateId(tmpl._id)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? "bg-[#FF5A36]/10 border-[#FF5A36] shadow-md shadow-[#FF5A36]/10"
                          : "bg-black/30 border-[#3B3B3F] hover:border-white/20 hover:bg-black/40"
                      }`}
                    >
                      <div className="space-y-1 mb-3">
                        <div className="flex items-center justify-between text-[10px] text-[#AAA5A0]">
                          <span className="font-bold text-[#FF5A36] uppercase">{tmpl.category}</span>
                          <span className="font-mono">{tmpl.slots?.length || 0} slots</span>
                        </div>
                        <h4 className="font-bold text-xs text-[#F7F4EF] leading-snug line-clamp-1">
                          {tmpl.name}
                        </h4>
                        <p className="text-[10px] text-white/60 line-clamp-2">
                          {tmpl.description}
                        </p>
                      </div>

                      {/* Mini 12-Column Slot Diagram */}
                      <div className="h-10 bg-[#141416] p-1 rounded-lg border border-white/5 grid grid-cols-12 gap-0.5 relative">
                        {tmpl.slots?.map((slot, idx) => (
                          <div
                            key={idx}
                            style={{
                              gridColumn: `${slot.columnStart} / span ${slot.columnSpan}`,
                            }}
                            className={`h-full rounded-[2px] text-[8px] font-mono font-bold flex items-center justify-center ${
                              slot.suggestedPriority === "LEAD"
                                ? "bg-rose-500/40 text-rose-300 border border-rose-500/50"
                                : slot.isAdvertisement
                                ? "bg-amber-500/30 text-amber-300 border border-amber-500/40"
                                : "bg-cyan-500/25 text-cyan-300 border border-cyan-500/30"
                            }`}
                            title={`${slot.label || "Slot"} (${slot.columnSpan}c)`}
                          >
                            {slot.columnSpan}c
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#3B3B3F] bg-[#1B1B1E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsSavingAsTemplate(true)}
                className="text-[11px] font-bold text-[#AAA5A0] hover:text-[#FF5A36] flex items-center gap-1.5 transition-colors"
              >
                <Bookmark className="w-3.5 h-3.5" />
                Save Current Page as New Template
              </button>

              <div className="flex items-center gap-2">
                <label className="hidden sm:flex items-center gap-1.5 cursor-pointer mr-2 text-[11px] text-[#AAA5A0]">
                  <input
                    type="checkbox"
                    checked={preserveContent}
                    onChange={(e) => setPreserveContent(e.target.checked)}
                    className="accent-[#FF5A36] w-3.5 h-3.5"
                  />
                  <span>Preserve current text</span>
                </label>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-[#AAA5A0] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={isApplying || !selectedTemplate}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#FF5A36] to-[#E44825] text-white hover:opacity-90 flex items-center gap-1.5 shadow-md shadow-[#FF5A36]/20 transition-all"
                >
                  {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Apply Blueprint to Page {activePageNumber}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
