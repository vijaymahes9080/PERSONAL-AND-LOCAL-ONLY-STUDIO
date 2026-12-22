@echo off
setlocal enabledelayedexpansion
title Personal and Local Only Studio
cd /d "%~dp0"

echo ========================================================
echo   Personal and Local Only Studio
echo   Privacy-first, local-only browser photo editor
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Please install Node.js 20.19+ or 22+ from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo [SETUP] Installing dependencies with npm ci...
  call npm ci
  if errorlevel 1 (
    echo [SETUP] Falling back to npm install...
    call npm install
    if errorlevel 1 (
      echo [ERROR] Dependency installation failed.
      pause
      exit /b 1
    )
  )
)

set "MODE=%~1"
if "%MODE%"=="" set "MODE=dev"

if /i "%MODE%"=="build" (
  echo [BUILD] Building production static site...
  call npm run build
  pause
  exit /b %errorlevel%
)

if /i "%MODE%"=="test" (
  echo [TEST] Running typecheck, lint, and unit/integration tests...
  call npm run typecheck
  if errorlevel 1 goto fail
  call npm run lint
  if errorlevel 1 goto fail
  call npm run test
  if errorlevel 1 goto fail
  echo [OK] All checks passed.
  pause
  exit /b 0
)

if /i "%MODE%"=="preview" (
  echo [PREVIEW] Building and serving production build at http://127.0.0.1:4173/
  call npm run build
  if errorlevel 1 goto fail
  start "" http://127.0.0.1:4173/
  call npm run preview -- --host 127.0.0.1 --port 4173
  exit /b %errorlevel%
)

if /i "%MODE%"=="companion" (
  echo [COMPANION] Starting optional localhost Python companion on http://127.0.0.1:8765/
  cd /d "%~dp0companion"
  python main.py
  pause
  exit /b %errorlevel%
)

echo [START] Starting Personal and Local Only Studio at http://127.0.0.1:5173/
echo Press Ctrl+C in this window to stop the server.
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:5173/"
call npm run dev -- --host 127.0.0.1 --port 5173
exit /b %errorlevel%

:fail
echo [ERROR] Command failed. Check output above.
pause
exit /b 1
