"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectDashboardPeriod,
  setDashboardPeriod,
} from "@/store/slices/uiSlice";
import AppShell from "@/components/layout/AppShell";
import PeriodFilter from "@/components/ui/PeriodFilter";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import ErrorState from "@/components/ui/ErrorState";

// Analytics Components
import GrowthKpiGrid from "@/components/growth-reports/GrowthKpiGrid";
import PerformanceTrendsSection from "@/components/analytics/PerformanceTrendsSection";
import AudienceIntelligenceSection from "@/components/analytics/AudienceIntelligenceSection";
import ContentIntelligence from "@/components/growth-reports/ContentIntelligence";
import DiscoveryIntelligence from "@/components/growth-reports/DiscoveryIntelligence";
import PublishingIntelligence from "@/components/growth-reports/PublishingIntelligence";
import EngagementIntelligenceSection from "@/components/analytics/EngagementIntelligenceSection";
import SubscriberGrowthSection from "@/components/analytics/SubscriberGrowthSection";
import GrowthIntelligenceOverview from "@/components/analytics/GrowthIntelligenceOverview";
import DataQualityNotice from "@/components/growth-reports/DataQualityNotice";

import {
  useGetYouTubeDashboardQuery,
  useGetDailyAnalyticsQuery,
  useGetTrafficSourcesQuery,
  useGetTopVideosQuery,
  useGetCategoryPerformanceQuery,
  useGetPublishingPatternQuery,
} from "@/services/api/endpoints/youtubeApi";

import { Radio, RefreshCw, BarChart2 } from "lucide-react";

export default function GrowthAnalyticsPage() {
  const dispatch = useAppDispatch();
  const period = useAppSelector(selectDashboardPeriod);

  // RTK Query calls bound to verified backend endpoints
  const {
    data: dashboardData,
    isLoading: isDashLoading,
    refetch: refetchDash,
    isError: isDashError,
    error: dashError,
  } = useGetYouTubeDashboardQuery(period);

  const {
    data: dailyData,
    isLoading: isDailyLoading,
    refetch: refetchDaily,
  } = useGetDailyAnalyticsQuery(period);

  const {
    data: trafficData,
    isLoading: isTrafficLoading,
    refetch: refetchTraffic,
  } = useGetTrafficSourcesQuery(period);

  const {
    data: topVideosData,
    isLoading: isVideosLoading,
    refetch: refetchVideos,
  } = useGetTopVideosQuery(period);

  const {
    data: categoryData,
    isLoading: isCatLoading,
    refetch: refetchCat,
  } = useGetCategoryPerformanceQuery(period);

  const {
    data: publishingPatternData,
    isLoading: isPubLoading,
    refetch: refetchPub,
  } = useGetPublishingPatternQuery(period);

  const isGlobalLoading = isDashLoading && !dashboardData;

  const handleRefreshAll = () => {
    refetchDash();
    refetchDaily();
    refetchTraffic();
    refetchVideos();
    refetchCat();
    refetchPub();
  };

  const overview =
    dashboardData?.analytics?.channelOverview?.data?.currentPeriod || null;
  const comparison =
    dashboardData?.analytics?.channelOverview?.data?.comparison || null;
  const latestReport = dashboardData?.latestGrowthReport || null;
  const dataAvailability = dashboardData?.dataAvailability || null;

  return (
    <AppShell>
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#3B3B3F]">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A36] bg-[#FF5A36]/10 px-2 py-0.5 rounded-full border border-[#FF5A36]/20">
              Channel Intelligence
            </span>
            <span className="text-xs text-[#AAA5A0] font-medium flex items-center gap-1">
              <Radio className="w-3 h-3 text-emerald-400" />
              Connected YouTube Channel
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              LIVE YOUTUBE DATA
            </span>
          </div>

          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#F7F4EF] tracking-tight">
            YouTube Channel Growth Analytics
          </h1>
          <p className="text-xs text-[#AAA5A0] mt-1">
            Ground-truth telemetry, discovery diagnostics, publishing velocity, and audience retention
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <PeriodFilter
            selected={period}
            onChange={(val) => dispatch(setDashboardPeriod(val))}
          />

          <button
            onClick={handleRefreshAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#202124] hover:bg-[#292A2E] border border-[#3B3B3F] text-xs font-semibold text-[#F7F4EF] transition-colors"
            title="Refresh All Analytics"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#AAA5A0]" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {isGlobalLoading ? (
        <LoadingSpinner
          size="lg"
          message="Synchronizing comprehensive YouTube intelligence telemetry..."
          fullScreen={true}
        />
      ) : isDashError ? (
        <ErrorState
          title="Could Not Retrieve Channel Analytics"
          message={
            dashError?.data?.message ||
            "Please ensure the YouTube channel is connected in Settings."
          }
          onRetry={handleRefreshAll}
        />
      ) : (
        <div>
          {/* SECTION A — OVERVIEW & 8 GROUND-TRUTH KPIS */}
          <GrowthKpiGrid
            overview={overview}
            comparison={comparison}
            periodDays={period}
          />

          {/* SECTION B — CHANNEL PERFORMANCE TRAJECTORY */}
          <PerformanceTrendsSection dailyData={dailyData} />

          {/* SECTION C — AUDIENCE INTELLIGENCE */}
          <AudienceIntelligenceSection />

          {/* SECTION D — CONTENT INTELLIGENCE & TOP VIDEOS */}
          <ContentIntelligence topVideos={topVideosData} />

          {/* SECTION E — DISCOVERY INTELLIGENCE & TRAFFIC SOURCES */}
          <DiscoveryIntelligence
            trafficSources={trafficData}
            insights={latestReport?.analysis?.insights}
          />

          {/* SECTION F — PUBLISHING INTELLIGENCE & UPLOAD VELOCITY */}
          <PublishingIntelligence publishingPattern={publishingPatternData} />

          {/* SECTION G — ENGAGEMENT INTELLIGENCE & CATEGORY DYNAMICS */}
          <EngagementIntelligenceSection
            overview={overview}
            categoryData={categoryData}
            topVideos={topVideosData}
          />

          {/* SECTION H — SUBSCRIBER GROWTH DYNAMICS */}
          <SubscriberGrowthSection
            overview={overview}
            comparison={comparison}
            dailyData={dailyData}
          />

          {/* SECTION I — AI GROWTH INTELLIGENCE OVERVIEW */}
          <GrowthIntelligenceOverview latestReport={latestReport} />

          {/* SECTION J — DATA QUALITY & TELEMETRY LIMITATIONS */}
          <DataQualityNotice
            dataAvailability={dataAvailability}
            limitations={latestReport?.analysis?.limitations}
          />
        </div>
      )}
    </AppShell>
  );
}
