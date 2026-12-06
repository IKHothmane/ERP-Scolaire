// Sauvegardes : copie hors site (chiffrée), état/alertes, restauration demandée depuis l'interface, années scolaires.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { startServer, login, anon, root } from './helpers.js';
import { decryptFile, verifyDatabaseFile } from '../src/backup-core.js';

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'erp-copy-'));
const rmQuiet = (d) => { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* verrou Windows */ } };

test('B-01 : état des sauvegardes — alertes sans copie hors site, puis plus d\'alerte une fois configurée', async () => {
  const S = await startServer({ port: 4150 });
  const copy = tmpDir();
  try {
    const a = await login(S.base, 'admin@ecole.local');
    let st = (await a('/backups/status')).json;
    assert.ok(st.warnings.some((w) => /Aucune sauvegarde/.test(w)), 'aucune sauvegarde → alerte');
    assert.ok(st.warnings.some((w) => /hors site/.test(w)), 'pas de copie hors site → alerte');
    assert.ok((await a('/dashboard')).json.backup_warnings.length >= 2, 'alertes visibles au tableau de bord');

    assert.equal((await a('/backups/settings', { method: 'PUT', body: { copy_dir: 'a<b' } })).status, 400, 'chemin invalide refusé');
    assert.equal((await a('/backups/settings', { method: 'PUT', body: { copy_dir: copy } })).status, 200);
    assert.equal((await a('/backups', { method: 'POST' })).status, 201);
    st = (await a('/backups/status')).json;
    assert.deepEqual(st.warnings, []);
    assert.equal(st.copy_dir, copy);
    assert.ok(fs.readdirSync(copy).some((f) => f.endsWith('-manuel.sqlite')), 'copie présente dans le dossier hors site');
    assert.equal((await a('/backups')).json[0].kind, 'manuel');

    // seul l'administrateur voit/pilote les sauvegardes
    const sec = await login(S.base, 'secretaire@ecole.local');
    assert.equal((await sec('/backups/status')).status, 403);
    assert.equal((await sec('/backups/settings', { method: 'PUT', body: { copy_dir: 'x' } })).status, 403);
  } finally { await S.stop(); rmQuiet(copy); }
});

test('B-02 : copie hors site chiffrée (AES-256-GCM) avec BACKUP_PASSPHRASE, déchiffrable, mauvaise phrase refusée', async () => {
  const copy = tmpDir();
  const S = await startServer({ port: 4151, env: { BACKUP_COPY_DIR: copy, BACKUP_PASSPHRASE: 'phrase-secrete-de-test' } });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    assert.equal((await a('/backups', { method: 'POST' })).status, 201);
    const enc = fs.readdirSync(copy).find((f) => f.endsWith('.sqlite.enc'));
    assert.ok(enc, 'fichier .enc attendu');
    assert.ok(!fs.readdirSync(copy).some((f) => f.endsWith('.sqlite')), 'aucune copie en clair');
    const raw = fs.readFileSync(path.join(copy, enc));
    assert.ok(!raw.includes('SQLite format 3'), 'le contenu ne doit pas être lisible');
    const out = path.join(copy, 'dec.sqlite');
    decryptFile(path.join(copy, enc), out, 'phrase-secrete-de-test');
    verifyDatabaseFile(out);
    assert.throws(() => decryptFile(path.join(copy, enc), path.join(copy, 'bad.sqlite'), 'mauvaise'), /incorrect/);
    assert.equal((await a('/backups/status')).json.copy_encrypted, true);
  } finally { await S.stop(); rmQuiet(copy); }
});

