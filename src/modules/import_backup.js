import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { db, tx, dataDir } from '../db.js';
import { can, audit, verifyPassword } from '../auth.js';
import { makeBackup, listBackups, backupDir, backupStatus, isBackupName } from '../backup.js';
import { verifyDatabaseFile, pendingFile } from '../backup-core.js';
import { setSetting } from '../settings.js';
import { err, isDate } from '../core.js';

/* ============ Import CSV (export Massar / tableur) ============ */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();

export function parseCSV(text) {
  text = String(text).replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delim = [';', ',', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

const ALIASES = {
  massar: ['code massar', 'massar', 'cne', 'code', 'numero massar', 'n massar'],
  last_name: ['nom', 'nom eleve', 'nom de l eleve', 'last name', 'nom famille'],
  first_name: ['prenom', 'prenom eleve', 'prenom de l eleve', 'first name'],
  gender: ['sexe', 'genre', 'gender'],
  birth_date: ['date naissance', 'date de naissance', 'naissance', 'date nais', 'birth date'],
  birth_place: ['lieu naissance', 'lieu de naissance', 'ville naissance', 'birth place'],
  class: ['classe', 'division', 'groupe', 'section', 'class'],
  address: ['adresse', 'address'],
  parent_name: ['nom tuteur', 'tuteur', 'parent', 'nom parent', 'nom pere', 'pere', 'nom du tuteur'],
  parent_phone: ['telephone', 'tel', 'gsm', 'telephone tuteur', 'tel tuteur', 'tel parent', 'mobile'],
};

function mapHeader(headers) {
  const idx = {};
  headers.forEach((h, i) => { const n = norm(h); for (const [k, al] of Object.entries(ALIASES)) if (idx[k] === undefined && (al.includes(n))) idx[k] = i; });
  return idx;
}
function parseDate(s) {
  s = String(s || '').trim(); if (!s) return null;
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s); if (m) s = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) s = m[0];
  return isDate(s) ? s : undefined;
}
function parseGender(s) { const raw = String(s || '').trim(); if (['أنثى', 'انثى'].includes(raw)) return 'F'; const n = norm(s); if (!n) return null; if (['m', 'masculin', 'garcon', 'homme', 'ذكر'].includes(n)) return 'M'; if (['f', 'feminin', 'fille', 'femme', 'أنثى'].includes(n)) return 'F'; return undefined; }

/** Date Excel (numéro de série) ou texte. */
const cellDate = (s) => (/^\d{4,5}(\.\d+)?$/.test(s) ? new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000).toISOString().slice(0, 10) : s);

