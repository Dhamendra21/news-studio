
import { google } from "googleapis";

import YouTubeToken from "./youtube-token.model.js";
import {
  createYouTubeOAuthClient,
} from "./youtube-oauth.service.js";

import {
  decryptToken,
  encryptToken,
} from "./youtube-token-utils.js";

// Shared authenticated OAuth client
export const getConnectedYouTubeOAuthClient = async () => {
  const tokenRecord = await YouTubeToken.findOne({
    key: "primary",
  });

  if (!tokenRecord) {
    throw new Error("YouTube account is not connected");
  }

  const oauthClient = createYouTubeOAuthClient();

  oauthClient.setCredentials({
    access_token: decryptToken(tokenRecord.accessTokenEncrypted),
    refresh_token: decryptToken(tokenRecord.refreshTokenEncrypted),
    expiry_date: tokenRecord.tokenExpiryDate
      ? new Date(tokenRecord.tokenExpiryDate).getTime()
      : undefined,
    token_type: tokenRecord.tokenType || "Bearer",
    scope: tokenRecord.scopes?.join(" "),
  });

  const expiryDate = tokenRecord.tokenExpiryDate
    ? new Date(tokenRecord.tokenExpiryDate).getTime()
    : 0;

  // Refresh if expired or expiring within 60 seconds
  if (expiryDate <= Date.now() + 60_000) {
    const { credentials } = await oauthClient.refreshAccessToken();

    if (!credentials.access_token) {
      throw new Error("Unable to refresh YouTube access token");
    }

    const mergedCredentials = {
      ...oauthClient.credentials,
      ...credentials,
    };

    const update = {
      accessTokenEncrypted: encryptToken(
        credentials.access_token
      ),
      tokenExpiryDate: credentials.expiry_date
        ? new Date(credentials.expiry_date)
        : null,
      tokenType: credentials.token_type || "Bearer",
    };

    // Google may not return a new refresh token
    if (credentials.refresh_token) {
      update.refreshTokenEncrypted = encryptToken(
        credentials.refresh_token
      );
    }

    await YouTubeToken.updateOne(
      { _id: tokenRecord._id },
      { $set: update }
    );

    oauthClient.setCredentials(mergedCredentials);
  }

  return oauthClient;
};

// YouTube Data API client
export const getConnectedYouTubeClient = async () => {
  const oauthClient = await getConnectedYouTubeOAuthClient();

  return google.youtube({
    version: "v3",
    auth: oauthClient,
  });
};

// YouTube Analytics API client
export const getConnectedYouTubeAnalyticsClient = async () => {
  const oauthClient = await getConnectedYouTubeOAuthClient();

  return google.youtubeAnalytics({
    version: "v2",
    auth: oauthClient,
  });
};

export const getMyYouTubeChannel = async () => {
  const youtube = await getConnectedYouTubeClient();

  const response = await youtube.channels.list({
    part: ["snippet", "statistics", "contentDetails"],
    mine: true,
  });

  const channel = response.data.items?.[0];

  if (!channel) {
    throw new Error(
      "No YouTube channel found for the connected Google account"
    );
  }

  return {
    channelId: channel.id,
    title: channel.snippet?.title || null,
    description: channel.snippet?.description || null,
    customUrl: channel.snippet?.customUrl || null,
    publishedAt: channel.snippet?.publishedAt || null,
    thumbnails: channel.snippet?.thumbnails || {},
    country: channel.snippet?.country || null,
    subscriberCount: Number(
      channel.statistics?.subscriberCount || 0
    ),
    totalViews: Number(
      channel.statistics?.viewCount || 0
    ),
    totalVideos: Number(
      channel.statistics?.videoCount || 0
    ),
    hiddenSubscriberCount:
      channel.statistics?.hiddenSubscriberCount || false,
    uploadsPlaylistId:
      channel.contentDetails?.relatedPlaylists?.uploads || null,
  };
};
