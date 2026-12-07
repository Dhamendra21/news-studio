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
import { TrendingUp, Clock, Eye, AlertCircle, Users } from "lucide-react";

export default function ChannelPerformanceSection({ dailyAnalytics, retentionData }) {
  const [metricTab, setMetricTab] = useState("views"); // 'views' | 'subscribers' | 'watchTime'

  const rawDaily = dailyAnalytics || [];
  const chartData = rawDaily
    .filter((d) => d.hasData !== false && d.metrics)
    .map((d) => ({
      date: d.date ? d.date.slice(5) : "",
      views: d.metrics?.views || 0,
      subscribers:
        d.metrics?.netSubscribers ||
        (d.metrics?.subscribersGained || 0) - (d.metrics?.subscribersLost || 0),
      watchHours: Math.round(((d.metrics?.estimatedMinutesWatched || 0) / 60) * 10) / 10,
    }));

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-[#3B3B3F]">
        <div>
          <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
            Section B — Channel Performance Trajectory
          </h2>
          <p className="text-[11px] text-[#AAA5A0]">
            Continuous daily trends recorded by YouTube synchronizer
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#171719] p-1 rounded-lg border border-[#3B3B3F]">
          <button
            onClick={() => setMetricTab("views")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
              metricTab === "views"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Daily Views
          </button>
          <button
            onClick={() => setMetricTab("subscribers")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
              metricTab === "subscribers"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Subscribers
          </button>
          <button
            onClick={() => setMetricTab("watchTime")}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
              metricTab === "watchTime"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Watch Time (hrs)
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
                <linearGradient id="metricGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF5A36" stopOpacity={0.3} />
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
                  metricTab === "views"
                    ? "views"
                    : metricTab === "subscribers"
                    ? "subscribers"
                    : "watchHours"
                }
                name={
                  metricTab === "views"
                    ? "Views"
                    : metricTab === "subscribers"
                    ? "Net Subscribers"
                    : "Watch Time (Hours)"
                }
                stroke="#FF5A36"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#metricGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="py-12 text-center border border-dashed border-[#3B3B3F] rounded-xl">
          <AlertCircle className="w-8 h-8 text-[#AAA5A0] mx-auto mb-2" />
          <p className="text-xs font-semibold text-[#F7F4EF]">
            No Daily Analytics Points Recorded
          </p>
          <p className="text-[11px] text-[#AAA5A0] mt-0.5">
            Daily telemetry begins recording as YouTube sync jobs execute.
          </p>
        </div>
      )}
    </div>
  );
}

