import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  sidebarCollapsed: false,
  mobileOpen: false,
  globalSearch: "",
  theme: "dark", // 'dark' | 'light'
  dashboardPeriod: "30",
};

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed: (state, action) => {
      state.sidebarCollapsed = action.payload;
    },
    setMobileOpen: (state, action) => {
      state.mobileOpen = action.payload;
    },
    setGlobalSearch: (state, action) => {
      state.globalSearch = action.payload;
    },
    setTheme: (state, action) => {
      state.theme = action.payload;
      if (typeof window !== "undefined") {
        localStorage.setItem("newsroom_theme", action.payload);
      }
    },
    toggleTheme: (state) => {
      const next = state.theme === "dark" ? "light" : "dark";
      state.theme = next;
      if (typeof window !== "undefined") {
        localStorage.setItem("newsroom_theme", next);
      }
    },
    setDashboardPeriod: (state, action) => {
      state.dashboardPeriod = action.payload;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarCollapsed,
  setMobileOpen,
  setGlobalSearch,
  setTheme,
  toggleTheme,
  setDashboardPeriod,
} = uiSlice.actions;

export const selectSidebarCollapsed = (state) => state.ui.sidebarCollapsed;
export const selectMobileOpen = (state) => state.ui.mobileOpen;
export const selectGlobalSearch = (state) => state.ui.globalSearch;
export const selectTheme = (state) => state.ui.theme;
export const selectDashboardPeriod = (state) => state.ui.dashboardPeriod;

export default uiSlice.reducer;

