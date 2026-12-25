// Start an isolated API for browser tests with a disposable MongoDB process.
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

const directory = mkdtempSync(join(tmpdir(), 'prepify-e2e-'));
const database = spawn('mongod', ['--dbpath', directory, '--port', '27953', '--bind_ip', '127.0.0.1',
  '--nounixsocket', '--logpath', join(directory, 'mongo.log')], { stdio: 'inherit' });
database.on('error', (err) => { console.error(err); process.exit(1); });
database.on('exit', (code) => { rmSync(directory, { recursive: true, force: true }); process.exit(code || 0); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => database.kill('SIGTERM'));

Object.assign(process.env, { NODE_ENV: 'test', PORT: '5093', CLIENT_URL: 'http://localhost:5193',
  MONGO_URI: 'mongodb://127.0.0.1:27953/prepify_test', JWT_SECRET: randomUUID(), GEMINI_API_KEY: 'fixture' });

// Replace only the external model. Application prompts, validation, scoring,
// authentication, file parsing and persistence all run through the normal API.
const { GoogleGenerativeAI } = require('@google/generative-ai');
GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
  async generateContent({ contents }) {
    const prompt = contents[0].parts[0].text;
    let result;
    if (prompt.includes('Extract professional skills')) result = { skills: ['React'] };
    else if (prompt.includes('"reasoning"')) result = { score: 84, reasoning: 'Relevant skills.' };
    else if (prompt.includes('"issues"')) result = { issues: [{ severity: 'low', message: 'Add contact details.' }], suggestions: ['Add an email address.', 'Quantify a result.'] };
    else if (prompt.includes('Generate exactly')) {
      if (prompt.includes('all hard')) throw Object.assign(new Error('Fixture quota reached'), { status: 429 });
      const questions = [];
      for (const category of ['behavioral', 'technical', 'situational']) {
        const count = Number(prompt.match(new RegExp('(\\d+) ' + category + ' questions'))[1]);
        for (let i = 0; i < count; i++) questions.push({ questionText: 'Describe your ' + category + ' example ' + (i + 1) + '.',
          category, difficulty: 'medium', expectedTopics: ['React'] });
      }
      result = { questions };
    } else if (prompt.includes('"clarity"')) result = { clarity: 8, depth: 8, relevance: 8, overall: 8,
      feedback: 'The example clearly explains the work and its outcome.', improvementSuggestions: ['Quantify the result.'] };
    else if (prompt.includes('"weakAreas"')) result = { weakAreas: [], summary: 'Keep practicing with specific examples.' };
    else throw new Error('Unexpected model prompt in browser test');
    return { response: { text: () => JSON.stringify(result) } };
  },
});
once(database, 'spawn').then(() => require('../server'));
