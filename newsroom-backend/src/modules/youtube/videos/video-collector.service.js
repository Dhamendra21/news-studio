
import mongoose from "mongoose";

import {
  getConnectedYouTubeClient,
  getMyYouTubeChannel,
} from "../youtube-api.service.js";

import Video from "./video.model.js";
import VideoSnapshot from "./video-snapshot.model.js";

const BATCH_SIZE = 50;

// Convert YouTube statistics strings into numbers
const toNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

// Create a consistent UTC date for daily snapshots
const getTodayUTC = () => {
  const now = new Date();

  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    )
  );
};

// Fetch every video ID from the uploads playlist
const getAllUploadVideoIds = async (youtube, uploadsPlaylistId) => {
  const videoIds = [];
  let nextPageToken;

  do {
    const response = await youtube.playlistItems.list({
      part: ["contentDetails"],
      playlistId: uploadsPlaylistId,
      maxResults: 50,
      pageToken: nextPageToken,
    });

    const items = response.data.items ?? [];

    for (const item of items) {
      const videoId = item.contentDetails?.videoId;

      if (videoId) {
        videoIds.push(videoId);
      }
    }

    nextPageToken = response.data.nextPageToken;
  } while (nextPageToken);

  return [...new Set(videoIds)];
};

// Fetch detailed information in batches of 50
const getVideoDetails = async (youtube, videoIds) => {
  const allVideos = [];

  for (let i = 0; i < videoIds.length; i += BATCH_SIZE) {
    const batch = videoIds.slice(i, i + BATCH_SIZE);

    const response = await youtube.videos.list({
      part: [
        "snippet",
        "contentDetails",
        "statistics",
        "status",
      ],
      id: batch,
      maxResults: BATCH_SIZE,
    });

    allVideos.push(...(response.data.items ?? []));
  }

  return allVideos;
};

// Convert YouTube API response into our database format
const mapYouTubeVideo = (item, channelId) => {
  const snippet = item.snippet ?? {};
  const statistics = item.statistics ?? {};
  const thumbnails = snippet.thumbnails ?? {};

  return {
    videoId: item.id,
    channelId,
    title: snippet.title ?? "Untitled",
    description: snippet.description ?? "",
    publishedAt: snippet.publishedAt
      ? new Date(snippet.publishedAt)
      : null,

    thumbnails: {
      default: thumbnails.default?.url ?? null,
      medium: thumbnails.medium?.url ?? null,
      high: thumbnails.high?.url ?? null,
      standard: thumbnails.standard?.url ?? null,
      maxres: thumbnails.maxres?.url ?? null,
    },

    duration: item.contentDetails?.duration ?? null,
    categoryId: snippet.categoryId ?? null,
    tags: snippet.tags ?? [],
    defaultLanguage: snippet.defaultLanguage ?? null,
    defaultAudioLanguage:
      snippet.defaultAudioLanguage ?? null,

    privacyStatus: item.status?.privacyStatus ?? null,
    liveBroadcastContent:
      snippet.liveBroadcastContent ?? "none",

    statistics: {
      views: toNumber(statistics.viewCount),
      likes: toNumber(statistics.likeCount),
      comments: toNumber(statistics.commentCount),
    },

    statisticsUpdatedAt: new Date(),
    lastSyncedAt: new Date(),
    isActive: true,
  };
};

// Main collector function
export const syncYouTubeVideos = async () => {
  const youtube = await getConnectedYouTubeClient();

  const channel = await getMyYouTubeChannel();

  if (!channel?.channelId || !channel?.uploadsPlaylistId) {
    throw new Error(
      "YouTube channel or uploads playlist not found"
    );
  }

  const { channelId, uploadsPlaylistId } = channel;

  // Step 1: Collect all uploaded video IDs
  const videoIds = await getAllUploadVideoIds(
    youtube,
    uploadsPlaylistId
  );

  if (videoIds.length === 0) {
    return {
      channelId,
      totalFound: 0,
      totalFetched: 0,
      totalSaved: 0,
      totalSnapshots: 0,
      message: "No uploaded videos found",
    };
  }

  // Step 2: Fetch video details
  const youtubeVideos = await getVideoDetails(
    youtube,
    videoIds
  );

  const today = getTodayUTC();
  const syncedAt = new Date();

  // Step 3: Prepare database records
  const videoOperations = [];
  const snapshotOperations = [];

  for (const item of youtubeVideos) {
    const video = mapYouTubeVideo(item, channelId);

    video.lastSyncedAt = syncedAt;
    video.statisticsUpdatedAt = syncedAt;

    videoOperations.push({
      updateOne: {
        filter: { videoId: video.videoId },
        update: {
          $set: video,
        },
        upsert: true,
      },
    });

    snapshotOperations.push({
      updateOne: {
        filter: {
          videoId: video.videoId,
          snapshotDate: today,
        },
        update: {
          $set: {
            channelId,
            statistics: video.statistics,
          },
          $setOnInsert: {
            videoId: video.videoId,
            snapshotDate: today,
          },
        },
        upsert: true,
      },
    });
  }

  // Step 4: Save current video information
  if (videoOperations.length > 0) {
    await Video.bulkWrite(videoOperations, {
      ordered: false,
    });
  }

  // Step 5: Save daily statistics snapshots
  if (snapshotOperations.length > 0) {
    await VideoSnapshot.bulkWrite(snapshotOperations, {
      ordered: false,
    });
  }

  return {
    channelId,
    totalFound: videoIds.length,
    totalFetched: youtubeVideos.length,
    totalSaved: videoOperations.length,
    totalSnapshots: snapshotOperations.length,
    syncedAt,
    message: "YouTube videos synced successfully",
  };
};
