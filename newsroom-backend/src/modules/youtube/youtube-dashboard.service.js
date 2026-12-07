
import { getGrowthIntelligenceData } from "./youtube-growth-intelligence.service.js";
import YouTubeGrowthReport from "./youtube-growth-report.model.js";

export const getYouTubeDashboard = async ({
  channelId,
  days = 30,
} = {}) => {
  if (!channelId) {
    const error = new Error("Channel ID is required");
    error.statusCode = 400;
    throw error;
  }

  // Fetch analytics and latest AI report in parallel.
  const [growthData, latestReport] = await Promise.all([
    getGrowthIntelligenceData({
      channelId,
      days,
    }),

    YouTubeGrowthReport.findOne({
      channelId,
      status: "COMPLETED",
    })
      .select(
        "reportDate periodDays status analysis dataAvailability ai generatedAt"
      )
      .sort({ reportDate: -1 })
      .lean(),
  ]);

  return {
    generatedAt: new Date().toISOString(),

    channelId,

    period: growthData.period,

    dataAvailability: growthData.dataAvailability,

    analytics: growthData.intelligenceData,

    latestGrowthReport: latestReport
      ? {
          reportId: latestReport._id,
          reportDate: latestReport.reportDate,
          periodDays: latestReport.periodDays,
          status: latestReport.status,
          analysis: latestReport.analysis,
          dataAvailability: latestReport.dataAvailability,
          generatedAt: latestReport.generatedAt,
          ai: latestReport.ai,
        }
      : null,
  };
};
