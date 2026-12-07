"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Film,
  Sparkles,
  CloudCheck,
  CheckCircle2,
  Loader2,
  HelpCircle,
  Maximize2,
  Sliders,
  Ratio,
} from "lucide-react";

export default function EditorToolbar({
  project,
  canUndo = false,
  canRedo = false,
  onUndo = () => {},
  onRedo = () => {},
  isSaving = false,
  lastSavedText = "Saved",
  onExport = () => {},
}) {
  return (
    <header
      style={{ backgroundColor: "#18191C", borderColor: "#2D2E33", color: "#F7F4EF" }}
      className="h-13 border-b px-4 flex items-center justify-between select-none shrink-0 z-30"
    >
      {/* Left: Project title & navigation */}
      <div className="flex items-center gap-3">
        <Link
          href="/video-studio"
          style={{ color: "#AAA5A0" }}
          className="p-1.5 rounded-lg hover:text-white hover:bg-white/5 transition-colors"
          title="Back to Video Studio"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div style={{ backgroundColor: "#2D2E33" }} className="h-4 w-[1px]" />

        <div className="flex items-center gap-2">
          <span style={{ color: "#F7F4EF" }} className="font-heading font-extrabold text-xs tracking-tight max-w-[280px] truncate">
            {project?.title || "Untitled Video Project"}
          </span>
          <span
            style={{ backgroundColor: "rgba(255, 90, 54, 0.15)", color: "#FF5A36", borderColor: "rgba(255, 90, 54, 0.3)" }}
            className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border"
          >
            9:16 Shorts
          </span>
        </div>

        {/* Autosave Indicator */}
        <div style={{ color: "#AAA5A0", borderColor: "#2D2E33" }} className="flex items-center gap-1.5 text-[11px] ml-3 pl-3 border-l">
          {isSaving ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin text-[#FF5A36]" />
              <span className="text-[10px]">Saving...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] text-white/60">{lastSavedText}</span>
            </>
          )}
        </div>
      </div>

      {/* Center: Undo, Redo, Aspect Ratio */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          style={{ color: "#AAA5A0" }}
          className="p-2 rounded-lg hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          style={{ color: "#AAA5A0" }}
          className="p-2 rounded-lg hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div style={{ backgroundColor: "#2D2E33" }} className="h-4 w-[1px] mx-1" />

        {/* Aspect Ratio Badge */}
        <div
          style={{ backgroundColor: "#0F1012", borderColor: "#2D2E33", color: "#AAA5A0" }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px]"
        >
          <Ratio className="w-3 h-3 text-[#FF5A36]" />
          <span className="font-mono text-white">9:16</span>
          <span className="text-[9px] text-white/40">(1080x1920)</span>
        </div>
      </div>

      {/* Right: Export */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onExport}
          style={{ backgroundColor: "#FF5A36", color: "#ffffff" }}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg hover:opacity-90 text-xs font-bold transition-all shadow-md"
        >
          <Film className="w-3.5 h-3.5" />
          Export Video
        </button>
      </div>
    </header>
  );
}

