@echo off
title PSA Companion Local Server
cd /d "%~dp0"

echo ========================================================
echo         PSA Companion - Local Development Server
echo ========================================================
echo.
echo Starting local web server on port 8080...
echo Opening http://localhost:8080 in your default browser...
echo.

start "" "http://localhost:8080"

where python >nul 2>nul
if %ERRORLEVEL% equ 0 (
    python -m http.server 8080
    goto :eof
)

where py >nul 2>nul
if %ERRORLEVEL% equ 0 (
    py -m http.server 8080
    goto :eof
)

where npx >nul 2>nul
if %ERRORLEVEL% equ 0 (
    npx serve -p 8080 .
    goto :eof
)

echo [ERROR] Neither Python nor Node.js (npx) was found in your PATH.
echo Please install Python or Node.js to serve static ES modules locally.
pause
