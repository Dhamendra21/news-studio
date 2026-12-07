"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  useGetContentPackageByIdQuery,
  useUpdateContentPackageMutation,
  useRegeneratePackageSceneMutation,
  useRestorePackageVersionMutation,
  useSubmitForApprovalMutation,
} from "@/services/api/endpoints/contentEngineApi";
import {
  ArrowLeft,
  Sparkles,
  Save,
  CheckCircle2,
  Clock,
  Layers,
  RefreshCw,
  Copy,
  Download,
  AlertCircle,
  Eye,
  Sliders,
  Send,
  History,
  FileText,
  Video,
} from "lucide-react";

export default function ScriptEditorStudioPage({ params }) {
  const unwrappedParams = use(params);
  const packageId = unwrappedParams.id;

  const {
    data: pkgData,
    isLoading: isPkgLoading,
    refetch,
  } = useGetContentPackageByIdQuery(packageId, { skip: !packageId });

  const [updatePackageTrigger, { isLoading: isUpdating }] = useUpdateContentPackageMutation();
  const [regenerateSceneTrigger, { isLoading: isRegenerating }] = useRegeneratePackageSceneMutation();
  const [restoreVersionTrigger, { isLoading: isRestoring }] = useRestorePackageVersionMutation();
  const [submitForApprovalTrigger, { isLoading: isSubmitting }] = useSubmitForApprovalMutation();

  const pkg = pkgData?.data;

  // Local editable state
  const [selectedTitle, setSelectedTitle] = useState("");
  const [scenes, setScenes] = useState([]);
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [activeTab, setActiveTab] = useState("scenes"); // 'scenes' | 'metadata' | 'history'
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [regenInstructions, setRegenInstructions] = useState("");
  const [statusNotice, setStatusNotice] = useState("");

  useEffect(() => {
    if (pkg) {
      setSelectedTitle(pkg.selectedTitle || "");
      setScenes(pkg.scenes || []);
      setDescription(pkg.description || "");
      setTags(Array.isArray(pkg.tags) ? pkg.tags.join(", ") : "");
      setHashtags(Array.isArray(pkg.hashtags) ? pkg.hashtags.join(" ") : "");
    }
  }, [pkg]);

  const handleSaveDraft = async () => {
    try {
      await updatePackageTrigger({
        id: packageId,
        selectedTitle,
        scenes,
        description,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        hashtags: hashtags.split(" ").map((h) => h.trim()).filter(Boolean),
        changeSummary: "Manual edits in Studio",
      }).unwrap();

      setStatusNotice("All changes saved successfully.");
      setTimeout(() => setStatusNotice(""), 3000);
      refetch();
    } catch (err) {
      alert(`Save failed: ${err?.data?.message || err.message}`);
    }
  };

  const handleSceneChange = (index, field, value) => {
    const updated = [...scenes];
    updated[index] = { ...updated[index], [field]: value };
    setScenes(updated);
  };

  const handleRegenerateScene = async (sceneNumber) => {
    try {
      await regenerateSceneTrigger({
        packageId,
        sceneNumber,
        instructions: regenInstructions || "Make it punchier and tighter for viewer engagement",
      }).unwrap();
      setRegenInstructions("");
      refetch();
    } catch (err) {
      alert(`Regeneration failed: ${err?.data?.message || err.message}`);
    }
  };

  const handleRestoreVersion = async (v) => {
    if (!confirm(`Restore to version ${v}? Current work will be snapshotted.`)) return;
    try {
      await restoreVersionTrigger({ packageId, version: v }).unwrap();
      refetch();
    } catch (err) {
      alert(`Restore failed: ${err?.data?.message || err.message}`);
    }
  };

  const handleSubmitForApproval = async () => {
    if (!confirm("Submit this package for editorial verification and sign-off?")) return;
    try {
      await submitForApprovalTrigger(packageId).unwrap();
      alert("Submitted to Editorial Review queue!");
      refetch();
    } catch (err) {
      alert(`Submission failed: ${err?.data?.message || err.message}`);
    }
  };

  const downloadExport = (format) => {
    window.open(`http://localhost:5000/api/v1/content-export/${packageId}?format=${format}`, "_blank");
  };

  if (isPkgLoading) {
    return (
      <AppShell>
        <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
          <RefreshCw className="w-8 h-8 animate-spin text-[#FF5A36] mx-auto mb-3" />
          <p className="text-sm text-[#A0A0A5]">Loading package into Editing Studio...</p>
        </div>
      </AppShell>
    );
  }

  if (!pkg) {
    return (
      <AppShell>
        <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-white">Content package not found</h2>
          <Link href="/studio" className="mt-3 inline-block text-xs text-[#FF5A36] hover:underline">
            Return to Studio
          </Link>
        </div>
      </AppShell>
    );
  }

  const isShorts = pkg.format === "SHORTS";
  const isHindi = pkg.language === "HINDI";
  const activeScene = scenes[selectedSceneIndex] || scenes[0];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#2A2B2E]">
          <div className="flex items-center gap-3">
            <Link
              href="/studio"
              className="p-2 rounded-lg bg-[#1E1F23] hover:bg-[#2A2B2E] text-[#C0C0C5] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    isShorts
                      ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                      : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                  }`}
                >
                  {pkg.format} ({pkg.durationTarget})
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#24252A] text-[#C0C0C5] border border-[#3A3B40]">
                  {isHindi ? "हिन्दी (Devanagari)" : "Hinglish (Roman)"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    pkg.status === "APPROVED"
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : pkg.status === "UNDER_REVIEW"
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      : "bg-[#24252A] text-[#A0A0A5] border border-[#3A3B40]"
                  }`}
                >
                  {pkg.status}
                </span>
                <span className="text-xs text-[#8E8F95]">v{pkg.version}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {statusNotice && (
              <span className="text-xs text-emerald-400 mr-2 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{statusNotice}</span>
              </span>
            )}

            <button
              onClick={handleSaveDraft}
              disabled={isUpdating}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#24252A] hover:bg-[#2F3036] border border-[#3A3B40] text-xs font-medium text-white transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-[#FF5A36]" />
              <span>{isUpdating ? "Saving..." : "Save Draft"}</span>
            </button>

            {/* Export Dropdown / buttons */}
            <div className="flex items-center bg-[#24252A] rounded-lg border border-[#3A3B40] p-0.5">
              <button
                onClick={() => downloadExport("txt")}
                className="px-2.5 py-1.5 text-xs text-[#C0C0C5] hover:text-white transition-colors"
                title="Export as Voiceover Teleprompter TXT"
              >
                TXT
              </button>
              <span className="text-[#3A3B40]">|</span>
              <button
                onClick={() => downloadExport("md")}
                className="px-2.5 py-1.5 text-xs text-[#C0C0C5] hover:text-white transition-colors"
                title="Export as Markdown"
              >
                MD
              </button>
              <span className="text-[#3A3B40]">|</span>
              <button
                onClick={() => downloadExport("json")}
                className="px-2.5 py-1.5 text-xs text-[#C0C0C5] hover:text-white transition-colors"
                title="Export full JSON payload"
              >
                JSON
              </button>
            </div>

            {pkg.status !== "APPROVED" && (
              <button
                onClick={handleSubmitForApproval}
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF5A36] hover:bg-[#E04E2E] text-xs font-semibold text-white transition-colors shadow-lg shadow-[#FF5A36]/20"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit for Approval</span>
              </button>
            )}
          </div>
        </div>

        {/* Selected Title & Title Options Switcher */}
        <div className="p-4 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-3">
          <label className="block text-xs font-semibold text-[#8E8F95] uppercase tracking-wider">
            Broadcast Headline (Non-Clickbait Verified)
          </label>
          <input
            type="text"
            value={selectedTitle}
            onChange={(e) => setSelectedTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-sm text-white font-medium focus:outline-none focus:border-[#FF5A36]"
          />

          {pkg.titleOptions?.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-[#8E8F95]">Alternate Tested Titles:</span>
              {pkg.titleOptions.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedTitle(opt)}
                  className={`text-xs px-2.5 py-1 rounded-md border text-left transition-colors ${
                    selectedTitle === opt
                      ? "border-[#FF5A36] bg-[#FF5A36]/10 text-white"
                      : "border-[#2A2B2E] bg-[#24252A] text-[#A0A0A5] hover:border-[#3A3B40]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Studio Subtabs */}
        <div className="flex items-center gap-2 border-b border-[#2A2B2E] pb-2">
          <button
            onClick={() => setActiveTab("scenes")}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "scenes"
                ? "bg-[#FF5A36] text-white"
                : "text-[#8E8F95] hover:text-white"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Scene Timeline ({scenes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("metadata")}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "metadata"
                ? "bg-[#FF5A36] text-white"
                : "text-[#8E8F95] hover:text-white"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>YouTube Packaging & SEO</span>
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "history"
                ? "bg-[#FF5A36] text-white"
                : "text-[#8E8F95] hover:text-white"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Version History ({pkg.versionHistory?.length || 0})</span>
          </button>
        </div>

        {/* Tab 1: Scene Timeline Editor */}
        {activeTab === "scenes" && (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Left: Scenes Overview List (w-full lg:w-80 lg:flex-shrink-0) */}
            <div className="w-full lg:w-80 lg:flex-shrink-0 space-y-2">
              <div className="text-xs font-semibold text-[#8E8F95] uppercase tracking-wider mb-2">
                Scenes Breakdown ({scenes.length})
              </div>
              <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                {scenes.map((scene, idx) => {
                  const isCurrent = idx === selectedSceneIndex;
                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedSceneIndex(idx)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isCurrent
                          ? "border-[#FF5A36] bg-[#FF5A36]/5 ring-1 ring-[#FF5A36]"
                          : "border-[#2A2B2E] bg-[#1A1B1E] hover:border-[#3A3B40]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-white">
                          Scene {scene.sceneNumber || idx + 1}: {scene.sectionTitle || "Beat"}
                        </span>
                        <span className="text-[10px] text-[#8E8F95] bg-[#24252A] px-2 py-0.5 rounded font-mono">
                          ~{scene.estimatedDurationSeconds || 10}s
                        </span>
                      </div>
                      <p className="text-xs text-[#A0A0A5] line-clamp-2 leading-relaxed">
                        {scene.narration}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Active Scene Detail & Regeneration (flex-1 min-w-0) */}
            <div className="flex-1 w-full min-w-0 space-y-4">
              {activeScene && (
                <div className="p-5 md:p-6 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2A2B2E]">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        Scene {activeScene.sceneNumber}: {activeScene.sectionTitle || "Beat"}
                      </span>
                      <span className="text-xs text-[#8E8F95]">
                        (~{activeScene.estimatedDurationSeconds || 10} seconds voiceover)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#8E8F95] bg-[#24252A] px-2 py-1 rounded border border-[#3A3B40] uppercase font-bold">
                        Pacing: {activeScene.pace || "Dynamic"}
                      </span>
                    </div>
                  </div>

                  {/* Voiceover Narration Input */}
                  <div>
                    <label className="block text-xs font-semibold text-white mb-2">
                      Voiceover Narration ({isHindi ? "Devanagari Hindi" : "Roman Hinglish"})
                    </label>
                    <textarea
                      rows={5}
                      value={activeScene.narration || ""}
                      onChange={(e) =>
                        handleSceneChange(selectedSceneIndex, "narration", e.target.value)
                      }
                      className="w-full p-3.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-sm text-white focus:outline-none focus:border-[#FF5A36] leading-relaxed"
                    />
                  </div>

                  {/* On-screen text & Visuals */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#8E8F95] mb-1.5">
                        On-Screen Lower-Third / Kinetic Text
                      </label>
                      <input
                        type="text"
                        value={activeScene.onScreenText || ""}
                        onChange={(e) =>
                          handleSceneChange(selectedSceneIndex, "onScreenText", e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#8E8F95] mb-1.5">
                        Visual Directive / Camera Cue
                      </label>
                      <input
                        type="text"
                        value={activeScene.visualSuggestions || ""}
                        onChange={(e) =>
                          handleSceneChange(selectedSceneIndex, "visualSuggestions", e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#8E8F95] mb-1.5">
                      B-Roll Footage & Graphic Asset Suggestions
                    </label>
                    <input
                      type="text"
                      value={activeScene.bRollSuggestions || ""}
                      onChange={(e) =>
                        handleSceneChange(selectedSceneIndex, "bRollSuggestions", e.target.value)
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                    />
                  </div>

                  {/* Single Scene AI Regeneration Control */}
                  <div className="pt-4 border-t border-[#2A2B2E] space-y-2">
                    <span className="text-xs font-semibold text-[#8E8F95] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#FF5A36]" />
                      <span>AI Re-generate This Scene Only</span>
                    </span>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        placeholder="e.g. Make it faster and more dramatic, focus on the 8 rupee increase"
                        value={regenInstructions}
                        onChange={(e) => setRegenInstructions(e.target.value)}
                        className="flex-1 px-3.5 py-2 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white placeholder-[#8E8F95] focus:outline-none focus:border-[#FF5A36]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRegenerateScene(activeScene.sceneNumber)}
                        disabled={isRegenerating}
                        className="px-4 py-2 rounded-lg bg-[#FF5A36]/10 hover:bg-[#FF5A36]/20 border border-[#FF5A36]/30 text-xs font-semibold text-[#FF5A36] transition-colors flex items-center justify-center gap-1.5 flex-shrink-0"
                      >
                        {isRegenerating ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>Regenerate Scene</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Metadata & SEO */}
        {activeTab === "metadata" && (
          <div className="p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-5">
            <div>
              <label className="block text-xs font-semibold text-white mb-1.5">
                YouTube Description & Chapters
              </label>
              <textarea
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white focus:outline-none focus:border-[#FF5A36] leading-relaxed font-mono"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#8E8F95] mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8E8F95] mb-1">
                  Hashtags (space-separated)
                </label>
                <input
                  type="text"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white focus:outline-none focus:border-[#FF5A36]"
                />
              </div>
            </div>

            {/* Thumbnail Text Options */}
            {pkg.thumbnailTextOptions?.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[#8E8F95] mb-1.5">
                  High-CTR Thumbnail Text Options (3-5 Words)
                </label>
                <div className="flex flex-wrap gap-2">
                  {pkg.thumbnailTextOptions.map((th, i) => (
                    <span
                      key={i}
                      className="px-3 py-1.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs font-bold text-[#FF5A36]"
                    >
                      {th}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Version History */}
        {activeTab === "history" && (
          <div className="p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-4">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Package Snapshots & Version History
            </h3>

            {pkg.versionHistory?.length === 0 ? (
              <p className="text-xs text-[#8E8F95]">
                Initial version active. Edit and save to generate historical snapshots.
              </p>
            ) : (
              <div className="space-y-3">
                {pkg.versionHistory.map((snap, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-lg bg-[#24252A] border border-[#2A2B2E] flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-white">v{snap.version}</span>
                        <span className="text-[10px] text-[#8E8F95]">
                          {new Date(snap.modifiedAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#A0A0A5]">{snap.changeSummary || "Manual snapshot"}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRestoreVersion(snap.version)}
                      disabled={isRestoring}
                      className="px-3 py-1.5 rounded-md bg-[#1A1B1E] hover:bg-[#323338] border border-[#3A3B40] text-xs text-[#FF5A36] font-medium transition-colors"
                    >
                      Restore This Version
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

