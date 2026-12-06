import { db } from './db.js';
import { can, audit } from './auth.js';

export const err = (res, code, msg) => res.status(code).json({ error: msg });
export const today = () => new Date().toISOString().slice(0, 10);
export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const inList = (ids) => ids.map(() => '?').join(',') || 'NULL';
export const T = (req = false, max = 200) => ({ t: 't', req, max });
export const I = (req = false) => ({ t: 'i', req });
export const R = (req = false) => ({ t: 'r', req });
export const D = (req = false) => ({ t: 'd', req });
export const B = () => ({ t: 'b' });
export const E = (list, req = false) => ({ t: 'e', list, req });

export function coerce(def, v, name) {
  if (v === undefined || v === null || v === '') {
    if (def.req) throw new Error(`Champ requis : ${name}`);
    return null;
  }
  switch (def.t) {
    case 't': {
      const s = String(v).trim();
      if (def.req && !s) throw new Error(`Champ requis : ${name}`);
      if (s.length > def.max) throw new Error(`Champ trop long : ${name}`);
      return s;
    }
    case 'i': { const n = Number(v); if (!Number.isInteger(n)) throw new Error(`Entier attendu : ${name}`); return n; }
    case 'r': { const n = Number(v); if (!Number.isFinite(n)) throw new Error(`Nombre attendu : ${name}`); return n; }
    case 'd': if (!isDate(v)) throw new Error(`Date invalide (AAAA-MM-JJ) : ${name}`); return v;
    case 'b': return v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0;
    case 'e': if (!def.list.includes(v)) throw new Error(`Valeur invalide : ${name}`); return v;
    default: throw new Error('type inconnu');
  }
}

export function pick(def, body, partial) {
  const out = {};
  for (const [k, d] of Object.entries(def.f)) {
    if (partial && !(k in body)) continue;
    out[k] = coerce(d, body[k], k);
  }
  return out;
}


export function dbMsg(e) {
  const m = String(e.message || e);
  if (m.includes('UNIQUE')) return 'Valeur déjà utilisée (doublon)';
  if (m.includes('FOREIGN KEY')) return 'Élément lié à d\'autres données';
  if (m.includes('CHECK')) return 'Valeur hors limites';
  return m;
}


export function mountCrud(router, name, def) {
  router.get(`/${name}`, (req, res) => {
    if (!can(req.user, name, 'read')) return err(res, 403, 'Accès refusé');
    const where = [], params = [];
    const sc = def.scope ? def.scope(req.user) : null;
    if (sc) { where.push(sc.where); params.push(...sc.params); }
    for (const k of Object.keys(def.f)) {
      if (k.endsWith('_id') && req.query[k] !== undefined && req.query[k] !== '') { where.push(`${k}=?`); params.push(Number(req.query[k])); }
    }
    for (const k of def.filters || []) if (req.query[k]) { where.push(`${k}=?`); params.push(String(req.query[k])); }
    if (req.query.q && def.search) {
      where.push('(' + def.search.map((c) => `${c} LIKE ?`).join(' OR ') + ')');
      def.search.forEach(() => params.push(`%${String(req.query.q).slice(0, 60)}%`));
    }
    const limit = Math.min(Number(req.query.limit) || 1000, 1000);
    const rows = db.prepare(`SELECT * FROM ${def.table}${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY ${def.order} LIMIT ${limit}`).all(...params);
    if (def.afterList) return res.json(def.afterList(rows, req.user));
    res.json(rows);
  });

  if (!def.pk) {
    router.get(`/${name}/:id`, (req, res) => {
      if (!can(req.user, name, 'read')) return err(res, 403, 'Accès refusé');
      const sc = def.scope ? def.scope(req.user) : null;
      const row = db.prepare(`SELECT * FROM ${def.table} WHERE id=?${sc ? ' AND ' + sc.where : ''}`).get(Number(req.params.id), ...(sc ? sc.params : []));
      row ? res.json(def.afterList ? def.afterList([row], req.user)[0] : row) : err(res, 404, 'Introuvable');
    });
    router.post(`/${name}`, (req, res) => {
      if (!can(req.user, name, 'write')) return err(res, 403, 'Accès refusé');
      try {
        const data = pick(def, req.body || {}, false);
        if (def.beforeInsert) def.beforeInsert(data);
        const cols = Object.keys(data);
        const r = db.prepare(`INSERT INTO ${def.table}(${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map((c) => data[c]));
        audit(req.user, 'create', name, Number(r.lastInsertRowid));
        res.status(201).json({ id: Number(r.lastInsertRowid) });
      } catch (e) { err(res, 400, dbMsg(e)); }
    });
    router.put(`/${name}/:id`, (req, res) => {
      if (!can(req.user, name, 'write')) return err(res, 403, 'Accès refusé');
      try {
        const data = pick(def, req.body || {}, true);
        const cols = Object.keys(data);
        if (!cols.length) return err(res, 400, 'Rien à modifier');
        const r = db.prepare(`UPDATE ${def.table} SET ${cols.map((c) => `${c}=?`).join(',')} WHERE id=?`).run(...cols.map((c) => data[c]), Number(req.params.id));
        if (!r.changes) return err(res, 404, 'Introuvable');
        audit(req.user, 'update', name, Number(req.params.id));
        res.json({ ok: true });
      } catch (e) { err(res, 400, dbMsg(e)); }
    });
    router.delete(`/${name}/:id`, (req, res) => {
      if (!can(req.user, name, 'write')) return err(res, 403, 'Accès refusé');
      try {
        const r = db.prepare(`DELETE FROM ${def.table} WHERE id=?`).run(Number(req.params.id));
        if (!r.changes) return err(res, 404, 'Introuvable');
        audit(req.user, 'delete', name, Number(req.params.id));
        res.json({ ok: true });
      } catch (e) { err(res, 400, dbMsg(e)); }
    });
  }
}

