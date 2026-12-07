import { Router } from "express";

import { asyncHandler } from "../../utils/async-handler.js";
import { validate } from "../../middleware/validate.middleware.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";

import {
  listUsers,
  createUser
} from "./user.controller.js";

import { createUserSchema } from "./user.validation.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorize("SUPER_ADMIN"),
  asyncHandler(listUsers)
);

router.post(
  "/",
  authorize("SUPER_ADMIN"),
  validate(createUserSchema),
  asyncHandler(createUser)
);

export default router;