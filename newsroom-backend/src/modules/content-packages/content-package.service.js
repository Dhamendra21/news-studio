import mongoose from "mongoose";
import ContentPackage from "./content-package.model.js";
import ContentBrief from "../content-briefs/content-brief.model.js";
import ResearchTopic from "../research/research-topic.model.js";
import GenerationJob from "./generation-job.model.js";
import { generateShortsScript } from "../script-generator/shorts-generator.service.js";
import { generateLongFormScript } from "../script-generator/longform-generator.service.js";
import { dispatchAITask, TASK_TYPES } from "../ai/ai-gateway.service.js";

export const generatePackageJob = async ({
  researchTopicId,
  contentBriefId,
  language = "HINDI",
  format = "SHORTS",
  duration,
  userId,
}) => {
  // Normalize format to schema enum ('SHORTS' | 'LONG_FORM')
  const normalizedFormat = format === "LONGFORM" ? "LONG_FORM" : format;

  // Create generation job record
  const job = await GenerationJob.create({
    jobType: "PACKAGE_GENERATION",
    researchTopicId,
    contentBriefId,
    language,
    format: normalizedFormat,
    duration,
    status: "PROCESSING",
    progress: 10,
    currentStage: "Gathering research references...",
    requestedBy: userId,
  });

  // Execute generation in background
  executeBackgroundPackageGeneration(job._id).catch(async (err) => {
    console.error("Background package generation failed:", err);
    await GenerationJob.findByIdAndUpdate(job._id, {
      status: "FAILED",
      error: err.message,
      currentStage: "Failed",
    });
  });

  return job;
};

const executeBackgroundPackageGeneration = async (jobId) => {
  const job = await GenerationJob.findById(jobId);
  if (!job) return;

  try {
    const researchTopic = await ResearchTopic.findById(job.researchTopicId).lean();
    if (!researchTopic) throw new Error("Research topic not found");

    let contentBrief = null;
    if (job.contentBriefId) {
      contentBrief = await ContentBrief.findById(job.contentBriefId).lean();
    }

    await GenerationJob.findByIdAndUpdate(jobId, {
      progress: 35,
      currentStage: `Synthesizing ${job.language} ${job.format} script...`,
    });

    let generated = null;
    const duration = job.duration || (job.format === "SHORTS" ? "60 seconds" : "5-8 minutes");

    if (job.format === "SHORTS") {
      generated = await generateShortsScript({
        researchTopic,
        contentBrief,
        language: job.language,
        duration,
      });
    } else {
      generated = await generateLongFormScript({
        researchTopic,
        contentBrief,
        language: job.language,
        duration,
      });
    }

    await GenerationJob.findByIdAndUpdate(jobId, {
      progress: 75,
      currentStage: "Assembling content package & metadata...",
    });

    // Check if package already exists for this topic/lang/format
    let existingPackage = await ContentPackage.findOne({
      researchTopicId: job.researchTopicId,
      language: job.language,
      format: job.format,
    });

    const fullScript =
      generated.fullScriptText ||
      generated.scenes?.map((s) => s.narration).join("\n\n") ||
      "";

    let savedPackage = null;

    if (existingPackage) {
      // Snapshot previous version
      existingPackage.versionHistory.push({
        version: existingPackage.version,
        selectedTitle: existingPackage.selectedTitle,
        script: existingPackage.script,
        scenes: existingPackage.scenes,
        description: existingPackage.description,
        tags: existingPackage.tags,
        hashtags: existingPackage.hashtags,
        thumbnailText: existingPackage.thumbnailTextOptions?.[0] || "",
        modifiedBy: job.requestedBy,
        modifiedAt: new Date(),
        changeSummary: "AI Regenerated full package",
      });

      existingPackage.version += 1;
      existingPackage.selectedTitle = generated.selectedTitle || generated.titleOptions?.[0] || researchTopic.title;
      existingPackage.titleOptions = generated.titleOptions || [];
      existingPackage.hookOptions = generated.hookOptions || [];
      existingPackage.script = fullScript;
      existingPackage.scenes = generated.scenes || [];
      existingPackage.description = generated.description || "";
      existingPackage.tags = generated.tags || [];
      existingPackage.hashtags = generated.hashtags || [];
      existingPackage.thumbnailTextOptions = generated.thumbnailTextOptions || [];
      existingPackage.thumbnailConcept = generated.thumbnailConcept || "";
      existingPackage.pinnedComment = generated.pinnedComment || "";
      existingPackage.chapters = generated.chapters || [];
      existingPackage.status = "AI_GENERATED";
      existingPackage.durationTarget = duration;

      savedPackage = await existingPackage.save();
    } else {
      savedPackage = await ContentPackage.create({
        researchTopicId: job.researchTopicId,
        contentBriefId: job.contentBriefId,
        language: job.language,
        format: job.format,
        durationTarget: duration,
        selectedTitle: generated.selectedTitle || generated.titleOptions?.[0] || researchTopic.title,
        titleOptions: generated.titleOptions || [],
        hookOptions: generated.hookOptions || [],
        script: fullScript,
        scenes: generated.scenes || [],
        description: generated.description || "",
        tags: generated.tags || [],
        hashtags: generated.hashtags || [],
        thumbnailTextOptions: generated.thumbnailTextOptions || [],
        thumbnailConcept: generated.thumbnailConcept || "",
        pinnedComment: generated.pinnedComment || "",
        chapters: generated.chapters || [],
        status: "AI_GENERATED",
        generatedBy: job.requestedBy,
      });
    }

    await GenerationJob.findByIdAndUpdate(jobId, {
      status: "COMPLETED",
      progress: 100,
      currentStage: "Completed",
      contentPackageId: savedPackage._id,
      resultData: { packageId: savedPackage._id },
    });
  } catch (err) {
    console.error("Package generation error:", err);
    await GenerationJob.findByIdAndUpdate(jobId, {
      status: "FAILED",
      error: err.message,
      currentStage: "Failed",
    });
  }
};

