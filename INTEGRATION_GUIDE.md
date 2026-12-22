# SkillBridge AI local integration guide

## Architecture

- React + Vite frontend (`http://localhost:5173`)
- Express backend (`http://localhost:5000`)
- Ollama local inference server (`http://127.0.0.1:11434`)
- SQLite file (`backend/database/skillbridge.sqlite`)
- Local JWT authentication and bcrypt password hashing

## AI provider
All backend AI features use `backend/services/aiProviderService.js`. It calls Ollama's local `/api/chat` endpoint with `OLLAMA_MODEL` (default `qwen2.5:7b`). JSON-oriented services request Ollama JSON mode. No cloud provider fallback is configured.

## Database
`backend/config/database.js` initializes SQLite and exposes a small Firebase-Realtime-Database-compatible path API for the existing controllers. This preserves the controllers' read/write flow while storing all application data in the local SQLite database.

## Authentication
- `POST /api/auth/signup` creates a local account.
- `POST /api/auth/login` verifies the bcrypt password hash and returns a JWT.
- `GET /api/auth/profile` returns the authenticated profile.
- `PATCH /api/auth/profile` updates permitted profile fields.

## Environment
Copy `backend/.env.example` to `backend/.env` and root `.env.example` to `.env`. No Gemini, Groq, or Firebase environment variables are used.
