// Paramètres clé/valeur et séquences (numérotation sans trou ni réutilisation).
import { db } from './db.js';

export const getSetting = (k, def = null) => db.prepare('SELECT value FROM settings WHERE key=?').get(k)?.value ?? def;
export function setSetting(k, v) {
  if (v == null || v === '') db.prepare('DELETE FROM settings WHERE key=?').run(k);
  else db.prepare('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, String(v));
}

/** Prochain numéro d'une séquence. À appeler dans la même transaction que l'écriture qui l'utilise. */
export function nextSeq(name) {
  db.prepare('INSERT INTO sequences(name,value) VALUES (?,0) ON CONFLICT(name) DO NOTHING').run(name);
  db.prepare('UPDATE sequences SET value=value+1 WHERE name=?').run(name);
  return db.prepare('SELECT value FROM sequences WHERE name=?').get(name).value;
}
