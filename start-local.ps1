$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting SkillBridge AI local services..." -ForegroundColor Cyan

# Ollama normally starts automatically with Windows. Start it only when its local API is unavailable.
try {
    Invoke-WebRequest -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 2 | Out-Null
    Write-Host "Ollama is already running."
} catch {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "ollama serve"
}

Start-Process powershell -WorkingDirectory (Join-Path $root "backend") -ArgumentList "-NoExit", "-Command", "npm run dev"
Start-Process powershell -WorkingDirectory $root -ArgumentList "-NoExit", "-Command", "npm run dev"

Write-Host "Backend and frontend terminals opened. Visit http://localhost:5173 after Vite starts." -ForegroundColor Green
