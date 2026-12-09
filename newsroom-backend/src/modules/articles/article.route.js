import { Router } from "express";

import {
  getArticles,
  getArticleById,
  updateArticleStatus,
  cleanupArticlesController,
} from "./article.controller.js";

import {
  updateArticleStatusSchema,
  cleanupArticlesSchema,
} from "./article.validation.js";

import {authenticate} from "../../middleware/auth.middleware.js";
import {authorize} from "../../middleware/authorize.middleware.js";
import {validate} from "../../middleware/validate.middleware.js";
import {asyncHandler} from "../../utils/async-handler.js";

const router = Router();

router.use(authenticate);

// All authenticated users can view articles.
router.get("/", asyncHandler(getArticles));

// Admin and editor can manually trigger old-article cleanup.
router.post(
  "/cleanup",
  authorize("SUPER_ADMIN", "EDITOR_MANAGER"),
  validate(cleanupArticlesSchema),
  asyncHandler(cleanupArticlesController)
);

router.get("/:id", asyncHandler(getArticleById));

// Only admin and editor can change editorial status.
router.patch(
  "/:id/status",
  authorize("SUPER_ADMIN", "EDITOR_MANAGER"),
  validate(updateArticleStatusSchema),
  asyncHandler(updateArticleStatus)
);

export default router;