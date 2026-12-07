
import { getTrafficSources } from "./youtube-traffic-sources.service.js";

export const getTrafficSourcesController = async (req, res, next) => {
  try {
    const days = Number(req.query.days || 30);

    const result = await getTrafficSources({ days });

    return res.status(200).json({
      success: true,
      message: "YouTube traffic sources fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
