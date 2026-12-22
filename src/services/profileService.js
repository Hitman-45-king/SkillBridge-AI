import apiClient from '../config/api';

export const getProfile = () => apiClient.get('/auth/profile');
export const updateProfile = (profileData) => apiClient.patch('/auth/profile', profileData);
