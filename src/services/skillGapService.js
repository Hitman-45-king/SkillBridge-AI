import apiClient from '../config/api';

export const analyzeSkillGap = (currentSkills, targetRole) => apiClient.post('/skill-gap/analyze', { currentSkills, role: targetRole });
export const getSkillGapReport = () => apiClient.get('/skill-gap/history');
