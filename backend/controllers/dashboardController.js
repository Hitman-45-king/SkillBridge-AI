import { db } from '../config/database.js';

export const getDashboardStats = async (req, res) => {
  try {
    const user = (await db.ref(`users/${req.uid}`).once('value')).val() || {};
    const latest = (items, dateKey = 'analyzedAt') => Object.values(items || {}).sort((a, b) => new Date(b?.[dateKey] || 0) - new Date(a?.[dateKey] || 0))[0] || null;
    const resume = latest(user.resumeAnalyses);
    const skillGap = latest(user.skillGapAnalyses);
    const interview = latest(user.mockInterviews, 'completedAt') || latest(user.mockInterviews, 'createdAt');
    const roadmaps = Object.values(user.roadmaps || {});
    const roadmap = roadmaps.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0];
    const tasks = (roadmap?.phases || []).flatMap((phase) => phase.tasks || []);
    const tasksCompleted = tasks.filter((task) => task.completed === true || task.status === 'completed').length;
    const matched = skillGap?.matchedSkills?.length || 0;
    const missing = skillGap?.missingSkills?.length || 0;
    const skillCompletion = matched + missing ? Math.round((matched / (matched + missing)) * 100) : 0;
    const resumeScore = Number(resume?.atsCompatibilityScore || 0);
    const interviewConfidence = Number(interview?.evaluation?.overallScore || interview?.overallScore || 0);
    const placementReadiness = Math.round([resumeScore, skillCompletion, interviewConfidence].filter((value) => value > 0).reduce((sum, value, _, values) => sum + value / values.length, 0));
    return res.json({ success: true, stats: { placementReadiness, resumeScore, interviewConfidence, skillCompletion, dailyStreak: 0, tasksCompleted } });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load dashboard statistics.' });
  }
};
