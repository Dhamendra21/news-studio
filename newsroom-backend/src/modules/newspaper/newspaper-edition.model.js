import mongoose from "mongoose";

// Physical dimensions preset definitions in millimeters
export const PAGE_SIZE_PRESETS = {
  BROADSHEET: { widthMm: 597, heightMm: 749, name: "Broadsheet (597 x 749 mm)" },
  TABLOID: { widthMm: 280, heightMm: 430, name: "Tabloid (280 x 430 mm)" },
  A3: { widthMm: 297, heightMm: 420, name: "A3 (297 x 420 mm)" },
  A4: { widthMm: 210, heightMm: 297, name: "A4 (210 x 297 mm)" },
  CUSTOM: { widthMm: 350, heightMm: 500, name: "Custom Dimensions" },
};

export const EDITORIAL_PRIORITIES = ["LEAD", "HIGH", "NORMAL", "BRIEF", "BREAKING"];
export const EDITION_STATUSES = ["DRAFT", "IN_COMPOSITION", "READY_FOR_PRINT", "PUBLISHED", "ARCHIVED"];

// Placement schema: represents an article, advertisement, or visual block on a 12-column grid
const newspaperPlacementSchema = new mongoose.Schema(
  {
    placementId: {
      type: String,
      required: true,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    // Source Newsroom Article reference (preserves traceability)
    articleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Article",
      default: null,
    },
    // Newspaper-specific editorial copy (isolated from original article)
    editorialSnapshot: {
      headline: { type: String, required: true, trim: true, maxlength: 400 },
      subheadline: { type: String, default: "", trim: true, maxlength: 400 },
      body: { type: String, default: "" },
      byline: { type: String, default: "", trim: true },
      dateline: { type: String, default: "", trim: true },
      sourceAttribution: { type: String, default: "" },
      category: { type: String, default: "GENERAL" },
      wordCount: { type: Number, default: 0 },
      characterCount: { type: Number, default: 0 },
    },
    // 12-Column Grid Geometry & Physical Millimeter Coordinates
    gridPosition: {
      columnStart: { type: Number, required: true, min: 1, max: 12, default: 1 },
      columnSpan: { type: Number, required: true, min: 1, max: 12, default: 4 },
      yMm: { type: Number, required: true, min: 0, default: 0 }, // Vertical offset in mm from header line
      heightMm: { type: Number, required: true, min: 20, default: 80 }, // Physical height in mm
      isAutoHeight: { type: Boolean, default: true },
    },
    editorialPriority: {
      type: String,
      enum: EDITORIAL_PRIORITIES,
      default: "NORMAL",
    },
    locked: {
      type: Boolean,
      default: false, // When true, automated layout algorithms will NOT move or resize this block
    },
    placementType: {
      type: String,
      enum: ["ARTICLE", "ADVERTISEMENT", "GRAPHIC_WIDGET", "PHOTO_FEATURE"],
      default: "ARTICLE",
    },
    isAdvertisement: {
      type: Boolean,
      default: false,
    },
    advertisementDetails: {
      client: { type: String, default: "" },
      targetUrl: { type: String, default: "" },
      isSponsored: { type: Boolean, default: false },
      adPreset: {
        type: String,
        enum: ["EAR_PIECE", "STRIP_AD", "HALF_PAGE", "QUARTER_PAGE", "FULL_PAGE", "CUSTOM"],
        default: "CUSTOM",
      },
      callToAction: { type: String, default: "" },
      phone: { type: String, default: "" },
      qrCodeUrl: { type: String, default: "" },
    },
    widgetData: {
      widgetType: {
        type: String,
        enum: ["WEATHER", "MARKET_RATES", "PULL_QUOTE", "CARTOON_CORNER", "FACT_BOX"],
        default: "WEATHER",
      },
      title: { type: String, default: "" },
      content: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    imageLayout: {
      hasImage: { type: Boolean, default: false },
      url: { type: String, default: "" },
      caption: { type: String, default: "" },
      credit: { type: String, default: "" },
      placement: {
        type: String,
        enum: ["TOP", "EMBEDDED", "SIDE", "BACKGROUND", "NONE"],
        default: "TOP",
      },
      heightMm: { type: Number, default: 40 },
      aspectRatio: { type: String, default: "16:9" },
      fit: { type: String, enum: ["cover", "contain"], default: "cover" },
    },
    textLayout: {
      textColumns: { type: Number, min: 1, max: 6, default: 1 }, // Multi-column text flow inside article box
      headlineFontFamily: { type: String, default: "Rozha One" }, // Display serif for Devanagari
      headlineFontSizePt: { type: Number, default: 22 },
      headlineLineHeight: { type: Number, default: 1.15 },
      bodyFontFamily: { type: String, default: "Tiro Devanagari Hindi" }, // Editorial serif body
      bodyFontSizePt: { type: Number, default: 9.5 },
      bodyLineHeight: { type: Number, default: 1.25 },
      dropCap: { type: Boolean, default: false },
      textAlignment: { type: String, enum: ["left", "justify", "center"], default: "justify" },
      paragraphSpacingPt: { type: Number, default: 3 },
    },
    continuation: {
      isContinued: { type: Boolean, default: false },
      continuedToPageNumber: { type: Number, default: null },
      continuedFromPageNumber: { type: Number, default: null },
      continuationText: { type: String, default: "" }, // e.g. "शेष पृष्ठ 4 पर..."
    },
    styleSettings: {
      borderWidthPt: { type: Number, default: 0.5 },
      borderColor: { type: String, default: "#CCCCCC" },
      hasBorder: { type: Boolean, default: true },
      bgColor: { type: String, default: "transparent" },
      paddingMm: { type: Number, default: 2 },
      dividerStyle: { type: String, enum: ["hairline", "thick", "double", "none"], default: "hairline" },
    },
  },
  { _id: false }
);

// Page schema
const newspaperPageSchema = new mongoose.Schema({
  pageNumber: { type: Number, required: true },
  sectionName: { type: String, required: true, default: "Front Page" }, // e.g. "Front Page", "City/Local", "National", "Business", "Sports"
  pageTitle: { type: String, default: "" },
  customMarginsMm: {
    top: { type: Number, default: null },
    bottom: { type: Number, default: null },
    left: { type: Number, default: null },
    right: { type: Number, default: null },
  },
  headerSettings: {
    enabled: { type: Boolean, default: true },
    leftText: { type: String, default: "" }, // e.g. "नई दिल्ली, बुधवार 22 नवम्बर 2026"
    centerText: { type: String, default: "" }, // Section name
    rightText: { type: String, default: "" }, // e.g. "पृष्ठ 1"
    heightMm: { type: Number, default: 14 },
    showMasthead: { type: Boolean, default: false }, // Only for Front Page
  },
  footerSettings: {
    enabled: { type: Boolean, default: true },
    text: { type: String, default: "रेड न्यूज़ भारत | सर्वाधिकार सुरक्षित" },
    heightMm: { type: Number, default: 8 },
  },
  placements: [newspaperPlacementSchema],
  isLocked: { type: Boolean, default: false },
});

// Edition schema
const newspaperEditionSchema = new mongoose.Schema(
  {
    publicationName: {
      type: String,
      required: true,
      trim: true,
      default: "रेड न्यूज़ भारत (Red News Bharat)",
    },
    logoUrl: {
      type: String,
      default: "",
    },
    editionTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
      default: "दैनिक राष्ट्रीय संस्करण",
    },
    editionNumber: {
      type: String,
      required: true,
      default: () => `VOL-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}${String(new Date().getDate()).padStart(2, "0")}`,
    },
    publicationDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    language: {
      type: String,
      default: "hi",
      trim: true,
    },
    category: {
      type: String,
      default: "NATIONAL",
    },
    price: {
      type: String,
      default: "₹5.00",
    },
    status: {
      type: String,
      enum: EDITION_STATUSES,
      default: "DRAFT",
    },
    // Physical Page Format & Geometry
    pageSettings: {
      pageSize: {
        type: String,
        enum: ["BROADSHEET", "TABLOID", "A3", "A4", "CUSTOM"],
        default: "BROADSHEET",
      },
      orientation: {
        type: String,
        enum: ["PORTRAIT", "LANDSCAPE"],
        default: "PORTRAIT",
      },
      widthMm: {
        type: Number,
        required: true,
        default: PAGE_SIZE_PRESETS.BROADSHEET.widthMm,
      },
      heightMm: {
        type: Number,
        required: true,
        default: PAGE_SIZE_PRESETS.BROADSHEET.heightMm,
      },
      marginsMm: {
        top: { type: Number, default: 14 },
        bottom: { type: Number, default: 12 },
        left: { type: Number, default: 12 },
        right: { type: Number, default: 12 },
      },
    },
    // Master 12-Column Grid Configuration
    gridConfig: {
      columnCount: {
        type: Number,
        default: 12, // Central architectural standard
      },
      columnGutterMm: {
        type: Number,
        default: 4.5, // Standard physical column separation
      },
      headerRegionMm: {
        type: Number,
        default: 18,
      },
      footerRegionMm: {
        type: Number,
        default: 10,
      },
    },
    // Masthead Design Options (Front Page Branding)
    mastheadConfig: {
      enabled: { type: Boolean, default: true },
      title: { type: String, default: "रेड न्यूज़ भारत" },
      tagline: { type: String, default: "सत्यमेव जयते · निष्पक्ष और सटीक समाचार" },
      establishedYear: { type: String, default: "2024" },
      editionLocation: { type: String, default: "नई दिल्ली" },
      bgColor: { type: String, default: "#FFFFFF" },
      textColor: { type: String, default: "#111111" },
      accentColor: { type: String, default: "#CC0000" },
      heightMm: { type: Number, default: 45 },
    },
    // Pages in this Edition
    pages: [newspaperPageSchema],
    totalPages: {
      type: Number,
      default: 4,
    },
    // Audit & Authorship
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
    exportUrl: {
      type: String,
      default: null,
    },
    currentExportJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NewspaperExportJob",
      default: null,
    },
  },
  { timestamps: true }
);

newspaperEditionSchema.index({ publicationDate: -1, status: 1 });
newspaperEditionSchema.index({ editionNumber: 1 });
newspaperEditionSchema.index({ createdBy: 1 });

export const NewspaperEdition = mongoose.model("NewspaperEdition", newspaperEditionSchema);
export default NewspaperEdition;
