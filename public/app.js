import { workspace } from './workspace.js';
import { renderDashboard } from './dashboard.js';
/* ERP Scolaire - interface (vanilla JS, DOM sans innerHTML : pas d'injection possible) */
const $app = document.getElementById('app');
let ME = null;
let LANG = localStorage.getItem('lang') || 'fr';

const AR = {
  'Tableau de bord': 'لوحة القيادة', 'Élèves': 'التلاميذ', 'Parents': 'الآباء', 'Enseignants': 'الأساتذة', 'Personnel': 'الموظفون', 'Classes': 'الأقسام',
  'Matières': 'المواد', 'Emploi du temps': 'استعمال الزمن', 'Absences': 'الغياب', 'Notes': 'النقط', 'Bulletins': 'بيانات النقط', 'Finances': 'المالية',
  'Bibliothèque': 'المكتبة', 'Annonces': 'الإعلانات', 'Utilisateurs': 'المستخدمون', 'Journal': 'السجل', 'Établissement': 'المؤسسة', 'Déconnexion': 'خروج',
  'Transport': 'النقل المدرسي', 'Discipline': 'الانضباط', 'E-learning': 'التعليم عن بعد', 'Visioconférence': 'المحاضرات المرئية', 'Messagerie': 'المراسلة', 'Comptabilité': 'المحاسبة', 'Documents': 'الوثائق', 'Import Massar': 'استيراد مسار', 'Sauvegardes': 'النسخ الاحتياطية',
  'Enregistrer': 'حفظ', 'Annuler': 'إلغاء', 'Ajouter': 'إضافة', 'Modifier': 'تعديل', 'Supprimer': 'حذف', 'Rechercher': 'بحث', 'Imprimer': 'طباعة',
};
Object.assign(AR, {
  "Scolarité": "الشؤون الدراسية",
  "Gestion": "التدبير",
  "Communication": "التواصل",
  "Administration": "الإدارة",
  "Navigation": "التنقل",
  "Afficher ou réduire le menu": "عرض القائمة أو طيها",
  "Favoris": "المفضلة",
  "Ajouter ou retirer des favoris": "إضافة إلى المفضلة أو إزالتها",
  "Rechercher une page": "البحث عن صفحة",
  "Recherche globale": "البحث العام",
  "Aucun résultat": "لا توجد نتائج",
  "Dossiers élèves": "ملفات التلاميذ",
  "Chargement…": "جارٍ التحميل…",
  "Année scolaire": "السنة الدراسية",
  "Le serveur utilise une ancienne version du tableau de bord. Redémarrez le serveur local, puis rechargez la page.": "يستخدم الخادم إصدارًا قديمًا من لوحة القيادة. أعد تشغيل الخادم المحلي ثم حدّث الصفحة.",
  "Notifications": "الإشعارات",
  "Compte utilisateur": "حساب المستخدم",
  "Changer de langue": "تغيير اللغة",
  "Mot de passe": "كلمة المرور",
  "Fil d’Ariane": "مسار التنقل",
  "Pilotage": "الإدارة المدرسية",
  "Fermer le menu": "إغلاق القائمة",
  "ERP Scolaire": "الإدارة المدرسية",
  "Administrateur": "مدير النظام",
  "Directeur": "المدير",
  "Secrétaire": "السكرتير",
  "Comptable": "المحاسب",
  "Enseignant": "الأستاذ",
  "Parent": "ولي الأمر",
  "Élève": "التلميذ",
  "Période": "الفترة",
  "Cycle": "السلك",
  "Classe": "القسم",
  "Personnaliser": "تخصيص",
  "Exporter": "تصدير",
  "Imprimer / PDF": "طباعة / PDF",
  "Filtres": "التصفية",
  "Tous les cycles": "جميع الأسلاك",
  "Toutes les classes": "جميع الأقسام",
  "Année entière": "السنة كاملة",
  "Semestre 1": "الأسدوس الأول",
  "Semestre 2": "الأسدوس الثاني",
  "Primaire": "الابتدائي",
  "Collège": "الإعدادي",
  "Lycée": "الثانوي التأهيلي",
  "Licence d’évaluation": "رخصة تجريبية",
  "jours restants": "أيام متبقية",
  "Licence expirée · lecture seule": "انتهت الرخصة · القراءة فقط",
  "Licence": "الرخصة",
  "Gérer la licence": "إدارة الرخصة",
  "Effectifs": "الأعداد",
  "Mois": "الشهر",
  "Voir les valeurs": "عرض القيم",
  "Encaissements mensuels": "المقبوضات الشهرية",
  "Paiements valides par mois · MAD": "الدفعات المعتمدة حسب الشهر · درهم",
  "Situation financière": "الوضع المالي",
  "Factures émises sur la période": "الفواتير الصادرة خلال الفترة",
  "Taux de recouvrement": "نسبة التحصيل",
  "Facturé": "المبلغ المفوتر",
  "Encaissé": "المبلغ المحصل",
  "Reste à encaisser": "المبلغ المتبقي",
  "Échéances futures": "المبالغ المستحقة مستقبلاً",
  "Effectifs par niveau": "الأعداد حسب المستوى",
  "Évolution des inscriptions": "تطور التسجيلات",
  "Dates d’entrée enregistrées": "تواريخ التسجيل المسجلة",
  "Présence": "الحضور",
  "Retards": "التأخرات",
  "Taux de présence": "نسبة الحضور",
  "Le total des présences n’est pas enregistré.": "إجمالي الحضور غير مسجل.",
  "Résultats scolaires": "النتائج الدراسية",
  "Taux de réussite": "نسبة النجاح",
  "Élèves évalués": "التلاميذ المقيّمون",
  "Moyenne ≥ 10/20": "المعدل ≥ 10/20",
  "Alertes et impayés": "التنبيهات والفواتير غير المسددة",
  "Factures en retard": "الفواتير المتأخرة",
  "Consulter les factures": "عرض الفواتير",
  "Calendrier scolaire": "التقويم المدرسي",
  "Début de période": "بداية الفترة",
  "Fin de période": "نهاية الفترة",
  "Échéances à encaisser": "مواعيد التحصيل",
  "Tâches administratives": "المهام الإدارية",
  "Suivre les factures en retard": "متابعة الفواتير المتأخرة",
  "Suivre les prêts en cours": "متابعة الإعارات الجارية",
  "Activités récentes": "الأنشطة الأخيرة",
  "Début du semestre 2": "بداية الأسدوس الثاني",
  "Montant en retard": "المبلغ المتأخر",
  "Prévisions d’encaissement": "توقعات التحصيل",
  "Soldes dus par mois d’échéance · MAD": "الأرصدة المستحقة حسب شهر الاستحقاق · درهم",
  "Appels comptabilisés": "عمليات تسجيل الحضور المحتسبة",
  "Aucun appel avec effectif enregistré.": "لا توجد عمليات حضور بإجمالي مسجل.",
  "Mes enfants": "أبنائي",
  "Mon dossier": "ملفي",
  "Mes classes": "أقسامي",
  "Scolarité et paiements": "الرسوم المدرسية والدفعات",
  "Solde à régler": "الرصيد المطلوب سداده",
  "Aucune annonce": "لا توجد إعلانات",
  "Actions rapides": "إجراءات سريعة",
  "Aucune donnée pour cette période": "لا توجد بيانات لهذه الفترة"
});
const t = (s) => (LANG === 'ar' && AR[s]) || s;

