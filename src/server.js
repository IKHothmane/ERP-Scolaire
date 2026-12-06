import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import { api } from './api.js';
import { seed } from './seed.js';
import { backfillAccounting } from './modules/accounting.js';
import { makeBackup, listBackups } from './modules/import_backup.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:");
  next();
});

app.use('/api', api);
app.use(express.static(path.join(root, 'public'), { extensions: ['html'] }));
app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(root, 'public', 'index.html')));

const port = Number(process.env.PORT) || 4100;
const host = process.env.HOST || '127.0.0.1';

if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
  console.log('Base vide : chargement des données de démonstration...');
  seed();
}

backfillAccounting();

// sauvegarde automatique : au démarrage si la dernière a plus de 24 h, puis toutes les 24 h
const autoBackup = () => { try { const last = listBackups()[0]; if (!last || Date.now() - new Date(last.at).getTime() > 23 * 3600e3) makeBackup('auto'); } catch (e) { console.error('Sauvegarde auto échouée :', e.message); } };
if (!process.env.NO_AUTO_BACKUP) { autoBackup(); setInterval(autoBackup, 3600e3).unref(); }

app.listen(port, host, (e) => {
  if (e) {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} déjà utilisé : l'application tourne probablement déjà sur http://localhost:${port}.` : `Démarrage impossible : ${e.message}`);
    process.exit(1);
  }
  console.log(`ERP scolaire : http://${host === '127.0.0.1' ? 'localhost' : host}:${port}`);
  if (!process.env.REQUIRE_LOGIN && (process.env.DEV_AUTOLOGIN ?? (host === '127.0.0.1' ? 'x' : ''))) console.log('⚠ Connexion désactivée (admin automatique) : usage local uniquement. REQUIRE_LOGIN=1 pour la réactiver.');
});
