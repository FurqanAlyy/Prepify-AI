import api from './axios';

export const signupApi          = (data) => api.post('/auth/signup', data);
export const loginApi           = (data) => api.post('/auth/login', data);
export const logoutApi          = ()     => api.post('/auth/logout');
export const getMeApi           = ()     => api.get('/auth/me');
export const updateProfileApi   = (data) => api.patch('/auth/profile', data);
export const changePasswordApi  = (data) => api.patch('/auth/password', data);
