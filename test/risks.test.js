import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer, login } from './helpers.js';

let S, admin, db;
before(async () => {
  S = await startServer({ port: 4137 });
  admin = await login(S.base, 'admin@ecole.local');
  db = new DatabaseSync(path.join(S.dir, 't.sqlite'));
});
after(async () => { db?.close(); await S?.stop(); });
const count = (sql) => db.prepare(sql).get().n;

test('paiement annulé en entier si son écriture comptable échoue', async () => {
  const inv = (await admin('/invoices?limit=5000')).json.find((i) => i.balance > 10 && !i.cancelled && !i.draft);
  const before = count('SELECT COUNT(*) n FROM payments');
  db.exec("CREATE TRIGGER t_fail BEFORE INSERT ON entries BEGIN SELECT RAISE(ABORT,'panne'); END");
  const r = await admin(`/invoices/${inv.id}/payments`, { method: 'POST', body: { amount: 5 } });
  db.exec('DROP TRIGGER t_fail');
  assert.ok(r.status >= 400);
  assert.equal(count('SELECT COUNT(*) n FROM payments'), before);
});

test('suppressions refusées quand un historique existe', async () => {
  for (const [path_, sql] of [
    ['teachers', 'SELECT teacher_id n FROM class_subjects WHERE teacher_id IS NOT NULL LIMIT 1'],
    ['parents', 'SELECT parent_id n FROM student_parents LIMIT 1'],
  ]) {
    const id = count(sql);
    assert.equal((await admin(`/${path_}/${id}`, { method: 'DELETE' })).status, 409, path_);
  }
  const fresh = (await admin('/parents', { method: 'POST', body: { first_name: 'Sans', last_name: 'Lien' } })).json.id;
  assert.equal((await admin(`/parents/${fresh}`, { method: 'DELETE' })).status, 200);
});

test('import : jamais d\'écrasement sans confirmation', async () => {
  const s = db.prepare('SELECT massar, last_name FROM students WHERE massar IS NOT NULL LIMIT 1').get();
  const name = () => db.prepare('SELECT last_name FROM students WHERE massar=?').get(s.massar).last_name;
  const legacy = await admin('/import/students', { method: 'POST', body: { csv: `Code Massar;Nom;Prenom\n${s.massar};Remplace;Test`, commit: true } });
  assert.equal(legacy.status, 200);
  assert.equal(name(), s.last_name);
  const body = { rows: [['m', 'n', 'p'], [s.massar, 'Remplace', 'Test']], mapping: { massar: 0, last_name: 1, first_name: 2 }, decisions: { 2: 'overwrite' } };
  const preview = await admin('/import/students', { method: 'POST', body });
  assert.ok(preview.json.rows[0].changes.some((c) => c.field === 'last_name' && c.file === 'Remplace'));
  assert.equal((await admin('/import/students', { method: 'POST', body: { ...body, commit: true } })).status, 409);
  assert.equal(name(), s.last_name);
  assert.equal((await admin('/import/students', { method: 'POST', body: { ...body, commit: true, confirm_overwrite: true } })).status, 200);
  assert.equal(name(), 'Remplace');
});
