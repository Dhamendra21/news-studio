import { apiSlice } from "../apiSlice";

export const auditApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAuditLogs: builder.query({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();
        if (params.page) searchParams.set("page", params.page);
        if (params.limit) searchParams.set("limit", params.limit);
        const qs = searchParams.toString();
        return `/audit${qs ? `?${qs}` : ""}`;
      },
      providesTags: ["AuditLog"],
      transformResponse: (response) => response?.data || { logs: [], pagination: {} },
    }),
  }),
});

export const { useGetAuditLogsQuery } = auditApi;

