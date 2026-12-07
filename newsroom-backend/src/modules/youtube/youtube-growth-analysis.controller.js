
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { analyzeChannelGrowth } from "./youtube-growth-analysis.service.js";

export const analyzeChannelGrowthController = async (
  req,
  res,
  next
) => {
  try {
    const days = Number(req.query.days || 30);

    const channel = await getMyYouTubeChannel();

    const result = await analyzeChannelGrowth({
      channelId: channel.channelId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: "YouTube growth analysis generated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
