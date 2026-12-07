import { apiSlice } from "../apiSlice";

export const newspaperApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Article Pool
    getArticlePool: builder.query({
      query: (params = {}) => ({
        url: "/newspaper/articles/pool",
        params,
      }),
      providesTags: ["Article"],
    }),

    // Editions
    getNewspaperEditions: builder.query({
      query: (params = {}) => ({
        url: "/newspaper/editions",
        params,
      }),
      providesTags: (result) =>
        result?.data?.editions
          ? [
              ...result.data.editions.map(({ _id }) => ({ type: "NewspaperEdition", id: _id })),
              { type: "NewspaperEdition", id: "LIST" },
            ]
          : [{ type: "NewspaperEdition", id: "LIST" }],
    }),

    getNewspaperEditionById: builder.query({
      query: (id) => `/newspaper/editions/${id}`,
      providesTags: (result, error, id) => [
        { type: "NewspaperEdition", id },
        { type: "NewspaperPage", id: `EDITION_${id}` },
      ],
    }),

    createNewspaperEdition: builder.mutation({
      query: (body) => ({
        url: "/newspaper/editions",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "NewspaperEdition", id: "LIST" }],
    }),

    updateNewspaperEdition: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/newspaper/editions/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "NewspaperEdition", id },
        { type: "NewspaperEdition", id: "LIST" },
      ],
    }),

    deleteNewspaperEdition: builder.mutation({
      query: (id) => ({
        url: `/newspaper/editions/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "NewspaperEdition", id: "LIST" }],
    }),

    // Pages
    addNewspaperPage: builder.mutation({
      query: ({ editionId, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages`,
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    deleteNewspaperPage: builder.mutation({
      query: ({ editionId, pageNumber }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    reorderNewspaperPages: builder.mutation({
      query: ({ editionId, pageOrder }) => ({
        url: `/newspaper/editions/${editionId}/pages/reorder`,
        method: "POST",
        body: { pageOrder },
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
      ],
    }),

    updateNewspaperPageSettings: builder.mutation({
      query: ({ editionId, pageNumber, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/settings`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    addNewspaperAdvertisement: builder.mutation({
      query: ({ editionId, pageNumber, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/advertisements`,
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    addNewspaperGraphicWidget: builder.mutation({
      query: ({ editionId, pageNumber, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/graphic-widgets`,
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    // Placements
    addArticleToNewspaperPage: builder.mutation({
      query: ({ editionId, pageNumber, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/placements`,
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    updateNewspaperPlacement: builder.mutation({
      query: ({ editionId, pageNumber, placementId, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/placements/${placementId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
      ],
    }),

    removeNewspaperPlacement: builder.mutation({
      query: ({ editionId, pageNumber, placementId }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/placements/${placementId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    moveNewspaperPlacement: builder.mutation({
      query: ({ editionId, pageNumber, placementId, targetPageNumber }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/placements/${placementId}/move`,
        method: "POST",
        body: { targetPageNumber },
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    // 12-Column Grid Auto-Layout mutations
    autoLayoutNewspaperPage: builder.mutation({
      query: ({ editionId, pageNumber, mode = "EDITORIAL_PRIORITY" }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/auto-layout`,
        method: "POST",
        body: { mode },
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    autoLayoutNewspaperEdition: builder.mutation({
      query: ({ editionId, mode = "EDITORIAL_PRIORITY" }) => ({
        url: `/newspaper/editions/${editionId}/auto-layout`,
        method: "POST",
        body: { mode },
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    // Templates & Blueprints
    getNewspaperTemplates: builder.query({
      query: (params) => ({
        url: "/newspaper/templates",
        params,
      }),
      providesTags: ["NewspaperTemplate"],
    }),

    getNewspaperTemplateById: builder.query({
      query: (templateId) => `/newspaper/templates/${templateId}`,
      providesTags: (result, error, templateId) => [{ type: "NewspaperTemplate", id: templateId }],
    }),

    createNewspaperTemplate: builder.mutation({
      query: (body) => ({
        url: "/newspaper/templates",
        method: "POST",
        body,
      }),
      invalidatesTags: ["NewspaperTemplate"],
    }),

    saveNewspaperPageAsTemplate: builder.mutation({
      query: ({ editionId, pageNumber, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/save-as-template`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["NewspaperTemplate"],
    }),

    applyNewspaperTemplateToPage: builder.mutation({
      query: ({ editionId, pageNumber, ...body }) => ({
        url: `/newspaper/editions/${editionId}/pages/${pageNumber}/apply-template`,
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
        { type: "NewspaperPage", id: `EDITION_${editionId}` },
      ],
    }),

    updateNewspaperMasthead: builder.mutation({
      query: ({ editionId, ...body }) => ({
        url: `/newspaper/editions/${editionId}/masthead`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { editionId }) => [
        { type: "NewspaperEdition", id: editionId },
      ],
    }),

    updateNewspaperEditionStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/newspaper/editions/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "NewspaperEdition", id },
        { type: "NewspaperEdition", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetArticlePoolQuery,
  useLazyGetArticlePoolQuery,
  useGetNewspaperEditionsQuery,
  useGetNewspaperEditionByIdQuery,
  useCreateNewspaperEditionMutation,
  useUpdateNewspaperEditionMutation,
  useDeleteNewspaperEditionMutation,
  useAddNewspaperPageMutation,
  useDeleteNewspaperPageMutation,
  useReorderNewspaperPagesMutation,
  useUpdateNewspaperPageSettingsMutation,
  useAddNewspaperAdvertisementMutation,
  useAddNewspaperGraphicWidgetMutation,
  useAddArticleToNewspaperPageMutation,
  useUpdateNewspaperPlacementMutation,
  useRemoveNewspaperPlacementMutation,
  useMoveNewspaperPlacementMutation,
  useAutoLayoutNewspaperPageMutation,
  useAutoLayoutNewspaperEditionMutation,
  useGetNewspaperTemplatesQuery,
  useGetNewspaperTemplateByIdQuery,
  useCreateNewspaperTemplateMutation,
  useSaveNewspaperPageAsTemplateMutation,
  useApplyNewspaperTemplateToPageMutation,
  useUpdateNewspaperMastheadMutation,
  useUpdateNewspaperEditionStatusMutation,
} = newspaperApi;
