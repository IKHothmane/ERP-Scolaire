import { db, tx } from './db.js';
import { can, audit } from './auth.js';

export const err = (res, code, msg) => res.status(code).json({ error: msg });
export const today = () => new Date().toISOString().slice(0, 10);
export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const inList = (ids) => ids.map(() => '?').join(',') || 'NULL';
export const round2 = (x) => {
  const n = Number(x);
  if (!Number.isFinite(n)) return n;
  const s = String(n);
  return s.includes('e') ? Math.round(n * 100) / 100 : Number(Math.round(Number(s + 'e2')) + 'e-2');
};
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

/** Erreur métier portant un code HTTP (409 conflit, 403 interdit, ...). */
export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export const sendErr = (res, e) => err(res, e.status || 400, e.status ? e.message : dbMsg(e));

/** Pagination commune : limit (défaut 1000, plafond `max`), offset. Le total réel est annoncé dans l'en-tête X-Total-Count. */
export function pageParams(req, max = 5000, def = 1000) {
  const limit = Math.min(Math.max(Math.floor(Number(req.query.limit)) || def, 1), max);
  const offset = Math.max(Math.floor(Number(req.query.offset)) || 0, 0);
  return { limit, offset };
}

/**
 * CRUD générique. Crochets facultatifs de la définition :
 *  scope(user) -> {where, params} ; afterList(rows, user) ; beforeInsert(data, req) ; afterInsert(id, data, req) ;
 *  beforeUpdate(data, existing, req) ; beforeDelete(row, req).
 * Les crochets s'exécutent dans la transaction et peuvent lever HttpError(409, ...).
 * Modifications et suppressions sont journalisées avec leur contenu.
 */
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
    const { limit, offset } = pageParams(req);
    const w = where.length ? ' WHERE ' + where.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) c FROM ${def.table}${w}`).get(...params).c;
    const rows = db.prepare(`SELECT * FROM ${def.table}${w} ORDER BY ${def.order} LIMIT ${limit} OFFSET ${offset}`).all(...params);
    res.set('X-Total-Count', String(total));
    if (def.afterList) return res.json(def.afterList(rows, req.user));
    res.json(rows);
  });

  if (!def.pk) {
    router.get(`/${name}/:id`, (req, res, next) => {
      if (!/^\d+$/.test(req.params.id)) return next(); // laisse passer les sous-routes (/timetable/config…)
      if (!can(req.user, name, 'read')) return err(res, 403, 'Accès refusé');
      const sc = def.scope ? def.scope(req.user) : null;
      const row = db.prepare(`SELECT * FROM ${def.table} WHERE id=?${sc ? ' AND ' + sc.where : ''}`).get(Number(req.params.id), ...(sc ? sc.params : []));
      row ? res.json(def.afterList ? def.afterList([row], req.user)[0] : row) : err(res, 404, 'Introuvable');
    });
    router.post(`/${name}`, (req, res) => {
      if (!can(req.user, name, 'write')) return err(res, 403, 'Accès refusé');
      try {
        const data = pick(def, req.body || {}, false);
        let id;
        tx(() => {
          if (def.beforeInsert) def.beforeInsert(data, req);
          const cols = Object.keys(data);
          const r = db.prepare(`INSERT INTO ${def.table}(${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map((c) => data[c]));
          id = Number(r.lastInsertRowid);
          if (def.afterInsert) def.afterInsert(id, data, req);
        });
        audit(req.user, 'create', name, id);
        res.status(201).json({ id });
      } catch (e) { sendErr(res, e); }
    });
    router.put(`/${name}/:id`, (req, res, next) => {
      if (!/^\d+$/.test(req.params.id)) return next(); // laisse passer les sous-routes (/timetable/config…)
      if (!can(req.user, name, 'write')) return err(res, 403, 'Accès refusé');
      try {
        const id = Number(req.params.id);
        const data = pick(def, req.body || {}, true);
        if (!Object.keys(data).length) return err(res, 400, 'Rien à modifier');
        const existing = db.prepare(`SELECT * FROM ${def.table} WHERE id=?`).get(id);
        if (!existing) return err(res, 404, 'Introuvable');
        tx(() => {
          if (def.beforeUpdate) def.beforeUpdate(data, existing, req);
          const cols = Object.keys(data);
          db.prepare(`UPDATE ${def.table} SET ${cols.map((c) => `${c}=?`).join(',')} WHERE id=?`).run(...cols.map((c) => data[c]), id);
        });
        audit(req.user, 'update', name, id, { set: data });
        res.json({ ok: true });
      } catch (e) { sendErr(res, e); }
    });
    router.delete(`/${name}/:id`, (req, res, next) => {
      if (!/^\d+$/.test(req.params.id)) return next(); // laisse passer les sous-routes (/timetable/config…)
      if (!can(req.user, name, 'write')) return err(res, 403, 'Accès refusé');
      try {
        const id = Number(req.params.id);
        const row = db.prepare(`SELECT * FROM ${def.table} WHERE id=?`).get(id);
        if (!row) return err(res, 404, 'Introuvable');
        tx(() => {
          if (def.beforeDelete) def.beforeDelete(row, req);
          db.prepare(`DELETE FROM ${def.table} WHERE id=?`).run(id);
        });
        audit(req.user, 'delete', name, id, { deleted: row });
        res.json({ ok: true });
      } catch (e) { sendErr(res, e); }
    });
  }
}
