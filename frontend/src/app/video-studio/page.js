"use client";

import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import { useGetVideoProjectsQuery } from "@/services/api/endpoints/videoStudioApi";
import {
  Video,
  Plus,
  Play,
  Clock,
  Sparkles,
  Layers,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function VideoStudioDashboard() {
  const { data, isLoading, isError, refetch } = useGetVideoProjectsQuery();
  const projects = data?.data?.projects || [];

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              AI Video Production Studio
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20">
              9:16 SHORTS & REELS
            </span>
          </div>
          <p className="text-xs text-[#AAA5A0]">
            Hybrid AI video assembly with Piper Hindi voice-over, automated subtitles, and timeline editing.
          </p>
        </div>

        <Link
          href="/video-studio/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF5A36] hover:bg-[#E44825] text-white text-xs font-bold transition-all shadow-lg shadow-[#FF5A36]/20"
        >
          <Plus className="w-4 h-4" />
          Create Video Project
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-[#202124] border border-[#3B3B3F] animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-[#202124] border border-[#3B3B3F]">
          <div className="w-14 h-14 rounded-2xl bg-[#FF5A36]/10 border border-[#FF5A36]/20 flex items-center justify-center text-[#FF5A36] mb-4">
            <Video className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#F7F4EF] mb-1">No Video Projects Yet</h3>
          <p className="text-xs text-[#AAA5A0] max-w-sm mb-6">
            Convert your approved Hindi news packages into vertical YouTube Shorts with voice-over and automated subtitles.
          </p>
          <Link
            href="/video-studio/create"
            className="px-4 py-2 rounded-xl bg-[#FF5A36] text-white text-xs font-bold"
          >
            Start Your First Video
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((proj) => (
            <Link
              key={proj._id}
              href={`/video-studio/${proj._id}/editor`}
              className="group block p-5 rounded-2xl bg-[#202124] border border-[#3B3B3F] hover:border-[#FF5A36]/50 transition-all hover:shadow-xl hover:shadow-[#FF5A36]/5"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/5 text-[#AAA5A0] border border-white/10">
                  {proj.format} • {proj.language}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    proj.status === "COMPLETED"
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : proj.status === "RENDERING"
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                      : "bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20"
                  }`}
                >
                  {proj.status}
                </span>
              </div>

              <h3 className="font-bold text-sm text-[#F7F4EF] group-hover:text-[#FF5A36] transition-colors line-clamp-2 mb-4">
                {proj.title}
              </h3>

              <div className="flex items-center gap-4 text-xs text-[#AAA5A0] pt-4 border-t border-[#3B3B3F]/50">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#FF5A36]" />
                  <span>{proj.scenes?.length || 0} Scenes</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#AAA5A0]" />
                  <span>{proj.totalDuration || proj.targetDuration}s</span>
                </div>
                <ChevronRight className="w-4 h-4 ml-auto text-[#AAA5A0] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}

