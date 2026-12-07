"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  useGetResearchTopicsQuery,
  useDiscoverResearchTopicsMutation,
  useCreateContentBriefMutation,
  useGenerateContentPackageMutation,
} from "@/services/api/endpoints/contentEngineApi";
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  TrendingUp,
  Clock,
  Layers,
  CheckCircle2,
  AlertCircle,
  FileText,
  RefreshCw,
  Sliders,
} from "lucide-react";

export default function CreatePackagePage() {
  const router = useRouter();
  const {
    data: topicsData,
    isLoading: isTopicsLoading,
    isFetching: isTopicsFetching,
    refetch: refetchTopics,
  } = useGetResearchTopicsQuery({ limit: 20 });
  const [discoverTopicsTrigger, { isLoading: isDiscoveringTopics }] =
    useDiscoverResearchTopicsMutation();
  const [createBriefTrigger, { isLoading: isCreatingBrief }] = useCreateContentBriefMutation();
  const [generatePackageTrigger, { isLoading: isGeneratingPackage }] = useGenerateContentPackageMutation();

  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [researchFocus, setResearchFocus] = useState("");
  const [researchStatusMsg, setResearchStatusMsg] = useState(null);
  const [newTopicIds, setNewTopicIds] = useState([]);
  const [language, setLanguage] = useState("HINDI");
  const [format, setFormat] = useState("SHORTS");
  const [duration, setDuration] = useState("60s");
  const [contentAngle, setContentAngle] = useState("EXPLAINER");
  const [errorMsg, setErrorMsg] = useState("");

  const topics = Array.isArray(topicsData?.data?.topics)
    ? topicsData.data.topics
    : Array.isArray(topicsData?.data)
    ? topicsData.data
    : [];
  const selectedTopic = Array.isArray(topics)
    ? topics.find((t) => t._id === selectedTopicId)
    : null;

  const formatVerifiedTime = (topic) => {
    const rawDate =
      topic?.verifiedAt ||
      topic?.lastClusteredAt ||
      topic?.lastUpdatedAt ||
      topic?.updatedAt ||
      topic?.createdAt;
    if (!rawDate) return null;
    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) return null;
    return {
      short: date.toLocaleString(undefined, {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
      full: date.toLocaleString(),
    };
  };

  const handleDiscoverTopics = async () => {
    setErrorMsg("");
    setResearchStatusMsg(null);
    try {
      const res = await discoverTopicsTrigger({
        focus: researchFocus.trim() || undefined,
        limit: 5,
      }).unwrap();
      await refetchTopics();
      const createdTopics = Array.isArray(res?.data?.topics) ? res.data.topics : [];
      const createdIds = createdTopics.map((t) => t._id).filter(Boolean);
      if (createdIds.length > 0) {
        setNewTopicIds((prev) => [...new Set([...createdIds, ...prev])]);
        setSelectedTopicId(createdIds[0]);
      }
      const createdCount = res?.data?.createdCount || 0;
      const newArticles = res?.data?.collectedNewArticles || 0;
      setResearchStatusMsg(
        createdCount > 0
          ? `AI added ${createdCount} new researched topic${createdCount === 1 ? "" : "s"}${newArticles > 0 ? ` from ${newArticles} fresh wire articles` : ""}.`
          : "AI checked latest feeds — all top stories are already listed."
      );
    } catch (err) {
      setErrorMsg(err?.data?.message || err?.message || "Failed to run AI topic research.");
    }
  };

  const handleCreateAndGenerate = async () => {
    if (!selectedTopicId) {
      setErrorMsg("Please select a research topic to proceed.");
      return;
    }
    setErrorMsg("");

    try {
      // 1. Generate Brief
      const briefRes = await createBriefTrigger({
        researchTopicId: selectedTopicId,
        contentLanguage: language,
        contentFormat: format,
        contentAngle,
      }).unwrap();

      const briefId = briefRes.data?._id;

      // 2. Queue Package Generation
      const jobRes = await generatePackageTrigger({
        researchTopicId: selectedTopicId,
        contentBriefId: briefId,
        language,
        format: format === "LONGFORM" ? "LONG_FORM" : format,
        duration,
      }).unwrap();

      const jobId = jobRes.data?._id;

      // 3. Navigate to waiting screen or editor
      router.push(`/studio/brief/${briefId}?jobId=${jobId}`);
    } catch (err) {
      setErrorMsg(err?.data?.message || err.message || "Failed to start generation workflow.");
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#2A2B2E]">
          <div className="flex items-center gap-3">
            <Link
              href="/studio"
              className="p-2 rounded-lg bg-[#1E1F23] hover:bg-[#2A2B2E] text-[#C0C0C5] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                New Content Package
              </h1>
              <p className="text-xs text-[#8E8F95]">
                Select verified intelligence topic and configure language & format.
              </p>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 1: Topic Selection */}
        <div className="p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#FF5A36]/10 text-[#FF5A36] text-xs font-bold flex items-center justify-center">
                1
              </span>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Select Verified News Topic
                </h2>
                <span className="text-[11px] text-[#8E8F95]">
                  Ranked by fact density & verified sources
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={researchFocus}
                onChange={(e) => setResearchFocus(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleDiscoverTopics();
                  }
                }}
                placeholder="Optional topic focus..."
                className="px-2.5 py-1.5 rounded-lg bg-[#24252A] border border-[#3A3B40] text-xs text-white placeholder-[#8E8F95] focus:outline-none focus:border-[#FF5A36] w-44"
              />
              <button
                type="button"
                onClick={handleDiscoverTopics}
                disabled={isDiscoveringTopics || isTopicsFetching}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF5A36]/15 hover:bg-[#FF5A36]/25 border border-[#FF5A36]/40 text-[#FF5A36] text-xs font-semibold transition-colors disabled:opacity-50"
                title="Collect fresh news and run AI research to generate new topics"
              >
                {isDiscoveringTopics ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>AI Researching...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Research New Topics</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {researchStatusMsg && (
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{researchStatusMsg}</span>
            </div>
          )}

          {isTopicsLoading ? (
            <div className="py-8 text-center text-xs text-[#8E8F95]">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#FF5A36]" />
              Loading research topics...
            </div>
          ) : topics.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-[#3A3B40] rounded-lg">
              <p className="text-xs text-[#8E8F95]">
                No clustered research topics available. Visit News Intelligence or trigger RSS collector first.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {topics.map((t) => {
                const isSelected = selectedTopicId === t._id;
                const isNewlyResearched = newTopicIds.includes(t._id);
                const verifiedTime = formatVerifiedTime(t);
                return (
                  <div
                    key={t._id}
                    onClick={() => setSelectedTopicId(t._id)}
                    className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? "border-[#FF5A36] bg-[#FF5A36]/5 ring-1 ring-[#FF5A36]"
                        : "border-[#2A2B2E] bg-[#24252A] hover:border-[#3A3B40]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="text-xs font-semibold text-white line-clamp-2">
                        {t.title}
                      </h3>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isNewlyResearched && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            NEW
                          </span>
                        )}
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1A1B1E] text-[#FF5A36] border border-[#3A3B40]">
                          Score {t.priorityScore || 85}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#8E8F95] line-clamp-2 mb-2">
                      {t.summary || "Verified multi-source research cluster with grounded articles."}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#8E8F95]">
                      <div className="flex items-center gap-3">
                        <span>{t.articleCount || 2} Sources</span>
                        <span className="capitalize">{t.category || "General"}</span>
                      </div>
                      {verifiedTime && (
                        <span
                          title={`Verified on ${verifiedTime.full}`}
                          className="inline-flex items-center gap-1 text-[#A0A0A5]"
                        >
                          <Clock className="w-3 h-3 text-emerald-400" />
                          <span>Verified {verifiedTime.short}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 2: Language, Format & Angles */}
        <div className="p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-5">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#FF5A36]/10 text-[#FF5A36] text-xs font-bold flex items-center justify-center">
              2
            </span>
            <h2 className="text-sm font-semibold text-white">
              Package Parameters
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Language */}
            <div>
              <label className="block text-xs font-medium text-[#8E8F95] mb-2">
                Language & Script
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage("HINDI")}
                  className={`p-3 rounded-lg border text-xs font-medium text-left transition-all ${
                    language === "HINDI"
                      ? "border-[#FF5A36] bg-[#FF5A36]/10 text-white"
                      : "border-[#2A2B2E] bg-[#24252A] text-[#A0A0A5] hover:border-[#3A3B40]"
                  }`}
                >
                  <div className="font-bold text-white mb-0.5">हिन्दी (Devanagari)</div>
                  <div className="text-[10px] text-[#8E8F95]">Formal & Conversational</div>
                </button>

                <button
                  type="button"
                  onClick={() => setLanguage("HINGLISH")}
                  className={`p-3 rounded-lg border text-xs font-medium text-left transition-all ${
                    language === "HINGLISH"
                      ? "border-[#FF5A36] bg-[#FF5A36]/10 text-white"
                      : "border-[#2A2B2E] bg-[#24252A] text-[#A0A0A5] hover:border-[#3A3B40]"
                  }`}
                >
                  <div className="font-bold text-white mb-0.5">Hinglish (Roman)</div>
                  <div className="text-[10px] text-[#8E8F95]">Youth & High Retention</div>
                </button>
              </div>
            </div>

            {/* Format & Target Duration */}
            <div>
              <label className="block text-xs font-medium text-[#8E8F95] mb-2">
                Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormat("SHORTS");
                    setDuration("60s");
                  }}
                  className={`p-3 rounded-lg border text-xs font-medium text-left transition-all ${
                    format === "SHORTS"
                      ? "border-[#FF5A36] bg-[#FF5A36]/10 text-white"
                      : "border-[#2A2B2E] bg-[#24252A] text-[#A0A0A5] hover:border-[#3A3B40]"
                  }`}
                >
                  <div className="font-bold text-white mb-0.5">YouTube Shorts</div>
                  <div className="text-[10px] text-[#8E8F95]">30s, 45s, 60s Reels</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormat("LONGFORM");
                    setDuration("5-8m");
                  }}
                  className={`p-3 rounded-lg border text-xs font-medium text-left transition-all ${
                    format === "LONGFORM"
                      ? "border-[#FF5A36] bg-[#FF5A36]/10 text-white"
                      : "border-[#2A2B2E] bg-[#24252A] text-[#A0A0A5] hover:border-[#3A3B40]"
                  }`}
                >
                  <div className="font-bold text-white mb-0.5">Long-Form Video</div>
                  <div className="text-[10px] text-[#8E8F95]">3-5m, 5-8m Deep Dives</div>
                </button>
              </div>
            </div>

            {/* Duration Target */}
            <div>
              <label className="block text-xs font-medium text-[#8E8F95] mb-2">
                Duration Target
              </label>
              <div className="flex items-center gap-2">
                {(format === "SHORTS"
                  ? ["30s", "45s", "60s"]
                  : ["3-5m", "5-8m", "8-12m"]
                ).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDuration(d)}
                    className={`flex-1 py-2.5 rounded-lg border text-xs font-medium text-center transition-all ${
                      duration === d
                        ? "border-[#FF5A36] bg-[#FF5A36] text-white"
                        : "border-[#2A2B2E] bg-[#24252A] text-[#A0A0A5] hover:border-[#3A3B40]"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Editorial Angle */}
          <div>
            <label className="block text-xs font-medium text-[#8E8F95] mb-2">
              Editorial Hook Angle
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { id: "EXPLAINER", label: "Clear Explainer", desc: "Balanced step-by-step context" },
                { id: "INVESTIGATIVE", label: "Critical / Deep Dive", desc: "Scrutiny of claims & impact" },
                { id: "DEBATE", label: "Key Perspectives", desc: "Both sides of the policy debate" },
                { id: "TIMELINE", label: "Chronological Breakdown", desc: "How events unfolded" },
              ].map((ang) => (
                <button
                  key={ang.id}
                  type="button"
                  onClick={() => setContentAngle(ang.id)}
                  className={`p-2.5 rounded-lg border text-left transition-all ${
                    contentAngle === ang.id
                      ? "border-[#FF5A36] bg-[#FF5A36]/5 text-white"
                      : "border-[#2A2B2E] bg-[#24252A] text-[#8E8F95] hover:border-[#3A3B40]"
                  }`}
                >
                  <div className="text-xs font-bold text-white mb-0.5">{ang.label}</div>
                  <div className="text-[10px] text-[#8E8F95] line-clamp-1">{ang.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/studio"
            className="px-4 py-2.5 rounded-lg border border-[#3A3B40] text-xs font-medium text-[#C0C0C5] hover:bg-[#24252A] transition-colors"
          >
            Cancel
          </Link>

          <button
            type="button"
            onClick={handleCreateAndGenerate}
            disabled={!selectedTopicId || isCreatingBrief || isGeneratingPackage}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF5A36] hover:bg-[#E04E2E] disabled:opacity-50 text-white font-medium text-xs transition-colors shadow-lg shadow-[#FF5A36]/20"
          >
            {isCreatingBrief || isGeneratingPackage ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Preparing Content Pipeline...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Content Brief & Package</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </AppShell>
  );
}

