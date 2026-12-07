import { z } from "zod";

export const createEditionSchema = z.object({
  publicationName: z.string().min(1).max(200).optional(),
  logoUrl: z.string().optional(),
  editionTitle: z.string().min(1).max(250),
  editionNumber: z.string().min(1).max(100).optional(),
  publicationDate: z.string().or(z.date()).optional(),
  language: z.string().default("hi"),
  category: z.string().default("NATIONAL"),
  price: z.string().default("₹5.00"),
  pageSize: z.enum(["BROADSHEET", "TABLOID", "A3", "A4", "CUSTOM"]).default("BROADSHEET"),
  orientation: z.enum(["PORTRAIT", "LANDSCAPE"]).default("PORTRAIT"),
  widthMm: z.number().positive().optional(),
  heightMm: z.number().positive().optional(),
  numberOfPages: z.number().int().min(1).max(64).default(4),
  columnCount: z.number().int().min(1).max(24).default(12),
  columnGutterMm: z.number().positive().default(4.5),
});

export const updateEditionSchema = z.object({
  publicationName: z.string().min(1).max(200).optional(),
  logoUrl: z.string().optional(),
  editionTitle: z.string().min(1).max(250).optional(),
  editionNumber: z.string().min(1).max(100).optional(),
  publicationDate: z.string().or(z.date()).optional(),
  language: z.string().optional(),
  category: z.string().optional(),
  price: z.string().optional(),
  status: z.enum(["DRAFT", "IN_COMPOSITION", "READY_FOR_PRINT", "PUBLISHED", "ARCHIVED"]).optional(),
  pageSettings: z.object({
    pageSize: z.enum(["BROADSHEET", "TABLOID", "A3", "A4", "CUSTOM"]).optional(),
    orientation: z.enum(["PORTRAIT", "LANDSCAPE"]).optional(),
    widthMm: z.number().positive().optional(),
    heightMm: z.number().positive().optional(),
    marginsMm: z.object({
      top: z.number().min(0).optional(),
      bottom: z.number().min(0).optional(),
      left: z.number().min(0).optional(),
      right: z.number().min(0).optional(),
    }).optional(),
  }).optional(),
  gridConfig: z.object({
    columnCount: z.number().int().min(1).max(24).optional(),
    columnGutterMm: z.number().positive().optional(),
    headerRegionMm: z.number().min(0).optional(),
    footerRegionMm: z.number().min(0).optional(),
  }).optional(),
  mastheadConfig: z.object({
    enabled: z.boolean().optional(),
    title: z.string().optional(),
    tagline: z.string().optional(),
    establishedYear: z.string().optional(),
    editionLocation: z.string().optional(),
    bgColor: z.string().optional(),
    textColor: z.string().optional(),
    accentColor: z.string().optional(),
    heightMm: z.number().positive().optional(),
  }).optional(),
});

export const updateEditionStatusSchema = z.object({
  status: z.enum(["DRAFT", "IN_COMPOSITION", "READY_FOR_PRINT", "PUBLISHED", "ARCHIVED"]),
});

export const addPageSchema = z.object({
  sectionName: z.string().min(1).max(100).default("News Section"),
  pageTitle: z.string().optional(),
  templateId: z.string().optional(),
});

export const reorderPagesSchema = z.object({
  pageOrder: z.array(z.number().int().positive()).min(1),
});

export const addArticlePlacementSchema = z.object({
  articleId: z.string().min(1),
  columnStart: z.number().int().min(1).max(12).default(1),
  columnSpan: z.number().int().min(1).max(12).default(4),
  yMm: z.number().min(0).default(0),
  heightMm: z.number().min(10).default(80),
  editorialPriority: z.enum(["LEAD", "HIGH", "NORMAL", "BRIEF", "BREAKING"]).default("NORMAL"),
  locked: z.boolean().default(false),
  headlineOverride: z.string().optional(),
  bodyOverride: z.string().optional(),
  bylineOverride: z.string().optional(),
});

export const updatePageSettingsSchema = z.object({
  sectionName: z.string().min(1).max(100).optional(),
  pageTitle: z.string().optional(),
  headerSettings: z.object({
    enabled: z.boolean().optional(),
    leftText: z.string().optional(),
    centerText: z.string().optional(),
    rightText: z.string().optional(),
    showMasthead: z.boolean().optional(),
  }).optional(),
  footerSettings: z.object({
    enabled: z.boolean().optional(),
    text: z.string().optional(),
  }).optional(),
});

export const addAdvertisementSchema = z.object({
  client: z.string().min(1).max(200),
  adPreset: z.enum(["EAR_PIECE", "STRIP_AD", "HALF_PAGE", "QUARTER_PAGE", "FULL_PAGE", "CUSTOM"]).default("STRIP_AD"),
  columnStart: z.number().int().min(1).max(12).default(1),
  columnSpan: z.number().int().min(1).max(12).default(12),
  yMm: z.number().min(0).default(0),
  heightMm: z.number().min(10).default(45),
  imageUrl: z.string().optional(),
  targetUrl: z.string().optional(),
  callToAction: z.string().optional(),
  phone: z.string().optional(),
  isSponsored: z.boolean().default(true),
  locked: z.boolean().default(true),
  bgColor: z.string().default("#FFFDF0"),
});

export const addGraphicWidgetSchema = z.object({
  widgetType: z.enum(["WEATHER", "MARKET_RATES", "PULL_QUOTE", "CARTOON_CORNER", "FACT_BOX"]),
  title: z.string().min(1).max(200),
  columnStart: z.number().int().min(1).max(12).default(1),
  columnSpan: z.number().int().min(1).max(12).default(3),
  yMm: z.number().min(0).default(0),
  heightMm: z.number().min(20).default(40),
  content: z.record(z.any()).default({}),
  locked: z.boolean().default(false),
});

