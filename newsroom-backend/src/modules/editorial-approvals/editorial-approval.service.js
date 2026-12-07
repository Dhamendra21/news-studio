import ContentPackage from "../content-packages/content-package.model.js";

export const approveContentPackage = async ({ packageId, userId, userName, userRole, comments }) => {
  const pkg = await ContentPackage.findById(packageId);
  if (!pkg) throw new Error("Content package not found");

  pkg.status = "APPROVED";
  pkg.approvedBy = userId;
  pkg.approvedAt = new Date();

  pkg.approvalHistory.push({
    action: "APPROVED",
    userId,
    userName,
    userRole,
    comments: comments || "Approved for production and broadcast",
    timestamp: new Date(),
  });

  return await pkg.save();
};

export const requestChangesPackage = async ({ packageId, userId, userName, userRole, comments }) => {
  const pkg = await ContentPackage.findById(packageId);
  if (!pkg) throw new Error("Content package not found");

  pkg.status = "CHANGES_REQUESTED";

  pkg.approvalHistory.push({
    action: "CHANGES_REQUESTED",
    userId,
    userName,
    userRole,
    comments: comments || "Revisions requested by editorial lead",
    timestamp: new Date(),
  });

  return await pkg.save();
};

export const rejectContentPackage = async ({ packageId, userId, userName, userRole, comments }) => {
  const pkg = await ContentPackage.findById(packageId);
  if (!pkg) throw new Error("Content package not found");

  pkg.status = "REJECTED";

  pkg.approvalHistory.push({
    action: "REJECTED",
    userId,
    userName,
    userRole,
    comments: comments || "Content package rejected",
    timestamp: new Date(),
  });

  return await pkg.save();
};

export const submitForApproval = async ({ packageId, userId, userName, userRole }) => {
  const pkg = await ContentPackage.findById(packageId);
  if (!pkg) throw new Error("Content package not found");

  pkg.status = "UNDER_REVIEW";

  pkg.approvalHistory.push({
    action: "SUBMITTED",
    userId,
    userName,
    userRole,
    comments: "Submitted for editor review",
    timestamp: new Date(),
  });

  return await pkg.save();
};

export const getPendingApprovals = async ({ page = 1, limit = 20, status = "UNDER_REVIEW" }) => {
  const query = {};
  if (status && status !== "ALL") {
    query.status = status;
  } else {
    query.status = { $in: ["UNDER_REVIEW", "CHANGES_REQUESTED", "APPROVED", "REJECTED"] };
  }

  const skip = (page - 1) * limit;

  const [packages, total] = await Promise.all([
    ContentPackage.find(query)
      .populate("researchTopicId", "title category language")
      .populate("generatedBy", "name email")
      .populate("approvedBy", "name email")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContentPackage.countDocuments(query),
  ]);

  return {
    packages,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

