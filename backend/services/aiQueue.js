/**
 * Process-local AI request queue.
 * This protects a small Ollama instance from receiving a burst of requests.
 * It is intentionally replaceable: the provider API stays unchanged when
 * moving to a dedicated GPU inference service later.
 */
const settings = () => ({
  maxConcurrent: Math.max(1, Number(process.env.AI_MAX_CONCURRENT || 1)),
  maxWaiting: Math.max(1, Number(process.env.AI_MAX_QUEUE || 100)),
  queueWaitTimeoutMs: Math.max(1000, Number(process.env.AI_QUEUE_WAIT_TIMEOUT_MS || 600000)),
});

let active = 0;
const waiting = [];

const pump = () => {
  while (active < settings().maxConcurrent && waiting.length > 0) {
    const job = waiting.shift();
    if (job.settled) continue;
    clearTimeout(job.waitTimer);
    active += 1;
    job.started = true;
    Promise.resolve()
      .then(job.task)
      .then(job.resolve, job.reject)
      .finally(() => {
        active -= 1;
        pump();
      });
  }
};

export const enqueueAIRequest = (task) => new Promise((resolve, reject) => {
  const config = settings();
  if (active >= config.maxConcurrent && waiting.length >= config.maxWaiting) {
    const error = new Error('AI request queue is full. Please try again shortly.');
    error.code = 'AI_QUEUE_FULL';
    error.statusCode = 429;
    reject(error);
    return;
  }

  const job = { task, resolve, reject, settled: false, started: false };
  job.waitTimer = setTimeout(() => {
    if (job.started || job.settled) return;
    job.settled = true;
    const index = waiting.indexOf(job);
    if (index >= 0) waiting.splice(index, 1);
    const error = new Error('AI request waited too long in the queue. Please try again.');
    error.code = 'AI_QUEUE_WAIT_TIMEOUT';
    error.statusCode = 503;
    reject(error);
  }, config.queueWaitTimeoutMs);
  waiting.push(job);
  pump();
});

export const getAIQueueStats = () => ({ active, waiting: waiting.length, ...settings() });