export const updatePlacementSchema = z.object({
  placementType: z.enum(["ARTICLE", "ADVERTISEMENT", "GRAPHIC_WIDGET", "PHOTO_FEATURE"]).optional(),
  editorialSnapshot: z.object({
    headline: z.string().optional(),
    subheadline: z.string().optional(),
    body: z.string().optional(),
    byline: z.string().optional(),
    dateline: z.string().optional(),
    category: z.string().optional(),
  }).optional(),
  gridPosition: z.object({
    columnStart: z.number().int().min(1).max(12).optional(),
    columnSpan: z.number().int().min(1).max(12).optional(),
    yMm: z.number().min(0).optional(),
    heightMm: z.number().min(10).optional(),
    isAutoHeight: z.boolean().optional(),
  }).optional(),
  editorialPriority: z.enum(["LEAD", "HIGH", "NORMAL", "BRIEF", "BREAKING"]).optional(),
  locked: z.boolean().optional(),
  isAdvertisement: z.boolean().optional(),
  advertisementDetails: z.object({
    client: z.string().optional(),
    targetUrl: z.string().optional(),
    isSponsored: z.boolean().optional(),
    adPreset: z.enum(["EAR_PIECE", "STRIP_AD", "HALF_PAGE", "QUARTER_PAGE", "FULL_PAGE", "CUSTOM"]).optional(),
    callToAction: z.string().optional(),
    phone: z.string().optional(),
    qrCodeUrl: z.string().optional(),
  }).optional(),
  widgetData: z.object({
    widgetType: z.enum(["WEATHER", "MARKET_RATES", "PULL_QUOTE", "CARTOON_CORNER", "FACT_BOX"]).optional(),
    title: z.string().optional(),
    content: z.record(z.any()).optional(),
  }).optional(),
  imageLayout: z.object({
    hasImage: z.boolean().optional(),
    url: z.string().optional(),
    caption: z.string().optional(),
    credit: z.string().optional(),
    placement: z.enum(["TOP", "EMBEDDED", "SIDE", "BACKGROUND", "NONE"]).optional(),
    heightMm: z.number().optional(),
    fit: z.enum(["cover", "contain"]).optional(),
  }).optional(),
  textLayout: z.object({
    textColumns: z.number().int().min(1).max(6).optional(),
    headlineFontFamily: z.string().optional(),
    headlineFontSizePt: z.number().optional(),
    headlineLineHeight: z.number().optional(),
    bodyFontFamily: z.string().optional(),
    bodyFontSizePt: z.number().optional(),
    bodyLineHeight: z.number().optional(),
    dropCap: z.boolean().optional(),
    textAlignment: z.enum(["left", "justify", "center"]).optional(),
    paragraphSpacingPt: z.number().optional(),
  }).optional(),
  continuation: z.object({
    isContinued: z.boolean().optional(),
    continuedToPageNumber: z.number().nullable().optional(),
    continuedFromPageNumber: z.number().nullable().optional(),
    continuationText: z.string().optional(),
  }).optional(),
  styleSettings: z.object({
    borderWidthPt: z.number().optional(),
    borderColor: z.string().optional(),
    hasBorder: z.boolean().optional(),
    bgColor: z.string().optional(),
    paddingMm: z.number().optional(),
    dividerStyle: z.enum(["hairline", "thick", "double", "none"]).optional(),
  }).optional(),
});

export const queryArticlePoolSchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  language: z.string().optional(),
  status: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const autoLayoutSchema = z.object({
  mode: z.enum(["EDITORIAL_PRIORITY", "BALANCED", "COMPACT", "IMAGE_FOCUSED"]).default("EDITORIAL_PRIORITY"),
});

export const createTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  category: z.enum([
    "FRONT_PAGE",
    "STANDARD_NEWS",
    "LOCAL_NEWS",
    "EDITORIAL",
    "BUSINESS",
    "SPORTS",
    "PHOTO_FEATURE",
    "CLASSIFIED",
  ]).default("STANDARD_NEWS"),
  description: z.string().optional(),
  pageSize: z.string().default("BROADSHEET"),
  slots: z.array(z.object({
    slotId: z.string().optional(),
    label: z.string().optional(),
    columnStart: z.number().int().min(1).max(12),
    columnSpan: z.number().int().min(1).max(12),
    yMm: z.number().min(0),
    heightMm: z.number().min(10),
    suggestedPriority: z.enum(["LEAD", "HIGH", "NORMAL", "BRIEF", "BREAKING"]).default("NORMAL"),
    hasImage: z.boolean().default(false),
    isAdvertisement: z.boolean().default(false),
  })).min(1),
});

export const savePageAsTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  category: z.enum([
    "FRONT_PAGE",
    "STANDARD_NEWS",
    "LOCAL_NEWS",
    "EDITORIAL",
    "BUSINESS",
    "SPORTS",
    "PHOTO_FEATURE",
    "CLASSIFIED",
  ]).default("STANDARD_NEWS"),
  description: z.string().optional(),
});

export const applyTemplateSchema = z.object({
  templateId: z.string().min(1),
  preserveContent: z.boolean().default(true),
});

export const updateMastheadSchema = z.object({
  enabled: z.boolean().optional(),
  title: z.string().optional(),
  tagline: z.string().optional(),
  establishedYear: z.string().optional(),
  editionLocation: z.string().optional(),
  price: z.string().optional(),
  bgColor: z.string().optional(),
  textColor: z.string().optional(),
  accentColor: z.string().optional(),
  heightMm: z.number().positive().optional(),
  logoUrl: z.string().optional(),
});
