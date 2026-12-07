"use client";

import React, { useState } from "react";
import {
  UserPlus,
  UserMinus,
  Users,
  TrendingUp,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function SubscriberGrowthSection({ overview, comparison, dailyData = [] }) {
  const current = overview || {};
  const gained = current.subscribersGained || 0;
  const lost = current.subscribersLost || 0;
  const net = current.netSubscribers || gained - lost;

  const chartData = (dailyData || [])
    .filter((d) => d.hasData !== false && d.metrics)
    .map((d) => ({
      date: d.date ? d.date.slice(5) : "",
      gained: d.metrics?.subscribersGained || 0,
      lost: d.metrics?.subscribersLost || 0,
      net:
        d.metrics?.netSubscribers ??
        (d.metrics?.subscribersGained || 0) - (d.metrics?.subscribersLost || 0),
    }));

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-[#FF5A36]" />
            <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
              Section H — Subscriber Acquisition & Churn Dynamics
            </h2>
          </div>
          <p className="text-[11px] text-[#AAA5A0]">
            Detailed tracking of new subscriber conversions vs channel unsubscribes
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0] mb-1">
            <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Subscribers Gained</span>
          </div>
          <div className="font-heading font-extrabold text-2xl text-emerald-400">
            +{gained.toLocaleString()}
          </div>
          <p className="text-[10px] text-[#AAA5A0] mt-1">
            New viewers converted into loyal channel subscribers
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0] mb-1">
            <UserMinus className="w-3.5 h-3.5 text-red-400" />
            <span>Subscribers Lost</span>
          </div>
          <div className="font-heading font-extrabold text-2xl text-red-400">
            -{lost.toLocaleString()}
          </div>
          <p className="text-[10px] text-[#AAA5A0] mt-1">
            Audience churn and subscription cancellations
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <div className="flex items-center gap-2 text-xs text-[#AAA5A0] mb-1">
            <Users className="w-3.5 h-3.5 text-[#FF5A36]" />
            <span>Net Subscriber Change</span>
          </div>
          <div
            className={`font-heading font-extrabold text-2xl ${
              net >= 0 ? "text-[#F7F4EF]" : "text-red-400"
            }`}
          >
            {net > 0 ? "+" : ""}
            {net.toLocaleString()}
          </div>
          <p className="text-[10px] text-[#AAA5A0] mt-1">
            Overall net audience growth across reporting window
          </p>
        </div>
      </div>

      {/* Daily Subscriber Acquisition Chart */}
      {chartData.length > 0 ? (
        <div className="p-4 rounded-xl bg-[#171719] border border-[#3B3B3F]">
          <h4 className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wide mb-3">
            Daily Net Subscriber Velocity
          </h4>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
                <Bar dataKey="net" name="Net Subscribers" fill="#FF5A36" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center border border-dashed border-[#3B3B3F] rounded-xl text-xs text-[#AAA5A0]">
          <AlertCircle className="w-6 h-6 mx-auto mb-1 opacity-50" />
          No daily subscriber milestones logged in this window.
        </div>
      )}
    </div>
  );
}

