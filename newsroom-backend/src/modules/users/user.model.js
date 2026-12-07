import mongoose from "mongoose";

export const USER_ROLES = [
  "SUPER_ADMIN",
  "EDITOR_MANAGER",
  "REPORTER_VIEWER"
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: USER_ROLES,
      default: "REPORTER_VIEWER"
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    },

    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

userSchema.index({ role: 1, status: 1 });

export const User = mongoose.model("User", userSchema);