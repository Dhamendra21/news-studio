import mongoose from "mongoose";
import NewspaperEdition, { PAGE_SIZE_PRESETS } from "./newspaper-edition.model.js";
import NewspaperTemplate from "./newspaper-template.model.js";
import Article from "../articles/article.model.js";
import { packPagePlacements } from "./engine/deterministic-packer.js";
import { NewspaperPdfRenderer } from "./pdf/pdf-renderer.js";

export class NewspaperService {
  /**
   * Create a new Newspaper Edition with initialized pages & 12-column grid
   */
  static async createEdition(data, userId) {
    const preset = PAGE_SIZE_PRESETS[data.pageSize] || PAGE_SIZE_PRESETS.BROADSHEET;
    const widthMm = data.widthMm || preset.widthMm;
    const heightMm = data.heightMm || preset.heightMm;
    const totalPages = data.numberOfPages || 4;

    const defaultSections = [
      "Front Page (प्रथम पृष्ठ)",
      "State & Regional (राज्य-प्रादेशिक)",
      "National & Business (राष्ट्रीय-अर्थजगत)",
      "Sports & Editorial (खेल-संपादकीय)",
    ];

    const initialPages = [];
    for (let i = 1; i <= totalPages; i++) {
      initialPages.push({
        pageNumber: i,
        sectionName: defaultSections[i - 1] || `Page ${i} (सामान्य)`,
        headerSettings: {
          enabled: true,
          leftText: `नई दिल्ली · ${new Date(data.publicationDate || Date.now()).toLocaleDateString("hi-IN", { dateStyle: "full" })}`,
          centerText: defaultSections[i - 1] || `Page ${i}`,
          rightText: `पृष्ठ ${i}`,
          showMasthead: i === 1,
        },
        footerSettings: {
          enabled: true,
          text: "रेड न्यूज़ भारत | सर्वाधिकार सुरक्षित",
        },
        placements: [],
      });
    }

    const edition = new NewspaperEdition({
      publicationName: data.publicationName || "रेड न्यूज़ भारत (Red News Bharat)",
      logoUrl: data.logoUrl || "",
      editionTitle: data.editionTitle,
      editionNumber: data.editionNumber || `VOL-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}${String(new Date().getDate()).padStart(2, "0")}`,
      publicationDate: data.publicationDate || new Date(),
      language: data.language || "hi",
      category: data.category || "NATIONAL",
      price: data.price || "₹5.00",
      status: "DRAFT",
      pageSettings: {
        pageSize: data.pageSize || "BROADSHEET",
        orientation: data.orientation || "PORTRAIT",
        widthMm,
        heightMm,
        marginsMm: { top: 14, bottom: 12, left: 12, right: 12 },
      },
      gridConfig: {
        columnCount: data.columnCount || 12,
        columnGutterMm: data.columnGutterMm || 4.5,
        headerRegionMm: 18,
        footerRegionMm: 10,
      },
      pages: initialPages,
      totalPages,
      createdBy: userId,
    });

    await edition.save();
    return edition;
  }

