
import Video from "./videos/video.model.js";
import YouTubeVideoAnalytics from "./youtube-video-analytics.model.js";

const ALLOWED_DAYS = [7, 14, 30, 60, 90, 180, 365];

const round = (value, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export const getCategoryPerformance = async ({
  channelId,
  days = 30,
} = {}) => {
  days = Number(days);

  if (!ALLOWED_DAYS.includes(days)) {
    const error = new Error(
      `days must be one of: ${ALLOWED_DAYS.join(", ")}`
    );
    error.statusCode = 400;
    throw error;
  }

  const endDate = new Date();
  endDate.setUTCHours(0, 0, 0, 0);
  endDate.setUTCDate(endDate.getUTCDate() - 1);

  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - days + 1);

  const videos = await Video.find({
    channelId,
    isActive: true,
  })
    .select("videoId title categoryId")
    .lean();

  if (!videos.length) {
    return {
      period: {
        days,
        startDate: startDate.toISOString().slice(0, 10),
        endDate: endDate.toISOString().slice(0, 10),
      },
      summary: {
        totalVideos: 0,
        totalCategories: 0,
        totalViews: 0,
        estimatedMinutesWatched: 0,
      },
      categories: [],
      dataAvailability: {
        hasData: false,
        message: "No uploaded videos are available for analysis.",
      },
    };
  }

  const videoMap = new Map(
    videos.map((video) => [
      video.videoId,
      {
        title: video.title,
        categoryId: video.categoryId || "UNKNOWN",
      },
    ])
  );

  const analytics = await YouTubeVideoAnalytics.find({
    channelId,
    videoId: { $in: videos.map((video) => video.videoId) },
    reportDate: {
      $gte: startDate,
      $lt: new Date(endDate.getTime() + 86400000),
    },
  }).lean();

  const categoryMap = new Map();

  for (const record of analytics) {
    const video = videoMap.get(record.videoId);
    if (!video) continue;

    const categoryId = String(video.categoryId);

    if (!categoryMap.has(categoryId)) {
      categoryMap.set(categoryId, {
        categoryId,
        totalViews: 0,
        estimatedMinutesWatched: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        subscribersGained: 0,
        subscribersLost: 0,
        weightedDuration: 0,
        weightedPercentage: 0,
        videoIds: new Set(),
      });
    }

    const category = categoryMap.get(categoryId);
    const metrics = record.metrics || {};
    const views = Number(metrics.views) || 0;

    category.totalViews += views;
    category.estimatedMinutesWatched +=
      Number(metrics.estimatedMinutesWatched) || 0;
    category.likes += Number(metrics.likes) || 0;
    category.comments += Number(metrics.comments) || 0;
    category.shares += Number(metrics.shares) || 0;
    category.subscribersGained +=
      Number(metrics.subscribersGained) || 0;
    category.subscribersLost +=
      Number(metrics.subscribersLost) || 0;

    category.weightedDuration +=
      (Number(metrics.averageViewDuration) || 0) * views;

    category.weightedPercentage +=
      (Number(metrics.averageViewPercentage) || 0) * views;

    category.videoIds.add(record.videoId);
  }

  const categories = Array.from(categoryMap.values())
    .map((category) => {
      const engagements =
        category.likes + category.comments + category.shares;

      return {
        categoryId: category.categoryId,
        videosAnalyzed: category.videoIds.size,
        views: category.totalViews,
        estimatedMinutesWatched: round(
          category.estimatedMinutesWatched
        ),
        averageViewDuration:
          category.totalViews > 0
            ? round(category.weightedDuration / category.totalViews)
            : 0,
        averageViewPercentage:
          category.totalViews > 0
            ? round(category.weightedPercentage / category.totalViews)
            : 0,
        likes: category.likes,
        comments: category.comments,
        shares: category.shares,
        subscribersGained: category.subscribersGained,
        subscribersLost: category.subscribersLost,
        engagementRate:
          category.totalViews > 0
            ? round((engagements / category.totalViews) * 100)
            : 0,
      };
    })
    .sort((a, b) => b.views - a.views);

  const totalViews = categories.reduce(
    (sum, category) => sum + category.views,
    0
  );

  const totalWatchTime = categories.reduce(
    (sum, category) =>
      sum + category.estimatedMinutesWatched,
    0
  );

  return {
    period: {
      days,
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
    },
    summary: {
      totalVideos: videos.length,
      totalCategories: categories.length,
      totalViews,
      estimatedMinutesWatched: round(totalWatchTime),
    },
    categories,
    dataAvailability: {
      hasData: analytics.length > 0,
      analyticsRecords: analytics.length,
    },
  };
};
