const { GoogleGenerativeAI } = require('@google/generative-ai');
const { env } = require('./env');

const MODEL_ID = env.GEMINI_MODEL;

let model;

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

  if (!model) {
    const client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    model = client.getGenerativeModel({
      model: MODEL_ID,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4096,
      },
    });
    console.log(`✅ Gemini initialized: ${MODEL_ID}`);
  }

  return model;
};

module.exports = { getModel, MODEL_ID };
