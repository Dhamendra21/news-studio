import mongoose from "mongoose";

const sceneSchema = new mongoose.Schema(
  {
    sceneId: {
      type: String,
      required: true,
    },
    order: {
      type: Number,
      required: true,
    },
    sectionTitle: {
      type: String,
      default: "",
    },
    narrationText: {
      type: String,
      required: true,
    },
    startTime: {
      type: Number,
      default: 0, // In seconds
    },
    duration: {
      type: Number,
      default: 5, // In seconds (precision up to milliseconds)
      min: 0.05,
    },
    visualDescription: {
      type: String,
      default: "",
    },
    suggestedMediaType: {
      type: String,
      enum: [
        "NEWS_FOOTAGE",
        "STOCK_VIDEO",
        "STOCK_IMAGE",
        "HISTORICAL_IMAGE",
        "AI_GENERATED_IMAGE",
        "AI_GENERATED_VIDEO",
        "INFOGRAPHIC",
        "MAP_ANIMATION",
        "TEXT_GRAPHIC",
      ],
      default: "STOCK_IMAGE",
    },
    searchQueries: {
      en: { type: String, default: "" },
      hi: { type: String, default: "" },
    },
    mediaAsset: {
      provider: { type: String, default: null }, // 'pexels' | 'pixabay' | 'local' | null
      assetId: { type: String, default: null },
      mediaType: { type: String, enum: ["image", "video", null], default: null },
      url: { type: String, default: null },
      previewUrl: { type: String, default: null },
      title: { type: String, default: "" },
      creator: { type: String, default: "" },
      sourcePageUrl: { type: String, default: null },
      license: { type: String, default: "Free to use" },
      attribution: { type: String, default: "" },
      scale: { type: Number, default: 100 }, // percentage 30 - 300
      fit: { type: String, enum: ["cover", "contain", "fill"], default: "cover" },
      positionX: { type: Number, default: 50 }, // percentage 0 - 100
      positionY: { type: Number, default: 50 }, // percentage 0 - 100
      brightness: { type: Number, default: 100 }, // percentage 50 - 200
      contrast: { type: Number, default: 100 }, // percentage 50 - 200
      saturation: { type: Number, default: 100 }, // percentage 0 - 200
      blur: { type: Number, default: 0 }, // 0 - 20 px
      rotation: { type: Number, default: 0 }, // 0, 90, 180, 270 degrees
      filter: { type: String, enum: ["none", "grayscale", "sepia", "dramatic_news", "warm", "cool"], default: "none" },
      audioMuted: { type: Boolean, default: true },
      audioVolume: { type: Number, default: 0.3 },
    },
    mediaLayout: {
      type: String,
      enum: ["sequence", "split-vertical", "split-horizontal", "pip", "grid-4"],
      default: "sequence",
    },
    mediaAssets: [
      {
        id: { type: String, default: null },
        provider: { type: String, default: null },
        assetId: { type: String, default: null },
        mediaType: { type: String, enum: ["image", "video", null], default: null },
        url: { type: String, default: null },
        previewUrl: { type: String, default: null },
        title: { type: String, default: "" },
        duration: { type: Number, default: 0 },
        startTime: { type: Number, default: 0 },
        slot: { type: String, default: "primary" },
        scale: { type: Number, default: 100 },
        fit: { type: String, enum: ["cover", "contain", "fill"], default: "cover" },
        positionX: { type: Number, default: 50 },
        positionY: { type: Number, default: 50 },
        brightness: { type: Number, default: 100 },
        contrast: { type: Number, default: 100 },
        saturation: { type: Number, default: 100 },
        blur: { type: Number, default: 0 },
        rotation: { type: Number, default: 0 },
        filter: { type: String, default: "none" },
        audioMuted: { type: Boolean, default: true },
        audioVolume: { type: Number, default: 0.3 },
      },
    ],
    overlayText: {
      headline: { type: String, default: "" },
      supportingText: { type: String, default: "" },
      position: { type: String, enum: ["top", "center", "lower_third"], default: "lower_third" },
    },
    subtitleText: {
      type: String,
      default: "",
    },
    transition: {
      type: String,
      enum: [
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
      ],
      default: "fade",
    },
    transitionDuration: {
      type: Number,
      default: 0.5,
      min: 0.1,
      max: 2.0,
    },
    voiceAsset: {
      audioUrl: { type: String, default: null },
      durationSeconds: { type: Number, default: 0 },
      voice: { type: String, default: "hi_IN-priyamvada-medium" },
    },
    status: {
      type: String,
      enum: ["DRAFT", "MEDIA_READY", "AUDIO_READY", "COMPLETED"],
      default: "DRAFT",
    },
  },
  { _id: false }
);

const videoProjectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    contentPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ContentPackage",
      default: null,
      index: true,
    },
    researchTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResearchTopic",
      default: null,
      index: true,
    },
    format: {
      type: String,
      enum: ["SHORTS", "REELS", "LONG_FORM"],
      default: "SHORTS",
    },
    language: {
      type: String,
      enum: ["HINDI", "HINGLISH"],
      default: "HINDI",
    },
    aspectRatio: {
      type: String,
      enum: ["9:16", "16:9", "1:1"],
      default: "9:16",
    },
    targetDuration: {
      type: Number,
      default: 60, // in seconds
    },
    totalDuration: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["PLANNING", "DRAFT", "READY_TO_RENDER", "RENDERING", "COMPLETED", "FAILED"],
      default: "PLANNING",
      index: true,
    },
    scenes: [sceneSchema],
    renderSettings: {
      resolution: {
        width: { type: Number, default: 1080 },
        height: { type: Number, default: 1920 },
      },
      fps: { type: Number, default: 30 },
      qualityProfile: { type: String, enum: ["standard", "high", "master"], default: "high" },
      videoBitrate: { type: String, default: "8000k" },
      audioBitrate: { type: String, default: "256k" },
      includeSubtitles: { type: Boolean, default: true },
      includeHeadlineBar: { type: Boolean, default: true },
      includeWatermark: { type: Boolean, default: true },
      backgroundMusicVolume: { type: Number, default: 0.12 },
      playbackSpeed: { type: Number, default: 1 },
    },
    selectedMusic: {
      title: { type: String, default: null },
      fileUrl: { type: String, default: null },
      volume: { type: Number, default: 0.12 },
      enabled: { type: Boolean, default: false },
    },
    brandingConfig: {
      playbackSpeed: { type: Number, default: 1 },
      frameSettings: {
        outerBgColor: { type: String, default: "#CC0000" },
        borderColor: { type: String, default: "#FFD700" },
        borderThickness: { type: Number, default: 6 },
        paddingTop: { type: Number, default: 8 },
        paddingBottom: { type: Number, default: 8 },
        paddingX: { type: Number, default: 8 },
        enabled: { type: Boolean, default: true },
      },
      headlineSettings: {
        text: { type: String, default: "RED NEWS BHARAT" },
        bgColor: { type: String, default: "#8B0000" },
        textColor: { type: String, default: "#FFD700" },
        borderColor: { type: String, default: "#FFD700" },
        fontSize: { type: Number, default: 16 },
        fontFamily: { type: String, default: "Noto Sans Devanagari" },
        enabled: { type: Boolean, default: true },
        showBreakingLabel: { type: Boolean, default: true },
        breakingText: { type: String, default: "BREAKING" },
        breakingFontSize: { type: Number, default: 10 },
        heightPercent: { type: Number, default: 10 },
      },
      logoAssetId: { type: String, default: null },
      logoUrl: { type: String, default: null },
      logoOpacity: { type: Number, default: 0.95 },
      logoPosition: {
        type: String,
        enum: ["top-left", "top-right", "bottom-left", "bottom-right"],
        default: "top-left",
      },
      logoSizePercent: { type: Number, default: 15 },
      logoVisible: { type: Boolean, default: true },
      bottomBannerAssetId: { type: String, default: null },
      bottomBannerUrl: { type: String, default: null },
      bottomBannerVisible: { type: Boolean, default: true },
      bottomBannerFit: {
        type: String,
        enum: ["contain", "cover"],
        default: "contain",
      },
      bottomBannerHeightPercent: { type: Number, default: 18 },
      bottomBannerPosition: { type: String, default: "bottom-center" },
      subtitleSettings: {
        enabled: { type: Boolean, default: true },
        bgEnabled: { type: Boolean, default: true },
        boxWidthPercent: { type: Number, default: 88 }, // percentage 40 - 96
        positionX: { type: Number, default: 50 }, // percentage 10 - 90
        positionY: { type: Number, default: 78 }, // percentage 10 - 90
        fontSize: { type: Number, default: 12 },
        fontFamily: { type: String, default: "Noto Sans Devanagari" },
        textColor: { type: String, default: "#FDE047" },
        bgColor: { type: String, default: "rgba(0,0,0,0.85)" },
      },
    },
    currentRenderJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RenderJob",
      default: null,
    },
    exportVersions: [
      {
        version: { type: Number, required: true },
        exportUrl: { type: String, required: true },
        resolution: { type: String, default: "1080x1920" },
        fileSizeBytes: { type: Number, default: 0 },
        durationSeconds: { type: Number, default: 0 },
        timelineDurationSeconds: { type: Number, default: 0 },
        expectedDurationSeconds: { type: Number, default: 0 },
        durationDifferenceSeconds: { type: Number, default: 0 },
        durationMatch: { type: Boolean, default: true },
        renderedAt: { type: Date, default: Date.now },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
videoProjectSchema.index({ status: 1, createdAt: -1 });
videoProjectSchema.index({ createdBy: 1, createdAt: -1 });

const VideoProject = mongoose.models.VideoProject || mongoose.model("VideoProject", videoProjectSchema);
export default VideoProject;

