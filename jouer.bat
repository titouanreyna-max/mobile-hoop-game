@echo off
setlocal
title Hoop Rush
cd /d "%~dp0"
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:8083"
where py >nul 2>nul
if errorlevel 1 (
    python -m http.server 8083 --bind 127.0.0.1
) else (
    py -m http.server 8083 --bind 127.0.0.1
)
pause
