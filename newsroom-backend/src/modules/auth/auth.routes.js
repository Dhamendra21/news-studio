import { Router } from "express";
import rateLimit from "express-rate-limit";

import { asyncHandler } from "../../utils/async-handler.js";
import { validate } from "../../middleware/validate.middleware.js";
import { authenticate } from "../../middleware/auth.middleware.js";

import {
  register,
  login,
  logout,
  getMe
} from "./auth.controller.js";

import {
  registerSchema,
  loginSchema
} from "./auth.validation.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Try again later."
  }
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Try again later."
  }
});

router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  asyncHandler(register)
);

router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  asyncHandler(login)
);

router.post(
  "/logout",
  authenticate,
  asyncHandler(logout)
);

router.get(
  "/me",
  authenticate,
  asyncHandler(getMe)
);

export default router;