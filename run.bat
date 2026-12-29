@echo off
REM GENESIS launcher: builds the website (frontend\dist) and starts the backend, which serves it at http://localhost:8000
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this file again.
  goto end
)

echo Building the website...
pushd frontend
if not exist node_modules ( call npm install || ( popd & goto end ) )
call npm run build || ( popd & echo The website build failed. & goto end )
popd

cd /d "%~dp0backend"
if not exist .venv ( py -m venv .venv || python -m venv .venv )
call .venv\Scripts\activate
pip install -r requirements.txt || goto end
if not exist .env copy .env.example .env >nul
start "" cmd /c "timeout /t 4 >nul & start http://localhost:8000"
python -m uvicorn app.main:app --port 8000
:end
pause