export const getContentPackages = async ({
  page = 1,
  limit = 20,
  topicId,
  status,
  format,
  language,
}) => {
  const query = {};
  if (topicId) query.researchTopicId = topicId;
  if (status && status !== "ALL") query.status = status;
  if (format && format !== "ALL") query.format = format;
  if (language && language !== "ALL") query.language = language;

  const skip = (page - 1) * limit;

  const [packages, total] = await Promise.all([
    ContentPackage.find(query)
      .populate("researchTopicId", "title category")
      .populate("contentBriefId", "title contentAngle")
      .populate("generatedBy", "name email")
      .populate("approvedBy", "name email")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContentPackage.countDocuments(query),
  ]);

  return {
    packages,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getContentPackageById = async (id) => {
  const pkg = await ContentPackage.findById(id)
    .populate("researchTopicId")
    .populate("contentBriefId")
    .populate("generatedBy", "name email")
    .populate("approvedBy", "name email")
    .lean();

  if (!pkg) throw new Error("Content package not found");
  return pkg;
};

export const updateContentPackage = async (id, updateData, userId) => {
  const pkg = await ContentPackage.findById(id);
  if (!pkg) throw new Error("Content package not found");

  // Snapshot current state into versionHistory
  pkg.versionHistory.push({
    version: pkg.version,
    selectedTitle: pkg.selectedTitle,
    script: pkg.script,
    scenes: pkg.scenes,
    description: pkg.description,
    tags: pkg.tags,
    hashtags: pkg.hashtags,
    thumbnailText: pkg.thumbnailTextOptions?.[0] || "",
    modifiedBy: userId,
    modifiedAt: new Date(),
    changeSummary: updateData.changeSummary || "Manual editorial edit",
  });

  pkg.version += 1;

  if (updateData.selectedTitle) pkg.selectedTitle = updateData.selectedTitle;
  if (updateData.script) pkg.script = updateData.script;
  if (updateData.scenes) pkg.scenes = updateData.scenes;
  if (updateData.description !== undefined) pkg.description = updateData.description;
  if (updateData.tags) pkg.tags = updateData.tags;
  if (updateData.hashtags) pkg.hashtags = updateData.hashtags;
  if (updateData.thumbnailTextOptions) pkg.thumbnailTextOptions = updateData.thumbnailTextOptions;
  if (updateData.thumbnailConcept) pkg.thumbnailConcept = updateData.thumbnailConcept;
  if (updateData.pinnedComment) pkg.pinnedComment = updateData.pinnedComment;
  if (updateData.editorialNotes) pkg.editorialNotes = updateData.editorialNotes;

  // If approved before, reset to UNDER_REVIEW on edits
  if (pkg.status === "APPROVED" || pkg.status === "EXPORT_READY") {
    pkg.status = "UNDER_REVIEW";
  }

  return await pkg.save();
};

export const regenerateSection = async (id, { sectionIndex, instructions }) => {
  const pkg = await ContentPackage.findById(id);
  if (!pkg) throw new Error("Content package not found");

  const targetScene = pkg.scenes[sectionIndex];
  if (!targetScene) throw new Error("Section index out of bounds");

  const isHinglish = pkg.language === "HINGLISH";

  const prompt = `
You are a Newsroom Script Editor.
Rewrite and improve Section #${targetScene.sceneNumber} (${targetScene.sectionTitle}) of this ${pkg.format} script.

LANGUAGE: ${isHinglish ? "HINGLISH (Roman Script)" : "HINDI (Devanagari)"}
CURRENT NARRATION: "${targetScene.narration}"
CURRENT ONSCREEN TEXT: "${targetScene.onScreenText}"
EDITORIAL INSTRUCTIONS: ${instructions || "Make it punchier, conversational, and impactful"}

OUTPUT FORMAT (JSON ONLY):
{
  "narration": "Improved voiceover narration text",
  "onScreenText": "Crisp punchy on-screen text",
  "visualSuggestions": "Updated visual suggestion",
  "bRollSuggestions": "Updated B-roll suggestion"
}
`;

  const aiResult = await dispatchAITask({
    taskType: TASK_TYPES.CONTENT_FORMATTING,
    prompt,
    format: "json",
  });
  let cleaned = aiResult.text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  const parsed = JSON.parse(cleaned);

  targetScene.narration = parsed.narration || targetScene.narration;
  targetScene.onScreenText = parsed.onScreenText || targetScene.onScreenText;
  targetScene.visualSuggestions = parsed.visualSuggestions || targetScene.visualSuggestions;
  targetScene.bRollSuggestions = parsed.bRollSuggestions || targetScene.bRollSuggestions;

  // Rebuild full script text
  pkg.script = pkg.scenes.map((s) => s.narration).join("\n\n");
  pkg.markModified("scenes");

  return await pkg.save();
};

export const restoreVersion = async (id, targetVersion, userId) => {
  const pkg = await ContentPackage.findById(id);
  if (!pkg) throw new Error("Content package not found");

  const snapshot = pkg.versionHistory.find((v) => v.version === Number(targetVersion));
  if (!snapshot) throw new Error("Target version snapshot not found");

  // Save current as a version first
  pkg.versionHistory.push({
    version: pkg.version,
    selectedTitle: pkg.selectedTitle,
    script: pkg.script,
    scenes: pkg.scenes,
    description: pkg.description,
    tags: pkg.tags,
    hashtags: pkg.hashtags,
    thumbnailText: pkg.thumbnailTextOptions?.[0] || "",
    modifiedBy: userId,
    modifiedAt: new Date(),
    changeSummary: `Restored to version ${targetVersion}`,
  });

  pkg.version += 1;
  pkg.selectedTitle = snapshot.selectedTitle;
  pkg.script = snapshot.script;
  pkg.scenes = snapshot.scenes;
  pkg.description = snapshot.description;
  pkg.tags = snapshot.tags;
  pkg.hashtags = snapshot.hashtags;

  return await pkg.save();
};

export const getJobStatus = async (jobId) => {
  const job = await GenerationJob.findById(jobId).lean();
  if (!job) throw new Error("Job not found");
  return job;
};

