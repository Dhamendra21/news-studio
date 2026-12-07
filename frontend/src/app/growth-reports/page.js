"use client";

import { useState } from "react";
import AppShell from "@/components/layout/AppShell";
import StatusBadge from "@/components/ui/StatusBadge";
import ErrorState from "@/components/ui/ErrorState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectDashboardPeriod,
  setDashboardPeriod,
} from "@/store/slices/uiSlice";

// Endpoints
import {
  useGetDailyReportsQuery,
  useGenerateDailyReportMutation,
} from "@/services/api/endpoints/reportsApi";
import {
  useGetYouTubeDashboardQuery,
  useGetDailyAnalyticsQuery,
  useGetTrafficSourcesQuery,
  useGetTopVideosQuery,
  useGetPublishingPatternQuery,
} from "@/services/api/endpoints/youtubeApi";

// Modular Growth Report Components
import GrowthReportHeader from "@/components/growth-reports/GrowthReportHeader";
import ExecutiveSummary from "@/components/growth-reports/ExecutiveSummary";
import GrowthKpiGrid from "@/components/growth-reports/GrowthKpiGrid";
import ChannelPerformanceSection from "@/components/growth-reports/ChannelPerformanceSection";
import DiscoveryIntelligence from "@/components/growth-reports/DiscoveryIntelligence";
import ContentIntelligence from "@/components/growth-reports/ContentIntelligence";
import PublishingIntelligence from "@/components/growth-reports/PublishingIntelligence";
import GrowthActionPlan from "@/components/growth-reports/GrowthActionPlan";
import DataQualityNotice from "@/components/growth-reports/DataQualityNotice";
import FormattedMarkdown from "@/components/ui/FormattedMarkdown";

import {
  FileText,
  Calendar,
  Clock,
  Radio,
  Sparkles,
  Cpu,
  ChevronRight,
  Layers,
} from "lucide-react";