  /**
   * List editions with pagination and status filters
   */
  static async listEditions({ status, search, page = 1, limit = 20 }) {
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { editionTitle: { $regex: search, $options: "i" } },
        { publicationName: { $regex: search, $options: "i" } },
        { editionNumber: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [editions, total] = await Promise.all([
      NewspaperEdition.find(filter)
        .select("-pages.placements.editorialSnapshot.body") // exclude heavy body text for fast listing
        .sort({ publicationDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate("createdBy", "name email")
        .lean(),
      NewspaperEdition.countDocuments(filter),
    ]);

    return {
      editions,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  }

  /**
   * Get single edition with complete pages and placements
   */
  static async getEditionById(editionId) {
    if (!mongoose.Types.ObjectId.isValid(editionId)) {
      throw new Error("Invalid Edition ID format");
    }
    const edition = await NewspaperEdition.findById(editionId)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    if (!edition) throw new Error("Newspaper edition not found");
    return edition;
  }

  /**
   * Update edition metadata, gridConfig, or pageSettings
   */
  static async updateEdition(editionId, data, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    if (data.publicationName) edition.publicationName = data.publicationName;
    if (data.logoUrl !== undefined) edition.logoUrl = data.logoUrl;
    if (data.editionTitle) edition.editionTitle = data.editionTitle;
    if (data.editionNumber) edition.editionNumber = data.editionNumber;
    if (data.publicationDate) edition.publicationDate = data.publicationDate;
    if (data.language) edition.language = data.language;
    if (data.category) edition.category = data.category;
    if (data.price) edition.price = data.price;
    if (data.status) edition.status = data.status;

    if (data.pageSettings) {
      edition.pageSettings = { ...edition.pageSettings.toObject(), ...data.pageSettings };
    }
    if (data.gridConfig) {
      edition.gridConfig = { ...edition.gridConfig.toObject(), ...data.gridConfig };
    }
    if (data.mastheadConfig) {
      edition.mastheadConfig = { ...edition.mastheadConfig.toObject(), ...data.mastheadConfig };
    }

    edition.updatedBy = userId;
    await edition.save();
    return edition;
  }

  /**
   * Update lifecycle status of an edition (DRAFT -> IN_COMPOSITION -> READY_FOR_PRINT -> PUBLISHED)
   */
  static async updateStatus(editionId, status, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    edition.status = status;
    edition.updatedBy = userId;
    await edition.save();
    return edition;
  }

  /**
   * Delete edition
   */
  static async deleteEdition(editionId) {
    const result = await NewspaperEdition.findByIdAndDelete(editionId);
    if (!result) throw new Error("Newspaper edition not found");
    return { message: "Edition deleted successfully" };
  }

  /**
   * Add a new page to the edition
   */
  static async addPage(editionId, { sectionName, pageTitle, templateId }, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const newPageNum = edition.pages.length + 1;
    let initialPlacements = [];

    // Apply template blueprint slots if specified
    if (templateId && mongoose.Types.ObjectId.isValid(templateId)) {
      const template = await NewspaperTemplate.findById(templateId);
      if (template && Array.isArray(template.slots)) {
        initialPlacements = template.slots.map((s) => ({
          placementId: new mongoose.Types.ObjectId().toString(),
          articleId: null,
          editorialSnapshot: {
            headline: s.label || "शीर्षक यहाँ लिखें",
            subheadline: "",
            body: "समाचार विवरण यहाँ लिखें...",
            byline: "विशेष संवाददाता",
            dateline: "नई दिल्ली",
            category: template.category || "GENERAL",
            wordCount: 0,
            characterCount: 0,
          },
          gridPosition: {
            columnStart: s.columnStart || 1,
            columnSpan: s.columnSpan || 4,
            yMm: s.yMm || 0,
            heightMm: s.heightMm || 60,
          },
          editorialPriority: s.suggestedPriority || "NORMAL",
          imageLayout: {
            hasImage: s.hasImage || false,
            placement: "TOP",
            heightMm: 35,
          },
        }));
      }
    }

    const newPage = {
      pageNumber: newPageNum,
      sectionName: sectionName || `Section ${newPageNum}`,
      pageTitle: pageTitle || "",
      headerSettings: {
        enabled: true,
        leftText: `${edition.publicationName} · पृष्ठ ${newPageNum}`,
        centerText: sectionName || `Section ${newPageNum}`,
        rightText: `${edition.editionTitle}`,
        showMasthead: false,
      },
      footerSettings: {
        enabled: true,
        text: "रेड न्यूज़ भारत | सर्वाधिकार सुरक्षित",
      },
      placements: initialPlacements,
    };

    edition.pages.push(newPage);
    edition.totalPages = edition.pages.length;
    edition.updatedBy = userId;
    await edition.save();

    return edition;
  }

  /**
   * Delete page from edition and renumber remaining pages
   */
  static async deletePage(editionId, pageNumber, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");
    if (edition.pages.length <= 1) {
      throw new Error("An edition must have at least one page");
    }

    edition.pages = edition.pages.filter((p) => p.pageNumber !== Number(pageNumber));
    // Renumber pages sequentially
    edition.pages.forEach((p, idx) => {
      p.pageNumber = idx + 1;
    });
    edition.totalPages = edition.pages.length;
    edition.updatedBy = userId;
    await edition.save();

    return edition;
  }

  /**
   * Reorder pages in edition
   */
  static async reorderPages(editionId, pageOrder, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const pageMap = new Map();
    edition.pages.forEach((p) => pageMap.set(p.pageNumber, p));

    const reordered = [];
    pageOrder.forEach((oldNum, idx) => {
      const page = pageMap.get(oldNum);
      if (page) {
        page.pageNumber = idx + 1;
        reordered.push(page);
      }
    });

    if (reordered.length === edition.pages.length) {
      edition.pages = reordered;
      edition.updatedBy = userId;
      await edition.save();
    }

    return edition;
  }

  /**
   * Add article from Newsroom pool to a specific newspaper page
   */
  static async addArticleToPage(editionId, pageNumber, placementData, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const targetPage = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!targetPage) throw new Error(`Page ${pageNumber} not found in this edition`);

    let article = null;
    if (placementData.articleId) {
      article = await Article.findById(placementData.articleId);
    }

    const headline =
      placementData.headlineOverride ||
      article?.title ||
      "समाचार शीर्षक";
    const body =
      placementData.bodyOverride ||
      article?.description ||
      "समाचार विवरण...";
    const byline =
      placementData.bylineOverride ||
      article?.author ||
      "विशेष संवाददाता";

    const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
    const characterCount = body.length;

    const newPlacement = {
      placementId: new mongoose.Types.ObjectId().toString(),
      articleId: article ? article._id : null,
      editorialSnapshot: {
        headline,
        subheadline: "",
        body,
        byline,
        dateline: "नई दिल्ली",
        sourceAttribution: article?.originalUrl || "",
        category: article?.category || "GENERAL",
        wordCount,
        characterCount,
      },
      gridPosition: {
        columnStart: placementData.columnStart || 1,
        columnSpan: placementData.columnSpan || 4,
        yMm: placementData.yMm || 0,
        heightMm: placementData.heightMm || 75,
        isAutoHeight: true,
      },
      editorialPriority: placementData.editorialPriority || "NORMAL",
      locked: placementData.locked || false,
      isAdvertisement: false,
      imageLayout: {
        hasImage: Boolean(article?.imageUrl),
        url: article?.imageUrl || "",
        caption: headline,
        credit: article?.author || "Agency",
        placement: "TOP",
        heightMm: 40,
        fit: "cover",
      },
      textLayout: {
        textColumns: (placementData.columnSpan || 4) >= 6 ? 2 : 1,
        headlineFontFamily: "Rozha One",
        headlineFontSizePt: 22,
        bodyFontFamily: "Tiro Devanagari Hindi",
        bodyFontSizePt: 9.5,
        dropCap: false,
        textAlignment: "justify",
      },
    };

    targetPage.placements.push(newPlacement);
    edition.updatedBy = userId;
    await edition.save();

    return { edition, placement: newPlacement };
  }

  /**
   * Update a specific placement on a page
   */
  static async updatePlacement(editionId, pageNumber, placementId, updateData, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    const placement = page.placements.find((p) => p.placementId === placementId);
    if (!placement) throw new Error(`Placement ${placementId} not found`);

    if (updateData.editorialSnapshot) {
      placement.editorialSnapshot = {
        ...placement.editorialSnapshot.toObject(),
        ...updateData.editorialSnapshot,
      };
      if (updateData.editorialSnapshot.body) {
        placement.editorialSnapshot.wordCount = updateData.editorialSnapshot.body.trim().split(/\s+/).filter(Boolean).length;
        placement.editorialSnapshot.characterCount = updateData.editorialSnapshot.body.length;
      }
    }

    if (updateData.gridPosition) {
      placement.gridPosition = {
        ...placement.gridPosition.toObject(),
        ...updateData.gridPosition,
      };
    }

    if (updateData.editorialPriority) placement.editorialPriority = updateData.editorialPriority;
    if (updateData.locked !== undefined) placement.locked = updateData.locked;
    if (updateData.placementType) placement.placementType = updateData.placementType;
    if (updateData.isAdvertisement !== undefined) placement.isAdvertisement = updateData.isAdvertisement;

    if (updateData.advertisementDetails) {
      placement.advertisementDetails = {
        ...placement.advertisementDetails.toObject(),
        ...updateData.advertisementDetails,
      };
    }

    if (updateData.widgetData) {
      placement.widgetData = {
        ...((placement.widgetData && placement.widgetData.toObject) ? placement.widgetData.toObject() : placement.widgetData),
        ...updateData.widgetData,
      };
    }

    if (updateData.imageLayout) {
      placement.imageLayout = {
        ...placement.imageLayout.toObject(),
        ...updateData.imageLayout,
      };
    }

    if (updateData.textLayout) {
      placement.textLayout = {
        ...placement.textLayout.toObject(),
        ...updateData.textLayout,
      };
    }

    if (updateData.continuation) {
      placement.continuation = {
        ...placement.continuation.toObject(),
        ...updateData.continuation,
      };
    }

    if (updateData.styleSettings) {
      placement.styleSettings = {
        ...placement.styleSettings.toObject(),
        ...updateData.styleSettings,
      };
    }

    edition.updatedBy = userId;
    await edition.save();

    return { edition, placement };
  }

  /**
   * Update page settings (section name, page title, header/footer)
   */
  static async updatePageSettings(editionId, pageNumber, data, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    if (data.sectionName) page.sectionName = data.sectionName;
    if (data.pageTitle !== undefined) page.pageTitle = data.pageTitle;
    if (data.headerSettings) {
      page.headerSettings = {
        ...page.headerSettings.toObject(),
        ...data.headerSettings,
      };
    }
    if (data.footerSettings) {
      page.footerSettings = {
        ...page.footerSettings.toObject(),
        ...data.footerSettings,
      };
    }

    edition.updatedBy = userId;
    await edition.save();
    return { edition, page };
  }

  /**
   * Add Advertisement block with presets (Ear piece, Strip, Half-page, etc.)
   */
  static async addAdvertisementToPage(editionId, pageNumber, data, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    let colStart = data.columnStart || 1;
    let colSpan = data.columnSpan || 12;
    let heightMm = data.heightMm || 45;

    if (data.adPreset === "EAR_PIECE") {
      colSpan = 3;
      heightMm = 38;
      colStart = colStart > 6 ? 10 : 1;
    } else if (data.adPreset === "STRIP_AD") {
      colStart = 1;
      colSpan = 12;
      heightMm = 45;
    } else if (data.adPreset === "HALF_PAGE") {
      colStart = 1;
      colSpan = 12;
      heightMm = 350;
    } else if (data.adPreset === "QUARTER_PAGE") {
      colStart = 7;
      colSpan = 6;
      heightMm = 175;
    } else if (data.adPreset === "FULL_PAGE") {
      colStart = 1;
      colSpan = 12;
      heightMm = 700;
    }

    const placementId = new mongoose.Types.ObjectId().toString();
    const newAdPlacement = {
      placementId,
      placementType: "ADVERTISEMENT",
      isAdvertisement: true,
      locked: data.locked !== undefined ? data.locked : true,
      gridPosition: {
        columnStart: colStart,
        columnSpan: colSpan,
        yMm: data.yMm || 0,
        heightMm,
      },
      advertisementDetails: {
        client: data.client,
        adPreset: data.adPreset || "STRIP_AD",
        targetUrl: data.targetUrl || "",
        callToAction: data.callToAction || "अधिक जानकारी के लिए संपर्क करें",
        phone: data.phone || "",
        isSponsored: data.isSponsored !== undefined ? data.isSponsored : true,
      },
      editorialSnapshot: {
        headline: data.client || data.sponsorName || "वाणिज्यिक विज्ञापन",
        body: data.callToAction || data.adCopy || "विज्ञापन",
      },
      imageLayout: {
        hasImage: Boolean(data.imageUrl),
        url: data.imageUrl || "",
        placement: "TOP",
        heightMm: heightMm > 40 ? heightMm - 15 : heightMm,
      },
      styleSettings: {
        hasBorder: true,
        borderWidthPt: 1,
        borderColor: "#FF5A36",
        bgColor: data.bgColor || "#FFFDF0",
        dividerStyle: "thick",
      },
    };

    page.placements.push(newAdPlacement);
    edition.updatedBy = userId;
    await edition.save();

    return { edition, placement: newAdPlacement };
  }

  /**
   * Add Graphic Widget block (Weather, Market Rates, Pull Quote, Fact Box)
   */
  static async addGraphicWidgetToPage(editionId, pageNumber, data, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    const placementId = new mongoose.Types.ObjectId().toString();
    const newWidgetPlacement = {
      placementId,
      placementType: "GRAPHIC_WIDGET",
      locked: Boolean(data.locked),
      gridPosition: {
        columnStart: data.columnStart || 1,
        columnSpan: data.columnSpan || 3,
        yMm: data.yMm || 0,
        heightMm: data.heightMm || 42,
      },
      editorialSnapshot: {
        headline: data.title || data.widgetType || "विजेट",
        body: typeof data.content === "string" ? data.content : JSON.stringify(data.content || {}),
      },
      widgetData: {
        widgetType: data.widgetType || "WEATHER",
        title: data.title,
        content: data.content || {},
      },
      styleSettings: {
        hasBorder: true,
        borderWidthPt: 1,
        borderColor: "#333333",
        bgColor: "#F8F6F0",
        dividerStyle: "double",
      },
    };

    page.placements.push(newWidgetPlacement);
    edition.updatedBy = userId;
    await edition.save();

    return { edition, placement: newWidgetPlacement };
  }

  /**
   * Remove a placement from a page
   */
  static async removePlacement(editionId, pageNumber, placementId, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    page.placements = page.placements.filter((p) => p.placementId !== placementId);
    edition.updatedBy = userId;
    await edition.save();

    return edition;
  }

  /**
   * Move placement from one page to another
   */
  static async movePlacement(editionId, sourcePageNumber, targetPageNumber, placementId, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const srcPage = edition.pages.find((p) => p.pageNumber === Number(sourcePageNumber));
    const tgtPage = edition.pages.find((p) => p.pageNumber === Number(targetPageNumber));
    if (!srcPage || !tgtPage) throw new Error("Source or target page not found");

    const placementIdx = srcPage.placements.findIndex((p) => p.placementId === placementId);
    if (placementIdx === -1) throw new Error("Placement not found on source page");

    const [placement] = srcPage.placements.splice(placementIdx, 1);
    tgtPage.placements.push(placement);

    edition.updatedBy = userId;
    await edition.save();

    return edition;
  }

  /**
   * Run deterministic auto-layout on a specific page
   */
  static async autoLayoutPage(editionId, pageNumber, mode = "EDITORIAL_PRIORITY", userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    const result = packPagePlacements({
      placements: page.placements.map((p) => p.toObject()),
      pageSettings: edition.pageSettings,
      gridConfig: edition.gridConfig,
      mode,
      isFrontPage: Number(pageNumber) === 1,
    });

    page.placements = result.placedPlacements;
    edition.updatedBy = userId;
    await edition.save();

    return {
      edition,
      pageNumber: Number(pageNumber),
      placedPlacements: result.placedPlacements,
      overflowPlacements: result.overflowPlacements,
      pageOccupancyPercent: result.pageOccupancyPercent,
      metrics: result.metrics,
    };
  }

  /**
   * Run deterministic auto-layout across the entire edition,
   * automatically flowing overflow articles to subsequent pages
   */
  static async autoLayoutEdition(editionId, mode = "EDITORIAL_PRIORITY", userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const pageResults = [];
    let carryOverCandidates = [];

    // Sort pages by pageNumber ascending
    edition.pages.sort((a, b) => a.pageNumber - b.pageNumber);

    for (let i = 0; i < edition.pages.length; i++) {
      const page = edition.pages[i];
      const candidates = [...page.placements.map((p) => p.toObject()), ...carryOverCandidates];
      carryOverCandidates = [];

      const result = packPagePlacements({
        placements: candidates,
        pageSettings: edition.pageSettings,
        gridConfig: edition.gridConfig,
        mode,
        isFrontPage: page.pageNumber === 1,
      });

      page.placements = result.placedPlacements;

      if (result.overflowPlacements && result.overflowPlacements.length > 0) {
        carryOverCandidates = result.overflowPlacements.map((p) => {
          const { overflowReason, requiredHeightMm, suggestedSpan, ...cleanItem } = p;
          return cleanItem;
        });
      }

      pageResults.push({
        pageNumber: page.pageNumber,
        placedCount: result.placedPlacements.length,
        overflowCount: result.overflowPlacements.length,
        pageOccupancyPercent: result.pageOccupancyPercent,
      });
    }

    // If there is still overflow after the last page, append a new page if permitted (up to 32 pages)
    if (carryOverCandidates.length > 0 && edition.pages.length < 32) {
      const newPageNumber = edition.pages.length + 1;
      const result = packPagePlacements({
        placements: carryOverCandidates,
        pageSettings: edition.pageSettings,
        gridConfig: edition.gridConfig,
        mode,
        isFrontPage: false,
      });

      edition.pages.push({
        pageNumber: newPageNumber,
        sectionName: "GENERAL",
        placements: result.placedPlacements,
      });
      edition.totalPages = edition.pages.length;

      pageResults.push({
        pageNumber: newPageNumber,
        placedCount: result.placedPlacements.length,
        overflowCount: result.overflowPlacements.length,
        pageOccupancyPercent: result.pageOccupancyPercent,
        autoCreated: true,
      });

      carryOverCandidates = result.overflowPlacements;
    }

    edition.updatedBy = userId;
    await edition.save();

    return {
      edition,
      pageResults,
      unplacedOverflow: carryOverCandidates,
    };
  }

  /**
   * High-performance Article Pool query directly from live MongoDB news articles
   */
  static async getArticlePool({ search, category, language = "hi", status, startDate, endDate, page = 1, limit = 20 }) {
    const filter = {};

    if (language) filter.language = language;
    if (category && category !== "ALL") filter.category = category;
    if (status) filter.status = status;

    if (startDate || endDate) {
      filter.publishedAt = {};
      if (startDate) filter.publishedAt.$gte = new Date(startDate);
      if (endDate) filter.publishedAt.$lte = new Date(endDate);
    }

    if (search && search.trim()) {
      filter.$text = { $search: search.trim() };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [articles, total] = await Promise.all([
      Article.find(filter)
        .sort(search ? { score: { $meta: "textScore" }, publishedAt: -1 } : { publishedAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Article.countDocuments(filter),
    ]);

    const formatted = articles.map((a) => {
      const wordCount = a.description ? a.description.trim().split(/\s+/).filter(Boolean).length : 0;
      return {
        _id: a._id,
        title: a.title,
        description: a.description,
        summary: a.description ? a.description.slice(0, 180) + "..." : "",
        author: a.author || "Newsroom Desk",
        imageUrl: a.imageUrl,
        category: a.category,
        language: a.language,
        publishedAt: a.publishedAt,
        status: a.status,
        wordCount,
        characterCount: a.description ? a.description.length : 0,
      };
    });

    return {
      articles: formatted,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  }

  /**
   * Seed standard newsroom page blueprint templates if none exist
   */
  static async seedDefaultTemplates() {
    const count = await NewspaperTemplate.countDocuments();
    if (count > 0) return;

    const defaultPresets = [
      {
        name: "Front Page Classic (8-Col Lead + 4-Col Side Anchor + Bottom Strip)",
        category: "FRONT_PAGE",
        description: "Standard daily broadsheet front page with lead story, side anchor, briefs, and bottom advertisement strip.",
        pageSize: "BROADSHEET",
        isDefaultPreset: true,
        slots: [
          {
            slotId: "s-lead",
            label: "Lead Anchor Story",
            columnStart: 1,
            columnSpan: 8,
            yMm: 0,
            heightMm: 120,
            suggestedPriority: "LEAD",
            hasImage: true,
            isAdvertisement: false,
          },
          {
            slotId: "s-side-top",
            label: "Side Anchor Story",
            columnStart: 9,
            columnSpan: 4,
            yMm: 0,
            heightMm: 80,
            suggestedPriority: "HIGH",
            hasImage: true,
            isAdvertisement: false,
          },
          {
            slotId: "s-side-briefs",
            label: "Side Briefs / Snippets",
            columnStart: 9,
            columnSpan: 4,
            yMm: 85,
            heightMm: 80,
            suggestedPriority: "BRIEF",
            hasImage: false,
            isAdvertisement: false,
          },
          {
            slotId: "s-secondary",
            label: "Secondary Lead Story",
            columnStart: 1,
            columnSpan: 8,
            yMm: 125,
            heightMm: 95,
            suggestedPriority: "HIGH",
            hasImage: false,
            isAdvertisement: false,
          },
          {
            slotId: "s-strip-ad",
            label: "Bottom Footer Strip Ad",
            columnStart: 1,
            columnSpan: 12,
            yMm: 660,
            heightMm: 45,
            suggestedPriority: "NORMAL",
            hasImage: false,
            isAdvertisement: true,
          },
        ],
      },
      {
        name: "Front Page Modern (12-Col Breaking Banner + Twin 6-Col Anchors)",
        category: "FRONT_PAGE",
        description: "High-impact layout with breaking news banner, dual 6-column anchors, and 4-column local blocks.",
        pageSize: "BROADSHEET",
        isDefaultPreset: true,
        slots: [
          {
            slotId: "s-breaking",
            label: "Breaking News Banner",
            columnStart: 1,
            columnSpan: 12,
            yMm: 0,
            heightMm: 38,
            suggestedPriority: "BREAKING",
            hasImage: false,
            isAdvertisement: false,
          },
          {
            slotId: "s-anchor-left",
            label: "National Lead Anchor",
            columnStart: 1,
            columnSpan: 6,
            yMm: 42,
            heightMm: 130,
            suggestedPriority: "LEAD",
            hasImage: true,
            isAdvertisement: false,
          },
          {
            slotId: "s-photo-feature",
            label: "Featured Photo Story",
            columnStart: 7,
            columnSpan: 6,
            yMm: 42,
            heightMm: 130,
            suggestedPriority: "HIGH",
            hasImage: true,
            isAdvertisement: false,
          },
          {
            slotId: "s-metro-1",
            label: "Metro Report Left",
            columnStart: 1,
            columnSpan: 6,
            yMm: 176,
            heightMm: 90,
            suggestedPriority: "NORMAL",
            hasImage: false,
            isAdvertisement: false,
          },
          {
            slotId: "s-metro-2",
            label: "Metro Report Right",
            columnStart: 7,
            columnSpan: 6,
            yMm: 176,
            heightMm: 90,
            suggestedPriority: "NORMAL",
            hasImage: false,
            isAdvertisement: false,
          },
        ],
      },
      {
        name: "Editorial & Op-Ed Blueprint (6-Col Lead + Dual Columnists)",
        category: "EDITORIAL",
        description: "Classical op-ed page with center editorial, two guest columnists, and a pull-quote block.",
        pageSize: "BROADSHEET",
        isDefaultPreset: true,
        slots: [
          {
            slotId: "s-lead-editorial",
            label: "Lead Editorial Analysis",
            columnStart: 1,
            columnSpan: 6,
            yMm: 0,
            heightMm: 180,
            suggestedPriority: "LEAD",
            hasImage: false,
            isAdvertisement: false,
          },
          {
            slotId: "s-columnist-1",
            label: "Guest Columnist A",
            columnStart: 7,
            columnSpan: 3,
            yMm: 0,
            heightMm: 140,
            suggestedPriority: "HIGH",
            hasImage: true,
            isAdvertisement: false,
          },
          {
            slotId: "s-columnist-2",
            label: "Guest Columnist B",
            columnStart: 10,
            columnSpan: 3,
            yMm: 0,
            heightMm: 140,
            suggestedPriority: "HIGH",
            hasImage: true,
            isAdvertisement: false,
          },
          {
            slotId: "s-quote-block",
            label: "Quote of the Day Box",
            columnStart: 7,
            columnSpan: 6,
            yMm: 145,
            heightMm: 45,
            suggestedPriority: "NORMAL",
            hasImage: false,
            isAdvertisement: false,
          },
        ],
      },
      {
        name: "Business & Financial Markets (3-Col Bullion + 9-Col Corporate)",
        category: "BUSINESS",
        description: "Financial desk layout with bullion/stock index, corporate anchor, and earnings analysis.",
        pageSize: "BROADSHEET",
        isDefaultPreset: true,
        slots: [
          {
            slotId: "s-market-index",
            label: "Bullion & Market Indices Widget",
            columnStart: 1,
            columnSpan: 3,
            yMm: 0,
            heightMm: 65,
            suggestedPriority: "NORMAL",
            hasImage: false,
            isAdvertisement: false,
          },
          {
            slotId: "s-corp-lead",
            label: "Corporate Lead Story",
            columnStart: 4,
            columnSpan: 9,
            yMm: 0,
            heightMm: 110,
            suggestedPriority: "LEAD",
            hasImage: true,
            isAdvertisement: false,
          },
          {
            slotId: "s-economy-col",
            label: "Economy & Trade Analysis",
            columnStart: 1,
            columnSpan: 6,
            yMm: 70,
            heightMm: 95,
            suggestedPriority: "HIGH",
            hasImage: false,
            isAdvertisement: false,
          },
          {
            slotId: "s-banking-sector",
            label: "Banking & Policy Update",
            columnStart: 7,
            columnSpan: 6,
            yMm: 115,
            heightMm: 85,
            suggestedPriority: "NORMAL",
            hasImage: false,
            isAdvertisement: false,
          },
        ],
      },
    ];

    await NewspaperTemplate.insertMany(defaultPresets);
  }

  /**
   * List all templates with optional category filter
   */
  static async listTemplates({ category, pageSize } = {}) {
    await NewspaperService.seedDefaultTemplates();
    const filter = {};
    if (category && category !== "ALL") filter.category = category;
    if (pageSize) filter.pageSize = pageSize;

    return await NewspaperTemplate.find(filter).sort({ isDefaultPreset: -1, createdAt: -1 });
  }

  /**
   * Get template by ID
   */
  static async getTemplateById(templateId) {
    const template = await NewspaperTemplate.findById(templateId);
    if (!template) throw new Error("Newspaper template not found");
    return template;
  }

  /**
   * Create custom template
   */
  static async createTemplate(data, userId) {
    const template = new NewspaperTemplate({
      ...data,
      createdBy: userId,
      isDefaultPreset: false,
    });
    await template.save();
    return template;
  }

  /**
   * Save active page layout as a reusable template
   */
  static async savePageAsTemplate(editionId, pageNumber, data, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    const slots = page.placements.map((p, idx) => ({
      slotId: `slot-${idx + 1}`,
      label: p.editorialSnapshot?.headline || `Slot ${idx + 1}`,
      columnStart: p.gridPosition.columnStart,
      columnSpan: p.gridPosition.columnSpan,
      yMm: p.gridPosition.yMm,
      heightMm: p.gridPosition.heightMm,
      suggestedPriority: p.editorialPriority || "NORMAL",
      hasImage: Boolean(p.imageLayout?.hasImage),
      isAdvertisement: Boolean(p.isAdvertisement),
    }));

    const template = new NewspaperTemplate({
      name: data.name,
      category: data.category || "STANDARD_NEWS",
      description: data.description || `Blueprint created from ${edition.editionTitle} (Page ${pageNumber})`,
      pageSize: edition.pageSettings?.pageSize || "BROADSHEET",
      slots,
      createdBy: userId,
      isDefaultPreset: false,
    });

    await template.save();
    return template;
  }

  /**
   * Apply a template blueprint to an existing page
   */
  static async applyTemplateToPage(editionId, pageNumber, { templateId, preserveContent = true }, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    const template = await NewspaperTemplate.findById(templateId);
    if (!template) throw new Error("Newspaper template not found");

    const existingPlacements = [...page.placements];

    // Generate new placements conforming to template slots
    const newPlacements = template.slots.map((slot, idx) => {
      const existing = preserveContent && existingPlacements[idx] ? existingPlacements[idx] : null;
      const placementId = existing?.placementId || new mongoose.Types.ObjectId().toString();

      return {
        placementId,
        articleId: existing?.articleId || null,
        placementType: slot.isAdvertisement ? "ADVERTISEMENT" : "ARTICLE",
        isAdvertisement: slot.isAdvertisement || false,
        locked: Boolean(slot.isAdvertisement),
        gridPosition: {
          columnStart: slot.columnStart,
          columnSpan: slot.columnSpan,
          yMm: slot.yMm,
          heightMm: slot.heightMm,
          isAutoHeight: false,
        },
        editorialPriority: slot.suggestedPriority || "NORMAL",
        editorialSnapshot: existing?.editorialSnapshot ? {
          ...existing.editorialSnapshot.toObject(),
        } : {
          headline: slot.label || `कहानी शीर्षक ${idx + 1}`,
          subheadline: "",
          body: "समाचार विवरण... इस स्लॉट में संपादकीय सामग्री भरें।",
          byline: "विशेष संवाददाता",
          category: template.category || "GENERAL",
          wordCount: 30,
        },
        imageLayout: {
          hasImage: slot.hasImage || false,
          placement: "TOP",
          heightMm: 40,
        },
        textLayout: {
          textColumns: slot.columnSpan >= 8 ? 3 : slot.columnSpan >= 5 ? 2 : 1,
          headlineFontFamily: "Rozha One",
          headlineFontSizePt: 22,
          headlineLineHeight: 1.15,
          bodyFontFamily: "Tiro Devanagari Hindi",
          bodyFontSizePt: 9.5,
          textAlignment: "justify",
        },
      };
    });

    page.placements = newPlacements;
    edition.updatedBy = userId;
    await edition.save();

    return { edition, page, template };
  }

  /**
   * Update masthead configuration for the edition
   */
  static async updateMasthead(editionId, mastheadData, userId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    edition.mastheadConfig = {
      ...edition.mastheadConfig.toObject(),
      ...mastheadData,
    };

    edition.updatedBy = userId;
    await edition.save();

    return edition;
  }

  /**
   * Generate Print-Ready PDF for complete multi-page edition
   * @param {string} editionId
   * @returns {Promise<{ buffer: Buffer, filename: string, edition: Object }>}
   */
  static async exportEditionPdf(editionId) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const buffer = await NewspaperPdfRenderer.renderEditionToBuffer(edition);
    const cleanTitle = (edition.editionTitle || "").replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_").slice(0, 25);
    const filename = cleanTitle && cleanTitle !== "_" ? `${cleanTitle}_edition_${edition._id}.pdf` : `edition_${edition._id}.pdf`;

    return { buffer, filename, edition };
  }

  /**
   * Generate Print-Ready PDF for a single page (Print Plate)
   * @param {string} editionId
   * @param {number} pageNumber
   * @returns {Promise<{ buffer: Buffer, filename: string, page: Object }>}
   */
  static async exportPagePdf(editionId, pageNumber) {
    const edition = await NewspaperEdition.findById(editionId);
    if (!edition) throw new Error("Newspaper edition not found");

    const page = edition.pages.find((p) => p.pageNumber === Number(pageNumber));
    if (!page) throw new Error(`Page ${pageNumber} not found`);

    const buffer = await NewspaperPdfRenderer.renderPageToBuffer(edition, pageNumber);
    const cleanTitle = (edition.editionTitle || "").replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_").slice(0, 25);
    const filename = cleanTitle && cleanTitle !== "_" ? `${cleanTitle}_page_${pageNumber}.pdf` : `edition_${edition._id}_page_${pageNumber}.pdf`;

    return { buffer, filename, page };
  }
}
