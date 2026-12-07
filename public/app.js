import { renderLibrary } from './library.js';
import { renderBulletins } from './bulletins.js';
import { workspace } from './workspace.js';
import { createUI } from './ui.js';
import { renderDashboard } from './dashboard.js';
import { renderStudents } from './students.js';
import { renderParents } from './parents.js';
import { renderTeachers } from './teachers.js';
import { renderStaff } from './staff.js';
import { renderClasses } from './classes.js';
import { renderSubjects } from './subjects.js';
import { renderTimetable } from './timetable.js';
import { renderAttendance } from './attendance.js';
import { renderGrades } from './grades.js';
import { renderFinance } from './finance.js';
/* ERP Scolaire - interface (vanilla JS, DOM sans innerHTML : pas d'injection possible) */
const $app = document.getElementById('app');
let ME = null;
let LANG = localStorage.getItem('lang') || 'fr';

const AR = {
  'Tableau de bord': 'لوحة القيادة', 'Élèves': 'التلاميذ', 'Parents': 'الآباء', 'Enseignants': 'الأساتذة', 'Personnel': 'الموظفون', 'Classes': 'الأقسام',
  'Matières': 'المواد', 'Emploi du temps': 'استعمال الزمن', 'Absences': 'الغياب', 'Notes': 'النقط', 'Bulletins': 'بيانات النقط', 'Finances': 'المالية',
  'Bibliothèque': 'المكتبة', 'Annonces': 'الإعلانات', 'Utilisateurs': 'المستخدمون', "Journal d'activité": 'سجل النشاط', 'Journal': 'السجل', 'Établissement': 'المؤسسة', 'Déconnexion': 'خروج',
  'Transport': 'النقل المدرسي', 'Discipline': 'الانضباط', 'E-learning': 'التعليم عن بعد', 'Visioconférence': 'المحاضرات المرئية', 'Messagerie': 'المراسلة', 'Comptabilité': 'المحاسبة', 'Documents': 'الوثائق', 'Import Massar': 'استيراد مسار', 'Sauvegardes': 'النسخ الاحتياطية',
  'Enregistrer': 'حفظ', 'Annuler': 'إلغاء', 'Ajouter': 'إضافة', 'Modifier': 'تعديل', 'Supprimer': 'حذف', 'Rechercher': 'بحث', 'Imprimer': 'طباعة',
};
Object.assign(AR, {
  "Modifications non enregistrées. Quitter ?": "توجد تعديلات غير محفوظة. هل تريد المغادرة؟",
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
const fdate = (d) => (!d ? '' : BRANDING.date_format === 'iso' ? d : d.split('-').reverse().join('/'));
const todayIso = () => new Date().toISOString().slice(0, 10);
const CYCLE = { prescolaire: 'Préscolaire', primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' };
const ROLE = { admin: 'Administrateur', directeur: 'Directeur', secretaire: 'Secrétaire', comptable: 'Comptable', enseignant: 'Enseignant', parent: 'Parent', eleve: 'Élève' };
const isStaff = () => ['admin', 'directeur', 'secretaire', 'comptable'].includes(ME.role);
const can = (...roles) => roles.includes(ME.role);
const pill = (txt, kind) => h('span', { class: 'pill ' + kind }, txt);

const ui = createUI({ h, t, lang: () => LANG, onError: (e) => toast(e.message, true) });

Object.assign(AR, {
  'Confirmer': 'تأكيد', 'Confirmation': 'تأكيد العملية', 'Réessayer': 'إعادة المحاولة', 'Fermer': 'إغلاق', 'Actions': 'الإجراءات', 'Plus d’actions': 'المزيد من الإجراءات',
  'Précédent': 'السابق', 'Suivant': 'التالي', 'sur': 'من', 'enregistrement': 'سجل', 'enregistrements': 'سجلات', 'Aucun enregistrement': 'لا توجد سجلات', 'Modifiez la recherche ou les filtres.': 'غيّر البحث أو عوامل التصفية.',
  'Enregistré': 'تم الحفظ', 'Supprimer cet enregistrement ?': 'هل تريد حذف هذا السجل؟', 'Enregistrement supprimé': 'تم حذف السجل', 'Champ requis': 'حقل مطلوب', 'Confirmer et forcer': 'تأكيد وفرض',
  'Statut': 'الوضعية', 'Date': 'التاريخ', 'Nom': 'الاسم', 'E-mail': 'البريد الإلكتروني', 'Rôle': 'الدور', 'Actif': 'نشط', 'Inactif': 'غير نشط', 'Retirer': 'إزالة', 'Annuler la facture': 'إلغاء الفاتورة',
  'Aucune classe': 'لا توجد أقسام', 'Aucune matière': 'لا توجد مواد', 'Matière': 'المادة', 'Enseignant': 'الأستاذ', 'Niveau': 'المستوى', 'Imprimer': 'طباعة', 'Journée': 'اليوم كاملا', 'Séance': 'الحصة',
  'Présent': 'حاضر', 'Absent': 'غائب', 'Retard': 'تأخر', 'Justifié': 'مبرر', 'Motif': 'السبب', 'Élève': 'التلميذ', 'Note': 'النقطة', 'Notes enregistrées': 'تم حفظ النقط', 'Appel enregistré': 'تم حفظ التسجيل',
  'Encaisser': 'تحصيل', 'Facture': 'فاتورة', 'Montant': 'المبلغ', 'Reste': 'المتبقي', 'Échéance': 'الاستحقاق', 'Libellé': 'البيان', 'Mot de passe': 'كلمة المرور', 'Activer': 'تفعيل', 'Désactiver': 'تعطيل',
  'Aucune facture': 'لا توجد فواتير', 'Aucun prêt': 'لا توجد إعارات', 'Prêts': 'الإعارات', 'Livre': 'الكتاب', 'Années scolaires': 'السنوات الدراسية', 'Nouvelle année': 'سنة جديدة', 'En cours': 'جارية',
  'Journal': 'السجل', 'Utilisateur': 'المستخدم', 'Objet': 'الكيان', 'Aucun événement': 'لا توجد أحداث', 'Aucun cours planifié': 'لا توجد حصص مبرمجة', 'Ajouter un cours': 'إضافة حصة', 'Retirer ce cours': 'إزالة هذه الحصة',
});
function toast(msg, bad) {
  let box = document.getElementById('toasts');
  if (!box) { box = h('div', { id: 'toasts', class: 'toasts', popover: 'manual' }); document.body.append(box); }
  const e = h('div', { class: (bad ? 'err' : 'ok-msg') + ' toast', role: bad ? 'alert' : 'status' }, msg);
  box.append(e);
  try { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } catch { /* sans popover : affichage fixe */ }
  setTimeout(() => { e.remove(); if (!box.children.length) { try { box.hidePopover(); } catch { /* ignoré */ } } }, 4000);
}

/** Formulaire / fenêtre (même signature qu'avant) ; opts.drawer = panneau latéral. Retourne close(). */
function modal(title, bodyNodes, onSave, saveLabel = t('Enregistrer'), opts = {}) {
  return ui.form({ title, nodes: [].concat(bodyNodes), onSave, saveLabel, drawer: opts.drawer });
}

/** Build a form from field defs; returns {nodes, values()} */
let formUid = 0;
async function buildForm(fields, data = {}) {
  const inputs = {};
  const grid = h('div', { class: 'st-grid' });
  for (const f of fields) {
    let input;
    if (f.type === 'select') {
      input = h('select', {}, h('option', { value: '' }, '—'));
      const opts = f.options || (await f.load());
      for (const o of opts) input.append(h('option', { value: o.value }, o.label));
    } else if (f.type === 'textarea') input = h('textarea', { rows: 3 });
    else input = h('input', { type: f.type || 'text', step: f.type === 'number' ? 'any' : null });
    if (data[f.k] != null) input.value = data[f.k]; else if (f.def != null) input.value = f.def;
    input.id = 'bf' + (++formUid);
    inputs[f.k] = input;
    grid.append(h('div', { class: f.full ? 'full' : '' }, h('label', { for: input.id }, t(f.label), f.req ? h('i', {}, ' *') : ''), input));
  }
  return { nodes: [grid], values: () => Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value === '' ? null : i.value])) };
}

