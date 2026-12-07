"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import {
  useGetVideoProjectByIdQuery,
  useRenderVideoMutation,
  useGetRenderJobQuery,
} from "@/services/api/endpoints/videoStudioApi";
import {
  Film,
  Download,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Settings,
  Sparkles,
} from "lucide-react";

export default function VideoStudioExportPage() {
  const { projectId } = useParams();
  const router = useRouter();

  const { data: projectData, isLoading: projectLoading, refetch } = useGetVideoProjectByIdQuery(projectId);
  const [renderVideo, { isLoading: isStartingRender }] = useRenderVideoMutation();

  const project = projectData?.data || null;
  const scenes = project?.scenes || [];

  const [resolution, setResolution] = useState("1080x1920");
  const [qualityProfile, setQualityProfile] = useState("high");
  const [fps, setFps] = useState(30);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [activeJobId, setActiveJobId] = useState(null);
  const [videoMeta, setVideoMeta] = useState({ url: null, duration: null });
  const didSyncJobId = useRef(false);

  // Sync activeJobId, playbackSpeed, qualityProfile, fps, resolution from project data once loaded
  useEffect(() => {
    if (!didSyncJobId.current && project?.currentRenderJobId) {
      const id =
        typeof project.currentRenderJobId === "object"
          ? project.currentRenderJobId._id
          : project.currentRenderJobId;
      if (id) {
        setActiveJobId(id);
        didSyncJobId.current = true;
      }
    }
    if (project?.renderSettings?.playbackSpeed) {
      setPlaybackSpeed(project.renderSettings.playbackSpeed);
    } else if (project?.brandingConfig?.playbackSpeed) {
      setPlaybackSpeed(project.brandingConfig.playbackSpeed);
    }
    if (project?.renderSettings?.qualityProfile) {
      setQualityProfile(project.renderSettings.qualityProfile);
    }
    if (project?.renderSettings?.fps) {
      setFps(project.renderSettings.fps);
    }
    if (project?.renderSettings?.resolution) {
      const resW = project.renderSettings.resolution.width;
      const resH = project.renderSettings.resolution.height;
      if (resW && resH) {
        setResolution(`${resW}x${resH}`);
      }
    }
  }, [project]);

  const [jobFinished, setJobFinished] = useState(false);

  // Poll render job while running; stop polling once finished
  const { data: jobData } = useGetRenderJobQuery(
    { projectId, jobId: activeJobId },
    {
      skip: !activeJobId,
      pollingInterval: jobFinished ? 0 : 1500,
    }
  );

  const job = jobData?.data || null;

  // Track if job is currently active/running
  const isJobRunning =
    isStartingRender ||
    job?.status === "PROCESSING" ||
    job?.status === "QUEUED";

  // Once job completes, re-fetch the project so exportVersions & outputUrl are fresh
  const prevJobStatus = useRef(null);
  useEffect(() => {
    if (job?.status && job.status !== prevJobStatus.current) {
      prevJobStatus.current = job.status;
      if (job.status === "COMPLETED" || job.status === "FAILED") {
        setJobFinished(true);
        refetch();
      }
    }
  }, [job?.status, refetch]);

  const handleStartRender = async () => {
    try {
      didSyncJobId.current = true; // prevent project sync from overwriting fresh job
      setJobFinished(false); // reset polling
      setVideoMeta({ url: null, duration: null });
      prevJobStatus.current = "QUEUED";
      const res = await renderVideo({
        projectId,
        resolution,
        playbackSpeed,
        qualityProfile,
        fps,
      }).unwrap();

      if (res?.data?._id) {
        setActiveJobId(res.data._id);
      }
    } catch (err) {
      console.error("Render failed to dispatch:", err);
    }
  };

  if (projectLoading || !project) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-96 text-xs text-[#AAA5A0]">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF5A36] mr-2" />
          Loading Project Export Details...
        </div>
      </AppShell>
    );
  }

  // Build export URL: prefer freshest job outputUrl, then latest export version
  const latestExport =
    project?.exportVersions?.length > 0
      ? project.exportVersions[project.exportVersions.length - 1]
      : null;
  const latestExportUrl = latestExport?.exportUrl || null;
  const exportUrl = job?.outputUrl || latestExportUrl;

  const isRendering = isJobRunning;
  const videoElementDuration = videoMeta.url === exportUrl ? videoMeta.duration : null;

  // Compare Timeline Length vs Actual Exported Video Length
  const timelineTotalDuration =
    Number(project?.totalDuration) ||
    scenes.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
  const totalTransitionOverlap = scenes
    .slice(1)
    .reduce(
      (sum, s) =>
        sum +
        (s.transition && s.transition !== "cut"
          ? Math.min(Number(s.transitionDuration) || 0.5, 1.0)
          : 0),
      0
    );
  const effectiveSpeed = Number(playbackSpeed) || 1;
  const expectedExportDuration =
    latestExport?.expectedDurationSeconds && exportUrl === latestExportUrl && !videoElementDuration
      ? latestExport.expectedDurationSeconds
      : Math.round((Math.max(0.1, timelineTotalDuration - totalTransitionOverlap) / effectiveSpeed) * 10) / 10;

  const actualExportedDuration =
    videoElementDuration ||
    (job?.status === "COMPLETED" && job?.durationSeconds > 0 ? job.durationSeconds : null) ||
    (latestExport?.durationSeconds > 0 ? latestExport.durationSeconds : null);

  const durationDiff =
    actualExportedDuration !== null
      ? Math.round((actualExportedDuration - expectedExportDuration) * 10) / 10
      : null;
  const isLengthMatched = durationDiff !== null ? Math.abs(durationDiff) <= 2.5 : null;

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto py-4">
        {/* Navigation back */}
        <button
          onClick={() => router.push(`/video-studio/${projectId}/editor`)}
          className="inline-flex items-center gap-1.5 text-xs text-[#AAA5A0] hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Timeline Editor
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
                Export & Render Video
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20">
                FFMPEG ENGINE
              </span>
            </div>
            <p className="text-xs text-[#AAA5A0]">
              Render a 9:16 vertical MP4 video with Piper voice-over narration and burnt-in Hindi subtitles.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Left: Render Settings & Progress (7 cols) */}
          <div className="md:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-[#202124] border border-[#3B3B3F] space-y-5">
              <h3 className="font-bold text-sm text-[#F7F4EF] flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#FF5A36]" />
                Render Configuration
              </h3>

              {/* Output Resolution */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[#AAA5A0] uppercase">
                    Output Resolution
                  </label>
                  <span className="text-[11px] font-mono text-[#FF5A36] font-bold">
                    {resolution === "2160x3840" ? "4K UHD (2160×3840)" : resolution === "1440x2560" ? "2K QHD (1440×2560)" : resolution === "1080x1920" ? "1080p FHD (1080×1920)" : "720p HD (720×1280)"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setResolution("2160x3840")}
                    className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden ${
                      resolution === "2160x3840"
                        ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF] shadow-lg shadow-[#FF5A36]/10"
                        : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white hover:border-[#4B4B4F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs flex items-center gap-1.5">
                        <span>4K Ultra HD</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          PRO 4K
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-white/50">2160×3840</span>
                    </div>
                    <div className="text-[10px] text-white/50 mt-1">
                      Master 4K clarity · pristine subpixel text & max Shorts bitrate
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResolution("1440x2560")}
                    className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden ${
                      resolution === "1440x2560"
                        ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF] shadow-lg shadow-[#FF5A36]/10"
                        : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white hover:border-[#4B4B4F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs flex items-center gap-1.5">
                        <span>2K Quad HD</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          RECOMMENDED
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-white/50">1440×2560</span>
                    </div>
                    <div className="text-[10px] text-white/50 mt-1">
                      Ultra-sharp high-density mobile resolution (YouTube VP9/AV1)
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResolution("1080x1920")}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      resolution === "1080x1920"
                        ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF] shadow-lg shadow-[#FF5A36]/10"
                        : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white hover:border-[#4B4B4F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs">1080p Full HD</div>
                      <span className="text-[10px] font-mono text-white/50">1080×1920</span>
                    </div>
                    <div className="text-[10px] text-white/50 mt-1">
                      Standard vertical broadcast television resolution
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResolution("720x1280")}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      resolution === "720x1280"
                        ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF] shadow-lg shadow-[#FF5A36]/10"
                        : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white hover:border-[#4B4B4F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs">720p HD</div>
                      <span className="text-[10px] font-mono text-white/50">720×1280</span>
                    </div>
                    <div className="text-[10px] text-white/50 mt-1">
                      Fast draft benchmark & preview (compact file size)
                    </div>
                  </button>
                </div>
              </div>

              {/* Quality Profile & FPS Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Encoding Quality Profile */}
                <div>
                  <label className="block text-xs font-bold text-[#AAA5A0] uppercase mb-2">
                    Encoding Quality Profile
                  </label>
                  <div className="space-y-2">
                    {[
                      {
                        id: "master",
                        title: "Broadcast Master",
                        specs: "CRF 16 · 320k Studio Audio",
                        tag: "Lossless",
                      },
                      {
                        id: "high",
                        title: "High Quality (Recommended)",
                        specs: "CRF 18 · 256k AAC Audio",
                        tag: "Crisp",
                      },
                      {
                        id: "standard",
                        title: "Fast Standard",
                        specs: "CRF 23 · 128k AAC Audio",
                        tag: "Draft",
                      },
                    ].map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setQualityProfile(q.id)}
                        className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                          qualityProfile === q.id
                            ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF]"
                            : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs">{q.title}</div>
                          <div className="text-[10px] text-white/50">{q.specs}</div>
                        </div>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            qualityProfile === q.id
                              ? "bg-[#FF5A36]/30 text-[#FF5A36]"
                              : "bg-white/5 text-white/40"
                          }`}
                        >
                          {q.tag}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Frame Rate (FPS) */}
                <div>
                  <label className="block text-xs font-bold text-[#AAA5A0] uppercase mb-2">
                    Frame Rate (FPS)
                  </label>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setFps(60)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                        fps === 60
                          ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF]"
                          : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs flex items-center gap-1.5">
                          <span>60 FPS</span>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            ULTRA SMOOTH
                          </span>
                        </div>
                        <div className="text-[10px] text-white/50">Fluid motion graphics & transitions</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFps(30)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                        fps === 30
                          ? "bg-[#FF5A36]/15 border-[#FF5A36] text-[#F7F4EF]"
                          : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs">30 FPS</div>
                        <div className="text-[10px] text-white/50">Standard broadcast television rate</div>
                      </div>
                      <span className="text-[9px] text-white/40 font-mono">Standard</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Export Specs Summary */}
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#FF5A36]/10 via-[#202124] to-black/50 border border-[#FF5A36]/25 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <Sparkles className="w-4 h-4 text-[#FF5A36] shrink-0" />
                  <span className="font-bold text-[#F7F4EF]">
                    {resolution === "2160x3840" ? "4K Ultra HD" : resolution === "1440x2560" ? "2K Quad HD" : resolution === "1080x1920" ? "1080p FHD" : "720p HD"}
                  </span>
                  <span className="text-white/30">•</span>
                  <span className="font-mono text-amber-300 font-bold">{fps} FPS</span>
                  <span className="text-white/30">•</span>
                  <span className="text-[#AAA5A0]">
                    {qualityProfile === "master" ? "Broadcast Master (CRF 16)" : qualityProfile === "high" ? "High Quality (CRF 18)" : "Standard (CRF 23)"}
                  </span>
                </div>
                <div className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {qualityProfile === "master" ? "320k Studio Audio (48kHz)" : qualityProfile === "high" ? "256k Studio Audio (48kHz)" : "128k AAC Audio"}
                </div>
              </div>

              {/* Export Playback Speed Selector */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[#AAA5A0] uppercase">
                    Export Video Speed
                  </label>
                  <span className="text-xs font-bold text-[#FF5A36]">
                    {playbackSpeed}x Speed {playbackSpeed !== 1 && `(${Math.round(project.totalDuration / playbackSpeed)}s runtime)`}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: "0.75x", speed: 0.75, sub: "Slow" },
                    { label: "1.0x", speed: 1.0, sub: "Normal" },
                    { label: "1.25x", speed: 1.25, sub: "Fast News" },
                    { label: "1.5x", speed: 1.5, sub: "Snappy" },
                  ].map((s) => (
                    <button
                      key={s.speed}
                      type="button"
                      onClick={() => setPlaybackSpeed(s.speed)}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        playbackSpeed === s.speed
                          ? "bg-[#FF5A36]/10 border-[#FF5A36] text-[#F7F4EF]"
                          : "bg-black/30 border-[#3B3B3F] text-[#AAA5A0] hover:text-white"
                      }`}
                    >
                      <div className="font-bold text-xs">{s.label}</div>
                      <div className="text-[9px] text-white/40">{s.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Ready Checklist */}
              <div className="p-4 rounded-xl bg-black/30 border border-[#3B3B3F] space-y-2 text-xs">
                <div className="font-bold text-[#AAA5A0] uppercase text-[10px]">Production Checklist</div>
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{scenes.length} Scenes assembled ({project.totalDuration}s)</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Piper Hindi TTS audio tracks ready</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Devanagari ASS subtitle styling ready</span>
                </div>
              </div>

              {/* Start Render Button */}
              <button
                onClick={handleStartRender}
                disabled={isRendering}
                className="w-full py-3.5 rounded-xl bg-[#FF5A36] hover:bg-[#E44825] disabled:opacity-50 text-white font-bold text-sm shadow-xl shadow-[#FF5A36]/20 transition-all flex items-center justify-center gap-2"
              >
                {isRendering ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Rendering in Background ({job?.progress || 0}%)...
                  </>
                ) : (job?.status === "COMPLETED" || exportUrl) ? (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Re-render Video
                  </>
                ) : job?.status === "FAILED" ? (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    Retry Render
                  </>
                ) : (
                  <>
                    <Film className="w-4 h-4" />
                    Start FFmpeg Render
                  </>
                )}
              </button>
              {job?.status === "FAILED" && job?.error && (
                <p className="text-xs text-red-400 bg-red-500/10 rounded-lg p-2 mt-1">{job.error}</p>
              )}
              {isRendering && (
                <button
                  type="button"
                  onClick={handleStartRender}
                  className="w-full text-center text-[11px] text-[#AAA5A0] hover:text-white transition-colors pt-2 underline cursor-pointer"
                >
                  Taking too long? Click to force restart render
                </button>
              )}
            </div>

            {/* Subtitles Download Desk */}
            <div className="p-4 rounded-2xl bg-[#202124] border border-[#3B3B3F] flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs text-[#F7F4EF]">Download Subtitles Only</h4>
                <p className="text-[10px] text-[#AAA5A0]">Export SRT or ASS files for external editing</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`http://localhost:5000/api/v1/video-projects/${projectId}/subtitles?format=srt`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-[#F7F4EF] border border-[#3B3B3F]"
                >
                  .SRT
                </a>
                <a
                  href={`http://localhost:5000/api/v1/video-projects/${projectId}/subtitles?format=ass`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-[#F7F4EF] border border-[#3B3B3F]"
                >
                  .ASS
                </a>
              </div>
            </div>
          </div>

          {/* Right: Render Preview Player (5 cols) */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[280px] aspect-[9/16] rounded-2xl bg-black border-2 border-[#3B3B3F] overflow-hidden shadow-2xl flex flex-col items-center justify-center text-center">
              {isRendering ? (
                <div className="space-y-3 p-4">
                  <Loader2 className="w-8 h-8 animate-spin text-[#FF5A36] mx-auto" />
                  <p className="text-xs text-[#F7F4EF] font-bold">Rendering Stage:</p>
                  <p className="text-[11px] text-amber-400 font-mono tracking-wider uppercase">
                    {job?.currentStage || "INITIALIZING"}
                  </p>
                  <div className="w-40 bg-white/10 rounded-full h-2 mx-auto overflow-hidden">
                    <div
                      className="bg-[#FF5A36] h-full transition-all duration-300"
                      style={{ width: `${Math.max(5, job?.progress || 0)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-white/70 block">
                    {job?.progress || 0}% Complete
                  </span>
                </div>
              ) : exportUrl ? (
                <video
                  key={exportUrl}
                  src={`http://localhost:5000${exportUrl}`}
                  controls
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (dur && !Number.isNaN(dur) && Number.isFinite(dur)) {
                      setVideoMeta({ url: exportUrl, duration: Math.round(dur * 10) / 10 });
                    }
                  }}
                  className="w-full h-full object-contain bg-black"
                />
              ) : job?.status === "FAILED" ? (
                <div className="text-red-400 space-y-2 p-4">
                  <AlertCircle className="w-10 h-10 mx-auto" />
                  <p className="text-xs font-bold">Render Failed</p>
                  <p className="text-[10px] text-[#AAA5A0]">{job?.error || "An unknown error occurred"}</p>
                </div>
              ) : (
                <div className="text-white/40 space-y-2 p-4">
                  <Film className="w-10 h-10 mx-auto opacity-30" />
                  <p className="text-xs">No rendered video yet.</p>
                  <p className="text-[10px]">Click &ldquo;Start FFmpeg Render&rdquo; to produce MP4.</p>
                </div>
              )}
            </div>

            {!isRendering && exportUrl && (
              <div className="w-full max-w-[280px] mt-4 space-y-3">
                {/* Timeline vs Exported Video Length Comparison */}
                <div
                  className={`p-3 rounded-xl border text-xs space-y-2 ${
                    isLengthMatched === false
                      ? "bg-rose-500/10 border-rose-500/30"
                      : "bg-[#202124] border-[#3B3B3F]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAA5A0]">
                      Length Verification
                    </span>
                    {isLengthMatched === true ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        Matched
                      </span>
                    ) : isLengthMatched === false ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[10px] font-bold">
                        <AlertCircle className="w-3 h-3" />
                        Mismatch
                      </span>
                    ) : (
                      <span className="text-[10px] text-white/40">Checking...</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-black/30 border border-white/5">
                      <span className="text-[9px] text-white/50 block">Timeline ({effectiveSpeed}x)</span>
                      <span className="font-mono font-bold text-white">
                        {expectedExportDuration}s
                      </span>
                      {effectiveSpeed !== 1 && (
                        <span className="text-[9px] text-white/40 block">
                          ({timelineTotalDuration}s raw)
                        </span>
                      )}
                    </div>
                    <div className="p-2 rounded-lg bg-black/30 border border-white/5">
                      <span className="text-[9px] text-white/50 block">Exported MP4</span>
                      <span
                        className={`font-mono font-bold ${
                          isLengthMatched === false ? "text-rose-400" : "text-emerald-400"
                        }`}
                      >
                        {actualExportedDuration !== null ? `${actualExportedDuration}s` : "--"}
                      </span>
                      {durationDiff !== null && (
                        <span className="text-[9px] text-white/40 block">
                          Diff: {durationDiff > 0 ? `+${durationDiff}s` : `${durationDiff}s`}
                        </span>
                      )}
                    </div>
                  </div>

                  {isLengthMatched === false && (
                    <p className="text-[10px] text-rose-300 leading-snug">
                      Exported video is {Math.abs(durationDiff)}s {durationDiff < 0 ? "shorter" : "longer"} than expected from your timeline. Click <span className="font-bold">Re-render Video</span> to rebuild all scenes.
                    </p>
                  )}
                </div>

                <a
                  href={`http://localhost:5000${exportUrl}`}
                  download
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-lg shadow-emerald-500/20"
                >
                  <Download className="w-4 h-4" />
                  Download Final MP4
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

