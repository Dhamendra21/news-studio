import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    plan: {
      type: String,
      enum: ["pilot", "standard", "enterprise"],
      default: "pilot"
    },
    status: {
      type: String,
      enum: ["active", "suspended", "deleted"],
      default: "active"
    }
  },
  { timestamps: true }
);

export const Tenant = mongoose.model("Tenant", tenantSchema);

