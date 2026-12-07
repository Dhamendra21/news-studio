import mongoose from "mongoose";
import Source from "./source.model.js";

const validId = (id) => mongoose.isValidObjectId(id);

export const createSource = async (req, res) => {
  const { name, feedUrl, category, language, country } = req.body;

  try {
    const existingSource = await Source.findOne({
      feedUrl: feedUrl.trim(),
    });

    if (existingSource) {
      return res.status(409).json({
        success: false,
        message: "This RSS feed URL already exists",
      });
    }

    const source = await Source.create({
      name,
      feedUrl: feedUrl.trim(),
      category,
      language,
      country,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "RSS source created successfully",
      data: source,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This RSS feed URL already exists",
      });
    }

    throw error;
  }
};

export const getSources = async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
  );

  const filter = {};

  if (req.query.active === "true") {
    filter.isActive = true;
  } else if (req.query.active === "false") {
    filter.isActive = false;
  }

  if (req.query.category) {
    filter.category = req.query.category.toUpperCase();
  }

  if (req.query.q?.trim()) {
    const search = req.query.q.trim();

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { feedUrl: { $regex: search, $options: "i" } },
    ];
  }

  const [sources, total] = await Promise.all([
    Source.find(filter)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    Source.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: sources,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getSourceById = async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid source ID",
    });
  }

  const source = await Source.findById(req.params.id).populate(
    "createdBy",
    "name email"
  );

  if (!source) {
    return res.status(404).json({
      success: false,
      message: "RSS source not found",
    });
  }

  return res.status(200).json({
    success: true,
    data: source,
  });
};

export const updateSource = async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid source ID",
    });
  }

  const source = await Source.findById(req.params.id);

  if (!source) {
    return res.status(404).json({
      success: false,
      message: "RSS source not found",
    });
  }

  if (req.body.feedUrl) {
    const existingSource = await Source.findOne({
      feedUrl: req.body.feedUrl.trim(),
      _id: { $ne: source._id },
    });

    if (existingSource) {
      return res.status(409).json({
        success: false,
        message: "This RSS feed URL already exists",
      });
    }
  }

  Object.assign(source, req.body);

  try {
    await source.save();

    return res.status(200).json({
      success: true,
      message: "RSS source updated successfully",
      data: source,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This RSS feed URL already exists",
      });
    }

    throw error;
  }
};

export const updateSourceStatus = async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid source ID",
    });
  }

  const source = await Source.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { new: true, runValidators: true }
  );

  if (!source) {
    return res.status(404).json({
      success: false,
      message: "RSS source not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: `RSS source ${source.isActive ? "activated" : "deactivated"} successfully`,
    data: source,
  });
};