/* ---------- helpers ---------- */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
async function api(path, opts = {}) {
  const res = await fetch('/api' + path, { method: opts.method || 'GET', headers: opts.body ? { 'Content-Type': 'application/json' } : {}, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let data = null; try { data = await res.json(); } catch { /* vide */ }
  if (res.status === 401 && !path.startsWith('/auth') && !path.startsWith('/setup')) { ME = null; render(); throw new Error('Session expirée'); }
  if (!res.ok) { const e = new Error((data && data.error) || `Erreur ${res.status}`); e.status = res.status; throw e; }
  const total = res.headers.get('X-Total-Count');
  if (total != null && Array.isArray(data)) Object.defineProperty(data, 'total', { value: Number(total) });
  return data;
}
const money = (n) => (Number(n) || 0).toLocaleString('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD';
const fdate = (d) => (d ? d.split('-').reverse().join('/') : '');
const todayIso = () => new Date().toISOString().slice(0, 10);
const CYCLE = { primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' };
const ROLE = { admin: 'Administrateur', directeur: 'Directeur', secretaire: 'Secrétaire', comptable: 'Comptable', enseignant: 'Enseignant', parent: 'Parent', eleve: 'Élève' };
const isStaff = () => ['admin', 'directeur', 'secretaire', 'comptable'].includes(ME.role);
const can = (...roles) => roles.includes(ME.role);
const pill = (txt, kind) => h('span', { class: 'pill ' + kind }, txt);

function toast(msg, bad) { const e = h('div', { class: bad ? 'err' : 'ok-msg' }, msg); document.querySelector('.content')?.prepend(e); setTimeout(() => e.remove(), 4000); }

function modal(title, bodyNodes, onSave, saveLabel = 'Enregistrer') {
  const errBox = h('div');
  const m = h('div', { class: 'modal' });
  const close = () => m.remove();
  const save = h('button', { onclick: async () => { errBox.replaceChildren(); try { await onSave(); close(); } catch (e) { errBox.replaceChildren(h('div', { class: 'err' }, e.message)); } } }, saveLabel);
  m.append(h('div', { class: 'm' }, h('h3', {}, title), errBox, ...[].concat(bodyNodes), onSave ? h('div', { class: 'foot' }, h('button', { class: 'sec', onclick: close }, t('Annuler')), save) : h('div', { class: 'foot' }, h('button', { class: 'sec', onclick: close }, 'Fermer'))));
  m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
  document.body.append(m);
  return close;
}

/** Build a form from field defs; returns {nodes, values()} */
async function buildForm(fields, data = {}) {
  const inputs = {};
  const nodes = [];
  const row = h('div', { class: 'row' });
  for (const f of fields) {
    let input;
    if (f.type === 'select') {
      input = h('select', {}, h('option', { value: '' }, '—'));
      const opts = f.options || (await f.load());
      for (const o of opts) input.append(h('option', { value: o.value }, o.label));
    } else if (f.type === 'textarea') input = h('textarea', { rows: 3 });
    else input = h('input', { type: f.type || 'text', step: f.type === 'number' ? 'any' : null });
    if (data[f.k] != null) input.value = data[f.k]; else if (f.def != null) input.value = f.def;
    inputs[f.k] = input;
    row.append(h('div', { class: f.full ? 'full' : '' }, h('label', {}, f.label + (f.req ? ' *' : '')), input));
  }
  nodes.push(row);
  return { nodes, values: () => Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value === '' ? null : i.value])) };
}

const PAGE = 100;
/** Barre de pagination : go(offset) est appelé au changement de page. */
function pager(total, offset, go) {
  if (!total || total <= PAGE) return h('span');
  const pages = Math.ceil(total / PAGE), cur = Math.floor(offset / PAGE) + 1;
  return h('div', { class: 'bar', style: 'margin-top:10px;align-items:center' },
    h('button', { class: 'sec sm', disabled: cur <= 1, onclick: () => go((cur - 2) * PAGE) }, '‹'),
    h('span', { class: 'muted' }, `Page ${cur} / ${pages} — ${total} enregistrements`),
    h('button', { class: 'sec sm', disabled: cur >= pages, onclick: () => go(cur * PAGE) }, '›'));
}

const opt = (rows, label, value = 'id') => rows.map((r) => ({ value: r[value], label: typeof label === 'function' ? label(r) : r[label] }));
const loaders = {
  classes: async () => opt(await api('/classes'), 'name'),
  levels: async () => opt(await api('/levels'), 'name'),
  subjects: async () => opt(await api('/subjects'), 'name'),
  teachers: async () => opt(await api('/teachers'), (r) => `${r.last_name} ${r.first_name}`),
  years: async () => opt(await api('/years'), 'label'),
  students: async () => opt(await api('/students?limit=5000'), (r) => `${r.last_name} ${r.first_name}`),
};

/* ---------- generic list page ---------- */
function listPage(cfg) {
  return async (root, initialSearch) => {
    const canW = cfg.write ? can(...cfg.write) : false;
    root.append(h('h1', { class: 't' }, t(cfg.title)));
    const q = h('input', { placeholder: t('Rechercher') + '...', class: 'grow', value: cfg.search ? initialSearch : null });
    const bar = h('div', { class: 'bar' });
    if (cfg.search) bar.append(q);
    const filters = {};
    for (const f of cfg.filters || []) {
      const s = h('select', {}, h('option', { value: '' }, f.label));
      for (const o of await f.load()) s.append(h('option', { value: o.value }, o.label));
      filters[f.k] = s; bar.append(s);
    }
    if (canW) bar.append(h('button', { onclick: () => edit() }, '+ ' + t('Ajouter')));
    const box = h('div', { class: 'tw' });
    const pg = h('div');
    root.append(bar, box, pg);
    let offset = 0;

    async function load(keepOffset) {
      if (keepOffset !== true) offset = 0;
      const p = new URLSearchParams();
      p.set('limit', String(PAGE)); p.set('offset', String(offset));
      if (q.value) p.set('q', q.value);
      for (const [k, s] of Object.entries(filters)) if (s.value) p.set(k, s.value);
      const rows = await api(`/${cfg.endpoint}?${p}`);
      pg.replaceChildren(pager(rows.total, offset, (o) => { offset = o; load(true); }));
      const lookups = {};
      for (const c of cfg.cols) if (c.lookup) lookups[c.k] = Object.fromEntries((await loaders[c.lookup]()).map((o) => [o.value, o.label]));
      const tb = h('tbody');
      for (const r of rows) {
        const tr = h('tr');
        for (const c of cfg.cols) {
          let v = r[c.k];
          if (c.lookup) v = lookups[c.k][v] ?? '';
          if (c.fmt) v = c.fmt(v, r);
          tr.append(h('td', { class: c.cls }, v == null ? '' : v));
        }
        const acts = h('td', { class: 'right nowrap' });
        for (const a of cfg.actions || []) acts.append(h('button', { class: 'sec sm', onclick: () => a.run(r, () => load(true)) }, a.label), ' ');
        if (canW) acts.append(h('button', { class: 'sec sm', onclick: () => edit(r) }, t('Modifier')), ' ', h('button', { class: 'bad sm', onclick: () => del(r) }, t('Supprimer')));
        tr.append(acts);
        tb.append(tr);
      }
      box.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, ...cfg.cols.map((c) => h('th', {}, c.label)), h('th'))), tb), rows.length ? '' : h('p', { class: 'muted', style: 'padding:14px' }, 'Aucun enregistrement'));
    }
    async function edit(row) {
      const form = await buildForm(cfg.fields, row || {});
      modal((row ? t('Modifier') : t('Ajouter')) + ' — ' + t(cfg.title), form.nodes, async () => {
        const v = form.values();
        const send = (body) => (row ? api(`/${cfg.endpoint}/${row.id}`, { method: 'PUT', body }) : api(`/${cfg.endpoint}`, { method: 'POST', body }));
        try { await send(v); } catch (e) {
          // capacité de classe atteinte ou doublon probable : la direction peut confirmer et forcer
          if (e.status === 409 && cfg.endpoint === 'students' && /complète|doublon/.test(e.message) && confirm(`${e.message}\n\nConfirmer et forcer ?`)) await send({ ...v, force: true });
          else throw e;
        }
        await load(true);
      });
    }
    async function del(row) {
      if (!confirm('Supprimer cet enregistrement ?')) return;
      try { await api(`/${cfg.endpoint}/${row.id}`, { method: 'DELETE' }); await load(true); } catch (e) { toast(e.message, true); }
    }
    let timer; q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 250); });
    Object.values(filters).forEach((s) => s.addEventListener('change', load));
    await load();
  };
}

