import { asyncHandler } from "../../utils/async-handler.js";
import {
  generatePackageJob,
  getContentPackages,
  getContentPackageById,
  updateContentPackage,
  regenerateSection,
  restoreVersion,
  getJobStatus,
} from "./content-package.service.js";

export const generatePackageController = asyncHandler(async (req, res) => {
  const { researchTopicId, contentBriefId, language, format, duration } = req.body;
  const job = await generatePackageJob({
    researchTopicId,
    contentBriefId,
    language,
    format,
    duration,
    userId: req.user.id,
  });

  return res.status(202).json({
    success: true,
    message: "Content generation job queued successfully",
    data: job,
  });
});

export const getPackagesController = asyncHandler(async (req, res) => {
  const { page, limit, status, format, language, search, topicId } = req.query;
  const result = await getContentPackages({
    page,
    limit,
    status,
    format,
    language,
    search,
    topicId,
  });

  return res.status(200).json({
    success: true,
    data: result,
  });
});

export const getPackageByIdController = asyncHandler(async (req, res) => {
  const pkg = await getContentPackageById(req.params.id);

  return res.status(200).json({
    success: true,
    data: pkg,
  });
});

export const updatePackageController = asyncHandler(async (req, res) => {
  const updated = await updateContentPackage(req.params.id, req.body, req.user.id);

  return res.status(200).json({
    success: true,
    message: "Content package updated successfully",
    data: updated,
  });
});

export const regenerateSceneController = asyncHandler(async (req, res) => {
  const { sceneNumber, instructions } = req.body;
  const sectionIndex = typeof sceneNumber === "number" ? sceneNumber - 1 : 0;
  const updated = await regenerateSection(req.params.id, {
    sectionIndex,
    instructions,
  });

  return res.status(200).json({
    success: true,
    message: `Scene ${sceneNumber} regenerated successfully`,
    data: updated,
  });
});

export const restoreVersionController = asyncHandler(async (req, res) => {
  const { version } = req.body;
  const restored = await restoreVersion(req.params.id, version, req.user.id);

  return res.status(200).json({
    success: true,
    message: `Version ${version} restored successfully`,
    data: restored,
  });
});

export const getJobStatusController = asyncHandler(async (req, res) => {
  const job = await getJobStatus(req.params.jobId);

  return res.status(200).json({
    success: true,
    data: job,
  });
});
