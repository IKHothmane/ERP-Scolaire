// Régressions de sécurité et d'installation (AUDIT.md : S-01 … S-10).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer, login, anon, PW } from './helpers.js';

const rawGet = (port, urlPath, headers) => new Promise((resolve, reject) => {
  const q = http.request({ host: '127.0.0.1', port, path: urlPath, headers }, (x) => { let b = ''; x.on('data', (c) => (b += c)); x.on('end', () => resolve({ status: x.statusCode, body: b })); });
  q.on('error', reject); q.end();
});

/* ---------- configuration par défaut : plus de connexion automatique ---------- */
test('S-01 : configuration par défaut = connexion obligatoire (plus d\'admin automatique)', async () => {
  const S = await startServer({ port: 4120, env: { DEV_AUTOLOGIN: undefined, REQUIRE_LOGIN: undefined } });
  try {
    const a = anon(S.base);
    assert.equal((await a('/me')).status, 401);
    assert.equal((await a('/students')).status, 401);
    assert.equal((await a('/backups', { method: 'POST' })).status, 401);
  } finally { await S.stop(); }
});

test('S-01b : l\'auto-connexion de développement exige ERP_DEV=1 explicite et reste limitée à la boucle locale', async () => {
  const S = await startServer({ port: 4121, env: { ERP_DEV: '1' } });
  try {
    assert.equal((await anon(S.base)('/me')).status, 200);
    // même en mode dev, un hôte étranger est refusé (voir S-02)
    assert.equal((await rawGet(S.port, '/api/me', { Host: 'evil.example:4121' })).status, 403);
  } finally { await S.stop(); }
});

/* ---------- Host / Origin ---------- */
let S, admin;
before(async () => { S = await startServer({ port: 4122 }); admin = await login(S.base, 'admin@ecole.local'); });
after(async () => { await S?.stop(); });

test('S-02 : hôte inconnu refusé (anti DNS-rebinding), localhost accepté, ALLOWED_HOSTS respecté', async () => {
  assert.equal((await rawGet(4122, '/api/me', { Host: 'evil.example:4122' })).status, 403);
  assert.equal((await rawGet(4122, '/api/me', { Host: 'localhost:4122' })).status, 401);
  assert.equal((await rawGet(4122, '/api/me', { Host: '127.0.0.1:4122' })).status, 401);
  const S2 = await startServer({ port: 4123, env: { ALLOWED_HOSTS: 'ecole.example' } });
  try {
    assert.equal((await rawGet(4123, '/api/me', { Host: 'ecole.example' })).status, 401);
    assert.equal((await rawGet(4123, '/api/me', { Host: 'autre.example' })).status, 403);
  } finally { await S2.stop(); }
});

test('S-02b : écriture avec Origin étranger refusée même avec une session valide ; même origine acceptée', async () => {
  const bad = await admin('/announcements', { method: 'POST', headers: { Origin: 'https://evil.example' }, body: { title: 'x' } });
  assert.equal(bad.status, 403);
  const bad2 = await admin('/announcements', { method: 'POST', headers: { 'Sec-Fetch-Site': 'cross-site' }, body: { title: 'x' } });
  assert.equal(bad2.status, 403);
  const ok = await admin('/announcements', { method: 'POST', headers: { Origin: 'http://127.0.0.1:4122' }, body: { title: 'Test origine', audience: 'tous' } });
  assert.equal(ok.status, 201);
});

test('S-05 : cookie de session HttpOnly + SameSite=Strict ; Secure quand ERP_HTTPS=1', async () => {
  assert.match(admin.setCookie, /HttpOnly/);
  assert.match(admin.setCookie, /SameSite=Strict/);
  const S2 = await startServer({ port: 4124, env: { ERP_HTTPS: '1' } });
  try {
    const c = await login(S2.base, 'admin@ecole.local');
    assert.match(c.setCookie, /Secure/);
    const r = await fetch(S2.base + '/me');
    assert.match(r.headers.get('strict-transport-security') || '', /max-age/);
  } finally { await S2.stop(); }
});

/* ---------- mots de passe et sessions ---------- */
test('S-07 : mots de passe faibles refusés (longueur 10, liste de mots courants)', async () => {
  const mk = (password) => admin('/users', { method: 'POST', body: { email: `w${Math.random().toString(36).slice(2, 8)}@x.ma`, name: 'W', role: 'secretaire', password } });
  assert.equal((await mk('12345678')).status, 400);
  assert.equal((await mk('1234567890')).status, 400);
  assert.equal((await mk('motdepasse1')).status, 400);
  assert.equal((await mk('Xk9#mPq2vL')).status, 201);
});