const F = {
  text: (k, label, req, full) => ({ k, label, req, full }),
  date: (k, label, req) => ({ k, label, req, type: 'date' }),
  num: (k, label, req) => ({ k, label, req, type: 'number' }),
  sel: (k, label, load, req) => ({ k, label, req, type: 'select', load }),
  enum: (k, label, list, req) => ({ k, label, req, type: 'select', options: list.map(([value, label]) => ({ value, label })) }),
};

/* ---------- pages ---------- */
const PAGES = {};

PAGES.dashboard = async (root) => {
  const view = WORKSPACE;
  const year = await view.metadata;
  if (!root.isConnected) return;
  await renderDashboard(root, { h, api, t, lang: LANG, user: ME, year: year.value, allowed: view.allowed, cycleNames: CYCLE, refresh: route });
};

PAGES.students = async (root, initialSearch) => {
  const cfg = {
    title: 'Élèves', endpoint: 'students', search: true, write: ['admin', 'directeur', 'secretaire'],
    filters: [{ k: 'class_id', label: 'Toutes les classes', load: loaders.classes }],
    cols: [{ k: 'massar', label: 'Code Massar' }, { k: 'last_name', label: 'Nom' }, { k: 'first_name', label: 'Prénom' }, { k: 'class_id', label: 'Classe', lookup: 'classes' },
      { k: 'gender', label: 'Sexe' }, { k: 'birth_date', label: 'Naissance', fmt: fdate }, { k: 'status', label: 'Statut', fmt: (v) => pill(v, v === 'inscrit' ? 'ok' : 'mut') }],
    fields: [F.text('first_name', 'Prénom', true), F.text('last_name', 'Nom', true), F.text('first_name_ar', 'الاسم الشخصي'), F.text('last_name_ar', 'الاسم العائلي'), F.text('massar', 'Code Massar'),
      F.enum('gender', 'Sexe', [['M', 'Masculin'], ['F', 'Féminin']]), F.date('birth_date', 'Date de naissance'), F.text('birth_place', 'Lieu de naissance'), F.sel('class_id', 'Classe', loaders.classes),
      F.enum('status', 'Statut', [['preinscrit', 'Pré-inscrit'], ['inscrit', 'Inscrit'], ['radie', 'Radié'], ['diplome', 'Diplômé']], false), F.date('enrolled_on', 'Date d\'inscription'), F.text('address', 'Adresse', false, true)],
    actions: [{ label: 'Dossier', run: async (r) => {
      const s = await api(`/students/${r.id}/full`);
      const att = await api(`/attendance?student_id=${r.id}`);
      const inv = can('admin', 'directeur', 'secretaire', 'comptable') ? await api(`/invoices?student_id=${r.id}`) : [];
      const due = inv.reduce((a, i) => a + i.balance, 0);
      modal(`${s.last_name} ${s.first_name}`, [
        h('p', {}, `Classe : ${s.class_name || '—'} (${s.level_name || ''}) · Massar : ${s.massar || '—'} · Né(e) le ${fdate(s.birth_date)} à ${s.birth_place || '—'}`),
        h('h4', {}, 'Parents / tuteurs'), ...(s.parents.length ? s.parents.map((p) => h('p', {}, `${p.last_name} ${p.first_name} (${p.relation}) — ${p.phone || ''} — ${p.job || ''}`)) : [h('p', { class: 'muted' }, 'Aucun parent lié')]),
        h('h4', {}, 'Assiduité'), h('p', {}, `${att.filter((a) => a.kind === 'absence').length} absence(s), ${att.filter((a) => a.kind === 'retard').length} retard(s)`),
        inv.length ? h('div', {}, h('h4', {}, 'Finances'), h('p', {}, `Reste à payer : `, h('b', {}, money(due)))) : '',
      ].filter(Boolean));
    } }],
  };
  await listPage(cfg)(root, initialSearch);
};

PAGES.parents = listPage({ title: 'Parents', endpoint: 'parents', search: true, write: ['admin', 'directeur', 'secretaire'],
  cols: [{ k: 'last_name', label: 'Nom' }, { k: 'first_name', label: 'Prénom' }, { k: 'cin', label: 'CIN' }, { k: 'phone', label: 'Téléphone' }, { k: 'email', label: 'E-mail' }, { k: 'job', label: 'Profession' }],
  fields: [F.text('first_name', 'Prénom', true), F.text('last_name', 'Nom', true), F.text('cin', 'CIN'), F.text('phone', 'Téléphone'), F.text('email', 'E-mail'), F.text('job', 'Profession'), F.text('address', 'Adresse', false, true)],
  actions: [{ label: 'Lier un élève', run: async (r) => {
    const f = await buildForm([F.sel('student_id', 'Élève', loaders.students, true), F.enum('relation', 'Lien', [['parent', 'Parent'], ['pere', 'Père'], ['mere', 'Mère'], ['tuteur', 'Tuteur']], true)], { relation: 'parent' });
    modal('Lier ' + r.last_name, f.nodes, async () => { const v = f.values(); await api(`/students/${v.student_id}/parents`, { method: 'POST', body: { parent_id: r.id, relation: v.relation } }); });
  } }] });

PAGES.teachers = listPage({ title: 'Enseignants', endpoint: 'teachers', search: true, write: ['admin', 'directeur'],
  cols: [{ k: 'last_name', label: 'Nom' }, { k: 'first_name', label: 'Prénom' }, { k: 'subject_id', label: 'Matière', lookup: 'subjects' }, { k: 'phone', label: 'Téléphone' }, { k: 'email', label: 'E-mail' }, { k: 'hire_date', label: 'Embauche', fmt: fdate }],
  fields: [F.text('first_name', 'Prénom', true), F.text('last_name', 'Nom', true), F.text('cin', 'CIN'), F.text('phone', 'Téléphone'), F.text('email', 'E-mail'), F.sel('subject_id', 'Matière', loaders.subjects), F.date('hire_date', 'Date d\'embauche')] });

PAGES.staff = listPage({ title: 'Personnel', endpoint: 'staff', search: true, write: ['admin', 'directeur'],
  cols: [{ k: 'last_name', label: 'Nom' }, { k: 'first_name', label: 'Prénom' }, { k: 'position', label: 'Fonction' }, { k: 'phone', label: 'Téléphone' }, { k: 'email', label: 'E-mail' }],
  fields: [F.text('first_name', 'Prénom', true), F.text('last_name', 'Nom', true), F.text('cin', 'CIN'), F.text('position', 'Fonction'), F.text('phone', 'Téléphone'), F.text('email', 'E-mail'), F.date('hire_date', 'Date d\'embauche')] });

