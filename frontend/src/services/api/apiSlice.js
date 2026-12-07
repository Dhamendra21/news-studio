import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    credentials: "include", // Sends and receives HTTP-only cookies
    prepareHeaders: (headers) => {
      headers.set("Content-Type", "application/json");
      return headers;
    },
  }),
  tagTypes: [
    "Auth",
    "User",
    "Article",
    "Source",
    "YouTubeDashboard",
    "YouTubeAnalytics",
    "YouTubeReports",
    "CollectorLogs",
    "Scheduler",
    "ResearchTopics",
    "ContentBriefs",
    "ContentPackages",
    "EditorialApprovals",
    "VideoProjects",
    "RenderJobs",
    "MEDIA_LIBRARY",
    "AuditLog",
    "NewspaperEdition",
    "NewspaperPage",
    "NewspaperTemplate",
  ],
  endpoints: () => ({}),
});

