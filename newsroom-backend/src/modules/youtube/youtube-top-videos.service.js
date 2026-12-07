
import Video from "./videos/video.model.js";
import YouTubeVideoAnalytics from "./youtube-video-analytics.model.js";

const ALLOWED_SORT_FIELDS = [
  "views",
  "watchTime",
  "likes",
  "engagement",
];

export const getTopPerformingVideos = async ({
  channelId,
  days = 30,
  limit = 10,
  sortBy = "views",
  order = "desc",
}) => {
  if (!channelId) {
    throw new Error("Channel ID is required");
  }

  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Days must be between 1 and 365");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be between 1 and 100");
  }

  if (!ALLOWED_SORT_FIELDS.includes(sortBy)) {
    throw new Error(
      `sortBy must be one of: ${ALLOWED_SORT_FIELDS.join(", ")}`
    );
  }

  if (!["asc", "desc"].includes(order)) {
    throw new Error("Order must be asc or desc");
  }

  const today = new Date();

  const endDate = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - 1
    )
  );

  const startDate = new Date(endDate);
  startDate.setUTCDate(
    startDate.getUTCDate() - days + 1
  );

  const sortFieldMap = {
    views: "totalViews",
    watchTime: "totalWatchTime",
    likes: "totalLikes",
    engagement: "engagementRate",
  };

  const sortField = sortFieldMap[sortBy];
  const sortDirection = order === "asc" ? 1 : -1;

  const pipeline = [
    {
      $match: {
        channelId,
        reportDate: {
          $gte: startDate,
          $lte: endDate,
        },
      },
    },

    {
      $group: {
        _id: "$videoId",

        totalViews: {
          $sum: "$metrics.views",
        },

        totalWatchTime: {
          $sum: "$metrics.estimatedMinutesWatched",
        },

        totalLikes: {
          $sum: "$metrics.likes",
        },

        totalComments: {
          $sum: "$metrics.comments",
        },

        totalShares: {
          $sum: "$metrics.shares",
        },

        weightedDuration: {
          $sum: {
            $multiply: [
              "$metrics.averageViewDuration",
              "$metrics.views",
            ],
          },
        },

        weightedPercentage: {
          $sum: {
            $multiply: [
              "$metrics.averageViewPercentage",
              "$metrics.views",
            ],
          },
        },
      },
    },

    {
      $addFields: {
        engagementRate: {
          $cond: [
            { $gt: ["$totalViews", 0] },
            {
              $multiply: [
                {
                  $divide: [
                    {
                      $add: [
                        "$totalLikes",
                        "$totalComments",
                        "$totalShares",
                      ],
                    },
                    "$totalViews",
                  ],
                },
                100,
              ],
            },
            0,
          ],
        },

        averageViewDuration: {
          $cond: [
            { $gt: ["$totalViews", 0] },
            {
              $divide: [
                "$weightedDuration",
                "$totalViews",
              ],
            },
            0,
          ],
        },

        averageViewPercentage: {
          $cond: [
            { $gt: ["$totalViews", 0] },
            {
              $divide: [
                "$weightedPercentage",
                "$totalViews",
              ],
            },
            0,
          ],
        },
      },
    },

    {
      $lookup: {
        from: Video.collection.name,
        localField: "_id",
        foreignField: "videoId",
        as: "video",
      },
    },

    {
      $unwind: "$video",
    },

    {
      $sort: {
        [sortField]: sortDirection,
        _id: 1,
      },
    },

    {
      $limit: limit,
    },

    {
      $project: {
        _id: 0,

        videoId: "$_id",
        title: "$video.title",
        description: "$video.description",
        thumbnail:
          "$video.thumbnails.high",
        publishedAt: "$video.publishedAt",
        duration: "$video.duration",

        performance: {
          views: "$totalViews",
          watchTimeMinutes: "$totalWatchTime",
          likes: "$totalLikes",
          comments: "$totalComments",
          shares: "$totalShares",
          engagementRate: {
            $round: ["$engagementRate", 2],
          },
          averageViewDuration: {
            $round: ["$averageViewDuration", 2],
          },
          averageViewPercentage: {
            $round: ["$averageViewPercentage", 2],
          },
        },
      },
    },
  ];

  const videos = await YouTubeVideoAnalytics.aggregate(
    pipeline
  );

  return {
    channelId,

    period: {
      days,
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
    },

    sortBy,
    order,

    totalResults: videos.length,
    videos,
  };
};
