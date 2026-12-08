@echo off
rem Double-click to run the app. Needs Node.js 22.9+ and MongoDB running locally.
cd /d "%~dp0"

rem First run only: install packages, create the settings file, add demo data
if not exist node_modules call npm install
if not exist server\.env (
  copy server\.env.example server\.env
  call npm run seed
)

echo Open the "Local:" address printed below (usually http://localhost:5173). Press Ctrl+C to stop.
call npm run dev
pause
