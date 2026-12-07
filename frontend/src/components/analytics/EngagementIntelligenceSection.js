"use client";

import React, { useState } from "react";
import {
  Flame,
  ThumbsUp,
  MessageSquare,
  Share2,
  Percent,
  HelpCircle,
  Video,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function EngagementIntelligenceSection({
  overview,
  categoryData = [],
  topVideos = [],
}) {
  const current = overview || {};
  const totalViews = current.views || 0;
  const totalLikes = current.likes || 0;
  const totalComments = current.comments || 0;
  const totalShares = current.shares || 0;
  const totalEngagements = totalLikes + totalComments + totalShares;

  // Formula: (Total Interactions / Total Views) * 100
  const engagementRate =
    totalViews > 0
      ? Number(((totalEngagements / totalViews) * 100).toFixed(2))
      : 0;

  // Category breakdown chart data
  const catChartData = (categoryData || []).map((cat) => ({
    name: cat.categoryName || `Category ${cat.categoryId || "Wire"}`,
    views: cat.views || 0,
    likes: cat.likes || 0,
  }));

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Flame className="w-4 h-4 text-[#FF5A36]" />
            <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
              Section G — Audience Engagement & Category Dynamics
            </h2>
          </div>
          <p className="text-[11px] text-[#AAA5A0]">
            Viewer reactions, feedback distribution, and performance grouped by news beat
          </p>
        </div>

        {/* Engagement Rate Pill with Tooltip explanation */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#171719] border border-[#3B3B3F] text-xs">
          <Percent className="w-3.5 h-3.5 text-[#FF5A36]" />
          <span className="text-[#AAA5A0]">Channel Engagement Rate:</span>
          <strong className="text-[#F7F4EF]">{engagementRate}%</strong>
          <span
            title="Formula: (Likes + Comments + Shares) / Total Views * 100"
            className="cursor-help"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#AAA5A0] hover:text-[#F7F4EF]" />
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0] mb-1">
            <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Positive Likes</span>
          </div>
          <div className="font-heading font-extrabold text-xl text-[#F7F4EF]">
            {totalLikes.toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0] mb-1">
            <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
            <span>Discussion Comments</span>
          </div>
          <div className="font-heading font-extrabold text-xl text-[#F7F4EF]">
            {totalComments.toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0] mb-1">
            <Share2 className="w-3.5 h-3.5 text-purple-400" />
            <span>Direct Shares</span>
          </div>
          <div className="font-heading font-extrabold text-xl text-[#F7F4EF]">
            {totalShares.toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0] mb-1">
            <Percent className="w-3.5 h-3.5 text-[#FF5A36]" />
            <span>Interactions per 1k Views</span>
          </div>
          <div className="font-heading font-extrabold text-xl text-[#F7F4EF]">
            {totalViews > 0
              ? Math.round((totalEngagements / totalViews) * 1000)
              : 0}
          </div>
        </div>
      </div>

      {/* Category Performance Bar Chart */}
      {catChartData.length > 0 && (
        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <h4 className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wide mb-3">
            Performance by Video Category
          </h4>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#AAA5A0" fontSize={11} tickLine={false} />
                <YAxis stroke="#AAA5A0" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#292A2E",
                    borderColor: "#3B3B3F",
                    borderRadius: "8px",
                    color: "#F7F4EF",
                  }}
                />
                <Bar dataKey="views" name="Category Views" fill="#FF5A36" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

