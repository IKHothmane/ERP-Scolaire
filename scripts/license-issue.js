// ÉDITEUR UNIQUEMENT : émet une licence permanente pour un client.
// Usage : node scripts/license-issue.js --key <license-private.pem> --customer "Groupe Scolaire X" [--max-students 800] [--support-until 2027-12-31] [--edition standard]
import fs from 'node:fs';
import crypto from 'node:crypto';
import { signLicense } from '../src/license-core.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []));
if (!args.key || !args.customer) { console.error('Usage : node scripts/license-issue.js --key <fichier.pem> --customer "<client>" [--max-students N] [--support-until AAAA-MM-JJ] [--edition standard]'); process.exit(1); }
const payload = {
  license_id: 'L-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
  customer: String(args.customer),
  edition: args.edition || 'standard',
  max_students: Number(args['max-students']) || 0, // 0 = illimité
  issued_at: new Date().toISOString().slice(0, 10),
  ...(args['support-until'] ? { support_until: args['support-until'] } : {}),
};
console.log(signLicense(payload, fs.readFileSync(args.key, 'utf8')));
console.error('Licence', payload.license_id, 'émise pour', payload.customer);
