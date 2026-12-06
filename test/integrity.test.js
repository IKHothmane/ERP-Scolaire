// Régressions d'intégrité des données (AUDIT.md : D-01 … D-15).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, login } from './helpers.js';

let S, admin;
before(async () => { S = await startServer({ port: 4130 }); admin = await login(S.base, 'admin@ecole.local'); });
after(async () => { await S?.stop(); });

const firstClassWithStudents = async () => {
  for (const c of (await admin('/classes')).json) { const s = (await admin(`/classes/${c.id}/students`)).json; if (s.length >= 3) return { c, s }; }
  throw new Error('aucune classe');
};

test('D-01 : deux appels le même jour (séances différentes) coexistent ; même séance = remplacement', async () => {
  const { c, s } = await firstClassWithStudents();
  const day = '2026-10-20';
  const post = (period, records) => admin('/attendance/bulk', { method: 'POST', body: { class_id: c.id, date: day, period, records } });
  assert.equal((await post(1, [{ student_id: s[0].id, kind: 'absence' }])).status, 200);
  assert.equal((await post(2, [{ student_id: s[1].id, kind: 'retard', minutes: 5 }])).status, 200);
  const both = (await admin(`/attendance?class_id=${c.id}&date=${day}`)).json.filter((a) => [s[0].id, s[1].id].includes(a.student_id));
  assert.deepEqual(both.map((a) => `${a.student_id}:${a.kind}:${a.period}`).sort(), [`${s[0].id}:absence:1`, `${s[1].id}:retard:2`].sort());
  // même séance rejouée = remplace uniquement cette séance
  assert.equal((await post(1, [{ student_id: s[2].id, kind: 'absence' }])).status, 200);
  const after = (await admin(`/attendance?class_id=${c.id}&date=${day}`)).json;
  assert.ok(after.some((a) => a.student_id === s[1].id && a.period === 2), 'la séance 2 est intacte');
  assert.ok(!after.some((a) => a.student_id === s[0].id && a.period === 1), 'la séance 1 est remplacée');
  assert.ok(after.some((a) => a.student_id === s[2].id && a.period === 1));
});

test('D-02 : un élève avec historique ne peut pas être supprimé (409) ; sans historique oui, avec audit détaillé', async () => {
  const inv = (await admin('/invoices?limit=5000')).json.find((i) => i.paid > 0);
  const r = await admin(`/students/${inv.student_id}`, { method: 'DELETE' });
  assert.equal(r.status, 409);
  assert.match(r.json.error, /radi|archiv/i);
  assert.equal((await admin(`/students/${inv.student_id}/full`)).status, 200, 'l\'élève existe toujours');
  const n = (await admin('/students', { method: 'POST', body: { first_name: 'Sans', last_name: 'Historique', birth_date: '2013-03-03' } })).json.id;
  assert.equal((await admin(`/students/${n}`, { method: 'DELETE' })).status, 200);
  const log = (await admin('/audit')).json.find((x) => x.action === 'delete' && x.entity === 'students' && x.entity_id === n);
  assert.ok(log && /Historique/.test(log.detail || ''), 'le journal garde une copie de ce qui a été supprimé');
});

test('D-03 : numéros de facture uniques, croissants, jamais réutilisés', async () => {
  const sid = (await admin('/students?limit=1')).json[0].id;
  const make = async () => (await admin('/invoices', { method: 'POST', body: { student_id: sid, label: 'T', amount: 10, due_date: '2027-05-01' } })).json.id;
  const a = await make(); const b = await make();
  const all = (await admin('/invoices?limit=5000')).json;
  const na = all.find((i) => i.id === a).number, nb = all.find((i) => i.id === b).number;
  assert.ok(nb > na);
  assert.equal(new Set(all.map((i) => i.number)).size, all.length);
  await admin(`/invoices/${b}/cancel`, { method: 'POST' });
  const c = await make();
  const nc = (await admin('/invoices?limit=5000')).json.find((i) => i.id === c).number;
  assert.ok(nc > nb, 'le numéro d\'une facture annulée n\'est pas réattribué');
});

test('D-04 : le bulletin ne compte que les absences de la période (S1, S2, année) de l\'année scolaire', async () => {
  const { c, s } = await firstClassWithStudents();
  const sid = s[2].id;
  const count = async (sem) => (await admin(`/bulletin/${sid}?semester=${sem}`)).json.attendance.absences;
  const before = [await count(1), await count(2), await count(0)];
  const add = (date) => admin('/attendance/bulk', { method: 'POST', body: { class_id: c.id, date, period: 9, records: [{ student_id: sid, kind: 'absence' }] } });
  assert.equal((await add('2026-10-12')).status, 200);
  assert.equal((await add('2027-03-15')).status, 200);
  assert.equal((await add('2020-01-06')).status, 200);
  const afterC = [await count(1), await count(2), await count(0)];
  assert.deepEqual(afterC.map((v, i) => v - before[i]), [1, 1, 2]);
});