/** rows[0] = en-têtes. options : { mapping: {champ: index}, yearId, classMap: {nom du fichier: id de classe} }. */
function analyse(rows, { mapping, yearId, classMap } = {}) {
  if (rows.length < 2) throw new Error('Fichier vide ou sans ligne de données');
  if (rows.length > 5001) throw new Error('Maximum 5000 lignes par import');
  const idx = mapping
    ? Object.fromEntries(Object.keys(ALIASES).map((k) => [k, mapping[k]]).filter(([, v]) => Number.isInteger(v) && v >= 0 && v < rows[0].length))
    : mapHeader(rows[0]);
  const missing = ['last_name', 'first_name'].filter((k) => idx[k] === undefined);
  if (missing.length) throw new Error(`Colonnes introuvables : ${missing.join(', ')}. Colonnes détectées : ${rows[0].join(' | ')}`);
  const year = yearId ? db.prepare('SELECT id, closed_at FROM years WHERE id=?').get(yearId) : db.prepare('SELECT id, closed_at FROM years WHERE current=1').get();
  if (yearId && !year) throw new Error('Année scolaire introuvable');
  if (year?.closed_at) throw new Error('Année scolaire clôturée : importation impossible');
  const list = db.prepare('SELECT id, name FROM classes WHERE year_id=? AND archived=0').all(year?.id ?? -1);
  const classes = new Map(list.map((c) => [norm(c.name), c.id]));
  const ids = new Set(list.map((c) => c.id));
  const out = [];
  const seen = new Set();
  rows.slice(1).forEach((r, i) => {
    const get = (k) => (idx[k] === undefined ? '' : String(r[idx[k]] ?? '').trim().slice(0, 200));
    const line = i + 2, errs = [];
    const rec = { massar: get('massar').toUpperCase() || null, last_name: get('last_name'), first_name: get('first_name'), birth_place: get('birth_place') || null, address: get('address') || null,
      parent_name: get('parent_name') || null, parent_phone: get('parent_phone') || null };
    if (!rec.last_name || !rec.first_name) errs.push('Nom ou prénom manquant');
    if (rec.massar && !/^[A-Za-z]\d{8,10}$/.test(rec.massar)) errs.push(`Code Massar inattendu (${rec.massar})`);
    if (rec.massar && seen.has(rec.massar)) errs.push('Code Massar en double dans le fichier'); else if (rec.massar) seen.add(rec.massar);
    rec.birth_date = parseDate(cellDate(get('birth_date'))); if (rec.birth_date === undefined) { errs.push('Date de naissance invalide'); rec.birth_date = null; }
    rec.gender = parseGender(get('gender')); if (rec.gender === undefined) { errs.push('Sexe invalide'); rec.gender = null; }
    const cls = get('class');
    rec.class_id = null;
    if (cls) {
      const chosen = Number(classMap?.[cls]);
      rec.class_id = ids.has(chosen) ? chosen : classes.get(norm(cls)) ?? null;
      if (!rec.class_id) errs.push(`Classe inconnue : ${cls}`);
    }
    const existing = rec.massar ? db.prepare('SELECT * FROM students WHERE massar=? COLLATE NOCASE').get(rec.massar) : null;
    const parent = rec.parent_phone ? db.prepare('SELECT id, first_name, last_name FROM parents WHERE phone=?').get(rec.parent_phone) : null;
    out.push({ line, rec, class_name: cls, errors: errs, action: errs.length ? 'error' : existing ? 'update' : 'create', existing, existing_id: existing?.id ?? null, parent });
  });
  return { rows: out, year_id: year?.id ?? null, columns: Object.fromEntries(Object.entries(idx).map(([k, v]) => [k, rows[0][v]])) };
}

const FILL = ['gender', 'birth_date', 'birth_place', 'address', 'class_id'];
/** Champs que le fichier changerait sur une fiche existante (une cellule vide ne remplace rien). */
function changesOf(x, old) {
  const className = (id) => (id ? db.prepare('SELECT name FROM classes WHERE id=?').get(id)?.name ?? String(id) : '');
  return ['last_name', 'first_name', ...FILL].filter((k) => x[k] != null && x[k] !== '' && x[k] !== old[k]).map((k) => ({
    field: k, current: k === 'class_id' ? className(old[k]) : old[k] ?? '', file: k === 'class_id' ? className(x[k]) : x[k],
  }));
}
/** decision : 'skip' | 'fill' (champs vides seulement) | 'overwrite'. */
function updateStudent(x, sid, decision) {
  if (decision === 'fill') {
    db.prepare(`UPDATE students SET ${FILL.map((k) => `${k}=COALESCE(${k},?)`).join(',')} WHERE id=?`).run(...FILL.map((k) => x[k]), sid);
  } else {
    db.prepare(`UPDATE students SET last_name=?, first_name=?, ${FILL.map((k) => `${k}=COALESCE(?,${k})`).join(',')} WHERE id=?`)
      .run(x.last_name, x.first_name, ...FILL.map((k) => x[k]), sid);
  }
}
const insertStudent = (x) => Number(db.prepare(`INSERT INTO students(massar,first_name,last_name,gender,birth_date,birth_place,address,class_id,status,enrolled_on) VALUES (?,?,?,?,?,?,?,?, 'inscrit', date('now'))`)
  .run(x.massar, x.first_name, x.last_name, x.gender, x.birth_date, x.birth_place, x.address, x.class_id).lastInsertRowid);
