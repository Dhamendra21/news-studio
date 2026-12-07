
import cron from "node-cron";
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import {
  generateDailyGrowthReport,
} from "./youtube-daily-growth-report.service.js";

const TIMEZONE = "Asia/Kolkata";

let isRunning = false;
let schedulerStarted = false;

const isPastScheduledTime = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  const currentHour = Number(values.hour);

  return currentHour >= 23;
};

export const runDailyGrowthReport = async () => {
  if (isRunning) {
    console.log(
      "[Growth Report] Previous generation is still running."
    );
    return;
  }

  isRunning = true;

  try {
    console.log(
      "[Growth Report] Starting daily report generation..."
    );

    const channel = await getMyYouTubeChannel();

    const result = await generateDailyGrowthReport({
      channelId: channel.channelId,
      days: 30,
    });

    if (result.alreadyExists) {
      console.log(
        `[Growth Report] Report already exists for ${result.report.reportDate}. Status: ${result.report.status}`
      );
    } else {
      console.log(
        `[Growth Report] Report generated successfully for ${result.report.reportDate}`
      );
    }
  } catch (error) {
    console.error(
      "[Growth Report] Generation failed:",
      error.message
    );
  } finally {
    isRunning = false;
  }
};

export const startGrowthReportScheduler = () => {
  if (schedulerStarted) {
    console.log(
      "[Scheduler] Growth Report Scheduler is already running."
    );
    return;
  }

  schedulerStarted = true;

  // Regular daily execution at 11 PM IST.
  cron.schedule(
    "0 23 * * *",
    async () => {
      await runDailyGrowthReport();
    },
    {
      timezone: TIMEZONE,
      name: "youtube-daily-growth-report",
    }
  );

  console.log(
    "[Scheduler] YouTube Growth Report scheduled daily at 11:00 PM IST."
  );

  // Recover today's missed report if server starts after 11 PM.
  if (isPastScheduledTime()) {
    console.log(
      "[Scheduler] Server started after 11 PM. Checking today's report..."
    );

    runDailyGrowthReport();
  }
};
