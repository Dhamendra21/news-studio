
import {
  getConnectedYouTubeAnalyticsClient,
  getMyYouTubeChannel,
} from "./youtube-api.service.js";

import Video from "./videos/video.model.js";
import YouTubeVideoAnalytics from "./youtube-video-analytics.model.js";

// Google Analytics API pagination limit per request.
const MAX_RESULTS = 200;

// Keep expected rows per batch around 180.
// Actual API rows can vary, so pagination is still required.
const TARGET_ROWS_PER_BATCH = 180;
const MAX_VIDEO_BATCH_SIZE = 50;

const MAX_RETRIES = 4;
const BASE_RETRY_DELAY_MS = 1000;

const METRICS = [
  "views",
  "estimatedMinutesWatched",
  "averageViewDuration",
  "averageViewPercentage",
  "subscribersGained",
  "subscribersLost",
  "likes",
  "comments",
  "shares",
].join(",");

const RETRYABLE_STATUS_CODES = new Set([
  429,
  500,
  502,
  503,
  504,
]);

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const toNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

const formatDate = (date) => date.toISOString().slice(0, 10);

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const getVideoBatchSize = (days) => {
  return Math.max(
    1,
    Math.min(
      MAX_VIDEO_BATCH_SIZE,
      Math.floor(TARGET_ROWS_PER_BATCH / days)
    )
  );
};

const getDateRange = (days) => {
  const today = new Date();

  // Analytics data is requested through yesterday.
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

  return {
    startDate: formatDate(startDate),
    endDate: formatDate(endDate),
  };
};

const getHttpStatus = (error) => {
  const status =
    error?.response?.status ??
    error?.status ??
    error?.code;

  const parsedStatus = Number(status);

  return Number.isFinite(parsedStatus)
    ? parsedStatus
    : null;
};

const getRetryAfterMs = (error) => {
  const headers = error?.response?.headers;

  if (!headers) return null;

  const retryAfter =
    headers["retry-after"] ??
    headers["Retry-After"];

  if (!retryAfter) return null;

  const seconds = Number(retryAfter);

  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }

  const retryDate = new Date(retryAfter).getTime();

  if (Number.isFinite(retryDate)) {
    return Math.max(0, retryDate - Date.now());
  }

  return null;
};

const getErrorDetails = (error) => {
  const responseData = error?.response?.data;

  if (responseData) {
    return JSON.stringify(responseData, null, 2);
  }

  if (error?.cause) {
    return JSON.stringify(
      {
        message: error.cause.message,
        code: error.cause.code,
      },
      null,
      2
    );
  }

  return error?.message ?? "Unknown Google API error";
};

// --------------------------------------------------
// Retry Handler
// --------------------------------------------------

const executeWithRetry = async (
  operation,
  context = {}
) => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const status = getHttpStatus(error);

      const shouldRetry = RETRYABLE_STATUS_CODES.has(
        status
      );

      if (!shouldRetry || attempt === MAX_RETRIES) {
        console.error(
          "[YouTube Analytics] Request failed",
          {
            ...context,
            attempt,
            status,
            message: error?.message,
            details: getErrorDetails(error),
          }
        );

        throw error;
      }

      const retryAfterMs = getRetryAfterMs(error);

      const exponentialDelay =
        BASE_RETRY_DELAY_MS * 2 ** (attempt - 1);

      const jitter = Math.floor(Math.random() * 500);

      const delay =
        retryAfterMs ??
        exponentialDelay + jitter;

      console.warn(
        "[YouTube Analytics] Retrying request",
        {
          ...context,
          attempt,
          nextAttempt: attempt + 1,
          status,
          delayMs: delay,
        }
      );

      await sleep(delay);
    }
  }

  throw new Error("YouTube Analytics retry limit exceeded");
};

// --------------------------------------------------
// Fetch Analytics Rows
// --------------------------------------------------

const fetchVideoAnalyticsRows = async (
  analytics,
  videoIds,
  startDate,
  endDate,
  batchNumber
) => {
  if (!videoIds.length) {
    return [];
  }

  const allRows = [];

  const hasMultipleVideos = videoIds.length > 1;

  const dimensions = hasMultipleVideos
    ? "day,video"
    : "day";

  const filters = `video==${videoIds.join(",")}`;

  let startIndex = 1;

  while (true) {
    const requestContext = {
      batchNumber,
      batchSize: videoIds.length,
      startIndex,
      startDate,
      endDate,
    };

    const response = await executeWithRetry(
      () =>
        analytics.reports.query(
          {
            ids: "channel==MINE",
            startDate,
            endDate,
            dimensions,
            filters,
            metrics: METRICS,
            sort: hasMultipleVideos
              ? "day,video"
              : "day",
            maxResults: MAX_RESULTS,
            startIndex,
          },
          {
            // Disable Gaxios automatic retries.
            // executeWithRetry handles retries instead.
            retry: false,
          }
        ),
      requestContext
    );

    const rows = response?.data?.rows ?? [];

    if (!Array.isArray(rows)) {
      throw new Error(
        `Invalid analytics response in batch ${batchNumber}`
      );
    }

    // Multiple videos:
    // [date, videoId, metrics...]
    //
    // Single video:
    // [date, metrics...]
    //
    // Normalize both into:
    // [date, videoId, metrics...]
    const normalizedRows = hasMultipleVideos
      ? rows
      : rows.map((row) => [
          row[0],
          videoIds[0],
          ...row.slice(1),
        ]);

    allRows.push(...normalizedRows);

    console.log(
      "[YouTube Analytics] Page fetched",
      {
        batchNumber,
        batchSize: videoIds.length,
        startIndex,
        rowsFetched: rows.length,
        totalBatchRows: allRows.length,
      }
    );

    // Fewer than MAX_RESULTS means no more pages.
    if (rows.length < MAX_RESULTS) {
      break;
    }

    // Move to the next page.
    startIndex += rows.length;
  }

  return allRows;
};

