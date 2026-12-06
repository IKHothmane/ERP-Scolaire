@echo off
cd /d "%~dp0"
set DEV_AUTOLOGIN=admin@ecole.local
if "%PORT%"=="" set PORT=4100
echo ERP Scolaire : http://localhost:%PORT%  (connexion automatique, usage local)
node src\server.js
