
import {
  getMyYouTubeChannel,
} from "./youtube-api.service.js";

import {
  getChannelAnalyticsOverview,
} from "./youtube-analytics-read.service.js";

export const getAnalyticsOverview = async (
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

    const channel = await getMyYouTubeChannel();

    const result = await getChannelAnalyticsOverview({
      channelId: channel.channelId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: "YouTube analytics overview fetched successfully",
      data: {
        channel: {
          channelId: channel.channelId,
          title: channel.title,
        },
        ...result,
      },
    });
  } catch (error) {
    next(error);
  }
};
