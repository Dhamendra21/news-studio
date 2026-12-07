import { apiSlice } from "../apiSlice";

export const collectorApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCollectorLogs: builder.query({
      query: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return `/collector/logs${query ? `?${query}` : ""}`;
      },
      providesTags: ["CollectorLogs"],
      transformResponse: (response) => response?.data || { logs: [], pagination: {} },
    }),
    triggerCollectSingle: builder.mutation({
      query: (sourceId) => ({
        url: `/collector/sources/${sourceId}`,
        method: "POST",
      }),
      invalidatesTags: ["Article", "CollectorLogs", "Source"],
    }),
    runCollectorAll: builder.mutation({
      query: () => ({
        url: "/collector/run",
        method: "POST",
      }),
      invalidatesTags: ["Article", "CollectorLogs", "Source"],
    }),
  }),
});

export const {
  useGetCollectorLogsQuery,
  useTriggerCollectSingleMutation,
  useRunCollectorAllMutation,
} = collectorApi;
