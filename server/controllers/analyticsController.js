const Session  = require('../models/Session');
const Question = require('../models/Question');
const { generateJSON } = require('../services/geminiService');
const { z } = require('zod');

// ── Helpers ───────────────────────────────────────────────────────────────────

const avg = (arr) => {
  if (!arr.length) return null;
  return Math.round((arr.reduce((a, v) => a + v, 0) / arr.length) * 10) / 10;
};

const periodStart = (period) => {
  if (period === '7d')  return new Date(Date.now() - 7  * 86_400_000);
  if (period === '30d') return new Date(Date.now() - 30 * 86_400_000);
  return null;
};

const currentStreak = (dates) => {
  if (!dates.length) return 0;
  const daySet = new Set(dates);

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (!daySet.has(todayStr) && !daySet.has(yesterdayStr)) return 0;

  const anchor = daySet.has(todayStr) ? today : yesterday;
  let streak = 0;

  for (let i = 0; i < 365; i++) {
    const d = new Date(anchor);
    d.setDate(anchor.getDate() - i);
    const key = d.toISOString().split('T')[0];
    if (daySet.has(key)) streak++;
    else break;
  }

  return streak;
};

// ── GET /api/analytics/overview ───────────────────────────────────────────────

const getOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const sessions = await Session.find({ user: userId }).select('matchScore atsScore');
    const sessionIds = sessions.map((s) => s._id);

    const totalSessions  = sessions.length;
    const avgMatchScore  = avg(sessions.filter((s) => s.matchScore != null).map((s) => s.matchScore));
    const avgAtsScore    = avg(sessions.filter((s) => s.atsScore   != null).map((s) => s.atsScore));

    const answered = sessionIds.length
      ? await Question.find({ session: { $in: sessionIds }, userAnswer: { $ne: null } })
          .select('evaluation answeredAt')
      : [];

    const totalQuestionsAnswered = answered.length;
    const avgInterviewScore = avg(
      answered.filter((q) => q.evaluation?.overall != null).map((q) => q.evaluation.overall)
    );

    const days = answered
      .filter((q) => q.answeredAt)
      .map((q) => q.answeredAt.toISOString().split('T')[0]);

    const streakDays = currentStreak(days);

    res.json({
      success: true,
      overview: { totalSessions, avgMatchScore, avgAtsScore, totalQuestionsAnswered, avgInterviewScore, streakDays },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/analytics/trends ─────────────────────────────────────────────────

const getTrends = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const since  = periodStart(req.query.period);

    const filter = { user: userId };
    if (since) filter.createdAt = { $gte: since };

    const sessions = await Session.find(filter)
      .sort({ createdAt: 1 })
      .select('matchScore atsScore createdAt resumeFileName jobTitle');

    const scoresOverTime = sessions
      .filter((s) => s.matchScore != null || s.atsScore != null)
      .map((s) => ({
        date:       s.createdAt.toISOString().split('T')[0],
        label:      s.jobTitle || s.resumeFileName,
        matchScore: s.matchScore,
        atsScore:   s.atsScore,
      }));

    // Group by ISO week (Monday anchor)
    const weekMap = {};
    for (const s of sessions) {
      const d   = new Date(s.createdAt);
      const day = d.getDay() || 7;
      d.setDate(d.getDate() - day + 1);
      const key = d.toISOString().split('T')[0];
      weekMap[key] = (weekMap[key] ?? 0) + 1;
    }

    const sessionsPerWeek = Object.entries(weekMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, count]) => ({ week, count }));

    res.json({ success: true, scoresOverTime, sessionsPerWeek });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/analytics/topic-mastery ─────────────────────────────────────────

