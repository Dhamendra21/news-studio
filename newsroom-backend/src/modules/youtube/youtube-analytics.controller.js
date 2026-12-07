
import {
  syncChannelAnalytics,
} from "./youtube-analytics.service.js";

export const syncAnalytics = async (req, res, next) => {
  try {
    const days = Number(req.query.days ?? 30);

    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({
        success: false,
        message: "Days must be between 1 and 365",
      });
    }

    const result = await syncChannelAnalytics(days);

    return res.status(200).json({
      success: true,
      message: "YouTube analytics sync completed",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
