import mongoose from "mongoose";

const sceneSchema = new mongoose.Schema(
  {
    sceneNumber: {
      type: Number,
      required: true,
    },
    sectionTitle: {
      type: String,
      default: "",
    },
    narration: {
      type: String,
      required: true,
    },
    onScreenText: {
      type: String,
      default: "",
    },
    visualSuggestions: {
      type: String,
      default: "",
    },
    bRollSuggestions: {
      type: String,
      default: "",
    },
    estimatedDurationSeconds: {
      type: Number,
      default: 10,
    },
    transitionSuggestions: {
      type: String,
      default: "Cut to next",
    },
    audioUrl: {
      type: String,
      default: null,
    },
    audioDuration: {
      type: Number,
      default: 0,
    },
    sourceReferences: [String],
  },
  { _id: false }
);

const versionSnapshotSchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      required: true,
    },
    selectedTitle: String,
    script: String,
    scenes: [sceneSchema],
    description: String,
    tags: [String],
    hashtags: [String],
    thumbnailText: String,
    modifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    modifiedAt: {
      type: Date,
      default: Date.now,
    },
    changeSummary: String,
  },
  { _id: false }
);

const approvalLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["SUBMITTED", "APPROVED", "CHANGES_REQUESTED", "REJECTED"],
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    userName: String,
    userRole: String,
    comments: {
      type: String,
      default: "",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const contentPackageSchema = new mongoose.Schema(
  {
    researchTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResearchTopic",
      required: true,
      index: true,
    },
    contentBriefId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ContentBrief",
      index: true,
    },
    language: {
      type: String,
      enum: ["HINDI", "HINGLISH"],
      required: true,
    },
    format: {
      type: String,
      enum: ["SHORTS", "LONG_FORM"],
      required: true,
    },
    durationTarget: {
      type: String,
      required: true,
    },
    titleOptions: {
      type: [String],
      default: [],
    },
    selectedTitle: {
      type: String,
      required: true,
      trim: true,
    },
    hookOptions: {
      type: [
        {
          style: String,
          hook: String,
        },
      ],
      default: [],
    },
    // Complete readable script text
    script: {
      type: String,
      required: true,
    },
    // Structured scene or section breakdown
    scenes: {
      type: [sceneSchema],
      default: [],
    },
    description: {
      type: String,
      default: "",
    },
    tags: {
      type: [String],
      default: [],
    },
    hashtags: {
      type: [String],
      default: [],
    },
    thumbnailTextOptions: {
      type: [String],
      default: [],
    },
    thumbnailConcept: {
      type: String,
      default: "",
    },
    pinnedComment: {
      type: String,
      default: "",
    },
    chapters: [
      {
        timestamp: String,
        title: String,
      },
    ],
    sourceArticleIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Article",
      },
    ],
    sourceReferences: [
      {
        sourceName: String,
        sourceUrl: String,
        title: String,
      },
    ],
    editorialNotes: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: [
        "DRAFT",
        "AI_GENERATED",
        "UNDER_REVIEW",
        "CHANGES_REQUESTED",
        "REJECTED",
        "APPROVED",
        "EXPORT_READY",
      ],
      default: "AI_GENERATED",
      index: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    versionHistory: {
      type: [versionSnapshotSchema],
      default: [],
    },
    approvalHistory: {
      type: [approvalLogSchema],
      default: [],
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

contentPackageSchema.index({ researchTopicId: 1, language: 1, format: 1 });
contentPackageSchema.index({ status: 1, updatedAt: -1 });

const ContentPackage =
  mongoose.models.ContentPackage ||
  mongoose.model("ContentPackage", contentPackageSchema);

export default ContentPackage;

