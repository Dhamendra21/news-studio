"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { useGetContentPackagesQuery } from "@/services/api/endpoints/contentEngineApi";
import { useCreateVideoProjectMutation } from "@/services/api/endpoints/videoStudioApi";
import { Video, Sparkles, Layers, Clock, ArrowRight, Loader2, Check } from "lucide-react";

export default function CreateVideoProjectPage() {
  const router = useRouter();
  const { data: approvedData, isLoading: packagesLoading } = useGetContentPackagesQuery({ limit: 30, status: "APPROVED" });
  const [createProject, { isLoading: isCreating }] = useCreateVideoProjectMutation();

  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [format, setFormat] = useState("SHORTS");
  const [language, setLanguage] = useState("HINDI");
  const [targetDuration, setTargetDuration] = useState(60);

  const packages = approvedData?.packages || approvedData?.data?.packages || [];

  const handleSelectPackage = (pkg) => {
    setSelectedPackageId(pkg._id);
    setCustomTitle(pkg.selectedTitle || pkg.title || "");
    if (pkg.format === "SHORTS") setFormat("SHORTS");
    if (pkg.language) setLanguage(pkg.language);
  };

  const handleCreate = async () => {
    if (!customTitle) return;
    try {
      const res = await createProject({
        title: customTitle,
        contentPackageId: selectedPackageId || undefined,
        format,
        language,
        targetDuration,
      }).unwrap();

      const newId = res?.data?._id;
      if (newId) {
        router.push(`/video-studio/${newId}/editor`);
      }
    } catch (err) {
      console.error("Failed to create video project:", err);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto py-4">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <h1 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              Create Video Project
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20">
              STEP 1 OF 2
            </span>
          </div>
          <p className="text-xs text-[#AAA5A0]">
            Select an approved editorial package or enter custom script details to plan vertical scenes.
          </p>
        </div>

        {/* Project Setup Card */}
        <div className="p-6 rounded-2xl bg-[#202124] border border-[#3B3B3F] mb-8 space-y-6">
          <div>
            <label className="block text-xs font-bold text-[#F7F4EF] uppercase tracking-wider mb-2">
              Video Project Title
            </label>
            <input
              type="text"
              placeholder="e.g. छत्तीसगढ़ में सौर ऊर्जा योजना का बड़ा ऐलान"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-black/30 border border-[#3B3B3F] text-sm text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#AAA5A0] uppercase tracking-wider mb-2">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
              >
                <option value="SHORTS">YouTube Shorts (9:16)</option>
                <option value="REELS">Instagram Reels (9:16)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA5A0] uppercase tracking-wider mb-2">
                Voice Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
              >
                <option value="HINDI">हिन्दी (Devanagari)</option>
                <option value="HINGLISH">Hinglish (Roman Script)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA5A0] uppercase tracking-wider mb-2">
                Target Duration
              </label>
              <select
                value={targetDuration}
                onChange={(e) => setTargetDuration(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-black/30 border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
              >
                <option value={30}>30 Seconds (Fast Hook)</option>
                <option value={45}>45 Seconds (Balanced)</option>
                <option value={60}>60 Seconds (Standard Short)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Source Packages Selector */}
        <div className="mb-8">
          <h3 className="font-bold text-sm text-[#F7F4EF] mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FF5A36]" />
            Choose from Approved Content Packages
          </h3>

          {packagesLoading ? (
            <div className="p-8 text-center text-xs text-[#AAA5A0]">Loading approved packages...</div>
          ) : packages.length === 0 ? (
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 text-xs text-[#AAA5A0]">
              No approved packages found in Editorial Desk. You can enter a custom title above and proceed.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
              {packages.map((pkg) => {
                const isSelected = selectedPackageId === pkg._id;
                return (
                  <button
                    key={pkg._id}
                    onClick={() => handleSelectPackage(pkg)}
                    className={`p-4 rounded-xl text-left border transition-all ${
                      isSelected
                        ? "bg-[#FF5A36]/10 border-[#FF5A36] text-[#F7F4EF]"
                        : "bg-[#202124] border-[#3B3B3F] hover:border-white/20 text-[#AAA5A0]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/40 text-white/70">
                        {pkg.format}
                      </span>
                      {isSelected && <Check className="w-4 h-4 text-[#FF5A36]" />}
                    </div>
                    <h4 className="text-xs font-bold text-[#F7F4EF] line-clamp-2 mb-1">
                      {pkg.selectedTitle || pkg.title}
                    </h4>
                    <p className="text-[10px] text-[#AAA5A0] line-clamp-1">{pkg.description}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex justify-end gap-4">
          <button
            onClick={() => router.push("/video-studio")}
            className="px-5 py-2.5 rounded-xl border border-[#3B3B3F] text-xs font-bold text-[#AAA5A0] hover:text-[#F7F4EF]"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!customTitle || isCreating}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF5A36] hover:bg-[#E44825] disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-[#FF5A36]/20 transition-all"
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Planning Scenes with AI...
              </>
            ) : (
              <>
                Plan Video & Open Editor
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </AppShell>
  );
}