test('D-06 : un enseignant ne modifie pas l\'absence d\'une classe qui n\'est pas la sienne', async () => {
  const tu = (await admin('/users')).json.find((u) => u.role === 'enseignant');
  const t = await login(S.base, tu.email);
  const mine = (await t('/dashboard')).json.classes.map((c) => c.id);
  const other = (await admin('/classes')).json.find((c) => !mine.includes(c.id));
  const stu = (await admin(`/classes/${other.id}/students`)).json[0];
  await admin('/attendance/bulk', { method: 'POST', body: { class_id: other.id, date: '2026-11-10', period: 3, records: [{ student_id: stu.id, kind: 'absence' }] } });
  const att = (await admin(`/attendance?student_id=${stu.id}&date=2026-11-10`)).json[0];
  assert.equal((await t(`/attendance/${att.id}`, { method: 'PUT', body: { justified: true } })).status, 403);
});

test('D-07 : le conflit d\'horaire est aussi vérifié à la modification, et pour les salles', async () => {
  const tt = (await admin('/timetable?limit=5000')).json;
  const a = tt[0];
  const free = tt.find((x) => x.class_id !== a.class_id && x.teacher_id !== a.teacher_id && x.day !== a.day);
  const clash = await admin(`/timetable/${free.id}`, { method: 'PUT', body: { day: a.day, start_time: a.start_time, end_time: a.end_time, class_id: a.class_id, teacher_id: a.teacher_id } });
  assert.equal(clash.status, 400);
  assert.match(clash.json.error, /Conflit/);
  // salle : on modifie une séance sans toucher classe/enseignant et on la place dans la salle déjà prise
  const withRoom = tt.find((x) => x.room);
  const other = tt.find((x) => x.id !== withRoom.id && x.class_id !== withRoom.class_id && x.teacher_id !== withRoom.teacher_id && x.day !== withRoom.day);
  const rc = await admin(`/timetable/${other.id}`, { method: 'PUT', body: { day: withRoom.day, start_time: withRoom.start_time, end_time: withRoom.end_time, room: withRoom.room } });
  assert.equal(rc.status, 400);
  assert.match(rc.json.error, /salle|Conflit/i);
  // une modification inoffensive reste possible
  assert.equal((await admin(`/timetable/${a.id}`, { method: 'PUT', body: { room: 'Salle libre XYZ' } })).status, 200);
});

test('D-08 : capacité de classe respectée (forçable par la direction) ; doublons d\'élèves détectés', async () => {
  const c = (await admin('/classes')).json.find((x) => x.capacity);
  const n = (await admin(`/classes/${c.id}/students`)).json.filter((s) => s.status === 'inscrit').length;
  const room = Math.max(0, c.capacity - n);
  for (let i = 0; i < room; i++) assert.equal((await admin('/students', { method: 'POST', body: { first_name: 'Cap' + i, last_name: 'Plein', birth_date: `2012-01-${String(i + 1).padStart(2, '0')}`, class_id: c.id } })).status, 201);
  const over = await admin('/students', { method: 'POST', body: { first_name: 'Trop', last_name: 'Plein', birth_date: '2012-02-02', class_id: c.id } });
  assert.equal(over.status, 409);
  assert.match(over.json.error, /capacité|complète/i);
  assert.equal((await admin('/students', { method: 'POST', body: { first_name: 'Trop', last_name: 'Plein', birth_date: '2012-02-02', class_id: c.id, force: true } })).status, 201);
  const d = { first_name: 'Doublon', last_name: 'Test', birth_date: '2012-05-05' };
  assert.equal((await admin('/students', { method: 'POST', body: d })).status, 201);
  const dup = await admin('/students', { method: 'POST', body: d });
  assert.equal(dup.status, 409);
  assert.match(dup.json.error, /doublon|existe/i);
  assert.equal((await admin('/students', { method: 'POST', body: { ...d, force: true } })).status, 201);
});

test('D-09 : une seule année courante ; créer une année courante bascule l\'ancienne', async () => {
  assert.equal((await admin('/years', { method: 'POST', body: { label: '2027-2028', start_date: '2027-09-01', end_date: '2028-06-30', current: 1 } })).status, 201);
  const years = (await admin('/years')).json;
  assert.equal(years.filter((y) => y.current).length, 1);
  assert.equal(years.find((y) => y.current).label, '2027-2028');
  const old = years.find((y) => y.label === '2026-2027');
  assert.equal((await admin(`/years/${old.id}`, { method: 'PUT', body: { current: 1 } })).status, 200);
  assert.equal((await admin('/years')).json.filter((y) => y.current).length, 1);
});

test('D-11 : pagination (limit/offset) et total annoncé ; plus de troncature silencieuse', async () => {
  const p1 = await admin('/students?limit=50&offset=0');
  const p2 = await admin('/students?limit=50&offset=50');
  assert.equal(p1.json.length, 50);
  assert.equal(p2.json.length, 50);
  assert.notEqual(p1.json[0].id, p2.json[0].id);
  assert.ok(Number(p1.headers.get('x-total-count')) >= 200);
  const inv = await admin('/invoices?limit=100');
  assert.equal(inv.json.length, 100);
  assert.ok(Number(inv.headers.get('x-total-count')) > 3000, 'le total réel est annoncé');
  const all = await admin('/invoices?limit=5000');
  assert.ok(all.json.length > 3000, 'une plage large n\'est plus coupée à 3000');
});