PAGES.classes = listPage({ title: 'Classes', endpoint: 'classes', write: ['admin', 'directeur', 'secretaire'],
  cols: [{ k: 'name', label: 'Classe' }, { k: 'level_id', label: 'Niveau', lookup: 'levels' }, { k: 'track', label: 'Filière' }, { k: 'main_teacher_id', label: 'Prof. principal', lookup: 'teachers' }, { k: 'room', label: 'Salle' }, { k: 'capacity', label: 'Capacité' }],
  fields: [F.text('name', 'Nom', true), F.sel('year_id', 'Année scolaire', loaders.years, true), F.sel('level_id', 'Niveau', loaders.levels, true), F.text('track', 'Filière'), F.sel('main_teacher_id', 'Professeur principal', loaders.teachers), F.text('room', 'Salle'), F.num('capacity', 'Capacité')],
  actions: [{ label: 'Matières', run: async (r) => {
    const rows = await api(`/classes/${r.id}/subjects`); const teachers = await loaders.teachers(); const subjects = await loaders.subjects();
    const state = rows.map((x) => ({ subject_id: x.subject_id, teacher_id: x.teacher_id }));
    const list = h('div');
    const draw = () => list.replaceChildren(...state.map((s, i) => h('div', { class: 'bar' },
      (() => { const e = h('select', {}); subjects.forEach((o) => e.append(h('option', { value: o.value }, o.label))); e.value = s.subject_id; e.onchange = () => { s.subject_id = Number(e.value); }; return e; })(),
      (() => { const e = h('select', {}, h('option', { value: '' }, '— enseignant —')); teachers.forEach((o) => e.append(h('option', { value: o.value }, o.label))); e.value = s.teacher_id ?? ''; e.onchange = () => { s.teacher_id = e.value ? Number(e.value) : null; }; return e; })(),
      h('button', { class: 'bad sm', onclick: () => { state.splice(i, 1); draw(); } }, '✕'))));
    draw();
    modal(`Matières de ${r.name}`, [list, h('button', { class: 'sec', onclick: () => { state.push({ subject_id: Number(subjects[0].value), teacher_id: null }); draw(); } }, '+ Matière')], async () => { await api(`/classes/${r.id}/subjects`, { method: 'PUT', body: state }); });
  } }] });

PAGES.subjects = async (root) => {
  root.append(h('h1', { class: 't' }, 'Matières et coefficients'));
  const levels = await api('/levels'); const subjects = await api('/subjects'); const ls = await api('/level_subjects');
  const sel = h('select', {}, ...levels.map((l) => h('option', { value: l.id }, `${CYCLE[l.cycle]} — ${l.name}`)));
  const box = h('div', { class: 'tw' });
  const canW = can('admin', 'directeur');
  const draw = () => {
    const lid = Number(sel.value);
    const rows = ls.filter((x) => x.level_id === lid && x.track === '');
    box.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Matière'), h('th', {}, 'Coefficient'), h('th', {}, 'Heures / semaine'), h('th'))),
      h('tbody', {}, ...subjects.map((s) => {
        const cur = rows.find((x) => x.subject_id === s.id);
        const coef = h('input', { type: 'number', step: '0.5', value: cur ? cur.coef : '', disabled: !canW }); const hrs = h('input', { type: 'number', step: '0.5', value: cur ? cur.hours_week : '', disabled: !canW });
        return h('tr', {}, h('td', {}, s.name), h('td', {}, coef), h('td', {}, hrs), h('td', {}, canW ? h('button', { class: 'sec sm', onclick: async () => {
          try { if (coef.value === '') await api(`/level_subjects?level_id=${lid}&subject_id=${s.id}&track=`, { method: 'DELETE' }); else await api('/level_subjects', { method: 'POST', body: { level_id: lid, subject_id: s.id, track: '', coef: coef.value, hours_week: hrs.value || 2 } });
            const n = await api('/level_subjects'); ls.splice(0, ls.length, ...n); toast('Enregistré'); } catch (e) { toast(e.message, true); } } }, 'Enregistrer') : '')); }))));
  };
  sel.addEventListener('change', draw);
  root.append(h('p', { class: 'muted' }, 'Laissez le coefficient vide pour retirer la matière du niveau.'), h('div', { class: 'bar' }, sel), box); draw();
};

PAGES.timetable = async (root) => {
  root.append(h('h1', { class: 't' }, t('Emploi du temps')));
  const classes = await api('/classes');
  const sel = h('select', {}, ...classes.map((c) => h('option', { value: c.id }, c.name)));
  const box = h('div', { class: 'card' });
  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
  async function draw() {
    const rows = await api(`/timetable-view?class_id=${sel.value}`);
    const slots = [...new Set(rows.map((r) => r.start_time + '-' + r.end_time))].sort();
    const grid = h('div', { class: 'tt' }, h('div', { class: 'h' }, ''), ...DAYS.map((d) => h('div', { class: 'h' }, d)));
    for (const sl of slots) {
      grid.append(h('div', { class: 'h' }, sl.replace('-', ' → ')));
      for (let d = 1; d <= 5; d++) {
        const r = rows.find((x) => x.day === d && x.start_time + '-' + x.end_time === sl);
        const cell = r ? h('div', { class: 's' }, h('b', {}, r.subject), h('br'), h('span', { class: 'muted' }, r.teacher || ''), h('br'), h('span', { class: 'muted' }, r.room || '')) : h('div', {}, '');
        if (r && can('admin', 'directeur', 'secretaire')) cell.append(h('button', { class: 'bad sm', onclick: async () => { if (confirm('Retirer ce cours ?')) { await api(`/timetable/${r.id}`, { method: 'DELETE' }); draw(); } } }, '✕'));
        grid.append(cell);
      }
    }
    const acts = can('admin', 'directeur', 'secretaire') ? h('button', { class: 'sec', onclick: async () => {
      const f = await buildForm([F.sel('subject_id', 'Matière', loaders.subjects, true), F.sel('teacher_id', 'Enseignant', loaders.teachers), F.enum('day', 'Jour', DAYS.map((d, i) => [i + 1, d]), true), F.text('start_time', 'Début (HH:MM)', true), F.text('end_time', 'Fin (HH:MM)', true), F.text('room', 'Salle')]);
      modal('Ajouter un cours', f.nodes, async () => { await api('/timetable', { method: 'POST', body: { ...f.values(), class_id: Number(sel.value), day: Number(f.values().day) } }); draw(); });
    } }, '+ Cours') : '';
    box.replaceChildren(rows.length ? grid : h('p', { class: 'muted' }, 'Aucun cours planifié'), h('div', { style: 'margin-top:12px' }, acts));
  }
  sel.addEventListener('change', draw);
  root.append(h('div', { class: 'bar' }, sel), box); await draw();
};

PAGES.attendance = async (root) => {
  root.append(h('h1', { class: 't' }, t('Absences')));
  const classes = await api('/classes');
  if (!classes.length) { root.append(h('p', { class: 'muted' }, 'Aucune classe')); return; }
  const sel = h('select', {}, ...classes.map((c) => h('option', { value: c.id }, c.name)));
  const date = h('input', { type: 'date', value: todayIso() });
  const period = h('select', { title: 'Séance' }, h('option', { value: '0' }, 'Journée'), ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => h('option', { value: String(n) }, `Séance ${n}`)));
  const box = h('div', { class: 'tw' });
  const canW = can('admin', 'directeur', 'secretaire', 'enseignant');
  async function draw() {
    const [studs, recs] = await Promise.all([api(`/classes/${sel.value}/students`), api(`/attendance?class_id=${sel.value}&date=${date.value}`)]);
    const state = new Map(recs.filter((r) => String(r.period ?? 0) === period.value).map((r) => [r.student_id, r]));
    const rows = studs.map((s) => {
      const cur = state.get(s.id);
      const kind = h('select', { disabled: !canW }, h('option', { value: '' }, 'Présent'), h('option', { value: 'absence' }, 'Absent'), h('option', { value: 'retard' }, 'Retard'));
      kind.value = cur ? cur.kind : '';
      const min = h('input', { type: 'number', min: '1', max: '240', placeholder: 'min', value: cur?.minutes ?? '', disabled: !canW, style: 'width:80px' });
      const just = h('input', { type: 'checkbox', checked: cur?.justified ? true : null, disabled: !canW, style: 'width:auto' });
      const reason = h('input', { value: cur?.reason ?? '', placeholder: 'Motif', disabled: !canW });
      return { s, kind, min, just, reason, tr: h('tr', {}, h('td', {}, `${s.last_name} ${s.first_name}`), h('td', {}, kind), h('td', {}, min), h('td', {}, just), h('td', {}, reason)) };
    });
    box.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Élève'), h('th', {}, 'Statut'), h('th', {}, 'Retard (min)'), h('th', {}, 'Justifié'), h('th', {}, 'Motif'))), h('tbody', {}, ...rows.map((r) => r.tr))));
    save.onclick = async () => {
      try {
        const records = rows.filter((r) => r.kind.value).map((r) => ({ student_id: r.s.id, kind: r.kind.value, minutes: r.min.value, justified: r.just.checked, reason: r.reason.value }));
        await api('/attendance/bulk', { method: 'POST', body: { class_id: Number(sel.value), date: date.value, period: Number(period.value), records } }); toast('Appel enregistré');
      } catch (e) { toast(e.message, true); }
    };
  }
  const save = h('button', {}, 'Enregistrer l\'appel');
  [sel, date, period].forEach((e) => e.addEventListener('change', draw));
  root.append(h('div', { class: 'bar' }, sel, date, period, canW ? save : ''), box); await draw();
};

