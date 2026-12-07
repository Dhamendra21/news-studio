import { asyncHandler } from "../../utils/async-handler.js";
import {
  createOrGenerateBrief,
  getContentBriefs,
  getContentBriefById,
  updateContentBrief,
  deleteContentBrief,
} from "./content-brief.service.js";

export const createBriefController = asyncHandler(async (req, res) => {
  const brief = await createOrGenerateBrief({
    ...req.body,
    userId: req.user.id,
  });

  return res.status(201).json({
    success: true,
    message: "Content brief generated successfully",
    data: brief,
  });
});

export const getBriefsController = asyncHandler(async (req, res) => {
  const result = await getContentBriefs({
    page: req.query.page,
    limit: req.query.limit,
    topicId: req.query.topicId,
  });

  return res.status(200).json({
    success: true,
    data: result,
  });
});

export const getBriefByIdController = asyncHandler(async (req, res) => {
  const brief = await getContentBriefById(req.params.id);

  return res.status(200).json({
    success: true,
    data: brief,
  });
});

export const updateBriefController = asyncHandler(async (req, res) => {
  const updated = await updateContentBrief(req.params.id, req.body);

  return res.status(200).json({
    success: true,
    message: "Content brief updated successfully",
    data: updated,
  });
});

export const deleteBriefController = asyncHandler(async (req, res) => {
  await deleteContentBrief(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Content brief deleted successfully",
  });
});

