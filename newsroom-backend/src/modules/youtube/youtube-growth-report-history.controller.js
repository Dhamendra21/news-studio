
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import {
  getGrowthReportHistory,
} from "./youtube-growth-report-history.service.js";

export const getGrowthReportHistoryController = async (
  req,
  res,
  next
) => {
  try {
    const {
      page = 1,
      limit = 10,
      startDate,
      endDate,
      status,
    } = req.query;

    const channel = await getMyYouTubeChannel();

    const result = await getGrowthReportHistory({
      channelId: channel.channelId,
      page,
      limit,
      startDate,
      endDate,
      status,
    });

    return res.status(200).json({
      success: true,
      message: "Growth report history fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
