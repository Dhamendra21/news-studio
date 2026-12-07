"use client";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAppSelector } from "@/store/hooks";
import { selectSidebarCollapsed } from "@/store/slices/uiSlice";

export default function AppShell({ children }) {
  const collapsed = useAppSelector(selectSidebarCollapsed);

  return (
    <div className="min-h-screen bg-[#171719] text-[#F7F4EF] flex transition-colors duration-200">
      <Sidebar />
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? "md:pl-20" : "md:pl-64"
        }`}
      >
        <Topbar />
        <main className="flex-1 p-4 md:p-6 max-w-full w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
