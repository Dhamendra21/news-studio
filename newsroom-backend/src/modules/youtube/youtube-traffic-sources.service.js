
import { getConnectedYouTubeAnalyticsClient } from "./youtube-api.service.js";

const ALLOWED_DAYS = [7, 14, 30, 60, 90, 180, 365];

const SOURCE_LABELS = {
  ADVERTISING: "Advertising",
  ANNOTATION: "Annotations",
  END_SCREEN: "End Screens",
  EXT_URL: "External Websites",
  HASHTAGS: "Hashtags",
  LIVE_REDIRECT: "Live Redirects",
  NO_LINK_EMBEDDED: "Embedded Videos",
  NO_LINK_OTHER: "Direct or Unknown",
  NOTIFICATION: "Notifications",
  PLAYLIST: "Playlists",
  PRODUCT_PAGE: "Product Pages",
  PROMOTED: "YouTube Promotions",
  RELATED_VIDEO: "Suggested Videos",
  SHORTS: "Shorts Feed",
  SOUND_PAGE: "Shorts Sound Pages",
  SUBSCRIBER: "Subscriptions and Home Feed",
  YT_CHANNEL: "YouTube Channel Pages",
  YT_OTHER_PAGE: "Other YouTube Pages",
  YT_SEARCH: "YouTube Search",
  VIDEO_REMIXES: "Video Remixes",
  WATCH_WITH: "Watch With",
  CAMPAIGN_CARD: "Campaign Cards",
};

const getPacificDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const shiftDate = (dateString, amount) => {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
};

const numberValue = (value) => Number(value) || 0;

export const getTrafficSources = async ({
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

  const analytics = await getConnectedYouTubeAnalyticsClient();

  // YouTube Analytics report dates follow Pacific Time.
  const today = getPacificDate();
  const endDate = shiftDate(today, -1);
  const startDate = shiftDate(endDate, -(days - 1));

  const response = await analytics.reports.query({
    ids: "channel==MINE",
    startDate,
    endDate,
    dimensions: "insightTrafficSourceType",
    metrics: "views,engagedViews,estimatedMinutesWatched",
    sort: "-views",
    maxResults: 200,
  });

  const rows = response.data.rows || [];

  const sources = rows.map((row) => {
    const [
      sourceType,
      views,
      engagedViews,
      estimatedMinutesWatched,
    ] = row;

    return {
      sourceType,
      sourceLabel:
        SOURCE_LABELS[sourceType] || sourceType.replaceAll("_", " "),
      views: numberValue(views),
      engagedViews: numberValue(engagedViews),
      estimatedMinutesWatched: numberValue(
        estimatedMinutesWatched
      ),
      viewSharePercentage: 0,
    };
  });

  const totalViews = sources.reduce(
    (sum, source) => sum + source.views,
    0
  );

  const totalEngagedViews = sources.reduce(
    (sum, source) => sum + source.engagedViews,
    0
  );

  const totalWatchTime = sources.reduce(
    (sum, source) =>
      sum + source.estimatedMinutesWatched,
    0
  );

  for (const source of sources) {
    source.viewSharePercentage =
      totalViews > 0
        ? Number(((source.views / totalViews) * 100).toFixed(2))
        : 0;
  }

  return {
    period: {
      days,
      startDate,
      endDate,
      timezone: "America/Los_Angeles",
    },
    summary: {
      totalViews,
      totalEngagedViews,
      estimatedMinutesWatched: Number(
        totalWatchTime.toFixed(2)
      ),
      totalSources: sources.length,
    },
    sources,
  };
};
