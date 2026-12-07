import mongoose from "mongoose";

const newspaperTemplateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "FRONT_PAGE",
        "STANDARD_NEWS",
        "LOCAL_NEWS",
        "EDITORIAL",
        "BUSINESS",
        "SPORTS",
        "PHOTO_FEATURE",
        "CLASSIFIED",
      ],
      default: "STANDARD_NEWS",
    },
    description: {
      type: String,
      default: "",
    },
    pageSize: {
      type: String,
      default: "BROADSHEET",
    },
    isDefaultPreset: {
      type: Boolean,
      default: false,
    },
    // Blueprint slots describing default placement positions and column spans
    slots: [
      {
        slotId: String,
        label: String, // e.g. "Lead Story (Top Center)", "Side Kicker 1", "Bottom Anchor"
        columnStart: Number,
        columnSpan: Number,
        yMm: Number,
        heightMm: Number,
        suggestedPriority: {
          type: String,
          enum: ["LEAD", "HIGH", "NORMAL", "BRIEF", "BREAKING"],
          default: "NORMAL",
        },
        hasImage: { type: Boolean, default: false },
        isAdvertisement: { type: Boolean, default: false },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export const NewspaperTemplate = mongoose.model("NewspaperTemplate", newspaperTemplateSchema);
export default NewspaperTemplate;
