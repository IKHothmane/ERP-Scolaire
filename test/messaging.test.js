import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer, login } from './helpers.js';

let S, admin, parent, db;
before(async () => {
  S = await startServer({ port: 4143 });
  admin = await login(S.base, 'admin@ecole.local');
  parent = await login(S.base, 'parent1@exemple.ma');
  db = new DatabaseSync(path.join(S.dir, 't.sqlite'));
});
after(async () => { db?.close(); await S?.stop(); });
const compose = (call, body) => call('/messaging/compose', { method: 'POST', body: { audience: 'parents', body: 'Bonjour {parent}', ...body } });

test('messagerie : notification interne privée, refus respecté, droits serveur', async () => {
  const me = db.prepare("SELECT ref_id FROM users WHERE email='parent1@exemple.ma'").get().ref_id;
  assert.equal((await compose(parent, { channel: 'interne', ids: [me] })).status, 403);
  assert.equal((await parent('/messaging/settings')).status, 403);
  const file = { name: 'a.pdf', data: Buffer.from('%PDF-1.4 test').toString('base64') };
  assert.equal((await compose(admin, { channel: 'whatsapp', ids: [me], file })).status, 400);
  const sent = await compose(admin, { channel: 'interne', ids: [me], file });
  assert.equal(sent.json.sent, 1, sent.json.error);
  const [mine] = (await parent('/messaging/inbox')).json;
  assert.ok(mine.file_id);
  const other = await login(S.base, 'parent2@exemple.ma');
  assert.equal((await other('/messaging/inbox')).json.length, 0);
  assert.equal((await other(`/messaging/files/${mine.file_id}`)).status, 404);
  await admin('/messaging/optouts', { method: 'PUT', body: { parent_id: me, channel: 'whatsapp', refused: true } });
  assert.equal((await compose(admin, { channel: 'whatsapp', ids: [me], preview: true })).json.refused, 1);
  assert.equal((await compose(admin, { channel: 'sms', ids: [me], scheduled_at: '2000-01-01T10:00' })).status, 400);
  assert.equal((await compose(admin, { channel: 'sms', ids: [me], scheduled_at: '2099-01-01T10:00' })).json.scheduled, 1);
  assert.ok((await admin('/messaging/stats')).json.pending >= 1);
});

test('messagerie : les réglages d’automatisation sont conservés', async () => {
  const a = (await admin('/messaging/automations')).json;
  assert.equal((await admin('/messaging/automations', { method: 'PUT', body: { anniversaire: { ...a.anniversaire, on: true, time: '10:30' } } })).status, 200);
  assert.equal((await admin('/messaging/automations')).json.anniversaire.time, '10:30');
});
