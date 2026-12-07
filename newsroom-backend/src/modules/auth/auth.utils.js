import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const generateToken = (user) => {
  return jwt.sign(
    {
      role: user.role
    },
    env.JWT_SECRET,
    {
      subject: user._id.toString(),
      expiresIn: env.JWT_EXPIRES_IN,
      algorithm: "HS256"
    }
  );
};

export const setAuthCookie = (res, token) => {
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/"
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  });
};