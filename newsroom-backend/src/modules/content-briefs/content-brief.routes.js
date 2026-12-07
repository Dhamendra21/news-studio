import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createBriefController,
  getBriefsController,
  getBriefByIdController,
  updateBriefController,
  deleteBriefController,
} from "./content-brief.controller.js";
import {
  createContentBriefSchema,
  updateContentBriefSchema,
} from "./content-brief.validation.js";

const router = Router();

router.use(authenticate);

router.post("/", validate(createContentBriefSchema), createBriefController);
router.get("/", getBriefsController);
router.get("/:id", getBriefByIdController);
router.patch("/:id", validate(updateContentBriefSchema), updateBriefController);
router.delete("/:id", deleteBriefController);

export default router;

