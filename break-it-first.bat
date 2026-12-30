@echo off
rem Double-click to run every test. Needs Node.js 22.9+ and Docker Desktop.
cd /d "%~dp0"

docker info >nul 2>&1
if errorlevel 1 (
  echo Docker is not running. Start Docker Desktop, wait for the engine, then try again.
  pause
  exit /b 1
)

if not exist node_modules call npm install
call npx playwright install chromium firefox webkit

echo.
echo Starting the app with an empty database on http://localhost:4100
call npm run test:up
if errorlevel 1 (
  echo The app did not start. See the message above.
  pause
  exit /b 1
)

call npm run test:postman
call npm run test:visual
call npm run test:load
call npx playwright test --project=api --project=chromium --project=firefox --project=webkit

echo.
echo Opening the report. The app stays open on http://localhost:4100 until you close the report.
echo Press Ctrl+C to close it, and answer N if Windows asks to stop the batch job.
call npx playwright show-report
call npm run test:down
pause
