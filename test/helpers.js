// Aides communes aux tests : serveur éphémère sur base temporaire (jamais la vraie), connexion, appels API.
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PW = 'Demo@2026!';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Démarre le serveur sur une base temporaire. seed=false : base vide (test de l'installation). */
export async function startServer({ port, seed = true, env = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-test-'));
  const full = { ...process.env, PORT: String(port), ERP_DATA_DIR: dir, ERP_DB: path.join(dir, 't.sqlite'), NO_AUTO_BACKUP: '1', ERP_DEV: '', DEV_AUTOLOGIN: '', ...env };
  if (seed) {
    const r = spawnSync(process.execPath, ['src/seed.js', '--reset'], { cwd: root, env: full, encoding: 'utf8' });
    assert.equal(r.status, 0, `seed a échoué : ${r.stderr}`);
  }
  const srv = spawn(process.execPath, ['src/server.js'], { cwd: root, env: full, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}/api`;
  let up = false;
  for (let i = 0; i < 160 && !up; i++) { try { await fetch(base + '/me'); up = true; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  if (!up) { srv.kill(); throw new Error('le serveur ne démarre pas'); }
  return {
    base, dir, port, env: full, proc: srv,
    async stop() {
      srv.kill();
      await new Promise((r) => setTimeout(r, 300));
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* fichier encore verrouillé sous Windows : sans importance */ }
    },
  };
}

function makeCall(base, cookie) {
  return async (p, o = {}) => {
    const res = await fetch(base + p, {
      method: o.method || 'GET',
      headers: { ...(cookie ? { cookie } : {}), ...(o.body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(o.headers || {}) },
      body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
    });
    const ct = res.headers.get('content-type') || '';
    return {
      status: res.status, ct, headers: res.headers,
      json: ct.includes('json') ? await res.json().catch(() => null) : null,
      buf: ct.includes('pdf') || ct.includes('octet') ? Buffer.from(await res.arrayBuffer()) : null,
    };
  };
}

export async function login(base, email, password = PW) {
  const r = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  assert.equal(r.status, 200, `connexion ${email} : HTTP ${r.status}`);
  const setCookie = r.headers.get('set-cookie');
  const call = makeCall(base, setCookie.split(';')[0]);
  call.setCookie = setCookie;
  return call;
}

/** Appels sans session. */
export const anon = (base) => makeCall(base, null);
