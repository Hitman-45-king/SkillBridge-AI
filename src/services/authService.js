import apiClient from '../config/api';

export const signupUser = (email, password, name) => apiClient.post('/auth/signup', { email, password, name });
export const loginUser = (email, password) => apiClient.post('/auth/login', { email, password });
export const logoutUser = () => apiClient.post('/auth/logout');
export const getAuthProfile = () => apiClient.get('/auth/profile');