test('D-12 : les sauvegardes manuelles ne sont jamais supprimées par la rotation des automatiques', async () => {
  const S2 = await startServer({ port: 4131, env: { NO_AUTO_BACKUP: '', BACKUP_KEEP_AUTO: '1', BACKUP_KEEP_MANUAL: '3' } });
  try {
    const a = await login(S2.base, 'admin@ecole.local');
    const list0 = (await a('/backups')).json;
    assert.ok(list0.some((b) => b.name.endsWith('-auto.sqlite')), 'sauvegarde automatique au démarrage');
    for (let i = 0; i < 5; i++) assert.equal((await a('/backups', { method: 'POST' })).status, 201);
    const list = (await a('/backups')).json;
    assert.equal(list.filter((b) => b.name.endsWith('-manuel.sqlite')).length, 3, 'rétention manuelle = 3, noms distincts à la seconde près');
    assert.ok(list.some((b) => b.name.endsWith('-auto.sqlite')), 'l\'automatique reste');
  } finally { await S2.stop(); }
});

test('D-13 : montants arrondis au centime à l\'écriture', async () => {
  const sid = (await admin('/students?limit=1')).json[0].id;
  const id = (await admin('/invoices', { method: 'POST', body: { student_id: sid, label: 'Arrondi', amount: 100.005, discount: 0.004, due_date: '2027-05-01' } })).json.id;
  const inv = (await admin('/invoices?limit=5000')).json.find((i) => i.id === id);
  assert.equal(inv.amount, 100.01);
  assert.equal(inv.discount, 0);
});

test('D-14 : annulation de paiement par contre-passation (rien n\'est effacé), balance toujours équilibrée', async () => {
  const inv = (await admin('/invoices?limit=5000')).json.find((i) => i.paid > 0 && i.balance > 1);
  const pays = (await admin(`/invoices/${inv.id}/payments`)).json;
  const entriesBefore = Number((await admin('/accounting/entries?limit=1')).headers.get('x-total-count'));
  const bad = await admin(`/payments/${pays[0].id}/cancel`, { method: 'POST', body: {} });
  assert.equal(bad.status, 400, 'motif obligatoire');
  const ok = await admin(`/payments/${pays[0].id}/cancel`, { method: 'POST', body: { reason: 'Chèque rejeté' } });
  assert.equal(ok.status, 200);
  const after = (await admin('/invoices?limit=5000')).json.find((i) => i.id === inv.id);
  assert.equal(Math.round((inv.paid - after.paid) * 100), Math.round(pays[0].amount * 100));
  assert.equal((await admin(`/payments/${pays[0].id}/cancel`, { method: 'POST', body: { reason: 'encore' } })).status, 400);
  const tb = (await admin('/accounting/trial-balance')).json.totals;
  assert.equal(tb.debit, tb.credit);
  assert.equal(Number((await admin('/accounting/entries?limit=1')).headers.get('x-total-count')), entriesBefore + 1, 'écriture inverse ajoutée, aucune supprimée');
  // l'annulation d'une facture non payée laisse l'écriture d'origine ET une écriture inverse
  const sid = (await admin('/students?limit=1')).json[0].id;
  const nid = (await admin('/invoices', { method: 'POST', body: { student_id: sid, label: 'À annuler', amount: 50, due_date: '2027-05-01' } })).json.id;
  const total = async () => Number((await admin('/accounting/entries?limit=1')).headers.get('x-total-count'));
  const e1 = await total();
  assert.equal((await admin(`/invoices/${nid}/cancel`, { method: 'POST' })).status, 200);
  const e2 = await total();
  assert.equal(e2, e1 + 1, 'écriture inverse ajoutée, aucune supprimée');
});

test('D-14b : période comptable verrouillable ; écritures datées avant le verrou refusées', async () => {
  assert.equal((await admin('/accounting/lock', { method: 'PUT', body: { date: '2026-09-30' } })).status, 200);
  const acc = (await admin('/accounts?q=6125')).json[0];
  const bad = await admin('/expenses', { method: 'POST', body: { label: 'Verrouillé', account_id: acc.id, amount: 10, date: '2026-09-15' } });
  assert.equal(bad.status, 400);
  assert.match(bad.json.error, /verrouill/i);
  assert.equal((await admin('/expenses', { method: 'POST', body: { label: 'Libre', account_id: acc.id, amount: 10, date: '2026-10-15' } })).status, 201);
  assert.equal((await admin('/accounting/lock', { method: 'PUT', body: { date: null } })).status, 200);
});

test('D-15 : une classe qui a des notes ou des élèves ne se supprime pas en cascade', async () => {
  const { c } = await firstClassWithStudents();
  const r = await admin(`/classes/${c.id}`, { method: 'DELETE' });
  assert.equal(r.status, 409);
});
