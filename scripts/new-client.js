// Prépare l'installation indépendante d'un établissement : base vide, dossier de données et lanceur propres.
// Usage : node scripts/new-client.js --name "Ecole X" [--port 4300]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const name = String(args.name || '').trim();
const port = Number(args.port) || 4300;
if (!name) { console.error('Usage : node scripts/new-client.js --name "Nom de l\'établissement" [--port 4300]'); process.exit(1); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const code = `ETB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
const dir = path.join(root, 'clients', code);
fs.mkdirSync(path.join(dir, 'data'), { recursive: true });
fs.writeFileSync(path.join(dir, 'etablissement.json'), JSON.stringify({ code, name, port, created_at: new Date().toISOString() }, null, 2));
fs.writeFileSync(path.join(dir, 'start.cmd'), ['@echo off', 'cd /d "%~dp0..\\.."', 'set ERP_MODE=production', 'set ERP_DEMO=', 'set ERP_DEV=', 'set ERP_DB=',
  `set ERP_DATA_DIR=%~dp0data`, `set ERP_ESTABLISHMENT_CODE=${code}`, `set PORT=${port}`, 'node src\\server.js', ''].join('\r\n'));
console.log(`Établissement ${name} : code ${code}\nLancer : clients\\${code}\\start.cmd puis http://localhost:${port} (assistant d'installation).\nLicence permanente sans limite d'élèves : npm run license:issue (sans --max-students).`);
