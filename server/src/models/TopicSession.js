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
    status: {
      type: String,
      enum: ['proposed', 'selected'],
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
