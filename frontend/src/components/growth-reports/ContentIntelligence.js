"use client";

import React, { useState } from "react";
import {
  Play,
  Eye,
  Clock,
  ThumbsUp,
  MessageSquare,
  ArrowUpDown,
  ExternalLink,
} from "lucide-react";

export default function ContentIntelligence({ topVideos = [] }) {
  const [sortBy, setSortBy] = useState("views"); // 'views' | 'watchTime' | 'likes'

  // Map performance fields correctly from backend pipeline
  const normalizedVideos = (topVideos || []).map((vid) => {
    const perf = vid.performance || {};
    const views = perf.views ?? vid.views ?? 0;
    const watchMinutes = perf.watchTimeMinutes ?? vid.watchTimeMinutes ?? (vid.watchTimeHours ? vid.watchTimeHours * 60 : 0);
    const watchTimeHours = Math.round((watchMinutes / 60) * 10) / 10;
    const likes = perf.likes ?? vid.likes ?? 0;
    const thumbnail =
      vid.thumbnail ||
      vid.thumbnailUrl ||
      (vid.videoId ? `https://i.ytimg.com/vi/${vid.videoId}/hqdefault.jpg` : null);

    return {
      ...vid,
      views,
      watchTimeHours,
      likes,
      thumbnail,
    };
  });

  const videos = [...normalizedVideos].sort((a, b) => {
    if (sortBy === "views") return b.views - a.views;
    if (sortBy === "watchTime") return b.watchTimeHours - a.watchTimeHours;
    if (sortBy === "likes") return b.likes - a.likes;
    return 0;
  });

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
            Section D — Content Intelligence & Top Performing Assets
          </h2>
          <p className="text-[11px] text-[#AAA5A0]">
            Audience response, watch time retention, and engagement by video asset
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#171719] p-1 rounded-lg border border-[#3B3B3F]">
          <span className="text-[10px] text-[#AAA5A0] px-2 font-semibold">
            Sort by:
          </span>
          <button
            onClick={() => setSortBy("views")}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
              sortBy === "views"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Views
          </button>
          <button
            onClick={() => setSortBy("watchTime")}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
              sortBy === "watchTime"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Watch Time
          </button>
          <button
            onClick={() => setSortBy("likes")}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
              sortBy === "likes"
                ? "bg-[#FF5A36] text-white"
                : "text-[#AAA5A0] hover:text-[#F7F4EF]"
            }`}
          >
            Likes
          </button>
        </div>
      </div>

      {videos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((vid) => (
            <div
              key={vid.videoId || vid._id || vid.id}
              className="bg-[#171719] border border-[#3B3B3F] hover:border-[#FF5A36]/40 rounded-xl overflow-hidden transition-all flex flex-col justify-between"
            >
              <div>
                {/* Thumbnail Header */}
                <div className="relative aspect-video bg-[#292A2E] overflow-hidden">
                  {vid.thumbnail ? (
                    <img
                      src={vid.thumbnail}
                      alt={vid.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#AAA5A0]">
                      <Play className="w-8 h-8 opacity-40" />
                    </div>
                  )}

                  {vid.duration && (
                    <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[10px] font-mono px-1.5 py-0.5 rounded">
                      {vid.duration}
                    </span>
                  )}
                </div>

                <div className="p-4">
                  <h4 className="font-heading font-bold text-xs text-[#F7F4EF] line-clamp-2 leading-snug mb-2">
                    {vid.title}
                  </h4>
                  <p className="text-[10px] text-[#AAA5A0]">
                    Published:{" "}
                    {vid.publishedAt
                      ? new Date(vid.publishedAt).toLocaleDateString()
                      : "Recent"}
                  </p>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="p-3 bg-[#202124] border-t border-[#3B3B3F] grid grid-cols-3 gap-1 text-center text-[10px]">
                <div>
                  <span className="block text-[#AAA5A0]">Views</span>
                  <span className="font-bold text-[#F7F4EF]">
                    {(vid.views ?? 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[#AAA5A0]">Watch Time</span>
                  <span className="font-bold text-[#F7F4EF]">
                    {vid.watchTimeHours ?? 0} hrs
                  </span>
                </div>
                <div>
                  <span className="block text-[#AAA5A0]">Likes</span>
                  <span className="font-bold text-[#F7F4EF]">
                    {(vid.likes ?? 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center border border-dashed border-[#3B3B3F] rounded-xl text-xs text-[#AAA5A0]">
          <Play className="w-8 h-8 mx-auto mb-2 opacity-50" />
          No top-performing videos recorded in this period.
        </div>
      )}
    </div>
  );
}
