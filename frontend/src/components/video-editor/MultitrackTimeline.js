"use client";

import { useRef } from "react";
import {
  Video as VideoIcon,
  Mic,
  Music,
  Type,
  Scissors,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Trash2,
} from "lucide-react";

export default function MultitrackTimeline({
  scenes = [],
  selectedSceneIndex = 0,
  onSelectScene = () => {},
  currentTime = 0,
  totalDuration = 60,
  onSeek = () => {},
  zoom = 1,
  onZoomChange = () => {},
  onSplitClip = () => {},
  onDeleteClip = () => {},
  onTrimClip = () => {},
  selectedMusic = null,
  onOpenMusicTab = () => {},
}) {
  const containerRef = useRef(null);

  // Pixels per second based on zoom level
  const pps = 18 * zoom;

  const resolveThumbUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `http://localhost:5000${url.startsWith("/") ? "" : "/"}${url}`;
  };

  const handleTimelineClick = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left + containerRef.current.scrollLeft;
    const seekTime = Math.max(0, Math.min(totalDuration, clickX / pps));
    onSeek(seekTime);
  };

  return (
    <footer
      style={{ backgroundColor: "#141517", borderColor: "#2D2E33", color: "#F7F4EF" }}
      className="h-72 border-t flex flex-col shrink-0 select-none z-30"
    >
      {/* Timeline Controls Header */}
      <div
        style={{ backgroundColor: "#18191C", borderColor: "#2D2E33", color: "#AAA5A0" }}
        className="h-9 border-b px-4 flex items-center justify-between text-xs shrink-0"
      >
        <div className="flex items-center gap-3">
          <span
            style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
            className="font-mono text-[11px] px-2 py-0.5 rounded border"
          >
            {currentTime.toFixed(2)}s
          </span>
          <span className="text-[10px] text-white/50">Total: {totalDuration.toFixed(1)}s</span>

          <div style={{ backgroundColor: "#2D2E33" }} className="h-4 w-[1px] mx-1" />

          {/* Action buttons: Split at playhead & Delete */}
          <button
            onClick={() => onSplitClip(currentTime)}
            style={{ color: "#AAA5A0" }}
            className="flex items-center gap-1 px-2 py-0.5 rounded hover:text-white hover:bg-white/5 transition-colors text-[10px] font-bold"
            title="Split selected scene at playhead (S)"
          >
            <Scissors className="w-3 h-3 text-[#FF5A36]" />
            Split
          </button>

          <button
            onClick={() => onDeleteClip(selectedSceneIndex)}
            style={{ color: "#AAA5A0" }}
            className="flex items-center gap-1 px-2 py-0.5 rounded hover:text-rose-400 hover:bg-rose-500/10 transition-colors text-[10px] font-bold"
            title="Delete selected scene (Delete)"
          >
            <Trash2 className="w-3 h-3" />
            Delete
          </button>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-2">
          <ZoomOut className="w-3.5 h-3.5 text-[#AAA5A0]" />
          <input
            type="range"
            min={0.5}
            max={3.0}
            step={0.1}
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="w-24 accent-[#FF5A36] h-1"
          />
          <ZoomIn className="w-3.5 h-3.5 text-[#AAA5A0]" />
        </div>
      </div>

      {/* Multitrack Workspace */}
      <div className="flex flex-1 min-h-0">
        {/* Track Headers (Left labels) */}
        <div
          style={{ backgroundColor: "#18191C", borderColor: "#2D2E33" }}
          className="w-36 border-r flex flex-col shrink-0 text-[10px] font-bold text-[#AAA5A0] divide-y divide-[#2D2E33]"
        >
          <div style={{ backgroundColor: "#131416" }} className="h-6 px-3 flex items-center text-[9px] uppercase tracking-wider text-white/40">
            Ruler
          </div>
          <div className="h-12 px-3 flex items-center gap-2 text-white">
            <Type className="w-3 h-3 text-yellow-400" />
            Subtitles
          </div>
          <div className="h-16 px-3 flex items-center gap-2 text-white">
            <VideoIcon className="w-3 h-3 text-[#FF5A36]" />
            Video Track
          </div>
          <div className="h-12 px-3 flex items-center gap-2 text-white">
            <Mic className="w-3 h-3 text-purple-400" />
            Voice-over
          </div>
          <div
            onClick={onOpenMusicTab}
            className="h-10 px-3 flex items-center gap-2 text-white cursor-pointer hover:bg-white/5 transition-colors"
            title="Open Background Music Selector"
          >
            <Music className="w-3 h-3 text-emerald-400" />
            <span className="truncate">Music Bed</span>
          </div>
        </div>

        {/* Scrollable Tracks Canvas */}
        <div
          ref={containerRef}
          onClick={handleTimelineClick}
          style={{ backgroundColor: "#0F1012" }}
          className="flex-1 overflow-x-auto overflow-y-hidden relative cursor-crosshair min-h-0"
        >
          <div
            className="relative h-full"
            style={{ width: `${Math.max(800, totalDuration * pps + 100)}px` }}
          >
            {/* Timeline Ruler */}
            <div style={{ backgroundColor: "#121316", borderColor: "#2D2E33" }} className="h-6 border-b relative">
              {Array.from({ length: Math.ceil(totalDuration) + 1 }).map((_, sec) => (
                <div
                  key={sec}
                  className="absolute top-0 bottom-0 border-l border-white/10 text-[9px] text-white/40 pl-1 select-none"
                  style={{ left: `${sec * pps}px` }}
                >
                  {sec % 5 === 0 ? `${sec}s` : ""}
                </div>
              ))}
            </div>

            {/* Playhead Scrub Line */}
            <div
              className="absolute top-0 bottom-0 w-[2px] bg-[#FF5A36] z-40 pointer-events-none shadow-lg shadow-[#FF5A36]"
              style={{ left: `${currentTime * pps}px` }}
            >
              <div className="w-3 h-3 bg-[#FF5A36] rounded-full -ml-[5px] -mt-1 shadow" />
            </div>

            {/* Track 1: Subtitles (Height 48px) */}
            <div style={{ borderColor: "rgba(45,46,51,0.7)" }} className="h-12 border-b relative bg-black/30 flex items-center">
              {scenes.map((scene, idx) => {
                const isSelected = selectedSceneIndex === idx;
                const width = scene.duration * pps;
                const left = scene.startTime * pps;

                return (
                  <div
                    key={scene.sceneId}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectScene(idx);
                    }}
                    style={{
                      left: `${left}px`,
                      width: `${width}px`,
                      backgroundColor: isSelected ? "rgba(234, 179, 8, 0.25)" : "rgba(234, 179, 8, 0.12)",
                      borderColor: isSelected ? "#FACC15" : "rgba(234, 179, 8, 0.3)",
                      color: "#FDE047",
                    }}
                    className="absolute h-8 rounded-md px-2 flex items-center text-[10px] font-bold truncate cursor-pointer transition-all border"
                  >
                    "{scene.subtitleText || scene.narrationText}"
                  </div>
                );
              })}
            </div>

            {/* Track 2: Video Clips (Height 64px) */}
            <div style={{ borderColor: "rgba(45,46,51,0.7)" }} className="h-16 border-b relative bg-black/40 flex items-center">
              {scenes.map((scene, idx) => {
                const isSelected = selectedSceneIndex === idx;
                const width = scene.duration * pps;
                const left = scene.startTime * pps;
                const assets = Array.isArray(scene.mediaAssets) && scene.mediaAssets.length > 0
                  ? scene.mediaAssets
                  : (scene.mediaAsset?.url ? [scene.mediaAsset] : []);
                const hasMultiple = assets.length > 1;
                const layout = scene.mediaLayout || "sequence";

                return (
                  <div
                    key={scene.sceneId}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectScene(idx);
                    }}
                    style={{
                      left: `${left}px`,
                      width: `${width}px`,
                      backgroundColor: isSelected ? "rgba(255, 90, 54, 0.25)" : "#202125",
                      borderColor: isSelected ? "#FF5A36" : "#2D2E33",
                    }}
                    className="absolute h-13 rounded-lg overflow-hidden border cursor-pointer transition-all flex items-center text-white"
                  >
                    {hasMultiple && layout === "sequence" ? (
                      /* Sequential multi-shot slices inside single scene */
                      <div className="w-full h-full flex items-center relative overflow-hidden">
                        {assets.map((asset, aIdx) => {
                          const itemDur = asset.duration || Math.round((scene.duration / assets.length) * 100) / 100;
                          const itemPct = (itemDur / scene.duration) * 100;
                          return (
                            <div
                              key={asset.id || aIdx}
                              style={{ width: `${itemPct}%` }}
                              className={`h-full flex items-center px-1.5 gap-1.5 relative overflow-hidden ${
                                aIdx > 0 ? "border-l border-white/20 bg-black/20" : ""
                              }`}
                              title={`Scene #${scene.order} Shot #${aIdx + 1}: ${asset.title || "Visual"} (${itemDur}s)`}
                            >
                              {(asset.previewUrl || asset.url) ? (
                                <img
                                  src={resolveThumbUrl(asset.previewUrl || asset.url)}
                                  alt="thumb"
                                  referrerPolicy="no-referrer"
                                  className="w-5 h-7 object-cover rounded bg-black shrink-0 border border-white/20"
                                />
                              ) : (
                                <div className="w-5 h-7 rounded bg-black/60 flex items-center justify-center text-[7px] text-white/40 shrink-0 border border-white/10">
                                  #{aIdx + 1}
                                </div>
                              )}
                              <div className="min-w-0 flex-1 truncate text-[10px]">
                                <span className="font-bold text-white/90">#{scene.order}.{aIdx + 1}</span>
                              </div>
                              <span className="text-[8px] text-white/40 font-mono shrink-0">
                                {itemDur}s
                              </span>
                            </div>
                          );
                        })}
                        <div className="absolute top-1 right-1 px-1 py-0.2 rounded bg-black/85 border border-yellow-400/40 text-[8px] font-bold text-yellow-300 shadow">
                          {assets.length} Shots
                        </div>
                      </div>
                    ) : hasMultiple ? (
                      /* Split Screen or PiP multi-media badge */
                      <div className="w-full h-full flex items-center justify-between px-2 text-white">
                        <div className="flex items-center gap-1.5 truncate">
                          <div className="flex -space-x-2 shrink-0">
                            {assets.slice(0, 3).map((a, i) => (
                              <img
                                key={i}
                                src={resolveThumbUrl(a.previewUrl || a.url)}
                                alt="thumb"
                                className="w-6 h-8 object-cover rounded bg-black border border-white/30 shadow"
                              />
                            ))}
                          </div>
                          <div className="truncate text-[10px] space-y-0.5">
                            <p className="font-bold leading-tight">#{scene.order} {scene.sectionTitle || "Scene"}</p>
                            <span className="text-[8px] text-yellow-400 font-bold uppercase">{layout} ({assets.length} Visuals)</span>
                          </div>
                        </div>
                        <span className="text-[9px] text-white/50 font-mono shrink-0">{scene.duration}s</span>
                      </div>
                    ) : (
                      /* Single media thumbnail (classic) */
                      <div className="w-full h-full flex items-center justify-between px-2.5 text-white">
                        <div className="flex items-center gap-2 truncate">
                          {(scene.mediaAsset?.previewUrl || scene.mediaAsset?.url) ? (
                            <img
                              src={resolveThumbUrl(scene.mediaAsset.previewUrl || scene.mediaAsset.url)}
                              alt="thumb"
                              referrerPolicy="no-referrer"
                              className="w-7 h-9 object-cover rounded bg-black shrink-0 border border-white/20"
                            />
                          ) : (
                            <div className="w-7 h-9 rounded bg-black/60 flex items-center justify-center text-[8px] text-white/40 shrink-0 border border-white/10">
                              Empty
                            </div>
                          )}
                          <span className="text-[11px] font-bold truncate">
                            #{scene.order} {scene.sectionTitle || "Scene"}
                          </span>
                        </div>
                        <span className="text-[9px] text-white/50 font-mono shrink-0">
                          {scene.duration}s
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Track 3: Voice-over Audio with Waveforms */}
            <div style={{ borderColor: "rgba(45,46,51,0.7)" }} className="h-12 border-b relative bg-black/30 flex items-center">
              {scenes.map((scene, idx) => {
                const hasVoice = Boolean(scene.voiceAsset?.audioUrl);
                const width = scene.duration * pps;
                const left = scene.startTime * pps;
                const isSelected = selectedSceneIndex === idx;

                // Deterministic pseudo-waveform generator based on duration and scene order
                const barCount = Math.max(12, Math.floor(width / 5));
                const waveformHeights = Array.from({ length: barCount }, (_, i) => {
                  const seed = (i * 7 + scene.order * 13) % 19;
                  const envelope = Math.sin((i / barCount) * Math.PI); // Smooth speech attack/decay
                  const val = 20 + (seed / 19) * 75 * envelope;
                  return Math.max(15, Math.min(val, 95));
                });

                return (
                  <div
                    key={scene.sceneId}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectScene(idx);
                    }}
                    style={{
                      left: `${left}px`,
                      width: `${width}px`,
                      backgroundColor: hasVoice
                        ? isSelected
                          ? "rgba(147, 51, 234, 0.45)"
                          : "rgba(147, 51, 234, 0.28)"
                        : "rgba(255, 255, 255, 0.04)",
                      borderColor: hasVoice
                        ? isSelected
                          ? "#C084FC"
                          : "rgba(168, 85, 247, 0.5)"
                        : "rgba(255, 255, 255, 0.1)",
                      color: hasVoice ? "#E9D5FF" : "rgba(255, 255, 255, 0.3)",
                    }}
                    className="absolute h-10 rounded-md px-2 flex flex-col justify-between overflow-hidden border cursor-pointer transition-all py-1"
                  >
                    {/* Header info */}
                    <div className="flex items-center justify-between text-[9px] font-mono z-10">
                      <span className="truncate font-bold">
                        {hasVoice ? `VO_Scene_${scene.order}.mp3` : "No Audio"}
                      </span>
                      {hasVoice && (
                        <span className="text-[8px] text-purple-200 font-bold shrink-0">
                          {scene.voiceAsset.durationSeconds || scene.duration}s
                        </span>
                      )}
                    </div>

                    {/* Audio Waveform visualization */}
                    {hasVoice ? (
                      <div className="flex items-end gap-[1.5px] h-5 w-full overflow-hidden z-0">
                        {waveformHeights.map((h, bIdx) => (
                          <div
                            key={bIdx}
                            style={{
                              height: `${h}%`,
                              backgroundColor: isSelected ? "#F3E8FF" : "#C084FC",
                              minHeight: "3px",
                            }}
                            className="w-[3px] rounded-t-sm shrink-0"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="h-4 flex items-center text-[8px] text-white/30 italic">
                        Not synthesized
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Track 4: Background Music Track */}
            <div
              style={{ borderColor: "rgba(45,46,51,0.7)" }}
              className="h-10 border-b relative bg-black/20 flex items-center px-1"
            >
              {selectedMusic?.enabled && selectedMusic?.fileUrl ? (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenMusicTab();
                  }}
                  style={{
                    left: "0px",
                    width: `${totalDuration * pps}px`,
                    backgroundColor: "rgba(16, 185, 129, 0.22)",
                    borderColor: "rgba(16, 185, 129, 0.55)",
                  }}
                  className="h-8 rounded-md px-3 border cursor-pointer hover:border-emerald-400 transition-all flex items-center justify-between overflow-hidden shadow group select-none"
                  title="Click to adjust background music or volume"
                >
                  <div className="flex items-center gap-2 text-emerald-300 font-bold text-[10px] truncate z-10">
                    <Music className="w-3.5 h-3.5 text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
                    <span className="truncate">{selectedMusic.title || "Background Music"}</span>
                    <span className="text-[8px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30">
                      {Math.round((selectedMusic.volume ?? 0.12) * 100)}% Vol · Loop
                    </span>
                  </div>

                  {/* Looping soundwave visual */}
                  <div className="flex items-center gap-[2px] h-4 opacity-50 shrink-0 ml-2">
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div
                        key={i}
                        style={{ height: `${20 + ((i * 17) % 70)}%` }}
                        className="w-[2px] bg-emerald-300 rounded-full"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenMusicTab();
                  }}
                  style={{ width: `${Math.min(totalDuration * pps, 320)}px` }}
                  className="h-7 rounded-md border border-dashed border-emerald-500/40 hover:border-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-400/80 hover:text-emerald-300 text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Music className="w-3 h-3" />
                  <span>+ Add News Background Music</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

