
import {
  getConnectedYouTubeAnalyticsClient,
} from "./youtube-api.service.js";

import {
  getMyYouTubeChannel,
} from "./youtube-api.service.js";

import YouTubeAnalytics from "./youtube-analytics.model.js";

const toNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

const formatDate = (date) => {
  return date.toISOString().slice(0, 10);
};

const getDateRange = (days = 30) => {
  const today = new Date();

  // End on yesterday to avoid incomplete daily data
  const endDate = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - 1
    )
  );

  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - days + 1);

  return {
    startDate: formatDate(startDate),
    endDate: formatDate(endDate),
  };
};

export const syncChannelAnalytics = async (days = 30) => {
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Days must be between 1 and 365");
  }

  const analytics = await getConnectedYouTubeAnalyticsClient();
  const channel = await getMyYouTubeChannel();

  const { startDate, endDate } = getDateRange(days);

  const response = await analytics.reports.query({
    ids: "channel==MINE",
    startDate,
    endDate,
    metrics: [
      "views",
      "estimatedMinutesWatched",
      "averageViewDuration",
      "averageViewPercentage",
      "subscribersGained",
      "subscribersLost",
      "likes",
      "comments",
      "shares",
    ].join(","),
    dimensions: "day",
    sort: "day",
  });

  const rows = response.data.rows ?? [];

  if (rows.length === 0) {
    return {
      channelId: channel.channelId,
      startDate,
      endDate,
      totalDays: 0,
      syncedDays: 0,
      message: "No analytics data available for this date range",
    };
  }

  const syncedAt = new Date();

  const operations = rows.map((row) => {
    const [
      date,
      views,
      estimatedMinutesWatched,
      averageViewDuration,
      averageViewPercentage,
      subscribersGained,
      subscribersLost,
      likes,
      comments,
      shares,
    ] = row;

    // YouTube returns day as YYYY-MM-DD
    const reportDate = new Date(`${date}T00:00:00.000Z`);

    return {
      updateOne: {
        filter: {
          channelId: channel.channelId,
          reportDate,
        },
        update: {
          $set: {
            metrics: {
              views: toNumber(views),
              estimatedMinutesWatched: toNumber(
                estimatedMinutesWatched
              ),
              averageViewDuration: toNumber(
                averageViewDuration
              ),
              averageViewPercentage: toNumber(
                averageViewPercentage
              ),
              subscribersGained: toNumber(subscribersGained),
              subscribersLost: toNumber(subscribersLost),
              likes: toNumber(likes),
              comments: toNumber(comments),
              shares: toNumber(shares),
            },
            lastSyncedAt: syncedAt,
          },
          $setOnInsert: {
            channelId: channel.channelId,
            reportDate,
          },
        },
        upsert: true,
      },
    };
  });

  const result = await YouTubeAnalytics.bulkWrite(
    operations,
    { ordered: false }
  );

  return {
    channelId: channel.channelId,
    startDate,
    endDate,
    totalDays: rows.length,
    syncedDays: rows.length,
    inserted: result.upsertedCount,
    updated: result.modifiedCount,
    syncedAt,
    message: "YouTube channel analytics synced successfully",
  };
};
