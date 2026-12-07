
import {
    generateYouTubeAuthorizationUrl,
    completeYouTubeOAuth,
} from "./youtube-oauth.service.js";

export const connectYouTube = async (req, res, next) => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authenticated user ID is missing",
            });
        }

        const authorizationUrl =
            await generateYouTubeAuthorizationUrl(userId);

        return res.redirect(authorizationUrl);
    } catch (error) {
        next(error);
    }
};

export const getYouTubeAuthUrl = async (req, res, next) => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authenticated user ID is missing",
            });
        }

        const authorizationUrl = await generateYouTubeAuthorizationUrl(userId);

        return res.status(200).json({
            success: true,
            data: {
                url: authorizationUrl,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const youtubeOAuthCallback = async (req, res, next) => {
    const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

    try {
        if (req.query.error) {
            return res.redirect(`${clientUrl}/?youtube_error=${encodeURIComponent(req.query.error)}`);
        }

        const result = await completeYouTubeOAuth({
            code: req.query.code,
            state: req.query.state,
        });

        // If client requested JSON explicitly
        if (req.headers.accept?.includes("application/json") && !req.query.code) {
            return res.status(200).json({
                success: true,
                message: "YouTube channel connected successfully",
                data: result,
            });
        }

        // Standard Google browser OAuth redirect: return back to frontend dashboard with success query param
        return res.redirect(`${clientUrl}/?youtube_connected=true`);
    } catch (error) {
        return res.redirect(`${clientUrl}/?youtube_error=${encodeURIComponent(error.message)}`);
    }
};
