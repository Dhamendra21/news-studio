
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { getGrowthIntelligenceData } from "./youtube-growth-intelligence.service.js";

export const getGrowthIntelligenceController = async (
  req,
  res,
  next
) => {
  try {
    const days = Number(req.query.days || 30);

    const channel = await getMyYouTubeChannel();

    const result = await getGrowthIntelligenceData({
      channelId: channel.channelId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: "YouTube growth intelligence data fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
