# SkillBridge AI (Local / API-key-free edition)

SkillBridge AI runs with a local Ollama model (`qwen2.5:7b`), a local SQLite database, and JWT authentication implemented by the Express backend. It does not require Gemini, Groq, Firebase, or cloud database credentials.

## Requirements
- Windows 10/11 (or macOS/Linux)
- Node.js 20.19+ or 22.12+
- Ollama for Windows: https://ollama.com/download/windows

## 1. Install the local AI model
Install and open Ollama, then run in PowerShell:

```powershell
ollama pull qwen2.5:7b
ollama run qwen2.5:7b
```

After the model downloads, close the interactive prompt with `/bye`. Ollama normally stays available in the background. If needed, start it with `ollama serve`.

## 2. Configure and start the backend
Open PowerShell in the project folder:

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```

The backend creates `backend/database/skillbridge.sqlite` automatically. No Firebase service account or AI API key is required. Edit `backend/.env` only if you need to change the port, local Ollama URL/model, or JWT signing secret.

## 3. Start the frontend
Open a second PowerShell window in the project folder:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173).

## 4. Verify local services
- Backend: http://localhost:5000/api/health
- Ollama/model: http://localhost:5000/api/health/ai
- Ollama tags: http://localhost:11434/api/tags

## Local-first behavior
- AI requests go only to the local Ollama server.
- User accounts, profiles, roadmaps, tasks, skill-gap reports, mock interviews, and resume history are stored in SQLite.
- Passwords are hashed with bcryptjs; protected endpoints use JWT bearer tokens.
- After Node packages and the model are installed, normal application use does not need internet access.

## Notes
- The first setup needs internet to download npm packages and the Ollama model. After setup, disconnecting from the internet should not prevent local operation.
- Keep `backend/.env` private. Change `JWT_SECRET` before exposing the backend beyond your own computer. The fallback secret is for local development only.
- The 7B model can be slow on CPU-only machines. `OLLAMA_MODEL=qwen2.5:3b` is a lighter alternative if needed.
- Existing Firebase cloud data is not automatically imported. This migration uses a new local SQLite database; export any Firebase data you need before retiring the old project.

## Optional one-command startup (Windows)
After both `npm install` commands and the Ollama model download have completed, run `start-local.ps1` from PowerShell in the project root. It opens the Ollama service if needed, the backend, and the Vite frontend in separate terminal windows.


## Online deployment (Vercel + Render + cloud Ollama)

See [`DEPLOYMENT_CLOUD.md`](DEPLOYMENT_CLOUD.md) for the local-plus-cloud deployment. The separate GPU inference server setup is in [`ai-cloud/README.md`](ai-cloud/README.md). Local defaults remain unchanged.
