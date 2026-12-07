
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { getYouTubeDashboard } from "./youtube-dashboard.service.js";

const ALLOWED_DAYS = [7, 14, 30, 60, 90, 180, 365];

export const getYouTubeDashboardController = async (req, res) => {
  const days = Number(req.query.days || 30);

  if (!ALLOWED_DAYS.includes(days)) {
    return res.status(400).json({
      success: false,
      message: `days must be one of: ${ALLOWED_DAYS.join(", ")}`,
    });
  }

  const channel = await getMyYouTubeChannel();

  const dashboard = await getYouTubeDashboard({
    channelId: channel.channelId,
    days,
  });

  return res.status(200).json({
    success: true,
    dashboard,
  });
};
