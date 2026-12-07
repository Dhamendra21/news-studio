import { syncYouTubeVideos } from "./videos/video-collector.service.js";

export const syncVideos = async (req, res, next) => {
  try {
    const result = await syncYouTubeVideos();

    return res.status(200).json({
      success: true,
      message: "YouTube video sync completed",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
