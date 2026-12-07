import { apiSlice } from "../apiSlice";

export const schedulerApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSchedulerStatus: builder.query({
      query: () => "/scheduler/status",
      providesTags: ["Scheduler"],
      transformResponse: (response) => response?.data || null,
    }),
  }),
});

export const { useGetSchedulerStatusQuery } = schedulerApi;
