import dotenv from 'dotenv';
import { enqueueAIRequest, getAIQueueStats } from './aiQueue.js';
dotenv.config();

const OLLAMA_URL = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5:7b';

// Cloudflare Access service tokens are optional. They are used only when the
// cloud Ollama endpoint is protected by a Cloudflare Access Service Auth policy.
const getOllamaHeaders = () => {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.AI_ACCESS_CLIENT_ID) {
    headers['CF-Access-Client-Id'] = process.env.AI_ACCESS_CLIENT_ID;
  }
  if (process.env.AI_ACCESS_CLIENT_SECRET) {
    headers['CF-Access-Client-Secret'] = process.env.AI_ACCESS_CLIENT_SECRET;
  }
  return headers;
};

export const getOllamaTags = async ({ timeoutMs = 15000 } = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${OLLAMA_URL}/api/tags`, {
      method: 'GET',
      headers: getOllamaHeaders(),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Ollama tags request failed (${response.status}). ${detail}`.trim());
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
};

export const generateAIResponse = async (prompt, { jsonMode = true, temperature = 0.2 } = {}) => enqueueAIRequest(async () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.OLLAMA_TIMEOUT_MS || 300000));
  try {
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: getOllamaHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        messages: [{ role: 'user', content: prompt }],
        options: { temperature },
        ...(jsonMode ? { format: 'json' } : {}),
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Ollama request failed (${response.status}). ${detail}`.trim());
    }
    const data = await response.json();
    const text = data?.message?.content?.trim();
    if (!text) throw new Error('Ollama returned an empty response. Check that the model is downloaded.');
    return { text, provider: 'ollama', model: OLLAMA_MODEL };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Ollama request timed out after ${process.env.OLLAMA_TIMEOUT_MS || 300000}ms. The cloud model may be cold-starting or overloaded.`);
    }
    if (error.cause?.code === 'ECONNREFUSED' || /fetch failed/i.test(error.message)) {
      throw new Error(`Cannot connect to Ollama at ${OLLAMA_URL}. Check the AI server, tunnel, and network access.`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
});

export { getAIQueueStats };
export default generateAIResponse;
