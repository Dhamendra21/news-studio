import { apiSlice } from "../apiSlice";

export const videoStudioApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getVideoProjects: builder.query({
      query: (params = {}) => ({
        url: "/video-projects",
        params,
      }),
      providesTags: (result) =>
        result?.data?.projects
          ? [
              ...result.data.projects.map(({ _id }) => ({ type: "VideoProjects", id: _id })),
              { type: "VideoProjects", id: "LIST" },
            ]
          : [{ type: "VideoProjects", id: "LIST" }],
    }),

    getVideoProjectById: builder.query({
      query: (id) => `/video-projects/${id}`,
      providesTags: (result, error, id) => [{ type: "VideoProjects", id }],
    }),

    createVideoProject: builder.mutation({
      query: (body) => ({
        url: "/video-projects",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "VideoProjects", id: "LIST" }],
    }),

    generateScenes: builder.mutation({
      query: (projectId) => ({
        url: `/video-projects/${projectId}/generate-scenes`,
        method: "POST",
      }),
      invalidatesTags: (result, error, id) => [{ type: "VideoProjects", id }],
    }),

    updateScene: builder.mutation({
      query: ({ projectId, sceneId, ...body }) => ({
        url: `/video-projects/${projectId}/scenes/${sceneId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { projectId }) => [{ type: "VideoProjects", id: projectId }],
    }),

    reorderScenes: builder.mutation({
      query: ({ projectId, sceneIds }) => ({
        url: `/video-projects/${projectId}/reorder-scenes`,
        method: "POST",
        body: { sceneIds },
      }),
      invalidatesTags: (result, error, { projectId }) => [{ type: "VideoProjects", id: projectId }],
    }),

    searchMedia: builder.query({
      query: (params) => ({
        url: "/video-projects/media/search",
        params,
      }),
    }),

    selectSceneMedia: builder.mutation({
      query: ({ projectId, sceneId, ...mediaAsset }) => ({
        url: `/video-projects/${projectId}/scenes/${sceneId}/select-media`,
        method: "POST",
        body: mediaAsset,
      }),
      invalidatesTags: (result, error, { projectId }) => [{ type: "VideoProjects", id: projectId }],
    }),

    generateVoice: builder.mutation({
      query: ({ projectId, sceneId }) => ({
        url: `/video-projects/${projectId}/generate-voice`,
        method: "POST",
        body: { sceneId },
      }),
      invalidatesTags: (result, error, { projectId }) => [{ type: "VideoProjects", id: projectId }],
    }),

    renderVideo: builder.mutation({
      query: ({ projectId, ...settings }) => ({
        url: `/video-projects/${projectId}/render`,
        method: "POST",
        body: settings,
      }),
      invalidatesTags: (result, error, { projectId }) => [
        { type: "VideoProjects", id: projectId },
        { type: "RenderJobs", id: "LIST" },
      ],
    }),

    getRenderJob: builder.query({
      query: ({ projectId, jobId }) => `/video-projects/${projectId}/render-jobs/${jobId}`,
      providesTags: (result, error, { jobId }) => [{ type: "RenderJobs", id: jobId }],
    }),

    getMusicTracks: builder.query({
      query: () => "/video-projects/music/list",
      providesTags: [{ type: "VideoProjects", id: "MUSIC" }],
    }),

    uploadMusicTrack: builder.mutation({
      query: (formData) => ({
        url: "/video-projects/music/upload",
        method: "POST",
        body: formData,
      }),
      invalidatesTags: [{ type: "VideoProjects", id: "MUSIC" }],
    }),

    updateVideoProject: builder.mutation({
      query: ({ projectId, ...body }) => ({
        url: `/video-projects/${projectId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { projectId }) => [{ type: "VideoProjects", id: projectId }],
    }),

    uploadLocalMedia: builder.mutation({
      query: (formData) => ({
        url: "/video-projects/media/upload",
        method: "POST",
        body: formData,
      }),
      invalidatesTags: ["MEDIA_LIBRARY"],
    }),

    getMediaLibrary: builder.query({
      query: () => "/video-projects/media/library",
      providesTags: ["MEDIA_LIBRARY"],
    }),

    importMediaFromUrl: builder.mutation({
      query: (body) => ({
        url: "/video-projects/media/import-url",
        method: "POST",
        body,
      }),
      invalidatesTags: ["MEDIA_LIBRARY"],
    }),

    generateAiImage: builder.mutation({
      query: (body) => ({
        url: "/video-projects/media/generate-ai",
        method: "POST",
        body,
      }),
      invalidatesTags: ["MEDIA_LIBRARY"],
    }),

    createBackdrop: builder.mutation({
      query: (body) => ({
        url: "/video-projects/media/create-backdrop",
        method: "POST",
        body,
      }),
      invalidatesTags: ["MEDIA_LIBRARY"],
    }),

    uploadBannerMedia: builder.mutation({
      query: (formData) => ({
        url: "/video-projects/media/banner/upload",
        method: "POST",
        body: formData,
      }),
      invalidatesTags: [{ type: "VideoProjects", id: "BANNERS" }],
    }),

    uploadLogoMedia: builder.mutation({
      query: (formData) => ({
        url: "/video-projects/media/logo/upload",
        method: "POST",
        body: formData,
      }),
      invalidatesTags: [{ type: "VideoProjects", id: "LOGOS" }],
    }),

    getBannerLibrary: builder.query({
      query: () => "/video-projects/media/banners",
      providesTags: [{ type: "VideoProjects", id: "BANNERS" }],
    }),

    getLogoLibrary: builder.query({
      query: () => "/video-projects/media/logos",
      providesTags: [{ type: "VideoProjects", id: "LOGOS" }],
    }),
  }),
});

export const {
  useGetVideoProjectsQuery,
  useGetVideoProjectByIdQuery,
  useCreateVideoProjectMutation,
  useGenerateScenesMutation,
  useUpdateSceneMutation,
  useReorderScenesMutation,
  useLazySearchMediaQuery,
  useSelectSceneMediaMutation,
  useGenerateVoiceMutation,
  useRenderVideoMutation,
  useGetRenderJobQuery,
  useGetMusicTracksQuery,
  useUploadMusicTrackMutation,
  useUpdateVideoProjectMutation,
  useUploadLocalMediaMutation,
  useUploadBannerMediaMutation,
  useUploadLogoMediaMutation,
  useGetBannerLibraryQuery,
  useGetLogoLibraryQuery,
  useGetMediaLibraryQuery,
  useLazyGetMediaLibraryQuery,
  useImportMediaFromUrlMutation,
  useGenerateAiImageMutation,
  useCreateBackdropMutation,
} = videoStudioApi;

