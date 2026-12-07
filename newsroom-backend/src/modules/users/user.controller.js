import bcrypt from "bcryptjs";

import { User } from "./user.model.js";
import { createAuditLog } from "../audit/audit.service.js";

export const listUsers = async (req, res) => {
  const users = await User.find()
    .select("_id name email role status lastLoginAt createdAt")
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({
    success: true,
    data: {
      users,
      count: users.length
    }
  });
};

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role
    });

    await createAuditLog({
      userId: req.user.id,
      action: "USER_CREATED",
      resource: "user",
      resourceId: user._id.toString(),
      req,
      metadata: { role: user.role }
    });

    return res.status(201).json({
      success: true,
      message: "Team member created successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status
        }
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists"
      });
    }

    next(error);
  }
};