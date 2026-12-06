@echo off
rem DEVELOPPEMENT UNIQUEMENT : connexion automatique en administrateur, limitee a la boucle locale.
rem Ne jamais utiliser sur un poste qui contient de vraies donnees.
cd /d "%~dp0"
set ERP_DEV=1
set DEV_AUTOLOGIN=admin@ecole.local
if "%PORT%"=="" set PORT=4100
echo [DEV] ERP Scolaire : http://localhost:%PORT%  (connexion automatique)
node src\server.js
