const mongoose = require('mongoose');

const suggestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    angle: { type: String, required: true },
    hook: { type: String, required: true },
  },
  { _id: false }
);

const scriptBeatSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true },
    narration: { type: String, required: true },
    onScreen: { type: String, required: true },
  },
  { _id: false }
);

const scriptSchema = new mongoose.Schema(
  {
    version: { type: Number, default: 1 },
    title: { type: String, required: true },
    hook: { type: String, required: true },
    beats: {
      type: [scriptBeatSchema],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length >= 3 && value.length <= 4;
        },
        message: 'script beats must contain 3 to 4 items',
      },
    },
    cta: { type: String, required: true },
    estimatedSeconds: { type: Number, default: 30 },
    status: {
      type: String,
      enum: ['draft', 'approved'],
      default: 'draft',
    },
  },
  { _id: false }
);

const assetSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      enum: ['pexels', 'upload'],
      required: true,
    },
    externalId: { type: String, default: null },
    previewUrl: { type: String, default: null },
    fileUrl: { type: String, default: null },
    fileName: { type: String, default: null },
    mediaType: {
      type: String,
      enum: ['video', 'image'],
      required: true,
    },
    query: { type: String, default: null },
  },
  { _id: false }
);

const videoSchema = new mongoose.Schema(
  {
    version: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['draft', 'approved'],
      default: 'draft',
    },
    fileName: { type: String, required: true },
    url: { type: String, required: true },
    durationSeconds: { type: Number, default: 0 },
    voice: { type: String, default: 'nova' },
  },
  { _id: false }
);

const topicSessionSchema = new mongoose.Schema(
  {
    seed: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    originalSeed: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    wasCorrected: {
      type: Boolean,
      default: false,
    },
    suggestions: {
      type: [suggestionSchema],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length > 0 && value.length <= 5;
        },
        message: 'suggestions must contain 1 to 5 items',
      },
    },
    selectedSuggestionId: {
      type: String,
      default: null,
    },
    script: {
      type: scriptSchema,
      default: null,
    },
    asset: {
      type: assetSchema,
      default: null,
    },
    video: {
      type: videoSchema,
      default: null,
    },
    status: {
      type: String,
      enum: [
        'proposed',
        'selected',
        'script_ready',
        'script_approved',
        'asset_ready',
        'video_rendering',
        'video_ready',
        'video_approved',
      ],
      default: 'proposed',
    },
  },
  { timestamps: true }
);

topicSessionSchema.virtual('selectedSuggestion').get(function selectedSuggestion() {
  if (!this.selectedSuggestionId) return null;
  return this.suggestions.find((item) => item.id === this.selectedSuggestionId) || null;
});

topicSessionSchema.set('toJSON', { virtuals: true });
topicSessionSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('TopicSession', topicSessionSchema);
