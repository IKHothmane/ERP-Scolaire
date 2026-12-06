// ÉDITEUR UNIQUEMENT : génère la paire de clés de signature des licences.
// Usage : node scripts/license-keygen.js <dossier-SECRET-hors-dépôt>
// - la clé PRIVÉE est écrite dans <dossier>/license-private.pem (à conserver hors du dépôt, sauvegardée, jamais publiée) ;
// - la clé PUBLIQUE est écrite dans src/license-public.pem (à commiter : elle est embarquée dans le logiciel).
// Perdre la clé privée = impossible d'émettre de nouvelles licences ; la divulguer = n'importe qui peut en émettre.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2] && path.resolve(process.argv[2]);
if (!dir) { console.error('Usage : node scripts/license-keygen.js <dossier-secret-hors-dépôt>'); process.exit(1); }
if ((dir + path.sep).startsWith(root + path.sep)) { console.error('Refusé : la clé privée ne doit pas être stockée dans le dépôt du logiciel.'); process.exit(1); }
const pubFile = path.join(root, 'src', 'license-public.pem'), privFile = path.join(dir, 'license-private.pem');
if (fs.existsSync(pubFile) || fs.existsSync(privFile)) { console.error('Refusé : une clé existe déjà (la remplacer invaliderait toutes les licences émises).'); process.exit(1); }
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(privFile, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
fs.writeFileSync(pubFile, publicKey.export({ type: 'spki', format: 'pem' }));
console.log('Clé privée :', privFile, '\nClé publique :', pubFile, '\nSauvegardez la clé privée dans un endroit sûr.');
