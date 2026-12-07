
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { getVideoPerformance } from "./youtube-video-performance.service.js";

export const getVideoPerformanceController = async (req, res, next) => {
  try {
    const { videoId } = req.params;
    const days = Number(req.query.days || 30);

    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return res.status(400).json({
        success: false,
        message: "A valid YouTube video ID is required",
      });
    }

    const channel = await getMyYouTubeChannel();

    const result = await getVideoPerformance({
      channelId: channel.channelId,
      videoId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: "Video performance fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
