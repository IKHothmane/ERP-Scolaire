@echo off
rem DEMONSTRATION COMMERCIALE : donnees fictives dans data-demo, aucun envoi externe.
cd /d "%~dp0"
set ERP_MODE=demo
if "%PORT%"=="" set PORT=4200
echo [DEMO] http://localhost:%PORT%
:run
node src\server.js
if %errorlevel%==75 goto run