PAGES.grades = async (root) => {
  root.append(h('h1', { class: 't' }, t('Notes')));
  const classes = await api('/classes'); const subjects = await api('/subjects');
  if (!classes.length) { root.append(h('p', { class: 'muted' }, 'Aucune classe')); return; }
  const sel = h('select', {}, ...classes.map((c) => h('option', { value: c.id }, c.name)));
  const sem = h('select', {}, h('option', { value: 1 }, 'Semestre 1'), h('option', { value: 2 }, 'Semestre 2'));
  const list = h('div', { class: 'tw' }); const grid = h('div');
  const canW = can('admin', 'directeur', 'enseignant');
  async function drawList() {
    grid.replaceChildren();
    const rows = await api(`/assessments?class_id=${sel.value}&semester=${sem.value}`);
    list.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Date'), h('th', {}, 'Matière'), h('th', {}, 'Évaluation'), h('th', {}, 'Type'), h('th', {}, 'Coef.'), h('th'))),
      h('tbody', {}, ...rows.map((a) => h('tr', {}, h('td', {}, fdate(a.date)), h('td', {}, a.subject), h('td', {}, a.title), h('td', {}, a.kind), h('td', {}, a.weight), h('td', { class: 'right' }, h('button', { class: 'sec sm', onclick: () => openGrid(a.id) }, canW ? 'Saisir / voir' : 'Voir')))))), rows.length ? '' : h('p', { class: 'muted', style: 'padding:12px' }, 'Aucune évaluation'));
  }
  async function openGrid(id) {
    const { assessment: a, grades } = await api(`/assessments/${id}/grades`);
    const inputs = grades.map((g) => ({ g, v: h('input', { type: 'number', step: '0.25', min: 0, max: a.max_score, value: g.value ?? '', disabled: !canW, style: 'width:90px' }), ab: h('input', { type: 'checkbox', checked: g.absent ? true : null, disabled: !canW, style: 'width:auto' }) }));
    const save = h('button', { onclick: async () => { try { await api(`/assessments/${id}/grades`, { method: 'PUT', body: inputs.map((i) => ({ student_id: i.g.student_id, value: i.v.value, absent: i.ab.checked })) }); toast('Notes enregistrées'); } catch (e) { toast(e.message, true); } } }, 'Enregistrer les notes');
    grid.replaceChildren(h('div', { class: 'card' }, h('h3', {}, `${a.title} — sur ${a.max_score}`), h('div', { class: 'tw' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Élève'), h('th', {}, 'Note'), h('th', {}, 'Absent'))), h('tbody', {}, ...inputs.map((i) => h('tr', {}, h('td', {}, `${i.g.last_name} ${i.g.first_name}`), h('td', {}, i.v), h('td', {}, i.ab)))))), canW ? h('div', { style: 'margin-top:10px' }, save) : ''));
  }
  const add = canW ? h('button', { class: 'sec', onclick: async () => {
    const cs = await api(`/classes/${sel.value}/subjects`);
    const f = await buildForm([F.sel('subject_id', 'Matière', async () => opt(cs, 'name', 'subject_id'), true), F.text('title', 'Intitulé', true), F.enum('kind', 'Type', [['controle', 'Contrôle'], ['devoir', 'Devoir'], ['examen', 'Examen']], true), F.date('date', 'Date'), F.num('max_score', 'Barème', false), F.num('weight', 'Coefficient')], { kind: 'controle', max_score: 20, weight: 1, date: todayIso() });
    modal('Nouvelle évaluation', f.nodes, async () => { const v = f.values(); await api('/assessments', { method: 'POST', body: { ...v, class_id: Number(sel.value), semester: Number(sem.value) } }); await drawList(); });
  } }, '+ Évaluation') : '';
  [sel, sem].forEach((e) => e.addEventListener('change', drawList));
  root.append(h('div', { class: 'bar' }, sel, sem, add), list, grid); await drawList();
  void subjects;
};

async function showAcks(sid) {
  const box = document.getElementById('ackbox'); if (!box) return;
  try { const a = await api(`/bulletin-acks?student_id=${sid}`); box.replaceChildren(...a.map((x) => h('p', { class: 'muted' }, `Pris connaissance (${x.semester === 0 ? 'annuel' : 'S' + x.semester}) par ${x.name} le ${x.signed_at}`))); } catch { /* ignoré */ }
}
function ackBulletin(sid, sem) {
  const pw = h('input', { type: 'password', autocomplete: 'current-password' });
  modal('Confirmer la prise de connaissance', [h('p', {}, 'Saisissez à nouveau votre mot de passe pour confirmer.'), pw], async () => { await api('/bulletin-acks', { method: 'POST', body: { student_id: sid, semester: sem, password: pw.value } }); toast('Prise de connaissance enregistrée'); showAcks(sid); }, 'Confirmer');
}

PAGES.bulletins = async (root) => {
  root.append(h('h1', { class: 't' }, t('Bulletins')));
  const out = h('div');
  const bar = h('div', { class: 'bar noprint' });
  const sem = h('select', {}, h('option', { value: 1 }, 'Semestre 1'), h('option', { value: 2 }, 'Semestre 2'), h('option', { value: 0 }, 'Annuel'));
  let studentSel;
  if (['parent', 'eleve'].includes(ME.role)) {
    const kids = await api('/students'); studentSel = h('select', {}, ...kids.map((s) => h('option', { value: s.id }, `${s.last_name} ${s.first_name}`)));
  } else {
    const classes = await api('/classes'); const cls = h('select', {}, ...classes.map((c) => h('option', { value: c.id }, c.name)));
    studentSel = h('select', {});
    const fill = async () => { const ss = await api(`/classes/${cls.value}/students`); studentSel.replaceChildren(...ss.map((s) => h('option', { value: s.id }, `${s.last_name} ${s.first_name}`))); show(); };
    cls.addEventListener('change', fill); bar.append(cls); setTimeout(fill, 0);
  }
  async function show() {
    if (!studentSel.value) { out.replaceChildren(); return; }
    try {
      const b = await api(`/bulletin/${studentSel.value}?semester=${sem.value}`);
      const title = b.semester === 0 ? 'Bulletin annuel' : `Bulletin du semestre ${b.semester}`;
      out.replaceChildren(h('div', { class: 'card bul' },
        h('h2', {}, 'Groupe Scolaire Al Amal'), h('p', { class: 'muted' }, `${title} — Année ${b.year}`),
        h('p', {}, h('b', {}, `${b.student.last_name} ${b.student.first_name}`), ` — ${b.class} (${b.level}) — Massar : ${b.student.massar || '—'}`),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Matière'), h('th', {}, 'Coef.'), h('th', {}, 'Moyenne /20'), h('th', {}, 'Moy. classe'), h('th', {}, 'Enseignant'))),
          h('tbody', {}, ...b.lines.map((l) => h('tr', {}, h('td', {}, l.subject), h('td', {}, l.coef), h('td', {}, h('b', {}, l.average ?? '—')), h('td', {}, l.class_average ?? '—'), h('td', { class: 'muted' }, l.teacher || ''))))),
        h('p', {}, 'Moyenne générale : ', h('b', {}, b.general ?? '—'), ' /20 — Rang : ', h('b', {}, b.rank ? `${b.rank}/${b.class_size}` : '—'), ' — ', pill(b.mention || 'Non évalué', b.general >= 10 ? 'ok' : 'warn')),
        h('p', { class: 'muted' }, `Classe : moyenne ${b.class_average ?? '—'}, max ${b.class_max ?? '—'}, min ${b.class_min ?? '—'}`),
        h('p', {}, `Assiduité : ${b.attendance.absences} absence(s) dont ${b.attendance.justified} justifiée(s), ${b.attendance.retards} retard(s)`),
        b.decision ? h('p', {}, h('b', {}, 'Décision : '), b.decision) : '', h('div', { class: 'bar noprint' }, h('button', { onclick: () => window.print() }, t('Imprimer')),
          h('button', { class: 'sec', onclick: () => window.open(`/api/pdf/bulletin/${studentSel.value}?semester=${sem.value}`, '_blank', 'noopener') }, 'Télécharger le PDF signé'),
          ME.role === 'parent' ? h('button', { class: 'sec', onclick: () => ackBulletin(Number(studentSel.value), Number(sem.value)) }, 'Prendre connaissance du bulletin') : ''),
        ME.role === 'parent' ? h('div', { class: 'noprint', id: 'ackbox' }) : ''));
      if (ME.role === 'parent') showAcks(Number(studentSel.value));
    } catch (e) { out.replaceChildren(h('div', { class: 'err' }, e.message)); }
  }
  [studentSel, sem].forEach((e) => e.addEventListener('change', show));
  bar.append(studentSel, sem);
  root.append(bar, out); if (['parent', 'eleve'].includes(ME.role)) show();
};

PAGES.finance = async (root) => {
  root.append(h('h1', { class: 't' }, t('Finances')));
  const canW = can('admin', 'directeur', 'comptable');
  if (isStaff()) {
    const s = await api('/finance/summary');
    root.append(h('div', { class: 'cards' }, ...[['Facturé', money(s.billed)], ['Encaissé', money(s.collected)], ['Reste à encaisser', money(s.outstanding)], [`Impayés échus (${s.overdue_count})`, money(s.overdue_amount)]].map(([l, v]) => h('div', { class: 'kpi' }, h('b', {}, v), h('span', {}, l)))));
  }
  const status = h('select', {}, h('option', { value: '' }, 'Tous les statuts'), h('option', { value: 'impayee' }, 'Impayées (échues)'), h('option', { value: 'partielle' }, 'Partielles'), h('option', { value: 'a_payer' }, 'À payer'), h('option', { value: 'payee' }, 'Payées'));
  const cls = h('select', {}, h('option', { value: '' }, 'Toutes les classes'));
  if (isStaff()) for (const c of await api('/classes')) cls.append(h('option', { value: c.id }, c.name));
  const box = h('div', { class: 'tw' });
  const pgInv = h('div');
  let offsetInv = 0;
  const SL = { payee: ['Payée', 'ok'], impayee: ['Impayée', 'bad'], partielle: ['Partielle', 'warn'], a_payer: ['À payer', 'mut'] };
  async function draw() {
    const p = new URLSearchParams(); if (status.value) p.set('status', status.value); if (cls.value) p.set('class_id', cls.value);
    p.set('limit', String(PAGE)); p.set('offset', String(offsetInv));
    const rows = await api(`/invoices?${p}`);
    pgInv.replaceChildren(pager(rows.total, offsetInv, (o) => { offsetInv = o; draw(); }));
    box.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'N°'), h('th', {}, 'Élève'), h('th', {}, 'Libellé'), h('th', {}, 'Échéance'), h('th', { class: 'right' }, 'Montant'), h('th', { class: 'right' }, 'Reste'), h('th', {}, 'Statut'), h('th'))),
      h('tbody', {}, ...rows.map((i) => h('tr', {}, h('td', {}, i.number), h('td', {}, `${i.last_name} ${i.first_name}`), h('td', {}, i.label), h('td', {}, fdate(i.due_date)), h('td', { class: 'right' }, money(i.due_total)), h('td', { class: 'right' }, money(i.balance)),
        h('td', {}, pill(...SL[i.status])), h('td', { class: 'right' }, canW && i.balance > 0 ? h('button', { class: 'sec sm', onclick: async () => {
          const f = await buildForm([F.num('amount', 'Montant (MAD)', true), F.enum('method', 'Mode', [['especes', 'Espèces'], ['cheque', 'Chèque'], ['virement', 'Virement'], ['carte', 'Carte']], true), F.date('paid_on', 'Date'), F.text('reference', 'Référence')], { amount: i.balance, method: 'especes', paid_on: todayIso() });
          modal(`Encaisser ${i.number}`, f.nodes, async () => { await api(`/invoices/${i.id}/payments`, { method: 'POST', body: f.values() }); await draw(); }, 'Encaisser'); } }, 'Encaisser') : '', ' ', i.balance < i.due_total ? h('button', { class: 'sec sm', onclick: async () => {
          const pays = await api(`/invoices/${i.id}/payments`);
          modal(`Paiements ${i.number}`, [h('table', {}, h('tbody', {}, ...pays.map((x) => h('tr', {}, h('td', {}, fdate(x.paid_on)), h('td', {}, money(x.amount)), h('td', {}, x.method), h('td', {}, x.voided_at ? pill('annulé', 'bad') : h('a', { href: `/api/pdf/recu/${x.id}`, target: '_blank', rel: 'noopener' }, 'Reçu PDF')),
            h('td', {}, canW && !x.voided_at ? h('button', { class: 'bad sm', onclick: async () => {
              const reason = prompt('Motif de l\'annulation du paiement (chèque rejeté, erreur de saisie…) :');
              if (!reason) return;
              try { await api(`/payments/${x.id}/cancel`, { method: 'POST', body: { reason } }); toast('Paiement annulé (écriture inverse enregistrée)'); document.querySelector('.modal')?.remove(); await draw(); } catch (e) { toast(e.message, true); }
            } }, 'Annuler') : '')))))]); } }, 'Reçus') : '', canW && i.paid === 0 ? h('button', { class: 'bad sm', onclick: async () => {
          if (!confirm(`Annuler la facture ${i.number} ? (une écriture comptable inverse sera créée)`)) return;
          try { await api(`/invoices/${i.id}/cancel`, { method: 'POST' }); toast('Facture annulée'); await draw(); } catch (e) { toast(e.message, true); }
        } }, 'Annuler') : ''))))));
  }
  const gen = canW ? h('button', { class: 'sec', onclick: async () => {
    const plans = await api('/fee_plans'); const lv = Object.fromEntries((await api('/levels')).map((l) => [l.id, l.name]));
    const f = await buildForm([F.sel('fee_plan_id', 'Tarif', async () => plans.map((p) => ({ value: p.id, label: `${lv[p.level_id]} — ${p.label} (${money(p.amount)})` })), true), F.sel('class_id', 'Classe (facultatif)', loaders.classes), F.date('first_due', 'Première échéance', true)], { first_due: todayIso() });
    modal('Générer des factures', f.nodes, async () => { const v = f.values(); const r = await api('/invoices/generate', { method: 'POST', body: { ...v, fee_plan_id: Number(v.fee_plan_id) } }); toast(`${r.created} facture(s) créée(s)`); await draw(); }, 'Générer');
  } }, 'Générer des factures') : '';
  [status, cls].forEach((e) => e.addEventListener('change', () => { offsetInv = 0; draw(); }));
  root.append(h('div', { class: 'bar' }, status, isStaff() ? cls : '', gen), box, pgInv); await draw();
};

