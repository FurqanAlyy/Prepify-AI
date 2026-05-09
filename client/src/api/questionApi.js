import api from './axios';

export const generateQuestionsApi = (sessionId, data) =>
  api.post(`/sessions/${sessionId}/questions/generate`, data);

export const getQuestionsApi = (sessionId) =>
  api.get(`/sessions/${sessionId}/questions`);

export const submitAnswerApi = (sessionId, questionId, answer) =>
  api.post(`/sessions/${sessionId}/questions/${questionId}/answer`, { answer });