function createParent(x) {
  const parts = x.parent_name.split(/\s+/);
  return Number(db.prepare('INSERT INTO parents(first_name,last_name,phone) VALUES (?,?,?)')
    .run(parts.slice(1).join(' ') || parts[0], parts.length > 1 ? parts[0] : x.last_name, x.parent_phone).lastInsertRowid);
}
const link = (sid, pid) => db.prepare('INSERT OR IGNORE INTO student_parents(student_id,parent_id,relation) VALUES (?,?,?)').run(sid, pid, 'parent').changes;

/* ============ Sauvegardes : voir src/backup.js ============ */
export { makeBackup, listBackups, backupDir } from '../backup.js';

export function registerImportBackup(api) {
  const bigJson = express.json({ limit: '6mb' });
  const canImport = (u) => ['admin', 'directeur', 'secretaire'].includes(u.role);

  api.post('/import/students', bigJson, (req, res) => {
    if (!canImport(req.user)) return err(res, 403, 'Accès refusé');
    try {
      const body = req.body || {};
      const { csv, commit } = body;
      // Ancien format { csv } conservé ; l'assistant envoie les lignes déjà lues et ses choix explicites.
      const wizard = Array.isArray(body.rows);
      if (wizard && !body.rows.every((r) => Array.isArray(r) && r.length <= 100)) throw new Error('Fichier illisible');
      const a = wizard ? analyse(body.rows, { mapping: body.mapping || {}, yearId: Number(body.year_id) || null, classMap: body.class_map || {} }) : analyse(parseCSV(csv));
      const summary = { create: 0, update: 0, error: 0 };
      a.rows.forEach((r) => { summary[r.action]++; });
      const result = { created: 0, updated: 0, skipped: 0, parents: 0 };
      if (commit) {
        if (wizard && body.confirm_overwrite !== true && a.rows.some((r) => r.action === 'update' && body.decisions?.[r.line] === 'overwrite')) {
          return err(res, 409, 'Confirmez explicitement le remplacement des fiches existantes');
        }
        if (summary.error && !(wizard && body.skip_errors === true)) return err(res, 400, `${summary.error} ligne(s) en erreur : corrigez le fichier ou retirez-les avant d'importer`);
        const decisions = body.decisions || {}, links = new Set((Array.isArray(body.links) ? body.links : []).map(Number));
        tx(() => {
          for (const r of a.rows) {
            if (r.action === 'error') continue;
            const x = r.rec;
            let sid = r.existing_id;
            if (sid) {
              // L'ancien format n'a aucune confirmation : il ne modifie jamais une fiche existante.
              const decision = wizard && ['fill', 'overwrite'].includes(decisions[r.line]) ? decisions[r.line] : 'skip';
              if (decision !== 'skip') { updateStudent(x, sid, decision); result.updated++; } else result.skipped++;
            } else { sid = insertStudent(x); result.created++; }
            // Un parent déjà connu n'est rattaché qu'après confirmation explicite dans l'assistant.
            if (wizard) {
              if (r.parent) { if (links.has(r.line)) result.parents += link(sid, r.parent.id); }
              else if (x.parent_name && !r.existing_id && body.create_parents !== false) {
                const known = x.parent_phone ? db.prepare('SELECT id FROM parents WHERE phone=?').get(x.parent_phone) : null;
                result.parents += link(sid, known?.id ?? createParent(x));
              }
            } else if (x.parent_name && !r.existing_id) result.parents += link(sid, r.parent?.id ?? createParent(x));
          }
          db.prepare('INSERT INTO import_runs(user_id,filename,year_id,total,created,updated,skipped,errors,parents) VALUES (?,?,?,?,?,?,?,?,?)')
            .run(req.user.id, String(body.filename || 'import.csv').slice(0, 160), a.year_id, a.rows.length, result.created, result.updated, result.skipped, summary.error, result.parents);
          audit(req.user, 'import', 'students', null, { ...result, errors: summary.error });
        });
      }
      res.json({ committed: !!commit, summary, result, columns: a.columns, rows: a.rows.slice(0, wizard ? 5000 : 300).map((r) => ({
        line: r.line, action: r.action, errors: r.errors, name: `${r.rec.last_name} ${r.rec.first_name}`, massar: r.rec.massar, class_name: r.class_name,
        existing: r.existing ? `${r.existing.last_name} ${r.existing.first_name}` : null, changes: r.action === 'update' ? changesOf(r.rec, r.existing) : [], parent: r.parent ? `${r.parent.last_name} ${r.parent.first_name}` : null,
      })) });
    } catch (e) { err(res, 400, e.message.includes('UNIQUE') ? 'Doublon de code Massar' : e.message); }
  });

  api.get('/import/history', (req, res) => {
    if (!canImport(req.user)) return err(res, 403, 'Accès refusé');
    res.json(db.prepare('SELECT r.*, u.name AS author, y.label AS year FROM import_runs r LEFT JOIN users u ON u.id=r.user_id LEFT JOIN years y ON y.id=r.year_id ORDER BY r.id DESC LIMIT 100').all());
  });

  /* sauvegardes (admin) */
  const adminOnly = (req, res) => { if (req.user.role !== 'admin') { err(res, 403, 'Accès refusé'); return false; } return true; };
  api.get('/backups', (req, res) => { if (adminOnly(req, res)) res.json(listBackups()); });
  api.get('/backups/status', (req, res) => { if (adminOnly(req, res)) res.json(backupStatus()); });
  api.put('/backups/settings', (req, res) => {
    if (!adminOnly(req, res)) return;
    const dir = String(req.body?.copy_dir ?? '').trim();
    if (dir && (dir.length > 300 || /[\0<>|"*?]/.test(dir))) return err(res, 400, 'Chemin invalide');
    setSetting('backup_copy_dir', dir || null);
    audit(req.user, 'backup-settings', null, null, { copy_dir: dir || null });
    res.json({ ok: true, ...backupStatus() });
  });
  api.post('/backups', (req, res) => {
    if (!adminOnly(req, res)) return;
    try { const f = makeBackup('manuel'); audit(req.user, 'backup', null, null, { file: path.basename(f) }); res.status(201).json({ name: path.basename(f) }); } catch (e) { err(res, 500, 'Sauvegarde impossible : ' + e.message); }
  });
  api.get('/backups/:name', (req, res) => {
    if (!adminOnly(req, res)) return;
    const name = req.params.name;
    if (!isBackupName(name)) return err(res, 400, 'Nom invalide');
    const p = path.join(backupDir, name);
    if (!fs.existsSync(p)) return err(res, 404, 'Introuvable');
    audit(req.user, 'backup-download', null, null, { file: name });
    res.download(p, name);
  });
  /** Restauration : demandée ici, appliquée au redémarrage du service (le serveur s'arrête avec le code 75 ; le lanceur le relance). */
  api.post('/backups/:name/restore', (req, res) => {
    if (!adminOnly(req, res)) return;
    const name = req.params.name;
    if (!isBackupName(name) || !fs.existsSync(path.join(backupDir, name))) return err(res, 404, 'Sauvegarde introuvable');
    if (req.body?.confirm !== 'RESTAURER') return err(res, 400, 'Confirmation requise : saisissez RESTAURER');
    const u = db.prepare('SELECT password_hash FROM users WHERE id=?').get(req.user.id);
    if (!verifyPassword(String(req.body?.password || ''), u.password_hash)) return err(res, 400, 'Mot de passe incorrect');
    try { verifyDatabaseFile(path.join(backupDir, name)); } catch (e) { return err(res, 400, 'Sauvegarde inutilisable : ' + e.message); }
    fs.writeFileSync(pendingFile(dataDir), JSON.stringify({ file: name, by: req.user.id, at: new Date().toISOString() }));
    audit(req.user, 'backup-restore-requested', null, null, { file: name });
    res.json({ ok: true, restarting: true, message: 'Restauration programmée : le service redémarre.' });
    setTimeout(() => process.exit(75), 400);
  });
}