test('B-03 : restauration depuis l\'interface — mot de passe + RESTAURER exigés, arrêt code 75, données restaurées au redémarrage', async () => {
  const S = await startServer({ port: 4152 });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    const name = (await a('/backups', { method: 'POST' })).json.name;
    // modification APRÈS la sauvegarde : doit disparaître à la restauration
    const before = (await a('/announcements')).json.length;
    assert.equal((await a('/announcements', { method: 'POST', body: { title: 'Après sauvegarde', audience: 'tous' } })).status, 201);
    assert.equal((await a('/announcements')).json.length, before + 1);

    const path_ = `/backups/${name}/restore`;
    assert.equal((await a(path_, { method: 'POST', body: { password: 'faux', confirm: 'RESTAURER' } })).status, 400, 'mauvais mot de passe');
    assert.equal((await a(path_, { method: 'POST', body: { password: 'Demo@2026!', confirm: 'oui' } })).status, 400, 'confirmation absente');
    assert.equal((await a('/backups/backup-inexistant.sqlite/restore', { method: 'POST', body: { password: 'Demo@2026!', confirm: 'RESTAURER' } })).status, 404);
    const sec = await login(S.base, 'secretaire@ecole.local');
    assert.equal((await sec(path_, { method: 'POST', body: { password: 'Demo@2026!', confirm: 'RESTAURER' } })).status, 403);
    assert.ok(!fs.existsSync(path.join(S.dir, 'restore-pending.json')), 'aucune restauration programmée par les refus');

    const code = new Promise((res) => S.proc.once('exit', (c) => res(c)));
    const r = await a(path_, { method: 'POST', body: { password: 'Demo@2026!', confirm: 'RESTAURER' } });
    assert.equal(r.status, 200);
    assert.equal(await code, 75, 'le serveur s\'arrête avec le code 75 (le lanceur le relance)');
    assert.ok(fs.existsSync(path.join(S.dir, 'restore-pending.json')));

    // redémarrage sur le même dossier : la restauration est appliquée avant l'ouverture de la base
    const proc = spawn(process.execPath, ['src/server.js'], { cwd: root, env: S.env, stdio: 'ignore' });
    try {
      let up = false;
      for (let i = 0; i < 160 && !up; i++) { try { await fetch(S.base + '/me'); up = true; } catch { await new Promise((x) => setTimeout(x, 250)); } }
      assert.ok(up, 'le serveur redémarre');
      const a2 = await login(S.base, 'admin@ecole.local');
      assert.equal((await a2('/announcements')).json.length, before, 'l\'annonce créée après la sauvegarde a disparu');
      assert.ok(!fs.existsSync(path.join(S.dir, 'restore-pending.json')), 'demande consommée');
      assert.ok(fs.readdirSync(path.join(S.dir, 'backups')).some((f) => f.startsWith('avant-restauration-')), 'état précédent conservé');
    } finally { proc.kill(); await new Promise((x) => setTimeout(x, 300)); }
  } finally { await S.stop(); }
});

test('B-04 : années scolaires — une seule année en cours, début du S2 modifiable, suppression d\'une année utilisée refusée', async () => {
  const S = await startServer({ port: 4153 });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    const ys = (await a('/years')).json;
    const cur = ys.find((y) => y.current === 1);
    assert.ok(cur);
    const n = await a('/years', { method: 'POST', body: { label: '2099-2100', start_date: '2099-09-01', end_date: '2100-06-30', current: 0 } });
    assert.equal(n.status, 201);
    // PUT partiel (comme le bouton « Définir en cours » de l'interface)
    const up = await a(`/years/${n.json.id}`, { method: 'PUT', body: { current: 1 } });
    assert.equal(up.status, 200, JSON.stringify(up.json));
    const after = (await a('/years')).json;
    assert.equal(after.filter((y) => y.current === 1).length, 1);
    assert.equal(after.find((y) => y.id === n.json.id).current, 1);
    assert.equal((await a(`/years/${n.json.id}`, { method: 'PUT', body: { sem2_start: '2100-02-01' } })).status, 200);
    assert.equal((await a(`/years/${cur.id}`, { method: 'DELETE' })).status >= 400, true, 'année contenant des classes : suppression refusée');
  } finally { await S.stop(); }
});

test('B-05 : verrou comptable — pilotable par l\'API et refus d\'écriture avant la date', async () => {
  const S = await startServer({ port: 4154 });
  try {
    const a = await login(S.base, 'admin@ecole.local');
    assert.equal((await a('/accounting/lock', { method: 'PUT', body: { date: '2026-12-31' } })).status, 200);
    assert.equal((await a('/accounting/lock')).json.date, '2026-12-31');
    const ids = Object.fromEntries((await a('/accounts')).json.map((x) => [x.code, x.id]));
    const entry = { journal: 'OD', date: '2026-06-01', label: 'Test verrou', lines: [{ account_id: ids['3421'], debit: 10 }, { account_id: ids['71249'], credit: 10 }] };
    const r = await a('/accounting/entries', { method: 'POST', body: entry });
    assert.ok(r.status >= 400, 'écriture dans une période verrouillée refusée');
    assert.match(JSON.stringify(r.json), /verrouill|clôtur/i, 'refus pour cause de verrou et non de données invalides');
    await a('/accounting/lock', { method: 'PUT', body: { date: null } });
    assert.equal((await a('/accounting/entries', { method: 'POST', body: entry })).status, 201, 'la même écriture passe sans verrou');
    assert.equal((await a('/accounting/lock', { method: 'PUT', body: { date: 'pas-une-date' } })).status, 400);
    void anon;
  } finally { await S.stop(); }
});
