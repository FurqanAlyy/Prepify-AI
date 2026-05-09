import api from './axios';

export const getOverviewApi     = ()       => api.get('/analytics/overview');
export const getTrendsApi       = (period) => api.get('/analytics/trends',        { params: period && period !== 'all' ? { period } : {} });
export const getTopicMasteryApi = (period) => api.get('/analytics/topic-mastery', { params: period && period !== 'all' ? { period } : {} });
export const getWeakAreasApi    = ()       => api.get('/analytics/weak-areas');