export default function GrowthReportsPage() {
  const dispatch = useAppDispatch();
  const period = useAppSelector(selectDashboardPeriod);

  // RTK Query: Report History & Generation
  const {
    data: reportsResponse,
    isLoading: isReportsLoading,
    refetch: refetchReports,
    isError: isReportsError,
    error: reportsError,
  } = useGetDailyReportsQuery();

  const [generateReportTrigger, { isLoading: isGenerating }] =
    useGenerateDailyReportMutation();

  // RTK Query: Live Channel Data for Section Visualization
  const { data: dashboardData } = useGetYouTubeDashboardQuery(period);
  const { data: dailyData } = useGetDailyAnalyticsQuery(period);
  const { data: trafficData } = useGetTrafficSourcesQuery(period);
  const { data: topVideosData } = useGetTopVideosQuery(period);
  const { data: publishingPatternData } = useGetPublishingPatternQuery();

  const reportsList = reportsResponse?.reports || [];
  const [selectedReportId, setSelectedReportId] = useState(null);

  // Active Report Selection
  const activeReport =
    reportsList.find((r) => r._id === selectedReportId) ||
    reportsList[0] ||
    null;

  const handleGenerate = async () => {
    try {
      await generateReportTrigger().unwrap();
      refetchReports();
    } catch (e) {
      alert(`Report generation failed: ${e?.data?.message || e.message}`);
    }
  };

  // Extract structured analysis fields or detect legacy string
  const isStructured =
    typeof activeReport?.analysis === "object" && activeReport?.analysis !== null;
  const analysisObj = isStructured ? activeReport.analysis : null;
  const legacyMarkdown = typeof activeReport?.analysis === "string" ? activeReport.analysis : null;

  // Extract ground-truth analytics from dashboard endpoint
  const overview =
    dashboardData?.analytics?.channelOverview?.data?.currentPeriod || null;
  const comparison =
    dashboardData?.analytics?.channelOverview?.data?.comparison || null;

  return (
    <AppShell>
      {/* Header with Period & Export actions */}
      <GrowthReportHeader
        report={activeReport}
        selectedPeriod={period}
        onPeriodChange={(val) => dispatch(setDashboardPeriod(val))}
        onGenerate={handleGenerate}
        isGenerating={isGenerating}
      />

      {isReportsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <CardSkeleton count={3} />
        </div>
      ) : isReportsError ? (
        <ErrorState
          title="Could Not Load Growth Reports"
          message={
            reportsError?.data?.message ||
            "Ensure backend is running and YouTube is connected."
          }
          onRetry={refetchReports}
        />
      ) : reportsList.length === 0 ? (
        <div className="text-center py-16 bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6">
          <Cpu className="w-10 h-10 text-[#FF5A36] mx-auto mb-3 animate-pulse" />
          <h3 className="font-heading font-bold text-base text-[#F7F4EF] mb-1">
            No AI Growth Reports in Database
          </h3>
          <p className="text-xs text-[#AAA5A0] max-w-md mx-auto mb-4">
            Synthesize an executive YouTube growth report using your channel's verified metrics and Gemini AI.
          </p>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-4 py-2 rounded-lg bg-[#FF5A36] hover:bg-[#E44825] text-white text-xs font-bold transition-colors"
          >
            {isGenerating ? "Synthesizing..." : "Generate Report with Gemini"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* History Sidebar */}
          <div className="space-y-3 no-print">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#3B3B3F]">
              <span className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wider">
                Report Archive ({reportsList.length})
              </span>
            </div>

            <div className="space-y-2 max-h-[700px] overflow-y-auto pr-1 scrollbar-none">
              {reportsList.map((rep) => {
                const isSelected = activeReport?._id === rep._id;
                const headline =
                  typeof rep.analysis === "object"
                    ? rep.analysis?.headline
                    : rep.reportDate || "Channel Debrief";

                return (
                  <div
                    key={rep._id}
                    onClick={() => setSelectedReportId(rep._id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-[#292A2E] border-[#FF5A36] shadow-sm"
                        : "bg-[#202124] border-[#3B3B3F] hover:border-[#FF5A36]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <span className="text-[11px] font-bold text-[#F7F4EF]">
                        {rep.reportDate ||
                          (rep.createdAt
                            ? new Date(rep.createdAt).toLocaleDateString()
                            : "Recent")}
                      </span>
                      <StatusBadge status={rep.status || "COMPLETED"} />
                    </div>

                    <p className="text-xs text-[#AAA5A0] line-clamp-2 leading-snug">
                      {headline}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Editorial Intelligence Canvas (3 Columns) */}
          <div className="lg:col-span-3">
            {activeReport && (
              <div>
                {/* SECTION A — EXECUTIVE SUMMARY */}
                <ExecutiveSummary
                  headline={
                    analysisObj?.headline ||
                    (legacyMarkdown ? "Executive Growth Debrief" : "")
                  }
                  summary={
                    analysisObj?.executiveSummary?.summary ||
                    (legacyMarkdown ? legacyMarkdown.slice(0, 450) : "")
                  }
                  mainObservation={
                    analysisObj?.executiveSummary?.mainObservation
                  }
                  highlights={analysisObj?.executiveSummary?.highlights}
                  reportDate={activeReport.reportDate}
                  periodDays={activeReport.periodDays || period}
                />

                {/* Legacy Markdown Fallback Box if report was generated in older string format */}
                {legacyMarkdown && (
                  <div className="bg-[#171719] p-6 rounded-2xl border border-[#3B3B3F] mb-8">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[#3B3B3F]">
                      <FileText className="w-4 h-4 text-[#FF5A36]" />
                      <h4 className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wider">
                        Archived AI Analysis (Full Text)
                      </h4>
                    </div>
                    <FormattedMarkdown content={legacyMarkdown} />
                  </div>
                )}

                {/* SECTION B — KPI GRID (GROUND TRUTH) */}
                <GrowthKpiGrid
                  overview={overview}
                  comparison={comparison}
                  periodDays={activeReport.periodDays || period}
                />

                {/* SECTION C — CHANNEL PERFORMANCE CHARTS */}
                <ChannelPerformanceSection dailyAnalytics={dailyData} />

                {/* SECTION D — DISCOVERY INTELLIGENCE */}
                <DiscoveryIntelligence
                  trafficSources={trafficData}
                  insights={analysisObj?.insights}
                />

                {/* SECTION E — CONTENT INTELLIGENCE */}
                <ContentIntelligence topVideos={topVideosData} />

                {/* SECTION F — PUBLISHING INTELLIGENCE */}
                <PublishingIntelligence
                  publishingPattern={publishingPatternData}
                />

                {/* SECTION G — GROWTH ACTION PLAN */}
                <GrowthActionPlan
                  recommendations={analysisObj?.recommendations}
                />

                {/* SECTION H — DATA QUALITY NOTICE */}
                <DataQualityNotice
                  dataAvailability={activeReport.dataAvailability}
                  limitations={analysisObj?.limitations}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
