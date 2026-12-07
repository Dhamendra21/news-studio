"use client";

import React, { useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, Clock, Eye, AlertCircle, Users, ThumbsUp } from "lucide-react";

export default function PerformanceTrendsSection({ dailyData = [] }) {
  const [activeTab, setActiveTab] = useState("views"); // 'views' | 'subscribers' | 'watchTime' | 'engagement'

  const chartData = (dailyData || [])
    .filter((d) => d.hasData !== false && d.metrics)
    .map((d) => {
      const views = d.metrics?.views || 0;
      const netSubs =
        d.metrics?.netSubscribers ??
        (d.metrics?.subscribersGained || 0) - (d.metrics?.subscribersLost || 0);
      const watchHours = Math.round(((d.metrics?.estimatedMinutesWatched || 0) / 60) * 10) / 10;
      const engagement = (d.metrics?.likes || 0) + (d.metrics?.comments || 0) + (d.metrics?.shares || 0);

      return {
        date: d.date ? d.date.slice(5) : "",
        views,
        subscribers: netSubs,
        watchHours,
        engagement,
      };
    });

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
            Section B — Channel Performance Trajectory & Daily Trends
          </h2>
          <p className="text-[11px] text-[#AAA5A0]">
            Time-series telemetry recorded by YouTube Analytics API
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#171719] p-1 rounded-lg border border-[#3B3B3F] flex-wrap">
          <button
            onClick={() => setActiveTab("views")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
              activeTab === "views"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Daily Views
          </button>
          <button
            onClick={() => setActiveTab("subscribers")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
              activeTab === "subscribers"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Net Subscribers
          </button>
          <button
            onClick={() => setActiveTab("watchTime")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
              activeTab === "watchTime"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Watch Time (hrs)
          </button>
          <button
            onClick={() => setActiveTab("engagement")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
              activeTab === "engagement"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Daily Engagement
          </button>
        </div>
      </div>

      {chartData.length > 0 ? (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="analyticsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF5A36" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#FF5A36" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#AAA5A0" fontSize={11} tickLine={false} />
              <YAxis stroke="#AAA5A0" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#292A2E",
                  borderColor: "#3B3B3F",
                  borderRadius: "8px",
                  color: "#F7F4EF",
                }}
              />
              <Area
                type="monotone"
                dataKey={
                  activeTab === "views"
                    ? "views"
                    : activeTab === "subscribers"
                    ? "subscribers"
                    : activeTab === "watchTime"
                    ? "watchHours"
                    : "engagement"
                }
                name={
                  activeTab === "views"
                    ? "Views"
                    : activeTab === "subscribers"
                    ? "Subscribers"
                    : activeTab === "watchTime"
                    ? "Watch Time (Hours)"
                    : "Total Actions (Likes+Comments+Shares)"
                }
                stroke="#FF5A36"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#analyticsGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="py-12 text-center border border-dashed border-[#3B3B3F] rounded-xl">
          <AlertCircle className="w-8 h-8 text-[#AAA5A0] mx-auto mb-2" />
          <p className="text-xs font-semibold text-[#F7F4EF]">
            No Daily Analytics Recorded
          </p>
          <p className="text-[11px] text-[#AAA5A0] mt-0.5">
            Daily trajectory charts populate as synchronized YouTube metrics accumulate in MongoDB.
          </p>
        </div>
      )}
    </div>
  );
}

