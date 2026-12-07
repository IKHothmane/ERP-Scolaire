// Contrat de routes : aucune route existante au 2026-12-06 ne doit disparaître (règle « ne supprimer aucune fonctionnalité »).
// Les routes peuvent être ajoutées ; pour en retirer une volontairement, il faut modifier explicitement test/routes.snapshot.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { root } from './helpers.js';

const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const files = ['src/api.js', ...fs.readdirSync(path.join(root, 'src/modules')).filter((f) => f.endsWith('.js')).map((f) => 'src/modules/' + f)];
const src = files.map(read).join('\n');

function currentRoutes() {
  const out = new Set();
  // These modules register the same Express routes through local permission wrappers.
  for (const file of ['library','discipline']) {
    const wrapped = read('src/modules/' + file + '.js');
    for (const m of wrapped.matchAll(/^\s*(get|post|put)\('([^']+)'/gm)) out.add(m[1].toUpperCase() + ' ' + m[2]);
    for (const m of wrapped.matchAll(/^\s*endpoint\('(delete)','([^']+)'/gm)) out.add(m[1].toUpperCase() + ' ' + m[2]);
  }
  for (const m of src.matchAll(/(?:api|router)\.(get|post|put|delete)\(\s*['`]([^'`]+)['`]/g)) out.add(`${m[1].toUpperCase()} ${m[2]}`);
  for (const m of src.matchAll(/mountCrud\(\s*(?:api|router)\s*,\s*'([a-z_]+)'/g)) out.add(`CRUD ${m[1]}`);
  const res = /const RES = \{([\s\S]*?)\n\};/.exec(read('src/api.js'));
  if (res) for (const m of res[1].matchAll(/^  ([a-z_]+): \{ table/gm)) out.add(`CRUD ${m[1]}`);
  return out;
}

test('contrat : toutes les routes historiques existent encore', () => {
  const snap = JSON.parse(read('test/routes.snapshot.json'));
  const now = currentRoutes();
  const missing = snap.filter((r) => !now.has(r));
  assert.deepEqual(missing, [], `routes supprimées : ${missing.join(', ')}`);
  assert.ok(snap.length > 100);
});
