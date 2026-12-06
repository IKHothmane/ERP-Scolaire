// Restauration : npm run restore -- <fichier.sqlite | fichier.sqlite.enc | nom-de-sauvegarde>
// ARRÊTER LE SERVEUR AVANT. L'état actuel est d'abord copié dans data/backups/avant-restauration-*.sqlite.
// Une copie chiffrée (.enc) exige la variable BACKUP_PASSPHRASE.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performRestore } from '../src/backup-core.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.ERP_DATA_DIR || path.join(root, 'data');
const target = process.env.ERP_DB || path.join(dataDir, 'erp.sqlite');
const arg = process.argv[2];
if (!arg) { console.error('Usage : npm run restore -- <fichier.sqlite | fichier.sqlite.enc | backup-....sqlite>'); process.exit(1); }
const src = fs.existsSync(arg) ? path.resolve(arg) : path.join(dataDir, 'backups', path.basename(arg));
if (!fs.existsSync(src)) { console.error('Sauvegarde introuvable :', src); process.exit(1); }

try {
  const { kept } = performRestore({ src, dataDir, target, passphrase: process.env.BACKUP_PASSPHRASE });
  if (kept) console.log('État actuel conservé dans', kept);
  console.log('Restauration terminée depuis', src, '— relancez le serveur.');
} catch (e) { console.error('Refusé :', e.message); process.exit(1); }
