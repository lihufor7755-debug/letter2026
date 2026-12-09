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

netstat -ano | findstr /c:":5173" >nul
if not errorlevel 1 (
  echo.
  echo  Editor is already running. Opening browser...
  echo.
  start "" "http://localhost:5173/editor.html"
  timeout /t 3 >nul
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
echo  Editor stopped.
pause
