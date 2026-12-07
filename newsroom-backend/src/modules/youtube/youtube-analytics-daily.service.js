
import YouTubeAnalytics from "./youtube-analytics.model.js";

export const getDailyChannelAnalytics = async ({
  channelId,
  days = 30,
}) => {
  if (!channelId) {
    throw new Error("Channel ID is required");
  }

  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Days must be between 1 and 365");
  }

  const today = new Date();

  const endDate = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - 1
    )
  );

  const startDate = new Date(endDate);
  startDate.setUTCDate(
    startDate.getUTCDate() - days + 1
  );

  const records = await YouTubeAnalytics.find({
    channelId,
    reportDate: {
      $gte: startDate,
      $lte: endDate,
    },
  })
    .select("reportDate metrics")
    .sort({ reportDate: 1 })
    .lean();

  // Map database records by UTC date
  const recordsMap = new Map();

  for (const record of records) {
    const date = record.reportDate.toISOString().slice(0, 10);
    recordsMap.set(date, record);
  }

  const dailyData = [];

  // Include missing dates so charts have a continuous timeline
  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + i);

    const dateString = date.toISOString().slice(0, 10);
    const record = recordsMap.get(dateString);

    dailyData.push({
      date: dateString,
      hasData: Boolean(record),

      metrics: record
        ? {
            views: Number(record.metrics?.views ?? 0),
            estimatedMinutesWatched: Number(
              record.metrics?.estimatedMinutesWatched ?? 0
            ),
            subscribersGained: Number(
              record.metrics?.subscribersGained ?? 0
            ),
            subscribersLost: Number(
              record.metrics?.subscribersLost ?? 0
            ),
            likes: Number(record.metrics?.likes ?? 0),
            comments: Number(record.metrics?.comments ?? 0),
            shares: Number(record.metrics?.shares ?? 0),
          }
        : null,
    });
  }

  return {
    channelId,
    period: {
      days,
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
    },
    totalRecords: records.length,
    dailyData,
  };
};
