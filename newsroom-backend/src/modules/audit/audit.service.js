import { AuditLog } from "./audit.model.js";

export const createAuditLog = async ({
  userId = null,
  action,
  resource = null,
  resourceId = null,
  req,
  metadata = {}
}) => {
  try {
    await AuditLog.create({
      userId,
      action,
      resource,
      resourceId,
      ipAddress: req?.ip || null,
      userAgent: req?.get("user-agent") || null,
      metadata
    });
  } catch (error) {
    console.error("Audit log creation failed:", error.message);
  }
};