PAGES.library = async (root) => {
  await listPage({ title: 'Bibliothèque', endpoint: 'books', search: true, write: ['admin', 'directeur', 'secretaire'],
    cols: [{ k: 'title', label: 'Titre' }, { k: 'author', label: 'Auteur' }, { k: 'category', label: 'Catégorie' }, { k: 'isbn', label: 'ISBN' }, { k: 'copies', label: 'Exemplaires' }],
    fields: [F.text('title', 'Titre', true), F.text('author', 'Auteur'), F.text('category', 'Catégorie'), F.text('isbn', 'ISBN'), F.num('copies', 'Exemplaires')],
    actions: can('admin', 'directeur', 'secretaire') ? [{ label: 'Prêter', run: async (r, reload) => {
      const f = await buildForm([F.sel('student_id', 'Élève', loaders.students, true), F.date('due_on', 'À rendre le', true)], { due_on: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10) });
      modal(`Prêter « ${r.title} »`, f.nodes, async () => { const v = f.values(); await api('/loans', { method: 'POST', body: { book_id: r.id, student_id: Number(v.student_id), due_on: v.due_on } }); await reload(); toast('Prêt enregistré'); });
    } }] : [] })(root);
  if (can('admin', 'directeur', 'secretaire', 'enseignant')) {
    const loans = await api('/loans'); const box = h('div', { class: 'card' }, h('h3', {}, 'Prêts'));
    const draw = (rows) => { box.replaceChildren(h('h3', {}, 'Prêts'), h('div', { class: 'tw' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Livre'), h('th', {}, 'Emprunteur'), h('th', {}, 'Prêté le'), h('th', {}, 'À rendre'), h('th', {}, 'Statut'), h('th'))),
      h('tbody', {}, ...rows.map((l) => h('tr', {}, h('td', {}, l.title), h('td', {}, l.student || l.teacher), h('td', {}, fdate(l.loaned_on)), h('td', {}, fdate(l.due_on)),
        h('td', {}, l.returned_on ? pill('Rendu', 'ok') : (l.due_on < todayIso() ? pill('En retard', 'bad') : pill('En cours', 'warn'))),
        h('td', {}, !l.returned_on && can('admin', 'directeur', 'secretaire') ? h('button', { class: 'sec sm', onclick: async () => { await api(`/loans/${l.id}/return`, { method: 'POST' }); draw(await api('/loans')); } }, 'Retour') : ''))))))); };
    draw(loans); root.append(box);
  }
};

