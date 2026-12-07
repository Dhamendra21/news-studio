
import {
  getMyYouTubeChannel,
} from "./youtube-api.service.js";

import {
  getDailyChannelAnalytics,
} from "./youtube-analytics-daily.service.js";

export const getDailyAnalytics = async (req, res, next) => {
  try {
    const days = Number(req.query.days ?? 30);

    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({
        success: false,
        message: "Days must be between 1 and 365",
      });
    }

    const channel = await getMyYouTubeChannel();

    const result = await getDailyChannelAnalytics({
      channelId: channel.channelId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: "Daily YouTube analytics fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
