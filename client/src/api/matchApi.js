import api from './axios';

/**
 * @param {string} sessionId
 * @param {boolean} [force] - re-run even if already analyzed
 */
export const analyzeSessionApi = (sessionId, force = false) =>
  api.post(`/sessions/${sessionId}/analyze${force ? '?force=true' : ''}`);
