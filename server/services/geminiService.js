const { z } = require('zod');
const { getModel } = require('../config/gemini');

const RETRY_DELAY_MS = 2000;

/**
 * Strip markdown code-block wrappers Gemini occasionally adds
 * even when responseMimeType is application/json.
 * @param {string} text
 * @returns {string}
 */
const stripMarkdownJson = (text) =>
  text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

/**
 * Call Gemini with JSON output mode, parse the response, and validate
 * with a Zod schema. Retries once after a short delay on any failure.
 *
 * @template T
 * @param {string} prompt
 * @param {z.ZodType<T>} schema - Zod schema to validate the parsed JSON
 * @returns {Promise<T>}
 */
const generateJSON = async (prompt, schema, generationConfig = {}) => {
  const model = getModel();
  let lastError;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1, // low temp for structured, deterministic output
          maxOutputTokens: 2048,
          ...generationConfig,
        },
      });

      const raw = result.response.text();
      const cleaned = stripMarkdownJson(raw);
      const parsed = JSON.parse(cleaned);
      return schema.parse(parsed);
    } catch (err) {
      lastError = err;

      // Don't retry on auth / quota errors — they won't resolve on retry
      const status = err?.status ?? err?.response?.status;
      if (status === 401 || status === 403 || status === 429) break;

      if (attempt < 2) {
        console.warn(`[Gemini] Attempt ${attempt} failed: ${err.message}. Retrying...`);
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
      }
    }
  }

  // Normalize rate-limit errors into a friendlier message
  if (lastError?.status === 429) {
    const err = new Error('Gemini rate limit reached — please wait a moment and try again');
    err.status = 429;
    throw err;
  }

  throw lastError;
};

/**
 * Plain text generation — no JSON parsing or validation.
 * @param {string} prompt
 * @returns {Promise<string>}
 */
const generateText = async (prompt) => {
  const model = getModel();
  const result = await model.generateContent(prompt);
  return result.response.text();
};

module.exports = { generateJSON, generateText };
