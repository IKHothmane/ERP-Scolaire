import { icon, dialog, preferences, savePreference } from './workspace.js';

const AR = {
  'Enseignants': 'الأساتذة', 'Nouvel enseignant': 'أستاذ جديد', 'Modifier l’enseignant': 'تعديل الأستاذ', 'Importer': 'استيراد', 'Exporter': 'تصدير', 'Colonnes': 'الأعمدة', 'Chargement…': 'جارٍ التحميل…',
  'Total': 'المجموع', 'Actifs': 'النشطون', 'En congé': 'في عطلة', 'Inactifs': 'غير النشطين', 'Non géré': 'غير مدعوم', 'Actif': 'نشط', 'Inactif': 'غير نشط', 'Tous les statuts': 'كل الوضعيات',
  'Rechercher par nom, CIN, téléphone ou e-mail': 'البحث بالاسم أو البطاقة الوطنية أو الهاتف أو البريد', 'Toutes les matières': 'كل المواد', 'Toutes les classes': 'كل الأقسام', 'Réinitialiser': 'إعادة التعيين',
  'Nom complet': 'الاسم الكامل', 'Matières': 'المواد', 'Classes affectées': 'الأقسام المسندة', 'Téléphone': 'الهاتف', 'E-mail': 'البريد الإلكتروني', 'Date d’embauche': 'تاريخ التوظيف', 'Statut': 'الوضعية', 'CIN': 'البطاقة الوطنية',
  'Actions': 'الإجراءات', 'Dossier': 'الملف', 'Plus d’actions': 'المزيد من الإجراءات', 'Précédent': 'السابق', 'Suivant': 'التالي', 'par page': 'في الصفحة', 'sur': 'من', 'Aucun enseignant trouvé': 'لم يتم العثور على أي أستاذ',
  'Aucun enseignant enregistré': 'لا يوجد أساتذة مسجلون', 'Modifiez la recherche ou les filtres.': 'غيّر البحث أو عوامل التصفية.', 'Consulter le dossier': 'عرض الملف', 'Modifier': 'تعديل', 'Affecter des matières et classes': 'إسناد المواد والأقسام',
  'Consulter l’emploi du temps': 'عرض استعمال الزمن', 'Imprimer la fiche': 'طباعة البطاقة', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع', 'Annuler': 'إلغاء', 'Enregistrer': 'حفظ', 'Valider': 'تأكيد', 'Fermer': 'إغلاق',
  'Informations personnelles': 'المعلومات الشخصية', 'Matières et classes': 'المواد والأقسام', 'Emploi du temps': 'استعمال الزمن', 'Volume horaire hebdomadaire': 'الحصص الأسبوعية', 'Absences et congés': 'الغياب والعطل',
  'Contrat et rémunération': 'العقد والأجر', 'Documents': 'الوثائق', 'Historique': 'السجل', 'Identité': 'الهوية', 'Coordonnées': 'المعطيات الشخصية', 'Poste': 'المنصب', 'Affectations': 'الإسنادات', 'Nom': 'الاسم العائلي', 'Prénom': 'الاسم الشخصي',
  'Matière principale': 'المادة الرئيسية', 'Champ requis': 'حقل مطلوب', 'Format de CIN invalide': 'صيغة البطاقة الوطنية غير صحيحة', 'CIN déjà utilisé par': 'البطاقة الوطنية مستعملة من طرف', 'Téléphone invalide': 'رقم هاتف غير صحيح',
  'E-mail invalide': 'بريد إلكتروني غير صحيح', 'Corrigez les champs indiqués.': 'صحّح الحقول المشار إليها.', 'Enseignant créé': 'تم إنشاء الأستاذ', 'Modifications enregistrées': 'تم حفظ التعديلات', 'Créer l’enseignant': 'إنشاء الأستاذ',
  'Affectations enregistrées': 'تم حفظ الإسنادات', 'Classe': 'القسم', 'Matière': 'المادة', 'Niveau': 'المستوى', 'Aucune affectation': 'لا توجد إسنادات', 'Chargement des affectations…': 'جارٗ تحميل الإسنادات…', 'Ajouter une matière': 'إضافة مادة',
  'Ajouter': 'إضافة', 'remplace': 'يعوّض', 'Archiver l’enseignant': 'أرشفة الأستاذ', 'Restaurer l’enseignant': 'استرجاع الأستاذ', 'Enseignant archivé': 'تمت أرشفة الأستاذ', 'Enseignant restauré': 'تم استرجاع الأستاذ',
  'L’enseignant passe au statut « inactif » : il reste dans les affectations et l’historique, et peut être restauré. Son compte de connexion n’est pas modifié.': 'سيصبح الأستاذ «غير نشط»: تبقى إسناداته وسجله محفوظة ويمكن استرجاعه. حساب الدخول الخاص به لا يتغير.',
  'L’enseignant redevient « actif » (en poste).': 'سيعود الأستاذ «نشطا» (في منصبه).', 'Compte de connexion': 'حساب الدخول', 'Aucun compte lié': 'لا يوجد حساب مرتبط', 'Le statut professionnel est indépendant du compte de connexion.': 'الوضعية المهنية مستقلة عن حساب الدخول.',
  'Lundi': 'الاثنين', 'Mardi': 'الثلاثاء', 'Mercredi': 'الأربعاء', 'Jeudi': 'الخميس', 'Vendredi': 'الجمعة', 'Samedi': 'السبت', 'Aucun cours planifié': 'لا توجد حصص مبرمجة', 'Salle': 'القاعة', 'Heures par semaine': 'ساعات في الأسبوع',
  'Total hebdomadaire': 'المجموع الأسبوعي', 'Jours travaillés': 'أيام العمل', 'Classes': 'الأقسام', 'Créneaux': 'الحصص', 'Jour': 'اليوم', 'Heures': 'الساعات', 'Calculé à partir de l’emploi du temps.': 'محسوب انطلاقا من استعمال الزمن.',
  'Les absences et congés des enseignants ne sont pas encore enregistrés : une nouvelle table est nécessaire.': 'غياب وعطل الأساتذة غير مسجلة بعد: يلزم جدول جديد.',
  'Le contrat et la rémunération ne sont pas encore enregistrés : de nouveaux champs sont nécessaires. Cet onglet est réservé à la direction.': 'العقد والأجر غير مسجلين بعد: يلزم إضافة حقول جديدة. هذا التبويب خاص بالإدارة.',
  'Les documents confidentiels ne sont pas encore pris en charge : une nouvelle table est nécessaire. Cet onglet est réservé à la direction.': 'الوثائق السرية غير مدعومة بعد: يلزم جدول جديد. هذا التبويب خاص بالإدارة.',
  'Date et heure': 'التاريخ والوقت', 'Utilisateur': 'المستخدم', 'Action': 'الإجراء', 'Création': 'إنشاء', 'Modification': 'تعديل', 'Suppression': 'حذف', 'Aucune opération enregistrée pour cet enseignant parmi les 300 dernières.': 'لا توجد عمليات مسجلة لهذا الأستاذ ضمن آخر 300 عملية.',
  'Enseignant introuvable': 'الأستاذ غير موجود', 'Retour aux enseignants': 'العودة إلى الأساتذة', 'Importer des enseignants': 'استيراد أساتذة', 'Fichier CSV': 'ملف CSV', 'Encodage': 'الترميز', 'Télécharger le modèle': 'تحميل النموذج',
  'Ligne': 'السطر', 'Nouveau': 'جديد', 'Doublon de CIN (ignoré)': 'تكرار البطاقة الوطنية (متجاهل)', 'Matière inconnue (ignorée)': 'مادة غير معروفة (متجاهلة)', 'Erreur': 'خطأ', 'Importation…': 'جارٍ الاستيراد…', 'Fichier vide.': 'الملف فارغ.',
  'Maximum 1000 lignes.': '1000 سطر كحد أقصى.', 'Colonnes Nom et Prénom introuvables.': 'لم يتم العثور على عمودي الاسم العائلي والشخصي.', 'Aucune ligne importable.': 'لا يوجد أي سطر قابل للاستيراد.', 'Date invalide': 'تاريخ غير صحيح',
  'enseignants': 'أساتذة', 'Réservé à la direction.': 'خاص بالإدارة.', 'Fiche enseignant': 'بطاقة الأستاذ', 'Imprimé le': 'طُبع في', 'Aucune': 'لا شيء', 'Responsable de matière': 'المادة', 'Reste': 'المتبقي', 'Matière non affectée': 'مادة غير مسندة',
};

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const COLUMNS = [['subjects', 'Matières'], ['classes', 'Classes affectées'], ['phone', 'Téléphone'], ['email', 'E-mail'], ['hired', 'Date d’embauche'], ['status', 'Statut'], ['cin', 'CIN']];
const DEFAULT_COLUMNS = ['subjects', 'classes', 'phone', 'email', 'hired', 'status'];
const SIZES = [25, 50, 100];
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
const norm = (value) => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const normCin = (value) => String(value ?? '').replace(/[\s.-]/g, '').toUpperCase();
const fullName = (t) => `${t.last_name} ${t.first_name}`;
const isActive = (t) => t.active !== 0;
const minutes = (time) => { const [a, b] = String(time).split(':').map(Number); return a * 60 + (b || 0); };
const hoursText = (min) => `${(min / 60).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} h`;

