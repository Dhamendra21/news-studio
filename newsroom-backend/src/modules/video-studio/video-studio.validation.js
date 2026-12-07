import { z } from "zod";

export const createVideoProjectSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().optional().default(""),
  contentPackageId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ContentPackage ID").optional(),
  researchTopicId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ResearchTopic ID").optional(),
  format: z.enum(["SHORTS", "REELS", "LONG_FORM"]).default("SHORTS"),
  language: z.enum(["HINDI", "HINGLISH"]).default("HINDI"),
  targetDuration: z.number().int().positive().max(180).default(60),
  brandingConfig: z.record(z.any()).optional(),
}).passthrough();

export const updateSceneSchema = z.object({
  narrationText: z.string().min(1).optional(),
  duration: z.number().positive().min(0.05).max(180).optional(),
  visualDescription: z.string().optional(),
  suggestedMediaType: z.string().optional(),
  searchQueries: z
    .object({
      en: z.string().optional(),
      hi: z.string().optional(),
    })
    .optional(),
  mediaAsset: z
    .object({
      provider: z.string().nullable().optional(),
      assetId: z.string().nullable().optional(),
      mediaType: z.enum(["image", "video"]).nullable().optional(),
      url: z.string().min(1).nullable().optional(),
      previewUrl: z.string().nullable().optional(),
      title: z.string().optional(),
      creator: z.string().optional(),
      sourcePageUrl: z.string().nullable().optional(),
      license: z.string().optional(),
      attribution: z.string().optional(),
      scale: z.number().min(30).max(300).optional(),
      fit: z.enum(["cover", "contain", "fill"]).optional(),
      positionX: z.number().min(0).max(100).optional(),
      positionY: z.number().min(0).max(100).optional(),
      brightness: z.number().min(30).max(250).optional(),
      contrast: z.number().min(30).max(250).optional(),
      saturation: z.number().min(0).max(250).optional(),
      blur: z.number().min(0).max(30).optional(),
      rotation: z.number().optional(),
      filter: z.enum(["none", "grayscale", "sepia", "dramatic_news", "warm", "cool"]).optional(),
    })
    .optional(),
  overlayText: z
    .object({
      headline: z.string().optional(),
      supportingText: z.string().optional(),
      position: z.enum(["top", "center", "lower_third"]).optional(),
    })
    .optional(),
  subtitleText: z.string().optional(),
  transition: z
    .enum([
      "cut",
      "fade",
      "crossfade",
      "wipeleft",
      "wiperight",
      "slideleft",
      "slideright",
      "circlecrop",
      "dissolve",
      "zoom_in",
      "zoom_out",
      "slide_left",
      "slide_right",
    ])
    .optional(),
  transitionDuration: z.number().min(0.1).max(2.0).optional(),
  mediaLayout: z.enum(["sequence", "split-vertical", "split-horizontal", "pip", "grid-4"]).optional(),
  mediaAssets: z.array(z.record(z.any())).optional(),
}).passthrough();

export const reorderScenesSchema = z.object({
  sceneIds: z.array(z.string().min(1)).min(1, "sceneIds array cannot be empty"),
});

export const searchMediaSchema = z.object({
  query: z.string().min(1, "Search query is required"),
  mediaType: z.enum(["all", "image", "video"]).default("all"),
  orientation: z.enum(["all", "portrait", "landscape"]).default("portrait"),
  limit: z.coerce.number().int().positive().max(30).default(12),
});

export const selectMediaSchema = z.object({
  provider: z.string().optional().default("custom"),
  assetId: z.string().optional().nullable(),
  mediaType: z.enum(["image", "video"]).optional().default("image"),
  url: z.string().min(1, "Valid media URL or path is required"),
  previewUrl: z.string().optional().nullable(),
  title: z.string().optional(),
  creator: z.string().optional(),
  sourcePageUrl: z.string().optional().nullable(),
  license: z.string().optional(),
  attribution: z.string().optional(),
  action: z.string().optional(),
  slotIndex: z.number().optional(),
  id: z.string().optional(),
  duration: z.number().optional(),
}).passthrough();

export const updateProjectSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  renderSettings: z
    .object({
      resolution: z.object({ width: z.number(), height: z.number() }).optional(),
      fps: z.number().optional(),
      includeSubtitles: z.boolean().optional(),
      includeHeadlineBar: z.boolean().optional(),
      backgroundMusicVolume: z.number().min(0).max(1).optional(),
    })
    .optional(),
  selectedMusic: z
    .object({
      title: z.string().nullable().optional(),
      fileUrl: z.string().nullable().optional(),
      volume: z.number().min(0).max(1).optional(),
      enabled: z.boolean().optional(),
    })
    .optional(),
  brandingConfig: z
    .object({
      frameSettings: z
        .object({
          outerBgColor: z.string().optional(),
          borderColor: z.string().optional(),
          borderThickness: z.number().min(0).max(50).optional(),
          paddingTop: z.number().min(0).max(50).optional(),
          paddingBottom: z.number().min(0).max(50).optional(),
          paddingX: z.number().min(0).max(50).optional(),
          enabled: z.boolean().optional(),
        })
        .optional(),
      headlineSettings: z
        .object({
          text: z.string().optional(),
          bgColor: z.string().optional(),
          textColor: z.string().optional(),
          borderColor: z.string().optional(),
          fontSize: z.number().min(8).max(64).optional(),
          enabled: z.boolean().optional(),
          showBreakingLabel: z.boolean().optional(),
          breakingText: z.string().optional(),
          heightPercent: z.number().min(5).max(30).optional(),
        })
        .optional(),
      logoAssetId: z.string().nullable().optional(),
      logoUrl: z.string().nullable().optional(),
      logoOpacity: z.number().min(0).max(1).optional(),
      logoPosition: z.enum(["top-left", "top-right", "bottom-left", "bottom-right"]).optional(),
      logoSizePercent: z.number().min(5).max(40).optional(),
      logoVisible: z.boolean().optional(),
      bottomBannerAssetId: z.string().nullable().optional(),
      bottomBannerUrl: z.string().nullable().optional(),
      bottomBannerVisible: z.boolean().optional(),
      bottomBannerFit: z.enum(["contain", "cover"]).optional(),
      bottomBannerHeightPercent: z.number().min(5).max(40).optional(),
      bottomBannerPosition: z.string().optional(),
      subtitleSettings: z
        .object({
          enabled: z.boolean().optional(),
          bgEnabled: z.boolean().optional(),
          boxWidthPercent: z.number().min(30).max(98).optional(),
          positionX: z.number().min(5).max(95).optional(),
          positionY: z.number().min(5).max(95).optional(),
          fontSize: z.number().min(8).max(36).optional(),
          textColor: z.string().optional(),
          bgColor: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
});

