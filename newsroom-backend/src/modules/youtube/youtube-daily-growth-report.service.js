
import { randomUUID } from "node:crypto";
import YouTubeGrowthReport from "./youtube-growth-report.model.js";
import { analyzeChannelGrowth } from "./youtube-growth-analysis.service.js";

const TIMEZONE = "Asia/Kolkata";
const LOCK_DURATION_MS = 30 * 60 * 1000;

const getISTDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const getActiveReport = async ({ channelId, reportDate }) => {
  return YouTubeGrowthReport.findOne({
    channelId,
    reportDate,
  });
};

export const generateDailyGrowthReport = async ({
  channelId,
  days = 30,
} = {}) => {
  if (!channelId) {
    const error = new Error("Channel ID is required");
    error.statusCode = 400;
    throw error;
  }

  const reportDate = getISTDate();
  const now = new Date();
  const generationToken = randomUUID();
  const lockExpiresAt = new Date(now.getTime() + LOCK_DURATION_MS);

  let report = await getActiveReport({
    channelId,
    reportDate,
  });

  // Create today's report if it does not exist.
  if (!report) {
    try {
      report = await YouTubeGrowthReport.create({
        channelId,
        reportDate,
        timezone: TIMEZONE,
        periodDays: days,
        status: "GENERATING",
        generationToken,
        lockExpiresAt,
      });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      // Another request created the report first.
      report = await getActiveReport({
        channelId,
        reportDate,
      });

      if (!report) {
        throw error;
      }
    }

    // We created the report and own its lock.
    if (report.generationToken === generationToken) {
      return runGrowthAnalysis({
        report,
        channelId,
        days,
        generationToken,
      });
    }
  }

  // A completed report must not be generated again today.
  if (report.status === "COMPLETED") {
    return {
      alreadyExists: true,
      report,
    };
  }

  // Another request currently owns a valid lock.
  if (
    report.status === "GENERATING" &&
    report.lockExpiresAt &&
    report.lockExpiresAt > now
  ) {
    return {
      alreadyExists: true,
      report,
    };
  }

  // Claim a failed report or a report with an expired lock.
  const claimedReport = await YouTubeGrowthReport.findOneAndUpdate(
    {
      _id: report._id,
      $or: [
        { status: "FAILED" },
        {
          status: "GENERATING",
          $or: [
            { lockExpiresAt: null },
            { lockExpiresAt: { $exists: false } },
            { lockExpiresAt: { $lte: now } },
          ],
        },
      ],
    },
    {
      $set: {
        status: "GENERATING",
        generationToken,
        lockExpiresAt,
        periodDays: days,
        timezone: TIMEZONE,
        error: null,
        analysis: null,
        generatedAt: null,
      },
    },
    {
      new: true,
    }
  );

  // Another request claimed the report before us.
  if (!claimedReport) {
    const latestReport = await getActiveReport({
      channelId,
      reportDate,
    });

    return {
      alreadyExists: true,
      report: latestReport,
    };
  }

  return runGrowthAnalysis({
    report: claimedReport,
    channelId,
    days,
    generationToken,
  });
};

const runGrowthAnalysis = async ({
  report,
  channelId,
  days,
  generationToken,
}) => {
  try {
    const result = await analyzeChannelGrowth({
      channelId,
      days,
    });

    // Only the request that still owns the lock can save the result.
    const completedReport = await YouTubeGrowthReport.findOneAndUpdate(
      {
        _id: report._id,
        status: "GENERATING",
        generationToken,
      },
      {
        $set: {
          analysis: result.analysis,
          dataAvailability: result.dataAvailability,
          ai: {
            provider: result.ai.provider,
            model: result.ai.model,
            usage: {
              promptTokenCount:
                result.ai.usage?.promptTokenCount || 0,

              candidatesTokenCount:
                result.ai.usage?.candidatesTokenCount || 0,

              totalTokenCount:
                result.ai.usage?.totalTokenCount || 0,
            },
          },
          status: "COMPLETED",
          generatedAt: new Date(),
          error: null,
        },
        $unset: {
          generationToken: 1,
          lockExpiresAt: 1,
        },
      },
      {
        new: true,
      }
    );

    // The request lost ownership of the lock.
    if (!completedReport) {
      const latestReport = await YouTubeGrowthReport.findById(
        report._id
      );

      return {
        alreadyExists: true,
        generationLost: true,
        report: latestReport,
      };
    }

    return {
      alreadyExists: false,
      report: completedReport,
    };
  } catch (error) {
    // Only mark FAILED if this request still owns the lock.
    await YouTubeGrowthReport.findOneAndUpdate(
      {
        _id: report._id,
        status: "GENERATING",
        generationToken,
      },
      {
        $set: {
          status: "FAILED",
          error: error.message || "Growth analysis failed",
        },
        $unset: {
          generationToken: 1,
          lockExpiresAt: 1,
        },
      }
    );

    throw error;
  }
};
