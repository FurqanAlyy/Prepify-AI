import api from './axios';

/**
 * @param {string} sessionId
 * @param {boolean} [force] - re-run even if already analyzed
 */
export const atsAnalyzeSessionApi = (sessionId, force = false) =>
  api.post(`/sessions/${sessionId}/ats-analyze${force ? '?force=true' : ''}`);
