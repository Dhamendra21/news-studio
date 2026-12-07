
import YouTubeGrowthReport from "./youtube-growth-report.model.js";

const validateDate = (value, fieldName) => {
  if (!value) return;

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    new Date(`${value}T00:00:00.000Z`)
      .toISOString()
      .slice(0, 10) !== value
  ) {
    const error = new Error(
      `${fieldName} must be a valid date in YYYY-MM-DD format`
    );
    error.statusCode = 400;
    throw error;
  }
};

export const getGrowthReportHistory = async ({
  channelId,
  page = 1,
  limit = 10,
  startDate,
  endDate,
  status,
} = {}) => {
  if (!channelId) {
    const error = new Error("Channel ID is required");
    error.statusCode = 400;
    throw error;
  }

  page = Number(page);
  limit = Number(limit);

  if (!Number.isInteger(page) || page < 1) {
    const error = new Error("Page must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    const error = new Error("Limit must be between 1 and 50");
    error.statusCode = 400;
    throw error;
  }

  validateDate(startDate, "startDate");
  validateDate(endDate, "endDate");

  if (startDate && endDate && startDate > endDate) {
    const error = new Error(
      "startDate cannot be later than endDate"
    );
    error.statusCode = 400;
    throw error;
  }

  if (
    status &&
    !["GENERATING", "COMPLETED", "FAILED"].includes(status)
  ) {
    const error = new Error(
      "Invalid status. Use GENERATING, COMPLETED or FAILED"
    );
    error.statusCode = 400;
    throw error;
  }

  const filter = { channelId };

  if (startDate || endDate) {
    filter.reportDate = {};

    if (startDate) filter.reportDate.$gte = startDate;
    if (endDate) filter.reportDate.$lte = endDate;
  }

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [reports, totalReports] = await Promise.all([
    YouTubeGrowthReport.find(filter)
      .select(
        "reportDate periodDays status analysis dataAvailability ai generatedAt createdAt"
      )
      .sort({ reportDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    YouTubeGrowthReport.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalReports / limit);

  return {
    filters: {
      startDate: startDate || null,
      endDate: endDate || null,
      status: status || null,
    },

    pagination: {
      currentPage: page,
      limit,
      totalReports,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },

    reports,
  };
};
