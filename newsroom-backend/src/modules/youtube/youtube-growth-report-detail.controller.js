
import { getMyYouTubeChannel } from "./youtube-api.service.js";
import { getGrowthReportById } from "./youtube-growth-report-detail.service.js";

export const getGrowthReportDetailController = async (req, res) => {
  const channel = await getMyYouTubeChannel();

  const report = await getGrowthReportById({
    reportId: req.params.reportId,
    channelId: channel.channelId,
  });

  return res.status(200).json({
    success: true,
    report,
  });
};
