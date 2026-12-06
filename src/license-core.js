// Cryptographie de la licence (sans accès base : utilisable par les outils de l'éditeur et les tests).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUB_FILE = path.join(here, 'license-public.pem');
const PREFIX = 'ERPL1.';

/** Clé publique : fichier src/license-public.pem (générée par scripts/license-keygen.js). Surcharge par variable uniquement en test. */
export function publicKey() {
  if (process.env.NODE_ENV === 'test' && process.env.ERP_LICENSE_PUBKEY) return process.env.ERP_LICENSE_PUBKEY;
  return fs.existsSync(PUB_FILE) ? fs.readFileSync(PUB_FILE, 'utf8') : null;
}

/** Mode : ERP_LICENSE=enforce|off ; par défaut « enforce » seulement si une clé publique est embarquée (build commercial). */
export function licenseMode() {
  const v = String(process.env.ERP_LICENSE || '').toLowerCase();
  if (v === 'enforce' || v === 'off') return v;
  return publicKey() ? 'enforce' : 'off';
}

export const canonical = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))));

/** Signe une charge utile (outil de l'éditeur : scripts/license-issue.js). */
export function signLicense(payload, privatePem) {
  const body = canonical(payload);
  const signature = crypto.sign(null, Buffer.from(body), crypto.createPrivateKey(privatePem)).toString('base64url');
  return PREFIX + Buffer.from(JSON.stringify({ payload: JSON.parse(body), signature })).toString('base64url');
}

/** Vérifie une licence (texte « ERPL1.… »). Retourne { ok, payload } ou { ok:false, error }. */
export function verifyLicense(text, pubPem = publicKey()) {
  try {
    if (!pubPem) return { ok: false, error: 'Aucune clé publique embarquée dans ce logiciel' };
    const t = String(text || '').trim();
    if (!t.startsWith(PREFIX)) return { ok: false, error: 'Format de licence inconnu' };
    const { payload, signature } = JSON.parse(Buffer.from(t.slice(PREFIX.length), 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object' || !signature) return { ok: false, error: 'Licence illisible' };
    const good = crypto.verify(null, Buffer.from(canonical(payload)), crypto.createPublicKey(pubPem), Buffer.from(signature, 'base64url'));
    if (!good) return { ok: false, error: 'Signature invalide : licence altérée ou non émise par l\'éditeur' };
    if (!payload.customer || !payload.license_id) return { ok: false, error: 'Licence incomplète' };
    return { ok: true, payload };
  } catch { return { ok: false, error: 'Licence illisible' }; }
}

