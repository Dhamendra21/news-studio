
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import { connectYouTube, getYouTubeAuthUrl, youtubeOAuthCallback } from "./youtube-oauth.controller.js";
import { getYouTubeChannel, syncAllYouTubeData } from "./youtube-api.controller.js";
import { syncVideos } from "./youtube-video.controller.js";
import { syncAnalytics } from "./youtube-analytics.controller.js";
import { syncVideoAnalyticsController } from "./youtube-video-analytics.controller.js";
import { getAnalyticsOverview } from "./youtube-analytics-read.controller.js";
import { getDailyAnalytics } from './youtube-analytics-daily.controller.js';
import { getTopVideos } from "./youtube-top-videos.controller.js";
import { getVideoPerformanceController } from "./youtube-video-performance.controller.js";
import { getTrafficSourcesController } from "./youtube-traffic-sources.controller.js";
import { getPublishingPatternController } from "./youtube-publishing-pattern.controller.js";
import { getCategoryPerformanceController } from "./youtube-category-performance.controller.js";
import { getAudienceRetentionController } from "./youtube-audience-retention.controller.js";
import { getGrowthIntelligenceController } from "./youtube-growth-intelligence.controller.js";
import { analyzeChannelGrowthController } from "./youtube-growth-analysis.controller.js";
import { generateDailyGrowthReportController } from "./youtube-daily-growth-report.controller.js";
import { getGrowthReportHistoryController } from "./youtube-growth-report-history.controller.js";
import { getGrowthReportDetailController } from "./youtube-growth-report-detail.controller.js";
import { getYouTubeDashboardController } from "./youtube-dashboard.controller.js";

const router = Router();
const EDITORIAL_ROLES = ["SUPER_ADMIN", "EDITOR_MANAGER"];

// Connect YouTube channel
router.get(
    "/connect",
    authenticate,
    authorize(EDITORIAL_ROLES),
    connectYouTube
);

// Get OAuth authorization URL for client-side redirection
router.get(
    "/auth-url",
    authenticate,
    authorize(EDITORIAL_ROLES),
    getYouTubeAuthUrl
);

router.get("/oauth/callback", youtubeOAuthCallback);

router.get(
    "/channel",
    authenticate,
    authorize(EDITORIAL_ROLES),
    getYouTubeChannel
);

// Unified Sync YouTube Data (Videos + Daily Analytics + Video Analytics)
router.post(
    "/sync",
    authenticate,
    authorize(EDITORIAL_ROLES),
    syncAllYouTubeData
);

router.post(
    '/videos/sync',
    authenticate,
    authorize(EDITORIAL_ROLES),
    syncVideos
);

router.post(
    "/analytics/sync",
    authenticate,
    authorize(EDITORIAL_ROLES),
    syncAnalytics
);

router.post(
  "/videos/analytics/sync",
  authenticate,
  authorize(EDITORIAL_ROLES),
  syncVideoAnalyticsController
);

router.get(
  "/analytics/overview",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getAnalyticsOverview
);

router.get(
  "/analytics/daily",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getDailyAnalytics
);

router.get(
  "/videos/top-performing",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getTopVideos
);

router.get(
  "/videos/:videoId/performance",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getVideoPerformanceController
);

router.get(
  "/analytics/traffic-sources",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getTrafficSourcesController
);

router.get(
  "/analytics/publishing-pattern",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getPublishingPatternController
);

router.get(
  "/analytics/category-performance",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getCategoryPerformanceController
);

router.get(
  "/videos/:videoId/audience-retention",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getAudienceRetentionController
);

router.get(
  "/analytics/growth-intelligence",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getGrowthIntelligenceController
);

router.post(
  "/analytics/growth-analysis",
  authenticate,
  authorize(EDITORIAL_ROLES),
  analyzeChannelGrowthController
);

router.post(
  "/analytics/daily-report/generate",
  authenticate,
  authorize(EDITORIAL_ROLES),
  generateDailyGrowthReportController
);

router.get(
  "/analytics/daily-reports",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getGrowthReportHistoryController
);

router.get(
  "/analytics/daily-reports/:reportId",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getGrowthReportDetailController
);

router.get(
  "/dashboard",
  authenticate,
  authorize(EDITORIAL_ROLES),
  getYouTubeDashboardController
);

export default router;
