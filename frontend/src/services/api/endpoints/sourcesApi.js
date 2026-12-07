import { apiSlice } from "../apiSlice";

export const sourcesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSources: builder.query({
      query: () => "/sources",
      providesTags: ["Source"],
      transformResponse: (response) => response?.data?.sources || [],
    }),
    createSource: builder.mutation({
      query: (data) => ({
        url: "/sources",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Source"],
    }),
    updateSourceStatus: builder.mutation({
      query: ({ id, isActive }) => ({
        url: `/sources/${id}/status`,
        method: "PATCH",
        body: { isActive },
      }),
      invalidatesTags: ["Source"],
    }),
  }),
});

export const {
  useGetSourcesQuery,
  useCreateSourceMutation,
  useUpdateSourceStatusMutation,
} = sourcesApi;
