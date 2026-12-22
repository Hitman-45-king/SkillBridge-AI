import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initializeDatabase } from './config/database.js';
import { getOllamaTags, getAIQueueStats } from './services/aiProviderService.js';
import authRoutes from './routes/authRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import skillGapRoutes from './routes/skillGapRoutes.js';
import roadmapRoutes from './routes/roadmapRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import mockInterviewRoutes from './routes/mockInterviewRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',').map((origin) => origin.trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow server-to-server and local health checks with no Origin header.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
}));
app.use(express.json({ limit: '10mb' }));
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/skill-gap', skillGapRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/mock-interview', mockInterviewRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/api/health', (_req, res) => res.json({
  success: true,
  message: 'SkillBridge AI backend is running',
  database: 'sqlite',
  ai: 'ollama',
}));

app.get('/api/health/ai-queue', (_req, res) => {
  res.json({ success: true, queue: getAIQueueStats() });
});

app.get('/api/health/ai', async (_req, res) => {
  try {
    const data = await getOllamaTags({ timeoutMs: 15000 });
    const model = process.env.OLLAMA_MODEL || 'qwen2.5:7b';
    const installedModels = (data.models || []).map((item) => item.name);
    const available = installedModels.some((name) => name === model || name?.startsWith(`${model}:`));
    res.status(available ? 200 : 503).json({
      success: available,
      provider: 'ollama',
      model,
      installedModels,
      message: available ? 'Configured Ollama model is ready.' : `Model not found. Pull ${model} on the AI server.`,
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      provider: 'ollama',
      model: process.env.OLLAMA_MODEL || 'qwen2.5:7b',
      message: 'AI server is not reachable. Check OLLAMA_URL and its access protection.',
      detail: process.env.NODE_ENV === 'production' ? undefined : error.message,
    });
  }
});

app.use((error, _req, res, _next) => {
  console.error('Unhandled API error:', error);
  res.status(500).json({ success: false, message: error.message || 'Internal server error' });
});

await initializeDatabase();
app.listen(PORT, '0.0.0.0', () => {
  console.log(`SkillBridge AI backend listening on port ${PORT}`);
});
