
import {
  getMyYouTubeChannel,
} from "./youtube-api.service.js";

import {
  getTopPerformingVideos,
} from "./youtube-top-videos.service.js";

export const getTopVideos = async (req, res, next) => {
  try {
    const days = Number(req.query.days ?? 30);
    const limit = Number(req.query.limit ?? 10);
    const sortBy = req.query.sortBy ?? "views";
    const order = req.query.order ?? "desc";

    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({
        success: false,
        message: "Days must be between 1 and 365",
      });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 100",
      });
    }

    const allowedSortFields = [
      "views",
      "watchTime",
      "likes",
      "engagement",
    ];

    if (!allowedSortFields.includes(sortBy)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sortBy value",
      });
    }

    if (!["asc", "desc"].includes(order)) {
      return res.status(400).json({
        success: false,
        message: "Order must be asc or desc",
      });
    }

    const channel = await getMyYouTubeChannel();

    const result = await getTopPerformingVideos({
      channelId: channel.channelId,
      days,
      limit,
      sortBy,
      order,
    });

    return res.status(200).json({
      success: true,
      message: "Top performing videos fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
