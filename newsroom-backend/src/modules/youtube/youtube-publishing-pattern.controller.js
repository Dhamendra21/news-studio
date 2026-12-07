
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { getPublishingPattern } from "./youtube-publishing-pattern.service.js";

export const getPublishingPatternController = async (
  req,
  res,
  next
) => {
  try {
    const days = Number(req.query.days || 30);

    const channel = await getMyYouTubeChannel();

    const result = await getPublishingPattern({
      channelId: channel.channelId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: "YouTube publishing pattern fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
