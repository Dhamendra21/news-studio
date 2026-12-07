"use client";

import { useState } from "react";
import {
  Mic,
  Image as ImageIcon,
  Type,
  Clock,
  Sparkles,
  Layers,
  Volume2,
  VolumeX,
  Trash2,
  Loader2,
  Sliders,
  Check,
  Eye,
  EyeOff,
  Move,
  Upload,
  UploadCloud,
  Search,
  Link,
  FolderOpen,
  Palette,
  Plus,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

export default function PropertiesInspector({
  project = null,
  currentScene,
  onUpdateScene = () => {},
  onSynthesizeVoice = () => {},
  isSynthesizingVoice = false,
  onOpenMediaSearch = () => {},
  onDeleteScene = () => {},
  selectedLayer = "scene",
  onSelectLayer = () => {},
  brandingConfig = null,
  onUpdateBranding = () => {},
  bannerLibrary = [],
  logoLibrary = [],
  onUploadBanner = () => {},
  isUploadingBanner = false,
  onUploadLogo = () => {},
  isUploadingLogo = false,
  onTabChange = () => {},
  onMediaSubTabChange = () => {},
  mediaTargetMode = "replace",
  onSetMediaTargetMode = () => {},
  selectedMediaSlot = 0,
  onSelectMediaSlot = () => {},
  onAddMediaSlot = () => {},
}) {
  const [activeTab, setActiveTab] = useState("narration"); // 'narration' | 'visual' | 'text'

  const banner = {
    url: brandingConfig?.bottomBannerUrl,
    visible: brandingConfig?.bottomBannerVisible !== false,
    fit: brandingConfig?.bottomBannerFit || "contain",
    heightPercent: brandingConfig?.bottomBannerHeightPercent || 18,
  };

  const logo = {
    url: brandingConfig?.logoUrl,
    visible: brandingConfig?.logoVisible !== false,
    position: brandingConfig?.logoPosition || "top-left",
    sizePercent: brandingConfig?.logoSizePercent || 14,
    opacity: brandingConfig?.logoOpacity ?? 0.95,
  };

  const frame = brandingConfig?.frameSettings || {};
  const headline = brandingConfig?.headlineSettings || {};
  const subtitleSettings = brandingConfig?.subtitleSettings || {};
  const isSubtitlesEnabled = subtitleSettings.enabled !== false;
  const subtitleBgEnabled = subtitleSettings.bgEnabled !== false;
  const subtitleBoxWidth = subtitleSettings.boxWidthPercent ?? 88;
  const subtitlePosX = subtitleSettings.positionX ?? 50;
  const subtitlePosY = subtitleSettings.positionY ?? 78;
  const subtitleFontSize = subtitleSettings.fontSize || 13;
  const subtitleColor = subtitleSettings.textColor || "#FDE047";
  const subtitleBg = subtitleSettings.bgColor || "rgba(0,0,0,0.85)";

  // If banner layer is selected
  if (selectedLayer === "banner") {
    return (
      <aside
        style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
        className="w-84 border-l flex flex-col h-full shrink-0 select-none z-20"
      >
        <div style={{ backgroundColor: "#141517", borderColor: "#2D2E33" }} className="p-3.5 border-b flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-xs text-yellow-400">Bottom Promotional Banner</h3>
            <span style={{ color: "#AAA5A0" }} className="text-[10px]">
              Channel Branding Layer
            </span>
          </div>
          <button
            onClick={() => onSelectLayer("scene")}
            className="text-[10px] text-white/60 hover:text-white px-2 py-1 rounded bg-white/5"
          >
            Back to Scene
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-3">
            <span className="text-xs font-bold text-white block">Banner Image Controls</span>

            {/* Visibility */}
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-white/80">Banner Visibility</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    bottomBannerVisible: !banner.visible,
                  })
                }
                className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                  banner.visible ? "bg-emerald-600 text-white" : "bg-red-600/80 text-white"
                }`}
              >
                {banner.visible ? "Visible" : "Hidden"}
              </button>
            </div>

            {/* Image Fit Mode */}
            <div>
              <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                Image Fitting
              </label>
              <div className="grid grid-cols-2 gap-1 text-[10px] font-bold">
                {["contain", "cover"].map((fit) => {
                  const isSelected = banner.fit === fit;
                  return (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => onUpdateBranding({ bottomBannerFit: fit })}
                      style={{
                        backgroundColor: isSelected ? "#FF5A36" : "rgba(0,0,0,0.4)",
                        color: isSelected ? "#fff" : "#AAA5A0",
                      }}
                      className="py-1 rounded capitalize transition-colors border border-white/10"
                    >
                      {fit} {fit === "contain" && "(Default)"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Height Percentage */}
            <div>
              <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px] mb-1">
                <span>Banner Height</span>
                <span className="font-bold text-white">{banner.heightPercent}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={30}
                step={1}
                value={banner.heightPercent}
                onChange={(e) =>
                  onUpdateBranding({
                    bottomBannerHeightPercent: Number(e.target.value),
                  })
                }
                className="w-full accent-[#FF5A36]"
              />
            </div>

            {/* Remove / Reset */}
            {banner.url && (
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    bottomBannerUrl: null,
                    bottomBannerAssetId: null,
                  })
                }
                className="w-full py-1.5 rounded-lg border border-red-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition-all"
              >
                Remove Banner from Project
              </button>
            )}

            {/* Saved Banner Library */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                  Saved Promotional Banners ({bannerLibrary?.length || 0})
                </span>
                <span className="text-[9px] text-emerald-400 font-semibold">Saved in Storage</span>
              </div>
              {bannerLibrary && bannerLibrary.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                  {bannerLibrary.map((b) => {
                    const isCurrent = banner.url === b.url;
                    const fullUrl = b.url?.startsWith("http")
                      ? b.url
                      : `http://localhost:5000${b.url?.startsWith("/") ? "" : "/"}${b.url}`;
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
                          backgroundColor: isCurrent ? "rgba(255, 215, 0, 0.15)" : "#141517",
                        }}
                        className="p-1.5 rounded-lg border cursor-pointer hover:border-yellow-400 transition-all flex flex-col justify-between group"
                      >
                        <div className="h-10 w-full bg-black/60 rounded flex items-center justify-center overflow-hidden p-1 relative">
                          <img
                            src={fullUrl}
                            alt="Saved banner"
                            className="h-full w-full object-contain"
                          />
                          {isCurrent && (
                            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 shadow ring-1 ring-white" />
                          )}
                        </div>
                        <span className="text-[8px] text-white/70 truncate mt-1">
                          {b.title || b.assetId}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10px] text-white/40 italic">No saved banners found in storage yet.</p>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-[10px] text-white/60 space-y-1">
            <p className="font-bold text-yellow-400">Editorial Independence Rule:</p>
            <p>
              Replacing the bottom banner never regenerates voice narration, script, or scene clips.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  // If headline layer is selected
  if (selectedLayer === "headline") {
    const currentHeadlineText = (headline.text && headline.text.trim() !== "RED NEWS BHARAT" && headline.text.trim() !== "")
      ? headline.text
      : (project?.title || "ताज़ा समाचार");

    return (
      <aside
        style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
        className="w-84 border-l flex flex-col h-full shrink-0 select-none z-20"
      >
        <div style={{ backgroundColor: "#141517", borderColor: "#2D2E33" }} className="p-3.5 border-b flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-xs text-yellow-400">Top Headline Banner</h3>
            <span style={{ color: "#AAA5A0" }} className="text-[10px]">
              Channel Branding Layer
            </span>
          </div>
          <button
            onClick={() => onSelectLayer("scene")}
            className="text-[10px] text-white/60 hover:text-white px-2 py-1 rounded bg-white/5 border border-white/10"
          >
            Back to Scene
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label style={{ color: "#AAA5A0" }} className="text-[10px] font-bold uppercase tracking-wider">
                News Headline (Heading)
              </label>
              {project?.title && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBranding({
                      headlineSettings: { ...headline, text: project.title },
                    })
                  }
                  className="text-[10px] text-yellow-400 hover:underline"
                >
                  Use Story Title
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={headline.text ?? currentHeadlineText}
              onChange={(e) =>
                onUpdateBranding({
                  headlineSettings: { ...headline, text: e.target.value },
                })
              }
              placeholder="e.g. अंडमान सागर में बना नया चक्रवाती सिस्टम, ओडिशा और आंध्र में अलर्ट!"
              style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
              className="w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#FF5A36] leading-relaxed"
            />
          </div>

          {/* Top Header Banner Height */}
          <div>
            <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px] mb-1">
              <span>Header Height</span>
              <span className="font-bold text-white">{headline.heightPercent || 11}%</span>
            </div>
            <input
              type="range"
              min={8}
              max={20}
              step={1}
              value={headline.heightPercent || 11}
              onChange={(e) =>
                onUpdateBranding({
                  headlineSettings: { ...headline, heightPercent: Number(e.target.value) },
                })
              }
              className="w-full accent-[#FF5A36]"
            />
          </div>

          {/* Hindi Font Family Picker */}
          <div>
            <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1.5">
              Hindi Font Family
            </label>
            <select
              value={headline.fontFamily || "Noto Sans Devanagari"}
              onChange={(e) =>
                onUpdateBranding({
                  headlineSettings: { ...headline, fontFamily: e.target.value },
                })
              }
              style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
              className="w-full p-2 rounded-xl border text-xs"
            >
              <option value="Noto Sans Devanagari">Noto Sans Devanagari (Clean News Standard)</option>
              <option value="Mangal">Mangal (Classic Hindi Broadcast)</option>
              <option value="Nirmala UI">Nirmala UI (Modern TV Sans)</option>
              <option value="Rozha One">Rozha One (Bold Editorial Serif)</option>
              <option value="Poppins">Poppins (Modern Bold Display)</option>
              <option value="Gotu">Gotu (Curved Devanagari)</option>
              <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi (Formal Serif)</option>
            </select>
          </div>

          {/* Headline Font Size */}
          <div>
            <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px] mb-1">
              <span>Headline Text Size</span>
              <span className="font-bold text-white">{headline.fontSize || 16}px</span>
            </div>
            <input
              type="range"
              min={12}
              max={32}
              step={1}
              value={headline.fontSize || 16}
              onChange={(e) =>
                onUpdateBranding({
                  headlineSettings: { ...headline, fontSize: Number(e.target.value) },
                })
              }
              className="w-full accent-[#FF5A36]"
            />
          </div>

          {/* Breaking Tag Controls Box */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Breaking News Tag</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    headlineSettings: {
                      ...headline,
                      showBreakingLabel: headline.showBreakingLabel === false ? true : false,
                    },
                  })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  headline.showBreakingLabel !== false
                    ? "bg-red-600 text-white"
                    : "bg-white/10 text-white/60"
                }`}
              >
                {headline.showBreakingLabel !== false ? "Visible" : "Hidden"}
              </button>
            </div>

            {headline.showBreakingLabel !== false && (
              <>
                <div>
                  <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                    Tag Text
                  </label>
                  <input
                    type="text"
                    value={headline.breakingText || "BREAKING"}
                    onChange={(e) =>
                      onUpdateBranding({
                        headlineSettings: { ...headline, breakingText: e.target.value },
                      })
                    }
                    placeholder="BREAKING / LIVE / विशेष"
                    style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                    className="w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#FF5A36]"
                  />
                </div>

                <div>
                  <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px] mb-1">
                    <span>Breaking Tag Size</span>
                    <span className="font-bold text-white">{headline.breakingFontSize || 10}px</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={20}
                    step={1}
                    value={headline.breakingFontSize || 10}
                    onChange={(e) =>
                      onUpdateBranding({
                        headlineSettings: {
                          ...headline,
                          breakingFontSize: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-[#FF5A36]"
                  />
                </div>
              </>
            )}
          </div>

          {/* Headline Colors */}
          <div className="space-y-2 pt-2 border-t border-white/5">
            <div className="flex items-center justify-between">
              <label style={{ color: "#AAA5A0" }} className="text-[10px] font-bold uppercase tracking-wider">
                Headline Text Color
              </label>
              <input
                type="color"
                value={headline.textColor || "#FFD700"}
                onChange={(e) =>
                  onUpdateBranding({
                    headlineSettings: { ...headline, textColor: e.target.value },
                  })
                }
                className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between">
              <label style={{ color: "#AAA5A0" }} className="text-[10px] font-bold uppercase tracking-wider">
                Header Background Color
              </label>
              <input
                type="color"
                value={headline.bgColor || "#8B0000"}
                onChange={(e) =>
                  onUpdateBranding({
                    headlineSettings: { ...headline, bgColor: e.target.value },
                  })
                }
                className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
              />
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // If logo layer is selected
  if (selectedLayer === "logo") {
    return (
      <aside
        style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
        className="w-84 border-l flex flex-col h-full shrink-0 select-none z-20"
      >
        <div style={{ backgroundColor: "#141517", borderColor: "#2D2E33" }} className="p-3.5 border-b flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-xs text-yellow-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Channel Logo & Watermark
            </h3>
            <span style={{ color: "#AAA5A0" }} className="text-[10px]">
              Channel Branding Layer
            </span>
          </div>
          <button
            onClick={() => onSelectLayer("scene")}
            className="text-[10px] text-white/60 hover:text-white px-2 py-1 rounded bg-white/5 border border-white/10"
          >
            Back to Scene
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* Logo Upload Placeholder & Preview */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-3">
            <label className="block text-[10px] font-bold text-white/70 uppercase">
              Logo Graphic
            </label>

            {logo.url ? (
              <div className="space-y-2">
                <div className="h-20 bg-black/60 rounded-lg flex items-center justify-center p-2 border border-white/10">
                  <img
                    src={logo.url.startsWith("http") ? logo.url : `http://localhost:5000${logo.url.startsWith("/") ? "" : "/"}${logo.url}`}
                    alt="Channel Logo"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex gap-2">
                  <label className="flex-1 py-1.5 rounded-lg border border-yellow-400/50 text-yellow-300 hover:bg-yellow-400/10 text-xs font-bold transition-all text-center cursor-pointer flex items-center justify-center gap-1">
                    <Upload className="w-3 h-3" />
                    <span>{isUploadingLogo ? "Uploading..." : "Replace Logo"}</span>
                    <input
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
                  </label>
                  <button
                    type="button"
                    onClick={() => onUpdateBranding({ logoUrl: null })}
                    className="px-3 py-1.5 rounded-lg border border-red-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition-all"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="block border-2 border-dashed border-yellow-400/60 hover:border-yellow-300 rounded-xl p-4 text-center cursor-pointer bg-black/40 hover:bg-black/60 transition-all group">
                {isUploadingLogo ? (
                  <div className="flex flex-col items-center gap-1.5 py-2">
                    <Loader2 className="w-5 h-5 animate-spin text-yellow-400" />
                    <span className="text-[11px] font-bold text-yellow-400">Uploading logo...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 py-2">
                    <Upload className="w-5 h-5 text-yellow-400 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-bold text-yellow-300">+ Upload Channel Logo</span>
                    <span style={{ color: "#AAA5A0" }} className="text-[10px]">
                      PNG, JPG, WebP or SVG (transparent background recommended)
                    </span>
                  </div>
                )}
                <input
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
              </label>
            )}

            {/* Saved Channel Logo Library */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                  Saved Channel Logos ({logoLibrary?.length || 0})
                </span>
                <span className="text-[9px] text-emerald-400 font-semibold">Saved in Storage</span>
              </div>
              {logoLibrary && logoLibrary.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                  {logoLibrary.map((l) => {
                    const isCurrent = logo.url === l.url;
                    const fullUrl = l.url?.startsWith("http")
                      ? l.url
                      : `http://localhost:5000${l.url?.startsWith("/") ? "" : "/"}${l.url}`;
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
                          backgroundColor: isCurrent ? "rgba(255, 215, 0, 0.15)" : "#141517",
                        }}
                        className="p-1.5 rounded-lg border cursor-pointer hover:border-yellow-400 transition-all flex flex-col justify-between group"
                      >
                        <div className="h-12 w-full bg-black/60 rounded flex items-center justify-center overflow-hidden p-1 relative">
                          <img
                            src={fullUrl}
                            alt="Saved logo"
                            className="h-full w-full object-contain"
                          />
                          {isCurrent && (
                            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 shadow ring-1 ring-white" />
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
                <p className="text-[10px] text-white/40 italic">No saved logos found in storage yet.</p>
              )}
            </div>
          </div>

          {/* Position Selector */}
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
                  className="py-1.5 rounded border border-white/10 transition-colors"
                >
                  {pos.name}
                </button>
              ))}
            </div>
          </div>

          {/* Logo Size */}
          <div>
            <div className="flex justify-between text-[11px] text-white/70 mb-1">
              <span>Logo Size</span>
              <span className="font-bold text-white">{logo.sizePercent}%</span>
            </div>
            <input
              type="range"
              min={8}
              max={30}
              step={1}
              value={logo.sizePercent}
              onChange={(e) =>
                onUpdateBranding({
                  logoSizePercent: Number(e.target.value),
                })
              }
              className="w-full accent-[#FF5A36]"
            />
          </div>

          {/* Logo Opacity */}
          <div>
            <div className="flex justify-between text-[11px] text-white/70 mb-1">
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

          <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-[10px] text-white/60 space-y-1">
            <p className="font-bold text-yellow-400">Branding Preservation:</p>
            <p>
              Adding or updating the channel watermark logo never regenerates Piper TTS voice audio or video clips.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  // If subtitles layer is selected
  if (selectedLayer === "subtitles") {
    return (
      <aside
        style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
        className="w-84 border-l flex flex-col h-full shrink-0 select-none z-20"
      >
        <div style={{ backgroundColor: "#141517", borderColor: "#2D2E33" }} className="p-3.5 border-b flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-xs text-yellow-400 flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" />
              Captions & Subtitles
            </h3>
            <span style={{ color: "#AAA5A0" }} className="text-[10px]">
              Position, Visibility & Edit Text
            </span>
          </div>
          <button
            onClick={() => onSelectLayer("scene")}
            className="text-[10px] text-white/60 hover:text-white px-2 py-1 rounded bg-white/5 border border-white/10"
          >
            Back to Scene
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* 1. Turn Off / Turn On Captions */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                {isSubtitlesEnabled ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-red-400" />}
                Caption Visibility
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    subtitleSettings: {
                      ...subtitleSettings,
                      enabled: !isSubtitlesEnabled,
                    },
                  })
                }
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  isSubtitlesEnabled
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    : "bg-red-600/80 hover:bg-red-600 text-white"
                }`}
              >
                {isSubtitlesEnabled ? "Captions ON" : "Captions OFF"}
              </button>
            </div>
            <p className="text-[10px] text-white/50">
              {isSubtitlesEnabled
                ? "Captions are visible on screen and will be burnt into the export."
                : "Captions are hidden from video preview and export."}
            </p>
          </div>

          {/* 2. Move Captions Over The Screen (2D Positioning: X & Y axes) */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white block">2D Caption Position (X & Y)</span>
              <span className="text-[10px] text-yellow-400 font-mono">X:{subtitlePosX}% Y:{subtitlePosY}%</span>
            </div>

            <p className="text-[10px] text-white/50">
              💡 Tip: You can also drag the caption directly on the preview canvas anywhere on X & Y axes!
            </p>

            {/* Horizontal X Slider & Presets */}
            <div className="space-y-1.5">
              <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px]">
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
                        backgroundColor: isCurrent ? "#FF5A36" : "rgba(0,0,0,0.4)",
                        color: isCurrent ? "#fff" : "#AAA5A0",
                      }}
                      className="py-1 rounded border border-white/10 transition-colors"
                    >
                      {p.label} {p.label === "Center" && "(Default)"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vertical Y Slider & Presets */}
            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px]">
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
                        backgroundColor: isCurrent ? "#FF5A36" : "rgba(0,0,0,0.4)",
                        color: isCurrent ? "#fff" : "#AAA5A0",
                      }}
                      className="py-1 rounded border border-white/10 transition-colors"
                    >
                      {p.label} {p.label === "Bottom" && "(Default)"}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Caption Box Width & Sizing */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white block">Caption Box Width / Sizing</span>
              <span className="text-[10px] text-yellow-400 font-mono">{subtitleBoxWidth}%</span>
            </div>

            <p className="text-[10px] text-white/50">
              💡 Tip: Drag the left/right side handles directly on the canvas or adjust the slider below to widen the box so text fits across clean lines!
            </p>

            <div className="space-y-1.5">
              <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px]">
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
                ].map((w) => {
                  const isCurrent = Math.abs(subtitleBoxWidth - w.width) <= 3;
                  return (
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
                        backgroundColor: isCurrent ? "#FF5A36" : "rgba(0,0,0,0.4)",
                        color: isCurrent ? "#fff" : "#AAA5A0",
                      }}
                      className="py-1 rounded border border-white/10 transition-colors"
                    >
                      {w.label} ({w.width}%)
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Edit Current Scene Caption Text */}
          {currentScene && (
            <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-2">
              <span className="text-xs font-bold text-white block">
                Edit Caption Text (Scene #{currentScene.order})
              </span>
              <textarea
                rows={3}
                value={currentScene.subtitleText || currentScene.narrationText || ""}
                onChange={(e) => onUpdateScene({ subtitleText: e.target.value })}
                placeholder="Enter caption text for this scene..."
                style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#FDE047" }}
                className="w-full p-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[#FF5A36] leading-snug"
              />
              <p className="text-[10px] text-white/40 italic">
                Edits are reflected live in the video canvas preview.
              </p>
            </div>
          )}

          {/* 4. Caption Size & Color Styling */}
          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-3.5">
            <span className="text-xs font-bold text-white block">Caption Size & Colors</span>

            {/* Hindi Font Family Picker for Captions */}
            <div className="space-y-1.5 pb-2 border-b border-white/5">
              <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider">
                Hindi Font Family
              </label>
              <select
                value={subtitleSettings.fontFamily || "Noto Sans Devanagari"}
                onChange={(e) =>
                  onUpdateBranding({
                    subtitleSettings: {
                      ...subtitleSettings,
                      fontFamily: e.target.value,
                    },
                  })
                }
                style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#F7F4EF" }}
                className="w-full p-2 rounded-xl border text-xs"
              >
                <option value="Noto Sans Devanagari">Noto Sans Devanagari (Clean News Standard)</option>
                <option value="Mangal">Mangal (Classic Hindi Broadcast)</option>
                <option value="Nirmala UI">Nirmala UI (Modern TV Sans)</option>
                <option value="Rozha One">Rozha One (Bold Editorial Serif)</option>
                <option value="Poppins">Poppins (Modern Bold Display)</option>
                <option value="Gotu">Gotu (Curved Devanagari)</option>
                <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi (Formal Serif)</option>
              </select>
            </div>

            {/* A. Font Size Adjustments */}
            <div className="space-y-1.5">
              <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px]">
                <span>Caption Text Size</span>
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
                  { label: "Small", size: 11 },
                  { label: "Med", size: 13 },
                  { label: "Large", size: 16 },
                  { label: "XL", size: 20 },
                ].map((s) => {
                  const isCurrent = subtitleFontSize === s.size;
                  return (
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
                        backgroundColor: isCurrent ? "#FF5A36" : "rgba(0,0,0,0.4)",
                        color: isCurrent ? "#fff" : "#AAA5A0",
                      }}
                      className="py-1 rounded border border-white/10 transition-colors"
                    >
                      {s.label} ({s.size}px)
                    </button>
                  );
                })}
              </div>
            </div>

            {/* B. Caption Text Color */}
            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between">
                <label style={{ color: "#AAA5A0" }} className="text-[10px] font-bold uppercase tracking-wider">
                  Text Color
                </label>
                <span className="text-[10px] text-white/50 font-mono">{subtitleColor}</span>
              </div>
              <div className="flex items-center gap-2">
                {[
                  { name: "Gold Yellow", hex: "#FDE047" },
                  { name: "Pure White", hex: "#FFFFFF" },
                  { name: "Cyan News", hex: "#38BDF8" },
                  { name: "Brand Orange", hex: "#FF5A36" },
                  { name: "Neon Green", hex: "#4ADE80" },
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
                    className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                      subtitleColor.toLowerCase() === c.hex.toLowerCase()
                        ? "border-white shadow-md scale-110"
                        : "border-white/20"
                    }`}
                    title={c.name}
                  />
                ))}
                {/* Custom Color Input */}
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
                  className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer ml-auto"
                  title="Choose custom text color"
                />
              </div>
            </div>

            {/* C. Caption Background Box (Toggle ON/OFF & Color) */}
            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-white block">Background Box</span>
                  <span className="text-[9px] text-white/50">
                    {subtitleBgEnabled ? "Box backdrop active" : "Transparent (text outline only)"}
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
                  className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                    subtitleBgEnabled
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-white/10 hover:bg-white/20 text-white/70 border border-white/10"
                  }`}
                >
                  {subtitleBgEnabled ? "BOX ON" : "BOX OFF"}
                </button>
              </div>

              {subtitleBgEnabled && (
                <div className="space-y-1.5 pt-1">
                  <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider">
                    Background Color
                  </label>
                  <div className="flex items-center gap-2">
                    {[
                      { name: "Translucent Black", val: "rgba(0,0,0,0.85)", color: "#111111" },
                      { name: "Solid Black", val: "#000000", color: "#000000" },
                      { name: "Deep Maroon Red", val: "rgba(139,0,0,0.9)", color: "#8B0000" },
                      { name: "Navy Blue", val: "rgba(15,23,42,0.95)", color: "#0F172A" },
                      { name: "Dark Amber", val: "rgba(69,26,3,0.9)", color: "#451A03" },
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
                        className={`w-6 h-6 rounded-lg border-2 transition-transform hover:scale-110 ${
                          subtitleBg === bg.val ? "border-yellow-400 shadow-md scale-110" : "border-white/20"
                        }`}
                        title={bg.name}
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
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer ml-auto"
                      title="Choose custom background color"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  if (!currentScene) {
    return (
      <aside
        style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#AAA5A0" }}
        className="w-84 border-l p-6 text-center text-xs select-none flex items-center justify-center"
      >
        Select a scene or clip to view properties
      </aside>
    );
  }

  return (
    <aside
      style={{ backgroundColor: "#1A1B1E", borderColor: "#2D2E33", color: "#F7F4EF" }}
      className="w-84 border-l flex flex-col h-full shrink-0 select-none z-20"
    >
      {/* Header */}
      <div style={{ backgroundColor: "#141517", borderColor: "#2D2E33" }} className="p-3.5 border-b flex items-center justify-between shrink-0">
        <div>
          <h3 className="font-bold text-xs text-white">Scene #{currentScene.order}</h3>
          <span style={{ color: "#AAA5A0" }} className="text-[10px]">
            {currentScene.startTime}s - {(currentScene.startTime + currentScene.duration).toFixed(1)}s
          </span>
        </div>
        <button
          onClick={onDeleteScene}
          className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
          title="Delete Scene"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs */}
      <div style={{ backgroundColor: "#191A1D", borderColor: "#2D2E33" }} className="flex border-b px-2 py-1 gap-1 shrink-0 text-[11px] font-bold">
        <button
          onClick={() => setActiveTab("narration")}
          style={{
            backgroundColor: activeTab === "narration" ? "#24252A" : "transparent",
            color: activeTab === "narration" ? "#FF5A36" : "#AAA5A0",
          }}
          className="flex-1 py-1.5 rounded-md transition-all"
        >
          Voice
        </button>
        <button
          onClick={() => setActiveTab("visual")}
          style={{
            backgroundColor: activeTab === "visual" ? "#24252A" : "transparent",
            color: activeTab === "visual" ? "#FF5A36" : "#AAA5A0",
          }}
          className="flex-1 py-1.5 rounded-md transition-all"
        >
          Media
        </button>
        <button
          onClick={() => setActiveTab("text")}
          style={{
            backgroundColor: activeTab === "text" ? "#24252A" : "transparent",
            color: activeTab === "text" ? "#FF5A36" : "#AAA5A0",
          }}
          className="flex-1 py-1.5 rounded-md transition-all"
        >
          Subtitles
        </button>
      </div>

      {/* Tab 1: Narration & Voice */}
      {activeTab === "narration" && (
        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div>
            <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1.5">
              Spoken Hindi Voice-over
            </label>
            <textarea
              rows={4}
              value={currentScene.narrationText || ""}
              onChange={(e) => onUpdateScene({ narrationText: e.target.value })}
              style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#fff" }}
              className="w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:border-[#FF5A36]"
            />
          </div>

          <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-[#FF5A36]" />
                Piper Hindi Voice
              </span>
              <button
                onClick={onSynthesizeVoice}
                disabled={isSynthesizingVoice}
                style={{ backgroundColor: "#FF5A36", color: "#fff" }}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold shadow hover:opacity-90 disabled:opacity-50"
              >
                {isSynthesizingVoice ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  "Synthesize Audio"
                )}
              </button>
            </div>
            {currentScene.voiceAsset?.audioUrl ? (
              <div className="text-[10px] text-emerald-400 font-medium">
                ✓ Audio generated ({currentScene.voiceAsset.durationSeconds}s)
              </div>
            ) : (
              <div className="text-[10px] text-white/50">Voice not generated yet</div>
            )}
          </div>

          {/* Duration slider */}
          <div>
            <div style={{ color: "#AAA5A0" }} className="flex justify-between text-xs mb-1">
              <span>Scene Duration</span>
              <span className="font-bold text-white">{currentScene.duration}s</span>
            </div>
            <input
              type="range"
              min={2}
              max={20}
              step={0.5}
              value={currentScene.duration || 5}
              onChange={(e) => onUpdateScene({ duration: Number(e.target.value) })}
              className="w-full accent-[#FF5A36]"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Visual Media */}
      {activeTab === "visual" && (() => {
        const rawMediaAssets = Array.isArray(currentScene.mediaAssets) && currentScene.mediaAssets.length > 0
          ? currentScene.mediaAssets
          : (currentScene.mediaAsset?.url ? [currentScene.mediaAsset] : []);
        const currentLayout = currentScene.mediaLayout || "sequence";
        const activeSlot = (selectedMediaSlot >= 0 && selectedMediaSlot < rawMediaAssets.length)
          ? selectedMediaSlot
          : 0;
        const activeAsset = rawMediaAssets[activeSlot] || currentScene.mediaAsset || null;

        const handleUpdateActiveAsset = (updates) => {
          if (rawMediaAssets.length > 0) {
            const updated = [...rawMediaAssets];
            updated[activeSlot] = { ...updated[activeSlot], ...updates };
            onUpdateScene({
              mediaAssets: updated,
              mediaAsset: updated[0],
            });
          } else if (currentScene.mediaAsset) {
            onUpdateScene({
              mediaAsset: { ...currentScene.mediaAsset, ...updates },
            });
          }
        };

        const handleUpdateShotDuration = (idx, newDuration) => {
          const updated = [...rawMediaAssets];
          if (updated[idx]) {
            updated[idx] = {
              ...updated[idx],
              duration: Math.max(0.5, Math.min(currentScene.duration || 20, Number(newDuration))),
            };
            onUpdateScene({
              mediaAssets: updated,
              mediaAsset: updated[0],
            });
          }
        };

        const handleSplitDurationsEvenly = () => {
          if (rawMediaAssets.length === 0) return;
          const evenDur = Math.round(((currentScene.duration || 5) / rawMediaAssets.length) * 100) / 100;
          const updated = rawMediaAssets.map((asset) => ({
            ...asset,
            duration: evenDur,
          }));
          onUpdateScene({
            mediaAssets: updated,
            mediaAsset: updated[0],
          });
        };

        const handleRemoveShot = (removeIdx) => {
          if (rawMediaAssets.length <= 1) return;
          const updated = rawMediaAssets.filter((_, i) => i !== removeIdx);
          const evenDur = Math.round(((currentScene.duration || 5) / updated.length) * 100) / 100;
          updated.forEach((a) => {
            a.duration = evenDur;
          });
          if (activeSlot >= updated.length) {
            onSelectMediaSlot(Math.max(0, updated.length - 1));
          }
          onUpdateScene({
            mediaAssets: updated,
            mediaAsset: updated[0],
          });
        };

        const handleMoveShot = (fromIdx, toIdx) => {
          if (toIdx < 0 || toIdx >= rawMediaAssets.length) return;
          const updated = [...rawMediaAssets];
          const item = updated.splice(fromIdx, 1)[0];
          updated.splice(toIdx, 0, item);
          onSelectMediaSlot(toIdx);
          onUpdateScene({
            mediaAssets: updated,
            mediaAsset: updated[0],
          });
        };

        const handleTriggerAddMedia = () => {
          onSetMediaTargetMode("add");
          if (onTabChange) onTabChange("media");
          if (onMediaSubTabChange) onMediaSubTabChange("search");
        };

        return (
          <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
            {/* Multi-Media Scene Header & Add More Button */}
            <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3.5 rounded-xl border space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#FF5A36]" />
                    Scene Visual Media
                  </h4>
                  <span className="text-[10px] text-white/50">
                    {rawMediaAssets.length} {rawMediaAssets.length === 1 ? "visual asset" : "visual shots / assets"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleTriggerAddMedia}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center gap-1 shadow transition-all hover:scale-105"
                  title="Add another photo or video to this scene"
                >
                  <Plus className="w-3 h-3" />
                  + Add Visual
                </button>
              </div>

              {/* Multi-Media Layout Selector */}
              {rawMediaAssets.length > 1 && (
                <div className="space-y-1.5 pt-2 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <label style={{ color: "#AAA5A0" }} className="text-[10px] font-bold uppercase tracking-wider">
                      Composition Layout
                    </label>
                    <span className="text-[9px] text-yellow-400 font-bold uppercase">{currentLayout}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                    {[
                      { id: "sequence", label: "⏱️ Sequence (Cuts)", desc: "Consecutive cuts" },
                      { id: "split-vertical", label: "↕️ Top & Bottom", desc: "Split vertical" },
                      { id: "split-horizontal", label: "↔️ Side by Side", desc: "Split horizontal" },
                      { id: "pip", label: "🖼️ Inset (PiP)", desc: "Picture in picture" },
                    ].map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => onUpdateScene({ mediaLayout: l.id })}
                        style={{
                          backgroundColor: currentLayout === l.id ? "#FF5A36" : "rgba(0,0,0,0.4)",
                          color: currentLayout === l.id ? "#fff" : "#AAA5A0",
                          borderColor: currentLayout === l.id ? "#FF5A36" : "rgba(255,255,255,0.1)",
                        }}
                        className="py-1.5 px-2 rounded-lg border text-left transition-all"
                        title={l.desc}
                      >
                        <div>{l.label}</div>
                      </button>
                    ))}
                  </div>
                  <p className="text-[9px] text-white/40 italic">
                    {currentLayout === "sequence"
                      ? "Visuals switch sequentially during continuous unbroken voiceover narration."
                      : "Multiple visuals are composited simultaneously on the video frame."}
                  </p>
                </div>
              )}

              {/* Visual Shots List */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <label style={{ color: "#AAA5A0" }} className="text-[10px] font-bold uppercase tracking-wider">
                    Scene Shots & Timing
                  </label>
                  {currentLayout === "sequence" && rawMediaAssets.length > 1 && (
                    <button
                      type="button"
                      onClick={handleSplitDurationsEvenly}
                      className="text-[9px] text-yellow-400 hover:underline flex items-center gap-1 font-bold"
                      title="Divide scene duration equally among shots"
                    >
                      ⚖️ Split Evenly
                    </button>
                  )}
                </div>

                {rawMediaAssets.length === 0 ? (
                  <div className="text-[11px] text-[#AAA5A0] py-3 text-center bg-black/20 rounded-lg border border-dashed border-white/10">
                    No visual media assigned to this scene yet
                  </div>
                ) : (
                  <div className="space-y-2">
                    {rawMediaAssets.map((asset, sIdx) => {
                      const isCurrentActive = sIdx === activeSlot;
                      const isVideo = asset.mediaType === "video" || asset.url?.match(/\.(mp4|webm|mov|mkv)/i);
                      const shotDur = asset.duration || Math.round(((currentScene.duration || 5) / rawMediaAssets.length) * 100) / 100;

                      return (
                        <div
                          key={asset.id || sIdx}
                          style={{
                            backgroundColor: isCurrentActive ? "rgba(255, 90, 54, 0.12)" : "rgba(0,0,0,0.3)",
                            borderColor: isCurrentActive ? "#FF5A36" : "rgba(255,255,255,0.1)",
                          }}
                          className={`p-2 rounded-xl border transition-all ${
                            isCurrentActive ? "ring-1 ring-[#FF5A36]" : "hover:border-white/30"
                          }`}
                        >
                          {/* Shot Header */}
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[10px] text-white">Shot #{sIdx + 1}</span>
                              {isCurrentActive && (
                                <span className="px-1.5 py-0.2 rounded bg-[#FF5A36] text-white font-bold text-[8px] uppercase">
                                  Editing
                                </span>
                              )}
                              <span className="text-[9px] text-white/50">
                                {isVideo ? "🎬 Video" : "📷 Photo"}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              {/* Reorder Buttons */}
                              <button
                                type="button"
                                disabled={sIdx === 0}
                                onClick={() => handleMoveShot(sIdx, sIdx - 1)}
                                className="p-0.5 rounded text-white/40 hover:text-white disabled:opacity-20"
                                title="Move up"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={sIdx === rawMediaAssets.length - 1}
                                onClick={() => handleMoveShot(sIdx, sIdx + 1)}
                                className="p-0.5 rounded text-white/40 hover:text-white disabled:opacity-20"
                                title="Move down"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>

                              {/* Remove Shot Button */}
                              {rawMediaAssets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveShot(sIdx)}
                                  className="p-0.5 rounded text-rose-400 hover:text-rose-300 ml-1"
                                  title="Remove shot from scene"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Shot Body */}
                          <div
                            onClick={() => onSelectMediaSlot(sIdx)}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <div className="w-10 h-12 rounded bg-black shrink-0 overflow-hidden border border-white/10 flex items-center justify-center">
                              {asset.previewUrl || asset.url ? (
                                <img
                                  src={asset.previewUrl || asset.url}
                                  alt={asset.title || "Shot visual"}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-white/30" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 text-[11px] space-y-0.5">
                              <p className="font-bold text-white truncate">{asset.title || `Shot #${sIdx + 1}`}</p>
                              <p className="text-[9px] text-emerald-400 font-medium">
                                {isCurrentActive ? "Active in framing panel below" : "Click to select & edit"}
                              </p>
                              <div className="flex items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectMediaSlot(sIdx);
                                    onSetMediaTargetMode("replace");
                                    if (onTabChange) onTabChange("media");
                                  }}
                                  className="text-[9px] text-[#FF5A36] hover:underline font-bold"
                                >
                                  Replace Media
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Individual Duration Control in Sequence Mode */}
                          {currentLayout === "sequence" && (
                            <div className="pt-2 mt-2 border-t border-white/5 space-y-1">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="text-white/60">Shot Duration</span>
                                <span className="font-mono font-bold text-yellow-300">{shotDur}s</span>
                              </div>
                              <input
                                type="range"
                                min={0.5}
                                max={currentScene.duration || 15}
                                step={0.25}
                                value={shotDur}
                                onChange={(e) => handleUpdateShotDuration(sIdx, e.target.value)}
                                className="w-full accent-yellow-400 h-1"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add Another Media Callout Button */}
              <button
                type="button"
                onClick={handleTriggerAddMedia}
                className="w-full py-2.5 rounded-xl border border-dashed border-[#FF5A36]/60 hover:border-[#FF5A36] bg-[#FF5A36]/10 hover:bg-[#FF5A36]/20 text-[#FF5A36] font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" />
                + Add Another Image or Video to Scene #{currentScene.order}
              </button>

              {/* Quick 6-Option Media Picker Bar */}
              <div className="pt-2 border-t border-white/5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAA5A0] block mb-1.5">
                  Browse & Add Media Via:
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (onTabChange) onTabChange("media");
                      if (onMediaSubTabChange) onMediaSubTabChange("upload");
                    }}
                    className="p-1.5 rounded-lg bg-black/40 hover:bg-[#FF5A36]/15 hover:border-[#FF5A36]/40 border border-white/10 flex flex-col items-center gap-1 text-center group transition-all"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-[#FF5A36] group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold text-white/90">Upload</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onTabChange) onTabChange("media");
                      if (onMediaSubTabChange) onMediaSubTabChange("ai");
                    }}
                    className="p-1.5 rounded-lg bg-black/40 hover:bg-amber-500/15 hover:border-amber-500/40 border border-white/10 flex flex-col items-center gap-1 text-center group transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold text-white/90">AI Image</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onTabChange) onTabChange("media");
                      if (onMediaSubTabChange) onMediaSubTabChange("url");
                    }}
                    className="p-1.5 rounded-lg bg-black/40 hover:bg-sky-500/15 hover:border-sky-500/40 border border-white/10 flex flex-col items-center gap-1 text-center group transition-all"
                  >
                    <Link className="w-3.5 h-3.5 text-sky-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold text-white/90">Web URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onTabChange) onTabChange("media");
                      if (onMediaSubTabChange) onMediaSubTabChange("search");
                    }}
                    className="p-1.5 rounded-lg bg-black/40 hover:bg-emerald-500/15 hover:border-emerald-500/40 border border-white/10 flex flex-col items-center gap-1 text-center group transition-all"
                  >
                    <Search className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold text-white/90">Stock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onTabChange) onTabChange("media");
                      if (onMediaSubTabChange) onMediaSubTabChange("library");
                    }}
                    className="p-1.5 rounded-lg bg-black/40 hover:bg-indigo-500/15 hover:border-indigo-500/40 border border-white/10 flex flex-col items-center gap-1 text-center group transition-all"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-indigo-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold text-white/90">Library</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onTabChange) onTabChange("media");
                      if (onMediaSubTabChange) onMediaSubTabChange("backdrops");
                    }}
                    className="p-1.5 rounded-lg bg-black/40 hover:bg-pink-500/15 hover:border-pink-500/40 border border-white/10 flex flex-col items-center gap-1 text-center group transition-all"
                  >
                    <Palette className="w-3.5 h-3.5 text-pink-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold text-white/90">Backdrop</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Video Audio Control: Mute or Mix Volume for Imported Video Clips */}
            {activeAsset?.url && (activeAsset.mediaType === "video" || activeAsset.url.match(/\.(mp4|webm|mov|mkv)/i)) && (
              <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    {activeAsset.audioMuted !== false ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    Shot #{activeSlot + 1} Audio Track
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateActiveAsset({
                        audioMuted: activeAsset.audioMuted === false ? true : false,
                      })
                    }
                    className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                      activeAsset.audioMuted !== false
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {activeAsset.audioMuted !== false ? "MUTED (Voice Only)" : "AUDIO ACTIVE"}
                  </button>
                </div>

                <p className="text-[10px] text-white/50">
                  {activeAsset.audioMuted !== false
                    ? "Original video sound is removed. Only news voice-over will play."
                    : "Original video sound is mixed in background behind the voice-over."}
                </p>

                {activeAsset.audioMuted === false && (
                  <div className="space-y-1 pt-1 border-t border-white/5">
                    <div className="flex justify-between text-[11px] text-white/70">
                      <span>Clip Volume</span>
                      <span className="font-bold text-white">{Math.round((activeAsset.audioVolume ?? 0.3) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={1.0}
                      step={0.05}
                      value={activeAsset.audioVolume ?? 0.3}
                      onChange={(e) =>
                        handleUpdateActiveAsset({
                          audioVolume: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#FF5A36]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Media Framing & Scale Controls for Active Shot */}
            {activeAsset?.url && (
              <div style={{ backgroundColor: "#202125", borderColor: "#2D2E33" }} className="p-3 rounded-xl border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white block">
                    Shot #{activeSlot + 1} Framing & Adjustment
                  </span>
                  <span className="text-[10px] text-yellow-400 font-mono truncate max-w-[120px]">
                    {activeAsset.title || `Shot #${activeSlot + 1}`}
                  </span>
                </div>

                {/* Fit mode selector */}
                <div>
                  <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1">
                    Fit Mode
                  </label>
                  <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
                    {["cover", "contain", "fill"].map((fitMode) => {
                      const isSelected = (activeAsset.fit || "cover") === fitMode;
                      return (
                        <button
                          key={fitMode}
                          type="button"
                          onClick={() => handleUpdateActiveAsset({ fit: fitMode })}
                          style={{
                            backgroundColor: isSelected ? "#FF5A36" : "rgba(0,0,0,0.4)",
                            color: isSelected ? "#fff" : "#AAA5A0",
                          }}
                          className="py-1 rounded capitalize transition-colors"
                        >
                          {fitMode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Scale Slider */}
                <div>
                  <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px] mb-1">
                    <span>Zoom / Scale</span>
                    <span className="font-bold text-white">{activeAsset.scale || 100}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    value={activeAsset.scale || 100}
                    onChange={(e) => handleUpdateActiveAsset({ scale: Number(e.target.value) })}
                    className="w-full accent-[#FF5A36]"
                  />
                </div>

                {/* Position Y Slider */}
                <div>
                  <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px] mb-1">
                    <span>Vertical Position (Y)</span>
                    <span className="font-bold text-white">{activeAsset.positionY ?? 50}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={activeAsset.positionY ?? 50}
                    onChange={(e) => handleUpdateActiveAsset({ positionY: Number(e.target.value) })}
                    className="w-full accent-[#FF5A36]"
                  />
                </div>

                {/* Position X Slider */}
                <div>
                  <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[11px] mb-1">
                    <span>Horizontal Position (X)</span>
                    <span className="font-bold text-white">{activeAsset.positionX ?? 50}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={activeAsset.positionX ?? 50}
                    onChange={(e) => handleUpdateActiveAsset({ positionX: Number(e.target.value) })}
                    className="w-full accent-[#FF5A36]"
                  />
                </div>

                {/* Color Grading & Image Adjustments */}
                <div className="pt-2 border-t border-white/10 space-y-2">
                  <span className="text-[10px] font-bold text-[#AAA5A0] uppercase tracking-wider block">
                    Color Grading & Looks
                  </span>

                  {/* Preset Filters */}
                  <div className="grid grid-cols-3 gap-1 text-[9px] font-bold">
                    {[
                      { id: "none", name: "Original" },
                      { id: "dramatic_news", name: "News Grade" },
                      { id: "warm", name: "Warm" },
                      { id: "cool", name: "Cool" },
                      { id: "grayscale", name: "B&W Mono" },
                      { id: "sepia", name: "Historical" },
                    ].map((flt) => {
                      const isSelected = (activeAsset.filter || "none") === flt.id;
                      return (
                        <button
                          key={flt.id}
                          type="button"
                          onClick={() => handleUpdateActiveAsset({ filter: flt.id })}
                          style={{
                            backgroundColor: isSelected ? "#FF5A36" : "rgba(0,0,0,0.4)",
                            color: isSelected ? "#fff" : "#AAA5A0",
                          }}
                          className="py-1 rounded transition-colors"
                        >
                          {flt.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Brightness Slider */}
                  <div>
                    <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[10px] mb-0.5">
                      <span>Brightness</span>
                      <span className="font-bold text-white">{activeAsset.brightness ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={180}
                      step={5}
                      value={activeAsset.brightness ?? 100}
                      onChange={(e) => handleUpdateActiveAsset({ brightness: Number(e.target.value) })}
                      className="w-full accent-[#FF5A36]"
                    />
                  </div>

                  {/* Contrast Slider */}
                  <div>
                    <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[10px] mb-0.5">
                      <span>Contrast</span>
                      <span className="font-bold text-white">{activeAsset.contrast ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={180}
                      step={5}
                      value={activeAsset.contrast ?? 100}
                      onChange={(e) => handleUpdateActiveAsset({ contrast: Number(e.target.value) })}
                      className="w-full accent-[#FF5A36]"
                    />
                  </div>

                  {/* Saturation Slider */}
                  <div>
                    <div style={{ color: "#AAA5A0" }} className="flex justify-between text-[10px] mb-0.5">
                      <span>Saturation</span>
                      <span className="font-bold text-white">{activeAsset.saturation ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      step={10}
                      value={activeAsset.saturation ?? 100}
                      onChange={(e) => handleUpdateActiveAsset({ saturation: Number(e.target.value) })}
                      className="w-full accent-[#FF5A36]"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1.5">
                Scene Transition
              </label>
              <select
                value={currentScene.transition || "fade"}
                onChange={(e) => onUpdateScene({ transition: e.target.value })}
                style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#fff" }}
                className="w-full p-2 rounded-xl border text-xs"
              >
                <option value="fade">Smooth Fade (Dissolve)</option>
                <option value="crossfade">Crossfade Blend</option>
                <option value="wipeleft">Wipe Left</option>
                <option value="wiperight">Wipe Right</option>
                <option value="slideleft">Slide Left</option>
                <option value="slideright">Slide Right</option>
                <option value="circlecrop">Circle Iris Open</option>
                <option value="zoom_in">Zoom In Burst</option>
                <option value="cut">Hard Cut (No Transition)</option>
              </select>
            </div>

            <div>
              <div style={{ color: "#AAA5A0" }} className="flex justify-between text-xs mb-1">
                <span>Transition Duration</span>
                <span className="font-bold text-white">{currentScene.transitionDuration || 0.5}s</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.5}
                step={0.1}
                value={currentScene.transitionDuration || 0.5}
                onChange={(e) => onUpdateScene({ transitionDuration: Number(e.target.value) })}
                className="w-full accent-[#FF5A36]"
              />
            </div>
          </div>
        );
      })()}

      {/* Tab 3: Headline & Subtitles */}
      {activeTab === "text" && (
        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div>
            <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1.5">
              News Headline Badge
            </label>
            <input
              type="text"
              value={currentScene.overlayText?.headline || ""}
              onChange={(e) =>
                onUpdateScene({
                  overlayText: {
                    ...currentScene.overlayText,
                    headline: e.target.value,
                  },
                })
              }
              placeholder="e.g. बड़ा ऐलान"
              style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#fff" }}
              className="w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:border-[#FF5A36]"
            />
          </div>

          <div>
            <label style={{ color: "#AAA5A0" }} className="block text-[10px] font-bold uppercase tracking-wider mb-1.5">
              Burnt-in Subtitle Text
            </label>
            <textarea
              rows={3}
              value={currentScene.subtitleText || currentScene.narrationText || ""}
              onChange={(e) => onUpdateScene({ subtitleText: e.target.value })}
              style={{ backgroundColor: "rgba(0,0,0,0.5)", borderColor: "#2D2E33", color: "#FDE047" }}
              className="w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:border-[#FF5A36] font-bold"
            />
          </div>

          <button
            type="button"
            onClick={() => onSelectLayer("subtitles")}
            className="w-full py-2 px-3 rounded-xl bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm"
          >
            <Move className="w-3.5 h-3.5" />
            Move Captions on Screen / Turn Off / Style
          </button>
        </div>
      )}
    </aside>
  );
}

