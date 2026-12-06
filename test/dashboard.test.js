import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { startServer, login, anon } from './helpers.js';

const url = '/dashboard?view=overview';
let server;
before(async () => { server = await startServer({ port: 4172 }); });
after(async () => { await server?.stop(); });

test('overview filters enrollment history, date ranges and valid payments', async () => {
  assert.equal((await anon(server.base)(url)).status, 401);
  const admin = await login(server.base, 'admin@ecole.local');
  const overview = (await admin(url)).json;
  assert.equal(overview.counts.students, 200);
  const c = overview.options.find((item) => item.cycle === 'primaire');
  const filtered = (await admin(url + '&cycle=primaire&class=' + c.id + '&period=1')).json;
  assert.equal(filtered.counts.classes, 1);
  assert.equal(filtered.counts.students, filtered.by_cycle[0].n);
  assert.ok(filtered.counts.students < overview.counts.students);
  assert.ok(filtered.finance.billed < overview.finance.billed);
  assert.equal(filtered.results.graded, filtered.counts.students);
  assert.equal((await admin(url + '&cycle=lycee&class=' + c.id)).status, 400);
  assert.equal((await admin(url + '&year=99999')).status, 400);
  assert.equal((await admin(url + '&period=9')).status, 400);

  const db = new DatabaseSync(server.env.ERP_DB);
  try {
    const sid = db.prepare('SELECT student_id FROM enrollments WHERE class_id=? LIMIT 1').get(c.id).student_id;
    const historical = db.prepare("INSERT INTO years(label,start_date,end_date) VALUES ('2025-2026','2025-09-01','2026-06-30')").run().lastInsertRowid;
    const level = db.prepare('SELECT level_id FROM classes WHERE id=?').get(c.id).level_id;
    const oldClass = db.prepare("INSERT INTO classes(year_id,level_id,name) VALUES (?,?,'Ancienne classe')").run(historical, level).lastInsertRowid;
    db.prepare("INSERT INTO enrollments(student_id,year_id,class_id,date_in) VALUES (?,?,?,'2025-09-01')").run(sid, historical, oldClass);
    const old = (await admin(url + '&year=' + historical)).json;
    assert.equal(old.counts.students, 1);
    assert.equal(old.finance.billed, 0);
    assert.equal(old.enrollments[0].total, 1);
  } finally { db.close(); }
});

test('overview only discloses role-appropriate data and scoped calendar events', async () => {
  const admin = await login(server.base, 'admin@ecole.local');
  const parent = await login(server.base, 'parent1@exemple.ma');
  const scoped = (await parent('/classes')).json;
  const foreign = (await admin('/classes')).json.find((c) => !scoped.some((item) => item.id === c.id));
  const db = new DatabaseSync(server.env.ERP_DB);
  try {
    const insert = db.prepare("INSERT INTO meetings(title,url,starts_at,class_id) VALUES (?,'https://example.org','2026-12-15T10:00',?)");
    insert.run('Conseil restreint', foreign.id);
    insert.run('Réunion générale', null);
  } finally { db.close(); }
  const own = (await parent(url + '&class=' + foreign.id)).json;
  assert.ok(own.children.length);
  assert.equal(own.counts, undefined);
  assert.equal(own.finance, undefined);
  assert.ok(Number.isFinite(own.family.outstanding));
  assert.equal(own.activity, undefined);
  assert.equal(own.calendar.some((entry) => entry.label === 'Conseil restreint'), false);
  assert.equal(own.calendar.some((entry) => entry.label === 'Réunion générale'), true);

  const teacherAccount = (await admin('/users')).json.find((user) => user.role === 'enseignant');
  const teacher = await login(server.base, teacherAccount.email);
  const teaching = (await teacher(url)).json;
  assert.deepEqual(teaching.classes.map((c) => c.id), (await teacher('/dashboard')).json.classes.map((c) => c.id));
  assert.equal(teaching.finance, undefined);
  assert.equal(teaching.counts, undefined);

  const accountant = await login(server.base, 'comptable@ecole.local');
  const accounting = (await accountant(url)).json;
  assert.ok(accounting.finance);
  assert.equal(accounting.counts.staff, undefined);
  assert.equal(accounting.activity, undefined);
});

test('presence uses only recorded rolls and replacing a roll preserves its denominator', async () => {
  const admin = await login(server.base, 'admin@ecole.local');
  const overview = (await admin(url)).json;
  const classId = overview.options[0].id;
  const scoped = url + '&class=' + classId;
  const group = (await admin('/classes/' + classId + '/students')).json;
  const beforeRoll = (await admin(scoped)).json.attendance;
  assert.equal(beforeRoll.rate, null);
  const body = { class_id: classId, date: '2026-10-05', period: 4, records: [{ student_id: group[0].id, kind: 'absence' }] };
  const post = (body) => admin('/attendance/bulk', { method: 'POST', body });
  assert.equal((await post(body)).status, 200);
  let recorded = (await admin(scoped)).json.attendance;
  assert.equal(recorded.sessions, 1);
  assert.equal(recorded.rate, (group.length - 1) / group.length);
  assert.equal((await post({ ...body, records: [] })).status, 200);
  recorded = (await admin(scoped)).json.attendance;
  assert.equal(recorded.sessions, 1);
  assert.equal(recorded.rate, 1);
});
