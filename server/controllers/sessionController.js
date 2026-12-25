const Session = require('../models/Session');
const Question = require('../models/Question');
const { parseResume } = require('../utils/parseResume');

const PAGE_SIZE = 10;
const MIN_RESUME_TEXT_LENGTH = 50;

/**
 * POST /api/sessions
 * Parse uploaded resume file, combine with job description, persist session.
 */
const createSession = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Resume file is required');
    }

    const { jobDescription, jobTitle, company } = req.body;

    if (!jobDescription?.trim()) {
      res.status(400);
      throw new Error('Job description is required');
    }

    const resumeText = await parseResume(req.file.buffer, req.file.mimetype);

    // Guard against scanned/image-only PDFs that yield no extractable text
    if (!resumeText || resumeText.length < MIN_RESUME_TEXT_LENGTH) {
      res.status(422);
      throw new Error(
        'Could not extract readable text from the resume. ' +
        'Ensure the file is not a scanned image or password-protected.'
      );
    }

    const session = await Session.create({
      user: req.user._id,
      resumeText,
      resumeFileName: req.file.originalname,
      jobDescription: jobDescription.trim(),
      jobTitle: jobTitle?.trim() || '',
      company: company?.trim() || '',
    });

    res.status(201).json({
      success: true,
      message: 'Session created — resume parsed successfully',
      session,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/sessions?page=1&limit=10
 * Paginated list for the authenticated user — large text fields excluded.
 */
const getSessions = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(50, parseInt(req.query.limit) || PAGE_SIZE));
    const skip = (page - 1) * limit;

    const [sessions, total] = await Promise.all([
      Session.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-resumeText -jobDescription'),
      Session.countDocuments({ user: req.user._id }),
    ]);

    res.status(200).json({
      success: true,
      sessions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/sessions/:id
 * Full session document — ownership verified before returning.
 */
const getSessionById = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) {
      res.status(404);
      throw new Error('Session not found');
    }

    if (session.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Access denied');
    }

    res.status(200).json({ success: true, session });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/sessions/:id
 * Hard-delete a session — ownership verified.
 */
const deleteSession = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) {
      res.status(404);
      throw new Error('Session not found');
    }

    if (session.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Access denied');
    }

    await Question.deleteMany({ session: session._id });
    await session.deleteOne();

    res.status(200).json({ success: true, message: 'Session deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createSession, getSessions, getSessionById, deleteSession };
