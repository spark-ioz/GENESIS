@echo off
REM GENESIS launcher: starts the backend, which also serves the website from frontend\dist
cd /d "%~dp0backend"
if not exist .venv ( py -m venv .venv || python -m venv .venv )
call .venv\Scripts\activate
pip install -r requirements.txt || goto end
if not exist .env copy .env.example .env >nul
start "" http://localhost:8000
python -m uvicorn app.main:app --port 8000
:end
pause
