"use client";

import { usePathname } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setMobileOpen,
  selectGlobalSearch,
  setGlobalSearch,
  toggleTheme,
  selectTheme,
} from "@/store/slices/uiSlice";
import { selectCurrentUser, logoutUser } from "@/store/slices/authSlice";
import { useLogoutMutation } from "@/services/api/endpoints/authApi";
import {
  Menu,
  Search,
  Bell,
  Plus,
  Moon,
  Sun,
  LogOut,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { navigationItems } from "./Sidebar";

export default function Topbar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const search = useAppSelector(selectGlobalSearch);
  const theme = useAppSelector(selectTheme);
  const currentUser = useAppSelector(selectCurrentUser);
  const [logoutTrigger] = useLogoutMutation();

  const currentItem = navigationItems.find((item) => item.href === pathname) || {
    name: "Dashboard",
  };

  const todayFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const handleLogout = async () => {
    try {
      await logoutTrigger().unwrap();
    } catch (e) {
      console.warn("Logout request failed:", e);
    } finally {
      dispatch(logoutUser());
    }
  };

  return (
    <header className="sticky top-0 z-20 h-18 bg-[#202124]/90 backdrop-blur-md border-b border-[#3B3B3F] px-4 md:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile trigger & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => dispatch(setMobileOpen(true))}
          className="md:hidden p-2 rounded-xl text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-white/5"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0]">
            <span>Newsroom</span>
            <span>/</span>
            <span className="text-[#F7F4EF] font-medium">{currentItem.name}</span>
          </div>
          <h1 className="font-heading font-bold text-lg text-[#F7F4EF] truncate">
            {currentItem.name}
          </h1>
        </div>
      </div>

      {/* Center: Global Search Bar */}
      <div className="hidden lg:flex items-center flex-1 max-w-md mx-4">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[#AAA5A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search news intelligence, scripts, media or topics..."
            value={search}
            onChange={(e) => dispatch(setGlobalSearch(e.target.value))}
            className="w-full h-10 pl-10 pr-4 bg-[#292A2E] border border-[#3B3B3F] rounded-xl text-xs text-[#F7F4EF] placeholder:text-[#AAA5A0] focus:outline-none focus:border-[#FF5A36]/60 transition-colors"
          />
          <kbd className="hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#AAA5A0] bg-white/5 border border-[#3B3B3F] px-1.5 py-0.5 rounded">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: Date, Theme Switcher, Quick Actions */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs text-[#AAA5A0]">
          <Calendar className="w-3.5 h-3.5 text-[#FF5A36]" />
          <span>{todayFormatted}</span>
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={() => dispatch(toggleTheme())}
          className="p-2 rounded-xl text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-white/5 transition-colors"
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          {theme === "dark" ? <Sun className="w-4 h-4 text-[#FF5A36]" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <button
          className="relative p-2 rounded-xl text-[#AAA5A0] hover:text-[#F7F4EF] hover:bg-white/5 transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF5A36] ring-2 ring-[#202124]" />
        </button>

        {/* Create Story Button */}
        <Link
          href="/studio"
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF5A36] to-[#E44825] text-white font-semibold text-xs tracking-tight shadow-md shadow-[#FF5A36]/20 hover:brightness-105 active:scale-[0.98] transition-all"
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          <span className="hidden sm:inline">Create Story</span>
        </Link>

        {/* User Account / Logout */}
        {currentUser ? (
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl text-[#AAA5A0] hover:text-rose-400 hover:bg-white/5 transition-colors"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        ) : (
          <Link
            href="/login"
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#F7F4EF] border border-[#3B3B3F] transition-colors"
          >
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}
