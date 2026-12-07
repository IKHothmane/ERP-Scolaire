import express from 'express';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import { api } from './api.js';
import { seed } from './seed.js';
import { seedDemoExtras } from './modules/seed_demo.js';
import { backfillAccounting } from './modules/accounting.js';
import { makeBackup, listBackups } from './backup.js';
import { purgeExpiredSessions } from './auth.js';
import { processLibraryNotices } from './modules/library.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? true : (Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY));

const port = Number(process.env.PORT) || 4100;
const bindHost = process.env.HOST || '127.0.0.1';

/* ---------- hôtes autorisés (anti DNS-rebinding) ----------
   Autorisés : localhost, boucle locale, nom et adresses de cette machine, plus ALLOWED_HOSTS (liste séparée par des virgules). */
let hostCache = { at: 0, set: new Set() };
function allowedHosts() {
  if (Date.now() - hostCache.at < 30000) return hostCache.set;
  const set = new Set(['localhost', '127.0.0.1', '::1', os.hostname().toLowerCase()]);
  for (const list of Object.values(os.networkInterfaces())) for (const i of list || []) set.add(String(i.address).toLowerCase());
  for (const h of String(process.env.ALLOWED_HOSTS || '').split(',')) if (h.trim()) set.add(h.trim().toLowerCase());
  if (bindHost !== '0.0.0.0' && bindHost !== '::') set.add(bindHost.toLowerCase());
  hostCache = { at: Date.now(), set };
  return set;
}
export const hostnameOf = (hostHeader) => {
  const raw = String(hostHeader || '').toLowerCase();
  return raw.startsWith('[') ? raw.slice(1, raw.indexOf(']')) : raw.split(':')[0];
};

app.use((req, res, next) => {
  if (!allowedHosts().has(hostnameOf(req.headers.host))) {
    res.status(403);
    return req.path.startsWith('/api') ? res.json({ error: 'Hôte non autorisé. Ajoutez-le à ALLOWED_HOSTS.' }) : res.type('text').send('Hôte non autorisé.');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  if (process.env.ERP_HTTPS === '1') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
});

app.use('/api', api);
app.use(express.static(path.join(root, 'public'), { extensions: ['html'] }));
app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(root, 'public', 'index.html')));

/* ---------- base vide : assistant d'installation (jamais de démonstration automatique) ---------- */
if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
  if (process.env.ERP_DEMO === '1') { console.log('ERP_DEMO=1 : chargement des données de démonstration...'); seed(); seedDemoExtras(); }
  else console.log('Base vide : ouvrez l\'application dans le navigateur pour lancer l\'assistant d\'installation.');
}

backfillAccounting();
purgeExpiredSessions();
setInterval(purgeExpiredSessions, 3600e3).unref();
const libraryNotices = () => processLibraryNotices().catch((e) => console.error('Notifications bibliothèque :', e.message));
setInterval(libraryNotices, 5 * 60e3).unref();

// sauvegarde automatique : au démarrage si la dernière a plus de 24 h, puis contrôle toutes les heures
const autoBackup = () => {
  try {
    if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) return; // rien à sauvegarder avant l'installation
    const last = listBackups().find((b) => b.kind !== 'avant-migration');
    if (!last || Date.now() - new Date(last.at).getTime() > 23 * 3600e3) makeBackup('auto');
  } catch (e) { console.error('Sauvegarde auto échouée :', e.message); }
};
if (!process.env.NO_AUTO_BACKUP) { autoBackup(); setInterval(autoBackup, 3600e3).unref(); }

// Protect existing events on the application's SQLite connection.
db.exec(`
  CREATE TEMP TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON main.audit_log
  BEGIN SELECT RAISE(ABORT, 'Journal en lecture seule'); END;
  CREATE TEMP TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON main.audit_log
  BEGIN SELECT RAISE(ABORT, 'Journal en lecture seule'); END;
  CREATE TEMP TRIGGER IF NOT EXISTS audit_no_replace BEFORE INSERT ON main.audit_log
  WHEN EXISTS (SELECT 1 FROM audit_log WHERE id = NEW.id)
  BEGIN SELECT RAISE(ABORT, 'Événement existant'); END;
`);
app.listen(port, bindHost, (e) => {
  if (e) {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} déjà utilisé : l'application tourne probablement déjà sur http://localhost:${port}.` : `Démarrage impossible : ${e.message}`);
    process.exit(1);
  }
  console.log(`ERP scolaire : http://${bindHost === '127.0.0.1' ? 'localhost' : bindHost}:${port}`);
  if (process.env.ERP_DEV === '1') console.log('⚠ ERP_DEV=1 : connexion automatique en administrateur pour le développement local. NE JAMAIS utiliser chez un client.');
});
