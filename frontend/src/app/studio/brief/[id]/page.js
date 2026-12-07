"use client";

import { use, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  useGetContentBriefByIdQuery,
  useGetJobStatusQuery,
} from "@/services/api/endpoints/contentEngineApi";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Layers,
  BookOpen,
} from "lucide-react";

export default function BriefDetailsPage({ params }) {
  const unwrappedParams = use(params);
  const briefId = unwrappedParams.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get("jobId");

  const { data: briefData, isLoading: isBriefLoading } = useGetContentBriefByIdQuery(briefId, {
    skip: !briefId,
  });

  const { data: jobData } = useGetJobStatusQuery(jobId, {
    skip: !jobId,
    pollingInterval: 2000,
  });

  const brief = briefData?.data;
  const job = jobData?.data;

  // When job completes, auto-redirect to Editor Studio
  useEffect(() => {
    if (job?.status === "COMPLETED" && job?.resultData?.packageId) {
      router.push(`/studio/editor/${job.resultData.packageId}`);
    }
  }, [job, router]);

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Navigation & Header */}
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
                Editorial Content Brief
              </h1>
              <p className="text-xs text-[#8E8F95]">
                Synthesized facts, editorial angle, structure, and source citations.
              </p>
            </div>
          </div>

          {job?.status === "PROCESSING" && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FF5A36]/10 border border-[#FF5A36]/20 text-[#FF5A36] text-xs font-medium animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Generating Script ({job.progress || 20}%)</span>
            </div>
          )}
        </div>

        {/* Generation Progress Banner */}
        {job && job.status === "PROCESSING" && (
          <div className="p-4 rounded-xl bg-[#1A1B1E] border border-[#FF5A36]/30 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-white font-medium">
                <Sparkles className="w-4 h-4 text-[#FF5A36]" />
                <span>{job.currentStage || "Synthesizing research & generating scenes..."}</span>
              </div>
              <span className="text-[#FF5A36] font-bold">{job.progress}%</span>
            </div>

            <div className="w-full bg-[#24252A] rounded-full h-2 overflow-hidden">
              <div
                className="bg-[#FF5A36] h-2 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${job.progress}%` }}
              />
            </div>
            <p className="text-[11px] text-[#8E8F95]">
              AI is drafting scene narration, on-screen text, B-roll recommendations, and SEO packaging.
            </p>
          </div>
        )}

        {isBriefLoading ? (
          <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <RefreshCw className="w-6 h-6 animate-spin text-[#FF5A36] mx-auto mb-2" />
            <p className="text-xs text-[#8E8F95]">Loading editorial brief...</p>
          </div>
        ) : !brief ? (
          <div className="p-12 text-center rounded-xl bg-[#1A1B1E] border border-[#2A2B2E]">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="text-xs text-[#8E8F95]">Editorial brief not found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left 2 Cols: Brief Overview */}
            <div className="md:col-span-2 space-y-5">
              <div className="p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20">
                      {brief.contentFormat}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#24252A] text-[#C0C0C5] border border-[#3A3B40]">
                      {brief.contentLanguage}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#24252A] text-[#A0A0A5]">
                      {brief.contentAngle}
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-white mb-2">{brief.coreStory}</h2>
                  <p className="text-xs text-[#A0A0A5] leading-relaxed">{brief.targetAudience}</p>
                </div>

                {/* Key Facts Grounded from Sources */}
                <div>
                  <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Verified Ground Truth Facts</span>
                  </h3>
                  <div className="space-y-1.5">
                    {brief.keyFacts?.map((fact, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-[#24252A] border border-[#2A2B2E] text-xs text-[#D0D0D5] flex items-start gap-2"
                      >
                        <span className="text-[#FF5A36] font-bold mt-0.5">•</span>
                        <span>{fact}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Suggested Structure */}
                {brief.suggestedStructure && (
                  <div>
                    <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-400" />
                      <span>Script Structure Narrative</span>
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-3 rounded-lg bg-[#24252A] border border-[#2A2B2E]">
                        <span className="text-[10px] text-[#8E8F95] block mb-0.5">HOOK CONCEPT</span>
                        <p className="text-[#E0E0E5] font-medium">{brief.suggestedStructure.hook}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#24252A] border border-[#2A2B2E]">
                        <span className="text-[10px] text-[#8E8F95] block mb-0.5">CONTEXT</span>
                        <p className="text-[#E0E0E5] font-medium">{brief.suggestedStructure.context}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#24252A] border border-[#2A2B2E]">
                        <span className="text-[10px] text-[#8E8F95] block mb-0.5">CORE ARGUMENT</span>
                        <p className="text-[#E0E0E5] font-medium">{brief.suggestedStructure.coreArgument}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#24252A] border border-[#2A2B2E]">
                        <span className="text-[10px] text-[#8E8F95] block mb-0.5">CLOSING CALL TO ACTION</span>
                        <p className="text-[#E0E0E5] font-medium">{brief.suggestedStructure.callToAction}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Col: Source References */}
            <div className="space-y-4">
              <div className="p-5 rounded-xl bg-[#1A1B1E] border border-[#2A2B2E] space-y-3">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#FF5A36]" />
                  <span>Ground Truth Source Articles</span>
                </h3>

                <div className="space-y-2">
                  {brief.sourceReferences?.map((src, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg bg-[#24252A] border border-[#2A2B2E] text-xs space-y-1.5"
                    >
                      <div className="font-semibold text-white line-clamp-2">{src.title}</div>
                      <div className="flex items-center justify-between text-[10px] text-[#8E8F95]">
                        <span>{src.sourceName || "Wire Outlet"}</span>
                        {src.url && (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#FF5A36] hover:underline flex items-center gap-0.5"
                          >
                            <span>Original</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

