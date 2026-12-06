// Briques de sauvegarde/restauration SANS accès à la base ouverte (utilisables avant son ouverture).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

/* ---------- chiffrement des copies hors site (AES-256-GCM, clé dérivée par scrypt) ---------- */
const MAGIC = Buffer.from('ERPB1');
export function encryptFile(src, dest, passphrase) {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase, salt, 32);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([c.update(fs.readFileSync(src)), c.final()]);
  fs.writeFileSync(dest, Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), enc]));
}
export function decryptFile(src, dest, passphrase) {
  const b = fs.readFileSync(src);
  if (!b.subarray(0, 5).equals(MAGIC)) throw new Error('Fichier chiffré invalide');
  const salt = b.subarray(5, 21), iv = b.subarray(21, 33), tag = b.subarray(33, 49);
  const d = crypto.createDecipheriv('aes-256-gcm', crypto.scryptSync(passphrase, salt, 32), iv);
  d.setAuthTag(tag);
  try { fs.writeFileSync(dest, Buffer.concat([d.update(b.subarray(49)), d.final()])); } catch { throw new Error('Mot de passe de sauvegarde incorrect ou fichier altéré'); }
}

/** Vérifie qu'un fichier SQLite est une base ERP saine. Lève une erreur sinon. */
export function verifyDatabaseFile(file) {
  const chk = new DatabaseSync(file, { readOnly: true });
  try {
    const ok = Object.values(chk.prepare('PRAGMA integrity_check').get())[0];
    const have = chk.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('school','students','users')").all();
    if (ok !== 'ok' || have.length < 3) throw new Error('fichier invalide ou corrompu');
  } finally { chk.close(); }
}

/**
 * Remplace la base `target` par la sauvegarde `src` (déchiffrée au besoin).
 * L'état courant est d'abord conservé dans <dataDir>/backups/avant-restauration-*.sqlite.
 * La base ne doit pas être ouverte par un autre processus (serveur arrêté).
 */
export function performRestore({ src, dataDir, target, passphrase }) {
  let file = src, tmp = null;
  if (src.endsWith('.enc')) {
    if (!passphrase) throw new Error('Cette sauvegarde est chiffrée : définissez BACKUP_PASSPHRASE');
    tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'erp-restore-')), 'dec.sqlite');
    decryptFile(src, tmp, passphrase);
    file = tmp;
  }
  try {
    verifyDatabaseFile(file);
    let kept = null;
    if (fs.existsSync(target)) {
      fs.mkdirSync(path.join(dataDir, 'backups'), { recursive: true });
      kept = path.join(dataDir, 'backups', `avant-restauration-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}.sqlite`);
      const cur = new DatabaseSync(target); // lecture via SQLite : inclut le journal WAL
      try { cur.exec(`VACUUM INTO '${kept.replace(/'/g, "''")}'`); } finally { cur.close(); }
    }
    for (const ext of ['-wal', '-shm']) fs.rmSync(target + ext, { force: true });
    fs.copyFileSync(file, target);
    return { kept };
  } finally { if (tmp) fs.rmSync(path.dirname(tmp), { recursive: true, force: true }); }
}

/* ---------- restauration demandée depuis l'interface : appliquée au prochain démarrage ---------- */
export const pendingFile = (dataDir) => path.join(dataDir, 'restore-pending.json');
export function applyPendingRestore(dataDir, target) {
  const f = pendingFile(dataDir);
  if (!fs.existsSync(f)) return null;
  let req;
  try { req = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { fs.rmSync(f, { force: true }); return null; }
  fs.rmSync(f, { force: true });                       // une seule tentative : jamais de boucle de redémarrage
  const src = path.join(dataDir, 'backups', path.basename(String(req.file || '')));
  if (!/^backup-[\w-]+\.sqlite(\.enc)?$/.test(path.basename(src)) || !fs.existsSync(src)) { console.error('Restauration demandée ignorée : fichier introuvable', src); return null; }
  try {
    const r = performRestore({ src, dataDir, target, passphrase: process.env.BACKUP_PASSPHRASE });
    console.log(`Restauration appliquée depuis ${path.basename(src)} (état précédent : ${r.kept ? path.basename(r.kept) : 'aucun'})`);
    return r;
  } catch (e) { console.error('Restauration refusée, base inchangée :', e.message); return null; }
}
