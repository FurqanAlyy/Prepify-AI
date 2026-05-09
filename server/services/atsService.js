const { z } = require('zod');
const { generateJSON } = require('./geminiService');
const { extractSkills, computeKeywordOverlap } = require('./matchingService');

// ── Heuristic constants ───────────────────────────────────────────────────────

const SECTION_PATTERNS = [
  { key: 'experience',   label: 'Work Experience', patterns: [/\b(work\s+)?experience\b/i, /\bemployment\b/i, /\bwork\s+history\b/i] },
  { key: 'education',    label: 'Education',        patterns: [/\beducation\b/i, /\bacademic\b/i, /\bdegree\b/i] },
  { key: 'skills',       label: 'Skills',           patterns: [/\bskills\b/i, /\btechnical\s+skills\b/i, /\bcore\s+competencies\b/i] },
  { key: 'summary',      label: 'Summary / Objective', patterns: [/\b(professional\s+)?(summary|objective|profile)\b/i, /\babout\s+me\b/i] },
];

const ACTION_VERBS = [
  'achieved','analyzed','architected','automated','built','championed','coached',
  'collaborated','created','decreased','delivered','designed','developed','directed',
  'drove','enhanced','established','executed','facilitated','generated','grew',
  'implemented','improved','increased','initiated','launched','led','managed',
  'mentored','migrated','optimized','orchestrated','oversaw','partnered','planned',
  'produced','reduced','refactored','resolved','scaled','spearheaded','streamlined',
  'supervised','transformed','upgraded','validated',
];

// Matches: 15%, $1.2M, 3x, 200+ users, 40 hours, etc.
const QUANTIFICATION_RE = /\b(\d[\d,]*(\.\d+)?(\s*(x|times|%|k|m|million|billion|\+|hours?|days?|weeks?|months?))?|\$\s*\d[\d,]*(\.\d+)?[km]?)\b/gi;

const EMAIL_RE    = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;
const PHONE_RE    = /(\+?\d[\d\s\-().]{7,}\d)/;
const LINKEDIN_RE = /linkedin\.com\/in\//i;

// ── Gemini schema ─────────────────────────────────────────────────────────────

const insightsSchema = z.object({
  issues: z.array(
    z.object({
      severity: z.enum(['high', 'medium', 'low']),
      message:  z.string().trim(),
    })
  ).min(1).max(10),
  suggestions: z.array(z.string().trim()).min(2).max(8),
});

const INSIGHTS_PROMPT = (resumeText, jdExcerpt) => `
You are an ATS (Applicant Tracking System) expert. Analyze the resume below and return specific issues and improvement suggestions.

Resume:
"""
${resumeText.slice(0, 3500)}
"""

Job Description (for keyword context):
"""
${jdExcerpt.slice(0, 1000)}
"""

Return a JSON object:
{
  "issues": [
    { "severity": "high"|"medium"|"low", "message": "<specific issue found in the resume>" }
  ],
  "suggestions": ["<actionable suggestion 1>", ...]
}

Rules:
- issues: 3–10 entries, factual and specific (e.g. "Resume uses a table layout which most ATS cannot parse")
- suggestions: 3–8 concrete improvements ordered by impact
- Focus on: formatting (tables, graphics, columns), keyword optimization, quantification gaps, section clarity, length, contact info completeness, file format
- Do NOT repeat what is already passing — focus only on what needs improvement
`.trim();

// ── Heuristic checks ──────────────────────────────────────────────────────────

/** Check for presence of standard resume sections. Max 20 pts. */
function checkSections(text) {
  const found = [];
  const missing = [];

  for (const { key, label, patterns } of SECTION_PATTERNS) {
    const present = patterns.some((re) => re.test(text));
    if (present) found.push(label);
    else missing.push(label);
  }

  const score = Math.round((found.length / SECTION_PATTERNS.length) * 20);
  return { score, found, missing };
}

/** Check for action verb usage at start of bullet points. Max 20 pts. */
function checkActionVerbs(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  // Lines that look like bullet points (start with -, *, •, or a capital letter)
  const bulletLines = lines.filter((l) => /^[-*•]|^[A-Z]/.test(l));

  if (bulletLines.length === 0) return { score: 10, found: [], ratio: 0 };

  const verbRe = new RegExp(`\\b(${ACTION_VERBS.join('|')})\\b`, 'i');
  const withVerb = bulletLines.filter((l) => verbRe.test(l));
  const ratio = withVerb.length / bulletLines.length;

  // Score: ≥70% = 20, ≥50% = 15, ≥30% = 10, ≥10% = 5, else 0
  const score = ratio >= 0.7 ? 20 : ratio >= 0.5 ? 15 : ratio >= 0.3 ? 10 : ratio >= 0.1 ? 5 : 0;
  const foundVerbs = [...new Set(
    bulletLines.filter((l) => verbRe.test(l))
      .map((l) => { const m = l.match(verbRe); return m ? m[0].toLowerCase() : null; })
      .filter(Boolean)
  )].slice(0, 8);

  return { score, found: foundVerbs, ratio: Math.round(ratio * 100) };
}

