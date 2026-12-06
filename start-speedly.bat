@echo off
title Speedly Launcher
cd /d "%~dp0"

echo Starting Speedly Backend Node...
start "Speedly Backend" cmd /k "node backend\server.mjs"

echo Starting Speedly Website...
start "Speedly Frontend" cmd /k "npx.cmd vite preview --port 4173 --host localhost"

timeout /t 3 /nobreak >nul
start http://localhost:4173

echo.
echo Speedly is now open in your browser at http://localhost:4173
echo Keep the two black terminal windows open while using Speedly.
pause
