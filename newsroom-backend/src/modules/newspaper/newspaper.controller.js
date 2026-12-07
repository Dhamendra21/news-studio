import { NewspaperService } from "./newspaper.service.js";
import {
  createEditionSchema,
  updateEditionSchema,
  addPageSchema,
  reorderPagesSchema,
  addArticlePlacementSchema,
  updatePlacementSchema,
  queryArticlePoolSchema,
  autoLayoutSchema,
  updatePageSettingsSchema,
  addAdvertisementSchema,
  addGraphicWidgetSchema,
  createTemplateSchema,
  savePageAsTemplateSchema,
  applyTemplateSchema,
  updateMastheadSchema,
  updateEditionStatusSchema,
} from "./newspaper.validation.js";

export class NewspaperController {
  static async createEdition(req, res) {
    const validated = createEditionSchema.parse(req.body);
    const edition = await NewspaperService.createEdition(validated, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Newspaper edition created successfully",
      data: edition,
    });
  }

  static async listEditions(req, res) {
    const { status, search, page, limit } = req.query;
    const result = await NewspaperService.listEditions({ status, search, page, limit });
    return res.status(200).json({
      success: true,
      data: result,
    });
  }

  static async getEditionById(req, res) {
    const { id } = req.params;
    const edition = await NewspaperService.getEditionById(id);
    return res.status(200).json({
      success: true,
      data: edition,
    });
  }

  static async updateEdition(req, res) {
    const { id } = req.params;
    const validated = updateEditionSchema.parse(req.body);
    const edition = await NewspaperService.updateEdition(id, validated, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Newspaper edition updated successfully",
      data: edition,
    });
  }

  static async updateStatus(req, res) {
    const { id } = req.params;
    const validated = updateEditionStatusSchema.parse(req.body);
    const edition = await NewspaperService.updateStatus(id, validated.status, req.user.id);
    return res.status(200).json({
      success: true,
      message: `Edition status updated to ${validated.status}`,
      data: edition,
    });
  }

  static async deleteEdition(req, res) {
    const { id } = req.params;
    const result = await NewspaperService.deleteEdition(id);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  }

  static async addPage(req, res) {
    const { id } = req.params;
    const validated = addPageSchema.parse(req.body);
    const edition = await NewspaperService.addPage(id, validated, req.user.id);
    return res.status(201).json({
      success: true,
      message: "New page added to edition",
      data: edition,
    });
  }

  static async deletePage(req, res) {
    const { id, pageNumber } = req.params;
    const edition = await NewspaperService.deletePage(id, pageNumber, req.user.id);
    return res.status(200).json({
      success: true,
      message: `Page ${pageNumber} deleted successfully`,
      data: edition,
    });
  }

  static async reorderPages(req, res) {
    const { id } = req.params;
    const validated = reorderPagesSchema.parse(req.body);
    const edition = await NewspaperService.reorderPages(id, validated.pageOrder, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Pages reordered successfully",
      data: edition,
    });
  }

  static async updatePageSettings(req, res) {
    const { id, pageNumber } = req.params;
    const validated = updatePageSettingsSchema.parse(req.body);
    const result = await NewspaperService.updatePageSettings(id, pageNumber, validated, req.user.id);
    return res.status(200).json({
      success: true,
      message: `Page ${pageNumber} settings updated`,
      data: result,
    });
  }

  static async addAdvertisement(req, res) {
    const { id, pageNumber } = req.params;
    const validated = addAdvertisementSchema.parse(req.body);
    const result = await NewspaperService.addAdvertisementToPage(id, pageNumber, validated, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Advertisement placed on page successfully",
      data: result,
    });
  }

  static async addGraphicWidget(req, res) {
    const { id, pageNumber } = req.params;
    const validated = addGraphicWidgetSchema.parse(req.body);
    const result = await NewspaperService.addGraphicWidgetToPage(id, pageNumber, validated, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Graphic widget placed on page successfully",
      data: result,
    });
  }

  static async addArticleToPage(req, res) {
    const { id, pageNumber } = req.params;
    const validated = addArticlePlacementSchema.parse(req.body);
    const result = await NewspaperService.addArticleToPage(id, pageNumber, validated, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Article placed on page successfully",
      data: result,
    });
  }

  static async updatePlacement(req, res) {
    const { id, pageNumber, placementId } = req.params;
    const validated = updatePlacementSchema.parse(req.body);
    const result = await NewspaperService.updatePlacement(id, pageNumber, placementId, validated, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Article placement updated successfully",
      data: result,
    });
  }

  static async removePlacement(req, res) {
    const { id, pageNumber, placementId } = req.params;
    const edition = await NewspaperService.removePlacement(id, pageNumber, placementId, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Placement removed from page",
      data: edition,
    });
  }

  static async movePlacement(req, res) {
    const { id, pageNumber, placementId } = req.params;
    const { targetPageNumber } = req.body;
    if (!targetPageNumber) {
      return res.status(400).json({ success: false, message: "targetPageNumber is required" });
    }
    const edition = await NewspaperService.movePlacement(id, pageNumber, targetPageNumber, placementId, req.user.id);
    return res.status(200).json({
      success: true,
      message: `Placement moved to Page ${targetPageNumber}`,
      data: edition,
    });
  }

  static async getArticlePool(req, res) {
    const validated = queryArticlePoolSchema.parse(req.query);
    const pool = await NewspaperService.getArticlePool(validated);
    return res.status(200).json({
      success: true,
      data: pool,
    });
  }

  static async autoLayoutPage(req, res) {
    const { id, pageNumber } = req.params;
    const validated = autoLayoutSchema.parse(req.body || {});
    const result = await NewspaperService.autoLayoutPage(id, pageNumber, validated.mode, req.user.id);
    return res.status(200).json({
      success: true,
      message: `Page ${pageNumber} auto-composed with mode ${validated.mode}`,
      data: result,
    });
  }

  static async autoLayoutEdition(req, res) {
    const { id } = req.params;
    const validated = autoLayoutSchema.parse(req.body || {});
    const result = await NewspaperService.autoLayoutEdition(id, validated.mode, req.user.id);
    return res.status(200).json({
      success: true,
      message: `All pages auto-composed with mode ${validated.mode}`,
      data: result,
    });
  }

  static async listTemplates(req, res) {
    const { category, pageSize } = req.query;
    const templates = await NewspaperService.listTemplates({ category, pageSize });
    return res.status(200).json({
      success: true,
      data: templates,
    });
  }

  static async getTemplateById(req, res) {
    const { templateId } = req.params;
    const template = await NewspaperService.getTemplateById(templateId);
    return res.status(200).json({
      success: true,
      data: template,
    });
  }

  static async createTemplate(req, res) {
    const validated = createTemplateSchema.parse(req.body);
    const template = await NewspaperService.createTemplate(validated, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Template created successfully",
      data: template,
    });
  }

  static async savePageAsTemplate(req, res) {
    const { id, pageNumber } = req.params;
    const validated = savePageAsTemplateSchema.parse(req.body);
    const template = await NewspaperService.savePageAsTemplate(id, pageNumber, validated, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Page layout saved as reusable template",
      data: template,
    });
  }

  static async applyTemplateToPage(req, res) {
    const { id, pageNumber } = req.params;
    const validated = applyTemplateSchema.parse(req.body);
    const result = await NewspaperService.applyTemplateToPage(id, pageNumber, validated, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Template applied to page successfully",
      data: result,
    });
  }

  static async updateMasthead(req, res) {
    const { id } = req.params;
    const validated = updateMastheadSchema.parse(req.body);
    const edition = await NewspaperService.updateMasthead(id, validated, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Edition masthead updated successfully",
      data: edition,
    });
  }

  static async exportEditionPdf(req, res) {
    const { id } = req.params;
    const { inline } = req.query;
    const { buffer, filename } = await NewspaperService.exportEditionPdf(id);

    const disposition = inline === "true" ? "inline" : `attachment; filename="${filename}"`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", disposition);
    res.setHeader("Content-Length", buffer.length);
    return res.end(buffer);
  }

  static async exportPagePdf(req, res) {
    const { id, pageNumber } = req.params;
    const { inline } = req.query;
    const { buffer, filename } = await NewspaperService.exportPagePdf(id, pageNumber);

    const disposition = inline === "true" ? "inline" : `attachment; filename="${filename}"`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", disposition);
    res.setHeader("Content-Length", buffer.length);
    return res.end(buffer);
  }
}
