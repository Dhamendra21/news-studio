import mongoose from "mongoose";

const auditSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },

    action: {
      type: String,
      required: true,
      maxlength: 100
    },

    resource: {
      type: String,
      default: null
    },

    resourceId: {
      type: String,
      default: null
    },

    ipAddress: {
      type: String,
      default: null
    },

    userAgent: {
      type: String,
      default: null
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { timestamps: true }
);

auditSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model("AuditLog", auditSchema);