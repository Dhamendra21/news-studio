import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  getPendingApprovalsController,
  submitApprovalController,
  approvePackageController,
  requestChangesPackageController,
  rejectPackageController,
} from "./editorial-approval.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getPendingApprovalsController);
router.post("/:id/submit", submitApprovalController);
router.post("/:id/approve", approvePackageController);
router.post("/:id/request-changes", requestChangesPackageController);
router.post("/:id/reject", rejectPackageController);

export default router;

