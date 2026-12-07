import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { User } from "../modules/users/user.model.js";

export const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.[env.COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"]
    });

    const user = await User.findOne({
      _id: decoded.sub,
      status: "active"
    }).select("_id name email role status");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or inactive user"
      });
    }

    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session"
      });
    }

    next(error);
  }
};