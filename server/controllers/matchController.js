const Session = require('../models/Session');
const { analyzeMatch } = require('../services/matchingService');

/**
 * POST /api/sessions/:id/analyze
 *
 * Runs Gemini-powered resume-JD matching and persists results on the session.
 * Caching: if matchScore is already set, returns cached result unless ?force=true.
 * Only persist a new score after analysis succeeds.
 */
const analyzeSession = async (req, res, next) => {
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

    // Return cached result unless the client explicitly forces a re-run
    if (session.matchScore !== null && req.query.force !== 'true') {
      return res.status(200).json({
        success: true,
        cached: true,
        session,
      });
    }

    const { matchScore, matchedSkills, missingSkills, recommendations } =
      await analyzeMatch(session.resumeText, session.jobDescription);

    const updated = await Session.findByIdAndUpdate(
      id,
      { matchScore, matchedSkills, missingSkills, recommendations, status: 'completed' },
      { new: true }
    );

    res.status(200).json({ success: true, cached: false, session: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = { analyzeSession };
