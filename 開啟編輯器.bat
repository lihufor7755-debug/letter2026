@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 信件編輯器 - 使用期間請不要關掉這個視窗
where node >nul 2>nul
if errorlevel 1 (
  echo 找不到 Node.js，請先安裝：https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules (
  echo 第一次使用，正在安裝需要的套件，請稍等幾分鐘...
  call npm install
)
echo.
echo 編輯器啟動中，瀏覽器會自動打開。
echo 如果沒有打開，請手動輸入網址：http://localhost:5173/editor.html
echo 使用期間請不要關掉這個視窗，關掉編輯器就會停止。
echo.
call npm run editor
pause
