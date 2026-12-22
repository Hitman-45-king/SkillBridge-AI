import apiClient from '../config/api';

export const generateRoadmap = (payload) => apiClient.post('/roadmap/generate', payload);
export const getRoadmapHistory = () => apiClient.get('/roadmap/history');
export default { generateRoadmap, getRoadmapHistory };
