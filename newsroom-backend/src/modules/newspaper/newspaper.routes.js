import { Router } from "express";
import { NewspaperController } from "./newspaper.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";

const router = Router();

router.use(authenticate);

// Article pool (Available to all authenticated newsroom users)
router.get("/articles/pool", asyncHandler(NewspaperController.getArticlePool));

// Editions CRUD
router.get("/editions", asyncHandler(NewspaperController.listEditions));
router.get("/editions/:id", asyncHandler(NewspaperController.getEditionById));

// Editorial creation and management
router.post(
  "/editions",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.createEdition)
);

router.patch(
  "/editions/:id",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.updateEdition)
);

router.patch(
  "/editions/:id/status",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.updateStatus)
);

router.delete(
  "/editions/:id",
  authorize("SUPER_ADMIN"),
  asyncHandler(NewspaperController.deleteEdition)
);

// Page management
router.post(
  "/editions/:id/pages",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.addPage)
);

router.delete(
  "/editions/:id/pages/:pageNumber",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.deletePage)
);

router.post(
  "/editions/:id/pages/reorder",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.reorderPages)
);

// Page settings update (section name, running headers, masthead toggle)
router.patch(
  "/editions/:id/pages/:pageNumber/settings",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.updatePageSettings)
);

// Advertisement and Graphic Widgets placement routes
router.post(
  "/editions/:id/pages/:pageNumber/advertisements",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.addAdvertisement)
);

router.post(
  "/editions/:id/pages/:pageNumber/graphic-widgets",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.addGraphicWidget)
);

// Article placement management on specific page
router.post(
  "/editions/:id/pages/:pageNumber/placements",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.addArticleToPage)
);

router.patch(
  "/editions/:id/pages/:pageNumber/placements/:placementId",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.updatePlacement)
);

router.delete(
  "/editions/:id/pages/:pageNumber/placements/:placementId",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.removePlacement)
);

router.post(
  "/editions/:id/pages/:pageNumber/placements/:placementId/move",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.movePlacement)
);

// 12-Column Auto-Layout Engine routes
router.post(
  "/editions/:id/pages/:pageNumber/auto-layout",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.autoLayoutPage)
);

router.post(
  "/editions/:id/auto-layout",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.autoLayoutEdition)
);

// Templates & Blueprints routes
router.get("/templates", asyncHandler(NewspaperController.listTemplates));
router.get("/templates/:templateId", asyncHandler(NewspaperController.getTemplateById));
router.post(
  "/templates",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.createTemplate)
);

router.post(
  "/editions/:id/pages/:pageNumber/save-as-template",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.savePageAsTemplate)
);

router.post(
  "/editions/:id/pages/:pageNumber/apply-template",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.applyTemplateToPage)
);

// Masthead configuration route
router.patch(
  "/editions/:id/masthead",
  authorize("EDITOR_MANAGER", "SUPER_ADMIN"),
  asyncHandler(NewspaperController.updateMasthead)
);

// Print-Ready PDF Export routes
router.get("/editions/:id/export/pdf", asyncHandler(NewspaperController.exportEditionPdf));
router.get("/editions/:id/pages/:pageNumber/export/pdf", asyncHandler(NewspaperController.exportPagePdf));

export default router;
