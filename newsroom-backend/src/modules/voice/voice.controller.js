import { VoiceService } from "./voice.service.js";

export class VoiceController {
  /**
   * Synthesize text into voice audio
   * POST /api/v1/voice/synthesize
   */
  static async synthesize(req, res, next) {
    try {
      const { text, speakerId, lengthScale, noiseScale, noiseW, format } = req.body;

      const result = await VoiceService.synthesize({
        text,
        speakerId,
        lengthScale,
        noiseScale,
        noiseW,
        format
      });

      return res.status(200).json({
        success: true,
        message: "Audio generated successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * List available voices and status
   * GET /api/v1/voice/voices
   */
  static getVoices(req, res, next) {
    try {
      const info = VoiceService.getVoiceInfo();
      return res.status(200).json({
        success: true,
        data: info
      });
    } catch (error) {
      next(error);
    }
  }
}

