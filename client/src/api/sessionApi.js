import api from './axios';

/**
 * @param {FormData} formData - must contain 'resume' file + text fields
 * @param {(e: ProgressEvent) => void} onUploadProgress
 */
export const createSessionApi = (formData, onUploadProgress) =>
  api.post('/sessions', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });

export const getSessionsApi = (params) => api.get('/sessions', { params });
export const getSessionByIdApi = (id) => api.get(`/sessions/${id}`);
export const deleteSessionApi = (id) => api.delete(`/sessions/${id}`);
