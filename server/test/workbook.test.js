const test = require('node:test');
const assert = require('node:assert/strict');
process.env.GEMINI_API_KEY = '';
const { getModel } = require('../config/gemini');
const { parsePDF } = require('../utils/parseResume');
const { computeKeywordOverlap } = require('../services/matchingService');

test('a missing Gemini key reports service unavailable', () => {
  assert.throws(getModel, { status: 503, message: /GEMINI_API_KEY/ });
});

test('unreadable PDFs return a file validation error', async () => {
  await assert.rejects(parsePDF(Buffer.from('invalid PDF')), { status: 422 });
});

test('skill overlap handles duplicate names and casing', () => {
  const overlap = computeKeywordOverlap(['React', ' REACT ', 'CSS'], ['REACT', 'SQL']);
  assert.deepEqual(overlap, { matchedSkills: ['REACT'], missingSkills: ['SQL'], jaccardScore: 33 });
});
