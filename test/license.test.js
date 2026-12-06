// Licence permanente hors ligne (Ed25519) : évaluation, lecture seule, activation, falsification, limite d'élèves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, login, anon } from './helpers.js';
import { signLicense, verifyLicense } from '../src/license-core.js';

const pair = () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  return { pub: publicKey.export({ type: 'spki', format: 'pem' }), priv: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
};
const K = pair(), OTHER = pair();
const payload = (extra = {}) => ({ license_id: 'L-TEST0001', customer: 'École Test', edition: 'standard', max_students: 0, issued_at: '2026-12-01', ...extra });
const env = (extra = {}) => ({ NODE_ENV: 'test', ERP_LICENSE: 'enforce', ERP_LICENSE_PUBKEY: K.pub, ...extra });

test('L-00 : signature — valide, altérée, autre clé, format inconnu', () => {
  const lic = signLicense(payload(), K.priv);
  assert.equal(verifyLicense(lic, K.pub).ok, true);
  assert.equal(verifyLicense(lic, OTHER.pub).ok, false, 'clé publique différente');
  assert.equal(verifyLicense(signLicense(payload(), OTHER.priv), K.pub).ok, false, 'signée par une autre clé');
  // altération de la charge utile (ex. passer max_students de 100 à 0 = illimité)
  const parts = JSON.parse(Buffer.from(signLicense(payload({ max_students: 100 }), K.priv).slice(6), 'base64url').toString());
  parts.payload.max_students = 0;
  assert.equal(verifyLicense('ERPL1.' + Buffer.from(JSON.stringify(parts)).toString('base64url'), K.pub).ok, false, 'charge utile modifiée');
  assert.equal(verifyLicense('n-importe-quoi', K.pub).ok, false);
  assert.equal(verifyLicense('', K.pub).ok, false);
});

test('L-01 : sans clé embarquée ni ERP_LICENSE, aucune restriction (mode développement)', async () => {
  const S = await startServer({ port: 4160 });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    assert.equal((await a('/license')).json.status, 'off');
    assert.equal((await a('/announcements', { method: 'POST', body: { title: 'x', audience: 'tous' } })).status, 201);
  } finally { await S.stop(); }
});

test('L-02 : évaluation de 30 jours — écriture permise, jours restants affichés', async () => {
  const S = await startServer({ port: 4161, env: env() });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    const l = (await a('/license')).json;
    assert.equal(l.status, 'trial');
    assert.ok(l.days_left >= 29 && l.days_left <= 30);
    assert.equal((await a('/announcements', { method: 'POST', body: { title: 'x', audience: 'tous' } })).status, 201);
    assert.equal((await a('/dashboard')).json.license.status, 'trial');
  } finally { await S.stop(); }
});

test('L-03 : évaluation terminée = LECTURE SEULE (402), données et sauvegardes accessibles, activation par licence valide', async () => {
  const S = await startServer({ port: 4162, env: env({ ERP_TRIAL_DAYS: '0' }) });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    assert.equal((await a('/license')).json.status, 'unlicensed');
    const w = await a('/announcements', { method: 'POST', body: { title: 'x', audience: 'tous' } });
    assert.equal(w.status, 402);
    assert.match(w.json.error, /lecture seule/);
    assert.equal((await a('/students?limit=5')).status, 200, 'consultation toujours possible');
    assert.equal((await a('/backups', { method: 'POST' })).status, 201, 'sauvegarde toujours possible');
    assert.equal((await a('/backups')).status, 200);

    // refus : texte quelconque, licence d'un autre éditeur, licence altérée
    assert.equal((await a('/license', { method: 'PUT', body: { license: 'abc' } })).status, 400);
    assert.equal((await a('/license', { method: 'PUT', body: { license: signLicense(payload(), OTHER.priv) } })).status, 400);
    assert.equal((await a('/announcements', { method: 'POST', body: { title: 'x', audience: 'tous' } })).status, 402, 'toujours verrouillé');
    // un non-administrateur ne peut pas installer de licence
    const sec = await login(S.base, 'secretaire@ecole.local');
    assert.equal((await sec('/license', { method: 'PUT', body: { license: signLicense(payload(), K.priv) } })).status, 403);

    const ok = await a('/license', { method: 'PUT', body: { license: signLicense(payload(), K.priv) } });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.status, 'licensed');
    assert.equal(ok.json.license.customer, 'École Test');
    assert.equal((await a('/announcements', { method: 'POST', body: { title: 'x', audience: 'tous' } })).status, 201, 'écriture rétablie');
    // le secrétaire voit l'état mais pas les détails contractuels
    assert.equal((await sec('/license')).json.license, undefined);
    assert.equal(anon, anon);
  } finally { await S.stop(); }
});

test('L-04 : limite d\'élèves de la licence respectée à la création', async () => {
  const S = await startServer({ port: 4163, env: env({ ERP_TRIAL_DAYS: '0' }) });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    const n = (await a('/students?limit=5000')).json.filter((s) => s.status === 'inscrit').length;
    assert.ok(n > 10);
    assert.equal((await a('/license', { method: 'PUT', body: { license: signLicense(payload({ max_students: n }), K.priv) } })).status, 200);
    const r = await a('/students', { method: 'POST', body: { first_name: 'Nouveau', last_name: 'Élève', birth_date: '2015-01-01', gender: 'M' } });
    assert.equal(r.status, 402, JSON.stringify(r.json));
    assert.match(r.json.error, /Limite d'élèves/);
    assert.equal((await a('/license', { method: 'PUT', body: { license: signLicense(payload({ max_students: n + 5 }), K.priv) } })).status, 200);
    assert.equal((await a('/students', { method: 'POST', body: { first_name: 'Nouveau', last_name: 'Élève', birth_date: '2015-01-01', gender: 'M' } })).status, 201);
  } finally { await S.stop(); }
});
