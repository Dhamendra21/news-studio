import { apiSlice } from "../apiSlice";

export const youtubeApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getYouTubeDashboard: builder.query({
      query: (days = 30) => `/youtube/dashboard?days=${days}`,
      providesTags: ["YouTubeDashboard"],
      transformResponse: (response) => response?.dashboard || response?.data || null,
    }),
    getDailyAnalytics: builder.query({
      query: (days = 30) => `/youtube/analytics/daily?days=${days}`,
      providesTags: ["YouTubeAnalytics"],
      transformResponse: (response) =>
        response?.data?.dailyData || response?.data?.analytics || response?.data || [],
    }),
    getTrafficSources: builder.query({
      query: (days = 30) => `/youtube/analytics/traffic-sources?days=${days}`,
      providesTags: ["YouTubeAnalytics"],
      transformResponse: (response) =>
        response?.data?.sources || response?.data?.trafficSources || response?.data || [],
    }),
    getTopVideos: builder.query({
      query: (days = 30) => `/youtube/videos/top-performing?days=${days}`,
      providesTags: ["YouTubeAnalytics"],
      transformResponse: (response) => response?.data?.videos || [],
    }),
    getCategoryPerformance: builder.query({
      query: (days = 30) => `/youtube/analytics/category-performance?days=${days}`,
      providesTags: ["YouTubeAnalytics"],
      transformResponse: (response) => response?.data?.categories || [],
    }),
    getPublishingPattern: builder.query({
      query: (days = 30) => `/youtube/analytics/publishing-pattern?days=${days}`,
      providesTags: ["YouTubeAnalytics"],
      transformResponse: (response) => response?.data || null,
    }),
    getVideoPerformance: builder.query({
      query: ({ videoId, days = 30 }) => `/youtube/videos/${videoId}/performance?days=${days}`,
      providesTags: (result, error, { videoId }) => [{ type: "YouTubeAnalytics", id: videoId }],
      transformResponse: (response) => response?.data || null,
    }),
    getVideoAudienceRetention: builder.query({
      query: (videoId) => `/youtube/videos/${videoId}/audience-retention`,
      providesTags: (result, error, videoId) => [{ type: "YouTubeAnalytics", id: `retention-${videoId}` }],
      transformResponse: (response) => response?.data || null,
    }),
    syncYouTubeData: builder.mutation({
      query: (days = 30) => ({
        url: `/youtube/sync?days=${days}`,
        method: "POST",
      }),
      invalidatesTags: ["YouTubeDashboard", "YouTubeAnalytics"],
    }),
    getYouTubeAuthUrl: builder.query({
      query: () => "/youtube/auth-url",
      transformResponse: (response) => response?.data?.url || response?.url || null,
    }),
    getYouTubeChannel: builder.query({
      query: () => "/youtube/channel",
      providesTags: ["YouTubeDashboard"],
      transformResponse: (response) => response?.data || null,
    }),
  }),
});

export const {
  useGetYouTubeDashboardQuery,
  useGetDailyAnalyticsQuery,
  useGetTrafficSourcesQuery,
  useGetTopVideosQuery,
  useGetCategoryPerformanceQuery,
  useGetPublishingPatternQuery,
  useGetVideoPerformanceQuery,
  useGetVideoAudienceRetentionQuery,
  useSyncYouTubeDataMutation,
  useGetYouTubeAuthUrlQuery,
  useLazyGetYouTubeAuthUrlQuery,
  useGetYouTubeChannelQuery,
} = youtubeApi;
