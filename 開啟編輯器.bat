@echo off
cd /d "%~dp0"
title letter2026 editor - keep this window open

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js not found.  Install it from https://nodejs.org  then run this again.
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo.
  echo  First run: installing packages, this takes a few minutes...
  echo.
  call npm install
)

rem Only treat it as "already running" if something is really LISTENING on port 5173.
netstat -ano | findstr "LISTENING" | findstr ":5173 " >nul
if not errorlevel 1 (
  echo.
  echo  The editor is already running in another window.
  echo  Opening it in your browser...
  echo.
  start "" "http://localhost:5173/editor.html"
  echo  You can close THIS window. Keep the other black window open.
  echo.
  pause
  exit /b 0
)

echo.
echo  Starting editor...  Browser opens automatically.
echo  If not, open:  http://localhost:5173/editor.html
echo.
echo  *** KEEP THIS WINDOW OPEN while you use the editor ***
echo.
call npm run editor
echo.
echo  --------------------------------------------------
echo  The editor stopped.  If you did not close it, there is an error above.
echo  Take a screenshot of this window and send it to me.
echo  --------------------------------------------------
pause