PAGES.announcements = listPage({ title: 'Annonces', endpoint: 'announcements', write: ['admin', 'directeur', 'secretaire'],
  cols: [{ k: 'created_on', label: 'Date', fmt: fdate }, { k: 'title', label: 'Titre' }, { k: 'audience', label: 'Public' }, { k: 'body', label: 'Message' }],
  fields: [F.text('title', 'Titre', true), F.enum('audience', 'Public', [['tous', 'Tous'], ['parents', 'Parents'], ['eleves', 'Élèves'], ['enseignants', 'Enseignants'], ['personnel', 'Personnel']], true), { k: 'body', label: 'Message', type: 'textarea', full: true }] });

PAGES.users = async (root) => {
  root.append(h('h1', { class: 't' }, t('Utilisateurs')));
  const box = h('div', { class: 'tw' });
  async function draw() {
    const rows = await api('/users');
    box.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Nom'), h('th', {}, 'E-mail'), h('th', {}, 'Rôle'), h('th', {}, 'Actif'), h('th'))),
      h('tbody', {}, ...rows.map((u) => h('tr', {}, h('td', {}, u.name), h('td', {}, u.email), h('td', {}, ROLE[u.role]), h('td', {}, u.active ? pill('Oui', 'ok') : pill('Non', 'bad')),
        h('td', { class: 'right nowrap' }, h('button', { class: 'sec sm', onclick: async () => { const f = await buildForm([F.text('password', 'Nouveau mot de passe (8+ car.)', true)]); f.nodes[0].querySelector('input').type = 'password'; modal(`Mot de passe de ${u.name}`, f.nodes, async () => { await api(`/users/${u.id}`, { method: 'PUT', body: { password: f.values().password } }); toast('Mot de passe modifié'); }); } }, 'Mot de passe'), ' ',
          h('button', { class: 'bad sm', onclick: async () => { try { await api(`/users/${u.id}`, { method: 'PUT', body: { active: !u.active } }); await draw(); } catch (e) { toast(e.message, true); } } }, u.active ? 'Désactiver' : 'Activer')))))));
  }
  root.append(h('div', { class: 'bar' }, h('button', { onclick: async () => {
    const f = await buildForm([F.text('name', 'Nom', true), F.text('email', 'E-mail', true), F.enum('role', 'Rôle', Object.entries(ROLE), true), F.num('ref_id', 'ID élève / parent / enseignant (selon rôle)'), F.text('password', 'Mot de passe (8+ car.)', true)]);
    modal('Nouvel utilisateur', f.nodes, async () => { await api('/users', { method: 'POST', body: f.values() }); await draw(); });
  } }, '+ ' + t('Ajouter'))), box); await draw();
};

PAGES.audit = async (root) => {
  root.append(h('h1', { class: 't' }, t('Journal')));
  const rows = await api('/audit');
  root.append(h('div', { class: 'tw' }, h('table', {}, h('thead', {}, h('tr', {}, ...['Date', 'Utilisateur', 'Action', 'Objet', 'N°'].map((x) => h('th', {}, x)))), h('tbody', {}, ...rows.map((r) => h('tr', {}, h('td', {}, r.at), h('td', {}, r.user || ''), h('td', {}, r.action), h('td', {}, r.entity || ''), h('td', {}, r.entity_id ?? '')))))));
};

PAGES.school = async (root) => {
  root.append(h('h1', { class: 't' }, t('Établissement')));
  const s = await api('/school');
  const f = await buildForm([F.text('name', 'Nom', true), F.text('name_ar', 'الاسم بالعربية'), F.text('city', 'Ville'), F.text('address', 'Adresse'), F.text('phone', 'Téléphone'), F.text('email', 'E-mail'), F.text('ice', 'ICE'), F.text('academie', 'Académie régionale (AREF)'), F.text('direction_provinciale', 'Direction provinciale')], s);
  const years = await api('/years');
  root.append(h('div', { class: 'card' }, ...f.nodes, can('admin', 'directeur') ? h('button', { onclick: async () => { try { await api('/school', { method: 'PUT', body: f.values() }); toast('Enregistré'); } catch (e) { toast(e.message, true); } } }, t('Enregistrer')) : ''),
    h('div', { class: 'card' }, h('h3', {}, 'Années scolaires'), h('p', { class: 'muted' }, 'Le 2ᵉ semestre commence à la date indiquée (par défaut : milieu de l\'année) ; elle sert au calcul des absences des bulletins.'),
      ...years.map((y) => h('p', {}, `${y.label} (${fdate(y.start_date)} → ${fdate(y.end_date)}) ${y.sem2_start ? '· S2 dès le ' + fdate(y.sem2_start) : ''} `, y.current ? pill('en cours', 'ok') : '', ' ',
        can('admin', 'directeur') ? h('span', {},
          h('button', { class: 'sec sm', onclick: async () => {
            const f = await buildForm([F.text('label', 'Libellé', true), F.date('start_date', 'Début', true), F.date('end_date', 'Fin', true), F.date('sem2_start', 'Début du 2ᵉ semestre')], y);
            modal(`Année ${y.label}`, f.nodes, async () => { await api(`/years/${y.id}`, { method: 'PUT', body: f.values() }); PAGES.school_reload?.(); location.reload(); });
          } }, 'Modifier'), ' ',
          y.current ? '' : h('button', { class: 'sec sm', onclick: async () => {
            if (!confirm(`Définir ${y.label} comme année en cours ?`)) return;
            try { await api(`/years/${y.id}`, { method: 'PUT', body: { current: 1 } }); location.reload(); } catch (e) { toast(e.message, true); }
          } }, 'Définir en cours')) : '')),
      can('admin', 'directeur') ? h('button', { onclick: async () => {
        const y0 = new Date().getFullYear();
        const f = await buildForm([F.text('label', 'Libellé (ex. 2027-2028)', true), F.date('start_date', 'Début', true), F.date('end_date', 'Fin', true), F.date('sem2_start', 'Début du 2ᵉ semestre')], { label: `${y0 + 1}-${y0 + 2}`, start_date: `${y0 + 1}-09-01`, end_date: `${y0 + 2}-06-30` });
        modal('Nouvelle année scolaire', f.nodes, async () => { await api('/years', { method: 'POST', body: { ...f.values(), current: 0 } }); location.reload(); }, 'Créer');
      } }, '+ Nouvelle année') : ''));
};

