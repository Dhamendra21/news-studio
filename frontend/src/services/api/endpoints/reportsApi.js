import { apiSlice } from "../apiSlice";

export const reportsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDailyReports: builder.query({
      query: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return `/youtube/analytics/daily-reports${query ? `?${query}` : ""}`;
      },
      providesTags: ["YouTubeReports"],
      transformResponse: (response) => response?.data || { reports: [], pagination: {} },
    }),
    getDailyReportById: builder.query({
      query: (reportId) => `/youtube/analytics/daily-reports/${reportId}`,
      providesTags: (result, error, id) => [{ type: "YouTubeReports", id }],
      transformResponse: (response) => response?.data?.report || null,
    }),
    generateDailyReport: builder.mutation({
      query: () => ({
        url: "/youtube/analytics/daily-report/generate",
        method: "POST",
      }),
      invalidatesTags: ["YouTubeReports"],
    }),
  }),
});

export const {
  useGetDailyReportsQuery,
  useGetDailyReportByIdQuery,
  useGenerateDailyReportMutation,
} = reportsApi;
