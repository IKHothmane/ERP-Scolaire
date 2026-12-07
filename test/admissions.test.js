import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, login } from './helpers.js';

let S, admin;
before(async () => { S = await startServer({ port: 4141 }); admin = await login(S.base, 'admin@ecole.local'); });
after(async () => { await S?.stop(); });

const post = (body) => fetch(`${S.base}/public/admissions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('admissions : fermé par défaut, puis candidature, acceptation et inscription', async () => {
  const level = (await admin('/admissions')).json.classes[0];
  const child = { first_name: 'Test', last_name: 'Candidat', birth_date: '2018-04-02', level_id: level.level_id, parent_name: 'Parent Candidat', parent_phone: '0600000001' };
  assert.equal((await post(child)).status, 403);
  assert.equal((await admin('/admissions/online', { method: 'PUT', body: { online: true } })).status, 200);
  assert.equal((await post(child)).status, 201);
  assert.equal((await fetch(`${S.base}/admissions`)).status, 401);
  assert.equal((await (await login(S.base, 'comptable@ecole.local'))('/admissions')).status, 403);
  const { id } = (await admin('/admissions')).json.items.find((a) => a.last_name === 'Candidat');
  const enroll = () => admin(`/admissions/${id}/enroll`, { method: 'POST', body: { class_id: level.id } });
  assert.equal((await enroll()).status, 409);
  assert.equal((await admin(`/admissions/${id}/status`, { method: 'POST', body: { status: 'acceptee' } })).status, 200);
  const done = await enroll();
  assert.equal(done.status, 201, done.json?.error);
  assert.equal((await enroll()).status, 409);
  assert.equal((await admin(`/students/${done.json.student_id}`)).json.class_id, level.id);
});
