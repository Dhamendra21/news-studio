
import YouTubeAnalytics from "./youtube-analytics.model.js";

const toNumber = (value) => Number(value ?? 0);

const getDateRange = (days) => {
  const today = new Date();

  // Last completed UTC day
  const currentEnd = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - 1
    )
  );

  const currentStart = new Date(currentEnd);
  currentStart.setUTCDate(
    currentStart.getUTCDate() - days + 1
  );

  const previousEnd = new Date(currentStart);
  previousEnd.setUTCDate(
    previousEnd.getUTCDate() - 1
  );

  const previousStart = new Date(previousEnd);
  previousStart.setUTCDate(
    previousStart.getUTCDate() - days + 1
  );

  return {
    currentStart,
    currentEnd,
    previousStart,
    previousEnd,
  };
};

const calculateMetrics = (records) => {
  const totals = {
    views: 0,
    estimatedMinutesWatched: 0,
    subscribersGained: 0,
    subscribersLost: 0,
    likes: 0,
    comments: 0,
    shares: 0,
  };

  let weightedDuration = 0;
  let weightedPercentage = 0;

  for (const record of records) {
    const metrics = record.metrics ?? {};
    const views = toNumber(metrics.views);

    totals.views += views;
    totals.estimatedMinutesWatched += toNumber(
      metrics.estimatedMinutesWatched
    );

    totals.subscribersGained += toNumber(
      metrics.subscribersGained
    );

    totals.subscribersLost += toNumber(
      metrics.subscribersLost
    );

    totals.likes += toNumber(metrics.likes);
    totals.comments += toNumber(metrics.comments);
    totals.shares += toNumber(metrics.shares);

    weightedDuration +=
      toNumber(metrics.averageViewDuration) * views;

    weightedPercentage +=
      toNumber(metrics.averageViewPercentage) * views;
  }

  return {
    ...totals,

    netSubscribers:
      totals.subscribersGained - totals.subscribersLost,

    averageViewDuration:
      totals.views > 0
        ? Number((weightedDuration / totals.views).toFixed(2))
        : 0,

    averageViewPercentage:
      totals.views > 0
        ? Number((weightedPercentage / totals.views).toFixed(2))
        : 0,

    daysWithData: records.length,
  };
};

const calculateChange = (current, previous) => {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return Number(
    (((current - previous) / previous) * 100).toFixed(2)
  );
};

const buildComparison = (current, previous) => {
  const fields = [
    "views",
    "estimatedMinutesWatched",
    "subscribersGained",
    "subscribersLost",
    "netSubscribers",
    "likes",
    "comments",
    "shares",
    "averageViewDuration",
    "averageViewPercentage",
  ];

  const comparison = {};

  for (const field of fields) {
    comparison[field] = {
      current: current[field],
      previous: previous[field],
      changePercent: calculateChange(
        current[field],
        previous[field]
      ),
    };
  }

  return comparison;
};

export const getChannelAnalyticsOverview = async ({
  channelId,
  days = 30,
}) => {
  if (!channelId) {
    throw new Error("Channel ID is required");
  }

  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Days must be between 1 and 365");
  }

  const {
    currentStart,
    currentEnd,
    previousStart,
    previousEnd,
  } = getDateRange(days);

  const records = await YouTubeAnalytics.find({
    channelId,
    reportDate: {
      $gte: previousStart,
      $lte: currentEnd,
    },
  })
    .select("reportDate metrics")
    .sort({ reportDate: 1 })
    .lean();

  const currentRecords = records.filter(
    (record) =>
      record.reportDate >= currentStart &&
      record.reportDate <= currentEnd
  );

  const previousRecords = records.filter(
    (record) =>
      record.reportDate >= previousStart &&
      record.reportDate <= previousEnd
  );

  const current = calculateMetrics(currentRecords);
  const previous = calculateMetrics(previousRecords);

  return {
    period: {
      days,
      current: {
        startDate: currentStart.toISOString().slice(0, 10),
        endDate: currentEnd.toISOString().slice(0, 10),
      },
      previous: {
        startDate: previousStart.toISOString().slice(0, 10),
        endDate: previousEnd.toISOString().slice(0, 10),
      },
    },

    currentPeriod: current,
    previousPeriod: previous,

    comparison: buildComparison(current, previous),

    dataAvailability: {
      currentDaysAvailable: current.daysWithData,
      previousDaysAvailable: previous.daysWithData,
    },
  };
};