test('S-06 : changer son mot de passe ferme les AUTRES sessions', async () => {
  const s2 = await login(S.base, 'secretaire@ecole.local');
  const s3 = await login(S.base, 'secretaire@ecole.local');
  const r = await s2('/me/password', { method: 'POST', body: { current: PW, next: 'Nouveau#Mdp2026' } });
  assert.equal(r.status, 200);
  assert.equal((await s3('/me')).status, 401, 'l\'ancienne session doit être fermée');
  assert.equal((await s2('/me')).status, 200, 'la session courante reste ouverte');
  assert.equal((await s2('/me/password', { method: 'POST', body: { current: 'Nouveau#Mdp2026', next: '12345678' } })).status, 400);
});

test('S-08 : limitation des essais par IP (comptes différents) et par compte', async () => {
  const S2 = await startServer({ port: 4125 });
  try {
    const a = anon(S2.base);
    let blocked = 0;
    for (let i = 0; i < 45; i++) { const r = await a('/auth/login', { method: 'POST', body: { email: `x${i}@y.ma`, password: 'mauvais' } }); if (r.status === 429) blocked++; }
    assert.ok(blocked > 0, 'au moins un blocage par IP attendu');
    // une connexion réussie reste impossible tant que l'IP est bloquée : message clair
    const r = await a('/auth/login', { method: 'POST', body: { email: 'admin@ecole.local', password: PW } });
    assert.equal(r.status, 429);
  } finally { await S2.stop(); }
});

/* ---------- données personnelles et GPS ---------- */
test('S-09 : un enseignant ne reçoit ni CIN ni téléphone ni e-mail de ses collègues', async () => {
  const users = (await admin('/users')).json;
  const tu = users.find((u) => u.role === 'enseignant');
  const t = await login(S.base, tu.email);
  const list = (await t('/teachers')).json;
  assert.ok(list.length > 5);
  for (const x of list) assert.deepEqual(Object.keys(x).sort(), ['first_name', 'id', 'last_name', 'subject_id']);
  assert.ok('cin' in (await admin('/teachers')).json[0]);
});

test('S-10 : jeton GPS stocké haché, cadence limitée', async () => {
  const v = (await admin('/vehicles')).json[0];
  const tok = (await admin(`/vehicles/${v.id}/gps-token`, { method: 'POST' })).json.token;
  const stored = new DatabaseSync(path.join(S.dir, 't.sqlite'), { readOnly: true }).prepare('SELECT gps_token FROM vehicles WHERE id=?').get(v.id).gps_token;
  assert.notEqual(stored, tok, 'le jeton ne doit pas être stocké en clair');
  const ping = (extra = {}) => fetch(S.base + '/gps/ping', { method: 'POST', headers: { 'content-type': 'application/json', 'x-gps-token': tok }, body: JSON.stringify({ lat: 33.5, lng: -7.6, ...extra }) });
  assert.equal((await ping()).status, 200);
  assert.equal((await ping()).status, 429, 'deuxième envoi immédiat refusé');
});

/* ---------- installation : base vide ---------- */
test('S-03/S-04 : base vide = assistant d\'installation, aucune donnée ni compte de démonstration', async () => {
  const S2 = await startServer({ port: 4126, seed: false });
  try {
    const a = anon(S2.base);
    assert.deepEqual((await a('/setup/status')).json, { needed: true });
    assert.equal((await a('/auth/login', { method: 'POST', body: { email: 'admin@ecole.local', password: PW } })).status, 401);
    const body = { school_name: 'École Test', city: 'Rabat', year_label: '2026-2027', year_start: '2026-09-01', year_end: '2027-06-30', admin_name: 'Directrice', admin_email: 'Admin@Test.ma', admin_password: 'Un-bon-mot-de-passe-42' };
    assert.equal((await a('/setup', { method: 'POST', body: { ...body, admin_password: 'court' } })).status, 400);
    const r = await a('/setup', { method: 'POST', body });
    assert.equal(r.status, 201);
    assert.match(r.headers.get('set-cookie') || '', /erp_session=/);
    assert.deepEqual((await a('/setup/status')).json, { needed: false });
    assert.equal((await a('/setup', { method: 'POST', body })).status, 409, 'l\'installation ne peut pas être rejouée');
    const c = await login(S2.base, 'admin@test.ma', 'Un-bon-mot-de-passe-42');
    const d = (await c('/dashboard')).json;
    assert.equal(d.counts.students, 0);
    assert.equal((await c('/school')).json.name, 'École Test');
    assert.equal((await c('/years')).json.length, 1);
    assert.equal((await c('/users')).json.length, 1, 'un seul compte : celui de l\'administrateur');
  } finally { await S2.stop(); }
});

test('S-03b : le serveur ne charge plus la démonstration tout seul (sauf ERP_DEMO=1)', async () => {
  const S2 = await startServer({ port: 4127, seed: false, env: { ERP_DEMO: '1' } });
  try {
    assert.equal((await login(S2.base, 'admin@ecole.local')).setCookie.includes('erp_session'), true);
  } finally { await S2.stop(); }
});

void fs;
