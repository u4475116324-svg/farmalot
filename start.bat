@echo off
chcp 65001 >nul
title Farmalot - serwer gry
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Brakuje programu Node.js.
  echo Pobierz wersje LTS ze strony nodejs.org, zainstaluj i uruchom ten plik ponownie.
  start https://nodejs.org
  pause
  exit /b
)
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8080"
node serwer.js 8080
pause
