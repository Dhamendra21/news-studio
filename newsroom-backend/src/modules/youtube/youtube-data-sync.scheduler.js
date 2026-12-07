
import cron from "node-cron";

import { syncYouTubeVideos } from "./videos/video-collector.service.js";
import { syncChannelAnalytics } from "./youtube-analytics.service.js";
import { syncVideoAnalytics } from "./youtube-video-analytics.service.js";

const TIMEZONE = "Asia/Kolkata";
const ANALYTICS_DAYS = 60;

let schedulerStarted = false;

const runningJobs = {
  videos: false,
  channelAnalytics: false,
  videoAnalytics: false,
};

const runSyncJob = async ({
  name,
  key,
  syncFunction,
}) => {
  if (runningJobs[key]) {
    console.log(
      `[YouTube Sync] ${name} skipped: previous job is still running.`
    );
    return;
  }

  runningJobs[key] = true;

  const startedAt = Date.now();

  console.log(`[YouTube Sync] ${name} started.`);

  try {
    const result = await syncFunction();

    const durationSeconds = (
      (Date.now() - startedAt) / 1000
    ).toFixed(2);

    console.log(
      `[YouTube Sync] ${name} completed successfully in ${durationSeconds}s.`,
      result
    );
  } catch (error) {
    console.error(
      `[YouTube Sync] ${name} failed:`,
      error.message
    );
  } finally {
    runningJobs[key] = false;
  }
};

// Job 1: Video collection every 6 hours.
export const runVideoSync = async () => {
  return runSyncJob({
    name: "Video Collector",
    key: "videos",
    syncFunction: syncYouTubeVideos,
  });
};

// Job 2: Channel analytics daily.
export const runChannelAnalyticsSync = async () => {
  return runSyncJob({
    name: "Channel Analytics",
    key: "channelAnalytics",
    syncFunction: () => syncChannelAnalytics(ANALYTICS_DAYS),
  });
};

// Job 3: Video analytics daily.
export const runVideoAnalyticsSync = async () => {
  return runSyncJob({
    name: "Video Analytics",
    key: "videoAnalytics",
    syncFunction: () => syncVideoAnalytics(ANALYTICS_DAYS),
  });
};

export const startYouTubeDataSyncScheduler = () => {
  if (schedulerStarted) {
    console.log(
      "[Scheduler] YouTube Data Sync Scheduler already started."
    );
    return;
  }

  schedulerStarted = true;

  // Every day at 12 AM, 6 AM, 12 PM and 6 PM.
  cron.schedule(
    "0 */6 * * *",
    runVideoSync,
    {
      timezone: TIMEZONE,
      name: "youtube-video-sync",
    }
  );

  // Every day at 2:30 AM.
  cron.schedule(
    "30 2 * * *",
    runChannelAnalyticsSync,
    {
      timezone: TIMEZONE,
      name: "youtube-channel-analytics-sync",
    }
  );

  // Every day at 3:00 AM.
  cron.schedule(
    "0 3 * * *",
    runVideoAnalyticsSync,
    {
      timezone: TIMEZONE,
      name: "youtube-video-analytics-sync",
    }
  );

  console.log("[Scheduler] YouTube Data Sync Scheduler started.");
  console.log("[Scheduler] Video sync: Every 6 hours.");
  console.log("[Scheduler] Channel analytics: Daily at 2:30 AM IST.");
  console.log("[Scheduler] Video analytics: Daily at 3:00 AM IST.");
};
