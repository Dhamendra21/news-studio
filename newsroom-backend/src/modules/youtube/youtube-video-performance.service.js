
import Video from "./videos/video.model.js";
import YouTubeVideoAnalytics from "./youtube-video-analytics.model.js";

const ALLOWED_DAYS = [7, 14, 30, 60, 90, 180, 365];

const getUtcDate = (date) => {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate()
    )
  );
};

const round = (value, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

const emptyMetrics = () => ({
  views: 0,
  estimatedMinutesWatched: 0,
  averageViewDuration: 0,
  averageViewPercentage: 0,
  subscribersGained: 0,
  subscribersLost: 0,
  netSubscribers: 0,
  likes: 0,
  comments: 0,
  shares: 0,
  engagementRate: 0,
});

export const getVideoPerformance = async ({
  channelId,
  videoId,
  days = 30,
}) => {
  if (!ALLOWED_DAYS.includes(Number(days))) {
    const error = new Error(
      `days must be one of: ${ALLOWED_DAYS.join(", ")}`
    );
    error.statusCode = 400;
    throw error;
  }

  const video = await Video.findOne({
    videoId,
    channelId,
    isActive: true,
  }).lean();

  if (!video) {
    const error = new Error(
      "Video not found in the connected YouTube channel"
    );
    error.statusCode = 404;
    throw error;
  }

  // Analytics data is considered complete only up to yesterday (UTC).
  const todayUtc = getUtcDate(new Date());
  const endDate = new Date(todayUtc);
  endDate.setUTCDate(endDate.getUTCDate() - 1);

  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - Number(days) + 1);

  const records = await YouTubeVideoAnalytics.find({
    channelId,
    videoId,
    reportDate: {
      $gte: startDate,
      $lt: new Date(endDate.getTime() + 24 * 60 * 60 * 1000),
    },
  })
    .sort({ reportDate: 1 })
    .lean();

  const totals = records.reduce(
    (acc, record) => {
      const metrics = record.metrics || {};

      acc.views += metrics.views || 0;
      acc.estimatedMinutesWatched +=
        metrics.estimatedMinutesWatched || 0;

      acc.subscribersGained += metrics.subscribersGained || 0;
      acc.subscribersLost += metrics.subscribersLost || 0;

      acc.likes += metrics.likes || 0;
      acc.comments += metrics.comments || 0;
      acc.shares += metrics.shares || 0;

      // Weight averages by daily views.
      const views = metrics.views || 0;

      acc.weightedAverageViewDuration +=
        (metrics.averageViewDuration || 0) * views;

      acc.weightedAverageViewPercentage +=
        (metrics.averageViewPercentage || 0) * views;

      return acc;
    },
    {
      views: 0,
      estimatedMinutesWatched: 0,
      subscribersGained: 0,
      subscribersLost: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      weightedAverageViewDuration: 0,
      weightedAverageViewPercentage: 0,
    }
  );

  const averageViewDuration =
    totals.views > 0
      ? totals.weightedAverageViewDuration / totals.views
      : 0;

  const averageViewPercentage =
    totals.views > 0
      ? totals.weightedAverageViewPercentage / totals.views
      : 0;

  const totalEngagements =
    totals.likes + totals.comments + totals.shares;

  const summary = {
    views: totals.views,
    estimatedMinutesWatched: round(
      totals.estimatedMinutesWatched
    ),
    averageViewDuration: round(averageViewDuration),
    averageViewPercentage: round(averageViewPercentage),
    subscribersGained: totals.subscribersGained,
    subscribersLost: totals.subscribersLost,
    netSubscribers:
      totals.subscribersGained - totals.subscribersLost,
    likes: totals.likes,
    comments: totals.comments,
    shares: totals.shares,
    engagementRate:
      totals.views > 0
        ? round((totalEngagements / totals.views) * 100)
        : 0,
  };

  // Build a complete date range, including days with no analytics record.
  const recordsByDate = new Map(
    records.map((record) => [
      getUtcDate(new Date(record.reportDate))
        .toISOString()
        .slice(0, 10),
      record,
    ])
  );

  const daily = [];

  for (
    let date = new Date(startDate);
    date <= endDate;
    date.setUTCDate(date.getUTCDate() + 1)
  ) {
    const dateKey = date.toISOString().slice(0, 10);
    const record = recordsByDate.get(dateKey);

    if (!record) {
      daily.push({
        date: dateKey,
        hasData: false,
        metrics: null,
      });
      continue;
    }

    const metrics = record.metrics || {};

    daily.push({
      date: dateKey,
      hasData: true,
      metrics: {
        views: metrics.views || 0,
        estimatedMinutesWatched:
          metrics.estimatedMinutesWatched || 0,
        averageViewDuration: metrics.averageViewDuration || 0,
        averageViewPercentage:
          metrics.averageViewPercentage || 0,
        subscribersGained: metrics.subscribersGained || 0,
        subscribersLost: metrics.subscribersLost || 0,
        likes: metrics.likes || 0,
        comments: metrics.comments || 0,
        shares: metrics.shares || 0,
      },
    });
  }

  return {
    video: {
      videoId: video.videoId,
      title: video.title,
      description: video.description,
      thumbnails: video.thumbnails,
      publishedAt: video.publishedAt,
      duration: video.duration,
    },
    period: {
      days: Number(days),
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
    },
    dataAvailability: {
      totalDays: Number(days),
      daysWithData: records.length,
      daysWithoutData: Number(days) - records.length,
      hasAnyData: records.length > 0,
    },
    summary,
    daily,
  };
};
