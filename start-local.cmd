@echo off
rem Lanceur local (poste de l'école). Connexion obligatoire : aucun accès automatique.
rem Le serveur s'arrête avec le code 75 après une restauration demandée depuis l'interface : on le relance.
cd /d "%~dp0"
if "%PORT%"=="" set PORT=4100
echo ERP Scolaire : http://localhost:%PORT%
:run
node src\server.js
if %errorlevel%==75 (
  echo Restauration appliquee, redemarrage...
  goto run
)
