import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  getTopicsController,
  getTopicReportController,
  discoverTopicsController,
} from "./research.controller.js";

const router = Router();

router.use(authenticate);

router.get("/topics", getTopicsController);
router.post("/topics/discover", discoverTopicsController);
router.get("/topics/:id/report", getTopicReportController);

export default router;

