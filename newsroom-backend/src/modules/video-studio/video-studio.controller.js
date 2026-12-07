import { VideoStudioService } from "./video-studio.service.js";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";

export class VideoStudioController {
  static async createProject(req, res, next) {
    try {
      const project = await VideoStudioService.createProject({
        ...req.body,
        userId: req.user.id,
      });
      return res.status(201).json({
        success: true,
        message: "Video project created successfully",
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProjects(req, res, next) {
    try {
      const { page, limit, status } = req.query;
      const data = await VideoStudioService.getProjects({
        page: Number(page) || 1,
        limit: Number(limit) || 20,
        status,
      });
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProjectById(req, res, next) {
    try {
      const project = await VideoStudioService.getProjectById(req.params.id);
      return res.status(200).json({
        success: true,
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async generateScenes(req, res, next) {
    try {
      const project = await VideoStudioService.generateScenesForProject(
        req.params.id,
        req.user.id
      );
      return res.status(200).json({
        success: true,
        message: "Scenes planned and updated successfully",
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateScene(req, res, next) {
    try {
      const project = await VideoStudioService.updateScene(
        req.params.id,
        req.params.sceneId,
        req.body,
        req.user.id
      );
      return res.status(200).json({
        success: true,
        message: "Scene updated successfully",
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async reorderScenes(req, res, next) {
    try {
      const project = await VideoStudioService.reorderScenes(
        req.params.id,
        req.body.sceneIds,
        req.user.id
      );
      return res.status(200).json({
        success: true,
        message: "Scenes reordered successfully",
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async searchMedia(req, res, next) {
    try {
      const { query, mediaType, orientation, limit } = req.query;
      const results = await VideoStudioService.searchMedia({
        query,
        mediaType,
        orientation,
        limit: Number(limit) || 12,
      });
      return res.status(200).json({
        success: true,
        data: results,
      });
    } catch (error) {
      next(error);
    }
  }

  static async selectSceneMedia(req, res, next) {
    try {
      const project = await VideoStudioService.selectSceneMedia(
        req.params.id,
        req.params.sceneId,
        req.body,
        req.user.id
      );
      return res.status(200).json({
        success: true,
        message: "Media asset assigned to scene successfully",
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async generateVoice(req, res, next) {
    try {
      const { sceneId } = req.body;
      const project = await VideoStudioService.generateSceneVoice(
        req.params.id,
        sceneId || null,
        req.user.id
      );
      return res.status(200).json({
        success: true,
        message: "Voice-over generated successfully",
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAvailableMusic(req, res, next) {
    try {
      const musicDir = path.resolve(process.cwd(), "storage/music");
      let files = [];
      try {
        files = await fs.readdir(musicDir);
      } catch (err) {
        files = [];
      }

      const presetMetadata = {
        "news_pulse.mp3": {
          id: "news_pulse",
          title: "News Pulse (Ambient Tech)",
          genre: "News / Breaking",
          isPreset: true,
        },
        "breaking_alert_urgent.mp3": {
          id: "breaking_alert_urgent",
          title: "Urgent Alert Beat (High Tempo)",
          genre: "Breaking Alert",
          isPreset: true,
        },
        "headlines_bulletin.mp3": {
          id: "headlines_bulletin",
          title: "Daily News Bulletin",
          genre: "Television News",
          isPreset: true,
        },
        "breaking_ambient.mp3": {
          id: "breaking_ambient",
          title: "Breaking News Low Drone",
          genre: "Dramatic Tension",
          isPreset: true,
        },
        "deep_investigative_bed.mp3": {
          id: "deep_investigative_bed",
          title: "Investigative Atmospheric Bed",
          genre: "Documentary / Deep",
          isPreset: true,
        },
      };

      const tracks = [];
      const allowedExts = [".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"];

      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if (allowedExts.includes(ext)) {
          const filePath = path.join(musicDir, file);
          let stat = null;
          try {
            stat = await fs.stat(filePath);
          } catch {}

          if (presetMetadata[file]) {
            tracks.push({
              ...presetMetadata[file],
              fileUrl: `/api/v1/video-projects/music/${file}`,
              duration: 60,
              sizeBytes: stat?.size || 0,
              createdAt: stat?.mtime || new Date(),
            });
          } else {
            const strippedTitle = file
              .replace(/^music_\d+_/i, "")
              .replace(/_[a-f0-9]{8}\.[a-z0-9]+$/i, "")
              .replace(/_/g, " ")
              .replace(ext, "");

            tracks.push({
              id: file,
              title: strippedTitle || file,
              fileUrl: `/api/v1/video-projects/music/${file}`,
              genre: "Custom Upload",
              isPreset: false,
              duration: 60,
              sizeBytes: stat?.size || 0,
              createdAt: stat?.mtime || new Date(),
            });
          }
        }
      }

      // Sort: custom uploads first, then presets
      tracks.sort((a, b) => {
        if (!a.isPreset && b.isPreset) return -1;
        if (a.isPreset && !b.isPreset) return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      return res.status(200).json({
        success: true,
        data: tracks,
      });
    } catch (error) {
      next(error);
    }
  }

  static async uploadMusic(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No music audio file uploaded" });
      }

      const fileUrl = `/api/v1/video-projects/music/${req.file.filename}`;
      const ext = path.extname(req.file.originalname);
      const cleanTitle = path.basename(req.file.originalname, ext).replace(/_/g, " ").slice(0, 60);

      return res.status(201).json({
        success: true,
        data: {
          id: req.file.filename,
          title: cleanTitle || "Custom Background Music",
          fileUrl: fileUrl,
          genre: "Custom Upload",
          isPreset: false,
          duration: 60,
          sizeBytes: req.file.size,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async uploadMedia(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No media file uploaded" });
      }

      const isVideo = req.file.mimetype.startsWith("video/");
      const fileUrl = `/api/v1/video-projects/uploads/${req.file.filename}`;

      return res.status(201).json({
        success: true,
        data: {
          provider: "local_upload",
          assetId: req.file.filename,
          mediaType: isVideo ? "video" : "image",
          url: fileUrl,
          previewUrl: fileUrl,
          title: req.file.originalname,
          license: "Newsroom Owned / Licensed",
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async uploadBanner(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No banner image file uploaded" });
      }

      const allowedMimes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
      if (!allowedMimes.includes(req.file.mimetype)) {
        // Delete uploaded invalid file
        await fs.unlink(req.file.path).catch(() => {});
        return res.status(400).json({
          success: false,
          message: "Invalid image format. Supported formats: PNG, JPG, JPEG, WebP",
        });
      }

      const fileUrl = `/api/v1/video-projects/banners/${req.file.filename}`;

      return res.status(201).json({
        success: true,
        data: {
          assetId: req.file.filename,
          url: fileUrl,
          previewUrl: fileUrl,
          title: req.file.originalname,
          mimetype: req.file.mimetype,
          sizeBytes: req.file.size,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async uploadLogo(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No logo image file uploaded" });
      }

      const allowedMimes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/svg+xml"];
      if (!allowedMimes.includes(req.file.mimetype)) {
        await fs.unlink(req.file.path).catch(() => {});
        return res.status(400).json({
          success: false,
          message: "Invalid image format. Supported formats: PNG, JPG, JPEG, WebP, SVG",
        });
      }

      const fileUrl = `/api/v1/video-projects/logos/${req.file.filename}`;

      return res.status(201).json({
        success: true,
        data: {
          assetId: req.file.filename,
          url: fileUrl,
          previewUrl: fileUrl,
          title: req.file.originalname,
          mimetype: req.file.mimetype,
          sizeBytes: req.file.size,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async listBanners(req, res, next) {
    try {
      const bannerDir = path.resolve(process.cwd(), "storage/banners");
      let files = [];
      try {
        files = await fs.readdir(bannerDir);
      } catch (err) {
        files = [];
      }

      const bannerList = [];
      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
          const filePath = path.join(bannerDir, file);
          try {
            const stat = await fs.stat(filePath);
            bannerList.push({
              assetId: file,
              url: `/api/v1/video-projects/banners/${file}`,
              previewUrl: `/api/v1/video-projects/banners/${file}`,
              title: file,
              sizeBytes: stat.size,
              createdAt: stat.birthtime || stat.mtime,
            });
          } catch (e) {}
        }
      }

      // Sort newest first
      bannerList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      return res.status(200).json({
        success: true,
        data: bannerList,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listLogos(req, res, next) {
    try {
      const logoDir = path.resolve(process.cwd(), "storage/logos");
      let files = [];
      try {
        files = await fs.readdir(logoDir);
      } catch (err) {
        files = [];
      }

      const logoList = [];
      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if ([".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext)) {
          const filePath = path.join(logoDir, file);
          try {
            const stat = await fs.stat(filePath);
            logoList.push({
              assetId: file,
              url: `/api/v1/video-projects/logos/${file}`,
              previewUrl: `/api/v1/video-projects/logos/${file}`,
              title: file,
              sizeBytes: stat.size,
              createdAt: stat.birthtime || stat.mtime,
            });
          } catch (e) {}
        }
      }

      // Sort newest first
      logoList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      return res.status(200).json({
        success: true,
        data: logoList,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateProject(req, res, next) {
    try {
      const project = await VideoStudioService.updateProject(
        req.params.id,
        req.body,
        req.user.id
      );
      return res.status(200).json({
        success: true,
        message: "Project updated successfully",
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  static async exportSubtitles(req, res, next) {
    try {
      const { format } = req.query;
      const result = await VideoStudioService.exportSubtitles(
        req.params.id,
        format === "ass" ? "ass" : "srt"
      );
      res.setHeader("Content-Disposition", `attachment; filename="${result.filename}"`);
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.send(result.content);
    } catch (error) {
      next(error);
    }
  }

  static async renderVideo(req, res, next) {
    try {
      const { resolution, playbackSpeed, qualityProfile = "high", fps = 30 } = req.body;
      const job = await VideoStudioService.startRenderJob(
        req.params.id,
        { resolution, playbackSpeed, qualityProfile, fps },
        req.user.id
      );
      return res.status(202).json({
        success: true,
        message: "Render job queued successfully",
        data: job,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getRenderJob(req, res, next) {
    try {
      const job = await VideoStudioService.getRenderJob(req.params.jobId);
      return res.status(200).json({
        success: true,
        data: job,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listMediaLibrary(req, res, next) {
    try {
      const mediaDir = path.resolve(process.cwd(), "storage/media");
      await fs.mkdir(mediaDir, { recursive: true });
      const files = await fs.readdir(mediaDir);

      const validExts = [".jpg", ".jpeg", ".png", ".webp", ".mp4", ".webm", ".mov"];
      const mediaList = [];

      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if (validExts.includes(ext)) {
          const filePath = path.join(mediaDir, file);
          try {
            const stat = await fs.stat(filePath);
            const isVideo = [".mp4", ".webm", ".mov"].includes(ext);
            const isAi = file.startsWith("ai_");
            const isImport = file.startsWith("import_");
            const isBackdrop = file.startsWith("bg_");
            const fileUrl = `/api/v1/video-projects/uploads/${file}`;

            let cleanTitle = file;
            if (isBackdrop) {
              cleanTitle = `Studio Backdrop (${path.extname(file).replace(".", "").toUpperCase()})`;
            } else if (isAi) {
              cleanTitle = `AI Generated Image (${file.slice(-12, -4)})`;
            } else if (isImport) {
              cleanTitle = `Web Imported Media (${file.slice(-12, -4)})`;
            } else {
              const stripped = file.replace(/^upload_\d+_[a-z0-9]+_?/i, "");
              cleanTitle = (stripped && stripped !== ext) ? stripped : `Uploaded Media (${file.slice(-12, -4)})`;
            }

            mediaList.push({
              assetId: file,
              url: fileUrl,
              previewUrl: fileUrl,
              title: cleanTitle,
              mediaType: isVideo ? "video" : "image",
              provider: isAi ? "ai_generated" : isImport ? "web_import" : isBackdrop ? "solid_backdrop" : "local_upload",
              sizeBytes: stat.size,
              createdAt: stat.birthtime || stat.mtime,
              license: isAi ? "AI Generated" : isBackdrop ? "Studio Backdrop" : isImport ? "Web Import" : "Newsroom Owned",
            });
          } catch (e) {}
        }
      }

      mediaList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      return res.status(200).json({
        success: true,
        data: mediaList,
      });
    } catch (error) {
      next(error);
    }
  }

  static async importMediaFromUrl(req, res, next) {
    try {
      const { url } = req.body;
      if (!url || typeof url !== "string") {
        return res.status(400).json({ success: false, message: "Valid media URL is required" });
      }

      const cleanUrl = url.trim();
      const response = await fetch(cleanUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" },
        signal: AbortSignal.timeout(20000),
      });

      if (!response.ok) {
        return res.status(400).json({ success: false, message: `Failed to fetch media from URL (Status ${response.status})` });
      }

      const contentType = response.headers.get("content-type") || "";
      const isVideo = contentType.startsWith("video/") || cleanUrl.match(/\.(mp4|webm|mov|mkv)/i);
      const isImage = contentType.startsWith("image/") || cleanUrl.match(/\.(jpg|jpeg|png|webp|gif)/i);

      if (!isVideo && !isImage) {
        return res.status(400).json({ success: false, message: "Target URL does not appear to be an image or video file" });
      }

      let ext = ".jpg";
      if (cleanUrl.match(/\.(mp4|webm|mov|mkv|jpg|jpeg|png|webp|gif)/i)) {
        try {
          ext = path.extname(new URL(cleanUrl).pathname).toLowerCase() || ".jpg";
        } catch {
          ext = ".jpg";
        }
      } else if (contentType.includes("png")) ext = ".png";
      else if (contentType.includes("webp")) ext = ".webp";
      else if (contentType.includes("mp4")) ext = ".mp4";
      else if (contentType.includes("webm")) ext = ".webm";

      const unique = crypto.randomUUID().slice(0, 8);
      const filename = `import_${Date.now()}_${unique}${ext}`;
      const filePath = path.resolve(process.cwd(), "storage/media", filename);

      const arrayBuffer = await response.arrayBuffer();
      await fs.writeFile(filePath, Buffer.from(arrayBuffer));

      const fileUrl = `/api/v1/video-projects/uploads/${filename}`;
      let originalTitle = "Imported Media";
      try {
        originalTitle = path.basename(new URL(cleanUrl).pathname) || "Imported Media";
      } catch {}

      return res.status(201).json({
        success: true,
        data: {
          provider: "web_import",
          assetId: filename,
          mediaType: isVideo ? "video" : "image",
          url: fileUrl,
          previewUrl: fileUrl,
          title: decodeURIComponent(originalTitle).slice(0, 60),
          license: "Web Import (Editorial Use)",
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async generateAiImage(req, res, next) {
    try {
      const { prompt, style = "photojournalism" } = req.body;
      if (!prompt || typeof prompt !== "string" || prompt.trim() === "") {
        return res.status(400).json({ success: false, message: "Prompt is required for AI image generation" });
      }

      let enhancedPrompt = prompt.trim();
      if (style === "photojournalism") {
        enhancedPrompt = `authentic breaking news photo of ${prompt}, photojournalism, documentary style, realistic lighting, highly detailed 8k, vertical 9:16 portrait composition`;
      } else if (style === "cinematic") {
        enhancedPrompt = `cinematic 8k movie still of ${prompt}, dramatic lighting, atmospheric depth, vertical 9:16 aspect ratio`;
      } else if (style === "studio") {
        enhancedPrompt = `professional television news broadcast visual graphic for ${prompt}, clean studio lighting, high resolution, 9:16 vertical`;
      } else if (style === "illustration") {
        enhancedPrompt = `editorial newspaper illustration of ${prompt}, expressive vector art style, vivid colors, vertical 9:16`;
      }

      const encodedPrompt = encodeURIComponent(enhancedPrompt);
      const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=720&height=1280&model=flux&nologo=true&seed=${Math.floor(Math.random() * 100000)}`;

      const response = await fetch(pollinationsUrl, { signal: AbortSignal.timeout(25000) });
      if (!response.ok) {
        throw new Error(`AI generation service responded with status: ${response.status}`);
      }

      const unique = crypto.randomUUID().slice(0, 8);
      const filename = `ai_${Date.now()}_${unique}.jpg`;
      const filePath = path.resolve(process.cwd(), "storage/media", filename);

      const arrayBuffer = await response.arrayBuffer();
      await fs.writeFile(filePath, Buffer.from(arrayBuffer));

      const fileUrl = `/api/v1/video-projects/uploads/${filename}`;
      return res.status(201).json({
        success: true,
        data: {
          provider: "ai_generated",
          assetId: filename,
          mediaType: "image",
          url: fileUrl,
          previewUrl: fileUrl,
          title: prompt.trim().slice(0, 60),
          license: "AI Generated (Newsroom Owned)",
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async createBackdrop(req, res, next) {
    try {
      const { color1 = "#8B0000", color2 = "#1A0000", name = "News Backdrop" } = req.body;
      const unique = crypto.randomUUID().slice(0, 8);
      const filename = `bg_${Date.now()}_${unique}.jpg`;
      const filePath = path.resolve(process.cwd(), "storage/media", filename);

      const c0 = color1.replace("#", "0x");
      const c1 = color2.replace("#", "0x");
      const filter = `gradients=s=1080x1920:c0=${c0}:c1=${c1}:x0=540:y0=0:x1=540:y1=1920`;

      await new Promise((resolve, reject) => {
        const proc = spawn("ffmpeg", ["-y", "-f", "lavfi", "-i", filter, "-vframes", "1", "-update", "1", filePath]);
        proc.on("close", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg exited with code ${code}`));
        });
        proc.on("error", reject);
      });

      const fileUrl = `/api/v1/video-projects/uploads/${filename}`;

      return res.status(201).json({
        success: true,
        data: {
          provider: "solid_backdrop",
          assetId: filename,
          mediaType: "image",
          url: fileUrl,
          previewUrl: fileUrl,
          title: name,
          license: "Studio Generated",
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