// --------------------------------------------------
// Save Analytics Rows
// --------------------------------------------------

const saveAnalyticsRows = async ({
  rows,
  channelId,
  syncedAt,
  batchNumber,
}) => {
  if (!rows.length) {
    return {
      inserted: 0,
      updated: 0,
      totalRows: 0,
    };
  }

  const operations = rows.map((row) => {
    const [
      date,
      videoId,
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

    if (!date || !videoId) {
      throw new Error(
        `Invalid analytics row in batch ${batchNumber}`
      );
    }

    const reportDate = new Date(
      `${date}T00:00:00.000Z`
    );

    if (Number.isNaN(reportDate.getTime())) {
      throw new Error(`Invalid report date: ${date}`);
    }

    return {
      updateOne: {
        filter: {
          videoId,
          reportDate,
        },
        update: {
          $set: {
            channelId,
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
              subscribersGained: toNumber(
                subscribersGained
              ),
              subscribersLost: toNumber(
                subscribersLost
              ),
              likes: toNumber(likes),
              comments: toNumber(comments),
              shares: toNumber(shares),
            },
            lastSyncedAt: syncedAt,
          },
          $setOnInsert: {
            videoId,
            reportDate,
          },
        },
        upsert: true,
      },
    };
  });

  const result = await YouTubeVideoAnalytics.bulkWrite(
    operations,
    {
      ordered: false,
    }
  );

  return {
    inserted: result.upsertedCount ?? 0,
    updated: result.modifiedCount ?? 0,
    totalRows: rows.length,
  };
};

// --------------------------------------------------
// Main Sync Function
// --------------------------------------------------

export const syncVideoAnalytics = async (days = 30) => {
  // Validate days first.
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error(
      "Days must be an integer between 1 and 365"
    );
  }

  // IMPORTANT:
  // Batch size is calculated inside the function.
  // It uses the days parameter passed to this function.
  const VIDEO_BATCH_SIZE = getVideoBatchSize(days);

  const analytics =
    await getConnectedYouTubeAnalyticsClient();

  const channel = await getMyYouTubeChannel();

  if (!channel?.channelId) {
    throw new Error(
      "Connected YouTube channel not found"
    );
  }

  const { startDate, endDate } = getDateRange(days);

  // Fetch active videos from MongoDB.
  const videos = await Video.find({
    channelId: channel.channelId,
    isActive: true,
  })
    .select("videoId")
    .lean();

  const videoIds = [
    ...new Set(
      videos
        .map((video) => video.videoId)
        .filter(Boolean)
    ),
  ];

  // No videos found.
  if (videoIds.length === 0) {
    return {
      channelId: channel.channelId,
      startDate,
      endDate,
      totalVideos: 0,
      totalBatches: 0,
      batchSize: VIDEO_BATCH_SIZE,
      totalRows: 0,
      syncedRows: 0,
      inserted: 0,
      updated: 0,
      message: "No active videos found for analytics sync",
    };
  }

  const totalBatches = Math.ceil(
    videoIds.length / VIDEO_BATCH_SIZE
  );

  let totalRows = 0;
  let totalInserted = 0;
  let totalUpdated = 0;

  const syncedAt = new Date();

  console.log("[YouTube Analytics] Sync started", {
    channelId: channel.channelId,
    days,
    totalVideos: videoIds.length,
    totalBatches,
    batchSize: VIDEO_BATCH_SIZE,
    startDate,
    endDate,
  });

  // Process batches sequentially to avoid excessive API requests.
  for (
    let i = 0;
    i < videoIds.length;
    i += VIDEO_BATCH_SIZE
  ) {
    const batch = videoIds.slice(
      i,
      i + VIDEO_BATCH_SIZE
    );

    const batchNumber =
      Math.floor(i / VIDEO_BATCH_SIZE) + 1;

    console.log(
      "[YouTube Analytics] Processing batch",
      {
        batchNumber,
        totalBatches,
        batchSize: batch.length,
      }
    );

    // Fetch all pages for this batch.
    // If Google API fails after retries, this function throws.
    const rows = await fetchVideoAnalyticsRows(
      analytics,
      batch,
      startDate,
      endDate,
      batchNumber
    );

    if (rows.length === 0) {
      console.log(
        "[YouTube Analytics] No rows for batch",
        {
          batchNumber,
          batchSize: batch.length,
        }
      );

      continue;
    }

    // Save this batch immediately.
    // Previously saved batches remain safe if a later batch fails.
    const saved = await saveAnalyticsRows({
      rows,
      channelId: channel.channelId,
      syncedAt,
      batchNumber,
    });

    totalRows += saved.totalRows;
    totalInserted += saved.inserted;
    totalUpdated += saved.updated;

    console.log(
      "[YouTube Analytics] Batch saved",
      {
        batchNumber,
        rowsFetched: saved.totalRows,
        inserted: saved.inserted,
        updated: saved.updated,
      }
    );
  }

  const result = {
    channelId: channel.channelId,
    days,
    startDate,
    endDate,
    totalVideos: videoIds.length,
    totalBatches,
    batchSize: VIDEO_BATCH_SIZE,
    totalRows,
    syncedRows: totalRows,
    inserted: totalInserted,
    updated: totalUpdated,
    syncedAt,
    message: "Video analytics synced successfully",
  };

  console.log(
    "[YouTube Analytics] Sync completed",
    result
  );

  return result;
};
