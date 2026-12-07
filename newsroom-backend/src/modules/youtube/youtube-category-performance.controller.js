
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { getCategoryPerformance } from "./youtube-category-performance.service.js";

export const getCategoryPerformanceController = async (
  req,
  res,
  next
) => {
  try {
    const days = Number(req.query.days || 30);

    const channel = await getMyYouTubeChannel();

    const result = await getCategoryPerformance({
      channelId: channel.channelId,
      days,
    });

    return res.status(200).json({
      success: true,
      message: "YouTube category performance fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