/** Check for quantified achievements. Max 20 pts. */
function checkQuantification(text) {
  const matches = text.match(QUANTIFICATION_RE) ?? [];
  // Filter noise (single digits, years like 2020)
  const meaningful = matches.filter((m) => {
    const n = parseFloat(m.replace(/[^0-9.]/g, ''));
    return !(n >= 1900 && n <= 2100 && m.length <= 4); // exclude years
  });

  const count = meaningful.length;
  // Score: ≥10 = 20, ≥6 = 15, ≥3 = 10, ≥1 = 5, 0 = 0
  const score = count >= 10 ? 20 : count >= 6 ? 15 : count >= 3 ? 10 : count >= 1 ? 5 : 0;
  return { score, count, examples: meaningful.slice(0, 5) };
}

/** Check contact info completeness. Max 10 pts. */
function checkContactInfo(text) {
  const hasEmail    = EMAIL_RE.test(text);
  const hasPhone    = PHONE_RE.test(text);
  const hasLinkedIn = LINKEDIN_RE.test(text);

  const score = (hasEmail ? 5 : 0) + (hasPhone ? 3 : 0) + (hasLinkedIn ? 2 : 0);
  return { score, hasEmail, hasPhone, hasLinkedIn };
}

/** Check resume length (word count). Max 10 pts. */
function checkLength(text) {
  const wordCount = text.trim().split(/\s+/).length;

  // Ideal range: 300–700 words
  let score;
  let feedback;
  if (wordCount < 150) {
    score = 2; feedback = 'Too short';
  } else if (wordCount < 300) {
    score = 5; feedback = 'Slightly short';
  } else if (wordCount <= 700) {
    score = 10; feedback = 'Ideal length';
  } else if (wordCount <= 1000) {
    score = 7; feedback = 'Slightly long';
  } else {
    score = 4; feedback = 'Too long';
  }

  return { score, wordCount, feedback };
}

/**
 * Check keyword density vs the job description. Max 20 pts.
 * Reuses extractSkills + computeKeywordOverlap from matchingService.
 */
async function checkKeywords(resumeText, jdText) {
  const [resumeSkills, jdSkills] = await Promise.all([
    extractSkills(resumeText, 'resume'),
    extractSkills(jdText, 'job_description'),
  ]);

  const { matchedSkills, missingSkills, jaccardScore } = computeKeywordOverlap(resumeSkills, jdSkills);

  // jaccardScore is already 0–100; scale to 0–20
  const score = Math.round(jaccardScore * 0.2);
  return { score, matchedSkills, missingSkills };
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Full ATS analysis pipeline.
 * Heuristic checks run synchronously; Gemini calls run in parallel.
 *
 * @param {string} resumeText
 * @param {string} jdText
 * @returns {Promise<{
 *   atsScore: number,
 *   breakdown: object,
 *   issues: Array<{severity: string, message: string}>,
 *   suggestions: string[]
 * }>}
 */
const analyzeATS = async (resumeText, jdText) => {
  // Heuristic checks (synchronous, fast)
  const sectionsResult      = checkSections(resumeText);
  const actionVerbsResult   = checkActionVerbs(resumeText);
  const quantificationResult = checkQuantification(resumeText);
  const contactResult       = checkContactInfo(resumeText);
  const lengthResult        = checkLength(resumeText);

  // Gemini-powered checks (parallel)
  const [keywordResult, insights] = await Promise.all([
    checkKeywords(resumeText, jdText),
    generateJSON(INSIGHTS_PROMPT(resumeText, jdText), insightsSchema),
  ]);

  const atsScore = Math.min(
    100,
    sectionsResult.score +
    actionVerbsResult.score +
    quantificationResult.score +
    keywordResult.score +
    contactResult.score +
    lengthResult.score
  );

  const breakdown = {
    sections: {
      score:   sectionsResult.score,
      max:     20,
      label:   'Section Headers',
      found:   sectionsResult.found,
      missing: sectionsResult.missing,
    },
    actionVerbs: {
      score: actionVerbsResult.score,
      max:   20,
      label: 'Action Verbs',
      found: actionVerbsResult.found,
      ratio: actionVerbsResult.ratio,
    },
    quantification: {
      score:    quantificationResult.score,
      max:      20,
      label:    'Quantified Achievements',
      count:    quantificationResult.count,
      examples: quantificationResult.examples,
    },
    keywords: {
      score:         keywordResult.score,
      max:           20,
      label:         'Keyword Match',
      matchedSkills: keywordResult.matchedSkills,
      missingSkills: keywordResult.missingSkills,
    },
    contactInfo: {
      score:      contactResult.score,
      max:        10,
      label:      'Contact Info',
      hasEmail:   contactResult.hasEmail,
      hasPhone:   contactResult.hasPhone,
      hasLinkedIn: contactResult.hasLinkedIn,
    },
    length: {
      score:     lengthResult.score,
      max:       10,
      label:     'Resume Length',
      wordCount: lengthResult.wordCount,
      feedback:  lengthResult.feedback,
    },
  };

  return {
    atsScore,
    breakdown,
    issues:      insights.issues,
    suggestions: insights.suggestions,
  };
};

module.exports = { analyzeATS };
