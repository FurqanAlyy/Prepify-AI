const mongoose = require('mongoose');

const evaluationSchema = new mongoose.Schema(
  {
    clarity:               { type: Number, min: 1, max: 10, default: null },
    relevance:             { type: Number, min: 1, max: 10, default: null },
    depth:                 { type: Number, min: 1, max: 10, default: null },
    overall:               { type: Number, min: 1, max: 10, default: null },
    feedback:              { type: String, default: null },
    improvementSuggestions: { type: [String], default: [] },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['behavioral', 'technical', 'situational'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true,
    },
    expectedTopics: {
      type: [String],
      default: [],
    },
    userAnswer: {
      type: String,
      default: null,
    },
    evaluation: {
      type: evaluationSchema,
      default: () => ({}),
    },
    answeredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
