
import { getChannelAnalyticsOverview } from "./youtube-analytics-read.service.js";
import { getDailyChannelAnalytics } from "./youtube-analytics-daily.service.js";
import { getTopPerformingVideos } from "./youtube-top-videos.service.js";
import { getTrafficSources } from "./youtube-traffic-sources.service.js";
import { getPublishingPattern } from "./youtube-publishing-pattern.service.js";
import { getCategoryPerformance } from "./youtube-category-performance.service.js";

const ALLOWED_DAYS = [7, 14, 30, 60, 90, 180, 365];

const getModuleResult = (result) => {
  if (result.status === "fulfilled") {
    return {
      status: "SUCCESS",
      data: result.value,
    };
  }

  return {
    status: "UNAVAILABLE",
    data: null,
    error: result.reason?.message || "Unable to retrieve data",
  };
};

export const getGrowthIntelligenceData = async ({
  channelId,
  days = 30,
} = {}) => {
  days = Number(days);

  if (!channelId) {
    const error = new Error("Channel ID is required");
    error.statusCode = 400;
    throw error;
  }

  if (!ALLOWED_DAYS.includes(days)) {
    const error = new Error(
      `days must be one of: ${ALLOWED_DAYS.join(", ")}`
    );
    error.statusCode = 400;
    throw error;
  }

  const results = await Promise.allSettled([
    getChannelAnalyticsOverview({ channelId, days }),

    getDailyChannelAnalytics({ channelId, days }),

    getTopPerformingVideos({
      channelId,
      days,
      limit: 10,
      sortBy: "views",
      order: "desc",
    }),

    getTrafficSources({ days }),

    getPublishingPattern({ channelId, days }),

    getCategoryPerformance({ channelId, days }),
  ]);

  const [
    channelOverview,
    dailyAnalytics,
    topVideos,
    trafficSources,
    publishingPattern,
    categoryPerformance,
  ] = results.map(getModuleResult);

  const successfulModules = results.filter(
    (result) => result.status === "fulfilled"
  ).length;

  return {
    generatedAt: new Date().toISOString(),

    period: {
      days,
    },

    dataAvailability: {
      totalModules: results.length,
      successfulModules,
      unavailableModules: results.length - successfulModules,
      isComplete: successfulModules === results.length,
    },

    intelligenceData: {
      channelOverview,
      dailyAnalytics,
      topVideos,
      trafficSources,
      publishingPattern,
      categoryPerformance,
    },
  };
};