let assignCache = null;

function ensureStyles(h) {
  if (document.getElementById('students-css')) return Promise.resolve();
  return new Promise((resolve) => {
    const link = h('link', { id: 'students-css', rel: 'stylesheet', href: '/students.css' });
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
}

function parseCsv(textValue) {
  const source = String(textValue).replace(/^﻿/, '');
  const first = source.split(/\r?\n/, 1)[0] || '';
  const delimiter = [';', ',', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c === '"') { if (source[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell.replace(/\r$/, '')); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim() !== ''));
}

export async function renderTeachers(root, arg, ctx) {
  const { h, api, can, user, fdate, pill, toast, lang } = ctx;
  const tr = (value) => (lang() === 'ar' && AR[value]) || value;
  const rtl = () => lang() === 'ar';
  const canWrite = can('admin', 'directeur');
  const canSensitive = can('admin', 'directeur');
  await ensureStyles(h);

  const loading = h('div', { class: 'st-empty' }, tr('Chargement…'));
  root.append(loading);
  let teachers, subjects, classes, levels, years;
  try { [teachers, subjects, classes, levels, years] = await Promise.all([api('/teachers?limit=5000'), api('/subjects'), api('/classes'), api('/levels'), api('/years')]); } catch (error) { loading.replaceWith(h('div', { class: 'err', role: 'alert' }, error.message)); return; }
  loading.remove();
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const classById = new Map(classes.map((c) => [c.id, c]));
  const levelById = new Map(levels.map((l) => [l.id, l]));
  const currentYear = years.find((y) => y.current);
  const yearClasses = classes.filter((c) => !currentYear || c.year_id === currentYear.id).sort((a, b) => (levelById.get(a.level_id)?.position ?? 0) - (levelById.get(b.level_id)?.position ?? 0) || collator.compare(a.name, b.name));

  /* ---------- affectations (class_subjects) : lues classe par classe, aucune API ne les regroupe ---------- */
  const fresh = (cache) => cache && Date.now() - cache.at < 120000;
  const ensureAssign = () => {
    if (!fresh(assignCache)) {
      const st = { at: Date.now(), entries: new Map(), done: 0, ready: false, progress: null };
      st.promise = (async () => {
        let next = 0;
        const worker = async () => {
          while (next < yearClasses.length) {
            const c = yearClasses[next++];
            try { st.entries.set(c.id, await api(`/classes/${c.id}/subjects`)); } catch { st.entries.set(c.id, []); }
            st.done++;
            if (st.done % 5 === 0) st.progress?.();
          }
        };
        await Promise.all(Array.from({ length: 6 }, worker));
        st.ready = true; st.at = Date.now();
        return st;
      })();
      st.promise.catch(() => { if (assignCache === st) assignCache = null; });
      assignCache = st;
    }
    return assignCache.promise;
  };
  const assignReady = () => !!assignCache?.ready;
  let byTeacher = new Map();
  const index = () => {
    byTeacher = new Map();
    if (!assignCache) return;
    for (const [classId, rows] of assignCache.entries) for (const r of rows) {
      if (!r.teacher_id) continue;
      if (!byTeacher.has(r.teacher_id)) byTeacher.set(r.teacher_id, []);
      byTeacher.get(r.teacher_id).push({ class: classById.get(classId), subject_id: r.subject_id, name: r.name });
    }
  };
  const assignmentsOf = (id) => byTeacher.get(id) || [];
  const subjectsOf = (t) => {
    const names = new Set();
    if (t.subject_id && subjectById.get(t.subject_id)) names.add(subjectById.get(t.subject_id).name);
    assignmentsOf(t.id).forEach((a) => names.add(a.name));
    return [...names];
  };
  const classesOf = (t) => [...new Set(assignmentsOf(t.id).map((a) => a.class?.name).filter(Boolean))].sort(collator.compare);

  /* ---------- outils d'interface ---------- */
  const initials = (t) => ((t.last_name || '?')[0] + (t.first_name || '')[0]).toUpperCase();
  const avatar = (t, big) => h('span', { class: 'st-avatar' + (big ? ' lg' : ''), 'aria-hidden': 'true' }, initials(t));
  const alertBox = (message, extra) => h('div', { class: 'st-alert', role: 'alert' }, icon('CircleAlert'), h('div', { class: 'st-alert-text' }, message, extra || ''));
  const iconButton = (name, label, onclick) => h('button', { class: 'icon-button', type: 'button', 'aria-label': label, title: label, onclick }, icon(name));
  const uiButton = (name, label, onclick, cls = '') => h('button', { class: 'ui-button ' + cls, type: 'button', onclick }, name ? icon(name) : '', h('span', {}, label));
  const rows = (pairs) => h('dl', { class: 'data-rows' }, ...pairs.map(([k, v]) => h('div', {}, h('dt', {}, tr(k)), h('dd', {}, v == null || v === '' ? '—' : v))));
  const statusPill = (t) => (isActive(t) ? pill(tr('Actif'), 'ok') : pill(tr('Inactif'), 'mut'));
  const note = (message) => h('div', { class: 'st-alert st-note', role: 'note' }, icon('CircleAlert'), h('div', { class: 'st-alert-text' }, tr(message)));
  let uid = 0;
  function field(label, input, { required, full } = {}) {
    const id = 'tf' + (++uid);
    input.id = id;
    const error = h('span', { class: 'st-fe', id: id + 'e', hidden: true });
    input.setAttribute('aria-describedby', id + 'e');
    if (required) input.setAttribute('aria-required', 'true');
    const wrap = h('div', { class: full ? 'full' : '' }, h('label', { for: id }, tr(label), required ? h('i', {}, ' *') : ''), input, error);
    return { wrap, input, fail(message) { error.hidden = !message; error.textContent = message || ''; input.setAttribute('aria-invalid', message ? 'true' : 'false'); } };
  }
  const textInput = (extra = {}) => h('input', { type: 'text', autocomplete: 'off', ...extra });

  /* ---------- menus flottants ---------- */
  let popover = null;
  function closePopover(restore) {
    if (!popover) return;
    const { node, anchor, off } = popover;
    popover = null; off(); node.remove();
    if (restore) anchor.focus();
  }
  function openPopover(anchor, node) {
    closePopover();
    (anchor.closest('dialog') || document.body).append(node);
    const box = anchor.getBoundingClientRect();
    const width = node.offsetWidth, height = node.offsetHeight;
    let top = box.bottom + 4;
    if (top + height > innerHeight - 8) top = Math.max(8, box.top - height - 4);
    const left = Math.min(Math.max(8, rtl() ? box.left : box.right - width), Math.max(8, innerWidth - width - 8));
    node.style.top = top + 'px'; node.style.left = left + 'px';
    const onDown = (event) => { if (!node.contains(event.target) && !anchor.contains(event.target)) closePopover(); };
    const onKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePopover(true); return; }
      if (event.key === 'Tab') { closePopover(); return; }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = [...node.querySelectorAll('button:not([disabled]), input')];
      if (!items.length) return;
      event.preventDefault();
      const at = items.indexOf(document.activeElement);
      items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    };
    const away = () => closePopover();
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', away);
    addEventListener('scroll', away, true);
    popover = { node, anchor, off: () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('resize', away);
      removeEventListener('scroll', away, true);
    } };
    node.querySelector('button:not([disabled]), input')?.focus();
  }
  function openMenu(anchor, items) {
    openPopover(anchor, h('div', { class: 'st-menu', role: 'menu' }, ...items.map((item) => (item === '-' ? h('hr') : h('button', {
      type: 'button', role: 'menuitem', class: item.danger ? 'danger' : '', disabled: item.disabled, title: item.title,
      onclick: () => { closePopover(); item.run(); },
    }, icon(item.icon), item.label)))));
  }
  function actionDialog({ title, message, nodes = [], confirmLabel, danger, run, done, trigger, wide }) {
    const feedback = h('div');
    const buttons = h('div', { class: 'foot' });
    const body = h('div', { class: 'st-confirm' + (wide ? ' st-pad' : '') }, message ? h('p', {}, message) : '', ...nodes, feedback, buttons);
    const ok = h('button', { class: 'ui-button ' + (danger ? 'danger' : 'primary'), type: 'button' }, h('span', {}, confirmLabel));
    buttons.append(h('button', { class: 'ui-button', type: 'button', onclick: () => box.close() }, h('span', {}, tr('Annuler'))), ok);
    const box = dialog(h, title, body, trigger);
    if (wide) box.classList.add('st-wide');
    ok.addEventListener('click', async () => {
      feedback.replaceChildren();
      buttons.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try { await run(); box.close(); await done?.(); } catch (error) {
        buttons.querySelectorAll('button').forEach((b) => { b.disabled = false; });
        feedback.replaceChildren(alertBox(error.message));
      }
    });
    return box;
  }
  function downloadFile(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = h('a', { href: url, download: name });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const csvCell = (value) => {
    let v = String(value ?? '');
    if (/^[=+@\t\r]/.test(v)) v = "'" + v;
    return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };

  /* ---------- panneau d'affectation matières × classes (class_subjects) ---------- */
  function assignPanel(teacherId) {
    const entries = new Map();
    for (const [classId, list] of assignCache.entries) entries.set(classId, list.map((r) => ({ ...r, mine: !!teacherId && r.teacher_id === teacherId, was: !!teacherId && r.teacher_id === teacherId })));
    const touched = new Set();
    const wrap = h('div', { class: 'st-assign' });
    const summaryCount = (classId) => entries.get(classId).filter((r) => r.mine).length;
    for (const c of yearClasses) {
      const count = h('span', { class: 'st-muted' });
      const body = h('div', { class: 'st-assign-body' });
      const details = h('details', { class: 'st-assign-class' }, h('summary', {}, h('span', {}, c.name, ' ', h('small', { class: 'st-muted' }, levelById.get(c.level_id)?.name || '')), count));
      const updateCount = () => { const n = summaryCount(c.id); count.textContent = n ? String(n) : ''; };
      const drawBody = () => {
        const list = entries.get(c.id);
        const used = new Set(list.map((r) => r.subject_id));
        const add = h('select', { 'aria-label': tr('Ajouter une matière') }, h('option', { value: '' }, `+ ${tr('Ajouter une matière')}`), ...subjects.filter((s) => !used.has(s.id)).map((s) => h('option', { value: s.id }, s.name)));
        add.addEventListener('change', () => {
          if (!add.value) return;
          list.push({ subject_id: Number(add.value), name: subjectById.get(Number(add.value)).name, teacher_id: null, teacher: null, mine: true, was: false });
          touched.add(c.id); updateCount(); drawBody();
        });
        body.replaceChildren(...list.map((r) => {
          const box = h('input', { type: 'checkbox', checked: r.mine ? true : null });
          box.addEventListener('change', () => { r.mine = box.checked; touched.add(c.id); updateCount(); });
          const other = r.teacher_id && r.teacher_id !== teacherId ? h('small', { class: 'st-muted' }, ` · ${tr('remplace')} ${r.teacher}`) : '';
          return h('label', { class: 'st-pick-row' }, box, h('span', {}, r.name, other));
        }), add);
      };
      details.addEventListener('toggle', () => { if (details.open && !body.childElementCount) drawBody(); });
      details.append(body);
      updateCount();
      wrap.append(details);
    }
    if (!yearClasses.length) wrap.append(h('p', { class: 'st-muted' }, tr('Aucune affectation')));
    return { node: wrap, touched: () => touched.size > 0,
      async apply(id) {
        for (const classId of touched) {
          const body = entries.get(classId).map((r) => ({ subject_id: r.subject_id, teacher_id: r.mine ? id : (r.was ? null : r.teacher_id) }));
          await api(`/classes/${classId}/subjects`, { method: 'PUT', body });
          assignCache.entries.set(classId, await api(`/classes/${classId}/subjects`));
        }
        index();
      } };
  }
  async function openAssign(teacher, after, trigger) {
    try { await ensureAssign(); } catch (error) { toast(error.message, true); return; }
    const panel = assignPanel(teacher.id);
    actionDialog({ title: `${tr('Affecter des matières et classes')} · ${fullName(teacher)}`, nodes: [panel.node], confirmLabel: tr('Valider'), wide: true, trigger,
      run: () => panel.apply(teacher.id), done: async () => { toast(tr('Affectations enregistrées')); await after?.(); } });
  }

  /* ---------- formulaire Ajouter / Modifier (panneau latéral) ---------- */
  function openForm(teacher, after) {
    const editing = !!teacher;
    const cur = teacher || {};
    let savedId = cur.id;
    const subjectSelect = h('select', {}, h('option', { value: '' }, '—'), ...subjects.map((s) => h('option', { value: s.id }, s.name)));
    const f = {
      last_name: field('Nom', textInput(), { required: true }),
      first_name: field('Prénom', textInput(), { required: true }),
      cin: field('CIN', textInput({ placeholder: 'ex. AB123456' })),
      phone: field('Téléphone', textInput({ type: 'tel', inputmode: 'tel', dir: 'ltr', class: 'st-bidi' })),
      email: field('E-mail', textInput({ type: 'email', dir: 'ltr', class: 'st-bidi' })),
      subject_id: field('Matière principale', subjectSelect),
      hire_date: field('Date d’embauche', h('input', { type: 'date' })),
    };
    for (const [key, item] of Object.entries(f)) item.input.value = cur[key] ?? '';
    const read = (key) => { const v = f[key].input.value.trim(); return v === '' ? null : v; };
    const validate = () => {
      const errors = {};
      for (const key of ['last_name', 'first_name']) if (!read(key)) errors[key] = tr('Champ requis');
      const cin = normCin(read('cin'));
      if (cin) {
        const owner = teachers.find((t) => t.id !== savedId && normCin(t.cin) === cin);
        if (owner) errors.cin = `${tr('CIN déjà utilisé par')} ${fullName(owner)}`;
        else if (cin !== normCin(cur.cin) && !/^[A-Z]{1,2}\d{3,8}$/.test(cin)) errors.cin = tr('Format de CIN invalide');
      }
      if (read('phone') && !/^\+?[0-9 .()-]{6,20}$/.test(read('phone'))) errors.phone = tr('Téléphone invalide');
      if (read('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(read('email'))) errors.email = tr('E-mail invalide');
      return errors;
    };
    for (const [key, item] of Object.entries(f)) item.input.addEventListener('input', () => { if (item.input.getAttribute('aria-invalid') === 'true') item.fail(validate()[key]); });

    const feedback = h('div');
    const slot = h('div', {}, h('p', { class: 'st-muted' }, tr('Chargement des affectations…')));
    let panel = null;
    const submit = h('button', { class: 'ui-button primary', type: 'submit', disabled: true }, h('span', {}, editing ? tr('Enregistrer') : tr('Créer l’enseignant')));
    (async () => {
      try { await ensureAssign(); panel = assignPanel(cur.id); slot.replaceChildren(panel.node); } catch (error) { slot.replaceChildren(alertBox(error.message)); }
      submit.disabled = false;
    })();
    const send = async () => {
      feedback.replaceChildren();
      const errors = validate();
      Object.entries(f).forEach(([key, item]) => item.fail(errors[key]));
      const first = Object.keys(errors)[0];
      if (first) { f[first].input.focus(); feedback.replaceChildren(alertBox(tr('Corrigez les champs indiqués.'))); return; }
      const body = {};
      for (const key of Object.keys(f)) body[key] = read(key);
      if (body.cin) body.cin = normCin(body.cin);
      if (body.subject_id) body.subject_id = Number(body.subject_id);
      submit.disabled = true;
      try {
        if (savedId) await api(`/teachers/${savedId}`, { method: 'PUT', body });
        else { savedId = (await api('/teachers', { method: 'POST', body: { ...body, active: 1 } })).id; teachers.push({ ...body, id: savedId, active: 1 }); }
        const at = teachers.findIndex((t) => t.id === savedId);
        teachers[at] = { ...teachers[at], ...body, id: savedId };
        if (panel?.touched()) await panel.apply(savedId);
        box.close();
        toast(editing ? tr('Modifications enregistrées') : tr('Enseignant créé'));
        await after?.(teachers[at]);
      } catch (error) { submit.disabled = false; feedback.replaceChildren(alertBox(error.message)); }
    };
    const section = (iconName, title, ...items) => h('section', { class: 'st-section' }, h('h3', {}, icon(iconName), tr(title)), h('div', { class: 'st-grid' }, ...items.map((x) => x.wrap)));
    const form = h('form', { class: 'st-form', novalidate: true, onsubmit: (event) => { event.preventDefault(); send(); } }, feedback,
      h('div', { class: 'st-form-body' }, section('Users', 'Identité', f.last_name, f.first_name, f.cin), section('Mail', 'Coordonnées', f.phone, f.email),
        section('BriefcaseBusiness', 'Poste', f.subject_id, f.hire_date),
        h('section', { class: 'st-section' }, h('h3', {}, icon('School'), tr('Affectations')), slot)),
      h('div', { class: 'st-form-foot' }, h('button', { class: 'ui-button', type: 'button', onclick: () => box.close() }, h('span', {}, tr('Annuler'))), submit));
    const box = dialog(h, editing ? `${tr('Modifier l’enseignant')} · ${fullName(cur)}` : tr('Nouvel enseignant'), form);
    box.classList.add('st-drawer');
    f.last_name.input.focus();
  }

  /* ---------- actions ---------- */
  const go = (id, tab) => { location.hash = '#teachers/' + id + (tab ? '/' + tab : ''); };
  function setActive(teacher, value, trigger, after) {
    actionDialog({ title: tr(value ? 'Restaurer l’enseignant' : 'Archiver l’enseignant'), trigger, confirmLabel: tr(value ? 'Restaurer' : 'Archiver'),
      message: `${fullName(teacher)} — ${tr(value ? 'L’enseignant redevient « actif » (en poste).' : 'L’enseignant passe au statut « inactif » : il reste dans les affectations et l’historique, et peut être restauré. Son compte de connexion n’est pas modifié.')}`,
      run: async () => { await api(`/teachers/${teacher.id}`, { method: 'PUT', body: { active: value } }); const at = teachers.findIndex((t) => t.id === teacher.id); if (at >= 0) teachers[at] = { ...teachers[at], active: value }; },
      done: () => { toast(tr(value ? 'Enseignant restauré' : 'Enseignant archivé')); after?.(); } });
  }
  async function printSheet(teacher) {
    let slots = [];
    try { slots = await api(`/timetable-view?teacher_id=${teacher.id}`); } catch { /* fiche sans emploi du temps */ }
    try { await ensureAssign(); index(); } catch { /* fiche sans affectations */ }
    const total = slots.reduce((sum, s) => sum + minutes(s.end_time) - minutes(s.start_time), 0);
    const sheet = h('div', { class: 'st-print-root' }, h('div', { class: 'st-sheet' },
      h('h1', {}, `${tr('Fiche enseignant')} · ${fullName(teacher)}`),
      rows([['Nom', teacher.last_name], ['Prénom', teacher.first_name], ['CIN', teacher.cin], ['Téléphone', teacher.phone], ['E-mail', teacher.email], ['Date d’embauche', teacher.hire_date ? fdate(teacher.hire_date) : ''],
        ['Matière principale', subjectById.get(teacher.subject_id)?.name], ['Statut', isActive(teacher) ? tr('Actif') : tr('Inactif')], ['Classes affectées', classesOf(teacher).join(', ')], ['Matières', subjectsOf(teacher).join(', ')], ['Heures par semaine', slots.length ? hoursText(total) : '']]),
      h('p', { class: 'st-muted' }, `${tr('Imprimé le')} ${fdate(new Date().toISOString().slice(0, 10))}`)));
    document.body.append(sheet);
    document.body.classList.add('st-printing');
    const cleanup = () => { sheet.remove(); document.body.classList.remove('st-printing'); removeEventListener('afterprint', cleanup); };
    addEventListener('afterprint', cleanup);
    window.print();
  }
  function menuItems(teacher, trigger, mc) {
    const items = [];
    if (!mc.inDossier) items.push({ icon: 'Eye', label: tr('Consulter le dossier'), run: () => go(teacher.id) });
    if (canWrite) {
      items.push({ icon: 'Pencil', label: tr('Modifier'), run: () => openForm(teacher, mc.after) });
      items.push({ icon: 'School', label: tr('Affecter des matières et classes'), run: () => openAssign(teacher, mc.after, trigger) });
    }
    items.push({ icon: 'CalendarDays', label: tr('Consulter l’emploi du temps'), run: () => (mc.goTab ? mc.goTab('edt') : go(teacher.id, 'edt')) });
    items.push({ icon: 'Printer', label: tr('Imprimer la fiche'), run: () => printSheet(teacher) });
    if (canWrite) {
      items.push('-');
      items.push(isActive(teacher) ? { icon: 'Archive', label: tr('Archiver'), run: () => setActive(teacher, 0, trigger, mc.after) } : { icon: 'ArchiveRestore', label: tr('Restaurer'), run: () => setActive(teacher, 1, trigger, mc.after) });
    }
    return items;
  }

  /* ---------- import CSV ---------- */
  const IMPORT_ALIASES = {
    last_name: ['nom', 'nom de famille', 'last name'], first_name: ['prenom', 'first name'], cin: ['cin', 'cni'], phone: ['telephone', 'tel', 'gsm', 'mobile', 'phone'],
    email: ['email', 'e mail', 'mail', 'courriel'], subject: ['matiere', 'matiere principale', 'discipline', 'subject'], hire_date: ['date d embauche', 'date embauche', 'embauche', 'hire date'],
  };
  const IMPORT_HEADERS = ['Nom', 'Prénom', 'CIN', 'Téléphone', 'E-mail', 'Matière', 'Date d’embauche'];
  const parseDate = (value) => {
    const v = String(value || '').trim();
    if (!v) return null;
    let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
    const iso = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : (/^\d{4}-\d{2}-\d{2}/.exec(v) || [''])[0];
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso)) ? iso : undefined;
  };
  function openImport(after) {
    const file = h('input', { type: 'file', accept: '.csv,.txt', 'aria-label': tr('Fichier CSV') });
    const encoding = h('select', { 'aria-label': tr('Encodage') }, h('option', { value: 'utf-8' }, 'UTF-8'), h('option', { value: 'windows-1252' }, 'Windows-1252'));
    const out = h('div');
    const status = h('p', { class: 'st-muted', role: 'status' });
    let ready = [];
    const importButton = h('button', { class: 'ui-button primary', type: 'button', disabled: true }, icon('Upload'), h('span', {}, tr('Importer')));
    const analyse = (source) => {
      const table = parseCsv(source);
      if (table.length < 2) throw new Error(tr('Fichier vide.'));
      if (table.length > 1001) throw new Error(tr('Maximum 1000 lignes.'));
      const index2 = {};
      table[0].forEach((head, i) => { const n = norm(head).replace(/[^a-z0-9]+/g, ' ').trim(); for (const [key, aliases] of Object.entries(IMPORT_ALIASES)) if (index2[key] === undefined && aliases.includes(n)) index2[key] = i; });
      if (index2.last_name === undefined || index2.first_name === undefined) throw new Error(tr('Colonnes Nom et Prénom introuvables.'));
      const subjectByName = new Map(subjects.map((s) => [norm(s.name), s.id]));
      const seen = new Set(teachers.map((t) => normCin(t.cin)).filter(Boolean));
      return table.slice(1).map((cells, i) => {
        const get = (key) => (index2[key] === undefined ? '' : String(cells[index2[key]] ?? '').trim());
        const rec = { last_name: get('last_name'), first_name: get('first_name'), cin: normCin(get('cin')) || null, phone: get('phone') || null, email: get('email') || null, subject_id: null, hire_date: null, active: 1 };
        let state = ['Nouveau', 'ok'];
        const date = parseDate(get('hire_date'));
        if (!rec.last_name || !rec.first_name) state = [`${tr('Erreur')} : ${tr('Champ requis')}`, 'bad'];
        else if (rec.cin && seen.has(rec.cin)) state = ['Doublon de CIN (ignoré)', 'bad'];
        else if (rec.cin && !/^[A-Z]{1,2}\d{3,8}$/.test(rec.cin)) state = [`${tr('Erreur')} : ${tr('Format de CIN invalide')}`, 'bad'];
        else if (rec.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email)) state = [`${tr('Erreur')} : ${tr('E-mail invalide')}`, 'bad'];
        else if (rec.phone && !/^\+?[0-9 .()-]{6,20}$/.test(rec.phone)) state = [`${tr('Erreur')} : ${tr('Téléphone invalide')}`, 'bad'];
        else if (date === undefined) state = [`${tr('Erreur')} : ${tr('Date invalide')}`, 'bad'];
        else {
          rec.hire_date = date;
          if (get('subject')) { rec.subject_id = subjectByName.get(norm(get('subject'))) ?? null; if (!rec.subject_id) state = ['Matière inconnue (ignorée)', 'warn']; }
        }
        const importable = state[1] !== 'bad';
        if (importable && rec.cin) seen.add(rec.cin);
        return { line: i + 2, rec, state, importable, subject: get('subject') };
      });
    };
    const read = () => {
      out.replaceChildren(); importButton.disabled = true; ready = [];
      const picked = file.files[0];
      if (!picked) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const list = analyse(String(reader.result));
          ready = list.filter((x) => x.importable);
          out.replaceChildren(h('p', { class: 'st-muted' }, `${list.length} ${tr('Ligne')} · ${tr('Nouveau')} : ${ready.length} · ${tr('Erreur')} : ${list.length - ready.length}`),
            h('div', { class: 'st-table-wrap', style: 'max-height:40dvh' }, h('table', { class: 'st-mini' },
              h('thead', {}, h('tr', {}, ...['Ligne', 'Nom complet', 'CIN', 'Matière', 'Statut'].map((c) => h('th', {}, tr(c))))),
              h('tbody', {}, ...list.slice(0, 200).map((x) => h('tr', {}, h('td', {}, x.line), h('td', {}, `${x.rec.last_name} ${x.rec.first_name}`), h('td', {}, x.rec.cin || '—'), h('td', {}, x.subject || '—'), h('td', {}, pill(tr(x.state[0]), x.state[1]))))))));
          importButton.disabled = !ready.length;
          if (!ready.length) out.append(alertBox(tr('Aucune ligne importable.')));
        } catch (error) { out.replaceChildren(alertBox(error.message)); }
      };
      reader.readAsText(picked, encoding.value);
    };
    file.addEventListener('change', read);
    encoding.addEventListener('change', read);
    importButton.addEventListener('click', async () => {
      importButton.disabled = true;
      let created = 0;
      try {
        for (const item of ready) {
          status.textContent = `${tr('Importation…')} ${created}/${ready.length}`;
          const { id } = await api('/teachers', { method: 'POST', body: item.rec });
          teachers.push({ ...item.rec, id });
          created++;
        }
        box.close();
        toast(`${created} ${tr('enseignants')}`);
      } catch (error) {
        teachers = await api('/teachers?limit=5000').catch(() => teachers);
        out.replaceChildren(alertBox(`${error.message} (${created}/${ready.length})`));
      }
      after?.();
    });
    const body = h('div', { class: 'st-pad' },
      h('div', { class: 'st-actions' }, file, encoding, uiButton('FileDown', tr('Télécharger le modèle'), () => downloadFile('modele-enseignants.csv', '﻿' + IMPORT_HEADERS.join(';') + '\r\n', 'text/csv;charset=utf-8'), 'sm')),
      h('div', { style: 'margin-top:12px' }, out, status),
      h('div', { class: 'st-form-foot', style: 'margin:12px -16px -14px' }, importButton));
    const box = dialog(h, tr('Importer des enseignants'), body);
    box.classList.add('st-wide');
  }

  /* ================= PAGE LISTE ================= */
  async function listPage() {
    const state = { q: '', subject: '', classId: '', status: 'actifs', sort: 'name', dir: 1, page: 1,
      size: preferences(user, 'teachers-size', 25), cols: new Set(preferences(user, 'teachers-cols', DEFAULT_COLUMNS)) };
    if (!SIZES.includes(state.size)) state.size = 25;
    let filtered = [];
    const search = h('input', { type: 'search', placeholder: tr('Rechercher par nom, CIN, téléphone ou e-mail'), 'aria-label': tr('Rechercher par nom, CIN, téléphone ou e-mail') });
    const selects = { subject: h('select', { 'aria-label': tr('Matières') }), classId: h('select', { 'aria-label': tr('Classe') }), status: h('select', { 'aria-label': tr('Statut') }) };
    const fill = (select, list) => select.replaceChildren(...list.map(([value, label]) => h('option', { value }, label)));
    fill(selects.subject, [['', tr('Toutes les matières')], ...[...subjects].sort((a, b) => collator.compare(a.name, b.name)).map((s) => [String(s.id), s.name])]);
    fill(selects.classId, [['', tr('Toutes les classes')], ...yearClasses.map((c) => [String(c.id), c.name])]);
    fill(selects.status, [['actifs', tr('Actifs')], ['inactifs', tr('Inactifs')], ['', tr('Tous les statuts')]]);
    Object.entries(selects).forEach(([key, select]) => { select.value = state[key]; select.addEventListener('change', () => { state[key] = select.value; state.page = 1; draw(); }); });
    const reset = uiButton('X', tr('Réinitialiser'), () => {
      Object.assign(state, { q: '', subject: '', classId: '', status: 'actifs', page: 1 });
      search.value = ''; Object.entries(selects).forEach(([key, select]) => { select.value = state[key]; }); draw();
    }, 'sm');
    reset.hidden = true;
    let timer;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = search.value; state.page = 1; draw(); }, 150); });

    const sorters = {
      name: (a, b) => collator.compare(a.last_name, b.last_name) || collator.compare(a.first_name, b.first_name),
      subjects: (a, b) => collator.compare(subjectsOf(a)[0] || '￿', subjectsOf(b)[0] || '￿'),
      classes: (a, b) => assignmentsOf(a.id).length - assignmentsOf(b.id).length,
      phone: (a, b) => collator.compare(a.phone || '￿', b.phone || '￿'),
      email: (a, b) => collator.compare(a.email || '￿', b.email || '￿'),
      cin: (a, b) => collator.compare(a.cin || '￿', b.cin || '￿'),
      hired: (a, b) => collator.compare(a.hire_date || '', b.hire_date || ''),
      status: (a, b) => Number(isActive(b)) - Number(isActive(a)),
    };
    const chips = (list, empty) => (list.length ? h('span', {}, list.slice(0, 3).join(', '), list.length > 3 ? h('span', { class: 'st-muted' }, ` +${list.length - 3}`) : '') : h('span', { class: 'st-muted' }, empty));
    const cellOf = {
      subjects: (t) => h('td', { title: subjectsOf(t).join(', ') }, chips(subjectsOf(t), assignReady() ? '—' : '…')),
      classes: (t) => h('td', { title: classesOf(t).join(', ') }, chips(classesOf(t), assignReady() ? '—' : '…')),
      phone: (t) => h('td', { dir: 'ltr', class: 'st-bidi' }, t.phone || '—'),
      email: (t) => h('td', {}, t.email || '—'),
      hired: (t) => h('td', {}, t.hire_date ? fdate(t.hire_date) : '—'),
      status: (t) => h('td', {}, statusPill(t)),
      cin: (t) => h('td', { dir: 'ltr', class: 'st-bidi' }, t.cin || '—'),
    };
    const applyFilters = () => {
      const tokens = norm(state.q).split(/\s+/).filter(Boolean);
      filtered = teachers.filter((t) => {
        if (state.status === 'actifs' ? !isActive(t) : state.status === 'inactifs' ? isActive(t) : false) return false;
        if (state.subject) {
          const id = Number(state.subject);
          if (t.subject_id !== id && !assignmentsOf(t.id).some((a) => a.subject_id === id)) return false;
        }
        if (state.classId && !assignmentsOf(t.id).some((a) => String(a.class?.id) === state.classId)) return false;
        if (!tokens.length) return true;
        const hay = norm([t.last_name, t.first_name, t.first_name, t.last_name, t.cin, t.phone, t.email].join(' '));
        return tokens.every((token) => hay.includes(token));
      });
      const compare = sorters[state.sort] || sorters.name;
      filtered.sort((a, b) => compare(a, b) * state.dir || sorters.name(a, b));
    };

    const metrics = h('div', { class: 'dashboard-metrics st-metrics' });
    const metric = (iconName, label, value, hint) => h('div', { class: 'metric', title: hint }, h('div', { class: 'metric-label' }, icon(iconName), tr(label)), h('strong', {}, String(value)));
    const tableBox = h('div', { class: 'st-table-wrap' });
    const foot = h('div', { class: 'st-foot' });
    const progress = h('span', { class: 'st-muted', role: 'status' });

    function draw() {
      index();
      applyFilters();
      const active = teachers.filter(isActive).length;
      metrics.replaceChildren(metric('Users', 'Total', teachers.length), metric('UserCheck', 'Actifs', active), metric('CalendarDays', 'En congé', '—', tr('Non géré')), metric('Archive', 'Inactifs', teachers.length - active));
      const pages = Math.max(1, Math.ceil(filtered.length / state.size));
      state.page = Math.min(state.page, pages);
      const from = (state.page - 1) * state.size;
      const slice = filtered.slice(from, from + state.size);
      reset.hidden = !(state.q || state.subject || state.classId || state.status !== 'actifs');
      if (!filtered.length) {
        tableBox.replaceChildren(h('div', { class: 'st-empty' }, icon('Search'), h('b', {}, tr(teachers.length ? 'Aucun enseignant trouvé' : 'Aucun enseignant enregistré')),
          teachers.length ? tr('Modifiez la recherche ou les filtres.') : (canWrite ? uiButton('Plus', tr('Nouvel enseignant'), () => openForm(null, () => draw()), 'primary') : '')));
        foot.replaceChildren(progress);
        return;
      }
      const head = (key, label) => {
        const on = state.sort === key;
        return h('th', { 'aria-sort': on ? (state.dir === 1 ? 'ascending' : 'descending') : 'none' },
          h('button', { class: 'st-sort', type: 'button', 'aria-pressed': String(on), onclick: () => { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = 1; } draw(); } },
            tr(label), icon(on ? (state.dir === 1 ? 'ChevronUp' : 'ChevronDown') : 'ChevronsUpDown')));
      };
      const visible = COLUMNS.filter(([key]) => state.cols.has(key));
      tableBox.replaceChildren(h('table', { class: 'st-table' },
        h('thead', {}, h('tr', {}, head('name', 'Nom complet'), ...visible.map(([key, label]) => head(key, label)), h('th', { class: 'right' }, h('span', { class: 'st-muted' }, tr('Actions'))))),
        h('tbody', {}, ...slice.map((t) => {
          const more = h('button', { class: 'icon-button', type: 'button', 'aria-haspopup': 'menu', 'aria-label': `${tr('Plus d’actions')} · ${fullName(t)}`, title: tr('Plus d’actions') }, icon('Ellipsis'));
          more.addEventListener('click', () => openMenu(more, menuItems(t, more, { after: () => draw() })));
          return h('tr', { class: isActive(t) ? '' : 'archived' }, h('td', {}, h('div', { class: 'st-person' }, avatar(t), h('div', { style: 'min-width:0' }, h('button', { class: 'link', type: 'button', onclick: () => go(t.id) }, fullName(t))))),
            ...visible.map(([key]) => cellOf[key](t)),
            h('td', {}, h('div', { class: 'st-row-actions' }, uiButton('Eye', tr('Dossier'), () => go(t.id), 'sm'), more)));
        }))));
      const numbers = [...new Set([1, state.page - 1, state.page, state.page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
      const pager = h('div', { class: 'st-pager' }, h('button', { class: 'icon-button', type: 'button', 'aria-label': tr('Précédent'), disabled: state.page <= 1, onclick: () => { state.page -= 1; draw(); } }, icon('ChevronLeft')));
      numbers.forEach((n, i) => {
        if (i && n - numbers[i - 1] > 1) pager.append(h('span', { 'aria-hidden': 'true' }, '…'));
        pager.append(h('button', { class: 'page', type: 'button', 'aria-current': n === state.page ? 'page' : null, onclick: () => { state.page = n; draw(); } }, String(n)));
      });
      pager.append(h('button', { class: 'icon-button', type: 'button', 'aria-label': tr('Suivant'), disabled: state.page >= pages, onclick: () => { state.page += 1; draw(); } }, icon('ChevronRight')));
      const size = h('select', { 'aria-label': tr('par page') }, ...SIZES.map((n) => h('option', { value: n }, `${n} / ${tr('par page')}`)));
      size.value = String(state.size);
      size.addEventListener('change', () => { state.size = Number(size.value); state.page = 1; savePreference(user, 'teachers-size', state.size); draw(); });
      foot.replaceChildren(h('span', {}, `${from + 1}–${from + slice.length} ${tr('sur')} ${filtered.length}`, ' ', progress), h('div', { class: 'st-actions' }, size, pager));
    }
    function exportCsv() {
      index(); applyFilters();
      const header = ['Nom', 'Prénom', 'CIN', 'Téléphone', 'E-mail', 'Matières', 'Classes affectées', 'Date d’embauche', 'Statut'];
      const lines = [header, ...filtered.map((t) => [t.last_name, t.first_name, t.cin, t.phone, t.email, subjectsOf(t).join(' | '), classesOf(t).join(' | '), t.hire_date, isActive(t) ? 'Actif' : 'Inactif'])];
      downloadFile(`enseignants-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + lines.map((row) => row.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
    }
    const columnsButton = uiButton('Columns3', tr('Colonnes'), () => {
      openPopover(columnsButton, h('div', { class: 'st-menu st-colmenu', role: 'group', 'aria-label': tr('Colonnes') }, ...COLUMNS.map(([key, label]) => {
        const box = h('input', { type: 'checkbox', checked: state.cols.has(key) ? true : null });
        box.addEventListener('change', () => { if (box.checked) state.cols.add(key); else state.cols.delete(key); savePreference(user, 'teachers-cols', [...state.cols]); draw(); });
        return h('label', {}, box, tr(label));
      })));
    });
    columnsButton.setAttribute('aria-haspopup', 'true');
    root.append(
      h('div', { class: 'st-head' }, h('div', {}, h('h1', {}, tr('Enseignants'))),
        h('div', { class: 'st-actions' }, canWrite ? uiButton('Upload', tr('Importer'), () => openImport(() => draw())) : '', uiButton('Download', tr('Exporter'), exportCsv),
          canWrite ? uiButton('Plus', tr('Nouvel enseignant'), () => openForm(null, () => draw()), 'primary') : '')),
      metrics,
      h('div', { class: 'st-panel' },
        h('div', { class: 'st-filters', role: 'search' }, h('div', { class: 'st-search' }, icon('Search'), search), selects.subject, selects.classId, selects.status, reset, h('span', { class: 'st-spacer' }), columnsButton),
        tableBox, foot));
    draw();
    ensureAssign();
    const st = assignCache;
    st.progress = () => { if (root.isConnected) progress.textContent = `${tr('Chargement des affectations…')} ${st.done}/${yearClasses.length}`; };
    st.promise.then(() => { progress.textContent = ''; if (root.isConnected) draw(); }).catch((error) => { progress.textContent = error.message; });
  }

  /* ================= PAGE DOSSIER ================= */
  async function dossierPage(id) {
    const back = h('a', { class: 'ui-link', href: '#teachers', style: 'margin-bottom:10px' }, icon('ChevronLeft'), tr('Retour aux enseignants'));
    let teacher = teachers.find((t) => t.id === id);
    if (!teacher) { root.append(back, alertBox(tr('Enseignant introuvable'))); return; }
    const head = h('div', { class: 'st-dossier-head' });
    const list = h('div', { class: 'st-tabs', role: 'tablist' });
    const panel = h('div', { class: 'st-tabpanel', role: 'tabpanel' });
    const buttons = new Map();
    const cache = new Map();
    let current = 'infos';
    const waitAssign = async () => {
      if (!assignReady()) {
        ensureAssign();
        const st = assignCache;
        st.progress = () => { if (!assignReady()) panel.replaceChildren(h('p', { class: 'st-muted', role: 'status' }, `${tr('Chargement des affectations…')} ${st.done}/${yearClasses.length}`)); };
        st.progress();
        await st.promise;
      }
      index();
    };
    const getSlots = async () => { if (!cache.has('slots')) cache.set('slots', await api(`/timetable-view?teacher_id=${id}`)); return cache.get('slots'); };
    const drawHead = () => {
      const more = iconButton('Ellipsis', tr('Plus d’actions'), () => openMenu(more, menuItems(teacher, more, { inDossier: true, after: refresh, goTab: (key) => show(key) })));
      head.replaceChildren(avatar(teacher, true), h('div', { class: 'who' }, h('h2', {}, fullName(teacher)),
        h('div', { class: 'meta' }, subjectById.get(teacher.subject_id) ? h('span', {}, subjectById.get(teacher.subject_id).name) : '', teacher.phone ? h('span', { dir: 'ltr' }, teacher.phone) : '', teacher.email ? h('span', {}, teacher.email) : '', statusPill(teacher))),
        canWrite ? uiButton('Pencil', tr('Modifier'), () => openForm(teacher, refresh)) : '', canWrite ? uiButton('School', tr('Affecter des matières et classes'), () => openAssign(teacher, refresh)) : '',
        can('admin', 'directeur', 'secretaire') ? h('a', { class: 'ui-link', href: '#library/teacher-' + id },
          lang() === 'ar' ? 'إعارات المكتبة' : 'Prêts de bibliothèque') : '', more);
    };
    async function refresh() {
      try { const latest = await api(`/teachers/${id}`); teacher = latest; const at = teachers.findIndex((t) => t.id === id); if (at >= 0) teachers[at] = latest; } catch { /* conservé */ }
      cache.clear(); drawHead(); show(current);
    }
    const slotMinutes = (s) => minutes(s.end_time) - minutes(s.start_time);
    const builders = {
      infos: async () => {
        let account = null;
        if (can('admin')) { try { account = (await api('/users')).find((u) => u.role === 'enseignant' && u.ref_id === id) || false; } catch { account = null; } }
        await waitAssign();
        return h('div', {}, h('div', { class: 'st-cols' },
          h('div', {}, rows([['Nom', teacher.last_name], ['Prénom', teacher.first_name], ['CIN', teacher.cin ? h('span', { dir: 'ltr' }, teacher.cin) : ''], ['Téléphone', teacher.phone ? h('span', { dir: 'ltr' }, teacher.phone) : ''], ['E-mail', teacher.email]])),
          h('div', {}, rows([['Matière principale', subjectById.get(teacher.subject_id)?.name], ['Matières', subjectsOf(teacher).join(', ')], ['Classes affectées', classesOf(teacher).join(', ')], ['Date d’embauche', teacher.hire_date ? fdate(teacher.hire_date) : ''], ['Statut', statusPill(teacher)]]))),
          account !== null ? h('div', {}, h('div', { class: 'st-sub' }, tr('Compte de connexion')), rows([['Compte de connexion', account ? `${account.email} · ${account.active ? tr('Actif') : tr('Inactif')}` : tr('Aucun compte lié')]]), h('p', { class: 'st-muted' }, tr('Le statut professionnel est indépendant du compte de connexion.'))) : '');
      },
      affectations: async () => {
        await waitAssign();
        const items = assignmentsOf(id);
        const wrap = h('div', {});
        if (canWrite) wrap.append(h('div', { class: 'st-actions', style: 'margin-bottom:8px' }, uiButton('School', tr('Affecter des matières et classes'), () => openAssign(teacher, refresh), 'sm')));
        if (!items.length) { wrap.append(h('p', { class: 'st-muted' }, tr('Aucune affectation'))); return wrap; }
        items.sort((a, b) => collator.compare(a.class?.name || '', b.class?.name || '') || collator.compare(a.name, b.name));
        wrap.append(h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' }, h('thead', {}, h('tr', {}, ...['Classe', 'Niveau', 'Matière'].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...items.map((a) => h('tr', {}, h('td', {}, a.class?.name || '—'), h('td', {}, levelById.get(a.class?.level_id)?.name || '—'), h('td', {}, a.name)))))));
        return wrap;
      },
      edt: async () => {
        const slots = await getSlots();
        if (!slots.length) return h('p', { class: 'st-muted' }, tr('Aucun cours planifié'));
        const days = [1, 2, 3, 4, 5, ...(slots.some((s) => s.day === 6) ? [6] : [])];
        const times = [...new Set(slots.map((s) => `${s.start_time}-${s.end_time}`))].sort();
        const grid = h('div', { class: 'tt', style: `grid-template-columns:90px repeat(${days.length},1fr)` }, h('div', { class: 'h' }, ''), ...days.map((d) => h('div', { class: 'h' }, tr(DAYS[d - 1]))));
        for (const time of times) {
          grid.append(h('div', { class: 'h' }, time.replace('-', ' → ')));
          for (const d of days) {
            const here = slots.filter((s) => s.day === d && `${s.start_time}-${s.end_time}` === time);
            grid.append(here.length ? h('div', { class: 's' }, ...here.flatMap((s) => [h('b', {}, s.subject), h('br'), h('span', { class: 'muted' }, [s.class_name, s.room].filter(Boolean).join(' · '))])) : h('div', {}, ''));
          }
        }
        return h('div', { class: 'st-table-wrap' }, grid);
      },
      volume: async () => {
        const slots = await getSlots();
        if (!slots.length) return h('p', { class: 'st-muted' }, tr('Aucun cours planifié'));
        const total = slots.reduce((sum, s) => sum + slotMinutes(s), 0);
        const kpi = (label, value) => h('div', {}, h('span', {}, tr(label)), h('b', {}, value));
        const group = new Map();
        for (const s of slots) { const key = `${s.class_name}|${s.subject}`; const g = group.get(key) || { cls: s.class_name, subject: s.subject, n: 0, min: 0 }; g.n++; g.min += slotMinutes(s); group.set(key, g); }
        const perDay = [1, 2, 3, 4, 5, 6].map((d) => [d, slots.filter((s) => s.day === d).reduce((sum, s) => sum + slotMinutes(s), 0)]).filter(([, m]) => m > 0);
        return h('div', {}, h('div', { class: 'st-kpis' }, kpi('Total hebdomadaire', hoursText(total)), kpi('Jours travaillés', String(perDay.length)), kpi('Classes', String(new Set(slots.map((s) => s.class_id)).size)), kpi('Créneaux', String(slots.length))),
          h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' }, h('thead', {}, h('tr', {}, ...['Classe', 'Matière', 'Créneaux', 'Heures'].map((c) => h('th', {}, tr(c))))),
            h('tbody', {}, ...[...group.values()].sort((a, b) => collator.compare(a.cls, b.cls)).map((g) => h('tr', {}, h('td', {}, g.cls), h('td', {}, g.subject), h('td', {}, String(g.n)), h('td', {}, hoursText(g.min))))))),
          h('div', { class: 'st-sub' }, tr('Heures par semaine')),
          h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' }, h('thead', {}, h('tr', {}, h('th', {}, tr('Jour')), h('th', {}, tr('Heures')), h('th', {}, ''))),
            h('tbody', {}, ...perDay.map(([d, m]) => h('tr', {}, h('td', {}, tr(DAYS[d - 1])), h('td', {}, hoursText(m)), h('td', { style: 'width:50%' }, h('meter', { min: 0, max: Math.max(...perDay.map((x) => x[1])), value: m }))))))),
          h('p', { class: 'st-muted' }, tr('Calculé à partir de l’emploi du temps.')));
      },
      conges: async () => note('Les absences et congés des enseignants ne sont pas encore enregistrés : une nouvelle table est nécessaire.'),
      contrat: async () => note('Le contrat et la rémunération ne sont pas encore enregistrés : de nouveaux champs sont nécessaires. Cet onglet est réservé à la direction.'),
      documents: async () => note('Les documents confidentiels ne sont pas encore pris en charge : une nouvelle table est nécessaire. Cet onglet est réservé à la direction.'),
      historique: async () => {
        const entries = (await api('/audit')).filter((a) => a.entity === 'teachers' && a.entity_id === id);
        if (!entries.length) return h('p', { class: 'st-muted' }, tr('Aucune opération enregistrée pour cet enseignant parmi les 300 dernières.'));
        const label = { create: 'Création', update: 'Modification', delete: 'Suppression' };
        return h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' }, h('thead', {}, h('tr', {}, ...['Date et heure', 'Utilisateur', 'Action'].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...entries.map((a) => h('tr', {}, h('td', {}, a.at), h('td', {}, a.user || '—'), h('td', {}, tr(label[a.action] || a.action)))))));
      },
    };
    const tabs = [['infos', 'Informations personnelles'], ['affectations', 'Matières et classes'], ['edt', 'Emploi du temps'], ['volume', 'Volume horaire hebdomadaire'], ['conges', 'Absences et congés'],
      ...(canSensitive ? [['contrat', 'Contrat et rémunération'], ['documents', 'Documents'], ['historique', 'Historique']] : [])];
    async function show(key) {
      closePopover();
      const real = key;
      current = real;
      for (const [k, b] of buttons) { b.setAttribute('aria-selected', String(k === real)); b.tabIndex = k === real ? 0 : -1; }
      panel.setAttribute('aria-labelledby', 'ttab-' + real);
      if (!cache.has(real)) {
        panel.replaceChildren(h('p', { class: 'st-muted' }, tr('Chargement…')));
        try { cache.set(real, await builders[real]()); } catch (error) { if (current === real) panel.replaceChildren(alertBox(error.message)); return; }
      }
      if (current === real) panel.replaceChildren(cache.get(real));
      history.replaceState(null, '', `#teachers/${id}/${real}`);
    }
    for (const [key, label] of tabs) {
      const b = h('button', { type: 'button', role: 'tab', id: 'ttab-' + key, onclick: () => show(key) }, tr(label));
      b.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const keys = tabs.map((x) => x[0]);
        const step = (event.key === 'ArrowRight' ? 1 : -1) * (rtl() ? -1 : 1);
        const at = event.key === 'Home' ? 0 : event.key === 'End' ? keys.length - 1 : (keys.indexOf(key) + step + keys.length) % keys.length;
        buttons.get(keys[at]).focus(); show(keys[at]);
      });
      buttons.set(key, b); list.append(b);
    }
    drawHead();
    root.append(back, h('div', { class: 'st-panel' }, head, list, panel));
    const wanted = location.hash.split('/')[2];
    show(buttons.has(wanted) ? wanted : 'infos');
  }

  if (/^\d+$/.test(arg || '')) await dossierPage(Number(arg));
  else await listPage();
}
