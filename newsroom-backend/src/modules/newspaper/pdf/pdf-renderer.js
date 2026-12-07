import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { mmToPt, getColumnXOffsetMm, getSpanWidthMm, calculateGridGeometry } from "../engine/grid-calculator.js";
import { registerNewspaperFonts, getRegisteredFonts } from "./font-loader.js";

/**
 * Newspaper PDF Generation Engine
 * Renders print-ready, high-resolution newspaper pages conforming to
 * physical millimeters and the 12-column modular grid standard.
 */
export class NewspaperPdfRenderer {
  /**
   * Render complete multi-page newspaper edition to a Buffer
   * @param {Object} edition - NewspaperEdition document
   * @returns {Promise<Buffer>}
   */
  static async renderEditionToBuffer(edition) {
    return new Promise((resolve, reject) => {
      try {
        const buffers = [];
        const pageSettings = edition.pageSettings || {};
        const widthMm = Number(pageSettings.widthMm) || 597;
        const heightMm = Number(pageSettings.heightMm) || 749;
        const widthPt = mmToPt(widthMm);
        const heightPt = mmToPt(heightMm);

        const doc = new PDFDocument({
          autoFirstPage: false,
          size: [widthPt, heightPt],
          margins: { top: 0, bottom: 0, left: 0, right: 0 },
          info: {
            Title: edition.editionTitle || "Newspaper Edition",
            Author: edition.publicationName || "Red News Bharat",
            Subject: `Edition ${edition.editionNumber || 1} - ${edition.editionCity || "National"}`,
            Keywords: "newspaper, print-ready, 12-column, e-paper",
            CreationDate: new Date(),
          },
        });

        registerNewspaperFonts(doc);

        doc.on("data", (chunk) => buffers.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(buffers)));
        doc.on("error", (err) => reject(err));

        const pages = edition.pages || [];
        const totalPages = pages.length;

        for (let i = 0; i < totalPages; i++) {
          const page = pages[i];
          doc.addPage({ size: [widthPt, heightPt], margins: { top: 0, bottom: 0, left: 0, right: 0 } });
          NewspaperPdfRenderer.renderPage(doc, edition, page, totalPages);
        }

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Render single newspaper page to a Buffer (Print Plate output)
   * @param {Object} edition - NewspaperEdition document
   * @param {number} pageNumber - Page number to render
   * @returns {Promise<Buffer>}
   */
  static async renderPageToBuffer(edition, pageNumber) {
    return new Promise((resolve, reject) => {
      try {
        const buffers = [];
        const pageSettings = edition.pageSettings || {};
        const widthMm = Number(pageSettings.widthMm) || 597;
        const heightMm = Number(pageSettings.heightMm) || 749;
        const widthPt = mmToPt(widthMm);
        const heightPt = mmToPt(heightMm);

        const page = edition.pages?.find((p) => p.pageNumber === Number(pageNumber));
        if (!page) {
          throw new Error(`Page ${pageNumber} not found in edition`);
        }

        const doc = new PDFDocument({
          autoFirstPage: false,
          size: [widthPt, heightPt],
          margins: { top: 0, bottom: 0, left: 0, right: 0 },
        });

        registerNewspaperFonts(doc);

        doc.on("data", (chunk) => buffers.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(buffers)));
        doc.on("error", (err) => reject(err));

        doc.addPage({ size: [widthPt, heightPt], margins: { top: 0, bottom: 0, left: 0, right: 0 } });
        NewspaperPdfRenderer.renderPage(doc, edition, page, edition.pages?.length || 1);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Render a single page onto the current PDFKit document page
   */
  static renderPage(doc, edition, page, totalPages) {
    const fonts = getRegisteredFonts();
    const primaryHeadlineFont = fonts.RozhaOne ? "RozhaOne" : fonts.NotoSansDevanagariBold ? "NotoSansDevanagariBold" : "Helvetica-Bold";
    const primaryBodyFont = fonts.TiroHindi ? "TiroHindi" : fonts.NotoSansDevanagari ? "NotoSansDevanagari" : "Helvetica";
    const boldSansFont = fonts.NotoSansDevanagariBold ? "NotoSansDevanagariBold" : fonts.PoppinsBold ? "PoppinsBold" : "Helvetica-Bold";
    const regularSansFont = fonts.NotoSansDevanagari ? "NotoSansDevanagari" : fonts.Poppins ? "Poppins" : "Helvetica";

    const pageSettings = edition.pageSettings || {};
    const gridConfig = edition.gridConfig || {};
    const geometry = calculateGridGeometry(pageSettings, gridConfig);

    const marginsPt = geometry.page.marginsPt;
    const marginsMm = geometry.page.marginsMm;
    const colWidthMm = geometry.grid.columnWidthMm;
    const gutterMm = geometry.grid.columnGutterMm;
    const colGutterPt = geometry.grid.columnGutterPt;

    const printableWidthPt = geometry.printable.widthPt;
    const pageNumber = page.pageNumber;
    const isFrontPage = pageNumber === 1;
    const showMasthead = isFrontPage && (page.headerSettings?.showMasthead ?? true);

    let contentTopMm = marginsMm.top;

    // 1. Render Header or Page 1 Masthead
    if (showMasthead) {
      const mastheadConfig = edition.mastheadConfig || {};
      const mastheadHeightMm = Number(mastheadConfig.heightMm) || 45;
      const mastheadHeightPt = mmToPt(mastheadHeightMm);

      NewspaperPdfRenderer.renderMasthead(
        doc,
        edition,
        marginsPt.left,
        marginsPt.top,
        printableWidthPt,
        mastheadHeightPt,
        { primaryHeadlineFont, regularSansFont, boldSansFont, primaryBodyFont }
      );

      contentTopMm += mastheadHeightMm + 4; // 4mm safety gap below masthead
    } else {
      const headerRegionMm = Number(gridConfig.headerRegionMm ?? 16);
      const headerRegionPt = mmToPt(headerRegionMm);

      NewspaperPdfRenderer.renderRunningFolioHeader(
        doc,
        edition,
        page,
        totalPages,
        marginsPt.left,
        marginsPt.top,
        printableWidthPt,
        headerRegionPt,
        { boldSansFont, regularSansFont }
      );

      contentTopMm += headerRegionMm;
    }

    // 2. Render Running Footer
    const footerRegionMm = Number(gridConfig.footerRegionMm ?? 10);
    const footerYPt = mmToPt(pageSettings.heightMm - marginsMm.bottom - footerRegionMm);
    NewspaperPdfRenderer.renderRunningFooter(
      doc,
      edition,
      page,
      marginsPt.left,
      footerYPt,
      printableWidthPt,
      { regularSansFont }
    );

    // 3. Render 12-Column Grid Placements
    const placements = page.placements || [];
    for (const placement of placements) {
      NewspaperPdfRenderer.renderPlacement(
        doc,
        placement,
        marginsMm.left,
        contentTopMm,
        colWidthMm,
        gutterMm,
        colGutterPt,
        { primaryHeadlineFont, primaryBodyFont, boldSansFont, regularSansFont }
      );
    }
  }

  /**
   * Render traditional double-rule Page 1 Newspaper Masthead
   */
  static renderMasthead(doc, edition, xPt, yPt, widthPt, heightPt, fontConfig) {
    const mastheadConfig = edition.mastheadConfig || {};
    const title = mastheadConfig.title || edition.publicationName || "दैनिक नवभारत";
    const tagline = mastheadConfig.tagline || "सत्यमेव जयते · निष्पक्ष और सटीक समाचार";
    const establishedYear = mastheadConfig.establishedYear || "1956";
    const editionLocation = mastheadConfig.editionLocation || edition.editionCity || "नई दिल्ली";
    const pubDate = edition.publicationDate ? new Date(edition.publicationDate) : new Date();

    // Date formatting (Hindi style)
    const months = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितम्बर", "अक्टूबर", "नवम्बर", "दिसम्बर"];
    const days = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
    const dateStr = `${days[pubDate.getDay()]}, ${pubDate.getDate()} ${months[pubDate.getMonth()]} ${pubDate.getFullYear()}`;

    // Top Double Rules
    doc.save();
    doc.lineWidth(1.5).strokeColor("#111111").moveTo(xPt, yPt).lineTo(xPt + widthPt, yPt).stroke();
    doc.lineWidth(0.5).strokeColor("#111111").moveTo(xPt, yPt + 3).lineTo(xPt + widthPt, yPt + 3).stroke();

    // Publication Title (Large Hindi Serif Display)
    const titleY = yPt + 8;
    doc
      .font(fontConfig.primaryHeadlineFont)
      .fontSize(40)
      .fillColor("#111111")
      .text(title, xPt, titleY, {
        width: widthPt,
        align: "center",
      });

    // Tagline / Moto
    const taglineY = titleY + 44;
    doc
      .font(fontConfig.regularSansFont)
      .fontSize(9.5)
      .fillColor("#444444")
      .text(tagline, xPt, taglineY, {
        width: widthPt,
        align: "center",
      });

    // Bottom Metadata Bar (Between two 0.5pt rules)
    const metaBarY = yPt + heightPt - 16;
    doc.lineWidth(0.5).strokeColor("#222222").moveTo(xPt, metaBarY).lineTo(xPt + widthPt, metaBarY).stroke();
    doc.lineWidth(0.5).strokeColor("#222222").moveTo(xPt, metaBarY + 14).lineTo(xPt + widthPt, metaBarY + 14).stroke();

    const metaTextY = metaBarY + 3.5;
    // Left: City & Date
    doc
      .font(fontConfig.boldSansFont)
      .fontSize(8)
      .fillColor("#222222")
      .text(`${editionLocation} · ${dateStr}`, xPt + 4, metaTextY, { align: "left" });

    // Center: Issue metadata & Established year
    doc
      .font(fontConfig.regularSansFont)
      .fontSize(8)
      .fillColor("#444444")
      .text(`स्थापना वर्ष ${establishedYear} · वर्ष ${edition.editionNumber || 1} | अंक 1 · RNI Reg No. 45291/87`, xPt, metaTextY, {
        width: widthPt,
        align: "center",
      });

    // Right: Price & Page count
    doc
      .font(fontConfig.boldSansFont)
      .fontSize(8)
      .fillColor("#222222")
      .text(`मूल्य: ₹ 5.00 · कुल पृष्ठ ${edition.totalPages || 4}`, xPt, metaTextY, {
        width: widthPt - 4,
        align: "right",
      });

    doc.restore();
  }

  /**
   * Render inside page running folio header
   */
  static renderRunningFolioHeader(doc, edition, page, totalPages, xPt, yPt, widthPt, heightPt, fontConfig) {
    const pubName = edition.publicationName || "दैनिक नवभारत";
    const sectionName = page.sectionName || "राष्ट्रीय";
    const pageTitle = page.pageTitle || edition.editionTitle || "समाचार विशेष";
    const pubDate = edition.publicationDate ? new Date(edition.publicationDate) : new Date();
    const months = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितम्बर", "अक्टूबर", "नवम्बर", "दिसम्बर"];
    const dateStr = `${pubDate.getDate()} ${months[pubDate.getMonth()]} ${pubDate.getFullYear()}`;

    doc.save();
    // Top hairline rule
    doc.lineWidth(0.5).strokeColor("#888888").moveTo(xPt, yPt).lineTo(xPt + widthPt, yPt).stroke();

    const textY = yPt + 4;
    // Left folio text
    doc
      .font(fontConfig.boldSansFont)
      .fontSize(8.5)
      .fillColor("#111111")
      .text(`${pubName} · ${sectionName}`, xPt, textY, { align: "left" });

    // Center folio text
    doc
      .font(fontConfig.regularSansFont)
      .fontSize(8)
      .fillColor("#555555")
      .text(`${pageTitle} · ${dateStr}`, xPt, textY, { width: widthPt, align: "center" });

    // Right folio text (Page number)
    doc
      .font(fontConfig.boldSansFont)
      .fontSize(9)
      .fillColor("#111111")
      .text(`पृष्ठ ${page.pageNumber} / ${totalPages}`, xPt, textY, { width: widthPt, align: "right" });

    // Bottom solid folio rule
    const ruleY = yPt + heightPt - 2;
    doc.lineWidth(0.75).strokeColor("#111111").moveTo(xPt, ruleY).lineTo(xPt + widthPt, ruleY).stroke();
    doc.restore();
  }

  /**
   * Render running page footer
   */
  static renderRunningFooter(doc, edition, page, xPt, yPt, widthPt, fontConfig) {
    doc.save();
    doc.lineWidth(0.4).strokeColor("#CCCCCC").moveTo(xPt, yPt).lineTo(xPt + widthPt, yPt).stroke();

    doc
      .font(fontConfig.regularSansFont)
      .fontSize(7)
      .fillColor("#777777")
      .text(
        `${edition.publicationName || "रेड न्यूज़ भारत"} · संपादकीय व मुद्रण केंद्र · सर्वाधिकार सुरक्षित · e-paper संस्करण`,
        xPt,
        yPt + 3,
        { width: widthPt, align: "center" }
      );
    doc.restore();
  }

  /**
   * Render an individual 12-column grid placement box
   */
  static renderPlacement(doc, placement, pageLeftMm, contentTopMm, colWidthMm, gutterMm, colGutterPt, fonts) {
    const gridPos = placement.gridPosition || {};
    const colStart = Number(gridPos.columnStart) || 1;
    const colSpan = Number(gridPos.columnSpan) || 4;
    const yOffsetMm = Number(gridPos.yMm) || 0;
    const heightMm = Number(gridPos.heightMm) || 60;

    const xMm = pageLeftMm + getColumnXOffsetMm(colStart, colWidthMm, gutterMm);
    const yMm = contentTopMm + yOffsetMm;
    const widthMm = getSpanWidthMm(colSpan, colWidthMm, gutterMm);

    const xPt = mmToPt(xMm);
    const yPt = mmToPt(yMm);
    const widthPt = mmToPt(widthMm);
    const heightPt = mmToPt(heightMm);

    const placementType = placement.placementType || "ARTICLE";

    doc.save();

    // Clip rendering strictly inside the placement's physical bounding box
    doc.rect(xPt, yPt, widthPt, heightPt).clip();

    if (placementType === "ADVERTISEMENT") {
      NewspaperPdfRenderer.renderAdvertisement(doc, placement, xPt, yPt, widthPt, heightPt, fonts);
    } else if (placementType === "GRAPHIC_WIDGET") {
      NewspaperPdfRenderer.renderGraphicWidget(doc, placement, xPt, yPt, widthPt, heightPt, fonts);
    } else {
      NewspaperPdfRenderer.renderArticle(doc, placement, xPt, yPt, widthPt, heightPt, colSpan, colGutterPt, fonts);
    }

    doc.restore();

    // Draw subtle separation lines (column divider on right if not ending at Col 12)
    if (colStart + colSpan - 1 < 12) {
      const dividerXPt = xPt + widthPt + colGutterPt / 2;
      doc.save();
      doc.lineWidth(0.25).strokeColor("#E0E0E0").moveTo(dividerXPt, yPt).lineTo(dividerXPt, yPt + heightPt).stroke();
      doc.restore();
    }
  }

  /**
   * Render newspaper editorial article with headline prominence & multi-column text flow
   */
  static renderArticle(doc, placement, xPt, yPt, widthPt, heightPt, colSpan, colGutterPt, fonts) {
    const snapshot = placement.editorialSnapshot || {};
    const headline = snapshot.headline || "समाचार शीर्षक";
    const subheadline = snapshot.subheadline || "";
    const byline = snapshot.byline || "विशेष संवाददाता";
    const body = snapshot.body || "";
    const priority = placement.editorialPriority || "NORMAL";

    let currentYPt = yPt;

    // A. Editorial Headline
    let headlineFontSize = 14;
    if (priority === "LEAD" || colSpan >= 8) headlineFontSize = 26;
    else if (priority === "HIGH" || colSpan >= 6) headlineFontSize = 20;
    else if (priority === "BREAKING") headlineFontSize = 22;
    else if (priority === "BRIEF" || colSpan <= 3) headlineFontSize = 11;

    doc
      .font(fonts.primaryHeadlineFont)
      .fontSize(headlineFontSize)
      .fillColor("#111111")
      .text(headline, xPt, currentYPt, {
        width: widthPt,
        lineGap: 2,
      });

    const headlineHeight = doc.heightOfString(headline, { width: widthPt, fontSize: headlineFontSize });
    currentYPt += headlineHeight + 3;

    // B. Subheadline (if provided)
    if (subheadline && currentYPt < yPt + heightPt - 30) {
      doc
        .font(fonts.primaryBodyFont)
        .fontSize(9.5)
        .fillColor("#444444")
        .text(subheadline, xPt, currentYPt, {
          width: widthPt,
          lineGap: 1.5,
        });
      const subH = doc.heightOfString(subheadline, { width: widthPt, fontSize: 9.5 });
      currentYPt += subH + 2;
    }

    // C. Byline & Dateline Rule
    if (currentYPt < yPt + heightPt - 25) {
      doc
        .font(fonts.boldSansFont)
        .fontSize(7.5)
        .fillColor("#666666")
        .text(`[ ${byline} ]`, xPt, currentYPt, { width: widthPt });
      currentYPt += 12;

      // Small hairline divider under byline
      doc.lineWidth(0.3).strokeColor("#DDDDDD").moveTo(xPt, currentYPt).lineTo(xPt + widthPt, currentYPt).stroke();
      currentYPt += 4;
    }

    // D. Article Image (if enabled)
    const imageLayout = placement.imageLayout || {};
    if (imageLayout.hasImage && currentYPt < yPt + heightPt - 40) {
      const imgHeightMm = Number(imageLayout.heightMm) || 35;
      const imgHeightPt = Math.min(mmToPt(imgHeightMm), (yPt + heightPt - currentYPt) * 0.45);

      // Render image placeholder box (with caption)
      doc.save();
      doc.rect(xPt, currentYPt, widthPt, imgHeightPt).fillAndStroke("#F3F4F6", "#D1D5DB");
      doc
        .font(fonts.regularSansFont)
        .fontSize(8)
        .fillColor("#6B7280")
        .text("📷 छायाचित्र (News Photo)", xPt, currentYPt + imgHeightPt / 2 - 5, {
          width: widthPt,
          align: "center",
        });
      doc.restore();

      currentYPt += imgHeightPt + 2;

      if (imageLayout.caption) {
        doc
          .font(fonts.regularSansFont)
          .fontSize(6.5)
          .fillColor("#666666")
          .text(imageLayout.caption, xPt, currentYPt, { width: widthPt });
        currentYPt += 9;
      }
    }

    // E. Multi-Column Body Text Flow
    const remainingHeightPt = Math.max(10, yPt + heightPt - currentYPt - 12);
    const textColumns = colSpan >= 8 ? 3 : colSpan >= 5 ? 2 : 1;
    const subColWidthPt = Math.max(20, (widthPt - (textColumns - 1) * colGutterPt) / textColumns);

    const bodyParagraphs = body.split(/\n\n+/).filter(Boolean);
    const fullBodyText = bodyParagraphs.join("\n\n") || "संपादकीय विवरण उपलब्ध नहीं है।";

    // Split text across sub-columns
    const charsPerCol = Math.ceil(fullBodyText.length / textColumns);

    for (let c = 0; c < textColumns; c++) {
      const subColX = xPt + c * (subColWidthPt + colGutterPt);
      const colSlice = fullBodyText.substring(c * charsPerCol, (c + 1) * charsPerCol).trim();

      if (colSlice) {
        doc
          .font(fonts.primaryBodyFont)
          .fontSize(8.5)
          .fillColor("#222222")
          .text(colSlice, subColX, currentYPt, {
            width: subColWidthPt,
            height: remainingHeightPt,
            lineGap: 2,
            align: "justify",
            ellipsis: true,
          });
      }

      // Vertical hairline between internal columns
      if (c < textColumns - 1) {
        const lineX = subColX + subColWidthPt + colGutterPt / 2;
        doc.lineWidth(0.25).strokeColor("#E5E7EB").moveTo(lineX, currentYPt).lineTo(lineX, currentYPt + remainingHeightPt).stroke();
      }
    }

    // F. Continuation Jump Label
    const continuation = placement.continuation || {};
    if (continuation.enabled && continuation.continuedToPage) {
      const jumpY = yPt + heightPt - 10;
      doc
        .font(fonts.boldSansFont)
        .fontSize(7)
        .fillColor("#B91C1C")
        .text(`(शेष पृष्ठ ${continuation.continuedToPage} पर...)`, xPt, jumpY, {
          width: widthPt,
          align: "right",
        });
    } else if (continuation.enabled && continuation.continuedFromPage) {
      doc
        .font(fonts.boldSansFont)
        .fontSize(7)
        .fillColor("#1D4ED8")
        .text(`(पृष्ठ ${continuation.continuedFromPage} से आगे...)`, xPt, yPt + 1, {
          width: widthPt,
          align: "left",
        });
    }
  }

  /**
   * Render distinctive commercial advertisement placement
   */
  static renderAdvertisement(doc, placement, xPt, yPt, widthPt, heightPt, fonts) {
    const ad = placement.advertisementDetails || {};
    const sponsorName = ad.sponsorName || "विज्ञापनदाता";
    const adCopy = ad.adCopy || "यहाँ अपनी ब्रांड का विज्ञापन दें। अधिक जानकारी हेतु संपर्क करें।";
    const cta = ad.ctaText || "अब कॉल करें";
    const phone = ad.contactPhone || "+91 98765 43210";

    doc.save();
    // Ad box border & background
    doc.rect(xPt, yPt, widthPt, heightPt).fillAndStroke("#FFFDF5", "#B91C1C");
    doc.lineWidth(1).strokeColor("#B91C1C");

    // Header badge
    doc
      .font(fonts.boldSansFont)
      .fontSize(6.5)
      .fillColor("#B91C1C")
      .text("विज्ञापन / ADVERTISEMENT", xPt, yPt + 4, {
        width: widthPt,
        align: "center",
      });

    // Sponsor / Title
    doc
      .font(fonts.boldSansFont)
      .fontSize(14)
      .fillColor("#991B1B")
      .text(sponsorName, xPt + 6, yPt + 16, {
        width: widthPt - 12,
        align: "center",
      });

    // Ad Body
    const copyY = yPt + 36;
    doc
      .font(fonts.regularSansFont)
      .fontSize(9)
      .fillColor("#374151")
      .text(adCopy, xPt + 8, copyY, {
        width: widthPt - 16,
        align: "center",
      });

    // CTA Contact Box at bottom
    const ctaY = yPt + heightPt - 18;
    doc.rect(xPt + 6, ctaY, widthPt - 12, 14).fill("#B91C1C");
    doc
      .font(fonts.boldSansFont)
      .fontSize(7.5)
      .fillColor("#FFFFFF")
      .text(`${cta}: ${phone}`, xPt + 6, ctaY + 3, {
        width: widthPt - 12,
        align: "center",
      });

    doc.restore();
  }

  /**
   * Render utility graphic widget (Weather, Market Rates, Pull Quote, Fact Box)
   */
  static renderGraphicWidget(doc, placement, xPt, yPt, widthPt, heightPt, fonts) {
    const widget = placement.widgetData || {};
    const widgetType = widget.widgetType || "WEATHER";

    doc.save();
    doc.rect(xPt, yPt, widthPt, heightPt).fillAndStroke("#F9FAFB", "#D1D5DB");
    doc.lineWidth(0.5);

    if (widgetType === "WEATHER") {
      const data = widget.weatherData || {};
      doc
        .font(fonts.boldSansFont)
        .fontSize(9)
        .fillColor("#1F2937")
        .text(`🌤️ मौसम पूर्वानुमान: ${data.city || "नई दिल्ली"}`, xPt + 6, yPt + 6);

      doc
        .font(fonts.boldSansFont)
        .fontSize(16)
        .fillColor("#2563EB")
        .text(`${data.temperature || "28"}°C`, xPt + 6, yPt + 20);

      doc
        .font(fonts.regularSansFont)
        .fontSize(8)
        .fillColor("#4B5563")
        .text(`स्थिति: ${data.condition || "धूप व साफ़ मौसम"} | आर्द्रता: ${data.humidity || "45%"}`, xPt + 6, yPt + 38);
    } else if (widgetType === "MARKET_RATES") {
      const data = widget.marketData || {};
      doc
        .font(fonts.boldSansFont)
        .fontSize(9)
        .fillColor("#111827")
        .text("📈 सराफा व शेयर बाजार", xPt + 6, yPt + 6);

      const rates = [
        `सोना (10g): ₹${data.goldRate10g || "76,500"}`,
        `चांदी (1kg): ₹${data.silverRate1kg || "89,000"}`,
        `सेंसेक्स: ${data.sensex || "82,140"}`,
      ];

      rates.forEach((rate, idx) => {
        doc
          .font(fonts.regularSansFont)
          .fontSize(8)
          .fillColor("#374151")
          .text(rate, xPt + 6, yPt + 22 + idx * 13);
      });
    } else if (widgetType === "PULL_QUOTE") {
      const quote = widget.quoteText || "पत्रकारिता जनता के प्रति जवाबदेही का सबसे बड़ा माध्यम है।";
      const author = widget.quoteAuthor || "संपादक";

      doc
        .font(fonts.primaryHeadlineFont)
        .fontSize(22)
        .fillColor("#9CA3AF")
        .text('"', xPt + 6, yPt + 2);

      doc
        .font(fonts.primaryBodyFont)
        .fontSize(9.5)
        .fillColor("#111827")
        .text(quote, xPt + 16, yPt + 10, {
          width: widthPt - 24,
          lineGap: 2,
        });

      doc
        .font(fonts.boldSansFont)
        .fontSize(8)
        .fillColor("#4B5563")
        .text(`— ${author}`, xPt, yPt + heightPt - 14, {
          width: widthPt - 8,
          align: "right",
        });
    } else {
      // FACT_BOX or other
      const title = widget.factBoxTitle || "मुख्य तथ्य";
      doc
        .font(fonts.boldSansFont)
        .fontSize(9)
        .fillColor("#111827")
        .text(`📌 ${title}`, xPt + 6, yPt + 6);

      const items = widget.factBoxItems || ["महत्वपूर्ण बिंदु 1", "महत्वपूर्ण बिंदु 2"];
      items.forEach((item, idx) => {
        doc
          .font(fonts.regularSansFont)
          .fontSize(8)
          .fillColor("#374151")
          .text(`• ${item}`, xPt + 8, yPt + 22 + idx * 12, { width: widthPt - 16 });
      });
    }

    doc.restore();
  }
}
