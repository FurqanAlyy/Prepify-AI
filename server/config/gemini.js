const { GoogleGenerativeAI } = require('@google/generative-ai');
const { env } = require('./env');

// gemini-2.5-flash: latest fast model with enhanced reasoning (2025).
// Fallback if unavailable: 'gemini-2.0-flash' → 'gemini-1.5-flash'
const MODEL_ID = 'gemini-2.5-flash';

let _genAI = null;
let _model = null;

/**
 * Lazy-initialize the Gemini client on first use.
 * Throws a clear error if GEMINI_API_KEY is missing so the app
 * starts fine without it and only fails when AI routes are called.
 * @returns {import('@google/generative-ai').GenerativeModel}
 */
const getModel = () => {
  if (!env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured — set it in server/.env');
    err.status = 503;
    throw err;
  }

  if (!_model) {
    _genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    _model = _genAI.getGenerativeModel({
      model: MODEL_ID,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4096,
      },
    });
    console.log(`✅ Gemini initialized: ${MODEL_ID}`);
  }

  return _model;
};

module.exports = { getModel, MODEL_ID };
