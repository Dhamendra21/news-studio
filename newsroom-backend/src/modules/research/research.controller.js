import { asyncHandler } from "../../utils/async-handler.js";
import {
  getResearchTopics,
  getResearchReportByTopicId,
  discoverResearchTopics,
} from "./research.service.js";

export const getTopicsController = asyncHandler(async (req, res) => {
  const result = await getResearchTopics({
    page: req.query.page,
    limit: req.query.limit,
    status: req.query.status,
    category: req.query.category,
    search: req.query.search,
  });

  return res.status(200).json({
    success: true,
    data: result,
  });
});

export const getTopicReportController = asyncHandler(async (req, res) => {
  const report = await getResearchReportByTopicId(req.params.id);

  return res.status(200).json({
    success: true,
    data: report,
  });
});

export const discoverTopicsController = asyncHandler(async (req, res) => {
  const result = await discoverResearchTopics({
    focus: req.body?.focus,
    limit: req.body?.limit,
    skipCollect: req.body?.skipCollect,
  });

  return res.status(200).json({
    success: true,
    message:
      result.createdCount > 0
        ? `AI discovered ${result.createdCount} new researched topics`
        : "Research completed and topic scores refreshed",
    data: result,
  });
});

