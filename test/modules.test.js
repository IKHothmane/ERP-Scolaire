import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const PORT = 4112, BASE = `http://127.0.0.1:${PORT}/api`, PW = 'Demo@2026!';
let srv, dir;
before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-test2-'));
  srv = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: String(PORT), ERP_DATA_DIR: dir, ERP_DB: path.join(dir, 't.sqlite'), DEV_AUTOLOGIN: '', NO_AUTO_BACKUP: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { try { await fetch(BASE + '/me'); return; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  throw new Error('server did not start');
});
after(() => { srv?.kill(); });

async function login(email) {
  const r = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PW }) });
  assert.equal(r.status, 200, `login ${email}`);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  const call = async (p, o = {}) => {
    const res = await fetch(BASE + p, { method: o.method || 'GET', headers: { cookie, ...(o.body ? { 'Content-Type': 'application/json' } : {}), ...(o.headers || {}) }, body: o.body ? JSON.stringify(o.body) : undefined });
    const ct = res.headers.get('content-type') || '';
    return { status: res.status, ct, json: ct.includes('json') ? await res.json().catch(() => null) : null, buf: ct.includes('pdf') || ct.includes('octet') ? Buffer.from(await res.arrayBuffer()) : null };
  };
  return call;
}

test('comptabilité : écritures équilibrées, balance, dépense, résultat', async () => {
  const c = await login('comptable@ecole.local');
  const tb = (await c('/accounting/trial-balance')).json;
  assert.ok(tb.rows.length > 5);
  assert.equal(tb.totals.debit, tb.totals.credit);
  const before = (await c('/accounting/income-statement')).json;
  const acc = (await c('/accounts?q=6125')).json[0];
  const e = await c('/expenses', { method: 'POST', body: { label: 'Test eau', account_id: acc.id, amount: 1000, method: 'especes' } });
  assert.equal(e.status, 201);
  const after = (await c('/accounting/income-statement')).json;
  assert.equal(Math.round(before.resultat - after.resultat), 1000);
  const bad = await c('/accounting/entries', { method: 'POST', body: { label: 'x', lines: [{ account_id: acc.id, debit: 10 }, { account_id: acc.id, credit: 5 }] } });
  assert.equal(bad.status, 400);
  assert.equal((await login('parent1@exemple.ma').then((p) => p('/accounting/trial-balance'))).status, 403);
});

test('paiement => écriture caisse/banque créée automatiquement', async () => {
  const c = await login('comptable@ecole.local');
  const inv = (await c('/invoices?status=a_payer')).json[0];
  const n0 = (await c('/accounting/entries?journal=CA')).json.length;
  assert.equal((await c(`/invoices/${inv.id}/payments`, { method: 'POST', body: { amount: 50, method: 'especes' } })).status, 201);
  const n1 = (await c('/accounting/entries?journal=CA')).json;
  assert.equal(n1[0].total, 50);
  assert.ok(n1.length >= Math.min(n0 + 1, 500));
});

test('PDF : bulletin, attestation, reçu ; accès parent cloisonné ; vérification publique', async () => {
  const a = await login('admin@ecole.local');
  const studs = (await a('/students')).json;
  const r1 = await a(`/pdf/bulletin/${studs[0].id}?semester=1`);
  assert.equal(r1.status, 200); assert.equal(r1.buf.subarray(0, 4).toString(), '%PDF');
  const r2 = await a(`/pdf/attestation/${studs[0].id}`);
  assert.equal(r2.buf.subarray(0, 4).toString(), '%PDF');
  const docs = (await a('/documents')).json;
  const code = docs.find((d) => d.type === 'attestation').code;
  const v = await (await fetch(`${BASE}/verify/${code}`)).json();
  assert.equal(v.valid, true); assert.equal(v.type, 'attestation');
  assert.equal((await (await fetch(`${BASE}/verify/ZZZZ-ZZZZ-ZZZZ`)).json()).valid, false);
  const p = await login('parent1@exemple.ma');
  const mine = (await p('/students')).json[0];
  const other = studs.find((s) => s.id !== mine.id);
  assert.equal((await p(`/pdf/bulletin/${mine.id}?semester=1`)).status, 200);
  assert.equal((await p(`/pdf/attestation/${other.id}`)).status, 403);
});

test('signature : PNG valide acceptée, autre format refusé, réservée à la direction', async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const d = await login('directeur@ecole.local');
  assert.equal((await d('/signature', { method: 'PUT', body: { image: png } })).status, 200);
  assert.equal((await d('/signature', { method: 'PUT', body: { image: 'data:image/svg+xml;base64,AAAA' } })).status, 400);
  assert.equal((await login('secretaire@ecole.local').then((s) => s('/signature', { method: 'PUT', body: { image: png } }))).status, 403);
  const a = await login('admin@ecole.local');
  const st = (await a('/students')).json[0];
  assert.equal((await a(`/pdf/attestation/${st.id}`)).status, 200); // PDF avec signature
});

