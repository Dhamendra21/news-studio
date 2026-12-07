import fs from "node:fs/promises";
import { existsSync, createWriteStream } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import { pipeline } from "node:stream/promises";
import { SubtitleService } from "./subtitle.service.js";
import { VoiceService } from "../voice/voice.service.js";

export class FFmpegRendererService {
  /**
   * Render a complete 9:16 vertical video project into MP4
   * @param {Object} options
   * @param {Object} options.project - VideoProject document
   * @param {Object} options.job - RenderJob document
   * @param {Function} [options.onProgress] - Progress callback: ({ stage, progress }) => void
   * @returns {Promise<{ outputPath: string, outputUrl: string, durationSeconds: number, fileSizeBytes: number }>}
   */
  static async renderProject({ project, job, onProgress = () => {} }) {
    const isWindows = process.platform === "win32";
    const width = project.renderSettings?.resolution?.width || 1080;
    const height = project.renderSettings?.resolution?.height || 1920;
    const fps = project.renderSettings?.fps || 30;
    const qualityProfile = project.renderSettings?.qualityProfile || "high";

    // Dynamic broadcast encoding parameters based on user's quality profile
    let crf = "18";
    let preset = "faster";
    let audioBitrate = "256k";
    let audioSampleRate = "48000";

    if (qualityProfile === "master") {
      crf = "16"; // Visually lossless master
      preset = "fast";
      audioBitrate = "320k";
      audioSampleRate = "48000";
    } else if (qualityProfile === "high") {
      crf = "18"; // Crisp high-fidelity broadcast
      preset = "faster";
      audioBitrate = "256k";
      audioSampleRate = "48000";
    } else if (qualityProfile === "standard") {
      crf = "23"; // Fast draft
      preset = "veryfast";
      audioBitrate = "128k";
      audioSampleRate = "44100";
    }

    const projectId = String(project._id);
    const renderId = crypto.randomUUID();
    const tempDir = path.resolve(process.cwd(), "storage/temp", renderId);
    const outputDir = path.resolve(process.cwd(), "storage/videos");

    await fs.mkdir(tempDir, { recursive: true });
    await fs.mkdir(outputDir, { recursive: true });

    const finalMp4Filename = `${projectId}_v${(project.exportVersions?.length || 0) + 1}_${renderId.slice(0, 8)}.mp4`;
    const finalMp4Path = path.join(outputDir, finalMp4Filename);

    try {
      // 1. Stage: Prepare Assets & Voice-over
      onProgress({ stage: "PREPARING_ASSETS", progress: 10 });
      const preparedScenes = [];

      for (let i = 0; i < project.scenes.length; i++) {
        const scene = project.scenes[i];
        const sceneTempPrefix = path.join(tempDir, `scene_${i + 1}`);

        // Ensure voice audio exists for scene
        let audioPath = null;
        if (scene.voiceAsset?.audioUrl) {
          audioPath = path.resolve(process.cwd(), scene.voiceAsset.audioUrl.replace(/^\/api\/v1\/voice\/audio\//, "storage/audio/"));
        }

        if (!audioPath || !existsSync(audioPath)) {
          // Synthesize on the fly if missing
          const voiceRes = await VoiceService.synthesize({
            text: scene.narrationText,
            format: "mp3",
          });
          audioPath = path.resolve(process.cwd(), "storage/audio", voiceRes.filename);
        }

        // Download / localize all media assets for this scene
        const rawAssets = (Array.isArray(scene.mediaAssets) && scene.mediaAssets.length > 0)
          ? scene.mediaAssets
          : (scene.mediaAsset?.url ? [scene.mediaAsset] : []);

        const preparedAssets = [];
        for (let aIdx = 0; aIdx < rawAssets.length; aIdx++) {
          const ma = rawAssets[aIdx];
          const isVid = !!(ma.mediaType === "video" || ma.url?.match(/\.(mp4|webm|mov|mkv|avi|m4v)/i));
          const ext = isVid ? ".mp4" : ".jpg";
          const aVisualPath = `${sceneTempPrefix}_media_${aIdx + 1}${ext}`;

          if (ma.url?.startsWith("/api/v1/video-projects/uploads/")) {
            const localFilename = ma.url.replace(/^\/api\/v1\/video-projects\/uploads\//, "");
            const sourcePath = path.resolve(process.cwd(), "storage/media", localFilename);
            if (isVid) {
              await fs.copyFile(sourcePath, aVisualPath);
            } else {
              await this._normalizeImageToJpeg(sourcePath, aVisualPath, width, height);
            }
          } else if (ma.url) {
            if (isVid) {
              await this._downloadFile(ma.url, aVisualPath);
            } else {
              const rawTempPath = `${aVisualPath}.raw`;
              await this._downloadFile(ma.url, rawTempPath);
              await this._normalizeImageToJpeg(rawTempPath, aVisualPath, width, height);
              await fs.unlink(rawTempPath).catch(() => {});
            }
          } else {
            await this._generateSolidColorImage(aVisualPath, width, height);
          }

          preparedAssets.push({
            visualPath: aVisualPath,
            isVideoAsset: isVid,
            duration: Number(ma.duration) > 0 ? Number(ma.duration) : 0,
            scale: ma.scale || 100,
            fit: ma.fit || "cover",
            positionX: ma.positionX ?? 50,
            positionY: ma.positionY ?? 50,
            brightness: ma.brightness ?? 100,
            contrast: ma.contrast ?? 100,
            saturation: ma.saturation ?? 100,
            filter: ma.filter || "none",
            audioMuted: ma.audioMuted !== false,
            audioVolume: ma.audioVolume ?? 0.3,
          });
        }

        // Normalize sub-asset durations so their sum always matches scene.duration
        const targetSceneDur = Math.max(0.5, Number(scene.duration) || 5);
        if (preparedAssets.length > 0) {
          const explicitSum = preparedAssets.reduce((sum, a) => sum + (a.duration > 0 ? a.duration : 0), 0);
          const missingCount = preparedAssets.filter((a) => a.duration <= 0).length;
          if (missingCount === preparedAssets.length || explicitSum <= 0) {
            const evenDur = targetSceneDur / preparedAssets.length;
            preparedAssets.forEach((a) => {
              a.duration = evenDur;
            });
          } else if (missingCount > 0) {
            const remaining = Math.max(0.2 * missingCount, targetSceneDur - explicitSum);
            const fillDur = remaining / missingCount;
            preparedAssets.forEach((a) => {
              if (a.duration <= 0) a.duration = fillDur;
            });
            const newSum = preparedAssets.reduce((sum, a) => sum + a.duration, 0);
            const scaleFactor = targetSceneDur / newSum;
            preparedAssets.forEach((a) => {
              a.duration = a.duration * scaleFactor;
            });
          } else {
            const scaleFactor = targetSceneDur / explicitSum;
            preparedAssets.forEach((a) => {
              a.duration = a.duration * scaleFactor;
            });
          }
        }

        if (preparedAssets.length === 0) {
          const fallbackPath = `${sceneTempPrefix}_fallback.jpg`;
          await this._generateSolidColorImage(fallbackPath, width, height);
          preparedAssets.push({
            visualPath: fallbackPath,
            isVideoAsset: false,
            duration: scene.duration || 5,
            scale: 100,
            fit: "cover",
            positionX: 50,
            positionY: 50,
            brightness: 100,
            contrast: 100,
            saturation: 100,
            filter: "none",
            audioMuted: true,
            audioVolume: 0.3,
          });
        }

        preparedScenes.push({
          order: scene.order,
          duration: scene.duration || 5,
          audioPath,
          visualPath: preparedAssets[0].visualPath,
          isVideoAsset: preparedAssets[0].isVideoAsset,
          audioMuted: preparedAssets[0].audioMuted,
          audioVolume: preparedAssets[0].audioVolume,
          headline: scene.overlayText?.headline || "",
          transition: scene.transition || "fade",
          transitionDuration: scene.transitionDuration || 0.5,
          scale: preparedAssets[0].scale,
          fit: preparedAssets[0].fit,
          positionX: preparedAssets[0].positionX,
          positionY: preparedAssets[0].positionY,
          brightness: preparedAssets[0].brightness,
          contrast: preparedAssets[0].contrast,
          saturation: preparedAssets[0].saturation,
          filter: preparedAssets[0].filter,
          mediaLayout: scene.mediaLayout || "sequence",
          mediaAssets: preparedAssets,
        });
      }

      // 2. Stage: Render individual scene video clips framed within Central News Media Area
      onProgress({ stage: "RENDERING_CLIPS", progress: 30 });

      // Resolve branding paths & layout geometry upfront matching editor preview canvas
      let bottomBannerPath = null;
      const bannerUrl = project.brandingConfig?.bottomBannerUrl;
      if (project.brandingConfig?.bottomBannerVisible !== false && bannerUrl) {
        const relPath = bannerUrl
          .replace(/^\/api\/v1\/video-projects\/banners\//, "storage/banners/")
          .replace(/^\/api\/v1\/video-projects\/uploads\//, "storage/media/");
        const resolvedBanner = path.resolve(process.cwd(), relPath);
        if (existsSync(resolvedBanner)) {
          bottomBannerPath = resolvedBanner;
        }
      }

      let logoPath = null;
      const logoUrl = project.brandingConfig?.logoUrl;
      if (project.brandingConfig?.logoVisible !== false && logoUrl) {
        const relPath = logoUrl
          .replace(/^\/api\/v1\/video-projects\/logos\//, "storage/logos/")
          .replace(/^\/api\/v1\/video-projects\/banners\//, "storage/banners/")
          .replace(/^\/api\/v1\/video-projects\/uploads\//, "storage/media/");
        const resolvedLogo = path.resolve(process.cwd(), relPath);
        if (existsSync(resolvedLogo)) {
          logoPath = resolvedLogo;
        }
      }

      const headlineSettings = project.brandingConfig?.headlineSettings;
      let headlineH = 0;
      if (headlineSettings?.enabled !== false) {
        headlineH = Math.round((height * (headlineSettings?.heightPercent || 13)) / 100);
      }

      let bannerH = 0;
      if (bottomBannerPath) {
        bannerH = Math.round((height * (project.brandingConfig?.bottomBannerHeightPercent || 18)) / 100);
      }

      const frameSettings = project.brandingConfig?.frameSettings;
      const isFrameEnabled = frameSettings?.enabled !== false;
      const yellowBt = isFrameEnabled ? Math.max(12, Math.round((frameSettings?.borderThickness ?? 6) * (width / 480))) : 0;
      const redBt = isFrameEnabled ? Math.max(22, Math.round((frameSettings?.paddingX ?? 8) * (width / 340))) : 0;
      const totalBorderW = yellowBt + redBt;

      const mediaAreaW = width - totalBorderW * 2;
      const mediaAreaH = height - headlineH - bannerH;

      const sceneClipPaths = [];

      for (let i = 0; i < preparedScenes.length; i++) {
        const scene = preparedScenes[i];
        const clipOutputPath = path.join(tempDir, `clip_${i + 1}.mp4`);

        await this._renderSceneClip({
          scene,
          outputPath: clipOutputPath,
          width,
          height,
          headlineH,
          bannerH,
          totalBorderW,
          mediaAreaW,
          mediaAreaH,
          fps,
          crf,
          preset,
        });

        sceneClipPaths.push(clipOutputPath);
        const stageProgress = 30 + Math.round(((i + 1) / preparedScenes.length) * 35);
        onProgress({ stage: "RENDERING_CLIPS", progress: stageProgress });
      }

      // 3. Stage: Generate Subtitles
      onProgress({ stage: "GENERATING_SUBTITLES", progress: 70 });
      const assSubtitlePath = path.join(tempDir, "subtitles.ass");

      const subSettings = project.brandingConfig?.subtitleSettings || {};
      const posPctX = subSettings.positionX ?? 50; // 10% to 90% from left
      const posPctY = subSettings.positionY ?? 78; // 12% to 88% from top
      const desiredMarginFromBottom = Math.round((height * (100 - posPctY)) / 100);
      const safeBottomMargin = Math.max(bannerH + 30, desiredMarginFromBottom);

      await SubtitleService.generateAssSubtitles({
        scenes: project.scenes,
        outputPath: assSubtitlePath,
        videoWidth: width,
        videoHeight: height,
        headlineH,
        bannerH,
        mediaAreaH,
        mediaAreaW,
        totalBorderW,
        bottomMargin: safeBottomMargin,
        positionX: posPctX,
        positionY: posPctY,
        boxWidthPercent: subSettings.boxWidthPercent ?? 88,
        fontSize: subSettings.fontSize || 14,
        fontFamily: subSettings.fontFamily,
        textColor: subSettings.textColor || "#FDE047",
        bgColor: subSettings.bgColor || "rgba(0,0,0,0.85)",
        bgEnabled: subSettings.bgEnabled !== false,
        headlineSettings: project.brandingConfig?.headlineSettings,
        projectTitle: project.title,
      });

      // 4. Stage: Concatenate clips with smooth transitions
      onProgress({ stage: "ASSEMBLING_TRANSITIONS", progress: 76 });
      const intermediateVideoPath = path.join(tempDir, "transitioned_video.mp4");

      await this._assembleClipsWithTransitions({
        sceneClips: sceneClipPaths,
        preparedScenes,
        outputPath: intermediateVideoPath,
        width,
        height,
        fps,
        crf,
        preset,
        audioBitrate,
      });

      // 5. Stage: 5-Layer Branded Compositing (Headline, Bottom Banner, Logo, Frame Border, Subtitles, Audio)
      onProgress({ stage: "COMPOSITING_BRANDING", progress: 84 });
      let backgroundMusicPath = null;
      if (project.selectedMusic?.fileUrl && project.selectedMusic?.enabled) {
        const cleanMusicUrl = project.selectedMusic.fileUrl.split("?")[0];
        const relPath = cleanMusicUrl
          .replace(/^\/?api\/v1\/video-projects\/music\//, "storage/music/")
          .replace(/^\/?storage\/music\//, "storage/music/");
        const resolvedMusic = path.resolve(process.cwd(), relPath);
        if (existsSync(resolvedMusic)) {
          backgroundMusicPath = resolvedMusic;
        }
      }

      // 5. Stage: 5-Layer Branded Compositing (Headline, Bottom Banner, Logo, Frame Border, Subtitles, Audio)
      const finalFfmpegArgs = ["-y", "-i", intermediateVideoPath];
      let nextInputIdx = 1;

      let bgmInputIdx = null;
      if (backgroundMusicPath) {
        finalFfmpegArgs.push("-stream_loop", "-1", "-i", backgroundMusicPath);
        bgmInputIdx = nextInputIdx++;
      }

      let bannerInputIdx = null;
      if (bottomBannerPath) {
        finalFfmpegArgs.push("-i", bottomBannerPath);
        bannerInputIdx = nextInputIdx++;
      }

      let logoInputIdx = null;
      if (logoPath) {
        finalFfmpegArgs.push("-i", logoPath);
        logoInputIdx = nextInputIdx++;
      }

      const filterChains = [];
      let currentV = "0:v";
      let vStep = 0;

      // 1. Draw top headline bar if enabled
      if (headlineH > 0) {
        const headlineBg = headlineSettings?.bgColor || "#8B0000";
        const headlineBorder = headlineSettings?.borderColor || "#FFD700";
        const headlineBarFilter = `drawbox=x=0:y=0:w=iw:h=${headlineH}:color=${headlineBg}:t=fill,drawbox=x=0:y=${headlineH - 6}:w=iw:h=6:color=${headlineBorder}:t=fill`;
        const nextV = `v_head_${vStep++}`;
        filterChains.push(`[${currentV}]${headlineBarFilter}[${nextV}]`);
        currentV = nextV;
      }

      // 2. Overlay bottom promotional banner image if present
      if (bannerInputIdx !== null && bannerH > 0) {
        const bannerFit = project.brandingConfig?.bottomBannerFit || "contain";
        const scaleBannerFilter =
          bannerFit === "cover"
            ? `scale=${width}:${bannerH}:force_original_aspect_ratio=increase,crop=${width}:${bannerH}[b_scaled]`
            : `scale=${width}:${bannerH}:force_original_aspect_ratio=decrease,pad=${width}:${bannerH}:(ow-iw)/2:(oh-ih)/2:color=black@0[b_scaled]`;
        filterChains.push(`[${bannerInputIdx}:v]${scaleBannerFilter}`);
        const nextV = `v_banner_${vStep++}`;
        filterChains.push(`[${currentV}][b_scaled]overlay=x=0:y=main_h-${bannerH}:format=auto[${nextV}]`);
        currentV = nextV;
      }

      // 3. Overlay channel logo if present (positioned in central media area)
      if (logoInputIdx !== null) {
        const logoW = Math.round((width * (project.brandingConfig?.logoSizePercent || 14)) / 100);
        const logoOpacity = project.brandingConfig?.logoOpacity ?? 0.95;
        filterChains.push(`[${logoInputIdx}:v]scale=${logoW}:-1,format=rgba,colorchannelmixer=aa=${logoOpacity}[logo_scaled]`);
        const pos = project.brandingConfig?.logoPosition || "top-left";
        const safeMarginX = totalBorderW + 20;
        let overlayXY = `x=${safeMarginX}:y=${headlineH + 20}`;
        if (pos === "top-right") overlayXY = `x=main_w-overlay_w-${safeMarginX}:y=${headlineH + 20}`;
        else if (pos === "bottom-left") overlayXY = `x=${safeMarginX}:y=main_h-overlay_h-${bannerH + 20}`;
        else if (pos === "bottom-right") overlayXY = `x=main_w-overlay_w-${safeMarginX}:y=main_h-overlay_h-${bannerH + 20}`;

        const nextV = `v_logo_${vStep++}`;
        filterChains.push(`[${currentV}][logo_scaled]overlay=${overlayXY}:format=auto[${nextV}]`);
        currentV = nextV;
      }

      // 4. Draw dual-casing frame borders: Outer Yellow Border + Inner Red Casing + Accent Dividers
      if (isFrameEnabled) {
        const yellowColor = frameSettings?.borderColor || "#FFD700";
        const redColor = frameSettings?.outerBgColor || "#CC0000";
        const accentBt = 3;

        const drawBoxes = [
          // A. Inner Red Border Casing (around top, bottom, left, right)
          `drawbox=x=0:y=${yellowBt}:w=iw:h=${redBt}:color=${redColor}:t=fill`,
          `drawbox=x=0:y=ih-${yellowBt + redBt}:w=iw:h=${redBt}:color=${redColor}:t=fill`,
          `drawbox=x=${yellowBt}:y=0:w=${redBt}:h=ih:color=${redColor}:t=fill`,
          `drawbox=x=iw-${yellowBt + redBt}:y=0:w=${redBt}:h=ih:color=${redColor}:t=fill`,

          // B. Inner Thin Accent Gold Line separating red casing from central media
          `drawbox=x=${totalBorderW}:y=${headlineH}:w=${accentBt}:h=ih-${headlineH + bannerH}:color=${yellowColor}:t=fill`,
          `drawbox=x=iw-${totalBorderW + accentBt}:y=${headlineH}:w=${accentBt}:h=ih-${headlineH + bannerH}:color=${yellowColor}:t=fill`,

          // C. Outermost Yellow Border (all 4 exterior edges)
          `drawbox=x=0:y=0:w=iw:h=${yellowBt}:color=${yellowColor}:t=fill`,
          `drawbox=x=0:y=ih-${yellowBt}:w=iw:h=${yellowBt}:color=${yellowColor}:t=fill`,
          `drawbox=x=0:y=0:w=${yellowBt}:h=ih:color=${yellowColor}:t=fill`,
          `drawbox=x=iw-${yellowBt}:y=0:w=${yellowBt}:h=ih:color=${yellowColor}:t=fill`,

          // D. Horizontal Gold Dividers
          `drawbox=x=0:y=${headlineH}:w=iw:h=5:color=${yellowColor}:t=fill`,
        ];

        if (bannerH > 0) {
          drawBoxes.push(`drawbox=x=0:y=ih-${bannerH}:w=iw:h=4:color=${yellowColor}:t=fill`);
        }

        const frameFilter = drawBoxes.join(",");
        const nextV = `v_frame_${vStep++}`;
        filterChains.push(`[${currentV}]${frameFilter}[${nextV}]`);
        currentV = nextV;
      }

      // 5. Burn subtitles via ASS filter on top (if enabled)
      const isSubtitlesEnabled =
        project.renderSettings?.includeSubtitles !== false &&
        project.brandingConfig?.subtitleSettings?.enabled !== false;

      const candidateFontsDirs = [
        path.resolve(process.cwd(), "storage/fonts"),
        path.resolve(process.cwd(), "newsroom-backend/storage/fonts"),
      ];
      const validFontsDir = candidateFontsDirs.find((d) => existsSync(d)) || candidateFontsDirs[0];
      const fontsDir = validFontsDir.replace(/\\/g, "/").replace(/:/g, "\\:");
      if (isSubtitlesEnabled) {
        const safeAssPath = assSubtitlePath.replace(/\\/g, "/").replace(/:/g, "\\:");
        filterChains.push(`[${currentV}]ass='${safeAssPath}':fontsdir='${fontsDir}'[vout]`);
      } else {
        filterChains.push(`[${currentV}]null[vout]`);
      }

      // Audio mixing with ducking
      if (bgmInputIdx !== null) {
        const musicVol = project.selectedMusic?.volume || project.renderSettings?.backgroundMusicVolume || 0.12;
        filterChains.push(`[${bgmInputIdx}:a]volume=${musicVol}[bgm]`);
        filterChains.push(`[bgm][0:a]sidechaincompress=threshold=0.08:ratio=5:attack=100:release=400[ducked_bgm]`);
        filterChains.push(`[0:a][ducked_bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]`);
      }

      const filterComplex = filterChains.join(";");

      finalFfmpegArgs.push(
        "-filter_complex", filterComplex,
        "-map", "[vout]",
        "-map", bgmInputIdx !== null ? "[aout]" : "0:a",
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-aspect", "9:16",
        "-preset", preset,
        "-crf", crf,
        "-c:a", "aac",
        "-b:a", audioBitrate,
        "-ar", audioSampleRate,
        "-threads", "4",
        "-shortest",
        finalMp4Path
      );

      onProgress({ stage: "ENCODING_BROADCAST_VIDEO", progress: 91 });
      await this._runFfmpeg(finalFfmpegArgs);
      onProgress({ stage: "FINALIZING_PACKAGE", progress: 97 });

      let actualFinalMp4Path = finalMp4Path;
      const playbackSpeed = Number(project.renderSettings?.playbackSpeed || project.brandingConfig?.playbackSpeed || 1);

      if (playbackSpeed !== 1 && playbackSpeed >= 0.25 && playbackSpeed <= 3.0) {
        onProgress({ stage: "ADJUSTING_SPEED", progress: 95 });
        const speedMp4Filename = finalMp4Filename.replace(/\.mp4$/, `_speed_${playbackSpeed}x.mp4`);
        const speedMp4Path = path.join(outputDir, speedMp4Filename);

        // Calculate video PTS multiplier and audio atempo filter
        const ptsMult = (1 / playbackSpeed).toFixed(4);
        let atempoFilter = `atempo=${playbackSpeed}`;
        if (playbackSpeed < 0.5) {
          atempoFilter = `atempo=0.5,atempo=${(playbackSpeed / 0.5).toFixed(3)}`;
        } else if (playbackSpeed > 2.0) {
          atempoFilter = `atempo=2.0,atempo=${(playbackSpeed / 2.0).toFixed(3)}`;
        }

        const speedFilter = `[0:v]setpts=${ptsMult}*PTS[v_speed];[0:a]${atempoFilter}[a_speed]`;
        const speedArgs = [
          "-y",
          "-i", finalMp4Path,
          "-filter_complex", speedFilter,
          "-map", "[v_speed]",
          "-map", "[a_speed]",
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-aspect", "9:16",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-b:a", audioBitrate,
          "-ar", audioSampleRate,
          "-threads", "4",
          speedMp4Path,
        ];
        await this._runFfmpeg(speedArgs);
        await fs.unlink(finalMp4Path).catch(() => {});
        actualFinalMp4Path = speedMp4Path;
      }

      const stats = await fs.stat(actualFinalMp4Path);

      // Probe actual rendered video & audio durations and compare against timeline length
      const intermediateDurations = await this._getStreamDurations(intermediateVideoPath);
      const finalDurations = await this._getStreamDurations(actualFinalMp4Path);
      const actualExportDuration =
        finalDurations.videoDuration || finalDurations.formatDuration || 0;

      const timelineDurationSeconds = Math.round(
        (Number(project.totalDuration) ||
          preparedScenes.reduce((sum, s) => sum + (Number(s.duration) || 0), 0)) * 100
      ) / 100;

      const preSpeedExpected =
        intermediateDurations.videoDuration ||
        intermediateDurations.formatDuration ||
        timelineDurationSeconds;
      const expectedDurationSeconds = Math.round((preSpeedExpected / playbackSpeed) * 100) / 100;
      const durationSeconds = Math.round(actualExportDuration * 100) / 100;
      const durationDifferenceSeconds = Math.round((durationSeconds - expectedDurationSeconds) * 100) / 100;
      const durationMatch =
        durationSeconds > 0 && Math.abs(durationDifferenceSeconds) <= 2.5;

      if (!durationMatch) {
        console.warn(
          `[FFmpegRendererService] Exported duration mismatch for project ${projectId}: timeline=${timelineDurationSeconds}s, expected=${expectedDurationSeconds}s (${playbackSpeed}x), actual=${durationSeconds}s (diff=${durationDifferenceSeconds}s)`
        );
      }

      // Clean up temporary files
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});

      const actualFilename = path.basename(actualFinalMp4Path);
      const finalOutputUrl = `/api/v1/video-projects/exports/${actualFilename}`;
      onProgress({ stage: "COMPLETED", progress: 100, outputUrl: finalOutputUrl });

      return {
        outputPath: actualFinalMp4Path,
        outputUrl: finalOutputUrl,
        durationSeconds,
        timelineDurationSeconds,
        expectedDurationSeconds,
        durationDifferenceSeconds,
        durationMatch,
        fileSizeBytes: stats.size,
      };
    } catch (error) {
      // Ensure temp dir cleanup on error
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
  }

  /**
   * Assemble clips with smooth transitions (xfade / concat)
   */
  static async _assembleClipsWithTransitions({ sceneClips, preparedScenes, outputPath, width, height, fps, crf = "18", preset = "faster", audioBitrate = "256k" }) {
    if (sceneClips.length === 1) {
      // Single clip: copy
      await fs.copyFile(sceneClips[0], outputPath);
      return;
    }

    // Map custom transition names to FFmpeg xfade transition names
    const transitionMap = {
      fade: "fade",
      crossfade: "dissolve",
      dissolve: "dissolve",
      wipeleft: "wipeleft",
      wiperight: "wiperight",
      slideleft: "slideleft",
      slideright: "slideright",
      slide_left: "slideleft",
      slide_right: "slideright",
      circlecrop: "circlecrop",
      zoom_in: "zoomin",
      zoom_out: "fade",
      cut: null,
    };

    // If any clip specifies hard cut or if all transitions are cut, fall back to concat demuxer
    const hasTransitions = preparedScenes.slice(1).some((s) => s.transition && s.transition !== "cut");

    if (!hasTransitions) {
      // Straight cut concat
      const concatList = path.join(path.dirname(outputPath), "concat_cuts.txt");
      const listContent = sceneClips.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n");
      await fs.writeFile(concatList, listContent, "utf-8");
      await this._runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", concatList, "-c", "copy", outputPath]);
      return;
    }

    // Build xfade chain across N clips
    // Inputs: -i clip_1 -i clip_2 ...
    const args = ["-y"];
    for (const clip of sceneClips) {
      args.push("-i", clip);
    }

    // Inspect actual video & audio stream durations of each rendered clip so xfade offsets never exceed stream end
    const actualDurations = [];
    for (const clip of sceneClips) {
      const streamInfo = await this._getStreamDurations(clip);
      const safeDur =
        streamInfo.videoDuration && streamInfo.audioDuration
          ? Math.min(streamInfo.videoDuration, streamInfo.audioDuration)
          : streamInfo.videoDuration || streamInfo.formatDuration || 5.0;
      actualDurations.push(safeDur);
    }

    let filterParts = [];
    // 1. Normalize timebase, fps, and audio sample format for every input stream
    for (let i = 0; i < sceneClips.length; i++) {
      filterParts.push(`[${i}:v]settb=1/${fps},setpts=PTS-STARTPTS,fps=${fps}[v_in_${i}]`);
      filterParts.push(`[${i}:a]asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a_in_${i}]`);
    }

    let prevVideoLabel = "v_in_0";
    let prevAudioLabel = "a_in_0";
    let accumulatedDuration = actualDurations[0];

    for (let i = 1; i < sceneClips.length; i++) {
      const nextScene = preparedScenes[i];
      const transType = transitionMap[nextScene.transition] || "fade";
      const rawTransDur = Math.min(nextScene.transitionDuration || 0.5, 1.0);
      const currDur = actualDurations[i];
      const transDur = Math.max(
        0.1,
        Math.min(rawTransDur, accumulatedDuration * 0.4, currDur * 0.4)
      );

      // In FFmpeg xfade, the offset must be strictly within accumulatedDuration of prevVideoLabel
      const xfadeOffset = Math.max(0.05, accumulatedDuration - transDur);

      const nextVideoLabel = `v_xfade_${i}`;
      const nextAudioLabel = `a_xfade_${i}`;

      filterParts.push(`[${prevVideoLabel}][v_in_${i}]xfade=transition=${transType}:duration=${transDur.toFixed(2)}:offset=${xfadeOffset.toFixed(2)}[${nextVideoLabel}]`);
      filterParts.push(`[${prevAudioLabel}][a_in_${i}]acrossfade=d=${transDur.toFixed(2)}[${nextAudioLabel}]`);

      accumulatedDuration = xfadeOffset + currDur;
      prevVideoLabel = nextVideoLabel;
      prevAudioLabel = nextAudioLabel;
    }

    const filterComplex = filterParts.join(";");

    args.push(
      "-filter_complex", filterComplex,
      "-map", `[${prevVideoLabel}]`,
      "-map", `[${prevAudioLabel}]`,
      "-c:v", "libx264",
      "-preset", preset,
      "-crf", crf,
      "-c:a", "aac",
      "-b:a", audioBitrate,
      "-threads", "4",
      outputPath
    );

    const runConcatFallback = async () => {
      const concatList = path.join(path.dirname(outputPath), "concat_fallback.txt");
      const listContent = sceneClips.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n");
      await fs.writeFile(concatList, listContent, "utf-8");
      // Use re-encode concat filter rather than stream copy to ensure all clips join cleanly regardless of packet header differences
      await this._runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", concatList, "-c:v", "libx264", "-c:a", "aac", "-preset", preset, "-crf", crf, "-b:a", audioBitrate, "-threads", "4", outputPath]);
    };

    try {
      await this._runFfmpeg(args);
      const outStreams = await this._getStreamDurations(outputPath);
      const outDur = outStreams.videoDuration || outStreams.formatDuration || 0;
      if (outDur > 0 && outDur < accumulatedDuration - 2.0) {
        console.warn(
          `[FFmpegRendererService] xfade output truncated (${outDur.toFixed(2)}s vs expected ${accumulatedDuration.toFixed(2)}s). Falling back to safe re-encode concat.`
        );
        await runConcatFallback();
      }
    } catch (err) {
      console.warn("[FFmpegRendererService] xfade failed, falling back to safe re-encode concat:", err.message);
      await runConcatFallback();
    }
  }

  /**
   * Render individual scene clip combining visual asset and voice audio
   * strictly framed inside the Central News Media Area (matching preview canvas).
   */
  static async _renderSceneClip({
    scene,
    outputPath,
    width,
    height,
    headlineH = 0,
    bannerH = 0,
    totalBorderW = 0,
    mediaAreaW = null,
    mediaAreaH = null,
    fps = 30,
    crf = "18",
    preset = "faster",
  }) {
    const duration = scene.duration;
    const effMediaW = mediaAreaW || (width - totalBorderW * 2);
    const effMediaH = mediaAreaH || (height - headlineH - bannerH);

    // Multi-Asset Scene Rendering (Sequence, Split, PIP)
    if (scene.mediaAssets && scene.mediaAssets.length > 1) {
      const layout = scene.mediaLayout || "sequence";
      const assets = scene.mediaAssets;
      const tempSceneDir = path.dirname(outputPath);

      if (layout === "split-vertical" && assets.length >= 2) {
        const topH = Math.floor(effMediaH / 2);
        const botH = Math.ceil(effMediaH / 2);
        const filterComplex = `[0:v]scale=${effMediaW}:${topH}:force_original_aspect_ratio=increase,crop=${effMediaW}:${topH},fps=${fps}[top];[1:v]scale=${effMediaW}:${botH}:force_original_aspect_ratio=increase,crop=${effMediaW}:${botH},fps=${fps}[bot];[top][bot]vstack=inputs=2[stacked];[stacked]pad=${width}:${height}:${totalBorderW}:${headlineH}:color=black[v_out];[2:a]apad[a_padded]`;
        const args = ["-y"];
        if (!assets[0].isVideoAsset) {
          args.push("-loop", "1");
        } else {
          args.push("-stream_loop", "-1");
        }
        args.push("-i", assets[0].visualPath);

        if (!assets[1].isVideoAsset) {
          args.push("-loop", "1");
        } else {
          args.push("-stream_loop", "-1");
        }
        args.push("-i", assets[1].visualPath);
        args.push("-i", scene.audioPath);

        args.push(
          "-filter_complex", filterComplex,
          "-map", "[v_out]",
          "-map", "[a_padded]",
          "-t", String(duration),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-threads", "2",
          outputPath
        );
        await this._runFfmpeg(args);
        return;
      }

      if (layout === "split-horizontal" && assets.length >= 2) {
        const leftW = Math.floor(effMediaW / 2);
        const rightW = Math.ceil(effMediaW / 2);
        const filterComplex = `[0:v]scale=${leftW}:${effMediaH}:force_original_aspect_ratio=increase,crop=${leftW}:${effMediaH},fps=${fps}[left];[1:v]scale=${rightW}:${effMediaH}:force_original_aspect_ratio=increase,crop=${rightW}:${effMediaH},fps=${fps}[right];[left][right]hstack=inputs=2[side];[side]pad=${width}:${height}:${totalBorderW}:${headlineH}:color=black[v_out];[2:a]apad[a_padded]`;
        const args = ["-y"];
        if (!assets[0].isVideoAsset) {
          args.push("-loop", "1");
        } else {
          args.push("-stream_loop", "-1");
        }
        args.push("-i", assets[0].visualPath);

        if (!assets[1].isVideoAsset) {
          args.push("-loop", "1");
        } else {
          args.push("-stream_loop", "-1");
        }
        args.push("-i", assets[1].visualPath);
        args.push("-i", scene.audioPath);

        args.push(
          "-filter_complex", filterComplex,
          "-map", "[v_out]",
          "-map", "[a_padded]",
          "-t", String(duration),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-threads", "2",
          outputPath
        );
        await this._runFfmpeg(args);
        return;
      }

      if (layout === "pip" && assets.length >= 2) {
        const pipW = Math.round(effMediaW * 0.42);
        const pipH = Math.round(effMediaH * 0.42);
        const filterComplex = `[0:v]scale=w='max(${effMediaW},iw*${effMediaH}/ih)':h='max(${effMediaH},ih*${effMediaW}/iw)',crop=${effMediaW}:${effMediaH},fps=${fps}[bg];[1:v]scale=w='max(${pipW},iw*${pipH}/ih)':h='max(${pipH},ih*${pipW}/iw)',crop=${pipW}:${pipH},drawbox=x=0:y=0:w=iw:h=ih:color=gold:t=4,fps=${fps}[pip];[bg][pip]overlay=x=${effMediaW - pipW - 15}:y=15[combined];[combined]pad=${width}:${height}:${totalBorderW}:${headlineH}:color=black[v_out];[2:a]apad[a_padded]`;
        const args = ["-y"];
        if (!assets[0].isVideoAsset) {
          args.push("-loop", "1");
        } else {
          args.push("-stream_loop", "-1");
        }
        args.push("-i", assets[0].visualPath);

        if (!assets[1].isVideoAsset) {
          args.push("-loop", "1");
        } else {
          args.push("-stream_loop", "-1");
        }
        args.push("-i", assets[1].visualPath);
        args.push("-i", scene.audioPath);

        args.push(
          "-filter_complex", filterComplex,
          "-map", "[v_out]",
          "-map", "[a_padded]",
          "-t", String(duration),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-threads", "2",
          outputPath
        );
        await this._runFfmpeg(args);
        return;
      }

      // Default: Sequential Shots (Consecutive Cuts during the single scene narration)
      const subClipPaths = [];
      let remainingSceneDur = duration;
      for (let sIdx = 0; sIdx < assets.length; sIdx++) {
        const subAsset = assets[sIdx];
        const subOut = path.join(tempSceneDir, `sub_${scene.order}_${sIdx + 1}.mp4`);
        const isLastShot = sIdx === assets.length - 1;
        const subDur = isLastShot
          ? Math.max(0.1, remainingSceneDur)
          : Math.max(0.1, subAsset.duration || (duration / assets.length));
        remainingSceneDur = Math.max(0.1, remainingSceneDur - subDur);

        const subScale = (subAsset.scale || 100) / 100;
        const subPosX = subAsset.positionX ?? 50;
        const subPosY = subAsset.positionY ?? 50;
        const subFraming = `scale=w='max(${effMediaW},iw*${effMediaH}/ih)*${subScale}':h='max(${effMediaH},ih*${effMediaW}/iw)*${subScale}',crop=w='min(iw,${effMediaW})':h='min(ih,${effMediaH})':x='max(0,(iw-ow)*${subPosX}/100)':y='max(0,(ih-oh)*${subPosY}/100)',pad=${effMediaW}:${effMediaH}:(ow-iw)/2:(oh-ih)/2:color=black,pad=${width}:${height}:${totalBorderW}:${headlineH}:color=black,fps=${fps}`;

        const subArgs = ["-y"];
        if (!subAsset.isVideoAsset) {
          subArgs.push("-loop", "1");
        } else {
          subArgs.push("-stream_loop", "-1");
        }
        subArgs.push(
          "-i", subAsset.visualPath,
          "-vf", subFraming,
          "-t", String(subDur),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-threads", "2",
          "-an",
          subOut
        );
        try {
          await this._runFfmpeg(subArgs);
        } catch (subErr) {
          if (subErr.message && subErr.message.includes("Option loop not found")) {
            console.warn("[FFmpegRendererService] 'Option loop not found' in sub-clip. Retrying with -stream_loop -1 fallback...");
            const subRetryArgs = [
              "-y",
              "-stream_loop", "-1",
              "-i", subAsset.visualPath,
              "-vf", subFraming,
              "-t", String(subDur),
              "-c:v", "libx264",
              "-pix_fmt", "yuv420p",
              "-preset", preset,
              "-crf", crf,
              "-threads", "2",
              "-an",
              subOut,
            ];
            await this._runFfmpeg(subRetryArgs);
          } else {
            throw subErr;
          }
        }
        subClipPaths.push(subOut);
      }

      // Concat sub-clips into single video stream, then attach scene audio
      const concatTxt = path.join(tempSceneDir, `concat_scene_${scene.order}.txt`);
      const listContent = subClipPaths.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n");
      await fs.writeFile(concatTxt, listContent, "utf-8");

      const concatVideo = path.join(tempSceneDir, `concat_scene_${scene.order}_vid.mp4`);
      await this._runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", concatTxt, "-c", "copy", concatVideo]);

      const concatStreams = await this._getStreamDurations(concatVideo);
      const concatVidDur = concatStreams.videoDuration || concatStreams.formatDuration || duration;

      // Attach voice-over audio; if concat video is shorter than scene duration, clone-pad last frame so video == audio duration
      if (concatVidDur < duration - 0.15) {
        const padDur = Math.max(0.2, duration - concatVidDur + 0.5);
        const paddedSceneArgs = [
          "-y",
          "-i", concatVideo,
          "-i", scene.audioPath,
          "-filter_complex", `[0:v]tpad=stop_mode=clone:stop_duration=${padDur.toFixed(2)}[v_pad];[1:a]apad,atrim=0:${duration}[a_padded]`,
          "-map", "[v_pad]",
          "-map", "[a_padded]",
          "-t", String(duration),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-threads", "2",
          outputPath,
        ];
        await this._runFfmpeg(paddedSceneArgs);
      } else {
        const finalSceneArgs = [
          "-y",
          "-i", concatVideo,
          "-i", scene.audioPath,
          "-filter_complex", `[1:a]apad,atrim=0:${duration}[a_padded]`,
          "-map", "0:v:0",
          "-map", "[a_padded]",
          "-t", String(duration),
          "-c:v", "copy",
          "-c:a", "aac",
          outputPath,
        ];
        await this._runFfmpeg(finalSceneArgs);
      }
      return;
    }

    const userScale = (scene.scale || 100) / 100;
    const posX = scene.positionX ?? 50;
    const posY = scene.positionY ?? 50;

    let colorFilter = "";
    const b = ((scene.brightness ?? 100) - 100) / 100;
    let c = (scene.contrast ?? 100) / 100;
    let s = (scene.saturation ?? 100) / 100;
    if (scene.filter === "dramatic_news") {
      c *= 1.25;
      s *= 1.15;
    } else if (scene.filter === "grayscale") {
      s = 0;
    } else if (scene.filter === "warm") {
      c *= 1.05;
      s *= 1.2;
    } else if (scene.filter === "cool") {
      s *= 0.9;
    }
    if (b !== 0 || c !== 1 || s !== 1) {
      colorFilter = `,eq=brightness=${b.toFixed(2)}:contrast=${c.toFixed(2)}:saturation=${s.toFixed(2)}`;
    }

    let framingFilter = "";
    if (scene.fit === "contain") {
      // Contain: scale to fit within Central Media Area with letterbox/pillarbox
      framingFilter = `scale=${Math.round(effMediaW * userScale)}:${Math.round(effMediaH * userScale)}:force_original_aspect_ratio=decrease,pad=${effMediaW}:${effMediaH}:(ow-iw)/2:(oh-ih)/2:color=black,pad=${width}:${height}:${totalBorderW}:${headlineH}:color=black${colorFilter},fps=${fps}`;
    } else {
      // Cover: scale maintaining aspect ratio to fill Central Media Area, crop with user offsets, then position at headline offset
      framingFilter = `scale=w='max(${effMediaW},iw*${effMediaH}/ih)*${userScale}':h='max(${effMediaH},ih*${effMediaW}/iw)*${userScale}',crop=w='min(iw,${effMediaW})':h='min(ih,${effMediaH})':x='max(0,(iw-ow)*${posX}/100)':y='max(0,(ih-oh)*${posY}/100)',pad=${effMediaW}:${effMediaH}:(ow-iw)/2:(oh-ih)/2:color=black,pad=${width}:${height}:${totalBorderW}:${headlineH}:color=black${colorFilter},fps=${fps}`;
    }

    if (scene.isVideoAsset) {
      const isMuted = scene.audioMuted !== false;
      const vol = typeof scene.audioVolume === "number" ? scene.audioVolume : 0.3;

      let args;
      if (isMuted) {
        // Explicitly strip original video audio and attach ONLY narration voiceover audio
        // Loop shorter video so it doesn't freeze or cut short; pad audio with silence
        args = [
          "-y",
          "-stream_loop", "-1",
          "-i", scene.visualPath,
          "-i", scene.audioPath,
          "-filter_complex", `[0:v]${framingFilter}[v_out];[1:a]apad[a_padded]`,
          "-map", "[v_out]",
          "-map", "[a_padded]",
          "-t", String(duration),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-threads", "2",
          outputPath,
        ];
      } else {
        // Mix original video sound in background behind narration audio
        const filterComplex = `[0:v]${framingFilter}[v_out];[0:a]volume=${vol}[a_orig];[1:a]apad[a_narr];[a_orig][a_narr]amix=inputs=2:duration=first:dropout_transition=2[a_out]`;
        args = [
          "-y",
          "-stream_loop", "-1",
          "-i", scene.visualPath,
          "-i", scene.audioPath,
          "-filter_complex", filterComplex,
          "-map", "[v_out]",
          "-map", "[a_out]",
          "-t", String(duration),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-threads", "2",
          outputPath,
        ];
      }

      try {
        await this._runFfmpeg(args);
      } catch (err) {
        // If amix failed (e.g. video had no audio stream), fallback to voice-only mapping
        console.warn("[FFmpegRendererService] Video audio mix fallback to voiceover:", err.message);
        const fallbackArgs = [
          "-y",
          "-stream_loop", "-1",
          "-i", scene.visualPath,
          "-i", scene.audioPath,
          "-filter_complex", `[0:v]${framingFilter}[v_out];[1:a]apad[a_padded]`,
          "-map", "[v_out]",
          "-map", "[a_padded]",
          "-t", String(duration),
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-preset", preset,
          "-crf", crf,
          "-c:a", "aac",
          "-threads", "2",
          outputPath,
        ];
        await this._runFfmpeg(fallbackArgs);
      }
    } else {
      // Image: precise static framing matching editor preview
      const filterComplex = `[0:v]${framingFilter}[v_out];[1:a]apad[a_padded]`;
      const args = [
        "-y",
        "-loop", "1",
        "-i", scene.visualPath,
        "-i", scene.audioPath,
        "-filter_complex", filterComplex,
        "-map", "[v_out]",
        "-map", "[a_padded]",
        "-t", String(duration),
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-preset", preset,
        "-crf", crf,
        "-c:a", "aac",
        "-threads", "2",
        outputPath,
      ];
      try {
        await this._runFfmpeg(args);
      } catch (err) {
        if (err.message && err.message.includes("Option loop not found")) {
          console.warn("[FFmpegRendererService] 'Option loop not found' detected in image scene. Retrying with -stream_loop -1 fallback...");
          const retryArgs = [
            "-y",
            "-stream_loop", "-1",
            "-i", scene.visualPath,
            "-i", scene.audioPath,
            "-filter_complex", filterComplex,
            "-map", "[v_out]",
            "-map", "[a_padded]",
            "-t", String(duration),
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "-preset", preset,
            "-crf", crf,
            "-c:a", "aac",
            "-threads", "2",
            outputPath,
          ];
          await this._runFfmpeg(retryArgs);
        } else {
          throw err;
        }
      }
    }
  }

  /**
   * Normalize any input image (AVIF, WebP, PNG, HEIC, TIFF, etc.) to a standard JPEG
   * so that FFmpeg's image2 demuxer and -loop 1 flag work reliably without container conflicts.
   */
  static async _normalizeImageToJpeg(sourcePath, destPath, width = 1080, height = 1920) {
    try {
      await this._runFfmpeg([
        "-y",
        "-i", sourcePath,
        "-vframes", "1",
        "-update", "1",
        "-q:v", "2",
        destPath,
      ]);
    } catch (err) {
      console.warn(`[FFmpegRendererService] Normalizing image to JPEG failed for ${sourcePath}:`, err.message);
      try {
        await fs.copyFile(sourcePath, destPath);
      } catch {
        await this._generateSolidColorImage(destPath, width, height);
      }
    }
  }

  /**
   * Generate solid dark backdrop if scene has no media
   */
  static async _generateSolidColorImage(outputPath, width, height) {
    const args = [
      "-y",
      "-f", "lavfi",
      "-i", `color=c=0x18181B:s=${width}x${height}:d=1`,
      "-frames:v", "1",
      outputPath,
    ];
    await this._runFfmpeg(args);
  }

  /**
   * Safe file downloader using streams
   */
  static async _downloadFile(url, destPath) {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Failed to download media asset from: ${url}`);
    const fileStream = createWriteStream(destPath);
    await pipeline(res.body, fileStream);
  }

  /**
   * Run FFmpeg via child_process.spawn with safe argument arrays
   */
  static _runFfmpeg(args) {
    return new Promise((resolve, reject) => {
      const proc = spawn("ffmpeg", args, { windowsHide: true });
      let stderr = "";

      proc.stderr.on("data", (chunk) => {
        stderr += chunk.toString("utf-8");
      });

      proc.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg exited with code ${code}: ${stderr.slice(-600)}`));
        }
      });

      proc.on("error", (err) => {
        reject(new Error(`FFmpeg process failed to spawn: ${err.message}`));
      });
    });
  }

  /**
   * Inspect format, video stream, and audio stream durations using ffprobe
   */
  static _getStreamDurations(filePath) {
    return new Promise((resolve) => {
      const proc = spawn("ffprobe", [
        "-v", "error",
        "-show_entries", "format=duration",
        "-show_entries", "stream=codec_type,duration",
        "-of", "json",
        filePath
      ], { windowsHide: true });

      let stdout = "";
      proc.stdout.on("data", (chunk) => {
        stdout += chunk.toString("utf-8");
      });

      proc.on("close", () => {
        try {
          const parsed = JSON.parse(stdout || "{}");
          const formatDuration = parseFloat(parsed?.format?.duration);
          const streams = Array.isArray(parsed?.streams) ? parsed.streams : [];
          const vidStream = streams.find((s) => s.codec_type === "video");
          const audStream = streams.find((s) => s.codec_type === "audio");
          const videoDuration = vidStream ? parseFloat(vidStream.duration) : NaN;
          const audioDuration = audStream ? parseFloat(audStream.duration) : NaN;
          resolve({
            formatDuration: !isNaN(formatDuration) && formatDuration > 0 ? formatDuration : 0,
            videoDuration: !isNaN(videoDuration) && videoDuration > 0 ? videoDuration : 0,
            audioDuration: !isNaN(audioDuration) && audioDuration > 0 ? audioDuration : 0,
          });
        } catch {
          resolve({ formatDuration: 0, videoDuration: 0, audioDuration: 0 });
        }
      });

      proc.on("error", () => {
        resolve({ formatDuration: 0, videoDuration: 0, audioDuration: 0 });
      });
    });
  }

  /**
   * Inspect clip duration using ffprobe (prefers video stream duration)
   */
  static async _getClipDuration(filePath) {
    const info = await this._getStreamDurations(filePath);
    return info.videoDuration || info.formatDuration || 5.0;
  }
}

