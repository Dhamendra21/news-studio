import { Router } from "express";

import {
  getArticles,
  getArticleById,
  updateArticleStatus,
} from "./article.controller.js";

import {
  updateArticleStatusSchema,
} from "./article.validation.js";

import {authenticate} from "../../middleware/auth.middleware.js";
import {authorize} from "../../middleware/authorize.middleware.js";
import {validate} from "../../middleware/validate.middleware.js";
import {asyncHandler} from "../../utils/async-handler.js";

const router = Router();

router.use(authenticate);

// All authenticated users can view articles.
router.get("/", asyncHandler(getArticles));
router.get("/:id", asyncHandler(getArticleById));

// Only admin and editor can change editorial status.
router.patch(
  "/:id/status",
  authorize("SUPER_ADMIN", "EDITOR_MANAGER"),
  validate(updateArticleStatusSchema),
  asyncHandler(updateArticleStatus)
);

export default router;