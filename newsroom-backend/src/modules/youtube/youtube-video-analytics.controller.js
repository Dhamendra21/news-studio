
import {
  syncVideoAnalytics,
} from "./youtube-video-analytics.service.js";

export const syncVideoAnalyticsController = async (
  req,
  res,
  next
) => {
  try {
    const days = Number(req.query.days ?? 30);

    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({
        success: false,
        message: "Days must be between 1 and 365",
      });
    }

    const result = await syncVideoAnalytics(days);

    return res.status(200).json({
      success: true,
      message: "Video analytics sync completed",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
