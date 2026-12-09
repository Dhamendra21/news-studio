import { apiSlice } from "../apiSlice";

export const articlesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getArticles: builder.query({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();
        if (params.page) searchParams.set("page", params.page);
        if (params.limit) searchParams.set("limit", params.limit);
        if (params.category && params.category !== "ALL") searchParams.set("category", params.category);
        if (params.language) searchParams.set("language", params.language);
        if (params.status) searchParams.set("status", params.status);
        if (params.search) searchParams.set("q", params.search);

        const qs = searchParams.toString();
        return `/articles${qs ? `?${qs}` : ""}`;
      },
      providesTags: (result) =>
        result?.articles
          ? [
              ...result.articles.map(({ _id }) => ({ type: "Article", id: _id })),
              { type: "Article", id: "LIST" },
            ]
          : [{ type: "Article", id: "LIST" }],
      transformResponse: (response) => ({
        articles: Array.isArray(response?.data) ? response.data : response?.data?.articles || [],
        pagination: response?.pagination || response?.data?.pagination || {},
      }),
    }),

    getArticleById: builder.query({
      query: (id) => `/articles/${id}`,
      providesTags: (result, error, id) => [{ type: "Article", id }],
      transformResponse: (response) => response?.data?.article || null,
    }),

    updateArticleStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/articles/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Article", id },
        { type: "Article", id: "LIST" },
      ],
    }),

    summarizeArticle: builder.mutation({
      query: ({ articleId, regenerate = false }) => ({
        url: `/ai/articles/${articleId}/summarize`,
        method: "POST",
        body: { regenerate },
      }),
      invalidatesTags: (result, error, { articleId }) => [
        { type: "Article", id: articleId },
      ],
    }),

    cleanupOldArticles: builder.mutation({
      query: ({ maxAgeHours = 48, dryRun = false } = {}) => ({
        url: "/articles/cleanup",
        method: "POST",
        body: { maxAgeHours, dryRun },
      }),
      invalidatesTags: (result, error, { dryRun } = {}) =>
        dryRun
          ? []
          : [
              { type: "Article", id: "LIST" },
              { type: "ResearchTopics", id: "LIST" },
            ],
    }),
  }),
});

export const {
  useGetArticlesQuery,
  useGetArticleByIdQuery,
  useUpdateArticleStatusMutation,
  useSummarizeArticleMutation,
  useCleanupOldArticlesMutation,
} = articlesApi;