test('accusé de réception du bulletin : mot de passe requis', async () => {
  const p = await login('parent1@exemple.ma');
  const kid = (await p('/students')).json[0];
  assert.equal((await p('/bulletin-acks', { method: 'POST', body: { student_id: kid.id, semester: 1, password: 'faux' } })).status, 400);
  assert.equal((await p('/bulletin-acks', { method: 'POST', body: { student_id: kid.id, semester: 1, password: PW } })).status, 200);
  assert.equal((await p(`/bulletin-acks?student_id=${kid.id}`)).json.length, 1);
});

test('discipline : enseignant limité à ses élèves, parent voit seulement ses enfants', async () => {
  const a = await login('admin@ecole.local');
  const t = (await a('/teachers')).json[0];
  const tc = await login(t.email);
  const mine = (await tc('/students')).json, all = (await a('/students')).json;
  const foreign = all.find((s) => !mine.some((m) => m.id === s.id));
  assert.equal((await tc('/incidents', { method: 'POST', body: { student_id: foreign.id, kind: 'comportement' } })).status, 403);
  assert.equal((await tc('/incidents', { method: 'POST', body: { student_id: mine[0].id, kind: 'comportement', severity: 2, description: 'Test' } })).status, 201);
  const p = await login('parent1@exemple.ma');
  const kids = (await p('/students')).json.map((s) => s.id);
  assert.ok((await p('/incidents')).json.every((i) => kids.includes(i.student_id)));
  assert.equal((await p('/incidents', { method: 'POST', body: { student_id: kids[0], kind: 'autre' } })).status, 403);
});

test('e-learning : les élèves ne reçoivent pas les bonnes réponses ; quiz noté côté serveur', async () => {
  const a = await login('admin@ecole.local');
  const stu = (await a('/users')).json.find((u) => u.role === 'eleve');
  const me = (await a(`/students/${stu.ref_id}`)).json;
  const cs = (await a(`/classes/${me.class_id}/subjects`)).json[0];
  const course = await a('/courses', { method: 'POST', body: { class_id: me.class_id, subject_id: cs.subject_id, teacher_id: cs.teacher_id, title: 'Cours test' } });
  assert.equal(course.status, 201);
  const q = await a(`/courses/${course.json.id}/quizzes`, { method: 'POST', body: { title: 'Q', pass_percent: 50, questions: [
    { text: '1+1 ?', options: ['1', '2', '3'], correct: 1 }, { text: '2+2 ?', options: ['3', '4'], correct: 1 }] } });
  assert.equal(q.status, 201);
  assert.equal((await a(`/courses/${course.json.id}/quizzes`, { method: 'POST', body: { title: 'bad', questions: [{ text: 'x', options: ['a', 'b'], correct: 5 }] } })).status, 400);
  const staffView = (await a(`/quizzes/${q.json.id}`)).json;
  assert.ok('correct' in staffView.questions[0]);
  const sc = await login(stu.email);
  const sv = (await sc(`/quizzes/${q.json.id}`)).json;
  assert.ok(!('correct' in sv.questions[0]));
  const good = Object.fromEntries(staffView.questions.map((x) => [x.id, x.correct]));
  assert.equal((await sc(`/quizzes/${q.json.id}/attempt`, { method: 'POST', body: { answers: good } })).json.percent, 100);
  const half = { [staffView.questions[0].id]: 0, [staffView.questions[1].id]: 1 };
  const r = (await sc(`/quizzes/${q.json.id}/attempt`, { method: 'POST', body: { answers: half } })).json;
  assert.equal(r.percent, 50); assert.equal(r.passed, true);
  // un élève d'une autre classe n'accède pas au cours
  const all = (await a('/users')).json.filter((u) => u.role === 'eleve');
  for (const o of all) { const st = (await a(`/students/${o.ref_id}`)).json; if (st.class_id !== me.class_id) { const oc = await login(o.email); assert.equal((await oc(`/quizzes/${q.json.id}`)).status, 404); break; } }
  assert.equal((await login('parent1@exemple.ma').then((p) => p(`/quizzes/${q.json.id}/attempt`, { method: 'POST', body: { answers: {} } }))).status, 403);
});

