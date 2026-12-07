import { asyncHandler } from "../../utils/async-handler.js";
import {
  approveContentPackage,
  requestChangesPackage,
  rejectContentPackage,
  submitForApproval,
  getPendingApprovals,
} from "./editorial-approval.service.js";

export const getPendingApprovalsController = asyncHandler(async (req, res) => {
  const result = await getPendingApprovals({
    page: req.query.page,
    limit: req.query.limit,
  });

  return res.status(200).json({
    success: true,
    data: result,
  });
});

export const submitApprovalController = asyncHandler(async (req, res) => {
  const updated = await submitForApproval({
    packageId: req.params.id,
    userId: req.user.id,
    userName: req.user.name,
    userRole: req.user.role,
  });

  return res.status(200).json({
    success: true,
    message: "Content package submitted for editorial approval",
    data: updated,
  });
});

export const approvePackageController = asyncHandler(async (req, res) => {
  const updated = await approveContentPackage({
    packageId: req.params.id,
    userId: req.user.id,
    userName: req.user.name,
    userRole: req.user.role,
    comments: req.body.comments,
  });

  return res.status(200).json({
    success: true,
    message: "Content package approved successfully",
    data: updated,
  });
});

export const requestChangesPackageController = asyncHandler(async (req, res) => {
  const updated = await requestChangesPackage({
    packageId: req.params.id,
    userId: req.user.id,
    userName: req.user.name,
    userRole: req.user.role,
    comments: req.body.comments,
  });

  return res.status(200).json({
    success: true,
    message: "Changes requested on content package",
    data: updated,
  });
});

export const rejectPackageController = asyncHandler(async (req, res) => {
  const updated = await rejectContentPackage({
    packageId: req.params.id,
    userId: req.user.id,
    userName: req.user.name,
    userRole: req.user.role,
    comments: req.body.comments,
  });

  return res.status(200).json({
    success: true,
    message: "Content package rejected",
    data: updated,
  });
});

