import mongoose from "mongoose";
import CollectionLog from "./collection-log.model.js";

import {
  collectFromSource,
  collectAllActiveSources,
} from "./collector.service.js";

export const collectSingleSource = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid source ID",
    });
  }

  const result = await collectFromSource(req.params.id);

  const statusCode = result.status === "FAILED" ? 502 : 200;

  return res.status(statusCode).json({
    success: result.status !== "FAILED",
    message: "RSS collection completed",
    data: result,
  });
};

export const collectAllSources = async (req, res) => {
  const result = await collectAllActiveSources();

  return res.status(200).json({
    success: true,
    message: "RSS collection process completed",
    data: result,
  });
};

export const getCollectionLogs = async (req, res) => {
  const page = Math.max(
    1,
    Number.parseInt(req.query.page, 10) || 1
  );

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
  );

  const filter = {};

  if (req.query.sourceId) {
    if (!mongoose.isValidObjectId(req.query.sourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid source ID",
      });
    }

    filter.sourceId = req.query.sourceId;
  }

  if (["SUCCESS", "PARTIAL", "FAILED"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [logs, total] = await Promise.all([
    CollectionLog.find(filter)
      .populate("sourceId", "name feedUrl")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    CollectionLog.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: logs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
};