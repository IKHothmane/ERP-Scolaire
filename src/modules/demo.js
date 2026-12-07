/* Routes réservées au mode démonstration : changement d'espace sans mot de passe et réinitialisation. */
import fs from 'node:fs';
import { db } from '../db.js';
import { audit, createSession, setSessionCookie } from '../auth.js';
import { err } from '../core.js';
import { DEMO, resetFlag } from '../mode.js';

const SPACES = ['admin', 'directeur', 'secretaire', 'comptable', 'caissier', 'surveillant', 'bibliothecaire', 'resp_transport', 'enseignant', 'parent', 'eleve'];
/** Un compte actif par espace. */
const accounts = () => SPACES.map((space) => db.prepare(`SELECT id, name, ? AS space FROM users WHERE active=1 AND COALESCE(profile,role)=? ORDER BY id LIMIT 1`).get(space, space)).filter(Boolean);
const local = (req) => process.env.ERP_DEMO_PUBLIC === '1' || ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

/** À enregistrer avant l'exigence de session. */
export function registerDemo(api) {
  api.get('/demo/info', (req, res) => res.json({ demo: DEMO, spaces: DEMO && local(req) ? accounts() : [] }));
  if (!DEMO) return;
  api.post('/demo/login', (req, res) => {
    const found = local(req) && accounts().find((a) => a.id === Number(req.body?.id));
    if (!found) return err(res, 403, 'Accès refusé');
    setSessionCookie(res, createSession(found.id, req.headers['user-agent']));
    res.json({ ok: true });
  });
  api.post('/demo/reset', (req, res) => {
    if (req.user?.role !== 'admin') return err(res, 403, 'Réservé à l’administrateur');
    if (req.body?.confirm !== 'REINITIALISER') return err(res, 400, 'Saisissez REINITIALISER pour confirmer');
    audit(req.user, 'demo-reset', 'school', 1);
    fs.writeFileSync(resetFlag, new Date().toISOString());
    res.json({ ok: true, restarting: true });
    // Code 75 : start-demo.cmd relance le serveur, qui recrée les données fictives.
    res.on('finish', () => setTimeout(() => process.exit(75), 300));
  });
}
