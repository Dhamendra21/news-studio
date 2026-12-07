import { Router } from "express";
import { getStatus } from "./schedular.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";

const router = Router()

router.get(
  "/status",
  authenticate,
  authorize("SUPER_ADMIN"),
  getStatus
);

export default router;