/* ---------- navigation ---------- */
const NAV = [
  ['dashboard', 'Tableau de bord', ['*']], ['students', 'Élèves', ['admin', 'directeur', 'secretaire', 'comptable']], ['parents', 'Parents', ['admin', 'directeur', 'secretaire', 'comptable']],
  ['teachers', 'Enseignants', ['admin', 'directeur', 'secretaire']], ['staff', 'Personnel', ['admin', 'directeur']], ['classes', 'Classes', ['admin', 'directeur', 'secretaire']],
  ['subjects', 'Matières', ['admin', 'directeur', 'secretaire']], ['timetable', 'Emploi du temps', ['*']], ['attendance', 'Absences', ['admin', 'directeur', 'secretaire', 'enseignant']],
  ['grades', 'Notes', ['admin', 'directeur', 'enseignant']], ['bulletins', 'Bulletins', ['*']], ['finance', 'Finances', ['admin', 'directeur', 'comptable', 'parent', 'eleve', 'secretaire']],
  ['library', 'Bibliothèque', ['admin', 'directeur', 'secretaire', 'enseignant']], ['announcements', 'Annonces', ['admin', 'directeur', 'secretaire']],
  ['users', 'Utilisateurs', ['admin']], ['audit', 'Journal', ['admin', 'directeur']], ['school', 'Établissement', ['admin', 'directeur']],
];

let WORKSPACE;

async function route() {
  const view = WORKSPACE;
  const [page, arg] = (location.hash.slice(1) || 'dashboard').split('/');
  const cur = view.allowed.has(page) ? page : 'dashboard';
  const previous = view.content;
  previous.cleanupCharts?.forEach((cleanup) => cleanup());
  const content = h('main', { class: 'content', id: 'erp-content' });
  previous.replaceWith(content);
  view.content = content;
  view.syncRoute();
  try { await PAGES[cur](content, cur === 'students' && arg ? decodeURIComponent(arg) : arg); }
  catch (error) { content.append(h('div', { class: 'err', role: 'alert' }, error.message)); }
}

function shell() {
  WORKSPACE?.content.cleanupCharts?.forEach((cleanup) => cleanup());
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  const password = async () => {
    const f = await buildForm([F.text('current', 'Mot de passe actuel', true), F.text('next', 'Nouveau mot de passe (10+ caractères, 3 types : a A 1 #)', true)]);
    f.nodes[0].querySelectorAll('input').forEach((i) => { i.type = 'password'; });
    modal('Changer mon mot de passe', f.nodes, async () => { await api('/me/password', { method: 'POST', body: f.values() }); toast('Mot de passe modifié'); });
  };
  const language = () => {
    LANG = LANG === 'fr' ? 'ar' : 'fr';
    localStorage.setItem('lang', LANG);
    shell(); route();
  };
  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
      location.href = '/?manual=1';
    } catch (error) { toast(error.message, true); }
  };
  WORKSPACE = workspace({ h, api, t, user: ME, nav: NAV, role: ROLE[ME.role], password, language, logout, refresh: route, app: $app });
  WORKSPACE.metadata.catch(() => {});
}

function loginView(msg) {
  const email = h('input', { type: 'email', autocomplete: 'username' });
  const pw = h('input', { type: 'password', autocomplete: 'current-password' });
  const err = h('div', {}, msg ? h('div', { class: 'err' }, msg) : '');
  const go = async () => { try { await api('/auth/login', { method: 'POST', body: { email: email.value, password: pw.value } }); await start(); } catch (e) { err.replaceChildren(h('div', { class: 'err' }, e.message)); } };
  pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  $app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'box' }, h('h1', {}, 'ERP Scolaire'), h('p', {}, 'Primaire · Collège · Lycée'), err, h('label', {}, 'E-mail'), email, h('label', {}, 'Mot de passe'), pw, h('div', { style: 'margin-top:16px' }, h('button', { style: 'width:100%', onclick: go }, 'Se connecter')))));
}

async function start() {
  try { ME = await api('/me' + (location.search.includes('manual=1') ? '?manual=1' : '')); } catch { ME = null; }
  if (!ME) {
    try { if ((await api('/setup/status')).needed) { setupView(); return; } } catch { /* serveur injoignable : écran de connexion */ }
  }
  render();
}

/** Première utilisation : création de l'école, de l'année et du compte administrateur. */
function setupView() {
  const y = new Date().getFullYear();
  const f = {
    school_name: h('input', { placeholder: 'Nom de l\'établissement' }), city: h('input'), year_label: h('input', { value: `${y}-${y + 1}` }),
    year_start: h('input', { type: 'date', value: `${y}-09-01` }), year_end: h('input', { type: 'date', value: `${y + 1}-06-30` }),
    admin_name: h('input'), admin_email: h('input', { type: 'email', autocomplete: 'username' }), admin_password: h('input', { type: 'password', autocomplete: 'new-password' }),
  };
  const err = h('div');
  const row = (label, k) => [h('label', {}, label), f[k]];
  const go = async () => {
    try {
      await api('/setup', { method: 'POST', body: Object.fromEntries(Object.entries(f).map(([k, i]) => [k, i.value])) });
      await start();
    } catch (e) { err.replaceChildren(h('div', { class: 'err' }, e.message)); }
  };
  $app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'box', style: 'width:min(460px,94vw)' }, h('h1', {}, 'Installation'), h('p', {}, 'Bienvenue. Renseignez votre établissement et le compte administrateur.'), err,
    ...row('Nom de l\'établissement *', 'school_name'), ...row('Ville', 'city'), ...row('Année scolaire (libellé) *', 'year_label'), ...row('Début *', 'year_start'), ...row('Fin *', 'year_end'),
    ...row('Nom de l\'administrateur *', 'admin_name'), ...row('E-mail de connexion *', 'admin_email'), ...row('Mot de passe * (10+ caractères, 3 types : a A 1 #)', 'admin_password'),
    h('div', { style: 'margin-top:16px' }, h('button', { style: 'width:100%', onclick: go }, 'Terminer l\'installation')))));
}
function render() { if (!ME) { loginView(); return; } shell(); route(); }
window.addEventListener('keydown', (event) => { if (ME) WORKSPACE?.keyboard(event); });
window.addEventListener('hashchange', () => { if (ME) route(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
import('/extra.js')
  .then((m) => m.default({ h, api, modal, buildForm, listPage, F, money, fdate, todayIso, pill, toast, can, loaders, opt, ME: () => ME }, PAGES, NAV))
  .catch((e) => console.error('modules complémentaires', e))
  .finally(start);
