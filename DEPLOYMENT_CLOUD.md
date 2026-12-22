# SkillBridge AI: local + online deployment

## What changed

- The existing shared Ollama provider remains the single AI integration used by resume analysis, skill-gap analysis, roadmap generation, mock interviews and the AI chat route.
- Local defaults remain `http://127.0.0.1:11434` and `qwen2.5:7b`.
- Cloud requests can use a protected HTTPS Ollama endpoint via `OLLAMA_URL`.
- Optional Cloudflare Access Service Token headers are sent by the backend only; credentials never go to the browser.
- `/api/health/ai` now uses the same authenticated Ollama connection as AI requests.
- Express listens on `0.0.0.0` for Render.
- SQLite database location can be set with `DATABASE_FILE` for a Render persistent disk.

## A. Deploy the cloud AI inference service

Follow [`ai-cloud/README.md`](ai-cloud/README.md). This is a separate GPU VM running Ollama + Qwen 2.5 7B. Use Cloudflare Tunnel and Cloudflare Access Service Auth; do not expose Ollama port 11434 directly.

A GPU cloud VM generally costs money. Free web hosting is not the same as free, persistent GPU inference. Hugging Face documents free CPU hardware and ZeroGPU options, but its Docker/Gradio compute, GPU availability and usage limits do not provide a guaranteed always-on Ollama endpoint. Check current provider terms before choosing a host.

## B. Deploy the backend to Render

1. Push this project to a Git repository (do not commit `.env`, service-token secrets, or model files).
2. Create a Render **Web Service** from the repository.
3. Set **Root Directory** to `backend`.
4. Build command: `npm install` (or `npm ci` if the lockfile is current).
5. Start command: `npm start`.
6. Add a persistent disk mounted at `/var/data` and set `DATABASE_FILE=/var/data/skillbridge.sqlite`. The SQLite adapter stores the whole state in one file, so run a single backend instance and do not scale it horizontally.
7. Add the environment variables listed in section C below.
8. Deploy and note the service URL.

If you do not configure a persistent disk, local SQLite data on many cloud hosts may be lost on redeploy/restart. The AI model itself is not stored on Render; it runs on the separate GPU VM.

## C. Render backend environment

```env
NODE_ENV=production
HOST=0.0.0.0
CLIENT_ORIGIN=https://YOUR-VERCEL-DOMAIN.vercel.app
JWT_SECRET=GENERATE_A_UNIQUE_RANDOM_SECRET_AT_LEAST_32_CHARS
OLLAMA_URL=https://skillbridge-ai.yourdomain.com
OLLAMA_MODEL=qwen2.5:7b
OLLAMA_TIMEOUT_MS=300000
AI_MAX_CONCURRENT=1
AI_MAX_QUEUE=100
AI_QUEUE_WAIT_TIMEOUT_MS=600000
AI_ACCESS_CLIENT_ID=YOUR_CLOUDFLARE_SERVICE_TOKEN_CLIENT_ID
AI_ACCESS_CLIENT_SECRET=YOUR_CLOUDFLARE_SERVICE_TOKEN_CLIENT_SECRET
DATABASE_FILE=/var/data/skillbridge.sqlite
```

Use a strong, unique JWT secret. If you use a custom Vercel domain, include its exact origin in `CLIENT_ORIGIN`. Multiple origins can be comma-separated.

## D. Deploy frontend to Vercel

1. Import the same repository into Vercel.
2. Set the project Root Directory to the frontend project root (the folder containing the root `package.json` and `vite.config.js`).
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add environment variable:

```env
VITE_API_BASE_URL=https://YOUR-RENDER-SERVICE.onrender.com/api
```

7. Deploy. Redeploy whenever this variable changes because Vite embeds it at build time.

The existing `vercel.json` keeps React Router routes working on refresh.

## E. Keep local development unchanged

In `backend/.env`:

```env
PORT=5000
HOST=127.0.0.1
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=your-local-secret-at-least-32-characters
OLLAMA_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:7b
OLLAMA_TIMEOUT_MS=300000
```

In root `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start Ollama, backend and frontend exactly as before. The backend binds to `0.0.0.0` at runtime now, which does not change the local URL clients use.

## F. Smoke tests

1. `https://YOUR-RENDER-SERVICE.onrender.com/api/health` should return `success: true`.
2. `https://YOUR-RENDER-SERVICE.onrender.com/api/health/ai` should return `success: true`, `model: qwen2.5:7b` and list the model.
3. Sign in to the deployed website.
4. Test AI Career Assistant.
5. Upload a test resume and run Resume Analysis.
6. Run Skill Gap analysis and generate a Roadmap.
7. Start a Mock Interview and submit an answer.

If `/api/health` works but `/api/health/ai` fails, inspect the Cloudflare tunnel route, Access Service Auth policy, service token values and Ollama container logs. If AI health passes but a long feature times out, check the Render request timeout and increase `OLLAMA_TIMEOUT_MS` only if the hosting platform permits the request duration.

## Pilot queue and scaling notes

The backend now routes every existing AI feature through one process-local queue in `backend/services/aiQueue.js`. This preserves the current feature routes and response formats while limiting concurrent Ollama generations. `GET /api/health/ai-queue` reports active and waiting counts. The queue is in memory: pending jobs are lost on backend restart, and it is not shared across multiple backend instances. Keep exactly one backend instance for this pilot. The queue smooths bursts; it does not make a single Qwen 7B model compute 100 responses simultaneously. Some client requests may time out while waiting, depending on hosting request limits and model speed.

When moving to a GPU server, keep the same `OLLAMA_URL` / Ollama-compatible API and tune `AI_MAX_CONCURRENT` only after load testing the GPU. For multi-instance production, replace the process-local queue with a shared durable queue (for example Redis + BullMQ) and use a managed database; do not horizontally scale this SQLite-backed backend.

## Security and operational notes

- Never put `AI_ACCESS_CLIENT_SECRET`, `JWT_SECRET`, or Cloudflare tunnel tokens in Vite variables or frontend source.
- Never expose port 11434 publicly.
- Keep Cloudflare Access Service Auth enabled on the Ollama hostname.
- The user-facing AI endpoints are already protected by the project's JWT middleware where configured.
- SQLite is a single-instance, file-backed store. For a multi-instance public production app, migrate application data to managed PostgreSQL rather than sharing this SQLite file.
- A GPU VM is usually billed while running. Set budget alerts and shut it down when unused.
