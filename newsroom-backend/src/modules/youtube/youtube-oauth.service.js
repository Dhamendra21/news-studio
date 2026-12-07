
import crypto from "node:crypto";
import { google } from "googleapis";

import YouTubeOAuthState from "./youtube-oauth-state.model.js";
import YouTubeToken from "./youtube-token.model.js";
import { encryptToken } from "./youtube-token-utils.js";

const REQUIRED_SCOPES = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
];

export const createYouTubeOAuthClient = () => {
    const {
        YOUTUBE_CLIENT_ID,
        YOUTUBE_CLIENT_SECRET,
        YOUTUBE_REDIRECT_URI,
    } = process.env;

    if (
        !YOUTUBE_CLIENT_ID ||
        !YOUTUBE_CLIENT_SECRET ||
        !YOUTUBE_REDIRECT_URI
    ) {
        throw new Error("YouTube OAuth environment variables are missing");
    }

    return new google.auth.OAuth2(
        YOUTUBE_CLIENT_ID,
        YOUTUBE_CLIENT_SECRET,
        YOUTUBE_REDIRECT_URI
    );
};

export const generateYouTubeAuthorizationUrl = async (userId) => {
    if (!userId) {
        throw new Error("Authenticated user is required");
    }

    const oauthClient = createYouTubeOAuthClient();

    // Generate cryptographically secure CSRF state.
    const state = crypto.randomBytes(32).toString("hex");

    // State is valid for 10 minutes.
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await YouTubeOAuthState.create({
        state,
        userId,
        expiresAt,
    });

    const authorizationUrl = oauthClient.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        scope: REQUIRED_SCOPES,
        state,
        include_granted_scopes: true,
    });

    return authorizationUrl;
};


export const completeYouTubeOAuth = async ({ code, state }) => {
    if (!code || !state) {
        throw new Error("Authorization code and state are required");
    }

    // Validate and consume state exactly once.
    const stateRecord = await YouTubeOAuthState.findOneAndDelete({
        state,
        expiresAt: { $gt: new Date() },
    });

    if (!stateRecord) {
        throw new Error("Invalid, expired, or already used OAuth state");
    }

    const oauthClient = createYouTubeOAuthClient();

    const { tokens } = await oauthClient.getToken(code);

    if (!tokens.access_token || !tokens.refresh_token) {
        throw new Error(
            "Google did not return required tokens. Revoke previous consent and reconnect."
        );
    }

    const encryptedAccessToken = encryptToken(tokens.access_token);
    const encryptedRefreshToken = encryptToken(tokens.refresh_token);

    const savedToken = await YouTubeToken.findOneAndUpdate(
        { key: "primary" },
        {
            $set: {
                userId: stateRecord.userId,
                accessTokenEncrypted: encryptedAccessToken,
                refreshTokenEncrypted: encryptedRefreshToken,
                tokenExpiryDate: tokens.expiry_date
                    ? new Date(tokens.expiry_date)
                    : null,
                tokenType: tokens.token_type || "Bearer",
                scopes: tokens.scope
                    ? tokens.scope.split(" ")
                    : [],
                connectedAt: new Date(),
            },
        },
        {
            upsert: true,
            new: true,
            runValidators: true,
        }
    );

    return {
        connected: true,
        userId: savedToken.userId,
        connectedAt: savedToken.connectedAt,
        scopes: savedToken.scopes,
    };
};
