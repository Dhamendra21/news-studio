
import Video from "./videos/video.model.js";

const ALLOWED_DAYS = [7, 14, 30, 60, 90, 180, 365];
const TIMEZONE = "Asia/Kolkata";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const getLocalParts = (date) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    weekday: "long",
    hour: "2-digit",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  return Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );
};

const getNumber = (value) => Number(value) || 0;

const createBuckets = (labels) =>
  labels.map((label) => ({
    label,
    uploads: 0,
    totalLifetimeViews: 0,
    averageLifetimeViews: 0,
  }));

const finalizeBuckets = (buckets) =>
  buckets.map((bucket) => ({
    ...bucket,
    averageLifetimeViews:
      bucket.uploads > 0
        ? Math.round(bucket.totalLifetimeViews / bucket.uploads)
        : 0,
  }));

export const getPublishingPattern = async ({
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
  const startDate = new Date(
    endDate.getTime() - days * 24 * 60 * 60 * 1000
  );

  const videos = await Video.find({
    channelId,
    isActive: true,
    publishedAt: {
      $gte: startDate,
      $lte: endDate,
    },
  })
    .select("videoId title publishedAt statistics.views")
    .sort({ publishedAt: 1 })
    .lean();

  const weekdayBuckets = createBuckets(WEEKDAYS);

  const hourLabels = Array.from(
    { length: 24 },
    (_, hour) => `${String(hour).padStart(2, "0")}:00`
  );

  const hourBuckets = createBuckets(hourLabels);

  const uploadDates = new Set();

  let totalLifetimeViews = 0;

  for (const video of videos) {
    if (!video.publishedAt) continue;

    const parts = getLocalParts(new Date(video.publishedAt));

    const weekdayIndex = WEEKDAYS.indexOf(parts.weekday);
    const hourIndex = Number(parts.hour);

    if (
      weekdayIndex < 0 ||
      hourIndex < 0 ||
      hourIndex > 23
    ) {
      continue;
    }

    const views = getNumber(video.statistics?.views);

    weekdayBuckets[weekdayIndex].uploads += 1;
    weekdayBuckets[weekdayIndex].totalLifetimeViews += views;

    hourBuckets[hourIndex].uploads += 1;
    hourBuckets[hourIndex].totalLifetimeViews += views;

    uploadDates.add(
      `${parts.year}-${parts.month}-${parts.day}`
    );

    totalLifetimeViews += views;
  }

  const weekdayDistribution = finalizeBuckets(weekdayBuckets);
  const hourlyDistribution = finalizeBuckets(hourBuckets);

  const getBestBucket = (buckets) => {
    const populated = buckets.filter(
      (bucket) => bucket.uploads > 0
    );

    if (!populated.length) return null;

    return [...populated].sort(
      (a, b) =>
        b.averageLifetimeViews - a.averageLifetimeViews ||
        b.uploads - a.uploads
    )[0];
  };

  const totalUploads = videos.length;
  const daysWithUploads = uploadDates.size;

  return {
    period: {
      days,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      timezone: TIMEZONE,
    },

    summary: {
      totalUploads,
      totalLifetimeViews,
      averageLifetimeViewsPerUpload:
        totalUploads > 0
          ? Math.round(totalLifetimeViews / totalUploads)
          : 0,
      daysWithUploads,
      daysWithoutUploads: Math.max(0, days - daysWithUploads),
      publishingConsistencyPercentage: Number(
        ((daysWithUploads / days) * 100).toFixed(2)
      ),
    },

    weekdayDistribution,
    hourlyDistribution,

    bestPublishingDay: getBestBucket(weekdayDistribution),
    bestPublishingHour: getBestBucket(hourlyDistribution),

    dataAvailability: {
      hasData: totalUploads > 0,
      totalVideosAnalyzed: totalUploads,
      performanceMetric: "Current lifetime views per uploaded video",
    },
  };
};
