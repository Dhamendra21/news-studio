import express from "express";
import { VoiceController } from "./voice.controller.js";
import { validate } from "../../middleware/validate.middleware.js";
import { synthesizeVoiceSchema } from "./voice.validation.js";

const router = express.Router();

router.get("/voices", VoiceController.getVoices);
router.post("/synthesize", validate(synthesizeVoiceSchema), VoiceController.synthesize);

export default router;

