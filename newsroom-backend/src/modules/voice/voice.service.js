import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import { env } from "../../config/env.js";

// Storage directory setup
const storageDir = path.resolve(process.cwd(), env.AUDIO_STORAGE_PATH || "storage/audio");

// Mutex queue to prevent concurrent synthesis on low-resource (2-core) CPU
let synthesisQueue = Promise.resolve();

export class VoiceService {
  /**
   * Ensure audio storage directory exists
   */
  static async ensureStorageDir() {
    if (!existsSync(storageDir)) {
      await fs.mkdir(storageDir, { recursive: true });
    }
  }

  /**
   * Synthesize Hindi text using Piper TTS and convert to MP3
   * @param {Object} options
   * @param {string} options.text - Text in Hindi (Devanagari)
   * @param {number} [options.speakerId=0] - Speaker ID
   * @param {number} [options.lengthScale=1.0] - Speech pace
   * @param {number} [options.noiseScale=0.667] - Noise scale
   * @param {number} [options.noiseW=0.8] - Noise width
   * @param {string} [options.format='mp3'] - Output format ('mp3' or 'wav')
   * @returns {Promise<{ filename: string, relativeUrl: string, durationSeconds: number, sizeBytes: number }>}
   */
  static async synthesize({
    text,
    speakerId = 0,
    lengthScale = 1.0,
    noiseScale = 0.667,
    noiseW = 0.8,
    format = "mp3"
  }) {
    await this.ensureStorageDir();

    // Enqueue request sequentially to protect 2-core CPU
    return new Promise((resolve, reject) => {
      synthesisQueue = synthesisQueue
        .then(async () => {
          try {
            const result = await this._executeSynthesis({
              text,
              speakerId,
              lengthScale,
              noiseScale,
              noiseW,
              format
            });
            resolve(result);
          } catch (error) {
            reject(error);
          }
        })
        .catch((err) => {
          // Prevent queue from breaking on error
          reject(err);
        });
    });
  }

  /**
   * Internal synthesis execution
   */
  static async _executeSynthesis({
    text,
    speakerId,
    lengthScale,
    noiseScale,
    noiseW,
    format
  }) {
    const fileId = crypto.randomUUID();
    const tempWavPath = path.join(storageDir, `${fileId}.wav`);
    const finalMp3Path = path.join(storageDir, `${fileId}.mp3`);

    const pythonBin = env.PIPER_PYTHON_PATH || "python";
    const scriptPath = path.resolve(process.cwd(), "scripts/synthesize.py");
    const modelPath = path.resolve(process.cwd(), env.PIPER_MODEL_PATH);
    const configPath = path.resolve(process.cwd(), env.PIPER_CONFIG_PATH);

    // 1. Run Python synthesis script
    const pyResult = await new Promise((resolve, reject) => {
      const args = [
        scriptPath,
        "--model", modelPath,
        "--config", configPath,
        "--output", tempWavPath,
        "--speaker", String(speakerId),
        "--length-scale", String(lengthScale),
        "--noise-scale", String(noiseScale),
        "--noise-w", String(noiseW),
        "--threads", "1"
      ];

      const pyProcess = spawn(pythonBin, args, {
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true
      });

      let stdoutData = "";
      let stderrData = "";

      pyProcess.stdout.on("data", (chunk) => {
        stdoutData += chunk.toString("utf-8");
      });

      pyProcess.stderr.on("data", (chunk) => {
        stderrData += chunk.toString("utf-8");
      });

      pyProcess.on("close", (code) => {
        if (code !== 0) {
          return reject(
            new Error(`Piper synthesis failed (exit code ${code}): ${stderrData || stdoutData}`)
          );
        }
        try {
          const parsed = JSON.parse(stdoutData.trim());
          if (!parsed.success) {
            return reject(new Error(parsed.error || "Piper synthesis failed"));
          }
          resolve(parsed);
        } catch (e) {
          reject(new Error(`Failed to parse synthesis output: ${stdoutData}`));
        }
      });

      pyProcess.on("error", (err) => {
        reject(new Error(`Failed to spawn Piper python process: ${err.message}`));
      });

      // Write Hindi text to stdin using UTF-8
      pyProcess.stdin.write(text, "utf-8");
      pyProcess.stdin.end();
    });

    let finalFilename = `${fileId}.wav`;
    let finalPath = tempWavPath;
    let finalSizeBytes = pyResult.sizeBytes;
    const durationSeconds = pyResult.durationSeconds;

    // 2. Convert to MP3 if requested
    if (format === "mp3") {
      await new Promise((resolve, reject) => {
        const ffmpegArgs = [
          "-y",
          "-i", tempWavPath,
          "-vn",
          "-ar", "22050",
          "-ac", "1",
          "-b:a", "64k",
          finalMp3Path
        ];

        const ffmpegProcess = spawn("ffmpeg", ffmpegArgs, {
          windowsHide: true
        });

        let ffmpegErr = "";
        ffmpegProcess.stderr.on("data", (chunk) => {
          ffmpegErr += chunk.toString("utf-8");
        });

        ffmpegProcess.on("close", async (code) => {
          // Remove temporary WAV
          await fs.unlink(tempWavPath).catch(() => {});

          if (code !== 0) {
            return reject(new Error(`FFmpeg MP3 conversion failed: ${ffmpegErr}`));
          }
          resolve();
        });

        ffmpegProcess.on("error", async (err) => {
          await fs.unlink(tempWavPath).catch(() => {});
          reject(new Error(`Failed to run ffmpeg: ${err.message}`));
        });
      });

      finalFilename = `${fileId}.mp3`;
      finalPath = finalMp3Path;
      const stats = await fs.stat(finalMp3Path);
      finalSizeBytes = stats.size;
    }

    return {
      filename: finalFilename,
      relativeUrl: `/api/v1/voice/audio/${finalFilename}`,
      durationSeconds,
      sizeBytes: finalSizeBytes,
      voice: "hi_IN-priyamvada-medium",
      format
    };
  }

  /**
   * Get voice engine information and model status
   */
  static getVoiceInfo() {
    const modelPath = path.resolve(process.cwd(), env.PIPER_MODEL_PATH);
    const isModelAvailable = existsSync(modelPath);

    return {
      enabled: Boolean(env.ENABLE_VOICE_SYNTHESIS),
      engine: "piper-tts",
      voices: [
        {
          id: "hi_IN-priyamvada-medium",
          name: "Priyamvada (Hindi / Devanagari)",
          language: "hi_IN",
          gender: "female",
          quality: "medium",
          available: isModelAvailable,
          sampleRate: 22050
        }
      ]
    };
  }
}

