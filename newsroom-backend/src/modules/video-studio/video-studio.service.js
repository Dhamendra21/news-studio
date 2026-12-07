import VideoProject from "./video-project.model.js";
import RenderJob from "./render-job.model.js";
import { ScenePlannerService } from "./scene-planner.service.js";
import ContentPackage from "../content-packages/content-package.model.js";
import { VoiceService } from "../voice/voice.service.js";
import fs from "node:fs/promises";
import path from "node:path";

export class VideoStudioService {
  /**
   * Automatically resolve channel branding defaults from stored channel assets or previous projects
   */
  static async getDefaultBranding(title = "RED NEWS BHARAT") {
    let resolvedBranding = {
      playbackSpeed: 1,
      frameSettings: {
        outerBgColor: "#CC0000",
        borderColor: "#FFD700",
        borderThickness: 6,
        paddingTop: 8,
        paddingBottom: 8,
        paddingX: 8,
        enabled: true,
      },
      headlineSettings: {
        text: title || "RED NEWS BHARAT",
        bgColor: "#8B0000",
        textColor: "#FFD700",
        borderColor: "#FFD700",
        fontSize: 16,
        fontFamily: "Noto Sans Devanagari",
        enabled: true,
        showBreakingLabel: true,
        breakingText: "BREAKING",
        breakingFontSize: 10,
        heightPercent: 10,
      },
      logoAssetId: null,
      logoUrl: null,
      logoOpacity: 0.95,
      logoPosition: "top-left",
      logoSizePercent: 14,
      logoVisible: true,
      bottomBannerAssetId: null,
      bottomBannerUrl: null,
      bottomBannerVisible: true,
      bottomBannerFit: "contain",
      bottomBannerHeightPercent: 18,
      bottomBannerPosition: "bottom-center",
      subtitleSettings: {
        enabled: true,
        bgEnabled: true,
        boxWidthPercent: 88,
        positionX: 50,
        positionY: 78,
        fontSize: 12,
        fontFamily: "Noto Sans Devanagari",
        textColor: "#FDE047",
        bgColor: "rgba(0,0,0,0.85)",
      },
    };

    // 1. Check if an existing project in MongoDB has branding with logo or banner
    try {
      const latestBranded = await VideoProject.findOne({
        $or: [
          { "brandingConfig.logoUrl": { $ne: null } },
          { "brandingConfig.bottomBannerUrl": { $ne: null } },
        ],
      })
        .sort({ updatedAt: -1 })
        .lean();

      if (latestBranded?.brandingConfig) {
        resolvedBranding = {
          ...resolvedBranding,
          ...latestBranded.brandingConfig,
          frameSettings: {
            ...resolvedBranding.frameSettings,
            ...(latestBranded.brandingConfig.frameSettings || {}),
          },
          headlineSettings: {
            ...resolvedBranding.headlineSettings,
            ...(latestBranded.brandingConfig.headlineSettings || {}),
            text: title || latestBranded.brandingConfig.headlineSettings?.text || "RED NEWS BHARAT",
          },
          subtitleSettings: {
            ...resolvedBranding.subtitleSettings,
            ...(latestBranded.brandingConfig.subtitleSettings || {}),
          },
        };
      }
    } catch (e) {
      // Ignore DB query errors during fallback resolution
    }

    // 2. If logoUrl is still null, scan storage/logos for the newest stored channel logo
    if (!resolvedBranding.logoUrl) {
      try {
        const logoDir = path.resolve(process.cwd(), "storage/logos");
        const files = await fs.readdir(logoDir);
        let newestFile = null;
        let newestTime = 0;
        for (const file of files) {
          const ext = path.extname(file).toLowerCase();
          if ([".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext)) {
            const stat = await fs.stat(path.join(logoDir, file));
            const time = stat.mtimeMs || stat.birthtimeMs || 0;
            if (time > newestTime) {
              newestTime = time;
              newestFile = file;
            }
          }
        }
        if (newestFile) {
          resolvedBranding.logoUrl = `/api/v1/video-projects/logos/${newestFile}`;
          resolvedBranding.logoAssetId = newestFile;
          resolvedBranding.logoVisible = true;
        }
      } catch (e) {}
    }

    // 3. If bottomBannerUrl is still null, scan storage/banners for the newest stored banner
    if (!resolvedBranding.bottomBannerUrl) {
      try {
        const bannerDir = path.resolve(process.cwd(), "storage/banners");
        const files = await fs.readdir(bannerDir);
        let newestFile = null;
        let newestTime = 0;
        for (const file of files) {
          const ext = path.extname(file).toLowerCase();
          if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
            const stat = await fs.stat(path.join(bannerDir, file));
            const time = stat.mtimeMs || stat.birthtimeMs || 0;
            if (time > newestTime) {
              newestTime = time;
              newestFile = file;
            }
          }
        }
        if (newestFile) {
          resolvedBranding.bottomBannerUrl = `/api/v1/video-projects/banners/${newestFile}`;
          resolvedBranding.bottomBannerAssetId = newestFile;
          resolvedBranding.bottomBannerVisible = true;
        }
      } catch (e) {}
    }

    return resolvedBranding;
  }

