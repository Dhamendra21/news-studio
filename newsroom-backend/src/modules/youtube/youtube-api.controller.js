
import {
    getMyYouTubeChannel,
} from "./youtube-api.service.js";
import { syncYouTubeVideos } from "./videos/video-collector.service.js";
import { syncChannelAnalytics } from "./youtube-analytics.service.js";
import { syncVideoAnalytics } from "./youtube-video-analytics.service.js";

export const getYouTubeChannel = async (req, res, next) => {
    try {
        const channel = await getMyYouTubeChannel();

        return res.status(200).json({
            success: true,
            message: "YouTube channel fetched successfully",
            data: channel,
        });
    } catch (error) {
        next(error);
    }
};

export const syncAllYouTubeData = async (req, res, next) => {
    try {
        const days = Math.min(Math.max(Number(req.query.days || req.body?.days || 30), 1), 365);

        // Verify channel connectivity first
        let channel = null;
        try {
            channel = await getMyYouTubeChannel();
        } catch (err) {
            return res.status(400).json({
                success: false,
                message: err.message || "YouTube account is not connected. Please connect your YouTube channel in Settings.",
                requiresAuth: true,
            });
        }

        const summary = {
            channel: {
                title: channel.title,
                channelId: channel.channelId,
                subscriberCount: channel.subscriberCount,
                totalViews: channel.totalViews,
                totalVideos: channel.totalVideos,
            },
            syncedAt: new Date().toISOString(),
            videos: null,
            channelAnalytics: null,
            videoAnalytics: null,
            errors: [],
        };

        // 1. Sync Videos
        try {
            summary.videos = await syncYouTubeVideos();
        } catch (err) {
            console.error("[YouTube Sync] Video collector error:", err.message);
            summary.errors.push({ step: "videos", message: err.message });
        }

        // 2. Sync Channel Daily Analytics
        try {
            summary.channelAnalytics = await syncChannelAnalytics(days);
        } catch (err) {
            console.error("[YouTube Sync] Channel analytics error:", err.message);
            summary.errors.push({ step: "channelAnalytics", message: err.message });
        }

        // 3. Sync Video-Level Analytics
        try {
            summary.videoAnalytics = await syncVideoAnalytics(days);
        } catch (err) {
            console.error("[YouTube Sync] Video analytics error:", err.message);
            summary.errors.push({ step: "videoAnalytics", message: err.message });
        }

        const hasAnySuccess = summary.videos || summary.channelAnalytics || summary.videoAnalytics;

        return res.status(200).json({
            success: true,
            message: summary.errors.length === 0
                ? "YouTube channel, video library, and analytics synchronized successfully"
                : "YouTube sync completed with partial data",
            data: summary,
        });
    } catch (error) {
        next(error);
    }
};

