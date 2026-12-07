import express from "express";
import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import { VideoStudioController } from "./video-studio.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createVideoProjectSchema,
  updateSceneSchema,
  reorderScenesSchema,
  updateProjectSchema,
  selectMediaSchema,
} from "./video-studio.validation.js";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.resolve(process.cwd(), "storage/media"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = crypto.randomUUID().slice(0, 8);
    cb(null, `upload_${Date.now()}_${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
});

const bannerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.resolve(process.cwd(), "storage/banners"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = crypto.randomUUID().slice(0, 8);
    cb(null, `banner_${Date.now()}_${unique}${ext}`);
  },
});

const bannerUpload = multer({
  storage: bannerStorage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max for banner image
  fileFilter: (req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PNG, JPG, JPEG, and WebP images are allowed for banners"));
    }
  },
});

const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.resolve(process.cwd(), "storage/logos"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = crypto.randomUUID().slice(0, 8);
    cb(null, `logo_${Date.now()}_${unique}${ext}`);
  },
});

const logoUpload = multer({
  storage: logoStorage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB max for logo image
  fileFilter: (req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/svg+xml"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PNG, JPG, JPEG, WebP, and SVG images are allowed for logos"));
    }
  },
});

const musicStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.resolve(process.cwd(), "storage/music"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 30);
    const unique = crypto.randomUUID().slice(0, 8);
    cb(null, `music_${Date.now()}_${cleanBase}_${unique}${ext}`);
  },
});

const musicUpload = multer({
  storage: musicStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowedExts = [".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExts.includes(ext) || file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error("Only audio files (MP3, WAV, M4A, AAC, OGG) are allowed for background music"));
    }
  },
});

const router = express.Router();

// Require authenticated user (minimum REPORTER_VIEWER for reading, EDITOR_MANAGER for modifications)
router.use(authenticate);

router.post(
  "/",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  validate(createVideoProjectSchema),
  VideoStudioController.createProject
);

router.get("/", VideoStudioController.getProjects);
router.get("/media/search", VideoStudioController.searchMedia);
router.get("/media/library", VideoStudioController.listMediaLibrary);
router.get("/music/list", VideoStudioController.getAvailableMusic);
router.post(
  "/music/upload",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  musicUpload.single("file"),
  VideoStudioController.uploadMusic
);
router.get("/media/banners", VideoStudioController.listBanners);
router.get("/media/logos", VideoStudioController.listLogos);

router.post(
  "/media/upload",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  upload.single("file"),
  VideoStudioController.uploadMedia
);

router.post(
  "/media/import-url",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  VideoStudioController.importMediaFromUrl
);

router.post(
  "/media/generate-ai",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  VideoStudioController.generateAiImage
);

router.post(
  "/media/create-backdrop",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  VideoStudioController.createBackdrop
);

router.post(
  "/media/banner/upload",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  bannerUpload.single("file"),
  VideoStudioController.uploadBanner
);

router.post(
  "/media/logo/upload",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  logoUpload.single("file"),
  VideoStudioController.uploadLogo
);

router.get("/:id", VideoStudioController.getProjectById);
router.patch(
  "/:id",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  validate(updateProjectSchema),
  VideoStudioController.updateProject
);

router.post(
  "/:id/generate-scenes",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  VideoStudioController.generateScenes
);

router.patch(
  "/:id/scenes/:sceneId",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  validate(updateSceneSchema),
  VideoStudioController.updateScene
);

router.post(
  "/:id/scenes/:sceneId/select-media",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  validate(selectMediaSchema),
  VideoStudioController.selectSceneMedia
);

router.post(
  "/:id/reorder-scenes",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  validate(reorderScenesSchema),
  VideoStudioController.reorderScenes
);

router.post(
  "/:id/generate-voice",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  VideoStudioController.generateVoice
);

router.post(
  "/:id/render",
  authorize("EDITOR_MANAGER", "ADMIN", "SUPER_ADMIN"),
  VideoStudioController.renderVideo
);

router.get("/:id/render-jobs/:jobId", VideoStudioController.getRenderJob);

router.get("/:id/subtitles", VideoStudioController.exportSubtitles);

export default router;

