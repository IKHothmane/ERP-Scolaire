// Migration d'une base de la version précédente (fixture v1 : base générée par le code du commit 3991dd2).
// Garantit : aucune perte de donnée, sauvegarde préalable, compatibilité ascendante.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { spawn } from 'node:child_process';
import { root, login } from './helpers.js';

const FIXTURE = path.join(root, 'test', 'fixtures', 'v1.sqlite');
const counts = (dbFile) => {
  const d = new DatabaseSync(dbFile, { readOnly: true });
  const out = {};
  for (const { name } of d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()) out[name] = d.prepare(`SELECT COUNT(*) c FROM "${name}"`).get().c;
  const maxInv = d.prepare("SELECT MAX(number) n FROM invoices").get().n;
  d.close();
  return { out, maxInv };
};

async function startOn(dir, port, env = {}) {
  const e = { ...process.env, PORT: String(port), ERP_DATA_DIR: dir, ERP_DB: path.join(dir, 't.sqlite'), NO_AUTO_BACKUP: '1', ERP_DEV: '', DEV_AUTOLOGIN: '', ...env };
  const p = spawn(process.execPath, ['src/server.js'], { cwd: root, env: e, stdio: 'pipe' });
  let log = '';
  p.stdout.on('data', (c) => { log += c; }); p.stderr.on('data', (c) => { log += c; });
  const base = `http://127.0.0.1:${port}/api`;
  for (let i = 0; i < 200; i++) { try { await fetch(base + '/me'); return { p, base, log: () => log }; } catch { await new Promise((r) => setTimeout(r, 250)); } if (p.exitCode != null) break; }
  throw new Error('démarrage impossible : ' + log);
}

test('migration v1 → courante : aucune ligne perdue, sauvegarde préalable, enrollments créés, connexions inchangées', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-mig-'));
  fs.copyFileSync(FIXTURE, path.join(dir, 't.sqlite'));
  const before = counts(path.join(dir, 't.sqlite'));
  const { p, base } = await startOn(dir, 4140);
  try {
    const admin = await login(base, 'admin@ecole.local');            // mot de passe d'origine toujours valable
    const d = (await admin('/dashboard')).json;
    assert.equal(d.counts.students, 200);
    // sauvegarde automatique avant migration
    const bk = fs.readdirSync(path.join(dir, 'backups')).filter((f) => /avant-migration/.test(f));
    assert.ok(bk.length >= 1, 'sauvegarde « avant-migration » absente');
    const bkc = counts(path.join(dir, 'backups', bk[0]));
    assert.deepEqual(bkc.out, before.out, 'la sauvegarde contient exactement l\'état d\'avant');
  } finally { p.kill(); await new Promise((r) => setTimeout(r, 400)); }

  const after = counts(path.join(dir, 't.sqlite'));
  for (const [t, n] of Object.entries(before.out)) assert.ok(after.out[t] >= n, `table ${t} : ${after.out[t]} < ${n}`);
  assert.equal(after.out.enrollments, 200, 'une inscription par élève affecté à une classe');
  const db = new DatabaseSync(path.join(dir, 't.sqlite'), { readOnly: true });
  assert.ok(db.prepare('PRAGMA user_version').get().user_version >= 2);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM years WHERE current=1').get().c, 1);
  const mismatched = db.prepare(`SELECT COUNT(*) c FROM students s WHERE s.class_id IS NOT NULL AND NOT EXISTS
    (SELECT 1 FROM enrollments e JOIN classes c ON c.id=e.class_id WHERE e.student_id=s.id AND e.class_id=s.class_id AND e.year_id=c.year_id)`).get().c;
  assert.equal(mismatched, 0);
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('migration : relancer sur une base à jour ne fait rien (idempotence) et les numéros de facture continuent', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-mig2-'));
  fs.copyFileSync(FIXTURE, path.join(dir, 't.sqlite'));
  const maxBefore = counts(path.join(dir, 't.sqlite')).maxInv;
  let s = await startOn(dir, 4141);
  s.p.kill(); await new Promise((r) => setTimeout(r, 500));
  const once = counts(path.join(dir, 't.sqlite'));
  s = await startOn(dir, 4142);
  try {
    const twice = counts(path.join(dir, 't.sqlite'));
    assert.deepEqual(twice.out, once.out, 'deuxième démarrage : mêmes données');
    const backups = fs.readdirSync(path.join(dir, 'backups')).filter((f) => /avant-migration/.test(f));
    assert.equal(backups.length, 1, 'pas de nouvelle sauvegarde si rien à migrer');
    const admin = await login(s.base, 'admin@ecole.local');
    const sid = (await admin('/students?limit=1')).json[0].id;
    const id = (await admin('/invoices', { method: 'POST', body: { student_id: sid, label: 'Après migration', amount: 10, due_date: '2027-05-01' } })).json.id;
    const num = (await admin('/invoices?limit=5000')).json.find((i) => i.id === id).number;
    assert.ok(num > maxBefore, `${num} doit être > ${maxBefore}`);
  } finally { s.p.kill(); await new Promise((r) => setTimeout(r, 400)); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('migration : un échec de migration annule tout et laisse la base intacte', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-mig3-'));
  fs.copyFileSync(FIXTURE, path.join(dir, 't.sqlite'));
  const before = counts(path.join(dir, 't.sqlite'));
  const p = spawn(process.execPath, ['src/server.js'], { cwd: root, stdio: 'pipe',
    env: { ...process.env, PORT: '4143', ERP_DATA_DIR: dir, ERP_DB: path.join(dir, 't.sqlite'), NO_AUTO_BACKUP: '1', ERP_TEST_FAIL_MIGRATION: '1', NODE_ENV: 'test' } });
  let log = ''; p.stderr.on('data', (c) => { log += c; }); p.stdout.on('data', (c) => { log += c; });
  const code = await new Promise((r) => p.on('exit', r));
  assert.notEqual(code, 0, 'le serveur refuse de démarrer');
  assert.match(log, /migration/i);
  const after = counts(path.join(dir, 't.sqlite'));
  assert.deepEqual(after.out, before.out);
  const db = new DatabaseSync(path.join(dir, 't.sqlite'), { readOnly: true });
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, 0, 'version inchangée');
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
