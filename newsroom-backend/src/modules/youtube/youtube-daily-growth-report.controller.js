
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import {
  generateDailyGrowthReport,
} from "./youtube-daily-growth-report.service.js";

export const generateDailyGrowthReportController = async (
  req,
  res,
  next
) => {
  try {
    const days = Number(req.query.days || 30);

    const channel = await getMyYouTubeChannel();

    const result = await generateDailyGrowthReport({
      channelId: channel.channelId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: result.alreadyExists
        ? "Today's growth report already exists"
        : "Daily growth report generated successfully",
      data: {
        alreadyExists: result.alreadyExists,
        report: result.report,
      },
    });
  } catch (error) {
    next(error);
  }
};
