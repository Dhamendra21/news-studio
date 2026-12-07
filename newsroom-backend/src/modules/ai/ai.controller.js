
import { testGeminiConnection } from "./ai.service.js";
import { getAIProvidersStatus, dispatchAITask, TASK_TYPES } from "./ai-gateway.service.js";
import { asyncHandler } from "../../utils/async-handler.js";

export const getAIProvidersStatusController = asyncHandler(async (req, res) => {
  const status = await getAIProvidersStatus();
  return res.status(200).json({
    success: true,
    data: status,
  });
});

export const testAI = async (req, res) => {
  try {
    const result = await testGeminiConnection();

    return res.status(200).json({
      success: true,
      message: "Gemini API connected successfully",
      data: result,
    });
  } catch (error) {
    console.error("Gemini API Error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Gemini API connection failed",
    });
  }
};
