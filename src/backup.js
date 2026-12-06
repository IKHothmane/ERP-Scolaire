// Sauvegardes : création vérifiée, rotation par type, copie hors site (chiffrable), état.
// Aucune dépendance autre que db.js : utilisable au démarrage, avant les migrations.
import fs from 'node:fs';
import path from 'node:path';
import { db, dataDir } from './db.js';
import { encryptFile, decryptFile, verifyDatabaseFile } from './backup-core.js';

export { encryptFile, decryptFile, verifyDatabaseFile };

export const backupDir = path.join(dataDir, 'backups');
export const TAGS = ['auto', 'manuel', 'avant-migration'];
const NAME_RE = /^backup-[\w-]+\.sqlite$/;
export const isBackupName = (n) => NAME_RE.test(n);
const keepFor = (tag) => {
  const env = { auto: process.env.BACKUP_KEEP_AUTO, manuel: process.env.BACKUP_KEEP_MANUAL, 'avant-migration': process.env.BACKUP_KEEP_MIGRATION }[tag];
  return Number(env) > 0 ? Number(env) : { auto: 14, manuel: 30, 'avant-migration': 10 }[tag];
};
export const tagOf = (name) => TAGS.find((t) => name.endsWith(`-${t}.sqlite`)) || 'autre';

const stampNow = () => new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);

function settingGet(k) { try { return db.prepare('SELECT value FROM settings WHERE key=?').get(k)?.value ?? null; } catch { return null; } }
function settingSet(k, v) { try { db.prepare('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, String(v)); } catch { /* table settings pas encore créée (migration en cours) */ } }
export const copyDir = () => process.env.BACKUP_COPY_DIR || settingGet('backup_copy_dir') || '';

export function makeBackup(tag = 'auto') {
  if (!TAGS.includes(tag)) throw new Error('type de sauvegarde inconnu');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = stampNow();
  let file, n = 0;
  do { file = path.join(backupDir, `backup-${stamp}${n ? `-${n}` : ''}-${tag}.sqlite`); n++; } while (fs.existsSync(file));
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  try { verifyDatabaseFile(file); } catch (e) { fs.rmSync(file, { force: true }); throw new Error('Sauvegarde invalide : ' + e.message); }
  pruneBackups();
  copyOffsite(file);
  return file;
}

function copyOffsite(file) {
  const dir = copyDir();
  if (!dir) return;
  try {
    fs.mkdirSync(dir, { recursive: true });
    const pass = process.env.BACKUP_PASSPHRASE;
    const dest = path.join(dir, path.basename(file) + (pass ? '.enc' : ''));
    if (pass) encryptFile(file, dest, pass); else fs.copyFileSync(file, dest);
    settingSet('backup_copy_ok_at', new Date().toISOString());
    settingSet('backup_copy_error', '');
  } catch (e) { settingSet('backup_copy_error', `${new Date().toISOString()} ${e.message}`.slice(0, 300)); }
}

export function pruneBackups() {
  if (!fs.existsSync(backupDir)) return;
  const files = fs.readdirSync(backupDir).filter((f) => NAME_RE.test(f)).sort();
  for (const tag of TAGS) {
    const mine = files.filter((f) => tagOf(f) === tag);
    for (const f of mine.slice(0, Math.max(0, mine.length - keepFor(tag)))) fs.rmSync(path.join(backupDir, f), { force: true });
  }
}

export function listBackups() {
  if (!fs.existsSync(backupDir)) return [];
  return fs.readdirSync(backupDir).filter((f) => NAME_RE.test(f)).sort().reverse().map((f) => {
    const st = fs.statSync(path.join(backupDir, f));
    return { name: f, size: st.size, at: st.mtime.toISOString(), kind: tagOf(f) };
  });
}

/** État pour l'interface : alerte si la dernière sauvegarde a plus de 48 h ou si la copie hors site échoue. */
export function backupStatus() {
  const list = listBackups().filter((b) => b.kind !== 'avant-migration');
  const last = list[0] || null;
  const ageH = last ? (Date.now() - new Date(last.at).getTime()) / 3600e3 : null;
  const warnings = [];
  if (!last) warnings.push('Aucune sauvegarde n\'existe encore.');
  else if (ageH > 48) warnings.push(`La dernière sauvegarde date de ${Math.floor(ageH / 24)} jour(s).`);
  const dir = copyDir();
  if (!dir) warnings.push('Aucune copie hors site configurée : en cas de panne du disque, les sauvegardes seraient perdues avec la base.');
  const err = settingGet('backup_copy_error');
  if (dir && err) warnings.push(`Dernière copie hors site en échec : ${err}`);
  return { last, age_hours: ageH == null ? null : Math.round(ageH), copy_dir: dir || null, copy_encrypted: !!process.env.BACKUP_PASSPHRASE, last_copy_ok: settingGet('backup_copy_ok_at'), warnings };
}
