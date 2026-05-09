const Session = require('../models/Session');
const { analyzeATS } = require('../services/atsService');

/**
 * POST /api/sessions/:id/ats-analyze
 *
 * Runs ATS optimization analysis on a session's resume and persists results.
 * Caching: returns cached result unless ?force=true.
 */
const atsAnalyzeSession = async (req, res, next) => {
  const { id } = req.params;

  try {
    const session = await Session.findById(id);

    if (!session) {
      res.status(404);
      throw new Error('Session not found');
    }

    if (session.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Access denied');
    }

    if (session.atsScore !== null && req.query.force !== 'true') {
      return res.status(200).json({ success: true, cached: true, session });
    }

    const { atsScore, breakdown, issues, suggestions } = await analyzeATS(
      session.resumeText,
      session.jobDescription
    );

    const updated = await Session.findByIdAndUpdate(
      id,
      { atsScore, atsBreakdown: breakdown, atsIssues: issues, atsSuggestions: suggestions },
      { new: true }
    );

    res.status(200).json({ success: true, cached: false, session: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = { atsAnalyzeSession };
