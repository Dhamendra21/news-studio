"use client";

import React from "react";
import {
  Eye,
  Clock,
  UserPlus,
  UserMinus,
  Users,
  ThumbsUp,
  MessageSquare,
  Share2,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";

export default function GrowthKpiGrid({ overview, comparison, periodDays = 30 }) {
  const current = overview || {};
  const comp = comparison || {};

  const kpis = [
    {
      id: "views",
      label: "Total Views",
      value: (current.views ?? 0).toLocaleString(),
      compKey: "views",
      icon: Eye,
      subtitle: `Past ${periodDays} days`,
    },
    {
      id: "watchTime",
      label: "Watch Time",
      value: `${Math.round((current.estimatedMinutesWatched ?? 0) / 60).toLocaleString()} hrs`,
      compKey: "estimatedMinutesWatched",
      icon: Clock,
      subtitle: `${(current.estimatedMinutesWatched ?? 0).toLocaleString()} mins`,
    },
    {
      id: "netSubscribers",
      label: "Net Subscribers",
      value: `${(current.netSubscribers ?? 0) > 0 ? "+" : ""}${(current.netSubscribers ?? 0).toLocaleString()}`,
      compKey: "netSubscribers",
      icon: Users,
      subtitle: "Audience growth",
    },
    {
      id: "subscribersGained",
      label: "Subscribers Gained",
      value: (current.subscribersGained ?? 0).toLocaleString(),
      compKey: "subscribersGained",
      icon: UserPlus,
      subtitle: "New channel converts",
    },
    {
      id: "subscribersLost",
      label: "Subscribers Lost",
      value: (current.subscribersLost ?? 0).toLocaleString(),
      compKey: "subscribersLost",
      icon: UserMinus,
      subtitle: "Unsubscribes",
    },
    {
      id: "likes",
      label: "Likes",
      value: (current.likes ?? 0).toLocaleString(),
      compKey: "likes",
      icon: ThumbsUp,
      subtitle: "Audience approval",
    },
    {
      id: "comments",
      label: "Comments",
      value: (current.comments ?? 0).toLocaleString(),
      compKey: "comments",
      icon: MessageSquare,
      subtitle: "Discussions started",
    },
    {
      id: "shares",
      label: "Shares",
      value: (current.shares ?? 0).toLocaleString(),
      compKey: "shares",
      icon: Share2,
      subtitle: "Viral distribution",
    },
  ];

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-heading font-extrabold text-base text-[#F7F4EF]">
            Verified Channel Key Performance Indicators
          </h3>
          <p className="text-xs text-[#AAA5A0]">
            Ground-truth telemetry directly calculated by backend YouTube services
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const compData = comp[kpi.compKey];
          const hasComparison =
            compData?.changePercent !== null && compData?.changePercent !== undefined;
          const changeVal = compData?.changePercent;
          const isPositive = changeVal > 0;
          const isNegative = changeVal < 0;

          return (
            <div
              key={kpi.id}
              className="p-4 rounded-xl bg-[#202124] border border-[#3B3B3F] hover:border-[#FF5A36]/40 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[#AAA5A0] line-clamp-1">
                  {kpi.label}
                </span>
                <div className="w-7 h-7 rounded-lg bg-[#292A2E] text-[#FF5A36] flex items-center justify-center flex-shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="my-1">
                <div className="font-heading font-black text-xl sm:text-2xl text-[#F7F4EF] tracking-tight">
                  {kpi.value}
                </div>
              </div>

              <div className="pt-2 border-t border-[#3B3B3F]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#AAA5A0] truncate">{kpi.subtitle}</span>

                {hasComparison ? (
                  <span
                    className={`inline-flex items-center gap-0.5 font-bold ${
                      isPositive
                        ? "text-emerald-400"
                        : isNegative
                        ? "text-red-400"
                        : "text-[#AAA5A0]"
                    }`}
                  >
                    {isPositive ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : isNegative ? (
                      <TrendingDown className="w-3 h-3" />
                    ) : (
                      <Minus className="w-3 h-3" />
                    )}
                    {isPositive ? "+" : ""}
                    {changeVal}%
                  </span>
                ) : (
                  <span className="text-[10px] text-[#AAA5A0] bg-[#292A2E] px-1.5 py-0.5 rounded">
                    Baseline unavail.
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

