import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const PORT = 4111;
const BASE = `http://127.0.0.1:${PORT}/api`;
const PW = 'Demo@2026!';
let srv, dir;

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-test-'));
  srv = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: String(PORT), ERP_DATA_DIR: dir, ERP_DB: path.join(dir, 't.sqlite'), DEV_AUTOLOGIN: '' }, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { try { await fetch(BASE + '/me'); return; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  throw new Error('server did not start');
});
after(() => { srv?.kill(); });

async function login(email) {
  const r = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PW }) });
  assert.equal(r.status, 200, `login ${email}`);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  const call = async (p, o = {}) => { const res = await fetch(BASE + p, { method: o.method || 'GET', headers: { cookie, ...(o.body ? { 'Content-Type': 'application/json' } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: res.status, json: await res.json().catch(() => null) }; };
  return call;
}

test('login: mauvais mot de passe refusé, API protégée sans session', async () => {
  const bad = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'admin@ecole.local', password: 'x' }) });
  assert.equal(bad.status, 401);
  assert.equal((await fetch(BASE + '/students')).status, 401);
});

test('admin voit 200 élèves, 150 parents, 20 enseignants', async () => {
  const a = await login('admin@ecole.local');
  const d = (await a('/dashboard')).json;
  assert.deepEqual([d.counts.students, d.counts.parents, d.counts.teachers, d.counts.staff], [200, 150, 20, 5]);
});

test('parent ne voit que ses enfants, pas les finances des autres ni les parents', async () => {
  const p = await login('parent1@exemple.ma');
  const kids = (await p('/students')).json;
  assert.ok(kids.length >= 1 && kids.length <= 4);
  const all = (await login('admin@ecole.local').then((a) => a('/students'))).json;
  const other = all.find((s) => !kids.some((k) => k.id === s.id));
  assert.equal((await p(`/students/${other.id}/full`)).status, 403);
  assert.equal((await p(`/bulletin/${other.id}?semester=1`)).status, 403);
  assert.equal((await p('/parents')).status, 403);
  const inv = (await p('/invoices')).json;
  assert.ok(inv.every((i) => kids.some((k) => k.id === i.student_id)));
  assert.equal((await p('/users')).status, 403);
});

test('enseignant ne note que ses matières', async () => {
  const admin = await login('admin@ecole.local');
  const teachers = (await admin('/teachers')).json;
  const t = teachers[0];
  const tc = await login(t.email);
  const classes = (await tc('/classes')).json;
  assert.ok(classes.length > 0);
  const cs = (await tc(`/classes/${classes[0].id}/subjects`)).json;
  const mine = cs.find((s) => s.teacher_id === t.id);
  const notMine = cs.find((s) => s.teacher_id !== t.id);
  const ok = await tc('/assessments', { method: 'POST', body: { class_id: classes[0].id, subject_id: mine.subject_id, semester: 1, title: 'Test', max_score: 20, weight: 1 } });
  assert.equal(ok.status, 201);
  const ko = await tc('/assessments', { method: 'POST', body: { class_id: classes[0].id, subject_id: notMine.subject_id, semester: 1, title: 'Test', max_score: 20, weight: 1 } });
  assert.equal(ko.status, 403);
  // note supérieure au barème refusée
  const g = (await tc(`/assessments/${ok.json.id}/grades`)).json.grades;
  const bad = await tc(`/assessments/${ok.json.id}/grades`, { method: 'PUT', body: [{ student_id: g[0].student_id, value: 25 }] });
  assert.equal(bad.status, 400);
  assert.equal((await tc('/finance/summary')).status, 403);
});

test('bulletin : moyenne pondérée par coefficients, rang cohérent', async () => {
  const a = await login('admin@ecole.local');
  const cls = (await a('/classes')).json[0];
  const res = (await a(`/results/${cls.id}?semester=1`)).json;
  const st = res.students.find((s) => s.general != null);
  let num = 0, den = 0;
  for (const sub of res.subjects) { const v = st.avgs[sub.subject_id]; if (v != null) { num += v * sub.coef; den += sub.coef; } }
  assert.ok(Math.abs(num / den - st.general) < 0.02);
  const ranks = res.students.filter((s) => s.rank).map((s) => s.rank);
  assert.equal(Math.min(...ranks), 1);
  const b = (await a(`/bulletin/${st.id}?semester=1`)).json;
  assert.equal(b.general, st.general);
});

test('paiements : surpaiement refusé, solde mis à jour', async () => {
  const c = await login('comptable@ecole.local');
  const unpaid = (await c('/invoices?status=a_payer')).json[0];
  const tooMuch = await c(`/invoices/${unpaid.id}/payments`, { method: 'POST', body: { amount: unpaid.balance + 100, method: 'especes' } });
  assert.equal(tooMuch.status, 400);
  const part = await c(`/invoices/${unpaid.id}/payments`, { method: 'POST', body: { amount: 100, method: 'virement' } });
  assert.equal(part.status, 201);
  const after = (await c(`/invoices?student_id=${unpaid.student_id}`)).json.find((i) => i.id === unpaid.id);
  assert.equal(after.balance, unpaid.balance - 100);
  assert.equal((await c(`/invoices/${unpaid.id}/payments`, { method: 'POST', body: { amount: -5 } })).status, 400);
  assert.equal((await c('/students', { method: 'POST', body: { first_name: 'A', last_name: 'B' } })).status, 403);
});

test('emploi du temps : conflit enseignant refusé', async () => {
  const a = await login('admin@ecole.local');
  const slot = (await a('/timetable-view')).json[0];
  const other = (await a('/classes')).json.find((c) => c.id !== slot.class_id);
  const r = await a('/timetable', { method: 'POST', body: { class_id: other.id, subject_id: slot.subject_id, teacher_id: slot.teacher_id, day: slot.day, start_time: slot.start_time, end_time: slot.end_time } });
  assert.equal(r.status, 400);
});

test('absences : appel enregistré puis relu', async () => {
  const s = await login('secretaire@ecole.local');
  const cls = (await s('/classes')).json[0];
  const studs = (await s(`/classes/${cls.id}/students`)).json;
  const r = await s('/attendance/bulk', { method: 'POST', body: { class_id: cls.id, date: '2026-12-01', records: [{ student_id: studs[0].id, kind: 'absence', justified: true }, { student_id: studs[1].id, kind: 'retard', minutes: 10 }] } });
  assert.equal(r.status, 200);
  const rows = (await s(`/attendance?class_id=${cls.id}&date=2026-12-01`)).json;
  assert.equal(rows.length, 2);
  const bad = await s('/attendance/bulk', { method: 'POST', body: { class_id: cls.id, date: 'pas-une-date', records: [] } });
  assert.equal(bad.status, 400);
});