test('visioconférence : lien Jitsi généré, lien non https refusé, mauvais domaine refusé', async () => {
  const a = await login('admin@ecole.local');
  const ok = await a('/meetings', { method: 'POST', body: { title: 'Test', provider: 'jitsi', starts_at: '2027-01-10T10:00' } });
  assert.equal(ok.status, 201); assert.match(ok.json.url, /^https:\/\/meet\.jit\.si\//);
  assert.equal((await a('/meetings', { method: 'POST', body: { title: 'x', provider: 'zoom', url: 'http://zoom.us/j/1', starts_at: '2027-01-10T10:00' } })).status, 400);
  assert.equal((await a('/meetings', { method: 'POST', body: { title: 'x', provider: 'zoom', url: 'https://evil.example/j/1', starts_at: '2027-01-10T10:00' } })).status, 400);
  assert.equal((await a('/meetings', { method: 'POST', body: { title: 'x', provider: 'zoom', url: 'https://us02web.zoom.us/j/123', starts_at: '2027-01-10T10:00' } })).status, 201);
});

test('messagerie : file d\'attente, numéros normalisés, lien WhatsApp', async () => {
  const s = await login('secretaire@ecole.local');
  assert.equal((await s('/messaging/config')).json.provider, 'outbox');
  const r = await s('/messages/send', { method: 'POST', body: { channel: 'whatsapp', template: 'reunion' } });
  assert.equal(r.status, 200); assert.ok(r.json.queued > 100);
  const list = (await s('/messages')).json;
  assert.match(list[0].phone, /^\+2126\d{8}$|^\+2127\d{8}$/);
  assert.match(list.find((m) => m.status === 'queued').link, /^https:\/\/wa\.me\/212/);
  assert.equal((await s('/messages/send', { method: 'POST', body: { channel: 'fax', body: 'x' } })).status, 400);
  assert.equal((await login('parent1@exemple.ma').then((p) => p('/messages'))).status, 403);
});

test('transport : jeton GPS, position visible du parent abonné, capacité', async () => {
  const a = await login('admin@ecole.local');
  const v = (await a('/vehicles')).json[0];
  assert.ok(!('gps_token' in v));
  assert.equal((await fetch(`${BASE}/gps/ping`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-gps-token': 'faux' }, body: '{"lat":33.5,"lng":-7.5}' })).status, 401);
  const tok = (await a(`/vehicles/${v.id}/gps-token`, { method: 'POST' })).json.token;
  const ping = await fetch(`${BASE}/gps/ping`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-gps-token': tok }, body: '{"lat":33.59,"lng":-7.61,"speed":30}' });
  assert.equal(ping.status, 200);
  assert.equal((await fetch(`${BASE}/gps/ping`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-gps-token': tok }, body: '{"lat":999,"lng":0}' })).status, 400);
  const pos = (await a('/transport/positions')).json.find((p) => p.id === v.id);
  assert.equal(pos.lat, 33.59);
  assert.equal((await a('/transport/overview')).json.length, 3);
});

test('import CSV : aperçu sans écriture, erreurs détectées, import puis mise à jour', async () => {
  const s = await login('secretaire@ecole.local');
  const csv = 'Code Massar;Nom;Prénom;Sexe;Date de naissance;Classe;Nom tuteur;Téléphone\nR123456789;Test;Alice;F;05/03/2015;1AP-A;Pere Test;0612345678\nR123456790;Test;Bob;M;2014-01-02;CLASSE-INCONNUE;;\n';
  const dry = await s('/import/students', { method: 'POST', body: { csv } });
  assert.equal(dry.json.summary.create, 1); assert.equal(dry.json.summary.error, 1);
  const refuse = await s('/import/students', { method: 'POST', body: { csv, commit: true } });
  assert.equal(refuse.status, 400);
  const good = csv.split('\n').slice(0, 2).join('\n');
  const done = await s('/import/students', { method: 'POST', body: { csv: good, commit: true } });
  assert.equal(done.status, 200); assert.equal(done.json.committed, true);
  const again = await s('/import/students', { method: 'POST', body: { csv: good } });
  assert.equal(again.json.summary.update, 1);
  assert.equal((await login('comptable@ecole.local').then((c) => c('/import/students', { method: 'POST', body: { csv } }))).status, 403);
});

test('sauvegarde : création, liste, téléchargement SQLite valide (admin seulement)', async () => {
  const a = await login('admin@ecole.local');
  const b = await a('/backups', { method: 'POST' });
  assert.equal(b.status, 201);
  const list = (await a('/backups')).json;
  assert.ok(list.length >= 1);
  const dl = await a(`/backups/${list[0].name}`);
  assert.equal(dl.status, 200);
  assert.equal(dl.buf.subarray(0, 15).toString(), 'SQLite format 3');
  assert.equal((await a('/backups/..%2f..%2fetc')).status >= 400, true);
  assert.equal((await login('directeur@ecole.local').then((d) => d('/backups'))).status, 403);
});
