"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import EditorToolbar from "@/components/video-editor/EditorToolbar";
import AssetPanel from "@/components/video-editor/AssetPanel";
import VideoCanvas from "@/components/video-editor/VideoCanvas";
import PropertiesInspector from "@/components/video-editor/PropertiesInspector";
import MultitrackTimeline from "@/components/video-editor/MultitrackTimeline";
import {
  videoStudioApi,
  useGetVideoProjectByIdQuery,
  useUpdateSceneMutation,
  useReorderScenesMutation,
  useLazySearchMediaQuery,
  useSelectSceneMediaMutation,
  useGenerateVoiceMutation,
  useGetMusicTracksQuery,
  useUpdateVideoProjectMutation,
  useUploadLocalMediaMutation,
  useUploadBannerMediaMutation,
  useUploadLogoMediaMutation,
  useGetBannerLibraryQuery,
  useGetLogoLibraryQuery,
  useGetMediaLibraryQuery,
  useUploadMusicTrackMutation,
  useImportMediaFromUrlMutation,
  useGenerateAiImageMutation,
  useCreateBackdropMutation,
} from "@/services/api/endpoints/videoStudioApi";
import { Loader2 } from "lucide-react";

export default function ProfessionalVideoEditorPage() {
  const { projectId } = useParams();
  const router = useRouter();

  // RTK Query Hooks
  const { data: projectData, isLoading, refetch } = useGetVideoProjectByIdQuery(projectId);
  const [updateScene, { isLoading: isUpdatingScene }] = useUpdateSceneMutation();
  const [reorderScenes] = useReorderScenesMutation();
  const [triggerMediaSearch, { data: searchResultsData, isFetching: isSearching }] = useLazySearchMediaQuery();
  const [selectSceneMedia] = useSelectSceneMediaMutation();
  const [generateVoice, { isLoading: isGeneratingVoice }] = useGenerateVoiceMutation();
  const { data: musicTracksData } = useGetMusicTracksQuery();
  const [uploadMusicTrack, { isLoading: isUploadingMusic }] = useUploadMusicTrackMutation();

  const [updateVideoProject] = useUpdateVideoProjectMutation();
  const [uploadLocalMedia, { isLoading: isUploadingMedia }] = useUploadLocalMediaMutation();
  const [uploadBannerMedia, { isLoading: isUploadingBanner }] = useUploadBannerMediaMutation();
  const [uploadLogoMedia, { isLoading: isUploadingLogo }] = useUploadLogoMediaMutation();
  const { data: bannerLibraryData } = useGetBannerLibraryQuery();
  const { data: logoLibraryData } = useGetLogoLibraryQuery();
  const { data: mediaLibraryData, refetch: refetchMediaLibrary } = useGetMediaLibraryQuery();
  const [importMediaFromUrl, { isLoading: isImportingUrl }] = useImportMediaFromUrlMutation();
  const [generateAiImage, { isLoading: isGeneratingAi }] = useGenerateAiImageMutation();
  const [createBackdrop, { isLoading: isCreatingBackdrop }] = useCreateBackdropMutation();

  const project = projectData?.data || null;
  const scenes = project?.scenes || [];

  // Editor State
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timelineZoom, setTimelineZoom] = useState(1.2);
  const [mediaQuery, setMediaQuery] = useState("");
  const [lastSavedText, setLastSavedText] = useState("Saved");
  const [selectedLayer, setSelectedLayer] = useState("scene"); // 'scene' | 'banner' | 'headline' | 'frame' | 'logo'
  const [activeAssetTab, setActiveAssetTab] = useState("media"); // 'media' | 'scenes' | 'branding' | 'audio' | 'music'
  const [mediaSubTab, setMediaSubTab] = useState("search"); // 'search' | 'upload' | 'ai' | 'url' | 'library' | 'backdrops'
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 0.25x to 2x
  const [mediaTargetMode, setMediaTargetMode] = useState("replace"); // 'replace' | 'add'
  const [selectedMediaSlot, setSelectedMediaSlot] = useState(0);

  // Live optimistic branding configuration for 0ms instantaneous canvas re-rendering
  const [liveBrandingConfig, setLiveBrandingConfig] = useState(null);

  useEffect(() => {
    if (project?.brandingConfig) {
      setLiveBrandingConfig(project.brandingConfig);
    }
  }, [project?.brandingConfig]);

  const activeBranding = liveBrandingConfig || project?.brandingConfig || {};

  // Sync playback speed from saved project settings
  useEffect(() => {
    if (project?.renderSettings?.playbackSpeed) {
      setPlaybackSpeed(project.renderSettings.playbackSpeed);
    } else if (project?.brandingConfig?.playbackSpeed) {
      setPlaybackSpeed(project.brandingConfig.playbackSpeed);
    }
  }, [project?.renderSettings?.playbackSpeed, project?.brandingConfig?.playbackSpeed]);

  // History State for Undo/Redo
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const audioRef = useRef(null);
  const currentScene = scenes[selectedSceneIndex] || null;

  // Base API URL for resolving audio assets
  const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1").replace(/\/api\/v1\/?$/, "");
  const resolveAudioUrl = useCallback(
    (url) => {
      if (!url) return null;
      if (url.startsWith("http://") || url.startsWith("https://")) return url;
      return `${apiBase}${url.startsWith("/") ? "" : "/"}${url}`;
    },
    [apiBase]
  );

  // Playhead Clock & Timeline Synchronization
  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      // 30fps timer tick (~33.3ms), scaled by playback speed
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          const total = project?.totalDuration || 60;
          if (prev >= total) {
            setIsPlaying(false);
            return 0;
          }
          return Math.round((prev + 0.033 * playbackSpeed) * 1000) / 1000;
        });
      }, 33);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlaying, project?.totalDuration, playbackSpeed]);

  // Synchronize active scene to timeline playhead
  useEffect(() => {
    if (!isPlaying || scenes.length === 0) return;
    const activeIdx = scenes.findIndex(
      (s) => currentTime >= s.startTime && currentTime < s.startTime + s.duration
    );
    if (activeIdx !== -1 && activeIdx !== selectedSceneIndex) {
      setSelectedSceneIndex(activeIdx);
    }
  }, [currentTime, isPlaying, scenes, selectedSceneIndex]);

  // Audio Playback synchronization
  useEffect(() => {
    if (!audioRef.current) return;
    const audioUrl = resolveAudioUrl(currentScene?.voiceAsset?.audioUrl);
    if (!audioUrl) return;

    // Apply playback speed to audio
    audioRef.current.playbackRate = playbackSpeed;

    if (isPlaying) {
      const sceneOffset = currentTime - (currentScene?.startTime || 0);
      if (sceneOffset >= 0 && sceneOffset < (currentScene?.duration || 5)) {
        if (Math.abs(audioRef.current.currentTime - sceneOffset) > 0.3) {
          audioRef.current.currentTime = sceneOffset;
        }
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTime, currentScene, resolveAudioUrl, playbackSpeed]);

  // Keyboard Shortcuts: Spacebar for Play/Pause, Left/Right for single frame nudge (33ms)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        setCurrentTime((prev) => Math.max(0, Math.round((prev - 0.033) * 1000) / 1000));
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        const total = project?.totalDuration || 60;
        setCurrentTime((prev) => Math.min(total, Math.round((prev + 0.033) * 1000) / 1000));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [project?.totalDuration]);

  // Update Scene Wrapper with Autosave feedback
  const handleUpdateScene = async (updates) => {
    if (!currentScene) return;
    setLastSavedText("Saving...");
    try {
      await updateScene({
        projectId,
        sceneId: currentScene.sceneId,
        ...updates,
      }).unwrap();
      setLastSavedText("Saved");
    } catch (err) {
      setLastSavedText("Save error");
    }
  };

  // Media Search trigger
  const handleTriggerSearch = () => {
    const q = mediaQuery || currentScene?.searchQueries?.en || "news";
    triggerMediaSearch({ query: q, limit: 12 });
  };

  // Assign Media
  const handleSelectMedia = async (asset, overrides = {}) => {
    if (!currentScene) return;
    try {
      const action = overrides.action !== undefined
        ? overrides.action
        : (mediaTargetMode === "add" ? "add" : undefined);
      const slotIndex = overrides.slotIndex !== undefined
        ? overrides.slotIndex
        : (mediaTargetMode === "replace" && selectedMediaSlot > 0 ? selectedMediaSlot : undefined);

      await selectSceneMedia({
        projectId,
        sceneId: currentScene.sceneId,
        ...asset,
        action,
        slotIndex,
      }).unwrap();
      refetch();
    } catch (err) {
      console.error("Assign media failed:", err);
    }
  };

  // Voice synthesis
  const handleSynthesizeCurrentVoice = async () => {
    if (!currentScene) return;
    try {
      await generateVoice({ projectId, sceneId: currentScene.sceneId }).unwrap();
      refetch();
    } catch (err) {
      console.error("Voice synthesis failed:", err);
    }
  };

  const handleSynthesizeAllVoice = async () => {
    try {
      await generateVoice({ projectId }).unwrap();
      refetch();
    } catch (err) {
      console.error("All voice synthesis failed:", err);
    }
  };

  // Handle Background Music Selection
  const handleSelectMusic = async (musicObj) => {
    try {
      await updateVideoProject({
        projectId,
        selectedMusic: musicObj || { title: null, fileUrl: null, volume: 0.12, enabled: false },
      }).unwrap();
      refetch();
    } catch (err) {
      console.error("Update music failed:", err);
    }
  };

  // Handle Custom Background Music Upload
  const handleUploadMusic = async (file) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadMusicTrack(formData).unwrap();
      if (res?.data?.fileUrl) {
        await handleSelectMusic({
          title: res.data.title || "Custom Background Music",
          fileUrl: res.data.fileUrl,
          volume: project?.selectedMusic?.volume ?? 0.12,
          enabled: true,
        });
      }
    } catch (err) {
      console.error("Music upload failed:", err);
    }
  };

  // Handle Local Media Upload
  const handleUploadMedia = async (file) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadLocalMedia(formData).unwrap();
      if (res?.data && currentScene) {
        await handleSelectMedia(res.data);
      }
      refetchMediaLibrary();
    } catch (err) {
      console.error("Local upload failed:", err);
    }
  };

  // Handle Web URL Import
  const handleImportMediaUrl = async (url) => {
    try {
      const res = await importMediaFromUrl({ url }).unwrap();
      if (res?.data && currentScene) {
        await handleSelectMedia(res.data);
      }
      refetchMediaLibrary();
      return res?.data;
    } catch (err) {
      console.error("URL import failed:", err);
      throw err;
    }
  };

  // Handle AI Image Generation
  const handleGenerateAiImage = async ({ prompt, style }) => {
    try {
      const res = await generateAiImage({ prompt, style }).unwrap();
      if (res?.data && currentScene) {
        await handleSelectMedia(res.data);
      }
      refetchMediaLibrary();
      return res?.data;
    } catch (err) {
      console.error("AI image generation failed:", err);
      throw err;
    }
  };

  // Handle Backdrop Creation
  const handleCreateBackdrop = async ({ color1, color2, name }) => {
    try {
      const res = await createBackdrop({ color1, color2, name }).unwrap();
      if (res?.data && currentScene) {
        await handleSelectMedia(res.data);
      }
      refetchMediaLibrary();
      return res?.data;
    } catch (err) {
      console.error("Backdrop creation failed:", err);
      throw err;
    }
  };

  // Handle Branding Updates with instantaneous optimistic canvas feedback
  const handleUpdateBranding = async (brandingUpdates) => {
    setLiveBrandingConfig((prev) => {
      const base = prev || project?.brandingConfig || {};
      return {
        ...base,
        ...brandingUpdates,
        frameSettings: {
          ...(base.frameSettings || {}),
          ...(brandingUpdates.frameSettings || {}),
        },
        headlineSettings: {
          ...(base.headlineSettings || {}),
          ...(brandingUpdates.headlineSettings || {}),
        },
        subtitleSettings: {
          ...(base.subtitleSettings || {}),
          ...(brandingUpdates.subtitleSettings || {}),
        },
      };
    });

    setLastSavedText("Saving...");
    try {
      await updateVideoProject({
        projectId,
        brandingConfig: brandingUpdates,
      }).unwrap();
      setLastSavedText("Saved");
    } catch (err) {
      console.error("Update branding failed:", err);
      setLastSavedText("Save error");
    }
  };

  // Handle Bottom Banner Upload
  const handleUploadBanner = async (file) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadBannerMedia(formData).unwrap();
      if (res?.data?.url) {
        await handleUpdateBranding({
          bottomBannerUrl: res.data.url,
          bottomBannerAssetId: res.data.assetId,
          bottomBannerVisible: true,
        });
      }
    } catch (err) {
      console.error("Banner upload failed:", err);
    }
  };

  // Handle Channel Logo Upload
  const handleUploadLogo = async (file) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadLogoMedia(formData).unwrap();
      if (res?.data?.url) {
        await handleUpdateBranding({
          logoUrl: res.data.url,
          logoVisible: true,
        });
      }
    } catch (err) {
      console.error("Logo upload failed:", err);
    }
  };

  // Reorder Scenes
  const handleReorderScene = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= scenes.length) return;

    const newOrder = [...scenes];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);

    await reorderScenes({
      projectId,
      sceneIds: newOrder.map((s) => s.sceneId),
    }).unwrap();
    setSelectedSceneIndex(targetIndex);
    refetch();
  };

  // Split clip at playhead (sub-second / frame-level precision)
  const handleSplitClip = async (splitTime) => {
    if (!currentScene) return;
    const offset = splitTime - currentScene.startTime;
    // Allow splitting at any point down to 0.1s (100ms / 3 frames)
    if (offset < 0.1 || offset > currentScene.duration - 0.1) return;

    const firstDuration = Math.round(offset * 100) / 100;
    const secondDuration = Math.round((currentScene.duration - offset) * 100) / 100;

    // Truncate current scene
    await handleUpdateScene({ duration: firstDuration });

    // Insert split duplicate
    const newSceneId = crypto.randomUUID();
    const newScene = {
      sceneId: newSceneId,
      order: currentScene.order + 1,
      sectionTitle: `${currentScene.sectionTitle || "Scene"} (Part 2)`,
      narrationText: currentScene.narrationText,
      startTime: currentScene.startTime + firstDuration,
      duration: secondDuration,
      mediaAsset: currentScene.mediaAsset,
      overlayText: currentScene.overlayText,
      subtitleText: currentScene.subtitleText,
      transition: "cut",
    };

    const updatedScenes = [...scenes];
    updatedScenes.splice(selectedSceneIndex + 1, 0, newScene);
    await reorderScenes({
      projectId,
      sceneIds: updatedScenes.map((s) => s.sceneId),
    }).unwrap();
    refetch();
  };

  // Delete scene
  const handleDeleteClip = async (index) => {
    if (scenes.length <= 1) return;
    const updatedScenes = scenes.filter((_, idx) => idx !== index);
    await reorderScenes({
      projectId,
      sceneIds: updatedScenes.map((s) => s.sceneId),
    }).unwrap();
    setSelectedSceneIndex(Math.max(0, index - 1));
    refetch();
  };

  // Skip to next/previous scene
  const handleSkipScene = (direction) => {
    const newIdx = selectedSceneIndex + direction;
    if (newIdx >= 0 && newIdx < scenes.length) {
      setSelectedSceneIndex(newIdx);
      setCurrentTime(scenes[newIdx].startTime || 0);
    }
  };

  if (isLoading || !project) {
    return (
      <div className="h-screen w-screen bg-[#121316] flex items-center justify-center text-white text-xs">
        <Loader2 className="w-6 h-6 animate-spin text-[#FF5A36] mr-2" />
        Loading Professional Video Studio...
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#121316] flex flex-col overflow-hidden text-[#F7F4EF]">
      {/* 1. Top Desktop Toolbar */}
      <EditorToolbar
        project={project}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        isSaving={isUpdatingScene}
        lastSavedText={lastSavedText}
        onExport={() => router.push(`/video-studio/${projectId}/export`)}
      />

      {/* 2. Middle 3-Column Studio Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Left: Tabbed Asset Panel */}
        <AssetPanel
          scenes={scenes}
          selectedSceneIndex={selectedSceneIndex}
          onSelectScene={setSelectedSceneIndex}
          onReorderScene={handleReorderScene}
          onSelectMedia={handleSelectMedia}
          searchQuery={mediaQuery}
          onSearchChange={setMediaQuery}
          onTriggerSearch={handleTriggerSearch}
          searchResults={searchResultsData?.data || []}
          isSearching={isSearching}
          onSynthesizeAllVoice={handleSynthesizeAllVoice}
          isGeneratingAllVoice={isGeneratingVoice}
          musicTracks={musicTracksData?.data || []}
          selectedMusic={project.selectedMusic}
          onSelectMusic={handleSelectMusic}
          onUploadMusic={handleUploadMusic}
          isUploadingMusic={isUploadingMusic}
          onUploadMedia={handleUploadMedia}
          isUploading={isUploadingMedia}
          brandingConfig={activeBranding}
          onUpdateBranding={handleUpdateBranding}
          bannerLibrary={bannerLibraryData?.data || []}
          logoLibrary={logoLibraryData?.data || []}
          onUploadBanner={handleUploadBanner}
          isUploadingBanner={isUploadingBanner}
          onUploadLogo={handleUploadLogo}
          isUploadingLogo={isUploadingLogo}
          activeTab={activeAssetTab}
          onTabChange={setActiveAssetTab}
          mediaLibrary={mediaLibraryData?.data || []}
          onImportMediaUrl={handleImportMediaUrl}
          isImportingUrl={isImportingUrl}
          onGenerateAiImage={handleGenerateAiImage}
          isGeneratingAi={isGeneratingAi}
          onCreateBackdrop={handleCreateBackdrop}
          isCreatingBackdrop={isCreatingBackdrop}
          mediaSubTab={mediaSubTab}
          onMediaSubTabChange={setMediaSubTab}
          project={project}
          mediaTargetMode={mediaTargetMode}
          onSetMediaTargetMode={setMediaTargetMode}
          selectedMediaSlot={selectedMediaSlot}
          onSelectMediaSlot={setSelectedMediaSlot}
        />

        {/* Center: 9:16 Vertical Video Canvas */}
        <VideoCanvas
          project={project}
          scenes={scenes}
          selectedSceneIndex={selectedSceneIndex}
          currentScene={currentScene}
          currentTime={currentTime}
          totalDuration={project.totalDuration || 60}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying(!isPlaying)}
          onResetTime={() => {
            setCurrentTime(0);
            setIsPlaying(false);
          }}
          resolveAudioUrl={resolveAudioUrl}
          audioRef={audioRef}
          onOpenMediaSearch={handleTriggerSearch}
          brandingConfig={activeBranding}
          onUpdateBranding={handleUpdateBranding}
          onSelectLayer={setSelectedLayer}
          onOpenBannerTab={() => setActiveAssetTab("branding")}
          logoLibrary={logoLibraryData?.data || []}
          onUploadLogo={handleUploadLogo}
          isUploadingLogo={isUploadingLogo}
          playbackSpeed={playbackSpeed}
          onPlaybackSpeedChange={(speed) => {
            setPlaybackSpeed(speed);
            handleUpdateBranding({ playbackSpeed: speed });
          }}
          onSeek={setCurrentTime}
          onSkipScene={handleSkipScene}
          selectedLayer={selectedLayer}
        />

        {/* Right: Properties Inspector */}
        <PropertiesInspector
          project={project}
          currentScene={currentScene}
          onUpdateScene={handleUpdateScene}
          onSynthesizeVoice={handleSynthesizeCurrentVoice}
          isSynthesizingVoice={isGeneratingVoice}
          onOpenMediaSearch={handleTriggerSearch}
          selectedLayer={selectedLayer}
          onSelectLayer={setSelectedLayer}
          brandingConfig={activeBranding}
          onUpdateBranding={handleUpdateBranding}
          bannerLibrary={bannerLibraryData?.data || []}
          logoLibrary={logoLibraryData?.data || []}
          onUploadBanner={handleUploadBanner}
          isUploadingBanner={isUploadingBanner}
          onUploadLogo={handleUploadLogo}
          isUploadingLogo={isUploadingLogo}
          onTabChange={setActiveAssetTab}
          onMediaSubTabChange={setMediaSubTab}
          mediaTargetMode={mediaTargetMode}
          onSetMediaTargetMode={setMediaTargetMode}
          selectedMediaSlot={selectedMediaSlot}
          onSelectMediaSlot={setSelectedMediaSlot}
        />
      </div>

      {/* 3. Lower Multitrack Timeline */}
      <MultitrackTimeline
        scenes={scenes}
        selectedSceneIndex={selectedSceneIndex}
        onSelectScene={setSelectedSceneIndex}
        currentTime={currentTime}
        totalDuration={project.totalDuration || 60}
        onSeek={setCurrentTime}
        zoom={timelineZoom}
        onZoomChange={setTimelineZoom}
        onSplitClip={handleSplitClip}
        onDeleteClip={handleDeleteClip}
        selectedMusic={project.selectedMusic}
        onOpenMusicTab={() => setActiveAssetTab("music")}
      />
    </div>
  );
}
