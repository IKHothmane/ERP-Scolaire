// Restauration : npm run restore -- <fichier.sqlite|nom-de-sauvegarde>
// ARRÊTER LE SERVEUR AVANT. L'état actuel est d'abord copié dans data/backups/avant-restauration-*.sqlite.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.ERP_DATA_DIR || path.join(root, 'data');
const target = process.env.ERP_DB || path.join(dataDir, 'erp.sqlite');
const arg = process.argv[2];
if (!arg) { console.error('Usage : npm run restore -- <fichier.sqlite | backup-....sqlite>'); process.exit(1); }
const src = fs.existsSync(arg) ? path.resolve(arg) : path.join(dataDir, 'backups', path.basename(arg));
if (!fs.existsSync(src)) { console.error('Sauvegarde introuvable :', src); process.exit(1); }

const chk = new DatabaseSync(src, { readOnly: true });
try {
  const ok = chk.prepare('PRAGMA integrity_check').get();
  const school = chk.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('school','students','users')").all();
  if (Object.values(ok)[0] !== 'ok' || school.length < 3) throw new Error('fichier invalide ou corrompu');
} catch (e) { console.error('Refusé :', e.message); process.exit(1); } finally { chk.close(); }

if (fs.existsSync(target)) {
  fs.mkdirSync(path.join(dataDir, 'backups'), { recursive: true });
  const keep = path.join(dataDir, 'backups', `avant-restauration-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16)}.sqlite`);
  const cur = new DatabaseSync(target); // lecture via SQLite : inclut le journal WAL
  try { cur.exec(`VACUUM INTO '${keep.replace(/'/g, "''")}'`); } finally { cur.close(); }
  console.log('État actuel conservé dans', keep);
}
for (const ext of ['-wal', '-shm']) fs.rmSync(target + ext, { force: true });
fs.copyFileSync(src, target);
console.log('Restauration terminée depuis', src, '— relancez le serveur.');
