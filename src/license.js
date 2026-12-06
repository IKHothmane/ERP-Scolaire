// Licence permanente hors ligne : un fichier signé (Ed25519) par l'éditeur, vérifié avec la clé publique embarquée.
// Aucun serveur de licence, aucun abonnement, aucune expiration : la licence vaut pour la version installée et celles
// couvertes par le contrat. Sans licence valide : période d'évaluation (30 jours), puis LECTURE SEULE — les données
// restent consultables et exportables, jamais retenues en otage.
//
// LIMITES ASSUMÉES : le code est exécuté chez le client ; un développeur motivé peut retirer cette vérification.
// Elle sert à encadrer l'usage honnête et à matérialiser le contrat, pas à être inviolable.
import { db } from './db.js';
import { getSetting, setSetting } from './settings.js';
import { licenseMode, verifyLicense, signLicense, canonical } from './license-core.js';

export { licenseMode, verifyLicense, signLicense, canonical };
export const TRIAL_DAYS_DEFAULT = 30;

const trialDays = () => (Number(process.env.ERP_TRIAL_DAYS) >= 0 && process.env.ERP_TRIAL_DAYS !== undefined && process.env.ERP_TRIAL_DAYS !== '' ? Number(process.env.ERP_TRIAL_DAYS) : TRIAL_DAYS_DEFAULT);

/** État courant : off | licensed | trial | unlicensed. `writable` = false → l'API refuse les écritures. */
export function licenseState() {
  const mode = licenseMode();
  if (mode === 'off') return { mode, status: 'off', writable: true };
  const stored = getSetting('license');
  if (stored) {
    const v = verifyLicense(stored);
    if (v.ok) return { mode, status: 'licensed', writable: true, license: v.payload, max_students: Number(v.payload.max_students) || 0 };
  }
  let started = getSetting('trial_started');
  if (!started) { started = new Date().toISOString(); setSetting('trial_started', started); }
  const left = Math.ceil(trialDays() - (Date.now() - new Date(started).getTime()) / 86400000);
  if (left > 0) return { mode, status: 'trial', writable: true, days_left: left };
  return { mode, status: 'unlicensed', writable: false, days_left: 0 };
}

/** Enregistre une licence vérifiée. */
export function installLicense(text) {
  const v = verifyLicense(text);
  if (!v.ok) return v;
  setSetting('license', String(text).trim());
  return v;
}

export const studentLimitReached = () => {
  const s = licenseState();
  if (s.status !== 'licensed' || !s.max_students) return false;
  return db.prepare("SELECT COUNT(*) n FROM students WHERE status='inscrit'").get().n >= s.max_students;
};

const OPEN = [/^\/auth\//, /^\/license/, /^\/backups/, /^\/me\/password$/, /^\/setup/];
/** Intergiciel : en lecture seule (évaluation terminée sans licence), toute écriture est refusée (402), sauf licence, sauvegardes, session. */
export function licenseGate(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const s = licenseState();
  if (s.writable || OPEN.some((r) => r.test(req.path))) return next();
  res.status(402).json({ error: 'Période d\'évaluation terminée : le logiciel est en lecture seule. Saisissez votre licence (menu Licence) pour reprendre la saisie. Vos données restent consultables et sauvegardables.' });
}

/** Résumé sans détail contractuel (affiché à tout utilisateur connecté). */
export function licenseSummary(full = false) {
  const s = licenseState();
  const out = { mode: s.mode, status: s.status, writable: s.writable, days_left: s.days_left ?? null };
  if (full && s.license) out.license = s.license;
  return out;
}
