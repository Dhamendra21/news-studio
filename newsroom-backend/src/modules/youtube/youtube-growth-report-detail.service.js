
import mongoose from "mongoose";
import YouTubeGrowthReport from "./youtube-growth-report.model.js";

export const getGrowthReportById = async ({ reportId, channelId }) => {
  if (!mongoose.isValidObjectId(reportId)) {
    const error = new Error("Invalid report ID");
    error.statusCode = 400;
    throw error;
  }

  if (!channelId) {
    const error = new Error("Channel ID is required");
    error.statusCode = 400;
    throw error;
  }

  const report = await YouTubeGrowthReport.findOne({
    _id: reportId,
    channelId,
  }).lean();

  if (!report) {
    const error = new Error("Growth report not found");
    error.statusCode = 404;
    throw error;
  }

  return report;
};
