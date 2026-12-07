import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { exportPackageController } from "./content-export.controller.js";

const router = Router();

router.use(authenticate);

router.get("/:id", exportPackageController);

export default router;