  /**
   * Create a new Video Project and automatically plan scenes
   */
  static async createProject({
    title,
    description = "",
    contentPackageId = null,
    researchTopicId = null,
    format = "SHORTS",
    language = "HINDI",
    targetDuration = 60,
    brandingConfig = null,
    userId,
  }) {
    let plannedScenes = [];

    // If Content Package is provided, load and plan scenes using Gemini
    if (contentPackageId) {
      const contentPkg = await ContentPackage.findById(contentPackageId).lean();
      if (!contentPkg) {
        throw new Error("Specified ContentPackage not found");
      }
      plannedScenes = await ScenePlannerService.planScenes({
        contentPackage: contentPkg,
        language,
        targetDuration,
      });
    }

    const totalDuration = plannedScenes.reduce((acc, s) => acc + s.duration, 0);

    // Automatically resolve default channel branding (logo, banner, colors)
    const channelDefaultBranding = await VideoStudioService.getDefaultBranding(title);
    const finalBrandingConfig = {
      ...channelDefaultBranding,
      ...(brandingConfig || {}),
      frameSettings: {
        ...(channelDefaultBranding.frameSettings || {}),
        ...(brandingConfig?.frameSettings || {}),
      },
      headlineSettings: {
        ...(channelDefaultBranding.headlineSettings || {}),
        ...(brandingConfig?.headlineSettings || {}),
        text: title || brandingConfig?.headlineSettings?.text || channelDefaultBranding.headlineSettings?.text || "RED NEWS BHARAT",
      },
      subtitleSettings: {
        ...(channelDefaultBranding.subtitleSettings || {}),
        ...(brandingConfig?.subtitleSettings || {}),
      },
    };

    const project = await VideoProject.create({
      title,
      description,
      contentPackageId,
      researchTopicId,
      format,
      language,
      aspectRatio: "9:16",
      targetDuration,
      totalDuration,
      status: plannedScenes.length > 0 ? "DRAFT" : "PLANNING",
      scenes: plannedScenes,
      brandingConfig: finalBrandingConfig,
      createdBy: userId,
    });

    return project;
  }

