
import Video from "./videos/video.model.js";
import { getConnectedYouTubeAnalyticsClient } from "./youtube-api.service.js";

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

const getDurationSeconds = (duration = "") => {
  const match = duration.match(
    /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/
  );

  if (!match) return null;

  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);

  return hours * 3600 + minutes * 60 + seconds;
};

const round = (value, decimals = 4) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export const getAudienceRetention = async ({
  channelId,
  videoId,
} = {}) => {
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    const error = new Error("A valid YouTube video ID is required");
    error.statusCode = 400;
    throw error;
  }

  const video = await Video.findOne({
    videoId,
    channelId,
    isActive: true,
  })
    .select("videoId title description publishedAt duration thumbnails")
    .lean();

  if (!video) {
    const error = new Error(
      "Video not found in the connected YouTube channel"
    );
    error.statusCode = 404;
    throw error;
  }

  const analytics = await getConnectedYouTubeAnalyticsClient();

  const endDate = getPacificDate();

  const publishedAt = video.publishedAt
    ? new Date(video.publishedAt)
    : new Date(endDate);

  const startDate = publishedAt.toISOString().slice(0, 10);

  const response = await analytics.reports.query({
    ids: "channel==MINE",
    startDate,
    endDate,
    dimensions: "elapsedVideoTimeRatio",
    metrics: [
      "audienceWatchRatio",
      "relativeRetentionPerformance",
      "startedWatching",
      "stoppedWatching",
      "totalSegmentImpressions",
    ].join(","),
    filters: `video==${videoId}`,
    sort: "elapsedVideoTimeRatio",
    maxResults: 200,
  });

  const rows = response.data.rows || [];

  const durationSeconds = getDurationSeconds(video.duration);

  const segments = rows.map((row) => {
    const [
      elapsedVideoTimeRatio,
      audienceWatchRatio,
      relativeRetentionPerformance,
      startedWatching,
      stoppedWatching,
      totalSegmentImpressions,
    ] = row;

    const elapsedRatio = Number(elapsedVideoTimeRatio);

    return {
      elapsedVideoTimeRatio: round(elapsedRatio),
      elapsedTimeSeconds:
        durationSeconds !== null
          ? Math.round(durationSeconds * elapsedRatio)
          : null,
      audienceWatchRatio: round(Number(audienceWatchRatio)),
      relativeRetentionPerformance:
        round(Number(relativeRetentionPerformance)),
      startedWatching: Number(startedWatching) || 0,
      stoppedWatching: Number(stoppedWatching) || 0,
      totalSegmentImpressions:
        Number(totalSegmentImpressions) || 0,
    };
  });

  const firstSegment = segments[0] || null;
  const lastSegment = segments[segments.length - 1] || null;

  return {
    video: {
      videoId: video.videoId,
      title: video.title,
      thumbnails: video.thumbnails,
      publishedAt: video.publishedAt,
      duration: video.duration,
      durationSeconds,
    },

    period: {
      startDate,
      endDate,
      timezone: "America/Los_Angeles",
      reportType: "Lifetime video audience retention",
    },

    summary: {
      totalSegments: segments.length,
      openingAudienceWatchRatio:
        firstSegment?.audienceWatchRatio ?? null,
      endingAudienceWatchRatio:
        lastSegment?.audienceWatchRatio ?? null,
    },

    segments,

    dataAvailability: {
      hasData: segments.length > 0,
      totalSegments: segments.length,
    },
  };
};
