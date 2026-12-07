import { apiSlice } from "../apiSlice";

export const contentEngineApi = apiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    // Research Topics
    getResearchTopics: builder.query({
      query: ({ page = 1, limit = 20, status, search } = {}) => {
        const params = new URLSearchParams();
        if (page) params.append("page", page);
        if (limit) params.append("limit", limit);
        if (status) params.append("status", status);
        if (search) params.append("search", search);
        return `/research/topics?${params.toString()}`;
      },
      providesTags: ["ResearchTopics"],
    }),

    getResearchTopicReport: builder.query({
      query: (id) => `/research/topics/${id}/report`,
      providesTags: (result, error, id) => [{ type: "ResearchTopics", id }],
    }),

    discoverResearchTopics: builder.mutation({
      query: (body = {}) => ({
        url: "/research/topics/discover",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ResearchTopics"],
    }),

    // Content Briefs
    createContentBrief: builder.mutation({
      query: (body) => ({
        url: "/content-briefs",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ContentBriefs"],
    }),

    getContentBriefs: builder.query({
      query: ({ page = 1, limit = 20, topicId } = {}) => {
        const params = new URLSearchParams();
        if (page) params.append("page", page);
        if (limit) params.append("limit", limit);
        if (topicId) params.append("topicId", topicId);
        return `/content-briefs?${params.toString()}`;
      },
      providesTags: ["ContentBriefs"],
    }),

    getContentBriefById: builder.query({
      query: (id) => `/content-briefs/${id}`,
      providesTags: (result, error, id) => [{ type: "ContentBriefs", id }],
    }),

    updateContentBrief: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/content-briefs/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "ContentBriefs", id },
        "ContentBriefs",
      ],
    }),

    // Content Packages
    generateContentPackage: builder.mutation({
      query: (body) => ({
        url: "/content-packages/generate",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ContentPackages"],
    }),

    getJobStatus: builder.query({
      query: (jobId) => `/content-packages/jobs/${jobId}`,
    }),

    getContentPackages: builder.query({
      query: ({ page = 1, limit = 20, status, format, language, search, topicId } = {}) => {
        const params = new URLSearchParams();
        if (page) params.append("page", page);
        if (limit) params.append("limit", limit);
        if (status) params.append("status", status);
        if (format) params.append("format", format);
        if (language) params.append("language", language);
        if (search) params.append("search", search);
        if (topicId) params.append("topicId", topicId);
        return `/content-packages?${params.toString()}`;
      },
      providesTags: ["ContentPackages"],
    }),

    getContentPackageById: builder.query({
      query: (id) => `/content-packages/${id}`,
      providesTags: (result, error, id) => [{ type: "ContentPackages", id }],
    }),

    updateContentPackage: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/content-packages/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "ContentPackages", id },
        "ContentPackages",
      ],
    }),

    regeneratePackageScene: builder.mutation({
      query: ({ packageId, sceneNumber, instructions }) => ({
        url: `/content-packages/${packageId}/regenerate-scene`,
        method: "POST",
        body: { sceneNumber, instructions },
      }),
      invalidatesTags: (result, error, { packageId }) => [
        { type: "ContentPackages", id: packageId },
      ],
    }),

    restorePackageVersion: builder.mutation({
      query: ({ packageId, version }) => ({
        url: `/content-packages/${packageId}/restore-version`,
        method: "POST",
        body: { version },
      }),
      invalidatesTags: (result, error, { packageId }) => [
        { type: "ContentPackages", id: packageId },
      ],
    }),

    // Editorial Approvals
    getPendingApprovals: builder.query({
      query: ({ page = 1, limit = 20 } = {}) => {
        const params = new URLSearchParams();
        if (page) params.append("page", page);
        if (limit) params.append("limit", limit);
        return `/editorial-approvals?${params.toString()}`;
      },
      providesTags: ["EditorialApprovals", "ContentPackages"],
    }),

    submitForApproval: builder.mutation({
      query: (id) => ({
        url: `/editorial-approvals/${id}/submit`,
        method: "POST",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "ContentPackages", id },
        "EditorialApprovals",
      ],
    }),

    approvePackage: builder.mutation({
      query: ({ id, comments }) => ({
        url: `/editorial-approvals/${id}/approve`,
        method: "POST",
        body: { comments },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "ContentPackages", id },
        "EditorialApprovals",
      ],
    }),

    requestChangesOnPackage: builder.mutation({
      query: ({ id, comments }) => ({
        url: `/editorial-approvals/${id}/request-changes`,
        method: "POST",
        body: { comments },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "ContentPackages", id },
        "EditorialApprovals",
      ],
    }),

    rejectPackage: builder.mutation({
      query: ({ id, comments }) => ({
        url: `/editorial-approvals/${id}/reject`,
        method: "POST",
        body: { comments },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "ContentPackages", id },
        "EditorialApprovals",
      ],
    }),
  }),
});

export const {
  useGetResearchTopicsQuery,
  useGetResearchTopicReportQuery,
  useDiscoverResearchTopicsMutation,
  useCreateContentBriefMutation,
  useGetContentBriefsQuery,
  useGetContentBriefByIdQuery,
  useUpdateContentBriefMutation,
  useGenerateContentPackageMutation,
  useGetJobStatusQuery,
  useGetContentPackagesQuery,
  useGetContentPackageByIdQuery,
  useUpdateContentPackageMutation,
  useRegeneratePackageSceneMutation,
  useRestorePackageVersionMutation,
  useGetPendingApprovalsQuery,
  useSubmitForApprovalMutation,
  useApprovePackageMutation,
  useRequestChangesOnPackageMutation,
  useRejectPackageMutation,
} = contentEngineApi;

