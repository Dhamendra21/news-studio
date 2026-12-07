
import { Router } from "express";
import { testAI, getAIProvidersStatusController } from "./ai.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import { summarizeArticleController } from "./article-ai.controller.js";
import {
  getArticleMemoryController,
} from "../memory/article-memory.controller.js";

import {
  runMemoryCleanupController,
} from "../memory/article-memory.controller.js";


const router = Router();

router.get("/status", authenticate, getAIProvidersStatusController);

router.get(
  "/test",
  authenticate,
  authorize("SUPER_ADMIN"),
  testAI
);

router.post(
  "/articles/:articleId/summarize",
  authenticate,
  authorize("SUPER_ADMIN", "EDITOR_MANAGER"),
  summarizeArticleController
);

router.get(
  "/articles/:articleId/memory",
  authenticate,
  getArticleMemoryController
);

router.post(
  "/memory/cleanup",
  authenticate,
  authorize("SUPER_ADMIN"),
  runMemoryCleanupController
);


export default router;