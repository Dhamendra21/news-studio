import { Router } from "express";

import {
  createSource,
  getSources,
  getSourceById,
  updateSource,
  updateSourceStatus,
} from "./source.controller.js";

import {
  createSourceSchema,
  updateSourceSchema,
  updateSourceStatusSchema,
} from "./source.validation.js";

import {authenticate} from "../../middleware/auth.middleware.js";
import {authorize} from "../../middleware/authorize.middleware.js";
import {validate} from "../../middleware/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";

const router = Router();

router.use(authenticate);

router.use(authorize("SUPER_ADMIN", "EDITOR_MANAGER"));

router
  .route("/")
  .post(validate(createSourceSchema), asyncHandler(createSource))
  .get(asyncHandler(getSources));

router.patch(
  "/:id/status",
  validate(updateSourceStatusSchema),
  asyncHandler(updateSourceStatus)
);

router
  .route("/:id")
  .get(asyncHandler(getSourceById))
  .patch(validate(updateSourceSchema), asyncHandler(updateSource));

export default router;