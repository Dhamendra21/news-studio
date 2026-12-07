
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { getAudienceRetention } from "./youtube-audience-retention.service.js";

export const getAudienceRetentionController = async (
  req,
  res,
  next
) => {
  try {
    const { videoId } = req.params;

    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return res.status(400).json({
        success: false,
        message: "A valid YouTube video ID is required",
      });
    }

    const channel = await getMyYouTubeChannel();

    const result = await getAudienceRetention({
      channelId: channel.channelId,
      videoId,
    });

    return res.status(200).json({
      success: true,
      message: "YouTube audience retention fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
