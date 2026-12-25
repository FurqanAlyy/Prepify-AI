const { z } = require('zod');
const { generateJSON } = require('./geminiService');

// ── Zod schemas for Gemini response validation ────────────────────────────────

const questionsResponseSchema = z.object({
  questions: z
    .array(
      z.object({
        questionText:   z.string().min(10),
        category:       z.enum(['behavioral', 'technical', 'situational']),
        difficulty:     z.enum(['easy', 'medium', 'hard']),
        expectedTopics: z.array(z.string()).min(1).max(6),
      })
    )
    .min(1),
});

const evaluationResponseSchema = z.object({
  clarity:               z.number().int().min(1).max(10),
  relevance:             z.number().int().min(1).max(10),
  depth:                 z.number().int().min(1).max(10),
  overall:               z.number().int().min(1).max(10),
  feedback:              z.string().min(20),
  improvementSuggestions: z.array(z.string().min(5)).min(1).max(5),
});

// ── Prompt builders ───────────────────────────────────────────────────────────

const GENERATE_PROMPT = (resumeText, jdText, count, difficulty, distribution) => `
You are an expert technical interviewer preparing a personalized interview.

Candidate Resume (excerpt):
"""
${resumeText.slice(0, 2000)}
"""

Job Description (excerpt):
"""
${jdText.slice(0, 1500)}
"""

Generate exactly ${count} interview questions with this distribution:
- ${distribution.behavioral} behavioral questions (past experience using STAR format — "Tell me about a time when…")
- ${distribution.technical} technical questions (specific skills, architecture decisions, problem-solving for the tech stack in the JD)
- ${distribution.situational} situational questions (hypothetical scenarios — "How would you handle…")

Difficulty: ${difficulty === 'mixed' ? 'mix of easy, medium, and hard across questions' : `all ${difficulty}`}

Requirements:
- Questions must be specific to this candidate's background and target role — not generic
- Write each question in one or two sentences and give one to three short expected topic labels
- No repeated topics across questions
- Each question must test a distinct competency
- Technical questions must reference technologies explicitly mentioned in the JD or resume
- Return ONLY valid JSON, no markdown, no extra text

JSON structure:
{
  "questions": [
    {
      "questionText": "<full question text>",
      "category": "behavioral|technical|situational",
      "difficulty": "easy|medium|hard",
      "expectedTopics": ["topic1", "topic2", "topic3"]
    }
  ]
}
`.trim();

const EVALUATE_PROMPT = (questionText, category, expectedTopics, userAnswer) => `
You are an expert interviewer evaluating a candidate's response.

Question: "${questionText}"
Category: ${category}
Expected topics to address: ${expectedTopics.join(', ')}

Candidate's answer:
"""
${userAnswer.slice(0, 3000)}
"""

Evaluate the response on a scale of 1–10 for each dimension:
- clarity (1–10): Structure, coherence, and ease of understanding
- relevance (1–10): How directly the answer addresses the specific question
- depth (1–10): Level of detail, examples, and completeness
- overall (1–10): Holistic assessment weighted across all dimensions

Also provide:
- feedback: 2–3 sentences of constructive assessment (what worked well and what didn't)
- improvementSuggestions: 2–4 specific, actionable ways to improve this answer

Return ONLY valid JSON:
{
  "clarity": <int>,
  "relevance": <int>,
  "depth": <int>,
  "overall": <int>,
  "feedback": "<constructive 2-3 sentence assessment>",
  "improvementSuggestions": ["<specific suggestion>", ...]
}
`.trim();

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Use Gemini to generate tailored interview questions for a session.
 *
 * @param {string} resumeText
 * @param {string} jdText
 * @param {number} count  - total questions (5-20)
 * @param {'easy'|'medium'|'hard'|'mixed'} difficulty
 * @param {{ behavioral: number, technical: number, situational: number }} distribution
 * @returns {Promise<Array<{ questionText, category, difficulty, expectedTopics }>>}
 */
const generateQuestions = async (resumeText, jdText, count, difficulty, distribution) => {
  const result = await generateJSON(
    GENERATE_PROMPT(resumeText, jdText, count, difficulty, distribution),
    questionsResponseSchema.refine(({ questions }) =>
      questions.length === count && Object.entries(distribution).every(([category, total]) =>
        questions.filter((q) => q.category === category).length === total
      ) && questions.every((q) => difficulty === 'mixed' || q.difficulty === difficulty),
      'Generated questions must match the requested count, category mix and difficulty'
    ),
    {
      maxOutputTokens: 16384,
      responseSchema: {
        type: 'OBJECT',
        required: ['questions'],
        properties: {
          questions: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              required: ['questionText', 'category', 'difficulty', 'expectedTopics'],
              properties: {
                questionText: { type: 'STRING' },
                category: { type: 'STRING', enum: ['behavioral', 'technical', 'situational'] },
                difficulty: { type: 'STRING', enum: ['easy', 'medium', 'hard'] },
                expectedTopics: { type: 'ARRAY', items: { type: 'STRING' } },
              },
            },
          },
        },
      },
    }
  );
  return result.questions;
};

/**
 * Use Gemini to evaluate a candidate's answer to a question.
 *
 * @param {string} questionText
 * @param {'behavioral'|'technical'|'situational'} category
 * @param {string[]} expectedTopics
 * @param {string} userAnswer
 * @returns {Promise<{ clarity, relevance, depth, overall, feedback, improvementSuggestions }>}
 */
const evaluateAnswer = async (questionText, category, expectedTopics, userAnswer) => {
  return generateJSON(
    EVALUATE_PROMPT(questionText, category, expectedTopics, userAnswer),
    evaluationResponseSchema
  );
};

module.exports = { generateQuestions, evaluateAnswer };
