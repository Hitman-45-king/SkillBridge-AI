# SkillBridge AI cloud Ollama server (Qwen 2.5 7B)

This folder runs Ollama on a cloud GPU VM and exposes it through Cloudflare Tunnel. The Ollama port is not published to the public internet. The Render backend calls the HTTPS hostname and authenticates with a Cloudflare Access Service Token.

## Cloud VM requirements

- Ubuntu 22.04/24.04 VM with an NVIDIA GPU and working NVIDIA Container Toolkit.
- Enough system RAM and GPU memory for Qwen 2.5 7B; 16 GB VRAM is a practical target for a 7B model, depending on quantization/runtime.
- Docker Engine and Docker Compose plugin installed.
- A Cloudflare account and a domain added to Cloudflare.

A free CPU-only web app host is not a dependable always-on Qwen 7B inference server. GPU VM compute is generally billable. Do not assume a free GPU quota is permanent or suitable for production.

## 1. Create the secure tunnel

1. In Cloudflare Zero Trust, open Networks > Tunnels and create a tunnel (Cloudflared).
2. Add a public hostname such as `skillbridge-ai.yourdomain.com`.
3. Set its service to `http://ollama:11434` (the Docker service name on this compose network).
4. Create an Access application for that hostname. Add a Service Auth policy that allows a Service Token.
5. Create a Service Token and save its Client ID and Client Secret. These are infrastructure access credentials, not AI provider API keys.
6. Copy the tunnel connector token.

Do not create a public DNS record directly to the VM's Ollama port and do not open TCP 11434 in the VM firewall.

## 2. Start Ollama

From this `ai-cloud` folder on the VM:

```bash
cp .env.example .env
nano .env   # paste CLOUDFLARE_TUNNEL_TOKEN
docker compose up -d
docker compose exec ollama ollama pull qwen2.5:7b
docker compose exec ollama ollama list
```

The tunnel may need a minute to become healthy. Check the tunnel status in Cloudflare Zero Trust. The hostname should be protected by Access.

## 3. Configure the Render backend

Set these environment variables on the Render backend service:

```env
NODE_ENV=production
HOST=0.0.0.0
CLIENT_ORIGIN=https://YOUR-VERCEL-DOMAIN.vercel.app
JWT_SECRET=GENERATE_A_UNIQUE_RANDOM_SECRET_AT_LEAST_32_CHARS
OLLAMA_URL=https://skillbridge-ai.yourdomain.com
OLLAMA_MODEL=qwen2.5:7b
OLLAMA_TIMEOUT_MS=300000
AI_ACCESS_CLIENT_ID=YOUR_CLOUDFLARE_SERVICE_TOKEN_CLIENT_ID
AI_ACCESS_CLIENT_SECRET=YOUR_CLOUDFLARE_SERVICE_TOKEN_CLIENT_SECRET
DATABASE_FILE=/var/data/skillbridge.sqlite
```

Use the exact hostname you configured in Cloudflare. Do not add `/api` to `OLLAMA_URL`.

## 4. Verify

```bash
curl https://YOUR-RENDER-SERVICE.onrender.com/api/health
curl https://YOUR-RENDER-SERVICE.onrender.com/api/health/ai
```

The second endpoint should return `success: true` and list `qwen2.5:7b`. Then sign in to SkillBridge AI and test AI Career Assistant, Resume Analysis, Skill Gap, Roadmap and Mock Interview.

## Operations

```bash
docker compose logs -f ollama
docker compose logs -f cloudflared
docker compose exec ollama ollama ps
docker compose pull
docker compose up -d
```

Keep the VM running for an always-available AI service. Stop it when not needed to control compute cost. Keep the Cloudflare service token only in Render environment variables and rotate it if exposed.