  /**
   * Get all video projects with pagination
   */
  static async getProjects({ page = 1, limit = 20, status = null }) {
    const query = {};
    if (status) query.status = status;

    const skip = (page - 1) * limit;
    const [projects, total] = await Promise.all([
      VideoProject.find(query)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("contentPackageId", "selectedTitle format language")
        .populate("createdBy", "name email")
        .lean(),
      VideoProject.countDocuments(query),
    ]);

    return {
      projects,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get video project by ID
   */
  static async getProjectById(projectId) {
    const project = await VideoProject.findById(projectId)
      .populate("contentPackageId")
      .populate("researchTopicId")
      .populate("currentRenderJobId")
      .populate("createdBy", "name email");

    if (!project) throw new Error("Video Project not found");

    // If brandingConfig is missing logoUrl or bottomBannerUrl, auto-attach active channel branding from storage
    if (!project.brandingConfig?.logoUrl || !project.brandingConfig?.bottomBannerUrl) {
      try {
        const defaults = await VideoStudioService.getDefaultBranding(project.title);
        let modified = false;

        if (!project.brandingConfig?.logoUrl && defaults.logoUrl && project.brandingConfig?.logoVisible !== false) {
          project.brandingConfig = project.brandingConfig || {};
          project.brandingConfig.logoUrl = defaults.logoUrl;
          project.brandingConfig.logoAssetId = defaults.logoAssetId;
          project.brandingConfig.logoVisible = true;
          modified = true;
        }

        if (!project.brandingConfig?.bottomBannerUrl && defaults.bottomBannerUrl && project.brandingConfig?.bottomBannerVisible !== false) {
          project.brandingConfig = project.brandingConfig || {};
          project.brandingConfig.bottomBannerUrl = defaults.bottomBannerUrl;
          project.brandingConfig.bottomBannerAssetId = defaults.bottomBannerAssetId;
          project.brandingConfig.bottomBannerVisible = true;
          modified = true;
        }

        if (modified) {
          await project.save();
        }
      } catch (e) {
        // Non-blocking fallback
      }
    }

    return project;
  }

  /**
   * Generate or Regenerate scene plan for a project
   */
  static async generateScenesForProject(projectId, userId) {
    const project = await VideoProject.findById(projectId);
    if (!project) throw new Error("Video Project not found");

    if (!project.contentPackageId) {
      throw new Error("No ContentPackage linked to this project to plan scenes from");
    }

    const contentPkg = await ContentPackage.findById(project.contentPackageId).lean();
    if (!contentPkg) throw new Error("Linked ContentPackage not found");

    const plannedScenes = await ScenePlannerService.planScenes({
      contentPackage: contentPkg,
      language: project.language,
      targetDuration: project.targetDuration,
    });

    project.scenes = plannedScenes;
    project.totalDuration = plannedScenes.reduce((acc, s) => acc + s.duration, 0);
    project.status = "DRAFT";
    project.updatedBy = userId;

    await project.save();
    return project;
  }

  /**
   * Search media assets for a project or scene
   */
  static async searchMedia({ query, mediaType = "all", orientation = "portrait", limit = 12 }) {
    const { MediaFinderService } = await import("./media-finder.service.js");
    return MediaFinderService.searchMedia({ query, mediaType, orientation, limit });
  }

  /**
   * Select and assign media asset to a scene
   */
  static async selectSceneMedia(projectId, sceneId, mediaAsset, userId) {
    const project = await VideoProject.findById(projectId);
    if (!project) throw new Error("Video Project not found");

    const scene = project.scenes.find((s) => s.sceneId === sceneId);
    if (!scene) throw new Error("Scene not found in project");

    const newAsset = {
      id: mediaAsset.id || crypto.randomUUID().slice(0, 8),
      provider: mediaAsset.provider,
      assetId: mediaAsset.assetId,
      mediaType: mediaAsset.mediaType,
      url: mediaAsset.url,
      previewUrl: mediaAsset.previewUrl || mediaAsset.url,
      title: mediaAsset.title || "",
      creator: mediaAsset.creator || "",
      sourcePageUrl: mediaAsset.sourcePageUrl || null,
      license: mediaAsset.license || "Free to use",
      attribution: mediaAsset.attribution || "",
      scale: mediaAsset.scale || 100,
      fit: mediaAsset.fit || "cover",
      positionX: mediaAsset.positionX ?? 50,
      positionY: mediaAsset.positionY ?? 50,
      brightness: mediaAsset.brightness ?? 100,
      contrast: mediaAsset.contrast ?? 100,
      saturation: mediaAsset.saturation ?? 100,
      filter: mediaAsset.filter || "none",
      audioMuted: mediaAsset.audioMuted !== false,
      audioVolume: mediaAsset.audioVolume ?? 0.3,
    };

    if (mediaAsset.action === "add") {
      // Append as an additional media asset on the scene
      if (!Array.isArray(scene.mediaAssets) || scene.mediaAssets.length === 0) {
        scene.mediaAssets = scene.mediaAsset?.url ? [scene.mediaAsset, newAsset] : [newAsset];
      } else {
        scene.mediaAssets.push(newAsset);
      }
      const count = scene.mediaAssets.length;
      const subDur = Math.round((scene.duration / count) * 100) / 100;
      scene.mediaAssets.forEach((ma) => {
        ma.duration = subDur;
      });
      scene.mediaAsset = scene.mediaAssets[0];
    } else if (mediaAsset.slotIndex !== undefined && Array.isArray(scene.mediaAssets) && scene.mediaAssets[mediaAsset.slotIndex]) {
      // Replace specific slot index
      scene.mediaAssets[mediaAsset.slotIndex] = { ...scene.mediaAssets[mediaAsset.slotIndex], ...newAsset };
      scene.mediaAsset = scene.mediaAssets[0];
    } else {
      // Default: replace primary asset
      scene.mediaAsset = newAsset;
      scene.mediaAssets = [newAsset];
    }

    scene.status = scene.voiceAsset?.audioUrl ? "COMPLETED" : "MEDIA_READY";
    project.updatedBy = userId;

    await project.save();
    return project;
  }

  /**
   * Update a specific scene
   */
  static async updateScene(projectId, sceneId, sceneUpdates, userId) {
    const project = await VideoProject.findById(projectId);
    if (!project) throw new Error("Video Project not found");

    const scene = project.scenes.find((s) => s.sceneId === sceneId);
    if (!scene) throw new Error("Scene not found in project");

    Object.assign(scene, sceneUpdates);

    // Keep mediaAsset in sync with mediaAssets[0] if mediaAssets was updated
    if (Array.isArray(scene.mediaAssets) && scene.mediaAssets.length > 0) {
      if (sceneUpdates.duration !== undefined && !sceneUpdates.mediaAssets) {
        const targetDur = Math.max(0.1, Number(scene.duration) || 5);
        const currentSum = scene.mediaAssets.reduce((sum, ma) => sum + (Number(ma.duration) > 0 ? Number(ma.duration) : 0), 0);
        if (currentSum > 0) {
          const factor = targetDur / currentSum;
          scene.mediaAssets.forEach((ma) => {
            ma.duration = Math.round((ma.duration || 0) * factor * 100) / 100;
          });
        } else {
          const evenDur = Math.round((targetDur / scene.mediaAssets.length) * 100) / 100;
          scene.mediaAssets.forEach((ma) => {
            ma.duration = evenDur;
          });
        }
      }
      scene.mediaAsset = scene.mediaAssets[0];
    }

    // Recalculate timeline start times
    let runningTime = 0;
    project.scenes.forEach((s) => {
      s.startTime = Math.round(runningTime * 100) / 100;
      runningTime += s.duration;
    });
    project.totalDuration = Math.round(runningTime * 100) / 100;
    project.updatedBy = userId;

    await project.save();
    return project;
  }

  /**
   * Reorder scenes in project
   */
  static async reorderScenes(projectId, orderedSceneIds, userId) {
    const project = await VideoProject.findById(projectId);
    if (!project) throw new Error("Video Project not found");

    const sceneMap = new Map(project.scenes.map((s) => [s.sceneId, s]));
    const reordered = [];

    orderedSceneIds.forEach((id, idx) => {
      const s = sceneMap.get(id);
      if (s) {
        s.order = idx + 1;
        reordered.push(s);
      }
    });

    // Append any scenes not included in ordered list
    project.scenes.forEach((s) => {
      if (!orderedSceneIds.includes(s.sceneId)) {
        s.order = reordered.length + 1;
        reordered.push(s);
      }
    });

    // Recompute timeline
    let runningTime = 0;
    reordered.forEach((s) => {
      s.startTime = Math.round(runningTime * 100) / 100;
      runningTime += s.duration;
    });

    project.scenes = reordered;
    project.totalDuration = Math.round(runningTime * 100) / 100;
    project.updatedBy = userId;

    await project.save();
    return project;
  }

  /**
   * Synthesize voice narration for an individual scene or entire project
   */
  static async generateSceneVoice(projectId, sceneId = null, userId) {
    const project = await VideoProject.findById(projectId);
    if (!project) throw new Error("Video Project not found");

    const targetScenes = sceneId
      ? project.scenes.filter((s) => s.sceneId === sceneId)
      : project.scenes;

    if (targetScenes.length === 0) {
      throw new Error("No scenes found to synthesize voice for");
    }

    for (const scene of targetScenes) {
      if (!scene.narrationText) continue;

      const audio = await VoiceService.synthesize({
        text: scene.narrationText,
        format: "mp3",
      });

      scene.voiceAsset = {
        audioUrl: audio.relativeUrl,
        durationSeconds: audio.durationSeconds,
        voice: "hi_IN-priyamvada-medium",
      };

      // Automatically sync scene duration to audio length with a 0.5s natural pause
      const minDuration = Math.ceil(audio.durationSeconds + 0.5);
      if (scene.duration < minDuration) {
        scene.duration = minDuration;
        if (Array.isArray(scene.mediaAssets) && scene.mediaAssets.length > 0) {
          const currentSum = scene.mediaAssets.reduce((sum, ma) => sum + (Number(ma.duration) > 0 ? Number(ma.duration) : 0), 0);
          if (currentSum > 0) {
            const factor = scene.duration / currentSum;
            scene.mediaAssets.forEach((ma) => {
              ma.duration = Math.round((ma.duration || 0) * factor * 100) / 100;
            });
          } else {
            const evenDur = Math.round((scene.duration / scene.mediaAssets.length) * 100) / 100;
            scene.mediaAssets.forEach((ma) => {
              ma.duration = evenDur;
            });
          }
          scene.mediaAsset = scene.mediaAssets[0];
        }
      }
      scene.status = scene.mediaAsset?.url ? "COMPLETED" : "AUDIO_READY";
    }

    // Recompute timeline
    let runningTime = 0;
    project.scenes.forEach((s) => {
      s.startTime = Math.round(runningTime * 100) / 100;
      runningTime += s.duration;
    });
    project.totalDuration = Math.round(runningTime * 100) / 100;
    project.updatedBy = userId;

    await project.save();
    return project;
  }

  /**
   * Export subtitles for a project in ASS or SRT format
   */
  static async exportSubtitles(projectId, format = "srt") {
    const project = await VideoProject.findById(projectId).lean();
    if (!project) throw new Error("Video Project not found");

    const { SubtitleService } = await import("./subtitle.service.js");
    const filename = `${projectId}_subtitles.${format}`;
    const outputPath = path.resolve(process.cwd(), "storage/videos", filename);

    if (format === "ass") {
      await SubtitleService.generateAssSubtitles({
        scenes: project.scenes,
        outputPath,
        videoWidth: project.renderSettings?.resolution?.width || 1080,
        videoHeight: project.renderSettings?.resolution?.height || 1920,
      });
    } else {
      await SubtitleService.generateSrtSubtitles({
        scenes: project.scenes,
        outputPath,
      });
    }

    const content = await fs.readFile(outputPath, "utf-8");
    return {
      filename,
      content,
      format,
    };
  }

  /**
   * Update video project settings (render settings, background music, title)
   */
  static async updateProject(projectId, updateData, userId) {
    const project = await VideoProject.findById(projectId);
    if (!project) throw new Error("Video project not found");

    if (updateData.title) project.title = updateData.title;
    if (updateData.description !== undefined) project.description = updateData.description;

    if (updateData.renderSettings) {
      project.renderSettings = {
        ...project.renderSettings.toObject(),
        ...updateData.renderSettings,
      };
    }

    if (updateData.selectedMusic) {
      project.selectedMusic = {
        ...project.selectedMusic?.toObject(),
        ...updateData.selectedMusic,
      };
    }

    if (updateData.brandingConfig) {
      const existing = project.brandingConfig ? (project.brandingConfig.toObject ? project.brandingConfig.toObject() : project.brandingConfig) : {};
      project.brandingConfig = {
        ...existing,
        ...updateData.brandingConfig,
        frameSettings: {
          ...(existing.frameSettings || {}),
          ...(updateData.brandingConfig.frameSettings || {}),
        },
        headlineSettings: {
          ...(existing.headlineSettings || {}),
          ...(updateData.brandingConfig.headlineSettings || {}),
        },
        subtitleSettings: {
          ...(existing.subtitleSettings || {}),
          ...(updateData.brandingConfig.subtitleSettings || {}),
        },
      };
    }

    project.updatedBy = userId;
    await project.save();
    return project;
  }

  /**
   * Dispatch background video rendering job
   */
  static async startRenderJob(
    projectId,
    { resolution = "1080x1920", playbackSpeed = null, qualityProfile = "high", fps = 30 },
    userId
  ) {
    const project = await VideoProject.findById(projectId);
    if (!project) throw new Error("Video Project not found");

    if (!project.scenes || project.scenes.length === 0) {
      throw new Error("Cannot render a project with zero scenes");
    }

    const { default: RenderJob } = await import("./render-job.model.js");
    const { FFmpegRendererService } = await import("./ffmpeg-renderer.service.js");

    // Check if an existing render job is currently running (with a 5-minute stale timeout)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const existingJob = await RenderJob.findOne({
      videoProjectId: projectId,
      status: { $in: ["QUEUED", "PROCESSING"] },
      updatedAt: { $gt: fiveMinutesAgo },
    });

    if (existingJob) {
      return existingJob;
    }

    // Mark any older stuck/orphaned jobs as FAILED so new render can proceed
    await RenderJob.updateMany(
      {
        videoProjectId: projectId,
        status: { $in: ["QUEUED", "PROCESSING"] },
        updatedAt: { $lte: fiveMinutesAgo },
      },
      {
        $set: {
          status: "FAILED",
          currentStage: "FAILED",
          error: "Render timed out or process was restarted",
        },
      }
    );

    let width = 1080;
    let height = 1920;
    if (resolution === "720x1280") {
      width = 720;
      height = 1280;
    } else if (resolution === "1080x1920") {
      width = 1080;
      height = 1920;
    } else if (resolution === "1440x2560") {
      width = 1440;
      height = 2560;
    } else if (resolution === "2160x3840") {
      width = 2160;
      height = 3840;
    } else if (typeof resolution === "string" && resolution.includes("x")) {
      const parts = resolution.split("x").map(Number);
      if (parts[0] && parts[1]) {
        width = parts[0];
        height = parts[1];
      }
    }

    project.renderSettings.resolution = { width, height };
    project.renderSettings.fps = Number(fps) || 30;
    project.renderSettings.qualityProfile = qualityProfile || "high";
    if (playbackSpeed !== null && playbackSpeed !== undefined) {
      project.renderSettings.playbackSpeed = Number(playbackSpeed) || 1;
    }
    await project.save();

    const job = await RenderJob.create({
      videoProjectId: projectId,
      status: "QUEUED",
      currentStage: "QUEUED",
      progress: 0,
      resolution,
      qualityProfile: qualityProfile || "high",
      fps: Number(fps) || 30,
      createdBy: userId,
      startedAt: new Date(),
    });

    project.currentRenderJobId = job._id;
    project.status = "RENDERING";
    await project.save();

    // Launch non-blocking background rendering worker
    setImmediate(async () => {
      try {
        await RenderJob.findByIdAndUpdate(job._id, { $set: { status: "PROCESSING" } });

        const renderResult = await FFmpegRendererService.renderProject({
          project,
          job,
          onProgress: async ({ stage, progress, outputUrl }) => {
            const updateFields = { currentStage: stage, progress };
            if (stage === "COMPLETED") {
              updateFields.status = "COMPLETED";
              if (outputUrl) updateFields.outputUrl = outputUrl;
              updateFields.completedAt = new Date();
            }
            await RenderJob.findByIdAndUpdate(job._id, { $set: updateFields }).catch(() => {});
          },
        });

        // Update Job completion atomically
        await RenderJob.findByIdAndUpdate(job._id, {
          $set: {
            status: "COMPLETED",
            currentStage: "COMPLETED",
            progress: 100,
            outputPath: renderResult.outputPath,
            outputUrl: renderResult.outputUrl,
            durationSeconds: renderResult.durationSeconds,
            timelineDurationSeconds: renderResult.timelineDurationSeconds,
            expectedDurationSeconds: renderResult.expectedDurationSeconds,
            durationDifferenceSeconds: renderResult.durationDifferenceSeconds,
            durationMatch: renderResult.durationMatch,
            fileSizeBytes: renderResult.fileSizeBytes,
            completedAt: new Date(),
          },
        });

        // Fetch fresh project document before pushing export version
        const freshProject = await VideoProject.findById(projectId);
        if (freshProject) {
          freshProject.status = "COMPLETED";
          freshProject.exportVersions.push({
            version: (freshProject.exportVersions?.length || 0) + 1,
            exportUrl: renderResult.outputUrl,
            resolution,
            fileSizeBytes: renderResult.fileSizeBytes,
            durationSeconds: renderResult.durationSeconds,
            timelineDurationSeconds: renderResult.timelineDurationSeconds,
            expectedDurationSeconds: renderResult.expectedDurationSeconds,
            durationDifferenceSeconds: renderResult.durationDifferenceSeconds,
            durationMatch: renderResult.durationMatch,
            renderedAt: new Date(),
          });
          await freshProject.save();
        }
      } catch (err) {
        console.error(`[Renderer] Job ${job._id} failed:`, err);
        await RenderJob.findByIdAndUpdate(job._id, {
          $set: {
            status: "FAILED",
            currentStage: "FAILED",
            error: err.message,
          },
        }).catch(() => {});

        await VideoProject.findByIdAndUpdate(projectId, {
          $set: { status: "FAILED" },
        }).catch(() => {});
      }
    });

    return job;
  }

  /**
   * Get render job status
   * Automatically expires abandoned/zombie render jobs if server restarted while rendering
   */
  static async getRenderJob(jobId) {
    const { default: RenderJob } = await import("./render-job.model.js");
    let job = await RenderJob.findById(jobId);
    if (!job) throw new Error("Render job not found");

    if ((job.status === "PROCESSING" || job.status === "QUEUED") && job.updatedAt) {
      const fourMinutesAgo = new Date(Date.now() - 4 * 60 * 1000);
      if (new Date(job.updatedAt) < fourMinutesAgo) {
        job.status = "FAILED";
        job.currentStage = "FAILED";
        job.error = "Render process was interrupted by a server restart. Please click 'Retry Render'.";
        await RenderJob.findByIdAndUpdate(job._id, {
          $set: {
            status: "FAILED",
            currentStage: "FAILED",
            error: job.error,
          },
        });
      }
    }

    return job.toObject ? job.toObject() : job;
  }
}

