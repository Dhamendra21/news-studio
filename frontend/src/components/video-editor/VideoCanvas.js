"use client";

import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Upload,
  GripVertical,
  Move,
  Loader2,
  Gauge,
  SkipBack,
  SkipForward,
} from "lucide-react";

export default function VideoCanvas({
  project = null,
  scenes = [],
  selectedSceneIndex = 0,
  currentScene,
  currentTime = 0,
  totalDuration = 60,
  isPlaying = false,
  onTogglePlay = () => {},
  onResetTime = () => {},
  resolveAudioUrl = (u) => u,
  audioRef,
  onOpenMediaSearch = () => {},
  brandingConfig = null,
  onUpdateBranding = () => {},
  selectedLayer = "scene",
  onSelectLayer = () => {},
  onOpenBannerTab = () => {},
  logoLibrary = [],
  onUploadLogo = () => {},
  isUploadingLogo = false,
  playbackSpeed = 1,
  onPlaybackSpeedChange = () => {},
  onSeek = () => {},
  onSkipScene = () => {},
}) {
  const resolveMediaUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:")) return url;
    return `http://localhost:5000${url.startsWith("/") ? "" : "/"}${url}`;
  };

  // Determine outgoing previous scene when in transition boundary
  const prevScene = selectedSceneIndex > 0 ? scenes[selectedSceneIndex - 1] : null;
  const prevMediaAsset = prevScene?.mediaAssets?.[0] || prevScene?.mediaAsset;
  const timeIntoCurrentScene = currentTime - (currentScene?.startTime || 0);
  const transitionDuration = currentScene?.transitionDuration || 0.6;
  const isTransitioning = isPlaying && timeIntoCurrentScene < transitionDuration && prevMediaAsset?.url;
  const transitionType = currentScene?.transition || "fade";

  // Compute CSS filter string for color grading
  const getFilterStyle = (media) => {
    if (!media) return "none";
    const b = (media.brightness ?? 100) / 100;
    const c = (media.contrast ?? 100) / 100;
    const s = (media.saturation ?? 100) / 100;
    let base = `brightness(${b}) contrast(${c}) saturate(${s})`;

    if (media.filter === "grayscale") base += " grayscale(100%)";
    else if (media.filter === "sepia") base += " sepia(80%)";
    else if (media.filter === "dramatic_news") base += " contrast(1.25) saturate(1.15)";
    else if (media.filter === "warm") base += " sepia(25%) saturate(1.2)";
    else if (media.filter === "cool") base += " hue-rotate(180deg) saturate(0.9)";
    return base;
  };

  // Helper: Render individual visual element (Photo or Video)
  const renderVisualElement = (media, extraStyle = {}, extraClass = "") => {
    if (!media?.url) return null;
    const isVideo = media.mediaType === "video" || media.url?.match(/\.(mp4|webm|mov|mkv)/i);
    const mediaStyle = {
      objectFit: media.fit || "cover",
      objectPosition: `${media.positionX ?? 50}% ${media.positionY ?? 50}%`,
      transform: `scale(${(media.scale || 100) / 100})`,
      filter: getFilterStyle(media),
      ...extraStyle,
    };

    if (isVideo) {
      return (
        <video
          src={resolveMediaUrl(media.url)}
          style={mediaStyle}
          className={`w-full h-full ${extraClass}`}
          autoPlay
          loop
          muted={media.audioMuted !== false}
          playsInline
        />
      );
    }
    return (
      <img
        src={resolveMediaUrl(media.url)}
        alt={media.title || "Scene visual"}
        referrerPolicy="no-referrer"
        style={mediaStyle}
        className={`w-full h-full ${extraClass}`}
      />
    );
  };

  // Multi-Media Assets & Sequential Cuts Calculation
  const rawMediaAssets = Array.isArray(currentScene?.mediaAssets) && currentScene.mediaAssets.length > 0
    ? currentScene.mediaAssets
    : (currentScene?.mediaAsset?.url ? [currentScene.mediaAsset] : []);
  const mediaLayout = currentScene?.mediaLayout || "sequence";

  const sequenceInfo = useMemo(() => {
    if (rawMediaAssets.length <= 1 || mediaLayout !== "sequence") {
      return {
        activeAsset: rawMediaAssets[0] || null,
        activeIndex: 0,
        shotDuration: currentScene?.duration || 5,
        shotProgress: 0,
        slices: [],
      };
    }
    const sceneDur = currentScene?.duration || 5;
    const slices = [];
    let acc = 0;
    for (const asset of rawMediaAssets) {
      const dur = asset.duration && asset.duration > 0
        ? asset.duration
        : Math.round((sceneDur / rawMediaAssets.length) * 100) / 100;
      slices.push({ asset, start: acc, end: acc + dur, duration: dur });
      acc += dur;
    }

    const t = Math.max(0, Math.min(sceneDur, timeIntoCurrentScene));
    let matchIdx = slices.findIndex((s) => t >= s.start && t < s.end);
    if (matchIdx === -1) {
      matchIdx = t >= sceneDur ? slices.length - 1 : 0;
    }
    const currentSlice = slices[matchIdx] || slices[0];
    const shotElapsed = Math.max(0, t - currentSlice.start);
    const shotProgress = currentSlice.duration > 0 ? (shotElapsed / currentSlice.duration) * 100 : 0;

    return {
      activeAsset: currentSlice.asset,
      activeIndex: matchIdx,
      shotDuration: currentSlice.duration,
      shotProgress,
      slices,
    };
  }, [rawMediaAssets, mediaLayout, currentScene?.duration, timeIntoCurrentScene]);

  // Branding configuration helpers with defaults
  const frame = brandingConfig?.frameSettings || {};
  const frameEnabled = frame.enabled !== false;
  const frameBg = frameEnabled ? (frame.outerBgColor || "#CC0000") : "transparent";
  const frameBorderColor = frameEnabled ? (frame.borderColor || "#FFD700") : "#2D2E33";
  const frameBorderThickness = frameEnabled ? (frame.borderThickness ?? 6) : 2;
  const framePadTop = frameEnabled ? (frame.paddingTop ?? 8) : 0;
  const framePadBottom = frameEnabled ? (frame.paddingBottom ?? 8) : 0;
  const framePadX = frameEnabled ? (frame.paddingX ?? 8) : 0;

  const headline = brandingConfig?.headlineSettings || {};
  const headlineFont = headline.fontFamily || "Noto Sans Devanagari";
  const headlineEnabled = headline.enabled !== false;
  const headlineText = (headline.text && headline.text.trim() !== "RED NEWS BHARAT" && headline.text.trim() !== "")
    ? headline.text
    : (project?.title || currentScene?.overlayText?.headline || "ताज़ा समाचार");
  const headlineBg = headline.bgColor || "#8B0000";
  const headlineTextColor = headline.textColor || "#FFD700";
  const headlineBorderColor = headline.borderColor || "#FFD700";
  const headlineFontSize = headline.fontSize || 16;
  const headlineHeightPercent = headline.heightPercent || 11;

  const getFontFamilyCss = (font) => {
    switch (font) {
      case "Rozha One":
        return '"Rozha One", serif';
      case "Poppins":
        return '"Poppins", sans-serif';
      case "Gotu":
        return '"Gotu", sans-serif';
      case "Mangal":
        return 'Mangal, "Noto Sans Devanagari", sans-serif';
      case "Nirmala UI":
        return '"Nirmala UI", sans-serif';
      case "Tiro Devanagari Hindi":
        return '"Tiro Devanagari Hindi", serif';
      case "Noto Sans Devanagari":
      default:
        return '"Noto Sans Devanagari", sans-serif';
    }
  };

  // --- Responsive canvas scale factor ---
  // Reference width of the 9:16 container at "design size" (matches max-h-[580px] => ~326px wide)
  const DESIGN_WIDTH = 326;
  const canvasOuterRef = useRef(null);
  const [canvasScale, setCanvasScale] = useState(1);

  useEffect(() => {
    const el = canvasOuterRef.current;
    if (!el) return;
    let lastScale = 1;

    const updateScale = () => {
      const w = el.offsetWidth || Math.round(el.getBoundingClientRect().width);
      if (w > 0) {
        const newScale = Math.round((w / DESIGN_WIDTH) * 100) / 100;
        if (Math.abs(newScale - lastScale) >= 0.02) {
          lastScale = newScale;
          setCanvasScale(newScale);
        }
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Helper: scale a "design px" value to current canvas size
  const s = useCallback((designPx) => Math.round(designPx * canvasScale * 10) / 10, [canvasScale]);

  const logoFileInputRef = useRef(null);
  const bgmAudioRef = useRef(null);

  // Synchronize Background Music playback in live canvas
  useEffect(() => {
    if (!bgmAudioRef.current) return;
    const isBgmActive = project?.selectedMusic?.enabled && project?.selectedMusic?.fileUrl;
    if (!isBgmActive) {
      bgmAudioRef.current.pause();
      return;
    }

    const vol = typeof project?.selectedMusic?.volume === "number" ? project.selectedMusic.volume : 0.12;
    bgmAudioRef.current.volume = Math.max(0, Math.min(1, vol));
    bgmAudioRef.current.playbackRate = playbackSpeed;

    if (isPlaying) {
      const dur = bgmAudioRef.current.duration || 60;
      const expectedTime = currentTime % dur;
      if (Math.abs(bgmAudioRef.current.currentTime - expectedTime) > 0.5) {
        bgmAudioRef.current.currentTime = expectedTime;
      }
      bgmAudioRef.current.play().catch(() => {});
    } else {
      bgmAudioRef.current.pause();
    }
  }, [isPlaying, currentTime, project?.selectedMusic, playbackSpeed]);

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadLogo(file);
      e.target.value = "";
    }
  };

  const subtitleSettings = brandingConfig?.subtitleSettings || {};
  const subtitleFont = subtitleSettings.fontFamily || "Noto Sans Devanagari";
  const subtitlesEnabled = subtitleSettings.enabled !== false;
  const subtitleBgEnabled = subtitleSettings.bgEnabled !== false;
  const subtitleBoxWidth = subtitleSettings.boxWidthPercent ?? 88;
  const subtitlePosX = subtitleSettings.positionX ?? 50;
  const subtitlePosY = subtitleSettings.positionY ?? 78;
  const subtitleFontSize = subtitleSettings.fontSize || 13;
  const subtitleColor = subtitleSettings.textColor || "#FDE047";
  const subtitleBg = subtitleSettings.bgColor || "rgba(0,0,0,0.85)";
  const isSubtitlesSelected = selectedLayer === "subtitles";

  const mediaAreaRef = useRef(null);
  const [isDraggingCaption, setIsDraggingCaption] = useState(false);
  const [dragPosX, setDragPosX] = useState(null);
  const [dragPosY, setDragPosY] = useState(null);

  const [isResizingCaption, setIsResizingCaption] = useState(false);
  const [dragBoxWidth, setDragBoxWidth] = useState(null);

  const currentCaptionPosX = dragPosX !== null ? dragPosX : subtitlePosX;
  const currentCaptionPosY = dragPosY !== null ? dragPosY : subtitlePosY;
  const currentCaptionWidth = dragBoxWidth !== null ? dragBoxWidth : subtitleBoxWidth;

  const handleResizeHandlePointerDown = (e, direction) => {
    e.stopPropagation();
    e.preventDefault();
    onSelectLayer("subtitles");
    setIsResizingCaption(true);
    setDragBoxWidth(subtitleBoxWidth);

    const startX = e.clientX;
    const initialWidth = subtitleBoxWidth;

    const onPointerMove = (moveEvent) => {
      if (!mediaAreaRef.current) return;
      const rect = mediaAreaRef.current.getBoundingClientRect();
      const deltaPixels = moveEvent.clientX - startX;
      // Convert delta to percentage of canvas width (symmetric adjustment * 2)
      const deltaPercent = (deltaPixels / rect.width) * 100 * 2;
      const multiplier = direction === "right" ? 1 : -1;
      const rawWidth = initialWidth + deltaPercent * multiplier;
      const clampedWidth = Math.max(35, Math.min(96, Math.round(rawWidth)));
      setDragBoxWidth(clampedWidth);
    };

    const onPointerUp = (upEvent) => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      if (mediaAreaRef.current) {
        const rect = mediaAreaRef.current.getBoundingClientRect();
        const deltaPixels = upEvent.clientX - startX;
        const deltaPercent = (deltaPixels / rect.width) * 100 * 2;
        const multiplier = direction === "right" ? 1 : -1;
        const rawWidth = initialWidth + deltaPercent * multiplier;
        const finalWidth = Math.max(35, Math.min(96, Math.round(rawWidth)));
        setDragBoxWidth(null);
        setIsResizingCaption(false);
        onUpdateBranding({
          subtitleSettings: {
            ...subtitleSettings,
            boxWidthPercent: finalWidth,
          },
        });
      } else {
        setDragBoxWidth(null);
        setIsResizingCaption(false);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  const handleCaptionPointerDown = (e) => {
    e.stopPropagation();
    e.preventDefault();
    onSelectLayer("subtitles");
    setIsDraggingCaption(true);
    setDragPosX(subtitlePosX);
    setDragPosY(subtitlePosY);

    const onPointerMove = (moveEvent) => {
      if (!mediaAreaRef.current) return;
      const rect = mediaAreaRef.current.getBoundingClientRect();
      const rawPctY = ((moveEvent.clientY - rect.top) / rect.height) * 100;
      const clampedPctY = Math.max(12, Math.min(88, Math.round(rawPctY)));
      setDragPosY(clampedPctY);

      const rawPctX = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      const clampedPctX = Math.max(10, Math.min(90, Math.round(rawPctX)));
      setDragPosX(clampedPctX);
    };

    const onPointerUp = (upEvent) => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      if (mediaAreaRef.current) {
        const rect = mediaAreaRef.current.getBoundingClientRect();
        const rawPctY = ((upEvent.clientY - rect.top) / rect.height) * 100;
        const finalPctY = Math.max(12, Math.min(88, Math.round(rawPctY)));
        const rawPctX = ((upEvent.clientX - rect.left) / rect.width) * 100;
        const finalPctX = Math.max(10, Math.min(90, Math.round(rawPctX)));
        setDragPosX(null);
        setDragPosY(null);
        setIsDraggingCaption(false);
        onUpdateBranding({
          subtitleSettings: {
            ...subtitleSettings,
            positionX: finalPctX,
            positionY: finalPctY,
          },
        });
      } else {
        setDragPosX(null);
        setDragPosY(null);
        setIsDraggingCaption(false);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  const bottomBannerVisible = brandingConfig?.bottomBannerVisible !== false;
  const bottomBannerUrl = brandingConfig?.bottomBannerUrl;
  const bottomBannerFit = brandingConfig?.bottomBannerFit || "contain";
  const bottomBannerHeightPercent = brandingConfig?.bottomBannerHeightPercent || 18;

  const logoVisible = brandingConfig?.logoVisible !== false;
  const logoUrl = brandingConfig?.logoUrl;
  const logoOpacity = brandingConfig?.logoOpacity ?? 0.95;
  const logoPosition = brandingConfig?.logoPosition || "top-left";

  const getLogoPositionClass = () => {
    switch (logoPosition) {
      case "top-right":
        return "top-3 right-3";
      case "bottom-left":
        return "bottom-14 left-3";
      case "bottom-right":
        return "bottom-14 right-3";
      default:
        return "top-3 left-3";
    }
  };

  // Phrase splitter matching backend SubtitleService for WYSIWYG playback parity
  const splitTextIntoPhrases = useCallback((text) => {
    if (!text || typeof text !== "string") return [];
    const clean = text.trim();
    const sentences = clean.split(/[।|?!\n]+/).filter(Boolean);
    const phrases = [];

    for (const sent of sentences) {
      const words = sent.trim().split(/\s+/).filter(Boolean);
      let currentChunk = [];

      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        currentChunk.push(word);

        const remainingInSentence = words.length - (i + 1);
        const isPunctuationPause = (word.endsWith(",") || word.endsWith("—") || word.endsWith(";")) && currentChunk.length >= 5;
        const isIdealLength = currentChunk.length >= 8 && remainingInSentence >= 4;
        const isMaxLength = currentChunk.length >= 11;

        if (isPunctuationPause || isIdealLength || isMaxLength) {
          phrases.push(currentChunk.join(" "));
          currentChunk = [];
        }
      }

      if (currentChunk.length > 0) {
        if (currentChunk.length <= 3 && phrases.length > 0) {
          phrases[phrases.length - 1] += " " + currentChunk.join(" ");
        } else {
          phrases.push(currentChunk.join(" "));
        }
      }
    }

    return phrases.length > 0 ? phrases : [clean];
  }, []);

  const activeSubtitlePhrase = (() => {
    const rawText = currentScene?.subtitleText || currentScene?.narrationText;
    if (!rawText) return "Drag to move caption...";
    const phrases = splitTextIntoPhrases(rawText);
    if (!phrases || phrases.length === 0) return rawText.replace(/\s+([।!?.,])/g, "$1");
    if (!isPlaying && Math.abs(timeIntoCurrentScene) < 0.1) {
      // When paused at beginning, show full clause so editor can position easily
      return rawText.replace(/\s+([।!?.,])/g, "$1");
    }
    const sceneDur = currentScene?.duration || 5;
    const phraseDur = sceneDur / phrases.length;
    const phraseIdx = Math.min(phrases.length - 1, Math.max(0, Math.floor(Math.max(0, timeIntoCurrentScene) / phraseDur)));
    return (phrases[phraseIdx] || rawText).replace(/\s+([।!?.,])/g, "$1");
  })();

  return (
    <main
      style={{ backgroundColor: "#111215", color: "#F7F4EF" }}
      className="flex-1 flex flex-col items-center justify-between p-4 relative min-w-0 select-none overflow-hidden"
    >
      {/* Ensure Hindi Web Fonts are loaded directly into canvas document */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @import url('https://fonts.googleapis.com/css2?family=Gotu&family=Noto+Sans+Devanagari:wght@400;600;700;800;900&family=Poppins:wght@400;600;700;800;900&family=Rozha+One&family=Tiro+Devanagari+Hindi:ital@0;1&display=swap');
          `,
        }}
      />
      {/* Canvas Header info */}
      <div style={{ color: "#AAA5A0" }} className="w-full flex items-center justify-between text-[11px] px-2 mb-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white">Scene #{currentScene?.order || 1}</span>
          <span>•</span>
          <span>{currentScene?.sectionTitle || "News Reel Preview"}</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
            className="font-mono px-2 py-0.5 rounded border"
          >
            {currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* 9:16 Vertical Video Monitor with 5-Layer Composition */}
      <div className="relative flex-1 flex items-center justify-center min-h-0 w-full">
        {/* Layer 1: Outer Decorative News Frame */}
        <div
          ref={canvasOuterRef}
          style={{
            backgroundColor: frameBg,
            borderColor: frameBorderColor,
            borderWidth: `${Math.max(1, s(frameBorderThickness))}px`,
            borderStyle: "solid",
            paddingTop: `${s(framePadTop)}px`,
            paddingBottom: `${s(framePadBottom)}px`,
            paddingLeft: `${s(framePadX)}px`,
            paddingRight: `${s(framePadX)}px`,
          }}
          className="relative h-full max-h-[580px] aspect-[9/16] rounded-2xl overflow-hidden shadow-2xl flex flex-col cursor-pointer"
          onClick={() => onSelectLayer("frame")}
        >
          {/* Layer 2: Top Headline Banner */}
          {headlineEnabled && (
            <div
              style={{
                height: `${headlineHeightPercent}%`,
                backgroundColor: headlineBg,
                borderColor: headlineBorderColor,
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectLayer("headline");
              }}
              className="w-full border-b-2 shrink-0 flex flex-col justify-center items-center px-2 py-1 shadow-md relative overflow-hidden z-20 group hover:ring-1 hover:ring-yellow-400"
            >
              {headline.showBreakingLabel !== false && (
                <div className="flex items-center gap-1 mb-1">
                  <span
                    style={{
                      fontSize: `${Math.max(7, s(headline.breakingFontSize || 10))}px`,
                      padding: `${Math.max(1, s(2))}px ${Math.max(4, s(8))}px`,
                      fontFamily: getFontFamilyCss(headlineFont),
                    }}
                    className="inline-block rounded bg-red-600 font-black tracking-wider text-white uppercase shadow border border-white/20"
                  >
                    {headline.breakingText || "BREAKING NEWS"}
                  </span>
                </div>
              )}
              <h2
                style={{
                  color: headlineTextColor,
                  fontSize: `${Math.max(11, s(headlineFontSize))}px`,
                  fontFamily: getFontFamilyCss(headlineFont),
                }}
                className="font-extrabold tracking-tight text-center leading-tight line-clamp-2 drop-shadow-sm select-text"
              >
                {headlineText}
              </h2>
            </div>
          )}

          {/* Layer 3: Central News Media Area (Constrained Safe Area) */}
          <div
            ref={mediaAreaRef}
            onClick={(e) => {
              e.stopPropagation();
              onSelectLayer("scene");
            }}
            className="flex-1 relative w-full min-h-0 bg-black overflow-hidden flex flex-col justify-between z-10 border-x-2 border-[#FFD700]"
          >
            {/* Outgoing Previous Visual during Transition */}
            {isTransitioning && prevMediaAsset?.url && (
              <div className="absolute inset-0 z-0">
                {renderVisualElement(prevMediaAsset)}
              </div>
            )}

            {/* Current Scene Visual Asset(s) */}
            {rawMediaAssets.length > 1 ? (
              <div
                key={`multi-${currentScene?.sceneId}-${mediaLayout}`}
                style={{
                  opacity: isTransitioning
                    ? Math.min(1, Math.max(0, timeIntoCurrentScene / transitionDuration))
                    : 1,
                  transform:
                    isTransitioning && (transitionType === "slideleft" || transitionType === "slide_left")
                      ? `translateX(${(1 - timeIntoCurrentScene / transitionDuration) * 100}%)`
                      : isTransitioning && (transitionType === "slideright" || transitionType === "slide_right")
                      ? `translateX(${-(1 - timeIntoCurrentScene / transitionDuration) * 100}%)`
                      : isTransitioning && (transitionType === "zoom_in" || transitionType === "zoomin")
                      ? `scale(${0.85 + (timeIntoCurrentScene / transitionDuration) * 0.15})`
                      : "none",
                }}
                className="absolute inset-0 z-[1] w-full h-full overflow-hidden"
              >
                {mediaLayout === "split-vertical" ? (
                  /* Vertical Split (Top / Bottom) */
                  <div className="w-full h-full flex flex-col">
                    <div className="h-1/2 w-full relative overflow-hidden border-b-2 border-[#FFD700]">
                      {renderVisualElement(rawMediaAssets[0])}
                      <span className="absolute top-1.5 left-2 px-1.5 py-0.5 rounded bg-black/80 text-yellow-300 font-bold text-[8px] uppercase tracking-wider border border-yellow-400/40 shadow">
                        Shot #1 (Top)
                      </span>
                    </div>
                    <div className="h-1/2 w-full relative overflow-hidden">
                      {renderVisualElement(rawMediaAssets[1])}
                      <span className="absolute top-1.5 left-2 px-1.5 py-0.5 rounded bg-black/80 text-yellow-300 font-bold text-[8px] uppercase tracking-wider border border-yellow-400/40 shadow">
                        Shot #2 (Bottom)
                      </span>
                    </div>
                  </div>
                ) : mediaLayout === "split-horizontal" ? (
                  /* Horizontal Split (Left / Right Side-by-Side) */
                  <div className="w-full h-full flex">
                    <div className="w-1/2 h-full relative overflow-hidden border-r-2 border-[#FFD700]">
                      {renderVisualElement(rawMediaAssets[0])}
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-yellow-300 font-bold text-[8px] uppercase tracking-wider border border-yellow-400/40 shadow">
                        Shot #1 (Left)
                      </span>
                    </div>
                    <div className="w-1/2 h-full relative overflow-hidden">
                      {renderVisualElement(rawMediaAssets[1])}
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-yellow-300 font-bold text-[8px] uppercase tracking-wider border border-yellow-400/40 shadow">
                        Shot #2 (Right)
                      </span>
                    </div>
                  </div>
                ) : mediaLayout === "pip" ? (
                  /* Picture-in-Picture Inset */
                  <div className="relative w-full h-full">
                    <div className="absolute inset-0 w-full h-full overflow-hidden">
                      {renderVisualElement(rawMediaAssets[0])}
                    </div>
                    <div className="absolute top-2.5 right-2.5 w-[42%] aspect-[9/16] rounded-xl overflow-hidden shadow-2xl border-2 border-[#FFD700] z-10 bg-black">
                      {renderVisualElement(rawMediaAssets[1])}
                      <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/85 text-yellow-300 font-bold text-[7px] uppercase tracking-wider">
                        PiP Inset
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Sequence (Consecutive shots during unbroken spoken narration) */
                  <div className="relative w-full h-full overflow-hidden">
                    {renderVisualElement(sequenceInfo.activeAsset)}

                    {/* HUD Shot indicator badge */}
                    <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5 bg-black/85 backdrop-blur-md px-2 py-0.5 rounded-full border border-yellow-400/40 text-[9px] font-bold text-yellow-300 shadow-xl">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Shot {sequenceInfo.activeIndex + 1}/{rawMediaAssets.length}</span>
                      <span className="text-white/40">•</span>
                      <span className="text-white/80 font-mono">{sequenceInfo.shotDuration}s</span>
                    </div>

                    {/* Miniature shot progress strip at top of media */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-black/50 flex z-10">
                      {sequenceInfo.slices?.map((sl, sIdx) => {
                        const isCurrentShot = sIdx === sequenceInfo.activeIndex;
                        const isPastShot = sIdx < sequenceInfo.activeIndex;
                        const shotPct = (sl.duration / (currentScene?.duration || 5)) * 100;
                        return (
                          <div
                            key={sIdx}
                            style={{ width: `${shotPct}%` }}
                            className="h-full relative border-r border-white/20 bg-white/10"
                          >
                            <div
                              style={{
                                width: isPastShot ? "100%" : isCurrentShot ? `${sequenceInfo.shotProgress}%` : "0%",
                              }}
                              className="h-full bg-yellow-400 transition-all duration-75"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : rawMediaAssets.length === 1 && rawMediaAssets[0]?.url ? (
              <div
                key={rawMediaAssets[0].url}
                style={{
                  opacity: isTransitioning
                    ? Math.min(1, Math.max(0, timeIntoCurrentScene / transitionDuration))
                    : 1,
                  transform:
                    isTransitioning && (transitionType === "slideleft" || transitionType === "slide_left")
                      ? `translateX(${(1 - timeIntoCurrentScene / transitionDuration) * 100}%)`
                      : isTransitioning && (transitionType === "slideright" || transitionType === "slide_right")
                      ? `translateX(${-(1 - timeIntoCurrentScene / transitionDuration) * 100}%)`
                      : isTransitioning && (transitionType === "zoom_in" || transitionType === "zoomin")
                      ? `scale(${0.85 + (timeIntoCurrentScene / transitionDuration) * 0.15})`
                      : "none",
                }}
                className="absolute inset-0 z-[1] w-full h-full overflow-hidden"
              >
                {renderVisualElement(rawMediaAssets[0])}
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white/40">
                <ImageIcon className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-xs">No media assigned to Scene #{currentScene?.order}</p>
                <button
                  onClick={onOpenMediaSearch}
                  style={{ backgroundColor: "#FF5A36", color: "#fff" }}
                  className="mt-3 px-3 py-1.5 rounded-lg text-[10px] font-bold shadow"
                >
                  Find Media
                </button>
              </div>
            )}

            {/* Hidden Logo File Input */}
            <input
              ref={logoFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
              className="hidden"
              onChange={handleLogoFileChange}
            />

            {/* Layer 4: Channel Logo / Watermark & Upload Placeholder */}
            {logoVisible && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectLayer("logo");
                }}
                style={{ opacity: logoOpacity }}
                className={`absolute ${getLogoPositionClass()} z-20 transition-opacity hover:opacity-100`}
              >
                {logoUrl ? (
                  <div className="relative group cursor-pointer flex items-center">
                    <img
                      src={resolveMediaUrl(logoUrl)}
                      alt="Channel Logo"
                      className="h-8 w-auto object-contain drop-shadow-xl hover:scale-105 transition-transform"
                    />
                    <div className="absolute -bottom-6 left-0 hidden group-hover:flex items-center gap-1 bg-black/90 p-1 rounded border border-white/20 text-[9px] z-30 shadow-2xl">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          logoFileInputRef.current?.click();
                        }}
                        className="px-1.5 py-0.5 rounded bg-yellow-400 text-black font-bold hover:bg-yellow-300"
                        title="Upload New Logo"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateBranding({ logoUrl: null });
                        }}
                        className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold hover:bg-red-500"
                        title="Remove Logo"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    {logoLibrary && logoLibrary.length > 0 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const defaultLogo = logoLibrary[0];
                          onUpdateBranding({
                            logoUrl: defaultLogo.url,
                            logoAssetId: defaultLogo.assetId,
                            logoVisible: true,
                          });
                        }}
                        className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-yellow-400 bg-black/90 hover:bg-black text-yellow-300 transition-all shadow-xl hover:scale-105 cursor-pointer ring-1 ring-yellow-400/50"
                        title="Click to apply saved channel logo (RED NEWS BHARAT)"
                      >
                        <Sparkles className="w-3 h-3 text-yellow-400 group-hover:rotate-12 transition-transform" />
                        <span className="text-[9px] font-black uppercase tracking-wider">
                          + Apply Channel Logo
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLayer("logo");
                          logoFileInputRef.current?.click();
                        }}
                        className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border-2 border-dashed border-yellow-400 bg-black/85 hover:bg-black text-yellow-300 transition-all shadow-xl hover:scale-105 cursor-pointer ring-1 ring-yellow-400/40 hover:border-yellow-300"
                        title="Click to upload Channel Logo image"
                      >
                        {isUploadingLogo ? (
                          <Loader2 className="w-3 h-3 animate-spin text-yellow-400" />
                        ) : (
                          <Upload className="w-3 h-3 text-yellow-400 group-hover:scale-110 transition-transform" />
                        )}
                        <span className="text-[9px] font-black uppercase tracking-wider">
                          {isUploadingLogo ? "Uploading..." : "+ Upload Logo"}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Drag snap guidelines across canvas (Horizontal & Vertical) */}
            {isDraggingCaption && (
              <>
                <div
                  style={{ top: `${currentCaptionPosY}%` }}
                  className="absolute left-0 right-0 h-[1px] border-b border-dashed border-yellow-400 z-20 pointer-events-none opacity-80"
                />
                <div
                  style={{ left: `${currentCaptionPosX}%` }}
                  className="absolute top-0 bottom-0 w-[1px] border-r border-dashed border-yellow-400 z-20 pointer-events-none opacity-80"
                />
              </>
            )}

            {/* Layer: Subtitles with 2D Drag-and-Drop Positioning & Interactive Width Resize Handles */}
            {subtitlesEnabled && (
              <div
                style={{
                  left: `${currentCaptionPosX}%`,
                  top: `${currentCaptionPosY}%`,
                  transform: "translate(-50%, -50%)",
                  width: `${currentCaptionWidth}%`,
                  maxWidth: "96%",
                }}
                onPointerDown={handleCaptionPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectLayer("subtitles");
                }}
                className={`absolute z-30 flex justify-center select-none touch-none ${
                  isDraggingCaption ? "cursor-grabbing" : "cursor-grab"
                }`}
                title="Drag to reposition, or use side handles to resize box width"
              >
                <div
                  style={{
                    backgroundColor: subtitleBgEnabled ? subtitleBg : "transparent",
                    borderColor:
                      isSubtitlesSelected || isDraggingCaption || isResizingCaption
                        ? "#FF5A36"
                        : subtitleBgEnabled
                        ? "rgba(255,215,0,0.6)"
                        : "transparent",
                    boxShadow: subtitleBgEnabled
                      ? "0 10px 25px -5px rgba(0,0,0,0.7)"
                      : isSubtitlesSelected
                      ? "0 0 0 1px rgba(255,90,54,0.5)"
                      : "none",
                  }}
                  className={`w-full px-4 py-2 rounded-xl border text-center transition-shadow relative flex items-center justify-center gap-2 group hover:ring-2 hover:ring-[#FF5A36] ${
                    subtitleBgEnabled ? "backdrop-blur-sm" : ""
                  } ${
                    isSubtitlesSelected || isDraggingCaption || isResizingCaption
                      ? "ring-2 ring-[#FF5A36] shadow-red-500/50"
                      : ""
                  }`}
                >
                  {/* Left Resize Handle */}
                  <div
                    onPointerDown={(e) => handleResizeHandlePointerDown(e, "left")}
                    className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-8 flex items-center justify-center cursor-ew-resize z-40 touch-none group/handle"
                    title="Drag horizontally to resize box width"
                  >
                    <div className="w-1.5 h-4 rounded-full bg-[#FF5A36] border border-white shadow group-hover/handle:scale-125 transition-transform" />
                  </div>

                  {/* Drag Grip Icon */}
                  <GripVertical className="w-3.5 h-3.5 text-yellow-400 opacity-60 group-hover:opacity-100 shrink-0 cursor-grab" />

                  {/* Subtitle Text with clean Hindi punctuation */}
                  <p
                    style={{
                      color: subtitleColor,
                      fontSize: `${Math.max(9, s(subtitleFontSize))}px`,
                      fontFamily: getFontFamilyCss(subtitleFont),
                      textShadow: subtitleBgEnabled
                        ? "0 1px 2px rgba(0,0,0,0.8)"
                        : "0 2px 4px rgba(0,0,0,0.95), 0 0 2px #000, -1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 1.5px 1.5px 0 #000",
                    }}
                    className="font-bold leading-snug tracking-wide select-none text-center w-full"
                  >
                    {activeSubtitlePhrase}
                  </p>

                  {/* Right Resize Handle */}
                  <div
                    onPointerDown={(e) => handleResizeHandlePointerDown(e, "right")}
                    className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-8 flex items-center justify-center cursor-ew-resize z-40 touch-none group/handle"
                    title="Drag horizontally to resize box width"
                  >
                    <div className="w-1.5 h-4 rounded-full bg-[#FF5A36] border border-white shadow group-hover/handle:scale-125 transition-transform" />
                  </div>

                  {/* Floating Indicators while dragging or resizing */}
                  {isDraggingCaption && (
                    <span className="absolute -top-7 px-2.5 py-0.5 rounded-full bg-[#FF5A36] text-[9px] font-extrabold text-white shadow-xl pointer-events-none whitespace-nowrap animate-pulse">
                      ✛ X: {currentCaptionPosX}% · Y: {currentCaptionPosY}%
                    </span>
                  )}

                  {isResizingCaption && (
                    <span className="absolute -top-7 px-2.5 py-0.5 rounded-full bg-[#FF5A36] text-[9px] font-extrabold text-white shadow-xl pointer-events-none whitespace-nowrap animate-pulse">
                      ↔ Width: {currentCaptionWidth}%
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Layer 5: Replaceable Bottom Promotional Banner Image */}
          {bottomBannerVisible && (
            <div
              style={{
                height: `${bottomBannerHeightPercent}%`,
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectLayer("banner");
              }}
              className="w-full shrink-0 relative bg-black/90 border-t border-yellow-500/40 flex items-center justify-center overflow-hidden z-20 group hover:ring-2 hover:ring-[#FF5A36] transition-all"
            >
              {bottomBannerUrl ? (
                <img
                  src={resolveMediaUrl(bottomBannerUrl)}
                  alt="Bottom Promotional Banner"
                  style={{
                    objectFit: bottomBannerFit,
                  }}
                  className="w-full h-full select-none"
                />
              ) : (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenBannerTab();
                  }}
                  className="w-full h-full border-2 border-dashed border-yellow-400/50 hover:border-yellow-400 rounded-lg flex flex-col items-center justify-center p-2 text-center text-yellow-300 hover:text-white bg-yellow-500/10 cursor-pointer transition-all"
                >
                  <Upload className="w-4 h-4 mb-1 text-yellow-400 animate-bounce" />
                  <span className="text-[10px] font-bold">Import Bottom Promotional Banner</span>
                  <span className="text-[8px] text-white/60">One complete image asset (RED NEWS BHARAT)</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Hidden Synchronized HTML5 Audio Track */}
      {currentScene?.voiceAsset?.audioUrl && (
        <audio
          ref={audioRef}
          key={currentScene.voiceAsset.audioUrl}
          preload="auto"
          src={resolveAudioUrl(currentScene.voiceAsset.audioUrl)}
          className="hidden"
        />
      )}

      {/* Hidden Synchronized HTML5 Background Music Audio Track */}
      {project?.selectedMusic?.fileUrl && (
        <audio
          ref={bgmAudioRef}
          key={project.selectedMusic.fileUrl}
          preload="auto"
          loop
          src={resolveAudioUrl(project.selectedMusic.fileUrl)}
          className="hidden"
        />
      )}

      {/* Transport Controls Bar */}
      <div
        style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
        className="mt-3 border px-4 py-2 rounded-xl flex items-center gap-3 shadow-lg shrink-0 flex-wrap"
      >
        <button
          onClick={onResetTime}
          style={{ color: "#AAA5A0" }}
          className="hover:text-white transition-colors"
          title="Reset to 0s"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSkipScene?.(-1)}
          style={{ color: "#AAA5A0" }}
          className="hover:text-white transition-colors"
          title="Previous Scene"
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          onClick={onTogglePlay}
          style={{ backgroundColor: "#FF5A36", color: "#fff" }}
          className="w-9 h-9 rounded-full flex items-center justify-center shadow-md transition-transform active:scale-95"
          title={isPlaying ? "Pause (Space)" : "Play (Space)"}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <button
          onClick={() => onSkipScene?.(1)}
          style={{ color: "#AAA5A0" }}
          className="hover:text-white transition-colors"
          title="Next Scene"
        >
          <SkipForward className="w-4 h-4" />
        </button>

        <span className="font-mono text-xs text-white">
          {currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
        </span>

        {/* Playback Speed Selector */}
        <div className="flex items-center gap-1.5 ml-auto">
          <Gauge className="w-3.5 h-3.5 text-white/50" />
          <select
            value={playbackSpeed}
            onChange={(e) => onPlaybackSpeedChange(Number(e.target.value))}
            style={{ backgroundColor: "#141517", borderColor: "#2D2E33", color: "#F7F4EF" }}
            className="text-[11px] font-bold px-1.5 py-1 rounded border appearance-none cursor-pointer"
            title="Playback Speed"
          >
            <option value={0.25}>0.25x</option>
            <option value={0.5}>0.5x</option>
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
        </div>
      </div>
    </main>
  );
}

