import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  topic: "डिजिटल इंडिया 3.0: 50 नए AI अनुसंधान केंद्रों की स्थापना",
  format: "60-second Reel",
  scriptDraft: `[00:00 - 00:05] HOOK: क्या भारत 2026 में दुनिया की AI राजधानी बनने जा रहा है?
[00:05 - 00:20] CONTEXT: केंद्र सरकार ने आज 4,500 करोड़ रुपये के बजट के साथ 'डिजिटल इंडिया 3.0' के तहत 50 नए AI अनुसंधान केंद्र स्थापित करने का ऐतिहासिक फैसला लिया है।
[00:20 - 00:40] IMPACT: IITs और प्रमुख तकनीकी संस्थानों में खुलने वाले ये केंद्र विशेष रूप से भारतीय भाषाओं और स्थानीय समस्याओं के समाधान पर केंद्रित होंगे।
[00:40 - 00:55] TAKEAWAY: इसका सीधा असर युवाओं के रोजगार और देश की डेटा सुरक्षा पर पड़ेगा।
[00:55 - 01:00] CTA: आपका क्या सोचना है? कमेंट में बताएं और ताजा खबरों के लिए फॉलो करें।`,
  voiceId: "v1",
  playbackSpeed: "1.0",
  activeScene: 1,
  hasUnsavedChanges: false,
};

export const editorSlice = createSlice({
  name: "editor",
  initialState,
  reducers: {
    setTopic: (state, action) => {
      state.topic = action.payload;
      state.hasUnsavedChanges = true;
    },
    setFormat: (state, action) => {
      state.format = action.payload;
      state.hasUnsavedChanges = true;
    },
    setScriptDraft: (state, action) => {
      state.scriptDraft = action.payload;
      state.hasUnsavedChanges = true;
    },
    setVoiceId: (state, action) => {
      state.voiceId = action.payload;
    },
    setPlaybackSpeed: (state, action) => {
      state.playbackSpeed = action.payload;
    },
    setActiveScene: (state, action) => {
      state.activeScene = action.payload;
    },
    resetEditorChanges: (state) => {
      state.hasUnsavedChanges = false;
    },
  },
});

export const {
  setTopic,
  setFormat,
  setScriptDraft,
  setVoiceId,
  setPlaybackSpeed,
  setActiveScene,
  resetEditorChanges,
} = editorSlice.actions;

export const selectEditorTopic = (state) => state.editor.topic;
export const selectEditorFormat = (state) => state.editor.format;
export const selectScriptDraft = (state) => state.editor.scriptDraft;
export const selectVoiceId = (state) => state.editor.voiceId;
export const selectPlaybackSpeed = (state) => state.editor.playbackSpeed;
export const selectActiveScene = (state) => state.editor.activeScene;

export default editorSlice.reducer;

