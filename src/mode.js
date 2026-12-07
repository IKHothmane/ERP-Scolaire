/* Mode DEMO (ERP_MODE=demo) ou PRODUCTION. Importé avant l'ouverture de la base : la démonstration a son propre
   dossier de données, n'envoie rien à l'extérieur et ne peut jamais ouvrir la base d'un établissement (et inversement). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEMO = process.env.ERP_MODE === 'demo';
const SECRETS = /^(TWILIO_|META_WA_|SMTP_)/;

if (DEMO) {
  process.env.ERP_DATA_DIR = process.env.ERP_DEMO_DIR || path.join(root, 'data-demo');
  delete process.env.ERP_DB;
  process.env.ERP_DEMO = '1';
  process.env.ERP_LICENSE = 'off';
  process.env.MSG_PROVIDER = 'outbox';
  process.env.ERP_DEV = '';
  for (const name of Object.keys(process.env)) if (SECRETS.test(name)) delete process.env[name];
}

const dir = process.env.ERP_DATA_DIR || path.join(root, 'data');
const marker = path.join(dir, '.demo');
export const resetFlag = path.join(dir, 'reset-demo');
fs.mkdirSync(dir, { recursive: true });

if (DEMO) {
  const database = path.join(dir, 'erp.sqlite');
  if (!fs.existsSync(marker)) {
    if (fs.existsSync(database)) throw new Error(`Mode démo refusé : ${dir} contient une base qui n'est pas une démonstration.`);
    fs.writeFileSync(marker, 'demonstration\n');
  }
  if (fs.existsSync(resetFlag)) {
    for (const file of [database, `${database}-wal`, `${database}-shm`]) fs.rmSync(file, { force: true });
    fs.rmSync(resetFlag, { force: true });
  }
} else if (fs.existsSync(marker)) {
  throw new Error(`${dir} contient des données de démonstration : lancez avec ERP_MODE=demo ou choisissez un autre dossier.`);
}
