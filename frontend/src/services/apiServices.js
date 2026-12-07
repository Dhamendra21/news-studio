import apiClient from "./apiClient";

export const youtubeService = {
  getDashboard: (days = 30) => apiClient(`/youtube/dashboard?days=${days}`),
  getDailyReports: () => apiClient("/youtube/analytics/daily-reports"),
  getDailyReportById: (reportId) => apiClient(`/youtube/analytics/daily-reports/${reportId}`),
};

export const articlesService = {
  getArticles: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiClient(`/articles${query ? `?${query}` : ""}`);
  },
  getArticleById: (id) => apiClient(`/articles/${id}`),
};

export const collectorService = {
  getLogs: () => apiClient("/collector/logs"),
  triggerCollect: (sourceId) => apiClient(`/collector/collect/${sourceId}`, { method: "POST" }),
  collectAll: () => apiClient("/collector/collect-all", { method: "POST" }),
};

export const sourcesService = {
  getSources: () => apiClient("/sources"),
  createSource: (data) => apiClient("/sources", { method: "POST", body: data }),
};

export const authService = {
  login: (credentials) => apiClient("/auth/login", { method: "POST", body: credentials }),
  register: (userData) => apiClient("/auth/register", { method: "POST", body: userData }),
  logout: () => apiClient("/auth/logout", { method: "POST" }),
  getMe: () => apiClient("/auth/me"),
};

