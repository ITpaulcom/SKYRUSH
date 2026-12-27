@echo off
chcp 65001 >nul
title Sky Duell - Duell-Relais einrichten
cd /d "%~dp0"
echo.
echo  Duell-Relais (Cloudflare TURN): Live-Duelle verbinden sich dann auch in strengen
echo  Mobilfunknetzen direkt - alle sehen sich ohne Verzoegerung. Kostenlos bis 1.000 GB im Monat.
echo.
node scripts\setup-relay.mjs
if errorlevel 1 (
  pause
  exit /b 1
)
echo Jetzt online stellen ...
call "%~dp0SKY-RUSH-DEPLOY.bat"
exit /b
