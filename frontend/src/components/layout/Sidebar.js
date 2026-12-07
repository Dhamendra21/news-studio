"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectSidebarCollapsed,
  selectMobileOpen,
  toggleSidebar,
  setMobileOpen,
} from "@/store/slices/uiSlice";
import { selectCurrentUser, selectUserRole } from "@/store/slices/authSlice";
import {
  LayoutDashboard,
  Compass,
  CalendarDays,
  Sparkles,
  Video,
  FolderOpen,
  CheckCircle2,
  TrendingUp,
  FileSpreadsheet,
  Users,
  Settings,
  Newspaper,
  ChevronLeft,
  ChevronRight,
  Radio,
  Shield,
} from "lucide-react";

export const navigationItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard, minRole: "REPORTER_VIEWER" },
  { name: "News Intelligence", href: "/news-intelligence", icon: Compass, minRole: "REPORTER_VIEWER" },
  { name: "Content Calendar", href: "/calendar", icon: CalendarDays, minRole: "REPORTER_VIEWER" },
  { name: "AI Content Studio", href: "/studio", icon: Sparkles, minRole: "REPORTER_VIEWER" },
  { name: "Video Production", href: "/video-studio", icon: Video, minRole: "EDITOR_MANAGER" },
  { name: "Newspaper Studio", href: "/newspaper", icon: Newspaper, minRole: "EDITOR_MANAGER" },
  { name: "Media Library", href: "/media-library", icon: FolderOpen, minRole: "REPORTER_VIEWER" },
  { name: "Editorial Approval", href: "/approvals", icon: CheckCircle2, minRole: "EDITOR_MANAGER" },
  { name: "Growth Analytics", href: "/analytics", icon: TrendingUp, minRole: "EDITOR_MANAGER" },
  { name: "AI Growth Reports", href: "/growth-reports", icon: FileSpreadsheet, minRole: "SUPER_ADMIN" },
  { name: "Team Management", href: "/team", icon: Users, minRole: "SUPER_ADMIN" },
  { name: "Settings", href: "/settings", icon: Settings, minRole: "SUPER_ADMIN" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector(selectSidebarCollapsed);
  const mobileOpen = useAppSelector(selectMobileOpen);
  const currentUser = useAppSelector(selectCurrentUser);
  const userRole = useAppSelector(selectUserRole) || "SUPER_ADMIN"; // Defaults to full access during initial boot

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#202124] border-r border-[#3B3B3F] text-[#F7F4EF] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-18 px-4 border-b border-[#3B3B3F]">
        <Link href="/" className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF5A36] to-[#E44825] flex items-center justify-center flex-shrink-0 shadow-lg shadow-[#FF5A36]/20">
            <Radio className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-heading font-extrabold text-base tracking-tight text-[#F7F4EF] leading-none">
                AI NEWSROOM
              </span>
              <span className="text-[10px] font-semibold text-[#FF5A36] tracking-widest uppercase mt-0.5">
                Growth OS
              </span>
            </div>
          )}
        </Link>
        <button
          onClick={() => dispatch(toggleSidebar())}
          className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-white/5 transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navigationItems.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => dispatch(setMobileOpen(false))}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                isActive
                  ? "bg-[#292A2E] text-[#FF5A36] border border-[#FF5A36]/30 shadow-sm"
                  : "text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-white/5"
              }`}
              title={collapsed ? item.name : undefined}
            >
              <Icon
                className={`w-5 h-5 flex-shrink-0 transition-colors ${
                  isActive ? "text-[#FF5A36]" : "text-[#AAA5A0] group-hover:text-[#F7F4EF]"
                }`}
              />
              {!collapsed && <span className="truncate">{item.name}</span>}
              {!collapsed && isActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#FF5A36]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Status Footer */}
      <div className="p-3 border-t border-[#3B3B3F] space-y-2">
        <div className="flex items-center gap-3 p-2 rounded-xl bg-white/[0.03]">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#292A2E] to-[#3B3B3F] flex items-center justify-center text-xs font-bold text-[#FF5A36] border border-white/10 flex-shrink-0">
            {currentUser?.name?.slice(0, 2).toUpperCase() || "ED"}
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-[#F7F4EF] truncate">
                {currentUser?.name || "Editorial Desk"}
              </span>
              <span className="text-[10px] text-[#AAA5A0] truncate flex items-center gap-1">
                <Shield className="w-2.5 h-2.5 text-[#FF5A36]" />
                {userRole}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden md:block fixed inset-y-0 left-0 z-30 transition-all duration-200 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => dispatch(setMobileOpen(false))}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 md:hidden transform transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
