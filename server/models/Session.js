const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeText: {
      type: String,
      required: true,
    },
    resumeFileName: {
      type: String,
      required: true,
      trim: true,
    },
    jobDescription: {
      type: String,
      required: true,
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    // Populated in Phase 4 by Gemini analysis
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
    // Populated in Phase 5 by question generator
    questions: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    // Populated in Phase 6 by ATS optimizer
    atsScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    atsBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    atsIssues: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },
    atsSuggestions: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'in-progress', 'completed'],
      default: 'draft',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Session', sessionSchema);
