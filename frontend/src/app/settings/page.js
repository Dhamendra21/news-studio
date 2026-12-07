"use client";

import { useState, useEffect } from "react";
import AppShell from "@/components/layout/AppShell";
import { useGetSourcesQuery, useCreateSourceMutation } from "@/services/api/endpoints/sourcesApi";
import { useGetSchedulerStatusQuery } from "@/services/api/endpoints/schedulerApi";
import {
  useGetYouTubeChannelQuery,
  useLazyGetYouTubeAuthUrlQuery,
  useSyncYouTubeDataMutation,
} from "@/services/api/endpoints/youtubeApi";
import {
  Settings,
  Database,
  Radio,
  Save,
  Plus,
  Check,
  Shield,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

export default function SettingsPage() {
  const { data: sources, refetch: refetchSources } = useGetSourcesQuery();
  const { data: schedulerData } = useGetSchedulerStatusQuery();
  const [createSourceTrigger, { isLoading: isCreatingSource }] = useCreateSourceMutation();

  const {
    data: channelData,
    isLoading: isChannelLoading,
    isError: isChannelError,
    error: channelError,
    refetch: refetchChannel,
  } = useGetYouTubeChannelQuery();

  const [triggerGetAuthUrl, { isFetching: isConnectingYouTube }] = useLazyGetYouTubeAuthUrlQuery();
  const [syncYouTubeData, { isLoading: isSyncing }] = useSyncYouTubeDataMutation();

  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newSourceCategory, setNewSourceCategory] = useState("GENERAL");
  const [savedMsg, setSavedMsg] = useState("");
  const [ytFeedback, setYtFeedback] = useState(null);

  const handleConnectYouTube = async () => {
    try {
      const authUrl = await triggerGetAuthUrl().unwrap();
      if (authUrl) {
        window.location.href = authUrl;
      } else {
        window.location.href = "http://localhost:5000/api/v1/youtube/connect";
      }
    } catch (err) {
      window.location.href = "http://localhost:5000/api/v1/youtube/connect";
    }
  };

  const handleManualSync = async () => {
    try {
      setYtFeedback(null);
      const res = await syncYouTubeData(30).unwrap();
      setYtFeedback({
        type: "success",
        message: `Telemetry synced for ${res?.data?.channel?.title || "channel"}!`,
      });
      refetchChannel();
    } catch (err) {
      setYtFeedback({
        type: "error",
        message: err?.data?.message || err?.message || "Sync failed. Re-authenticate YouTube.",
      });
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("youtube_connected") === "true") {
        window.history.replaceState({}, document.title, window.location.pathname);
        setTimeout(() => {
          setYtFeedback({
            type: "success",
            message: "YouTube channel successfully connected and authenticated!",
          });
          refetchChannel();
        }, 50);
      } else if (params.get("youtube_error")) {
        const err = decodeURIComponent(params.get("youtube_error"));
        window.history.replaceState({}, document.title, window.location.pathname);
        setTimeout(() => {
          setYtFeedback({
            type: "error",
            message: `YouTube authentication error: ${err}`,
          });
        }, 50);
      }
    }
  }, [refetchChannel]);

  const handleAddSource = async (e) => {
    e.preventDefault();
    try {
      await createSourceTrigger({
        name: newSourceName,
        feedUrl: newSourceUrl,
        category: newSourceCategory,
        language: "hi",
      }).unwrap();
      setNewSourceName("");
      setNewSourceUrl("");
      refetchSources();
      setSavedMsg("RSS Wire Feed Source Registered!");
      setTimeout(() => setSavedMsg(""), 3000);
    } catch (err) {
      alert(`Source registration failed: ${err?.data?.message || err.message}`);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
            Newsroom OS Settings & Connectivity
          </h2>
          <p className="text-xs text-[#AAA5A0]">
            Backend API integration, RSS Wire sources, scheduler telemetry and authentication
          </p>
        </div>

        {savedMsg && (
          <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
            {savedMsg}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* YouTube Channel Integration & Telemetry Sync Card */}
          <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 shadow-lg shadow-black/20 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#3B3B3F]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-red-600/20 text-red-500 flex items-center justify-center">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-[#F7F4EF]">
                    YouTube Channel Connection & OAuth
                  </h3>
                  <p className="text-[11px] text-[#AAA5A0]">
                    Google OAuth token management for live analytics & video telemetry
                  </p>
                </div>
              </div>

              {channelData ? (
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  AUTHENTICATED
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  AUTH REQUIRED
                </span>
              )}
            </div>

            {ytFeedback && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 border ${
                  ytFeedback.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/20 text-rose-300"
                }`}
              >
                <span>{ytFeedback.message}</span>
                <button
                  type="button"
                  onClick={() => setYtFeedback(null)}
                  className="text-white/40 hover:text-white"
                >
                  ✕
                </button>
              </div>
            )}

            {channelData ? (
              <div className="p-3.5 bg-[#292A2E] border border-[#3B3B3F] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{channelData.title}</span>
                    <span className="text-[10px] font-mono text-[#AAA5A0]">({channelData.channelId})</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#AAA5A0]">
                    <span>Subscribers: <strong className="text-white">{channelData.subscriberCount?.toLocaleString() || "0"}</strong></span>
                    <span>•</span>
                    <span>Total Views: <strong className="text-white">{channelData.totalViews?.toLocaleString() || "0"}</strong></span>
                    <span>•</span>
                    <span>Videos: <strong className="text-white">{channelData.totalVideos?.toLocaleString() || "0"}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleManualSync}
                    className="px-3 py-1.5 rounded-xl bg-[#202124] hover:bg-[#1a1b1d] border border-[#3B3B3F] text-[#F7F4EF] font-bold text-xs flex items-center gap-1.5 transition-all shadow disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                    <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isConnectingYouTube}
                    onClick={handleConnectYouTube}
                    className="px-3 py-1.5 rounded-xl bg-[#FF0000] hover:bg-[#CC0000] text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow hover:scale-105 active:scale-95 disabled:opacity-50"
                  >
                    <span>{isConnectingYouTube ? "Connecting..." : "Re-authenticate"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-[#292A2E] border border-amber-500/20 rounded-xl space-y-3 text-xs">
                <p className="text-[#AAA5A0] leading-relaxed">
                  Your YouTube channel is not connected or the existing session token has expired (<code className="text-amber-300 font-mono">invalid_grant</code>). Sign in with Google to grant access to your channel metrics and sync live views, subscribers, and watch time.
                </p>
                <button
                  type="button"
                  disabled={isConnectingYouTube}
                  onClick={handleConnectYouTube}
                  className="px-4 py-2 rounded-xl bg-[#FF0000] hover:bg-[#CC0000] text-white font-bold text-xs flex items-center gap-2 transition-all shadow-lg shadow-red-600/30 hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                  <span>{isConnectingYouTube ? "Connecting Google..." : "Connect / Login YouTube Channel"}</span>
                </button>
              </div>
            )}
          </div>

          {/* RSS Sources Management (Live Backend Integration) */}
          <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 shadow-lg shadow-black/20 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#3B3B3F]">
              <Radio className="w-4 h-4 text-[#FF5A36]" />
              <h3 className="font-heading font-bold text-sm text-[#F7F4EF]">
                Active RSS Wire Sources (MongoDB)
              </h3>
            </div>

            <div className="space-y-2">
              {sources?.map((s) => (
                <div
                  key={s._id}
                  className="p-3 bg-[#292A2E] border border-[#3B3B3F] rounded-xl flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-[#F7F4EF] block">{s.name}</span>
                    <span className="text-[11px] font-mono text-[#AAA5A0] truncate max-w-sm block">
                      {s.feedUrl}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {s.isActive ? "ACTIVE" : "PAUSED"}
                  </span>
                </div>
              ))}
            </div>

            {/* Add Source Form */}
            <form onSubmit={handleAddSource} className="pt-4 border-t border-[#3B3B3F] space-y-3">
              <span className="text-xs font-bold text-[#AAA5A0] uppercase tracking-wider block">
                Register New Wire Feed
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Source Name (e.g. DD News Hindi)"
                  value={newSourceName}
                  onChange={(e) => setNewSourceName(e.target.value)}
                  className="h-10 px-3 bg-[#292A2E] border border-[#3B3B3F] rounded-xl text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                />
                <select
                  value={newSourceCategory}
                  onChange={(e) => setNewSourceCategory(e.target.value)}
                  className="h-10 px-3 bg-[#292A2E] border border-[#3B3B3F] rounded-xl text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                >
                  <option value="GENERAL">GENERAL</option>
                  <option value="POLITICS">POLITICS</option>
                  <option value="BUSINESS">BUSINESS</option>
                  <option value="TECHNOLOGY">TECHNOLOGY</option>
                  <option value="SPORTS">SPORTS</option>
                </select>
              </div>

              <input
                type="url"
                required
                placeholder="Feed URL (https://.../rss.xml)"
                value={newSourceUrl}
                onChange={(e) => setNewSourceUrl(e.target.value)}
                className="w-full h-10 px-3 bg-[#292A2E] border border-[#3B3B3F] rounded-xl text-xs font-mono text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
              />

              <button
                type="submit"
                disabled={isCreatingSource}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF5A36] text-white font-bold text-xs shadow-md disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isCreatingSource ? "Adding..." : "Add Feed Source"}</span>
              </button>
            </form>
          </div>

          {/* Engine Parameters */}
          <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 shadow-lg shadow-black/20 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#3B3B3F]">
              <Database className="w-4 h-4 text-[#FF5A36]" />
              <h3 className="font-heading font-bold text-sm text-[#F7F4EF]">
                Backend Engine Connectivity
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-3 bg-[#292A2E] rounded-xl">
                <span className="text-[#AAA5A0]">API Base URL:</span>
                <span className="font-mono text-[#F7F4EF]">http://localhost:5000/api/v1</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#292A2E] rounded-xl">
                <span className="text-[#AAA5A0]">Authentication Scheme:</span>
                <span className="text-emerald-400 font-bold">HTTP-Only Cookie (JWT)</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#292A2E] rounded-xl">
                <span className="text-[#AAA5A0]">Scheduler Status:</span>
                <span className="text-[#FF5A36] font-bold">
                  {schedulerData?.status || "Active (5-min poll cycle)"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* System Topology */}
        <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 shadow-lg shadow-black/20 space-y-4 h-fit">
          <h3 className="font-heading font-bold text-sm text-[#F7F4EF] pb-3 border-b border-[#3B3B3F]">
            Newsroom OS Architecture
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#AAA5A0]">State Management:</span>
              <span className="text-[#FF5A36] font-bold">Redux Toolkit + RTK Query</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#AAA5A0]">Theme Scheme:</span>
              <span className="text-[#F7F4EF] font-semibold">Charcoal + News Orange</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#AAA5A0]">Editorial Security:</span>
              <span className="text-emerald-400 font-bold">Role-Guarded UI & Endpoints</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#AAA5A0]">Database:</span>
              <span className="text-[#AAA5A0]">MongoDB Atlas (Cluster0)</span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