const PAGE = 100;
/** Pied de tableau paginé : go(offset) est appelé au changement de page. */
function pager(total, offset, go) { return ui.pagination({ total, offset, size: PAGE, go }); }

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
    const isPage = root.matches('.content');
    const q = h('input', { type: 'search', placeholder: t('Rechercher') + '…', 'aria-label': t('Rechercher'), value: cfg.search ? initialSearch : null });
    const add = canW ? ui.button('Plus', t('Ajouter'), () => edit(), 'primary') : '';
    const head = isPage ? ui.head(t(cfg.title), '', add) : null;
    const bar = h('div', { class: 'st-filters' });
    if (cfg.search) bar.append(ui.search(q));
    const filters = {};
    for (const f of cfg.filters || []) {
      const s = h('select', { 'aria-label': f.label }, h('option', { value: '' }, f.label));
      for (const o of await f.load()) s.append(h('option', { value: o.value }, o.label));
      filters[f.k] = s; bar.append(s);
    }
    if (!isPage && add) bar.append(h('span', { class: 'st-spacer' }), add);
    bar.hidden = !bar.children.length;
    const box = h('div', { class: 'st-table-wrap' });
    const foot = h('div');
    root.append(...(head ? [head] : []), ui.panel(bar, box, foot));
    let offset = 0, lookups = null, seq = 0;

    async function load(keepOffset) {
      if (keepOffset !== true) offset = 0;
      const mine = ++seq;
      box.replaceChildren(ui.loading());
      try {
        const p = new URLSearchParams();
        p.set('limit', String(PAGE)); p.set('offset', String(offset));
        if (q.value) p.set('q', q.value);
        for (const [k, s] of Object.entries(filters)) if (s.value) p.set(k, s.value);
        const rows = await api(`/${cfg.endpoint}?${p}`);
        if (!lookups) {
          lookups = {};
          for (const c of cfg.cols) if (c.lookup) lookups[c.k] = Object.fromEntries((await loaders[c.lookup]()).map((o) => [o.value, o.label]));
        }
        if (mine !== seq) return;
        const total = rows.total ?? rows.length;
        if (head) head.subtitle.textContent = `${total} ${t(total > 1 ? 'enregistrements' : 'enregistrement')}`;
        if (!rows.length) {
          const filtered = q.value || Object.values(filters).some((s) => s.value);
          box.replaceChildren(ui.empty(t(filtered ? 'Aucun résultat' : 'Aucun enregistrement'), filtered ? t('Modifiez la recherche ou les filtres.') : '', 'Search', !filtered && canW ? ui.button('Plus', t('Ajouter'), () => edit(), 'primary') : ''));
          foot.replaceChildren();
          return;
        }
        const body = h('tbody');
        for (const r of rows) {
          const tr = h('tr');
          cfg.cols.forEach((c, i) => {
            let v = r[c.k];
            if (c.lookup) v = lookups[c.k][v] ?? '';
            if (c.fmt) v = c.fmt(v, r);
            if (v == null || v === '') v = '';
            if (i === 0 && canW && v !== '' && typeof v !== 'object') v = h('div', { class: 'st-person' }, h('button', { class: 'link', type: 'button', onclick: () => edit(r) }, v));
            tr.append(h('td', { class: c.cls }, v));
          });
          const items = () => {
            const list = (cfg.actions || []).map((a) => ({ icon: a.icon || 'ChevronRight', label: t(a.label), run: () => a.run(r, () => load(true)) }));
            if (canW) { if (list.length) list.push('-'); list.push({ icon: 'Pencil', label: t('Modifier'), run: () => edit(r) }, { icon: 'Trash2', label: t('Supprimer'), danger: true, run: () => del(r) }); }
            return list;
          };
          tr.append(h('td', {}, h('div', { class: 'st-row-actions' }, canW || (cfg.actions || []).length ? ui.more(t('Plus d’actions'), items) : '')));
          body.append(tr);
        }
        box.replaceChildren(h('table', { class: 'st-table' }, h('thead', {}, h('tr', {}, ...cfg.cols.map((c) => h('th', {}, c.label)), h('th', { class: 'right' }, h('span', { class: 'st-muted' }, t('Actions'))))), body));
        foot.replaceChildren(pager(total, offset, (o) => { offset = o; load(true); }));
      } catch (e) { if (mine === seq) { box.replaceChildren(ui.failure(e.message, () => load(true))); foot.replaceChildren(); } }
    }
    async function edit(row) {
      const form = await buildForm(cfg.fields, row || {});
      modal((row ? t('Modifier') : t('Ajouter')) + ' — ' + t(cfg.title), form.nodes, async () => {
        const v = form.values();
        const send = (body) => (row ? api(`/${cfg.endpoint}/${row.id}`, { method: 'PUT', body }) : api(`/${cfg.endpoint}`, { method: 'POST', body }));
        try { await send(v); } catch (e) {
          // capacité de classe atteinte ou doublon probable : la direction peut confirmer et forcer
          if (e.status === 409 && cfg.endpoint === 'students' && /complète|doublon/.test(e.message) && await ui.ask(e.message, { title: t('Confirmer et forcer'), confirmLabel: t('Confirmer et forcer') })) await send({ ...v, force: true });
          else throw e;
        }
        toast(t('Enregistré')); await load(true);
      }, t('Enregistrer'), { drawer: true });
    }
    async function del(row) {
      if (!await ui.ask(t('Supprimer cet enregistrement ?'), { title: t('Supprimer'), confirmLabel: t('Supprimer'), danger: true })) return;
      try { await api(`/${cfg.endpoint}/${row.id}`, { method: 'DELETE' }); toast(t('Enregistrement supprimé')); await load(true); } catch (e) { toast(e.message, true); }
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

PAGES.students = (root, initialSearch) => renderStudents(root, initialSearch, { h, api, can, user: ME, fdate, pill, toast, money, lang: () => LANG });

PAGES.parents = (root, arg) => renderParents(root, arg, { h, api, can, user: ME, fdate, pill, toast, money, lang: () => LANG });

PAGES.teachers = (root, arg) => renderTeachers(root, arg, { h, api, can, user: ME, fdate, pill, toast, lang: () => LANG });

PAGES.staff = (root, arg) => renderStaff(root, arg, { h, api, can, user: ME, fdate, pill, toast, lang: () => LANG });

PAGES.classes = (root, arg) => renderClasses(root, arg, { h, api, can, user: ME, fdate, pill, toast, lang: () => LANG, ui });

PAGES.subjects = (root, arg) => renderSubjects(root, arg, { h, api, can, user: ME, fdate, pill, toast, lang: () => LANG, ui });

PAGES.timetable = (root, arg) => renderTimetable(root, arg, { h, api, can, user: ME, fdate, pill, toast, lang: () => LANG, ui });

PAGES.attendance = (root, arg) => renderAttendance(root, arg, { h, api, can, user: ME, fdate, pill, toast, lang: () => LANG, ui });

PAGES.grades = (root, arg) => renderGrades(root, arg, { h, api, can, user: ME, fdate, pill, toast, lang: () => LANG, ui });

PAGES.bulletins = (root) => renderBulletins(root, { h, api, t, ui, modal, toast, user: ME, lang: () => LANG });

PAGES.finance = (root, arg) => renderFinance(root, arg, { h, api, can, user: ME, fdate, pill, toast, money, lang: () => LANG, ui });

PAGES.library = (root, arg) => renderLibrary(root, arg, { h, api, ui, user: ME, t, lang: () => LANG, toast, fdate, pill, money });

PAGES.announcements = listPage({ title: 'Annonces', endpoint: 'announcements', write: ['admin', 'directeur', 'secretaire'],
  cols: [{ k: 'created_on', label: 'Date', fmt: fdate }, { k: 'title', label: 'Titre' }, { k: 'audience', label: 'Public' }, { k: 'body', label: 'Message', cls: 'clip' }],
  fields: [F.text('title', 'Titre', true), F.enum('audience', 'Public', [['tous', 'Tous'], ['parents', 'Parents'], ['eleves', 'Élèves'], ['enseignants', 'Enseignants'], ['personnel', 'Personnel']], true), { k: 'body', label: 'Message', type: 'textarea', full: true }] });

PAGES.users = async (root) => {
  const { renderUsers } = await import('/users.js');
  await renderUsers(root, { h, api, ui, pill, toast, user: () => ME, lang: () => LANG });
};

PAGES.audit = async root => {
  const { renderAudit } = await import('./audit-page.js');
  return renderAudit(root, { h, api, ui, t, ar: LANG === 'ar', roles: ROLE });
};

PAGES.school = async (root) => {
  const { renderEstablishment } = await import('/establishment.js');
  await renderEstablishment(root, { h, api, ui, fdate, pill, toast, user: () => ME, lang: () => LANG, applyBranding: async () => { await applyBranding(); shell(); route(); } });
};

/* Identité de l'établissement appliquée à l'interface : couleur, langue par défaut, format des dates, modules actifs. */
let BRANDING = { disabled: [] };
const PROFILE_LABELS = { caissier: 'Caissier', surveillant: 'Surveillant général', bibliothecaire: 'Bibliothécaire', resp_transport: 'Responsable transport' };
async function applyBranding() {
  try { BRANDING = await api('/branding'); } catch { return; }
  for (const name of ['--brand', '--brand2']) {
    if (BRANDING.color) document.documentElement.style.setProperty(name, BRANDING.color);
    else document.documentElement.style.removeProperty(name);
  }
  if (!localStorage.getItem('lang')) LANG = BRANDING.language || 'fr';
}

/* ---------- navigation ---------- */
const NAV = [
  ['dashboard', 'Tableau de bord', ['*']], ['students', 'Élèves', ['admin', 'directeur', 'secretaire', 'comptable']], ['parents', 'Parents', ['admin', 'directeur', 'secretaire', 'comptable']],
  ['teachers', 'Enseignants', ['admin', 'directeur', 'secretaire']], ['staff', 'Personnel', ['admin', 'directeur']], ['classes', 'Classes', ['admin', 'directeur', 'secretaire']],
  ['subjects', 'Matières', ['admin', 'directeur', 'secretaire']], ['timetable', 'Emploi du temps', ['*']], ['attendance', 'Absences', ['admin', 'directeur', 'secretaire', 'enseignant']],
  ['grades', 'Notes', ['admin', 'directeur', 'enseignant']], ['bulletins', 'Bulletins', ['*']], ['finance', 'Finances', ['admin', 'directeur', 'comptable', 'parent', 'eleve', 'secretaire']],
  ['library', 'Bibliothèque', ['admin', 'directeur', 'secretaire', 'enseignant']], ['announcements', 'Annonces', ['admin', 'directeur', 'secretaire']],
  ['users', 'Utilisateurs', ['admin']], ['audit', "Journal d'activité", ['admin', 'directeur']], ['school', 'Établissement', ['admin', 'directeur']],
];

let WORKSPACE;

async function route() {
  const view = WORKSPACE;
  const [page, arg] = (location.hash.slice(1) || 'dashboard').split('/');
  const cur = view.allowed.has(page) ? page : view.allowed.has('dashboard') ? 'dashboard' : view.allowed.keys().next().value;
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
  WORKSPACE = workspace({ h, api, t, user: ME, nav: NAV.filter(([key]) => !BRANDING.disabled.includes(key) && (!ME.modules || ME.modules.includes(key))), role: PROFILE_LABELS[ME.profile] || ROLE[ME.role], password, language, logout, refresh: route, app: $app });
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
  if (ME) await applyBranding();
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
function render() { if (!ME) { loginView(); return; } if (ME.must_change) { passwordView(); return; } shell(); route(); }
/** Première connexion : aucun autre écran tant que le mot de passe temporaire n'est pas remplacé. */
function passwordView() {
  const input = (label) => h('input', { type: 'password', 'aria-label': label, autocomplete: 'new-password' });
  const current = input('Mot de passe temporaire'), next = input('Nouveau mot de passe');
  const error = h('div');
  const go = async () => {
    try { await api('/me/password', { method: 'POST', body: { current: current.value, next: next.value } }); await start(); }
    catch (e) { error.replaceChildren(h('div', { class: 'err' }, e.message)); }
  };
  $app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'box' }, h('h1', {}, 'Nouveau mot de passe'), h('p', {}, 'Remplacez votre mot de passe temporaire (10+ caractères, 3 types). — غيّر كلمة المرور المؤقتة'), error,
    h('label', {}, 'Mot de passe temporaire'), current, h('label', {}, 'Nouveau mot de passe'), next, h('div', { style: 'margin-top:16px' }, h('button', { style: 'width:100%', onclick: go }, 'Valider')))));
}
window.addEventListener('keydown', (event) => { if (ME) WORKSPACE?.keyboard(event); });
window.addEventListener('beforeunload', (event) => { if (window.erpDirty) event.preventDefault(); });
window.addEventListener('hashchange', (event) => {
  if (window.erpDirty) {
    if (!confirm(t('Modifications non enregistrées. Quitter ?'))) { history.replaceState(null, '', event.oldURL); return; }
    window.erpDirty = false;
  }
  if (ME) route();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
import('/demo.js').then((m) => m.startDemo(h)).catch(() => {});
import('/extra.js')
  .then((m) => m.default({ h, api, modal, buildForm, listPage, F, money, fdate, todayIso, pill, toast, can, loaders, opt, ui, t, lang: () => LANG, ME: () => ME }, PAGES, NAV))
  .catch((e) => console.error('modules complémentaires', e))
  .finally(start);
