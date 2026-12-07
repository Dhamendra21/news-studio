import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  generateContentPackageSchema,
  updateContentPackageSchema,
  regenerateSectionSchema,
  approvalActionSchema,
} from "./content-package.validation.js";
import {
  generatePackageController,
  getPackagesController,
  getPackageByIdController,
  updatePackageController,
  regenerateSceneController,
  restoreVersionController,
  getJobStatusController,
} from "./content-package.controller.js";

const router = Router();

router.use(authenticate);

router.post("/generate", validate(generateContentPackageSchema), generatePackageController);
router.get("/jobs/:jobId", getJobStatusController);

router.get("/", getPackagesController);
router.get("/:id", getPackageByIdController);
router.put("/:id", validate(updateContentPackageSchema), updatePackageController);
router.post("/:id/regenerate-scene", validate(regenerateSectionSchema), regenerateSceneController);
router.post("/:id/restore-version", restoreVersionController);

export default router;
