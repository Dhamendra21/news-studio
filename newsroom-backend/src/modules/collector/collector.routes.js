import { Router } from "express";

import {
  collectSingleSource,
  collectAllSources,
  getCollectionLogs,
} from "./collector.controller.js";

import {authenticate} from "../../middleware/auth.middleware.js";
import {authorize} from "../../middleware/authorize.middleware.js";
import {asyncHandler} from "../../utils/async-handler.js";

const router = Router();

router.use(authenticate);

router.post(
  "/sources/:id",
  authorize("SUPER_ADMIN", "EDITOR_MANAGER"),
  asyncHandler(collectSingleSource)
);

router.post(
  "/run",
  authorize("SUPER_ADMIN", "EDITOR_MANAGER"),
  asyncHandler(collectAllSources)
);

router.get(
  "/logs",
  authorize("SUPER_ADMIN", "EDITOR_MANAGER"),
  asyncHandler(getCollectionLogs)
);

export default router;