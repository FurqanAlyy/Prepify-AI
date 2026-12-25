const Session  = require('../models/Session');
const Question = require('../models/Question');
const { generateSchema, answerSchema } = require('../validators/questionValidator');
const { generateQuestions, evaluateAnswer } = require('../services/questionService');

/**
 * Shared helper — verify the session exists and belongs to the authenticated user.
 * @returns {Promise<import('../models/Session')>}
 */
const requireOwnedSession = async (sessionId, userId, res) => {
  const session = await Session.findById(sessionId);
  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }
  if (session.user.toString() !== userId.toString()) {
    res.status(403);
    throw new Error('Access denied');
  }
  return session;
};

/**
 * POST /api/sessions/:id/questions/generate
 * Body: { count, difficulty, distribution: { behavioral, technical, situational } }
 *
 * Deletes any existing questions for the session, then generates a fresh set
 * with Gemini and bulk-inserts them.
 */
const generateSessionQuestions = async (req, res, next) => {
  try {
    const session = await requireOwnedSession(req.params.id, req.user._id, res);

    const { count, difficulty, distribution } = generateSchema.parse({
      count:        Number(req.body.count),
      difficulty:   req.body.difficulty,
      distribution: {
        behavioral:  Number(req.body.distribution?.behavioral),
        technical:   Number(req.body.distribution?.technical),
        situational: Number(req.body.distribution?.situational),
      },
    });

    const previous = await Question.find({ session: session._id }).select('_id').lean();

    const generated = await generateQuestions(
      session.resumeText,
      session.jobDescription,
      count,
      difficulty,
      distribution
    );

    const questions = await Question.insertMany(
      generated.map((q) => ({ ...q, session: session._id }))
    );

    await Question.deleteMany({ _id: { $in: previous.map((question) => question._id) } });

    res.status(201).json({
      success: true,
      message: `${questions.length} questions generated`,
      questions,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/sessions/:id/questions/:qid/answer
 * Body: { answer }
 *
 * Saves the user's answer, calls Gemini for evaluation, and persists both.
 * Idempotent — re-submitting overwrites the previous answer and evaluation.
 */
const submitAnswer = async (req, res, next) => {
  try {
    await requireOwnedSession(req.params.id, req.user._id, res);

    const question = await Question.findOne({
      _id:     req.params.qid,
      session: req.params.id,
    });

    if (!question) {
      res.status(404);
      throw new Error('Question not found');
    }

    const { answer } = answerSchema.parse(req.body);

    const evaluation = await evaluateAnswer(
      question.questionText,
      question.category,
      question.expectedTopics,
      answer
    );

    const updated = await Question.findByIdAndUpdate(
      question._id,
      { userAnswer: answer, evaluation, answeredAt: new Date() },
      { new: true }
    );

    res.status(200).json({ success: true, question: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/sessions/:id/questions
 * Returns all questions for the session, sorted by creation order.
 */
const getQuestions = async (req, res, next) => {
  try {
    await requireOwnedSession(req.params.id, req.user._id, res);

    const questions = await Question.find({ session: req.params.id }).sort({ createdAt: 1 });

    res.status(200).json({ success: true, questions });
  } catch (err) {
    next(err);
  }
};

module.exports = { generateSessionQuestions, submitAnswer, getQuestions };
