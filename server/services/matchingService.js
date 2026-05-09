const { z } = require('zod');
const { generateJSON } = require('./geminiService');

// ── Zod schemas for Gemini response validation ───────────────────────────────

const skillsSchema = z.object({
  skills: z.array(z.string().trim()).min(1),
});

const semanticScoreSchema = z.object({
  score: z.number().int().min(0).max(100),
  reasoning: z.string(),
});

const recommendationsSchema = z.object({
  recommendations: z.array(z.string().trim()).min(1).max(8),
});

// ── Gemini prompts ───────────────────────────────────────────────────────────

const SKILLS_PROMPT = (text, type) => `
Extract professional skills, technologies, tools, and keywords from the following ${type} text.

Return a JSON object with this exact structure:
{ "skills": ["Skill1", "Skill2", ...] }

Rules:
- Include: programming languages, frameworks, libraries, tools, platforms, methodologies, domain knowledge, certifications, soft skills
- Use proper casing: "JavaScript" not "javascript", "Node.js" not "nodejs", "Machine Learning" not "machine learning"
- Extract 10–40 of the most significant skills
- Deduplicate and normalize (e.g. "ReactJS" and "React.js" → "React")

${type === 'resume' ? 'Resume' : 'Job Description'} text:
"""
${text.slice(0, 3000)}
"""
`.trim();

const SEMANTIC_PROMPT = (resumeSkills, jdSkills, jdExcerpt) => `
Rate how well a candidate matches a job description based on their skill alignment.

Candidate's skills:
${resumeSkills.join(', ')}

Job requires these skills:
${jdSkills.join(', ')}

Job description excerpt:
"""
${jdExcerpt.slice(0, 1200)}
"""

Return a JSON object:
{ "score": <integer 0–100>, "reasoning": "<one concise sentence>" }

Scoring guide:
- 85–100: Exceptional fit — has virtually all required skills
- 70–84:  Strong fit — has most required skills, minor gaps
- 50–69:  Moderate fit — has core skills but notable gaps
- 25–49:  Weak fit — some relevant skills, significant gaps
- 0–24:   Poor fit — missing most key requirements

Consider skills overlap, experience relevance, and domain alignment.
`.trim();

const RECOMMENDATIONS_PROMPT = (missingSkills, jdExcerpt) => `
A candidate is missing the following skills for a job application:
Missing: ${missingSkills.slice(0, 20).join(', ')}

Job context:
"""
${jdExcerpt.slice(0, 800)}
"""

Provide 4–6 specific, actionable recommendations to bridge the gap.

Return a JSON object:
{ "recommendations": ["Recommendation 1", "Recommendation 2", ...] }

Each recommendation must:
- Be concrete and actionable (mention specific courses, projects, certifications, or practices)
- Directly address one or more missing skills
- Be achievable within 1–3 months
`.trim();

// ── Core helpers ─────────────────────────────────────────────────────────────

/**
 * Use Gemini to extract a normalized skill list from text.
 * @param {string} text
 * @param {'resume'|'job_description'} type
 * @returns {Promise<string[]>}
 */
const extractSkills = async (text, type) => {
  const result = await generateJSON(SKILLS_PROMPT(text, type), skillsSchema);
  return result.skills;
};

/**
 * Compute Jaccard similarity between two skill sets (case-insensitive).
 * Returns matched/missing skill lists and a 0–100 keyword score.
 *
 * @param {string[]} resumeSkills
 * @param {string[]} jdSkills
 * @returns {{ matchedSkills: string[], missingSkills: string[], jaccardScore: number }}
 */
const computeKeywordOverlap = (resumeSkills, jdSkills) => {
  const normalize = (s) => s.toLowerCase().trim();

  const resumeSet = new Set(resumeSkills.map(normalize));
  const jdNormMap = new Map(jdSkills.map((s) => [normalize(s), s]));

  const matchedSkills = [];
  const missingSkills = [];

  for (const [norm, original] of jdNormMap) {
    if (resumeSet.has(norm)) {
      matchedSkills.push(original);
    } else {
      missingSkills.push(original);
    }
  }

  const unionSize = new Set([...resumeSet, ...jdNormMap.keys()]).size;
  const jaccardScore = unionSize === 0 ? 0 : Math.round((matchedSkills.length / unionSize) * 100);

  return { matchedSkills, missingSkills, jaccardScore };
};

/**
 * Ask Gemini for a semantic fit score (0–100) between candidate skills and JD.
 * @param {string[]} resumeSkills
 * @param {string[]} jdSkills
 * @param {string} jdText
 * @returns {Promise<number>}
 */
const getSemanticScore = async (resumeSkills, jdSkills, jdText) => {
  const result = await generateJSON(
    SEMANTIC_PROMPT(resumeSkills, jdSkills, jdText),
    semanticScoreSchema
  );
  return result.score;
};

/**
 * Generate actionable recommendations for missing skills.
 * @param {string[]} missingSkills
 * @param {string} jdText
 * @returns {Promise<string[]>}
 */
const generateRecommendations = async (missingSkills, jdText) => {
  if (missingSkills.length === 0) return ['Your skills closely match the job requirements — focus on tailoring your resume language to the JD keywords.'];
  const result = await generateJSON(
    RECOMMENDATIONS_PROMPT(missingSkills, jdText),
    recommendationsSchema
  );
  return result.recommendations;
};

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Full resume-to-JD analysis pipeline.
 * Runs skill extraction in parallel, then weighted score + recommendations.
 *
 * Scoring:
 *   - Jaccard keyword overlap  → 50%
 *   - Gemini semantic fit      → 50%
 *
 * @param {string} resumeText
 * @param {string} jdText
 * @returns {Promise<{ matchScore: number, matchedSkills: string[], missingSkills: string[], recommendations: string[] }>}
 */
const analyzeMatch = async (resumeText, jdText) => {
  // Step 1: Extract skills from both documents in parallel
  const [resumeSkills, jdSkills] = await Promise.all([
    extractSkills(resumeText, 'resume'),
    extractSkills(jdText, 'job_description'),
  ]);

  // Step 2: Keyword overlap (Jaccard)
  const { matchedSkills, missingSkills, jaccardScore } = computeKeywordOverlap(resumeSkills, jdSkills);

  // Step 3: Semantic fit score from Gemini (runs in parallel with recommendations)
  const [semanticScore, recommendations] = await Promise.all([
    getSemanticScore(resumeSkills, jdSkills, jdText),
    generateRecommendations(missingSkills, jdText),
  ]);

  // Step 4: Weighted final score (clamped 0–100)
  const matchScore = Math.min(100, Math.max(0, Math.round(jaccardScore * 0.5 + semanticScore * 0.5)));

  return { matchScore, matchedSkills, missingSkills, recommendations };
};

module.exports = { analyzeMatch, extractSkills, computeKeywordOverlap };
