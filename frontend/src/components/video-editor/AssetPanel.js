"use client";

import { useState, useRef } from "react";
import {
  FolderOpen,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Type,
  Sparkles,
  Layers,
  Search,
  Plus,
  Loader2,
  Mic,
  Sliders,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  UploadCloud,
  Check,
  Palette,
  Eye,
  EyeOff,
  Trash2,
  Globe,
  Link,
  Wand2,
  RefreshCw,
  Film,
  Camera,
  Play,
  Pause,
  Volume2,
  VolumeX,
  X,
  FileText,
  Copy,
  ExternalLink,
} from "lucide-react";

export default function AssetPanel({
  scenes = [],
  selectedSceneIndex = 0,
  onSelectScene = () => {},
  onAddScene = () => {},
  onReorderScene = () => {},
  onSelectMedia = () => {},
  searchQuery = "",
  onSearchChange = () => {},
  onTriggerSearch = () => {},
  searchResults = [],
  isSearching = false,
  onSynthesizeAllVoice = () => {},
  isGeneratingAllVoice = false,
  musicTracks = [],
  selectedMusic = null,
  onSelectMusic = () => {},
  onUploadMusic = () => {},
  isUploadingMusic = false,
  onUploadMedia = () => {},
  isUploading = false,
  brandingConfig = null,
  onUpdateBranding = () => {},
  bannerLibrary = [],
  logoLibrary = [],
  onUploadBanner = () => {},
  isUploadingBanner = false,
  onUploadLogo = () => {},
  isUploadingLogo = false,
  activeTab = "media",
  onTabChange,
  // Multi-option media props:
  mediaLibrary = [],
  onImportMediaUrl = () => {},
  isImportingUrl = false,
  onGenerateAiImage = () => {},
  isGeneratingAi = false,
  onCreateBackdrop = () => {},
  isCreatingBackdrop = false,
  mediaSubTab = "search",
  onMediaSubTabChange,
  project = null,
  mediaTargetMode = "replace",
  onSetMediaTargetMode = () => {},
  selectedMediaSlot = 0,
  onSelectMediaSlot = () => {},
}) {
  const [internalTab, setInternalTab] = useState("media");
  const currentTab = onTabChange ? activeTab : internalTab;
  const setTab = onTabChange ? onTabChange : setInternalTab;

  const selectedScene = scenes[selectedSceneIndex];
  const sceneMediaAssets = Array.isArray(selectedScene?.mediaAssets) && selectedScene.mediaAssets.length > 0
    ? selectedScene.mediaAssets
    : (selectedScene?.mediaAsset?.url ? [selectedScene.mediaAsset] : []);

  const handleSelectWithMode = (asset, directAction = null) => {
    const action = directAction || (mediaTargetMode === "add" ? "add" : undefined);
    const slotIndex = (!action && sceneMediaAssets.length > 1) ? selectedMediaSlot : undefined;
    onSelectMedia({
      ...asset,
      action,
      slotIndex,
    });
  };

  // Media sub-tabs state
  const [localMediaSubTab, setLocalMediaSubTab] = useState("search");
  const currentMediaSubTab = onMediaSubTabChange ? (mediaSubTab || "search") : localMediaSubTab;
  const setMediaTab = onMediaSubTabChange || setLocalMediaSubTab;

  // Stock Search state
  const [searchFilterType, setSearchFilterType] = useState("all"); // 'all' | 'image' | 'video'

  // Browser Image Search Keyword state (per selected scene)
  const sceneEnQuery = selectedScene?.searchQueries?.en?.trim() || "";
  const sceneHiQuery = selectedScene?.searchQueries?.hi?.trim() || "";
  const defaultSceneKeyword =
    sceneEnQuery ||
    sceneHiQuery ||
    selectedScene?.visualDescription?.trim() ||
    selectedScene?.sectionTitle?.trim() ||
    project?.title?.trim() ||
    "";
  const currentSceneKey = selectedScene?.sceneId || String(selectedSceneIndex);
  const [keywordOverride, setKeywordOverride] = useState({ sceneKey: null, value: "" });
  const browserKeyword =
    keywordOverride.sceneKey === currentSceneKey ? keywordOverride.value : defaultSceneKeyword;
  const setBrowserKeyword = (val) =>
    setKeywordOverride({ sceneKey: currentSceneKey, value: val });
  const [copiedKeyword, setCopiedKeyword] = useState(false);

  // AI Generation state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiStyle, setAiStyle] = useState("photojournalism"); // 'photojournalism' | 'cinematic' | 'studio' | 'illustration'
  const [aiError, setAiError] = useState(null);
  const [aiSuccessMsg, setAiSuccessMsg] = useState(null);

  // URL Import state
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState(null);
  const [urlSuccessMsg, setUrlSuccessMsg] = useState(null);

  // Library state
  const [librarySearch, setLibrarySearch] = useState("");
  const [libraryTypeFilter, setLibraryTypeFilter] = useState("all");

  // Custom Backdrop state
  const [customC1, setCustomC1] = useState("#8B0000");
  const [customC2, setCustomC2] = useState("#1A0000");
  const [customBgName, setCustomBgName] = useState("Studio Red Alert");

  // Drag & drop state
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const bannerInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const musicInputRef = useRef(null);

  // Audio preview for auditioning music tracks before selecting
  const [previewTrackUrl, setPreviewTrackUrl] = useState(null);
  const previewAudioRef = useRef(null);

  const togglePreviewTrack = (e, trackUrl) => {
    e.stopPropagation();
    if (previewTrackUrl === trackUrl) {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      setPreviewTrackUrl(null);
    } else {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      const resolved = resolveUrl(trackUrl);
      const audio = new Audio(resolved);
      audio.volume = 0.4;
      audio.play().catch(() => {});
      audio.onended = () => setPreviewTrackUrl(null);
      previewAudioRef.current = audio;
      setPreviewTrackUrl(trackUrl);
    }
  };

  const resolveUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:")) return url;
    return `http://localhost:5000${url.startsWith("/") ? "" : "/"}${url}`;
  };

  // Branding sub-objects
  const frame = brandingConfig?.frameSettings || {};
  const headline = brandingConfig?.headlineSettings || {};
  const bottomBanner = {
    url: brandingConfig?.bottomBannerUrl,
    assetId: brandingConfig?.bottomBannerAssetId,
    visible: brandingConfig?.bottomBannerVisible !== false,
    fit: brandingConfig?.bottomBannerFit || "contain",
    heightPercent: brandingConfig?.bottomBannerHeightPercent || 18,
  };
  const logo = {
    url: brandingConfig?.logoUrl,
    visible: brandingConfig?.logoVisible !== false,
    opacity: brandingConfig?.logoOpacity ?? 0.95,
    position: brandingConfig?.logoPosition || "top-left",
  };
  const subtitleSettings = brandingConfig?.subtitleSettings || {};
  const subtitlesEnabled = subtitleSettings.enabled !== false;
  const subtitleBgEnabled = subtitleSettings.bgEnabled !== false;
  const subtitleBoxWidth = subtitleSettings.boxWidthPercent ?? 88;
  const subtitlePosX = subtitleSettings.positionX ?? 50;
  const subtitlePosY = subtitleSettings.positionY ?? 78;
  const subtitleFontSize = subtitleSettings.fontSize || 13;
  const subtitleColor = subtitleSettings.textColor || "#FDE047";
  const subtitleBg = subtitleSettings.bgColor || "rgba(0,0,0,0.85)";

  return (
    <aside
      style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
      className="w-80 border-r flex flex-col h-full shrink-0 select-none z-20"
    >
      {/* Tab Navigation (5 Tabs) */}
      <div style={{ backgroundColor: "#141517", borderColor: "#2D2E33" }} className="flex items-center border-b px-1 py-1 gap-0.5 shrink-0 overflow-x-auto">
        <button
          onClick={() => setTab("media")}
          style={{
            backgroundColor: currentTab === "media" ? "#24252A" : "transparent",
            color: currentTab === "media" ? "#FF5A36" : "#AAA5A0",
          }}
          className="px-2 py-1.5 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 shrink-0"
        >
          <FolderOpen className="w-3 h-3" />
          Media
        </button>
        <button
          onClick={() => setTab("scenes")}
          style={{
            backgroundColor: currentTab === "scenes" ? "#24252A" : "transparent",
            color: currentTab === "scenes" ? "#FF5A36" : "#AAA5A0",
          }}
          className="px-2 py-1.5 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 shrink-0"
        >
          <Layers className="w-3 h-3" />
          Scenes ({scenes.length})
        </button>
        <button
          onClick={() => setTab("branding")}
          style={{
            backgroundColor: currentTab === "branding" ? "#24252A" : "transparent",
            color: currentTab === "branding" ? "#FFD700" : "#AAA5A0",
          }}
          className="px-2 py-1.5 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 shrink-0"
        >
          <Palette className="w-3 h-3 text-yellow-400" />
          Branding
        </button>
        <button
          onClick={() => setTab("audio")}
          style={{
            backgroundColor: currentTab === "audio" ? "#24252A" : "transparent",
            color: currentTab === "audio" ? "#FF5A36" : "#AAA5A0",
          }}
          className="px-2 py-1.5 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 shrink-0"
        >
          <Mic className="w-3 h-3" />
          Voice
        </button>
        <button
          onClick={() => setTab("music")}
          style={{
            backgroundColor: currentTab === "music" ? "#24252A" : "transparent",
            color: currentTab === "music" ? "#FF5A36" : "#AAA5A0",
          }}
          className="px-2 py-1.5 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 shrink-0"
        >
          <Music className="w-3 h-3" />
          Music
        </button>
      </div>

      {/* Tab Content: Branding (RED NEWS BHARAT) */}
      {currentTab === "branding" && (
        <div className="flex-1 flex flex-col min-h-0 p-3 space-y-4 overflow-y-auto">
          {/* Section 1: Bottom Promotional Banner (CRITICAL USER FEATURE) */}
          <div style={{ backgroundColor: "#202125", borderColor: "#FFD700", borderWidth: "1px" }} className="p-3.5 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-yellow-400 flex items-center gap-1.5 uppercase tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                Bottom Promotional Banner
              </h4>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    bottomBannerVisible: !bottomBanner.visible,
                  })
                }
                className="p-1 rounded hover:bg-white/10 text-white/70"
                title={bottomBanner.visible ? "Hide Banner" : "Show Banner"}
              >
                {bottomBanner.visible ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-red-400" />}
              </button>
            </div>

            <p className="text-[10px] text-white/70">
              Import a complete promotional image asset (channel logo, text, phone number, graphics).
            </p>

            {/* Import Banner File Input */}
            <input
              type="file"
              ref={bannerInputRef}
              accept="image/png,image/jpeg,image/jpg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadBanner(file);
                  e.target.value = "";
                }
              }}
            />

            <button
              type="button"
              disabled={isUploadingBanner}
              onClick={() => bannerInputRef.current?.click()}
              style={{ backgroundColor: "#FF5A36", color: "#fff" }}
              className="w-full py-2 rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 shadow-md transition-all"
            >
              {isUploadingBanner ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Uploading Banner Asset...
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  Import Banner Image
                </>
              )}
            </button>

            {/* Current Banner Preview */}
            {bottomBanner.url ? (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-white">Active Project Banner</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBranding({
                        bottomBannerUrl: null,
                        bottomBannerAssetId: null,
                      })
                    }
                    className="text-rose-400 hover:underline flex items-center gap-0.5"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
                <div className="h-14 rounded-lg bg-black border border-white/20 overflow-hidden flex items-center justify-center p-1">
                  <img
                    src={resolveUrl(bottomBanner.url)}
                    alt="Active Banner"
                    style={{ objectFit: bottomBanner.fit }}
                    className="h-full w-full select-none"
                  />
                </div>

                {/* Banner Fit Mode */}
                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                    Image Fit
                  </label>
                  <div className="grid grid-cols-2 gap-1 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => onUpdateBranding({ bottomBannerFit: "contain" })}
                      style={{
                        backgroundColor: bottomBanner.fit === "contain" ? "#FF5A36" : "#141517",
                        color: bottomBanner.fit === "contain" ? "#fff" : "#AAA5A0",
                      }}
                      className="py-1 rounded border border-white/10 capitalize"
                    >
                      Contain (Default)
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateBranding({ bottomBannerFit: "cover" })}
                      style={{
                        backgroundColor: bottomBanner.fit === "cover" ? "#FF5A36" : "#141517",
                        color: bottomBanner.fit === "cover" ? "#fff" : "#AAA5A0",
                      }}
                      className="py-1 rounded border border-white/10 capitalize"
                    >
                      Cover
                    </button>
                  </div>
                </div>

                {/* Banner Height % Slider */}
                <div>
                  <div className="flex justify-between text-[10px] text-white/70 mb-0.5">
                    <span>Banner Height</span>
                    <span className="font-bold text-white">{bottomBanner.heightPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={30}
                    step={1}
                    value={bottomBanner.heightPercent}
                    onChange={(e) =>
                      onUpdateBranding({
                        bottomBannerHeightPercent: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#FF5A36]"
                  />
                </div>
              </div>
            ) : (
              <p className="text-[10px] text-white/50 italic">No bottom banner applied yet.</p>
            )}

            {/* Reusable Banner Library */}
            <div className="pt-2 border-t border-white/10">
              <span className="text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider block mb-2">
                Saved Banner Library ({bannerLibrary?.length || 0})
              </span>
              {bannerLibrary && bannerLibrary.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                  {bannerLibrary.map((b) => {
                    const isCurrent = bottomBanner.url === b.url;
                    return (
                      <div
                        key={b.assetId}
                        onClick={() =>
                          onUpdateBranding({
                            bottomBannerUrl: b.url,
                            bottomBannerAssetId: b.assetId,
                            bottomBannerVisible: true,
                          })
                        }
                        style={{
                          borderColor: isCurrent ? "#FFD700" : "#2D2E33",
                          backgroundColor: isCurrent ? "rgba(255, 215, 0, 0.15)" : "#151618",
                        }}
                        className="p-1 rounded-lg border cursor-pointer hover:border-yellow-400 transition-all flex flex-col justify-between"
                      >
                        <div className="h-10 w-full bg-black rounded flex items-center justify-center overflow-hidden">
                          <img
                            src={resolveUrl(b.url)}
                            alt="Saved banner"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <span className="text-[8px] text-white/70 truncate mt-1">
                          {b.title || b.assetId}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10px] text-white/40">Uploaded banners will appear here for one-click reuse.</p>
              )}
            </div>
          </div>

          {/* Section 2: Outer Decorative Frame */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#FF5A36]" />
                Outer Channel Frame
              </h4>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    frameSettings: { ...frame, enabled: frame.enabled === false },
                  })
                }
                className="text-[10px] text-[#FF5A36] font-bold hover:underline"
              >
                {frame.enabled !== false ? "Disable" : "Enable"}
              </button>
            </div>

            {/* Frame Background Color Presets */}
            <div>
              <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                Outer Background Color
              </label>
              <div className="flex items-center gap-1.5">
                {[
                  { name: "Channel Red", hex: "#CC0000" },
                  { name: "Deep Crimson", hex: "#8B0000" },
                  { name: "Dark News", hex: "#18181B" },
                  { name: "Indian Gold", hex: "#EAB308" },
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() =>
                      onUpdateBranding({
                        frameSettings: { ...frame, outerBgColor: c.hex },
                      })
                    }
                    style={{ backgroundColor: c.hex }}
                    className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                      (frame.outerBgColor || "#CC0000") === c.hex ? "border-white shadow-md scale-110" : "border-white/20"
                    }`}
                    title={c.name}
                  />
                ))}
                <input
                  type="color"
                  value={frame.outerBgColor || "#CC0000"}
                  onChange={(e) =>
                    onUpdateBranding({
                      frameSettings: { ...frame, outerBgColor: e.target.value },
                    })
                  }
                  className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer ml-auto"
                />
              </div>
            </div>

            {/* Frame Border Color Presets */}
            <div>
              <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                Inset Border Color
              </label>
              <div className="flex items-center gap-1.5">
                {[
                  { name: "Yellow Gold", hex: "#FFD700" },
                  { name: "Pure White", hex: "#FFFFFF" },
                  { name: "Signal Red", hex: "#EF4444" },
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() =>
                      onUpdateBranding({
                        frameSettings: { ...frame, borderColor: c.hex },
                      })
                    }
                    style={{ backgroundColor: c.hex }}
                    className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                      (frame.borderColor || "#FFD700") === c.hex ? "border-white shadow-md scale-110" : "border-white/20"
                    }`}
                    title={c.name}
                  />
                ))}
                <input
                  type="color"
                  value={frame.borderColor || "#FFD700"}
                  onChange={(e) =>
                    onUpdateBranding({
                      frameSettings: { ...frame, borderColor: e.target.value },
                    })
                  }
                  className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer ml-auto"
                />
              </div>
            </div>

            {/* Border Thickness */}
            <div>
              <div className="flex justify-between text-[10px] text-white/70 mb-0.5">
                <span>Border Thickness</span>
                <span className="font-bold text-white">{frame.borderThickness ?? 6}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={frame.borderThickness ?? 6}
                onChange={(e) =>
                  onUpdateBranding({
                    frameSettings: { ...frame, borderThickness: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#FF5A36]"
              />
            </div>
          </div>

          {/* Section 3: Top Headline Banner */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-3">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-yellow-400" />
              Top Headline Banner
            </h4>

            <div>
              <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                Headline Text
              </label>
              <input
                type="text"
                value={headline.text ?? "RED NEWS BHARAT"}
                onChange={(e) =>
                  onUpdateBranding({
                    headlineSettings: { ...headline, text: e.target.value },
                  })
                }
                placeholder="e.g. चक्रवात अलर्ट: ओडिशा व आंध्र में भारी बारिश"
                style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#FF5A36]"
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-[11px] text-white">Breaking News Tag</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    headlineSettings: {
                      ...headline,
                      showBreakingLabel: headline.showBreakingLabel === false,
                    },
                  })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                  headline.showBreakingLabel !== false ? "bg-red-600 text-white" : "bg-white/10 text-white/50"
                }`}
              >
                {headline.showBreakingLabel !== false ? "Active" : "Hidden"}
              </button>
            </div>
          </div>

          {/* Section 4: Channel Logo / Watermark */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF5A36]" />
                Channel Watermark
              </h4>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    logoVisible: !logo.visible,
                  })
                }
                className="text-[10px] text-[#FF5A36] font-bold hover:underline"
              >
                {logo.visible ? "Hide" : "Show"}
              </button>
            </div>

            {/* Logo Image & Upload */}
            <div>
              <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                Channel Logo
              </label>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadLogo(file);
                    e.target.value = "";
                  }
                }}
              />
              {logo.url ? (
                <div className="space-y-2">
                  <div className="h-16 bg-black/60 rounded-lg flex items-center justify-center p-2 border border-white/10">
                    <img
                      src={resolveUrl(logo.url)}
                      alt="Channel Logo"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={isUploadingLogo}
                      className="flex-1 py-1 rounded bg-[#FF5A36] text-white text-[10px] font-bold hover:opacity-90 transition-opacity"
                    >
                      {isUploadingLogo ? "Uploading..." : "Replace Logo"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateBranding({ logoUrl: null })}
                      className="px-2 py-1 rounded border border-red-500/30 text-rose-400 hover:bg-rose-500/10 text-[10px] font-bold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={isUploadingLogo}
                  className="w-full py-2.5 px-3 rounded-lg border-2 border-dashed border-yellow-400/60 hover:border-yellow-300 bg-black/40 hover:bg-black/60 text-yellow-300 text-[10px] font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  {isUploadingLogo ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-yellow-400" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5 text-yellow-400" />
                  )}
                  <span>{isUploadingLogo ? "Uploading Logo..." : "+ Upload Channel Logo"}</span>
                </button>
              )}
            </div>

            {/* Reusable Logo Library */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider block">
                  Saved Logo Library ({logoLibrary?.length || 0})
                </span>
                <span className="text-[9px] text-emerald-400 font-semibold">Auto-Synced</span>
              </div>
              {logoLibrary && logoLibrary.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                  {logoLibrary.map((l) => {
                    const isCurrent = logo.url === l.url;
                    return (
                      <div
                        key={l.assetId}
                        onClick={() =>
                          onUpdateBranding({
                            logoUrl: l.url,
                            logoAssetId: l.assetId,
                            logoVisible: true,
                          })
                        }
                        style={{
                          borderColor: isCurrent ? "#FFD700" : "#2D2E33",
                          backgroundColor: isCurrent ? "rgba(255, 215, 0, 0.15)" : "#151618",
                        }}
                        className="p-1 rounded-lg border cursor-pointer hover:border-yellow-400 transition-all flex flex-col justify-between group"
                      >
                        <div className="h-10 w-full bg-black/60 rounded flex items-center justify-center overflow-hidden p-1 relative">
                          <img
                            src={resolveUrl(l.url)}
                            alt="Saved logo"
                            className="h-full w-full object-contain"
                          />
                          {isCurrent && (
                            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 shadow" />
                          )}
                        </div>
                        <span className="text-[8px] text-white/70 truncate mt-1">
                          {l.title || l.assetId}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10px] text-white/40">Saved channel logos will appear here for 1-click reuse.</p>
              )}
            </div>

            {/* Logo Position Selector */}
            <div>
              <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                Logo Position
              </label>
              <div className="grid grid-cols-2 gap-1 text-[10px] font-bold">
                {[
                  { id: "top-left", name: "Top-Left" },
                  { id: "top-right", name: "Top-Right" },
                  { id: "bottom-left", name: "Bottom-Left" },
                  { id: "bottom-right", name: "Bottom-Right" },
                ].map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onUpdateBranding({ logoPosition: pos.id })}
                    style={{
                      backgroundColor: logo.position === pos.id ? "#FF5A36" : "#141517",
                      color: logo.position === pos.id ? "#fff" : "#AAA5A0",
                    }}
                    className="py-1 rounded border border-white/10"
                  >
                    {pos.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Logo Opacity */}
            <div>
              <div className="flex justify-between text-[10px] text-white/70 mb-0.5">
                <span>Opacity</span>
                <span className="font-bold text-white">{Math.round(logo.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.0}
                step={0.05}
                value={logo.opacity}
                onChange={(e) =>
                  onUpdateBranding({
                    logoOpacity: Number(e.target.value),
                  })
                }
                className="w-full accent-[#FF5A36]"
              />
            </div>
          </div>

          {/* Section 5: Captions & Subtitles (Position, Visibility & Styling) */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-yellow-400" />
                Captions & Subtitles
              </h4>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    subtitleSettings: {
                      ...subtitleSettings,
                      enabled: !subtitlesEnabled,
                    },
                  })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                  subtitlesEnabled ? "bg-emerald-600 text-white" : "bg-red-600/80 text-white"
                }`}
              >
                {subtitlesEnabled ? "ON" : "OFF"}
              </button>
            </div>

            {/* Horizontal X Slider & Presets */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-white/70">
                <span>Horizontal Position (X)</span>
                <span className="font-bold text-white">{subtitlePosX}% from left</span>
              </div>
              <input
                type="range"
                min={10}
                max={90}
                step={1}
                value={subtitlePosX}
                onChange={(e) =>
                  onUpdateBranding({
                    subtitleSettings: {
                      ...subtitleSettings,
                      positionX: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[#FF5A36]"
              />
              <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
                {[
                  { label: "Left", pos: 25 },
                  { label: "Center", pos: 50 },
                  { label: "Right", pos: 75 },
                ].map((p) => {
                  const isCurrent = Math.abs(subtitlePosX - p.pos) <= 5;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        onUpdateBranding({
                          subtitleSettings: {
                            ...subtitleSettings,
                            positionX: p.pos,
                          },
                        })
                      }
                      style={{
                        backgroundColor: isCurrent ? "#FF5A36" : "#141517",
                        color: isCurrent ? "#fff" : "#AAA5A0",
                      }}
                      className="py-0.5 rounded border border-white/10 transition-colors"
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vertical Y Slider & Presets */}
            <div className="space-y-1 pt-2 border-t border-white/5">
              <div className="flex justify-between text-[10px] text-white/70">
                <span>Vertical Position (Y)</span>
                <span className="font-bold text-white">{subtitlePosY}% from top</span>
              </div>
              <input
                type="range"
                min={15}
                max={85}
                step={1}
                value={subtitlePosY}
                onChange={(e) =>
                  onUpdateBranding({
                    subtitleSettings: {
                      ...subtitleSettings,
                      positionY: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[#FF5A36]"
              />
              <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
                {[
                  { label: "Top", pos: 22 },
                  { label: "Middle", pos: 50 },
                  { label: "Bottom", pos: 78 },
                ].map((p) => {
                  const isCurrent = Math.abs(subtitlePosY - p.pos) <= 6;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        onUpdateBranding({
                          subtitleSettings: {
                            ...subtitleSettings,
                            positionY: p.pos,
                          },
                        })
                      }
                      style={{
                        backgroundColor: isCurrent ? "#FF5A36" : "#141517",
                        color: isCurrent ? "#fff" : "#AAA5A0",
                      }}
                      className="py-0.5 rounded border border-white/10 transition-colors"
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Box Width / Sizing Adjustments */}
            <div className="space-y-1 pt-2 border-t border-white/5">
              <div className="flex justify-between text-[10px] text-white/70">
                <span>Box Width (% of Screen)</span>
                <span className="font-bold text-white">{subtitleBoxWidth}%</span>
              </div>
              <input
                type="range"
                min={35}
                max={96}
                step={1}
                value={subtitleBoxWidth}
                onChange={(e) =>
                  onUpdateBranding({
                    subtitleSettings: {
                      ...subtitleSettings,
                      boxWidthPercent: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[#FF5A36]"
              />
              <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
                {[
                  { label: "Compact", width: 55 },
                  { label: "Standard", width: 75 },
                  { label: "Wide", width: 88 },
                  { label: "Full", width: 95 },
                ].map((w) => (
                  <button
                    key={w.label}
                    type="button"
                    onClick={() =>
                      onUpdateBranding({
                        subtitleSettings: {
                          ...subtitleSettings,
                          boxWidthPercent: w.width,
                        },
                      })
                    }
                    style={{
                      backgroundColor: Math.abs(subtitleBoxWidth - w.width) <= 3 ? "#FF5A36" : "#141517",
                      color: Math.abs(subtitleBoxWidth - w.width) <= 3 ? "#fff" : "#AAA5A0",
                    }}
                    className="py-0.5 rounded border border-white/10"
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Size Adjustments */}
            <div className="space-y-1 pt-2 border-t border-white/5">
              <div className="flex justify-between text-[10px] text-white/70">
                <span>Font Size</span>
                <span className="font-bold text-white">{subtitleFontSize}px</span>
              </div>
              <input
                type="range"
                min={9}
                max={28}
                step={1}
                value={subtitleFontSize}
                onChange={(e) =>
                  onUpdateBranding({
                    subtitleSettings: {
                      ...subtitleSettings,
                      fontSize: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[#FF5A36]"
              />
              <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
                {[
                  { label: "Sm", size: 11 },
                  { label: "Med", size: 13 },
                  { label: "Lg", size: 16 },
                  { label: "XL", size: 20 },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() =>
                      onUpdateBranding({
                        subtitleSettings: {
                          ...subtitleSettings,
                          fontSize: s.size,
                        },
                      })
                    }
                    style={{
                      backgroundColor: subtitleFontSize === s.size ? "#FF5A36" : "#141517",
                      color: subtitleFontSize === s.size ? "#fff" : "#AAA5A0",
                    }}
                    className="py-0.5 rounded border border-white/10"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Color Presets & Picker */}
            <div className="space-y-1 pt-2 border-t border-white/5">
              <div className="flex justify-between text-[10px] text-white/70">
                <span>Text Color</span>
                <span className="font-mono text-[9px] text-yellow-400">{subtitleColor}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { name: "Gold", hex: "#FDE047" },
                  { name: "White", hex: "#FFFFFF" },
                  { name: "Cyan", hex: "#38BDF8" },
                  { name: "Orange", hex: "#FF5A36" },
                  { name: "Green", hex: "#4ADE80" },
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() =>
                      onUpdateBranding({
                        subtitleSettings: {
                          ...subtitleSettings,
                          textColor: c.hex,
                        },
                      })
                    }
                    style={{ backgroundColor: c.hex }}
                    className={`w-5 h-5 rounded-full border ${
                      subtitleColor.toLowerCase() === c.hex.toLowerCase() ? "border-white scale-110 shadow" : "border-white/20"
                    }`}
                    title={c.name}
                  />
                ))}
                <input
                  type="color"
                  value={subtitleColor.startsWith("#") ? subtitleColor : "#FDE047"}
                  onChange={(e) =>
                    onUpdateBranding({
                      subtitleSettings: {
                        ...subtitleSettings,
                        textColor: e.target.value,
                      },
                    })
                  }
                  className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer ml-auto"
                />
              </div>
            </div>

            {/* Caption Background Box (Toggle & Color) */}
            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-white block">Background Box</span>
                  <span className="text-[9px] text-white/50">
                    {subtitleBgEnabled ? "Backdrop active" : "Transparent outline"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBranding({
                      subtitleSettings: {
                        ...subtitleSettings,
                        bgEnabled: !subtitleBgEnabled,
                      },
                    })
                  }
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    subtitleBgEnabled ? "bg-emerald-600 text-white" : "bg-white/10 text-white/60"
                  }`}
                >
                  {subtitleBgEnabled ? "BOX ON" : "BOX OFF"}
                </button>
              </div>

              {subtitleBgEnabled && (
                <div className="flex items-center gap-1.5 pt-1">
                  {[
                    { val: "rgba(0,0,0,0.85)", color: "#111111" },
                    { val: "#000000", color: "#000000" },
                    { val: "rgba(139,0,0,0.9)", color: "#8B0000" },
                    { val: "rgba(15,23,42,0.95)", color: "#0F172A" },
                  ].map((bg) => (
                    <button
                      key={bg.val}
                      type="button"
                      onClick={() =>
                        onUpdateBranding({
                          subtitleSettings: {
                            ...subtitleSettings,
                            bgColor: bg.val,
                          },
                        })
                      }
                      style={{ backgroundColor: bg.color }}
                      className={`w-5 h-5 rounded border ${
                        subtitleBg === bg.val ? "border-yellow-400 scale-110" : "border-white/20"
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={subtitleBg.startsWith("#") ? subtitleBg : "#000000"}
                    onChange={(e) =>
                      onUpdateBranding({
                        subtitleSettings: {
                          ...subtitleSettings,
                          bgColor: e.target.value,
                        },
                      })
                    }
                    className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer ml-auto"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 1: Media Library & Search with 6 Addition Options */}
      {currentTab === "media" && (
        <div className="flex-1 flex flex-col min-h-0 p-3 overflow-hidden">
          {/* Target Scene & Multi-Media Mode Control Banner */}
          <div style={{ backgroundColor: "#151618", borderColor: "#2D2E33" }} className="p-2.5 rounded-xl border mb-2.5 space-y-2 shrink-0">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-yellow-400 block truncate">
                  Target: Scene #{selectedScene?.order || 1}
                </span>
                <span className="text-[10px] text-white/50">
                  {sceneMediaAssets.length} {sceneMediaAssets.length === 1 ? "visual asset" : "visual shots / assets"}
                </span>
              </div>

              {/* Mode Toggle: Replace vs Add More */}
              <div className="flex bg-black/60 p-0.5 rounded-lg border border-white/10 text-[9px] font-bold">
                <button
                  type="button"
                  onClick={() => onSetMediaTargetMode?.("replace")}
                  className={`px-2 py-0.5 rounded transition-all ${
                    mediaTargetMode === "replace"
                      ? "bg-[#FF5A36] text-white shadow"
                      : "text-white/60 hover:text-white"
                  }`}
                  title="Replace existing media in selected slot"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => onSetMediaTargetMode?.("add")}
                  className={`px-2 py-0.5 rounded transition-all ${
                    mediaTargetMode === "add"
                      ? "bg-emerald-600 text-white shadow"
                      : "text-white/60 hover:text-white"
                  }`}
                  title="Append another visual to this scene"
                >
                  + Add More
                </button>
              </div>
            </div>

            {mediaTargetMode === "add" ? (
              <div className="text-[10px] text-emerald-400 font-medium flex items-center gap-1.5 bg-emerald-500/10 p-1.5 rounded-lg border border-emerald-500/20">
                <Plus className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">Appending as Shot #{sceneMediaAssets.length + 1} to Scene #{selectedScene?.order || 1}</span>
              </div>
            ) : sceneMediaAssets.length > 1 ? (
              <div className="flex items-center gap-1 text-[9px] pt-1.5 border-t border-white/5 overflow-x-auto">
                <span className="text-white/50 shrink-0">Slot:</span>
                {sceneMediaAssets.map((_, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => onSelectMediaSlot?.(sIdx)}
                    className={`px-2 py-0.5 rounded border transition-all shrink-0 ${
                      selectedMediaSlot === sIdx
                        ? "bg-yellow-400/20 border-yellow-400 text-yellow-300 font-bold"
                        : "border-white/10 text-white/60 hover:text-white"
                    }`}
                  >
                    Shot #{sIdx + 1}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Scene Image Search Keyword for Browser Search */}
            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/50 flex items-center gap-1">
                  <Globe className="w-2.5 h-2.5 text-sky-400" />
                  Image Search Keyword
                </span>
                {sceneEnQuery && sceneHiQuery && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setBrowserKeyword(sceneEnQuery)}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold transition-all ${
                        browserKeyword === sceneEnQuery
                          ? "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                          : "bg-black/40 text-white/50 hover:text-white border border-white/10"
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setBrowserKeyword(sceneHiQuery)}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold transition-all ${
                        browserKeyword === sceneHiQuery
                          ? "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                          : "bg-black/40 text-white/50 hover:text-white border border-white/10"
                      }`}
                    >
                      HI
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={browserKeyword}
                  onChange={(e) => setBrowserKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && browserKeyword.trim()) {
                      e.preventDefault();
                      window.open(
                        `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(browserKeyword.trim())}`,
                        "_blank",
                        "noopener,noreferrer"
                      );
                    }
                  }}
                  placeholder="Enter keyword to search on browser..."
                  style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                  className="flex-1 min-w-0 px-2 py-1 rounded-md border text-[11px] select-text focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  disabled={!browserKeyword.trim()}
                  onClick={() => {
                    if (!browserKeyword.trim()) return;
                    navigator.clipboard?.writeText(browserKeyword.trim()).catch(() => {});
                    setCopiedKeyword(true);
                    setTimeout(() => setCopiedKeyword(false), 1500);
                  }}
                  title="Copy search keyword"
                  className="p-1.5 rounded-md bg-black/50 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white disabled:opacity-40 shrink-0 transition-all"
                >
                  {copiedKeyword ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  disabled={!browserKeyword.trim()}
                  onClick={() => {
                    if (!browserKeyword.trim()) return;
                    window.open(
                      `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(browserKeyword.trim())}`,
                      "_blank",
                      "noopener,noreferrer"
                    );
                  }}
                  title="Search images in browser (Google Images)"
                  className="px-2 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold flex items-center gap-1 disabled:opacity-40 shrink-0 transition-all"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Browser</span>
                </button>
              </div>
            </div>
          </div>

          {/* Sub-tab 6-Option Navigation Bar */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#141517] rounded-xl border border-white/5 mb-3 shrink-0">
            {[
              { id: "search", label: "Search", icon: Search },
              { id: "upload", label: "Upload", icon: UploadCloud },
              { id: "ai", label: "AI Image", icon: Sparkles },
              { id: "url", label: "Web URL", icon: Link },
              { id: "library", label: "Library", icon: FolderOpen },
              { id: "backdrops", label: "Backdrop", icon: Palette },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = currentMediaSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMediaTab(tab.id);
                    setAiError(null);
                    setAiSuccessMsg(null);
                    setUrlError(null);
                    setUrlSuccessMsg(null);
                  }}
                  className={`px-1.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                    isActive
                      ? "bg-[#FF5A36] text-white shadow-sm"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-Tab 1: Stock Media Search */}
          {currentMediaSubTab === "search" && (
            <div className="flex-1 flex flex-col min-h-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onTriggerSearch();
                }}
                className="flex gap-2 mb-2 shrink-0"
              >
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#AAA5A0] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search images & footage..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#FF5A36]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => onSearchChange("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  style={{ backgroundColor: "#FF5A36", color: "#fff" }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50 shrink-0"
                >
                  {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Go"}
                </button>
              </form>

              {/* Type Filter Chips */}
              <div className="flex items-center gap-1 mb-2 shrink-0">
                {[
                  { id: "all", label: "All Media" },
                  { id: "image", label: "📷 Photos" },
                  { id: "video", label: "🎬 Videos" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSearchFilterType(f.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
                      searchFilterType === f.id
                        ? "bg-white/20 text-white border border-white/20"
                        : "text-white/50 hover:text-white/80 border border-transparent"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Quick News Topics Chips */}
              <div className="mb-2 shrink-0">
                <span className="text-[9px] uppercase font-bold text-white/40 block mb-1">
                  Quick News Topics:
                </span>
                <div className="flex flex-wrap gap-1">
                  {[
                    { label: "🔥 Breaking", q: "breaking news broadcast" },
                    { label: "🚨 Police / Accident", q: "police road accident" },
                    { label: "🏛️ Parliament", q: "parliament building india" },
                    { label: "🌧️ Weather", q: "storm weather rain" },
                    { label: "🏥 Hospital", q: "hospital ambulance emergency" },
                    { label: "🚗 Traffic", q: "highway road traffic" },
                    { label: "📈 Economy", q: "stock market economy finance" },
                    { label: "🌾 Agriculture", q: "indian farmer agriculture" },
                  ].map((topic) => (
                    <button
                      key={topic.label}
                      type="button"
                      onClick={() => {
                        onSearchChange(topic.q);
                        setTimeout(() => {
                          onTriggerSearch();
                        }, 50);
                      }}
                      className="px-1.5 py-0.5 rounded bg-black/40 hover:bg-[#FF5A36]/20 border border-white/5 text-[9px] text-white/70 hover:text-white hover:border-[#FF5A36]/40 transition-all"
                    >
                      {topic.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Results Grid */}
              <div className="flex-1 overflow-y-auto min-h-0 pr-1 space-y-2">
                {isSearching ? (
                  <div className="p-8 text-center text-xs text-[#AAA5A0]">
                    <Loader2 className="w-5 h-5 animate-spin text-[#FF5A36] mx-auto mb-2" />
                    Searching media libraries...
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#AAA5A0] space-y-1">
                    <Search className="w-6 h-6 text-white/20 mx-auto mb-1" />
                    <p className="font-semibold text-white/80">Search Media Libraries</p>
                    <p className="text-[10px] text-white/50">
                      Type keywords or tap a quick topic chip above to find licensed stock images and video clips.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {searchResults
                      .filter((asset) => {
                        if (searchFilterType === "all") return true;
                        const isVideo = asset.mediaType === "video" || asset.url?.match(/\.(mp4|webm|mov)/i);
                        return searchFilterType === "video" ? isVideo : !isVideo;
                      })
                      .map((asset) => {
                        const isCurrentActive =
                          scenes[selectedSceneIndex]?.mediaAsset?.url === asset.url ||
                          scenes[selectedSceneIndex]?.mediaAsset?.assetId === asset.assetId;
                        const isVideo = asset.mediaType === "video" || asset.url?.match(/\.(mp4|webm|mov)/i);

                        return (
                          <div
                            key={asset.assetId || asset.url}
                            style={{ backgroundColor: "#151618", borderColor: isCurrentActive ? "#FF5A36" : "#2D2E33" }}
                            className={`group relative rounded-lg border overflow-hidden flex flex-col cursor-pointer transition-all ${
                              isCurrentActive ? "ring-2 ring-[#FF5A36]" : "hover:border-[#FF5A36]"
                            }`}
                            onClick={() => handleSelectWithMode(asset)}
                          >
                            <div className="aspect-[9/16] relative overflow-hidden bg-black flex items-center justify-center">
                              <img
                                src={asset.previewUrl || asset.url}
                                alt={asset.title}
                                referrerPolicy="no-referrer"
                                crossOrigin="anonymous"
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute top-1 left-1 flex gap-1 items-center">
                                <span className="px-1 py-0.2 rounded text-[8px] font-bold uppercase bg-black/70 text-white">
                                  {asset.provider}
                                </span>
                                {isVideo && (
                                  <span className="px-1 py-0.2 rounded text-[8px] font-bold bg-[#FF5A36] text-white flex items-center gap-0.5">
                                    <Play className="w-2 h-2 fill-current" /> VIDEO
                                  </span>
                                )}
                              </div>
                              {isCurrentActive && (
                                <div className="absolute inset-0 bg-[#FF5A36]/30 flex items-center justify-center">
                                  <span className="px-2 py-0.5 rounded bg-black/80 text-white text-[9px] font-bold flex items-center gap-1 border border-[#FF5A36]">
                                    <Check className="w-3 h-3 text-[#FF5A36]" /> ACTIVE
                                  </span>
                                </div>
                              )}
                            </div>
                            <div style={{ backgroundColor: "#1F2024" }} className="p-1.5 flex items-center justify-between gap-1">
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-medium text-white truncate">{asset.title}</p>
                                <span className="text-[9px] text-emerald-400 font-bold block mt-0.5">
                                  {isCurrentActive ? "Active" : (mediaTargetMode === "add" ? "+ Add as Shot" : "Click to assign")}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectWithMode(asset, "add");
                                }}
                                className="p-1 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white shrink-0 shadow transition-all hover:scale-105"
                                title="Add as another shot to this scene"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sub-Tab 2: Device Upload */}
          {currentMediaSubTab === "upload" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-3 pr-1">
              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    onUploadMedia(file);
                  }
                }}
                className={`border-2 border-dashed rounded-xl p-5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 ${
                  isDraggingOver
                    ? "border-[#FF5A36] bg-[#FF5A36]/10 scale-[1.01]"
                    : "border-white/15 bg-black/30 hover:border-white/30 hover:bg-black/40"
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadMedia(file);
                      e.target.value = "";
                    }
                  }}
                />
                <div className="w-10 h-10 rounded-full bg-[#FF5A36]/15 flex items-center justify-center text-[#FF5A36]">
                  {isUploading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-5 h-5" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-white">
                    {isUploading ? "Uploading & Framing Asset..." : "Drop media here or browse"}
                  </p>
                  <p className="text-[10px] text-white/50">
                    Supports Photos (PNG, JPG, WebP) and Videos (MP4, WebM, MOV)
                  </p>
                </div>
              </div>

              {/* Dedicated Upload Buttons */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 block">
                  Select by Media Type:
                </span>

                {/* Photo Upload */}
                <input
                  type="file"
                  ref={photoInputRef}
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadMedia(file);
                      e.target.value = "";
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => photoInputRef.current?.click()}
                  className="w-full p-2.5 rounded-xl border border-white/10 bg-[#202125] hover:bg-[#25272C] hover:border-[#FF5A36]/50 flex items-center justify-between transition-all group disabled:opacity-50"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-white">Upload Photo</p>
                      <p className="text-[10px] text-white/40">PNG, JPG, WebP (High Resolution)</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-white/30 group-hover:text-white" />
                </button>

                {/* Video Footage Upload */}
                <input
                  type="file"
                  ref={videoInputRef}
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadMedia(file);
                      e.target.value = "";
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => videoInputRef.current?.click()}
                  className="w-full p-2.5 rounded-xl border border-white/10 bg-[#202125] hover:bg-[#25272C] hover:border-[#FF5A36]/50 flex items-center justify-between transition-all group disabled:opacity-50"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Film className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-white">Upload Video Footage</p>
                      <p className="text-[10px] text-white/40">MP4, WebM, MOV clips</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-white/30 group-hover:text-white" />
                </button>
              </div>

              {/* Safe Framing Tip */}
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-200/80 leading-relaxed">
                💡 <span className="font-bold text-amber-200">Broadcast Safe Framing:</span> Uploaded images and video clips are automatically centered and framed to fit the 9:16 safe area without stretching or distorting.
              </div>
            </div>
          )}

          {/* Sub-Tab 3: AI Image Generator (Pollinations Flux AI) */}
          {currentMediaSubTab === "ai" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-3 pr-1">
              <div className="flex items-center justify-between p-2 rounded-lg bg-gradient-to-r from-amber-500/15 to-transparent border border-amber-500/20">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-bold text-white">Flux AI Visual Generator</span>
                </div>
                <span className="text-[9px] font-bold text-amber-300 uppercase px-1.5 py-0.5 rounded bg-amber-500/20">
                  9:16 Vertical
                </span>
              </div>

              {/* Pre-fill Quick Buttons */}
              <div>
                <span className="text-[9px] uppercase font-bold text-white/40 block mb-1">
                  Quick Prompt Fill:
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const text = scenes[selectedSceneIndex]?.spokenText || scenes[selectedSceneIndex]?.text || "";
                      if (text) setAiPrompt(text);
                    }}
                    className="flex-1 px-2 py-1 rounded-lg bg-black/40 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-white/80 flex items-center justify-center gap-1 transition-all"
                  >
                    ⚡ Use Scene Script
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const headline = project?.headline || brandingConfig?.headlineSettings?.text || project?.topic || "";
                      if (headline) setAiPrompt(headline);
                    }}
                    className="flex-1 px-2 py-1 rounded-lg bg-black/40 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-white/80 flex items-center justify-center gap-1 transition-all"
                  >
                    📰 Use Headline
                  </button>
                </div>
              </div>

              {/* Prompt Textarea */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAA5A0] mb-1">
                  News Visual Prompt
                </label>
                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe the news visual (e.g. Indian police checkpost on rainy highway, red warning siren lights...)"
                  style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                  className="w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#FF5A36] leading-relaxed resize-none"
                />
              </div>

              {/* Style Presets */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAA5A0] mb-1.5">
                  Editorial Style Preset
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "photojournalism", name: "Photojournalism", desc: "Realistic press photo" },
                    { id: "cinematic", name: "Cinematic", desc: "Dramatic lighting & depth" },
                    { id: "studio", name: "Studio Broadcast", desc: "News anchor graphics" },
                    { id: "illustration", name: "Editorial Art", desc: "Modern newspaper vector" },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setAiStyle(st.id)}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        aiStyle === st.id
                          ? "bg-[#FF5A36]/15 border-[#FF5A36] text-white"
                          : "bg-black/30 border-white/5 text-white/60 hover:text-white hover:bg-black/50"
                      }`}
                    >
                      <span className="text-[10px] font-bold block">{st.name}</span>
                      <span className="text-[8px] text-white/40 block mt-0.5">{st.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Error Message */}
              {aiError && (
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[10px]">
                  {aiError}
                </div>
              )}

              {/* Success Message */}
              {aiSuccessMsg && (
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {aiSuccessMsg}
                </div>
              )}

              {/* Generate Button */}
              <button
                type="button"
                disabled={isGeneratingAi || !aiPrompt.trim()}
                onClick={async () => {
                  setAiError(null);
                  setAiSuccessMsg(null);
                  try {
                    await onGenerateAiImage({ prompt: aiPrompt.trim(), style: aiStyle });
                    setAiSuccessMsg("AI Visual generated and assigned to Scene!");
                  } catch (err) {
                    setAiError(err?.data?.message || err?.message || "Failed to generate AI visual. Please retry.");
                  }
                }}
                className="w-full py-2.5 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-[#FF5A36] to-amber-500 hover:opacity-95 disabled:opacity-40 flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                {isGeneratingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating 9:16 AI Image...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    Generate 9:16 Vertical Image
                  </>
                )}
              </button>
            </div>
          )}

          {/* Sub-Tab 4: Web URL Import */}
          {currentMediaSubTab === "url" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-3 pr-1">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAA5A0] mb-1">
                  Import Direct Web URL
                </label>
                <div className="relative">
                  <Link className="w-3.5 h-3.5 text-[#AAA5A0] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    placeholder="https://example.com/footage.mp4 or photo.jpg"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      setUrlError(null);
                      setUrlSuccessMsg(null);
                    }}
                    style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                    className="w-full pl-8 pr-7 py-2 rounded-lg border text-xs focus:outline-none focus:border-[#FF5A36]"
                  />
                  {urlInput && (
                    <button
                      type="button"
                      onClick={() => setUrlInput("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {urlError && (
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[10px]">
                  {urlError}
                </div>
              )}

              {urlSuccessMsg && (
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {urlSuccessMsg}
                </div>
              )}

              <button
                type="button"
                disabled={isImportingUrl || !urlInput.trim()}
                onClick={async () => {
                  setUrlError(null);
                  setUrlSuccessMsg(null);
                  try {
                    await onImportMediaUrl(urlInput.trim());
                    setUrlSuccessMsg("Web media imported and assigned to Scene!");
                    setUrlInput("");
                  } catch (err) {
                    setUrlError(err?.data?.message || err?.message || "Failed to import media from URL.");
                  }
                }}
                className="w-full py-2 rounded-xl font-bold text-xs text-white bg-[#FF5A36] hover:bg-[#e04f2f] disabled:opacity-40 flex items-center justify-center gap-1.5 transition-all shadow-sm"
              >
                {isImportingUrl ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Downloading & Processing...
                  </>
                ) : (
                  <>
                    <Globe className="w-3.5 h-3.5" />
                    Import & Assign to Scene
                  </>
                )}
              </button>

              {/* Supported Platforms / URLs */}
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5 text-[10px] text-white/60">
                <span className="font-bold text-white/90 block mb-1">Supported Link Sources:</span>
                <p>• Direct MP4, WebM, or MOV video links</p>
                <p>• Direct JPG, PNG, or WebP photo URLs</p>
                <p>• News website image CDN links & press releases</p>
                <p>• Fast editorial caching to workspace storage</p>
              </div>
            </div>
          )}

          {/* Sub-Tab 5: Workspace Media Library */}
          {currentMediaSubTab === "library" && (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Library Search & Filter */}
              <div className="space-y-1.5 mb-2 shrink-0">
                <div className="relative">
                  <Search className="w-3 h-3 text-[#AAA5A0] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search workspace media..."
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                    className="w-full pl-7 pr-3 py-1 rounded-lg border text-[11px] focus:outline-none focus:border-[#FF5A36]"
                  />
                </div>

                <div className="flex items-center justify-between text-[10px]">
                  <div className="flex gap-1">
                    {[
                      { id: "all", label: "All" },
                      { id: "image", label: "Photos" },
                      { id: "video", label: "Videos" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setLibraryTypeFilter(f.id)}
                        className={`px-2 py-0.5 rounded text-[9px] font-bold transition-all ${
                          libraryTypeFilter === f.id
                            ? "bg-white/20 text-white"
                            : "text-white/40 hover:text-white/70"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-white/40 text-[9px]">
                    {mediaLibrary.length} assets
                  </span>
                </div>
              </div>

              {/* Media Library Grid */}
              <div className="flex-1 overflow-y-auto min-h-0 pr-1 space-y-2">
                {mediaLibrary.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#AAA5A0] space-y-1">
                    <FolderOpen className="w-6 h-6 text-white/20 mx-auto mb-1" />
                    <p className="font-semibold text-white/80">Workspace Library Empty</p>
                    <p className="text-[10px] text-white/50">
                      Upload files, generate AI visuals, or import links to build your reusable library.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {mediaLibrary
                      .filter((item) => {
                        if (libraryTypeFilter === "image" && item.mediaType === "video") return false;
                        if (libraryTypeFilter === "video" && item.mediaType !== "video") return false;
                        if (librarySearch.trim()) {
                          const q = librarySearch.toLowerCase();
                          return (item.title || "").toLowerCase().includes(q) || (item.assetId || "").toLowerCase().includes(q);
                        }
                        return true;
                      })
                      .map((item) => {
                        const isCurrentActive =
                          scenes[selectedSceneIndex]?.mediaAsset?.url === item.url ||
                          scenes[selectedSceneIndex]?.mediaAsset?.assetId === item.assetId;
                        const isVideo = item.mediaType === "video" || item.url?.match(/\.(mp4|webm|mov)/i);

                        return (
                          <div
                            key={item.assetId}
                            style={{ backgroundColor: "#151618", borderColor: isCurrentActive ? "#FF5A36" : "#2D2E33" }}
                            className={`group relative rounded-lg border overflow-hidden flex flex-col cursor-pointer transition-all ${
                              isCurrentActive ? "ring-2 ring-[#FF5A36]" : "hover:border-[#FF5A36]"
                            }`}
                            onClick={() => handleSelectWithMode(item)}
                          >
                            <div className="aspect-[9/16] relative overflow-hidden bg-black flex items-center justify-center">
                              {isVideo ? (
                                <video
                                  src={resolveUrl(item.url)}
                                  muted
                                  playsInline
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <img
                                  src={resolveUrl(item.previewUrl || item.url)}
                                  alt={item.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                              )}
                              <div className="absolute top-1 left-1 flex gap-1 items-center">
                                <span className="px-1 py-0.2 rounded text-[7px] font-bold uppercase bg-black/80 text-white/80">
                                  {item.provider || (isVideo ? "VIDEO" : "IMAGE")}
                                </span>
                              </div>
                              {isCurrentActive && (
                                <div className="absolute inset-0 bg-[#FF5A36]/30 flex items-center justify-center">
                                  <span className="px-2 py-0.5 rounded bg-black/80 text-white text-[9px] font-bold flex items-center gap-1 border border-[#FF5A36]">
                                    <Check className="w-3 h-3 text-[#FF5A36]" /> ACTIVE
                                  </span>
                                </div>
                              )}
                            </div>
                            <div style={{ backgroundColor: "#1F2024" }} className="p-1.5 flex items-center justify-between gap-1">
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-medium text-white truncate">{item.title}</p>
                                <span className="text-[8px] text-white/40 block mt-0.5">
                                  {item.license || "Newsroom Library"}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectWithMode(item, "add");
                                }}
                                className="p-1 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white shrink-0 shadow transition-all hover:scale-105"
                                title="Add as another shot to this scene"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sub-Tab 6: Studio Backdrops (Broadcast Gradients & Custom Solids) */}
          {currentMediaSubTab === "backdrops" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-3 pr-1">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAA5A0] block mb-1.5">
                  Curated Broadcast Backdrops (1-Click)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "red_alert", name: "Breaking Red", c1: "#8B0000", c2: "#1A0000", preview: "linear-gradient(180deg, #8B0000 0%, #1A0000 100%)", tag: "Breaking News" },
                    { id: "studio_navy", name: "Studio Navy", c1: "#0F1E36", c2: "#060B14", preview: "linear-gradient(180deg, #0F1E36 0%, #060B14 100%)", tag: "Prime Time" },
                    { id: "carbon_slate", name: "Carbon Slate", c1: "#252730", c2: "#0E0F12", preview: "linear-gradient(180deg, #252730 0%, #0E0F12 100%)", tag: "Neutral News" },
                    { id: "amber_gold", name: "Amber Alert", c1: "#78350F", c2: "#120902", preview: "linear-gradient(180deg, #78350F 0%, #120902 100%)", tag: "Urgent Alert" },
                    { id: "cyber_cyan", name: "Cyber Cyan", c1: "#0D3339", c2: "#051316", preview: "linear-gradient(180deg, #0D3339 0%, #051316 100%)", tag: "Tech / Science" },
                    { id: "emerald_finance", name: "Market Green", c1: "#063A24", c2: "#02140D", preview: "linear-gradient(180deg, #063A24 0%, #02140D 100%)", tag: "Finance / Business" },
                    { id: "royal_purple", name: "Special Report", c1: "#3B0764", c2: "#10021D", preview: "linear-gradient(180deg, #3B0764 0%, #10021D 100%)", tag: "Deep Dive" },
                    { id: "oled_black", name: "OLED Pitch", c1: "#15161A", c2: "#050505", preview: "linear-gradient(180deg, #15161A 0%, #050505 100%)", tag: "Clean Contrast" },
                  ].map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      disabled={isCreatingBackdrop}
                      onClick={() => onCreateBackdrop({ color1: bg.c1, color2: bg.c2, name: bg.name })}
                      className="group relative rounded-xl border border-white/10 overflow-hidden flex flex-col text-left hover:border-[#FF5A36] transition-all"
                    >
                      <div
                        style={{ background: bg.preview }}
                        className="aspect-[9/16] w-full flex items-center justify-center p-2 relative"
                      >
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-black/60 text-white/90">
                          {bg.tag}
                        </span>
                      </div>
                      <div className="p-1.5 bg-[#1F2024]">
                        <p className="text-[10px] font-bold text-white truncate">{bg.name}</p>
                        <span className="text-[8px] text-emerald-400 font-bold block mt-0.5">
                          Tap to apply
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Gradient Generator */}
              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white block">
                  Custom Studio Backdrop
                </span>

                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="text-[9px] text-white/50 block mb-0.5">Top Color</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={customC1}
                        onChange={(e) => setCustomC1(e.target.value)}
                        className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        value={customC1}
                        onChange={(e) => setCustomC1(e.target.value)}
                        className="w-full px-1.5 py-1 rounded bg-black/50 border border-white/10 text-[10px] text-white"
                      />
                    </div>
                  </div>

                  <div className="flex-1">
                    <label className="text-[9px] text-white/50 block mb-0.5">Bottom Color</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={customC2}
                        onChange={(e) => setCustomC2(e.target.value)}
                        className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        value={customC2}
                        onChange={(e) => setCustomC2(e.target.value)}
                        className="w-full px-1.5 py-1 rounded bg-black/50 border border-white/10 text-[10px] text-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[9px] text-white/50 block mb-0.5">Backdrop Title</label>
                  <input
                    type="text"
                    value={customBgName}
                    onChange={(e) => setCustomBgName(e.target.value)}
                    placeholder="e.g. Breaking Red Alert"
                    className="w-full px-2 py-1 rounded bg-black/50 border border-white/10 text-[10px] text-white"
                  />
                </div>

                <button
                  type="button"
                  disabled={isCreatingBackdrop}
                  onClick={() =>
                    onCreateBackdrop({
                      color1: customC1,
                      color2: customC2,
                      name: customBgName || "Custom Backdrop",
                    })
                  }
                  className="w-full py-2 rounded-lg font-bold text-[11px] text-white bg-[#FF5A36] hover:bg-[#e04f2f] disabled:opacity-50 flex items-center justify-center gap-1 transition-all"
                >
                  {isCreatingBackdrop ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Creating Backdrop...
                    </>
                  ) : (
                    <>
                      <Palette className="w-3.5 h-3.5" />
                      Generate Custom Backdrop
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content 2: Scenes List */}
      {currentTab === "scenes" && (
        <div className="flex-1 flex flex-col min-h-0 p-3">
          <div style={{ borderColor: "#2D2E33" }} className="flex items-center justify-between pb-2 border-b mb-2 shrink-0">
            <span className="text-[10px] uppercase font-bold text-[#AAA5A0] tracking-wider">
              Timeline Scene List
            </span>
            <button
              onClick={onAddScene}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FF5A36] hover:underline"
            >
              <Plus className="w-3 h-3" />
              Add Scene
            </button>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 space-y-2 pr-1">
            {scenes.map((scene, idx) => {
              const isSelected = selectedSceneIndex === idx;
              return (
                <div
                  key={scene.sceneId}
                  onClick={() => onSelectScene(idx)}
                  style={{
                    backgroundColor: isSelected ? "rgba(255, 90, 54, 0.15)" : "#202125",
                    borderColor: isSelected ? "#FF5A36" : "#2D2E33",
                  }}
                  className="p-2.5 rounded-xl border cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-[#F7F4EF]">
                      #{scene.order} {scene.sectionTitle || "Scene"}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/50 text-white/70">
                      {scene.duration}s
                    </span>
                  </div>
                  <p className="text-[11px] text-[#AAA5A0] line-clamp-2">{scene.narrationText}</p>
                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/5">
                    <span className="text-[9px] text-white/50">{scene.suggestedMediaType}</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReorderScene(idx, -1);
                        }}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-30 text-[#AAA5A0]"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReorderScene(idx, 1);
                        }}
                        disabled={idx === scenes.length - 1}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-30 text-[#AAA5A0]"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab Content 3: Voice */}
      {currentTab === "audio" && (
        <div className="flex-1 flex flex-col min-h-0 p-4 space-y-4">
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border">
            <h4 className="text-xs font-bold text-white mb-1 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-[#FF5A36]" />
              Piper Hindi Female Engine
            </h4>
            <p className="text-[11px] text-[#AAA5A0] mb-3">
              Model: <code className="text-white/80">hi_IN-priyamvada-medium</code>
            </p>
            <button
              onClick={onSynthesizeAllVoice}
              disabled={isGeneratingAllVoice}
              style={{ backgroundColor: "#FF5A36", color: "#fff" }}
              className="w-full py-2 rounded-lg hover:opacity-90 disabled:opacity-50 font-bold text-xs flex items-center justify-center gap-1.5 shadow"
            >
              {isGeneratingAllVoice ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Generating All Voices...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Synthesize Entire Script
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Tab Content 4: Background Music */}
      {currentTab === "music" && (
        <div className="flex-1 flex flex-col min-h-0 p-4 space-y-4 overflow-y-auto">
          {/* Hidden File Input for Custom Music Upload */}
          <input
            ref={musicInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadMusic(file);
                e.target.value = "";
              }
            }}
          />

          {/* Master BGM Controls & Ducking Info */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[#FF5A36]" />
                Background News Music
              </h4>
              <button
                type="button"
                onClick={() => {
                  if (selectedMusic?.enabled) {
                    onSelectMusic({ ...selectedMusic, enabled: false });
                  } else if (selectedMusic?.fileUrl) {
                    onSelectMusic({ ...selectedMusic, enabled: true });
                  } else if (musicTracks.length > 0) {
                    onSelectMusic({
                      title: musicTracks[0].title,
                      fileUrl: musicTracks[0].fileUrl,
                      volume: 0.12,
                      enabled: true,
                    });
                  }
                }}
                className={`text-[10px] font-bold px-2 py-0.5 rounded transition-colors ${
                  selectedMusic?.enabled ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-white/10 text-white/60"
                }`}
              >
                {selectedMusic?.enabled ? "Music Active" : "Music Muted"}
              </button>
            </div>

            {/* Volume Slider */}
            <div>
              <div className="flex justify-between items-center text-[10px] text-white/70 mb-1">
                <span className="flex items-center gap-1">
                  {selectedMusic?.enabled ? (
                    <Volume2 className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <VolumeX className="w-3 h-3 text-white/40" />
                  )}
                  BGM Bed Volume
                </span>
                <span className="font-bold text-white font-mono">
                  {Math.round((selectedMusic?.volume ?? 0.12) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.02}
                max={0.5}
                step={0.01}
                value={selectedMusic?.volume ?? 0.12}
                onChange={(e) => {
                  const vol = Number(e.target.value);
                  onSelectMusic({
                    title: selectedMusic?.title || (musicTracks[0]?.title || "News Pulse"),
                    fileUrl: selectedMusic?.fileUrl || (musicTracks[0]?.fileUrl || "/api/v1/video-projects/music/news_pulse.mp3"),
                    volume: vol,
                    enabled: true,
                  });
                }}
                className="w-full accent-[#FF5A36] h-1.5 bg-black/40 rounded-lg cursor-pointer"
              />
              <span className="text-[9px] text-[#AAA5A0] block mt-1">
                Recommended 10-15% for optimal voice-over clarity.
              </span>
            </div>

            {/* Broadcast Sidechain Ducking Notice */}
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 text-[10px] text-white/70 space-y-0.5">
              <span className="font-bold text-yellow-400 block flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-yellow-400" />
                Automatic Sidechain Audio Ducking
              </span>
              <p className="text-[9px] text-white/60 leading-tight">
                Music level automatically lowers whenever Hindi voice narration is speaking, and gently rises back during pauses.
              </p>
            </div>
          </div>

          {/* Upload Custom Music Card */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-2">
            <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider block">
              Upload Custom Track
            </span>
            <button
              type="button"
              onClick={() => musicInputRef.current?.click()}
              disabled={isUploadingMusic}
              className="w-full py-2.5 px-3 rounded-lg border-2 border-dashed border-emerald-400/60 hover:border-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[11px] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow"
            >
              {isUploadingMusic ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{isUploadingMusic ? "Uploading Music..." : "+ Upload Music (MP3, WAV, M4A)"}</span>
            </button>
            <p className="text-[9px] text-[#AAA5A0] text-center">
              Upload your own channel theme, intro jingle, or background tune.
            </p>
          </div>

          {/* Track Selection List */}
          <div className="space-y-3">
            {/* Option: No Background Music */}
            <div
              onClick={() => onSelectMusic(null)}
              style={{
                backgroundColor: !selectedMusic?.enabled ? "rgba(255, 90, 54, 0.15)" : "#151618",
                borderColor: !selectedMusic?.enabled ? "#FF5A36" : "#2D2E33",
              }}
              className="p-2.5 rounded-xl border cursor-pointer flex items-center justify-between hover:border-white/30 transition-all"
            >
              <div>
                <span className="text-xs font-bold text-white block">No Background Music</span>
                <span className="text-[10px] text-white/50">Spoken voice narration only</span>
              </div>
              {!selectedMusic?.enabled && <Check className="w-4 h-4 text-[#FF5A36]" />}
            </div>

            {/* Custom Uploaded Tracks (if any) */}
            {musicTracks.some((t) => !t.isPreset) && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                  My Custom Tracks
                </span>
                <div className="space-y-1.5">
                  {musicTracks
                    .filter((t) => !t.isPreset)
                    .map((track) => {
                      const isSelected = selectedMusic?.enabled && selectedMusic?.fileUrl === track.fileUrl;
                      const isPreviewing = previewTrackUrl === track.fileUrl;
                      return (
                        <div
                          key={track.id}
                          onClick={() =>
                            onSelectMusic({
                              title: track.title,
                              fileUrl: track.fileUrl,
                              volume: selectedMusic?.volume ?? 0.12,
                              enabled: true,
                            })
                          }
                          style={{
                            backgroundColor: isSelected ? "rgba(16, 185, 129, 0.15)" : "#151618",
                            borderColor: isSelected ? "#10B981" : "#2D2E33",
                          }}
                          className="p-2.5 rounded-xl border cursor-pointer flex items-center justify-between transition-all hover:border-emerald-400 group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {/* Audition Play/Pause Preview Button */}
                            <button
                              type="button"
                              onClick={(e) => togglePreviewTrack(e, track.fileUrl)}
                              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                isPreviewing ? "bg-emerald-500 text-black shadow-lg animate-pulse" : "bg-black/60 text-white/80 hover:bg-emerald-500 hover:text-black border border-white/10"
                              }`}
                              title={isPreviewing ? "Stop Preview" : "Listen Preview"}
                            >
                              {isPreviewing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                            </button>
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-white block truncate">{track.title}</span>
                              <span className="text-[10px] text-emerald-400">Custom Upload · Audio Loop</span>
                            </div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Curated Broadcast News Beds */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider block">
                Broadcast News Beds ({musicTracks.filter((t) => t.isPreset).length})
              </span>
              <div className="space-y-1.5">
                {musicTracks
                  .filter((t) => t.isPreset)
                  .map((track) => {
                    const isSelected = selectedMusic?.enabled && selectedMusic?.fileUrl === track.fileUrl;
                    const isPreviewing = previewTrackUrl === track.fileUrl;
                    return (
                      <div
                        key={track.id}
                        onClick={() =>
                          onSelectMusic({
                            title: track.title,
                            fileUrl: track.fileUrl,
                            volume: selectedMusic?.volume ?? 0.12,
                            enabled: true,
                          })
                        }
                        style={{
                          backgroundColor: isSelected ? "rgba(255, 90, 54, 0.15)" : "#151618",
                          borderColor: isSelected ? "#FF5A36" : "#2D2E33",
                        }}
                        className="p-2.5 rounded-xl border cursor-pointer flex items-center justify-between transition-all hover:border-[#FF5A36] group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {/* Audition Play/Pause Preview Button */}
                          <button
                            type="button"
                            onClick={(e) => togglePreviewTrack(e, track.fileUrl)}
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              isPreviewing ? "bg-[#FF5A36] text-white shadow-lg animate-pulse" : "bg-black/60 text-white/80 hover:bg-[#FF5A36] hover:text-white border border-white/10"
                            }`}
                            title={isPreviewing ? "Stop Preview" : "Listen Preview"}
                          >
                            {isPreviewing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                          </button>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-white block truncate">{track.title}</span>
                            <span className="text-[10px] text-amber-400">{track.genre} • Broadcast Bed</span>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-[#FF5A36] shrink-0 ml-2" />}
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

