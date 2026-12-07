"use client";

import { useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectDashboardPeriod,
  setDashboardPeriod,
} from "@/store/slices/uiSlice";
import AppShell from "@/components/layout/AppShell";
import KpiCard from "@/components/ui/KpiCard";
import PeriodFilter from "@/components/ui/PeriodFilter";
import StatusBadge from "@/components/ui/StatusBadge";
import ErrorState from "@/components/ui/ErrorState";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {
  useGetYouTubeDashboardQuery,
  useSyncYouTubeDataMutation,
  useLazyGetYouTubeAuthUrlQuery,
} from "@/services/api/endpoints/youtubeApi";
import { useGetArticlesQuery } from "@/services/api/endpoints/articlesApi";
import {
  Eye,
  Users,
  Clock,
  Sparkles,
  Flame,
  Calendar,
  Play,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const period = useAppSelector(selectDashboardPeriod);

  // RTK Query hooks directly querying MongoDB & backend YouTube APIs
  const {
    data: liveDashboard,
    isLoading: isDashLoading,
    isError: isDashError,
    error: dashError,
    refetch: refetchDashboard,
  } = useGetYouTubeDashboardQuery(period);

  const [syncYouTubeData, { isLoading: isSyncing }] = useSyncYouTubeDataMutation();
  const [triggerGetAuthUrl, { isFetching: isConnectingYouTube }] = useLazyGetYouTubeAuthUrlQuery();
  const [syncFeedback, setSyncFeedback] = useState(null);
  const [lastSyncedTime, setLastSyncedTime] = useState(null);

  const handleSyncYouTube = async () => {
    try {
      setSyncFeedback(null);
      const res = await syncYouTubeData(period).unwrap();
      const channelTitle = res?.data?.channel?.title || "Connected YouTube Channel";
      
      setSyncFeedback({
        type: "success",
        message: `YouTube Data Synchronized! ${channelTitle} analytics & video telemetry updated.`,
        details: res?.data,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      });
      setLastSyncedTime(new Date());
      refetchDashboard();
    } catch (err) {
      console.error("YouTube sync failed:", err);
      const errMsg = err?.data?.message || err?.message || "Failed to synchronize YouTube data.";
      const isAuthIssue =
        err?.data?.requiresAuth ||
        errMsg.toLowerCase().includes("not connected") ||
        errMsg.toLowerCase().includes("auth") ||
        errMsg.toLowerCase().includes("invalid_grant") ||
        errMsg.toLowerCase().includes("token") ||
        errMsg.toLowerCase().includes("denied");

      setSyncFeedback({
        type: "error",
        message: errMsg,
        isAuthIssue,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      });
    }
  };

  const handleConnectYouTube = async () => {
    try {
      const authUrl = await triggerGetAuthUrl().unwrap();
      if (authUrl) {
        window.location.href = authUrl;
      } else {
        window.location.href = "http://localhost:5000/api/v1/youtube/connect";
      }
    } catch (err) {
      // Fallback directly to backend connect route
      window.location.href = "http://localhost:5000/api/v1/youtube/connect";
    }
  };

  // Listen for OAuth callback redirection parameters (?youtube_connected=true or ?youtube_error=...)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("youtube_connected") === "true") {
        window.history.replaceState({}, document.title, window.location.pathname);
        setTimeout(() => {
          setSyncFeedback({
            type: "success",
            message: "YouTube Channel authenticated and connected successfully! Syncing live telemetry...",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          });
          handleSyncYouTube();
        }, 50);
      } else if (params.get("youtube_error")) {
        const errorText = decodeURIComponent(params.get("youtube_error"));
        window.history.replaceState({}, document.title, window.location.pathname);
        setTimeout(() => {
          setSyncFeedback({
            type: "error",
            message: `YouTube authentication failed: ${errorText}`,
            isAuthIssue: true,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          });
        }, 50);
      }
    }
  }, []);

  const {
    data: articlesData,
    isLoading: isArticlesLoading,
    refetch: refetchArticles,
  } = useGetArticlesQuery({ limit: 10 });

  // Map backend intelligence structure directly
  const analyticsOverview =
    liveDashboard?.analytics?.channelOverview?.data?.currentPeriod || null;
  const comparison =
    liveDashboard?.analytics?.channelOverview?.data?.comparison || null;
  const rawDaily =
    liveDashboard?.analytics?.dailyAnalytics?.data?.dailyData ||
    liveDashboard?.analytics?.dailyAnalytics?.data?.analytics ||
    liveDashboard?.analytics?.dailyAnalytics?.data ||
    [];
  const rawTopVideos = (
    liveDashboard?.analytics?.topVideos?.data?.videos ||
    liveDashboard?.analytics?.topVideos?.data ||
    []
  ).map((vid) => {
    const perf = vid.performance || {};
    const views = perf.views ?? vid.views ?? 0;
    const watchMinutes =
      perf.watchTimeMinutes ??
      vid.watchTimeMinutes ??
      (vid.watchTimeHours ? vid.watchTimeHours * 60 : 0);
    const watchTimeHours = Math.round((watchMinutes / 60) * 10) / 10;
    const likes = perf.likes ?? vid.likes ?? 0;

    return {
      ...vid,
      views,
      watchTimeHours,
      likes,
    };
  });

  // Transform daily analytics for the chart
  const dailyGrowthChart = (rawDaily || [])
    .filter((item) => item.hasData !== false && item.metrics)
    .map((item) => ({
      date: item.date ? item.date.slice(5) : item.reportDate ? item.reportDate.slice(5, 10) : "",
      views: item.metrics?.views || 0,
      subscribers: item.metrics?.netSubscribers || (item.metrics?.subscribersGained || 0) - (item.metrics?.subscribersLost || 0),
    }));

  // Map live articles from MongoDB
  const liveArticles = articlesData?.articles || [];
  const totalArticles = articlesData?.pagination?.total ?? liveArticles.length;

  const isGlobalLoading = isDashLoading && !liveDashboard;

  return (
    <AppShell>
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              Newsroom Command Center
            </h2>
            {liveDashboard ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                YOUTUBE CONNECTED
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                YOUTUBE PENDING AUTH
              </span>
            )}
          </div>
          <p className="text-xs text-[#AAA5A0]">
            Live MongoDB database and synchronized YouTube editorial analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Last Synced Indicator */}
          {lastSyncedTime && (
            <span className="text-[10px] text-[#AAA5A0] hidden md:inline-flex items-center gap-1.5 bg-[#202124] px-2.5 py-1.5 rounded-xl border border-[#3B3B3F]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Synced {lastSyncedTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}

          {/* Login YouTube Button (Shown prominently whenever auth is pending or when auth issue occurs) */}
          {(!liveDashboard || syncFeedback?.isAuthIssue) && (
            <button
              type="button"
              disabled={isConnectingYouTube}
              onClick={handleConnectYouTube}
              className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 bg-[#FF0000] hover:bg-[#CC0000] text-white shadow-md shadow-red-600/30 transition-all hover:scale-105 active:scale-95 border border-red-400/40 cursor-pointer"
              title="Authenticate and connect YouTube channel via Google OAuth"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
              <span>{isConnectingYouTube ? "Connecting Google..." : "Login YouTube"}</span>
            </button>
          )}

          {/* Sync YouTube Data Button */}
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleSyncYouTube}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md active:scale-95 border ${
              isSyncing
                ? "bg-[#292A2E] text-white/50 border-white/10 cursor-not-allowed"
                : "bg-gradient-to-r from-[#FF0000] to-[#FF5A36] hover:from-[#e60000] hover:to-[#e04f2f] text-white border-red-500/30 hover:shadow-lg hover:shadow-red-500/20"
            }`}
            title="Fetch latest videos, daily view counts, watch time & subscriber telemetry directly from YouTube"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-white" : ""}`} />
            <span>{isSyncing ? "Syncing YouTube Data..." : "Sync YouTube Data"}</span>
          </button>

          <PeriodFilter
            selected={period}
            onChange={(val) => dispatch(setDashboardPeriod(val))}
          />
        </div>
      </div>

      {/* Dynamic Sync Status Alert Banner */}
      {syncFeedback && (
        <div
          className={`mb-6 p-3.5 rounded-2xl border flex items-start sm:items-center justify-between gap-3 transition-all ${
            syncFeedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {syncFeedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <div className="text-xs min-w-0">
              <span className="font-bold">{syncFeedback.message}</span>
              {syncFeedback.timestamp && (
                <span className="text-[10px] text-white/40 ml-2">
                  ({syncFeedback.timestamp})
                </span>
              )}
              {syncFeedback.isAuthIssue && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                  <span className="text-[11px] text-white/80">
                    Your YouTube channel needs to be authenticated with Google to sync live telemetry.
                  </span>
                  <button
                    type="button"
                    disabled={isConnectingYouTube}
                    onClick={handleConnectYouTube}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF0000] hover:bg-[#CC0000] text-white font-bold text-xs shadow-md shadow-red-600/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    {isConnectingYouTube ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                      </svg>
                    )}
                    <span>{isConnectingYouTube ? "Connecting Google..." : "Login / Connect YouTube"}</span>
                  </button>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 underline hover:text-amber-200"
                  >
                    Settings <ExternalLink className="w-2.5 h-2.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSyncFeedback(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-white/40 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isGlobalLoading ? (
        <LoadingSpinner
          size="lg"
          message="Synchronizing live command center telemetry..."
          fullScreen={true}
        />
      ) : (
        <>
          {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          title="Total YouTube Views"
          value={
            analyticsOverview?.views !== undefined
              ? analyticsOverview.views.toLocaleString()
              : "0"
          }
          change={
            comparison?.views?.changePercent !== undefined
              ? `${comparison.views.changePercent > 0 ? "+" : ""}${comparison.views.changePercent}%`
              : "0%"
          }
          trend={comparison?.views?.changePercent >= 0 ? "up" : "down"}
          icon={Eye}
          subtitle={`Current ${period}d window`}
        />
        <KpiCard
          title="Net Subscribers"
          value={
            analyticsOverview?.netSubscribers !== undefined
              ? `${analyticsOverview.netSubscribers > 0 ? "+" : ""}${analyticsOverview.netSubscribers.toLocaleString()}`
              : "0"
          }
          change={
            comparison?.netSubscribers?.changePercent !== undefined
              ? `${comparison.netSubscribers.changePercent > 0 ? "+" : ""}${comparison.netSubscribers.changePercent}%`
              : "0%"
          }
          trend={comparison?.netSubscribers?.changePercent >= 0 ? "up" : "down"}
          icon={Users}
          subtitle="Net audience change"
        />
        <KpiCard
          title="Estimated Watch Time"
          value={
            analyticsOverview?.estimatedMinutesWatched !== undefined
              ? `${Math.round(analyticsOverview.estimatedMinutesWatched / 60).toLocaleString()} hrs`
              : "0 hrs"
          }
          change={
            comparison?.estimatedMinutesWatched?.changePercent !== undefined
              ? `${comparison.estimatedMinutesWatched.changePercent > 0 ? "+" : ""}${comparison.estimatedMinutesWatched.changePercent}%`
              : "0%"
          }
          trend={comparison?.estimatedMinutesWatched?.changePercent >= 0 ? "up" : "down"}
          icon={Clock}
          subtitle="Total video watch hours"
        />
        <KpiCard
          title="Indexed Articles in DB"
          value={totalArticles.toLocaleString()}
          change={`Live MongoDB`}
          trend="up"
          icon={Sparkles}
          subtitle="Gathered by RSS collector"
        />
      </div>

      {/* Main Charts & Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Performance Chart */}
        <div className="lg:col-span-2 bg-[#202124] border border-[#3B3B3F] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-bold text-base text-[#F7F4EF]">
                Channel Views & Growth Velocity
              </h3>
              <p className="text-xs text-[#AAA5A0]">
                Daily view counts recorded by backend synchronizer
              </p>
            </div>
            <Link
              href="/analytics"
              className="text-xs font-semibold text-[#FF5A36] hover:underline flex items-center gap-1"
            >
              Deep Analytics <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="h-[280px] w-full">
            {dailyGrowthChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={dailyGrowthChart}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF5A36" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#FF5A36" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    stroke="#AAA5A0"
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis stroke="#AAA5A0" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#292A2E",
                      borderColor: "#3B3B3F",
                      borderRadius: "8px",
                      color: "#F7F4EF",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="Daily Views"
                    stroke="#FF5A36"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#viewsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-[#3B3B3F] rounded-lg">
                <AlertCircle className="w-8 h-8 text-[#AAA5A0] mb-2" />
                <p className="text-sm font-semibold text-[#F7F4EF]">
                  No Daily Analytics Synced Yet
                </p>
                <p className="text-xs text-[#AAA5A0] max-w-sm mt-1">
                  Connect your YouTube channel in Settings to populate daily channel velocity analytics.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Live Articles Feed from MongoDB */}
        <div className="bg-[#202124] border border-[#3B3B3F] rounded-xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FF5A36]" />
              <h3 className="font-heading font-bold text-base text-[#F7F4EF]">
                Live Wire Intelligence
              </h3>
            </div>
            <Link
              href="/news-intelligence"
              className="text-xs font-semibold text-[#FF5A36] hover:underline"
            >
              View All ({totalArticles})
            </Link>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[280px]">
            {liveArticles.length > 0 ? (
              liveArticles.slice(0, 5).map((article) => (
                <a
                  key={article._id}
                  href={article.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block p-3 rounded-lg bg-[#292A2E] hover:bg-[#34353A] border border-[#3B3B3F] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A36]">
                      {article.category || "GENERAL"}
                    </span>
                    <span className="text-[10px] text-[#AAA5A0]">
                      {article.publishedAt
                        ? new Date(article.publishedAt).toLocaleDateString()
                        : "Just now"}
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-[#F7F4EF] line-clamp-2 leading-snug mb-1">
                    {article.title}
                  </h4>
                  <p className="text-[11px] text-[#AAA5A0] line-clamp-1">
                    {article.description || "Wire article processed by RSS collector"}
                  </p>
                </a>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-[#3B3B3F] rounded-lg">
                <Sparkles className="w-8 h-8 text-[#AAA5A0] mb-2" />
                <p className="text-sm font-semibold text-[#F7F4EF]">
                  No Articles Collected Yet
                </p>
                <p className="text-xs text-[#AAA5A0] mt-1 mb-3">
                  Trigger the RSS collector to fetch news feeds into MongoDB.
                </p>
                <Link
                  href="/news-intelligence"
                  className="px-3 py-1.5 rounded-lg bg-[#FF5A36] text-white text-xs font-bold"
                >
                  Go to News Intelligence
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Performing Videos */}
      <div className="bg-[#202124] border border-[#3B3B3F] rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-heading font-bold text-base text-[#F7F4EF]">
              Top Performing YouTube Videos
            </h3>
            <p className="text-xs text-[#AAA5A0]">
              Ranked by total views in the current {period}-day period
            </p>
          </div>
          <Link
            href="/analytics"
            className="text-xs font-semibold text-[#FF5A36] hover:underline flex items-center gap-1"
          >
            Video Insights <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {rawTopVideos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rawTopVideos.map((video) => (
              <div
                key={video.videoId || video.id}
                className="p-4 rounded-lg bg-[#292A2E] border border-[#3B3B3F] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {(video.views || 0).toLocaleString()} Views
                    </span>
                    <span className="text-[10px] text-[#AAA5A0]">
                      {video.publishedAt
                        ? new Date(video.publishedAt).toLocaleDateString()
                        : ""}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-[#F7F4EF] line-clamp-2 mb-2">
                    {video.title}
                  </h4>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#AAA5A0] pt-2 border-t border-[#3B3B3F]">
                  <span>Watch Time: {video.watchTimeHours || 0} hrs</span>
                  <span>Likes: {(video.likes || 0).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 border border-dashed border-[#3B3B3F] rounded-lg">
            <Play className="w-8 h-8 text-[#AAA5A0] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#F7F4EF]">
              No Top Videos Recorded
            </p>
            <p className="text-xs text-[#AAA5A0] mt-1">
              Top videos will appear once YouTube channel synchronization runs.
            </p>
          </div>
        )}
      </div>
        </>
      )}
    </AppShell>
  );
}
