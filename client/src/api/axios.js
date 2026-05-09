import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Attach Bearer token from localStorage on every outgoing request.
 * Token is stored by the auth store after login/signup (Phase 2).
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Normalize API error responses into plain Error objects.
 * 401 → clear token and redirect to /login (session expired).
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(new Error('Network error — check your connection'));
    }

    if (error.response.status === 401) {
      localStorage.removeItem('token');
    }

    const message = error.response.data?.message || 'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export default api;