const getTopicMastery = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const since  = periodStart(req.query.period);

    const sessionFilter = { user: userId };
    if (since) sessionFilter.createdAt = { $gte: since };

    const sessions = await Session.find(sessionFilter).select('_id');
    const sessionIds = sessions.map((s) => s._id);

    const questions = sessionIds.length
      ? await Question.find({ session: { $in: sessionIds }, userAnswer: { $ne: null } })
          .select('category difficulty evaluation')
      : [];

    const CATEGORIES   = ['behavioral', 'technical', 'situational'];
    const DIFFICULTIES = ['easy', 'medium', 'hard'];

    const mastery = {};
    for (const cat of CATEGORIES) {
      const catQs = questions.filter((q) => q.category === cat);
      const scores = catQs.filter((q) => q.evaluation?.overall != null).map((q) => q.evaluation.overall);

      const byDifficulty = {};
      for (const diff of DIFFICULTIES) {
        const dQs     = catQs.filter((q) => q.difficulty === diff);
        const dScores = dQs.filter((q) => q.evaluation?.overall != null).map((q) => q.evaluation.overall);
        byDifficulty[diff] = { count: dQs.length, avgScore: avg(dScores) };
      }

      mastery[cat] = { total: catQs.length, avgScore: avg(scores), byDifficulty };
    }

    res.json({ success: true, mastery });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/analytics/weak-areas ────────────────────────────────────────────

const weakAreasSchema = z.object({
  weakAreas: z.array(
    z.object({
      area:           z.string(),
      avgScore:       z.number(),
      recommendation: z.string(),
    })
  ).min(0).max(5),
  summary: z.string(),
});

const getWeakAreas = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const sessions = await Session.find({ user: userId }).select('_id');
    const sessionIds = sessions.map((s) => s._id);

    if (!sessionIds.length) {
      return res.json({
        success: true,
        weakAreas: [],
        summary: 'Complete your first interview session to unlock personalized coaching insights.',
      });
    }

    const questions = await Question.find({
      session:              { $in: sessionIds },
      userAnswer:           { $ne: null },
      'evaluation.overall': { $ne: null },
    }).select('category difficulty questionText evaluation');

    if (questions.length < 3) {
      return res.json({
        success: true,
        weakAreas: [],
        summary: 'Answer at least 3 interview questions to generate personalized weak-area insights.',
      });
    }

    const CATEGORIES   = ['behavioral', 'technical', 'situational'];
    const DIFFICULTIES = ['easy', 'medium', 'hard'];

    const perfSummary = CATEGORIES.map((cat) => {
      const catQs  = questions.filter((q) => q.category === cat);
      const catAvg = avg(catQs.map((q) => q.evaluation.overall));
      const byDiff = DIFFICULTIES.map((d) => {
        const dQs  = catQs.filter((q) => q.difficulty === d);
        const dAvg = avg(dQs.map((q) => q.evaluation.overall));
        return `${d}: ${dAvg ?? 'N/A'}/10 (${dQs.length})`;
      }).join(', ');
      return `${cat}: avg ${catAvg ?? 'N/A'}/10 — ${byDiff}`;
    }).join('\n');

    const worst5 = [...questions]
      .sort((a, b) => a.evaluation.overall - b.evaluation.overall)
      .slice(0, 5)
      .map((q) =>
        `[${q.category}/${q.difficulty}] "${q.questionText.slice(0, 80)}" — score ${q.evaluation.overall}/10`
      )
      .join('\n');

    const prompt = `
You are an expert interview coach. Based on this candidate's performance data, identify 2–4 specific weak areas and give concrete, actionable recommendations.

Performance summary:
${perfSummary}

5 lowest-scoring questions:
${worst5}

Return ONLY this JSON (no markdown):
{
  "weakAreas": [
    {
      "area": "<short label e.g. 'Technical – System Design'>",
      "avgScore": <number 1–10>,
      "recommendation": "<2–3 sentence actionable tip, mention specific techniques like STAR, SOAR, etc.>"
    }
  ],
  "summary": "<1–2 sentence overall coaching insight>"
}

Order by lowest avgScore first. Be specific — mention the actual skill or question type the candidate struggled with.
`.trim();

    const insights = await generateJSON(prompt, weakAreasSchema);

    res.json({ success: true, ...insights });
  } catch (err) {
    next(err);
  }
};

module.exports = { getOverview, getTrends, getTopicMastery, getWeakAreas };
