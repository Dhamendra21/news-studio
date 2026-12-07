import bcrypt from "bcryptjs";

import { User } from "../users/user.model.js";
import { createAuditLog } from "../audit/audit.service.js";

import {
  generateToken,
  setAuthCookie,
  clearAuthCookie
} from "./auth.utils.js";

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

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

    const userCount = await User.countDocuments();
    const role = userCount === 0 ? "SUPER_ADMIN" : "REPORTER_VIEWER";

    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role
    });

    const token = generateToken(user);
    setAuthCookie(res, token);

    await createAuditLog({
      userId: user._id,
      action: "AUTH_REGISTER",
      resource: "user",
      resourceId: user._id.toString(),
      req
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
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

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail
    }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = generateToken(user);
    setAuthCookie(res, token);

    await createAuditLog({
      userId: user._id,
      action: "AUTH_LOGIN",
      resource: "user",
      resourceId: user._id.toString(),
      req
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res) => {
  clearAuthCookie(res);

  await createAuditLog({
    userId: req.user.id,
    action: "AUTH_LOGOUT",
    resource: "user",
    resourceId: req.user.id.toString(),
    req
  });

  return res.status(200).json({
    success: true,
    message: "Logout successful"
  });
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Authenticated user",
    data: {
      user: req.user
    }
  });
};