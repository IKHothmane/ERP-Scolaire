/* Module Notes et évaluations : évaluations, saisie des notes, résultats et statistiques. */
import { exportWorkbook } from './workbook.js';
import { parseCsv, norm } from './csv.js';

const AR = {
  'Notes et évaluations': 'النقط والتقويمات', 'Évaluations': 'التقويمات', 'Saisie des notes': 'إدخال النقط', 'Résultats et statistiques': 'النتائج والإحصائيات', 'Nouvelle évaluation': 'تقويم جديد', 'Réglages': 'الإعدادات',
  'Contrôle continu': 'مراقبة مستمرة', 'Examen': 'امتحان', 'Devoir': 'فرض', 'Oral': 'شفوي', 'Travaux pratiques': 'أشغال تطبيقية',
  'Brouillon': 'مسودة', 'Validée': 'مصادق عليها', 'Publiée': 'منشورة', 'Archivée': 'مؤرشفة', 'Non renseignée': 'غير مدخلة', 'Notée': 'منقطة', 'Absent': 'غائب', 'Dispensé': 'معفى',
  'Notes saisies': 'النقط المدخلة', 'Notes manquantes': 'النقط الناقصة', 'Publiées': 'المنشورة', 'Année scolaire': 'السنة الدراسية', 'Semestre': 'الأسدوس', 'Tous les semestres': 'كل الأسدوسات', 'Semestre 1': 'الأسدوس الأول', 'Semestre 2': 'الأسدوس الثاني', 'Annuel': 'سنوي',
  'Cycle': 'السلك', 'Tous les cycles': 'كل الأسلاك', 'Préscolaire': 'الأولي', 'Primaire': 'الابتدائي', 'Collège': 'الإعدادي', 'Lycée': 'الثانوي', 'Classe': 'القسم', 'Toutes les classes': 'جميع الأقسام', 'Matière': 'المادة', 'Toutes les matières': 'كل المواد', 'Enseignant': 'الأستاذ', 'Tous les enseignants': 'كل الأساتذة', 'Statut': 'الوضعية', 'Actives': 'النشطة', 'Tous les statuts': 'كل الوضعيات',
  'Date': 'التاريخ', 'Évaluation': 'التقويم', 'Titre': 'العنوان', 'Type': 'النوع', 'Coefficient': 'المعامل', 'Coef.': 'المعامل', 'Barème': 'سلم التنقيط', 'Saisie': 'الإدخال', 'Aucune évaluation': 'لا توجد تقويمات',
  'Consulter': 'عرض', 'Modifier': 'تعديل', 'Saisir les notes': 'إدخال النقط', 'Dupliquer': 'نسخ', 'Valider': 'مصادقة', 'Publier': 'نشر', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع', 'Supprimer': 'حذف', 'Plus d’actions': 'المزيد من الإجراءات',
  'Publier cette évaluation ? Les notes seront visibles par les familles.': 'نشر هذا التقويم؟ ستصبح النقط مرئية للأسر.', 'Valider définitivement ? Les notes seront verrouillées.': 'مصادقة نهائية؟ سيتم قفل النقط.', 'Supprimer ce brouillon et ses notes ?': 'حذف هذه المسودة ونقطها؟', 'Archiver cette évaluation ? Elle reste prise en compte dans les bulletins.': 'أرشفة هذا التقويم؟ يبقى محتسبا في بيانات النقط.',
  'Motif de la correction': 'سبب التصحيح', 'Motif de la correction obligatoire': 'سبب التصحيح إلزامي', 'Enregistré': 'تم الحفظ', 'Champ requis': 'حقل مطلوب',
  'Élève': 'التلميذ', 'Code Massar': 'رمز مسار', 'Note': 'النقطة', 'Appréciation': 'الملاحظة', 'Choisir une évaluation': 'اختر تقويما', 'Aucun élève dans cette classe': 'لا يوجد تلاميذ في هذا القسم',
  'Moyenne': 'المعدل', 'Minimum': 'الأدنى', 'Maximum': 'الأعلى', 'Manquantes': 'الناقصة', 'Importer Excel': 'استيراد Excel', 'Exporter': 'تصدير', 'Historique': 'السجل', 'Enregistrer le brouillon': 'حفظ المسودة', 'Valider définitivement': 'مصادقة نهائية', 'Corriger': 'تصحيح', 'Enregistrer la correction': 'حفظ التصحيح', 'Annuler': 'إلغاء',
  'Notes verrouillées.': 'النقط مقفلة.', 'Note invalide': 'نقطة غير صالحة', 'Des notes non enregistrées seront perdues. Continuer ?': 'ستفقد النقط غير المحفوظة. متابعة؟',
  'lignes importées (à enregistrer)': 'أسطر مستوردة (يجب حفظها)', 'non reconnues': 'غير معروفة', 'Colonnes « Massar » ou « Élève » et « Note » introuvables': 'لم يتم العثور على أعمدة مسار أو التلميذ والنقطة', 'Fichier illisible': 'ملف غير قابل للقراءة',
  'Historique des modifications': 'سجل التعديلات', 'Aucune modification enregistrée': 'لا توجد تعديلات مسجلة', 'Utilisateur': 'المستخدم', 'Objet': 'العنصر', 'Avant': 'قبل', 'Après': 'بعد', 'Création': 'إنشاء',
  'Période': 'الفترة', 'Inclure les évaluations validées non publiées': 'إدراج التقويمات المصادق عليها غير المنشورة', 'Moyenne de classe': 'معدل القسم', 'Taux de réussite': 'نسبة النجاح', 'S1': 'أ1', 'S2': 'أ2', 'Annuelle': 'السنوي', 'Rang': 'الرتبة', 'Mention': 'الميزة',
  'Moyennes par élève': 'المعدلات حسب التلميذ', 'Moyennes par matière': 'المعدلات حسب المادة', 'Moyennes par classe': 'المعدلات حسب القسم', 'Distribution des notes': 'توزيع المعدلات', 'Évolution des résultats': 'تطور النتائج', 'Élèves en difficulté': 'تلاميذ متعثرون', 'Matières < 10': 'مواد أقل من 10', 'Élèves': 'التلاميذ', 'Évalués': 'المقيمون', 'Aucun résultat': 'لا توجد نتائج', 'Aucun élève en difficulté': 'لا يوجد تلاميذ متعثرون', 'Mois': 'الشهر', 'Excel': 'Excel', 'Imprimer / PDF': 'طباعة / PDF',
  'Calcul sur les notes publiées. Coefficients des matières issus du module Matières (1 si non configuré).': 'يحتسب من النقط المنشورة. معاملات المواد من وحدة المواد (1 إن لم تحدد).', 'Aperçu : inclut les évaluations validées non publiées.': 'معاينة: تشمل التقويمات المصادق عليها.', 'Résultats limités à vos matières.': 'النتائج محصورة في موادك.',
  'Barème par défaut': 'سلم التنقيط الافتراضي', 'Types personnalisés (un par ligne)': 'أنواع مخصصة (نوع في كل سطر)',
};

const KINDS = { controle: 'Contrôle continu', examen: 'Examen', devoir: 'Devoir', oral: 'Oral', tp: 'Travaux pratiques' };
const STATUS = { brouillon: ['Brouillon', 'mut'], validee: ['Validée', 'warn'], publiee: ['Publiée', 'ok'], archivee: ['Archivée', 'mut'] };
const GRADE = { '': 'Non renseignée', notee: 'Notée', absent: 'Absent', dispense: 'Dispensé' };
const CYCLES = { prescolaire: 'Préscolaire', primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' };
const BINS = [[0, 5], [5, 8], [8, 10], [10, 12], [12, 14], [14, 16], [16, 20.01]];
const PAGE_SIZE = 50;
const pad = (n) => String(n).padStart(2, '0');
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const num = (v) => (v == null ? '—' : Number(v).toLocaleString('fr-FR', { maximumFractionDigits: 2 }));
const percent = (part, total) => (total ? `${(part / total * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %` : '—');
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const shown = (v) => (typeof v === 'number' ? num(v) : v ?? '—');
const parseNote = (text) => { const s = String(text).trim().replace(',', '.'); return s === '' ? null : /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };

function readXlsx(buffer) {
  const files = window.fflate.unzipSync(new Uint8Array(buffer));
  const xml = (name) => new DOMParser().parseFromString(files[name] ? window.fflate.strFromU8(files[name]) : '<x/>', 'application/xml');
  const texts = (node) => [...node.getElementsByTagName('t')].map((x) => x.textContent).join('');
  const shared = [...xml('xl/sharedStrings.xml').getElementsByTagName('si')].map(texts);
  const sheet = Object.keys(files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort()[0];
  return [...xml(sheet).getElementsByTagName('row')].map((row) => {
    const out = [];
    [...row.getElementsByTagName('c')].forEach((c, i) => {
      const letters = /^[A-Z]+/.exec(c.getAttribute('r') || '')?.[0];
      const column = letters ? [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : i;
      const type = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent ?? '';
      out[column] = type === 's' ? shared[Number(v)] ?? '' : type === 'inlineStr' ? texts(c) : v;
    });
    return Array.from(out, (x) => x ?? '');
  });
}

export async function renderGrades(root, arg, ctx) {
  const { h, api, can, user, fdate, pill, toast, lang, ui } = ctx;
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const canWrite = can('admin', 'directeur', 'enseignant');
  const isDirection = can('admin', 'directeur');
  const isTeacher = can('enseignant');
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  let uid = 0;
  const field = (label, input) => { const id = 'grd' + (++uid); input.id = id; return h('div', {}, h('label', { for: id }, tr(label)), input); };
  const options = (list) => list.map(([v, l]) => h('option', { value: v }, l));
  const select = (label, list, value, onChange) => {
    const s = h('select', { 'aria-label': tr(label) }, ...options(list));
    s.value = String(value ?? '');
    if (onChange) s.addEventListener('change', () => onChange(s.value));
    return s;
  };
  const statusPill = (key) => pill(tr(STATUS[key][0]), STATUS[key][1]);
  const kindLabel = (kind) => (KINDS[kind] ? tr(KINDS[kind]) : kind);
  const bar = (ratio) => h('div', { class: 'st-bar' }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%` }));
  const line = (...values) => h('tr', {}, ...values.map((v) => h('td', {}, v)));
  const block = (title, heads, rows, emptyText, ...extra) => ui.panel(ui.bar(tr(title), ...extra), rows.length ? ui.table(heads, rows) : ui.empty(tr(emptyText), '', 'NotebookPen'));
  const editable = (a) => canWrite && a.status !== 'archivee' && (a.status === 'brouillon' || isDirection);

  let dirty = false;
  const leave = async () => { if (dirty && !await ui.ask(tr('Des notes non enregistrées seront perdues. Continuer ?'))) return false; dirty = false; return true; };

  const head = ui.head(tr('Notes et évaluations'), '',
    isDirection ? ui.button('Settings2', tr('Réglages'), () => run(openSettings)) : '',
    canWrite ? ui.button('Plus', tr('Nouvelle évaluation'), () => run(() => openForm()), 'primary') : '');
  const holder = h('div', {}, ui.loading());
  root.append(head, holder);
  let classes, years, levels, subjects, teachers, config;
  try {
    [classes, years, levels, subjects, teachers, config] = await Promise.all([api('/classes?limit=5000'), api('/years'), api('/levels'), api('/subjects?limit=5000'), api('/teachers?limit=5000'), api('/grade-config')]);
  } catch (e) { holder.replaceChildren(ui.failure(e.message)); return; }
  const currentYear = years.find((y) => y.current) || years[0];
  const levelById = new Map(levels.map((l) => [l.id, l]));
  const teacherName = (t) => `${t.last_name} ${t.first_name}`;
  const yearClasses = (yearId) => classes.filter((c) => !yearId || String(c.year_id) === String(yearId));
  const F = { year_id: String(currentYear?.id || ''), semester: '', cycle: '', class_id: '', subject_id: '', teacher_id: '', status: 'actives', offset: 0 };
  const S = { classId: String(yearClasses(currentYear?.id).find((c) => !c.archived)?.id || classes[0]?.id || ''), assessmentId: '' };
  const R = { year: String(currentYear?.id || ''), classId: '', semester: '1', preview: false };

  const views = { evaluations: listView, saisie: entryView, resultats: resultsView };
  let current = views[arg] ? arg : 'evaluations';
  const body = h('div', { class: 'st-gap' });
  let tabBar;
  const makeTabs = () => ui.tabs([['evaluations', tr('Évaluations')], ['saisie', tr('Saisie des notes')], ['resultats', tr('Résultats et statistiques')]], current, async (key) => {
    if (await leave()) show(key); else redrawTabs();
  });
  const redrawTabs = () => { const next = makeTabs(); tabBar.replaceWith(next); tabBar = next; };
  function show(key) {
    current = key;
    history.replaceState(null, '', '#grades/' + key);
    const box = h('div');
    body.replaceChildren(box);
    views[key](box);
  }
  const go = (key) => { current = key; redrawTabs(); show(key); };
  tabBar = makeTabs();
  holder.replaceChildren(tabBar, body);
  show(current);

  /* ================= Évaluations ================= */
  function listView(view) {
    const kpis = h('div'), filters = h('div', { class: 'st-filters' }), box = h('div', { class: 'st-table-wrap' }), foot = h('div');
    view.append(kpis, ui.panel(filters, box, foot));
    let rows = [], seq = 0;
    const set = (key) => (value) => { F[key] = value; F.offset = 0; if (key === 'year_id' || key === 'cycle') F.class_id = ''; drawFilters(); if (key === 'status') draw(); else load(); };

    function drawFilters() {
      const list = yearClasses(F.year_id).filter((c) => !F.cycle || levelById.get(c.level_id)?.cycle === F.cycle);
      filters.replaceChildren(
        select('Année scolaire', years.map((y) => [y.id, y.label]), F.year_id, set('year_id')),
        select('Semestre', [['', tr('Tous les semestres')], [1, tr('Semestre 1')], [2, tr('Semestre 2')]], F.semester, set('semester')),
        select('Cycle', [['', tr('Tous les cycles')], ...Object.entries(CYCLES).filter(([k]) => levels.some((l) => l.cycle === k)).map(([k, l]) => [k, tr(l)])], F.cycle, set('cycle')),
        select('Classe', [['', tr('Toutes les classes')], ...list.map((c) => [c.id, c.name])], F.class_id, set('class_id')),
        select('Matière', [['', tr('Toutes les matières')], ...subjects.map((s) => [s.id, s.name])], F.subject_id, set('subject_id')),
        isTeacher ? '' : select('Enseignant', [['', tr('Tous les enseignants')], ...teachers.map((t) => [t.id, teacherName(t)])], F.teacher_id, set('teacher_id')),
        select('Statut', [['actives', tr('Actives')], ['', tr('Tous les statuts')], ...Object.entries(STATUS).map(([k, [l]]) => [k, tr(l)])], F.status, set('status')));
    }

    async function load() {
      const mine = ++seq;
      box.replaceChildren(ui.loading());
      try {
        const query = new URLSearchParams(Object.entries(F).filter(([k, v]) => v && !['status', 'offset'].includes(k)));
        const data = await api(`/assessments?${query}`);
        if (mine !== seq) return;
        rows = data;
        draw();
      } catch (e) { if (mine === seq) box.replaceChildren(ui.failure(e.message, load)); }
    }

    function draw() {
      const shown = rows.filter((a) => (F.status === 'actives' ? a.status !== 'archivee' : !F.status || a.status === F.status));
      kpis.replaceChildren(ui.metrics(
        ui.metric('NotebookPen', tr('Évaluations'), shown.length),
        ui.metric('Check', tr('Notes saisies'), shown.reduce((n, a) => n + a.entered, 0)),
        ui.metric('CircleAlert', tr('Notes manquantes'), shown.reduce((n, a) => n + Math.max(0, a.total - a.entered), 0)),
        ui.metric('ShieldCheck', tr('Publiées'), shown.filter((a) => a.status === 'publiee').length)));
      if (!shown.length) { box.replaceChildren(ui.empty(tr('Aucune évaluation'), '', 'NotebookPen')); foot.replaceChildren(); return; }
      const page = shown.slice(F.offset, F.offset + PAGE_SIZE);
      box.replaceChildren(ui.table(['Date', 'Matière', 'Évaluation', 'Enseignant', 'Type', 'Coef.', 'Saisie', 'Statut'].map(tr).concat(''), page.map((a) => line(
        fdate(a.date), a.subject,
        h('div', {}, h('div', { class: 'st-person' }, h('button', { class: 'link', type: 'button', onclick: () => enter(a) }, a.title)), h('small', { class: 'st-muted' }, `${a.class_name} · ${tr(a.semester === 1 ? 'S1' : 'S2')}`)),
        a.teacher || '—', kindLabel(a.kind), num(a.weight),
        h('div', {}, `${a.entered} / ${a.total}`, bar(a.total ? a.entered / a.total : 0)),
        statusPill(a.status),
        h('div', { class: 'st-row-actions' }, ui.more(tr('Plus d’actions'), () => menuFor(a)))))));
      foot.replaceChildren(ui.pagination({ total: shown.length, offset: F.offset, size: PAGE_SIZE, go: (o) => { F.offset = o; draw(); } }));
    }

    const enter = (a) => { S.classId = String(a.class_id); S.assessmentId = String(a.id); go('saisie'); };
    const menuFor = (a) => [
      { icon: 'Eye', label: tr('Consulter'), run: () => consult(a) },
      editable(a) ? { icon: 'Pencil', label: tr('Modifier'), run: () => openForm(a, false, load) } : null,
      { icon: 'NotebookPen', label: tr('Saisir les notes'), run: () => enter(a) },
      canWrite ? { icon: 'Copy', label: tr('Dupliquer'), run: () => openForm(a, true, load) } : null,
      canWrite && a.status === 'brouillon' ? { icon: 'Check', label: tr('Valider'), run: () => setStatus(a, 'validee', load) } : null,
      isDirection && a.status === 'validee' ? { icon: 'ShieldCheck', label: tr('Publier'), run: () => setStatus(a, 'publiee', load) } : null,
      isDirection && a.status === 'publiee' ? { icon: 'Archive', label: tr('Archiver'), run: () => setStatus(a, 'archivee', load) } : null,
      isDirection && a.status === 'archivee' ? { icon: 'ArchiveRestore', label: tr('Restaurer'), run: () => setStatus(a, 'restaurer', load) } : null,
      canWrite && a.status === 'brouillon' ? { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: () => remove(a, load) } : null,
    ];
    drawFilters();
    load();
  }

  async function setStatus(a, status, done) {
    const question = { validee: 'Valider définitivement ? Les notes seront verrouillées.', publiee: 'Publier cette évaluation ? Les notes seront visibles par les familles.', archivee: 'Archiver cette évaluation ? Elle reste prise en compte dans les bulletins.' }[status];
    if (question && !await ui.ask(tr(question), { title: a.title })) return;
    await run(async () => { await api(`/assessments/${a.id}/status`, { method: 'POST', body: { status } }); toast(tr('Enregistré')); await done(); });
  }
  async function remove(a, done) {
    if (!await ui.ask(tr('Supprimer ce brouillon et ses notes ?'), { title: a.title, confirmLabel: tr('Supprimer'), danger: true })) return;
    await run(async () => { await api(`/assessments/${a.id}`, { method: 'DELETE' }); toast(tr('Enregistré')); await done(); });
  }

  /* ---------- formulaire latéral ---------- */
  async function openForm(source, duplicate = false, done) {
    const existing = source && !duplicate ? source : null;
    const classList = classes.filter((c) => c.id === source?.class_id || (!c.archived && c.year_id === currentYear?.id));
    const classSel = select('Classe', classList.map((c) => [c.id, c.name]), source?.class_id ?? (classList.some((c) => String(c.id) === S.classId) ? S.classId : classList[0]?.id));
    const subjectSel = select('Matière', [], '');
    const teacherSel = select('Enseignant', [['', '—'], ...teachers.map((t) => [t.id, teacherName(t)])], '');
    teacherSel.disabled = isTeacher;
    let classSubjects = [];
    const pickTeacher = () => { teacherSel.value = String(isTeacher ? user.ref_id : classSubjects.find((s) => String(s.subject_id) === subjectSel.value)?.teacher_id ?? ''); };
    async function fillSubjects(wanted) {
      const all = classSel.value ? await api(`/classes/${classSel.value}/subjects`) : [];
      classSubjects = isTeacher ? all.filter((s) => s.teacher_id === user.ref_id) : all;
      subjectSel.replaceChildren(...options(classSubjects.map((s) => [s.subject_id, s.name])));
      if (wanted && classSubjects.some((s) => s.subject_id === wanted)) subjectSel.value = String(wanted);
      pickTeacher();
    }
    await fillSubjects(source?.subject_id);
    if (source?.teacher_id) teacherSel.value = String(source.teacher_id);
    classSel.addEventListener('change', () => run(() => fillSubjects(Number(subjectSel.value))));
    subjectSel.addEventListener('change', pickTeacher);

    const semesterOf = (date) => {
      if (!currentYear?.start_date || !currentYear?.end_date) return 1;
      const middle = currentYear.sem2_start || new Date((Date.parse(currentYear.start_date) + Date.parse(currentYear.end_date)) / 2).toISOString().slice(0, 10);
      return date >= middle ? 2 : 1;
    };
    const title = h('input', { type: 'text', value: source?.title || '', maxlength: '200' });
    const date = h('input', { type: 'date', value: existing?.date || localToday() });
    const semester = select('Semestre', [[1, tr('Semestre 1')], [2, tr('Semestre 2')]], existing?.semester ?? semesterOf(date.value));
    date.addEventListener('change', () => { if (!existing && date.value) semester.value = String(semesterOf(date.value)); });
    const kinds = [...Object.keys(KINDS), ...config.types];
    if (source?.kind && !kinds.includes(source.kind)) kinds.push(source.kind);
    const kind = select('Type', kinds.map((k) => [k, kindLabel(k)]), source?.kind || 'controle');
    const weight = h('input', { type: 'number', min: '0.25', step: '0.25', value: source?.weight ?? 1 });
    const max = h('input', { type: 'number', min: '1', step: '0.5', value: source?.max_score ?? config.max_score });
    const locked = existing && existing.status !== 'brouillon';
    const reason = h('input', { type: 'text', maxlength: '150' });

    ui.form({ title: tr(existing ? 'Modifier' : duplicate ? 'Dupliquer' : 'Nouvelle évaluation'), drawer: true,
      nodes: [field('Classe', classSel), field('Matière', subjectSel), field('Enseignant', teacherSel), field('Titre', title), field('Date', date), field('Semestre', semester),
        field('Type', kind), field('Coefficient', weight), field('Barème', max), locked ? field('Motif de la correction', reason) : ''],
      onSave: async () => {
        if (!title.value.trim() || !subjectSel.value) throw new Error(tr('Champ requis'));
        if (locked && !reason.value.trim()) throw new Error(tr('Motif de la correction obligatoire'));
        const payload = { class_id: Number(classSel.value), subject_id: Number(subjectSel.value), teacher_id: Number(teacherSel.value) || null, title: title.value.trim(), date: date.value,
          semester: Number(semester.value), kind: kind.value, weight: Number(weight.value), max_score: Number(max.value), reason: reason.value.trim() };
        await api(existing ? `/assessments/${existing.id}` : '/assessments', { method: existing ? 'PUT' : 'POST', body: payload });
        S.classId = classSel.value;
        toast(tr('Enregistré'));
        if (done) await done(); else if (!dirty) show(current);
      } });
  }

  /* ---------- consultation et historique ---------- */
  async function consult(a) {
    const log = canWrite ? await api(`/assessments/${a.id}/history`) : [];
    const info = [['Classe', a.class_name], ['Matière', a.subject], ['Enseignant', a.teacher || '—'], ['Date', fdate(a.date)], ['Semestre', a.semester], ['Type', kindLabel(a.kind)],
      ['Coefficient', num(a.weight)], ['Barème', num(a.max_score)], ['Statut', statusPill(a.status)], ['Moyenne', a.average == null ? '—' : `${num(a.average)} / 20`]];
    const describe = (x) => {
      if (!x) return '—';
      if ('value' in x) return [x.status === 'notee' ? num(x.value) : tr(GRADE[x.status || '']), x.comment].filter(Boolean).join(' · ');
      return Object.entries(x).map(([k, v]) => (k === 'status' ? tr(STATUS[v]?.[0] || v) : `${k} : ${v}`)).join(' · ');
    };
    ui.form({ title: a.title, drawer: true, nodes: [
      h('table', { class: 'st-mini' }, h('tbody', {}, ...info.map(([l, v]) => h('tr', {}, h('th', {}, tr(l)), h('td', {}, v))))),
      h('h4', {}, tr('Historique des modifications')),
      log.length ? h('table', { class: 'st-mini' }, h('thead', {}, h('tr', {}, ...['Date', 'Utilisateur', 'Objet', 'Avant', 'Après'].map((c) => h('th', {}, tr(c))))),
        h('tbody', {}, ...log.map((x) => line(new Date(x.at.replace(' ', 'T') + 'Z').toLocaleString('fr-FR'), x.user || '—', x.student || tr(x.action === 'create' ? 'Création' : 'Évaluation'),
          describe(x.before), h('div', {}, describe(x.after), x.reason ? h('small', { class: 'st-muted' }, ` (${x.reason})`) : '')))))
        : h('p', { class: 'st-muted' }, tr('Aucune modification enregistrée'))] });
  }

  /* ================= Saisie des notes ================= */
  function entryView(view) {
    const filters = h('div', { class: 'st-filters' }), kpis = h('div'), actions = h('div', { class: 'st-filters' }), box = h('div', { class: 'st-table-wrap' });
    view.append(kpis, ui.panel(filters, actions, box));
    let list = [], seq = 0;

    async function loadList() {
      const mine = ++seq;
      box.replaceChildren(ui.loading()); actions.replaceChildren(); kpis.replaceChildren();
      try {
        const data = S.classId ? await api(`/assessments?class_id=${S.classId}`) : [];
        if (mine !== seq) return;
        list = data;
      } catch (e) { if (mine === seq) box.replaceChildren(ui.failure(e.message, loadList)); return; }
      if (!list.some((a) => String(a.id) === S.assessmentId)) S.assessmentId = String(list.find((a) => a.status === 'brouillon')?.id || list[0]?.id || '');
      drawFilters();
      await open();
    }
    function drawFilters() {
      const classSel = select('Classe', classes.map((c) => [c.id, c.name]), S.classId, async (v) => {
        if (!await leave()) { classSel.value = S.classId; return; }
        S.classId = v; S.assessmentId = ''; loadList();
      });
      const evalSel = select('Évaluation', list.map((a) => [a.id, `${a.subject} · ${a.title} · ${tr(a.semester === 1 ? 'S1' : 'S2')} · ${tr(STATUS[a.status][0])}`]), S.assessmentId, async (v) => {
        if (!await leave()) { evalSel.value = S.assessmentId; return; }
        S.assessmentId = v; open();
      });
      evalSel.style.maxWidth = '360px';
      filters.replaceChildren(classSel, evalSel);
    }
    const refresh = async () => { dirty = false; await loadList(); };

    async function open(correcting = false) {
      dirty = false;
      actions.replaceChildren(); kpis.replaceChildren();
      const meta = list.find((a) => String(a.id) === S.assessmentId);
      if (!meta) { box.replaceChildren(ui.empty(tr('Choisir une évaluation'), '', 'NotebookPen')); return; }
      const mine = ++seq;
      box.replaceChildren(ui.loading());
      let data;
      try { data = await api(`/assessments/${meta.id}/grades`); } catch (e) { if (mine === seq) box.replaceChildren(ui.failure(e.message, () => open())); return; }
      if (mine !== seq) return;
      const a = data.assessment;
      const writable = canWrite && (a.status === 'brouillon' || correcting);
      const rows = data.grades.map((g) => {
        const note = h('input', { class: 'st-grade', type: 'text', inputmode: 'decimal', autocomplete: 'off', value: g.value ?? '', disabled: !writable, 'aria-label': `${tr('Note')} · ${g.last_name} ${g.first_name}` });
        const status = select('Statut', Object.entries(GRADE).map(([k, l]) => [k, tr(l)]), g.status || '');
        const comment = h('input', { class: 'st-wide-input', type: 'text', maxlength: '200', value: g.comment || '', disabled: !writable, 'aria-label': tr('Appréciation') });
        status.disabled = !writable;
        return { g, note, status, comment };
      });

      const valid = (r) => { const v = parseNote(r.note.value); return v === null || (v >= 0 && v <= a.max_score); };
      const summary = () => {
        const notes = rows.filter((r) => r.status.value === 'notee' && valid(r)).map((r) => parseNote(r.note.value)).filter((v) => v !== null);
        const average = mean(notes);
        kpis.replaceChildren(ui.metrics(
          ui.metric('NotebookPen', tr('Moyenne'), average == null ? '—' : `${num(average)} / ${num(a.max_score)}`),
          ui.metric('ChevronDown', tr('Minimum'), notes.length ? num(Math.min(...notes)) : '—'),
          ui.metric('Check', tr('Maximum'), notes.length ? num(Math.max(...notes)) : '—'),
          ui.metric('CircleAlert', tr('Manquantes'), rows.filter((r) => !r.status.value).length)));
      };
      rows.forEach((r, i) => {
        const check = () => r.note.setAttribute('aria-invalid', String(!valid(r)));
        r.note.addEventListener('input', () => {
          if (r.note.value.trim()) r.status.value = 'notee'; else if (r.status.value === 'notee') r.status.value = '';
          dirty = true; check(); summary();
        });
        r.status.addEventListener('change', () => {
          if (r.status.value !== 'notee') r.note.value = ''; else r.note.focus();
          dirty = true; check(); summary();
        });
        r.comment.addEventListener('input', () => { dirty = true; });
        // Entrée : même colonne, ligne suivante (Maj+Entrée : précédente). Tab suit l'ordre naturel des cellules.
        for (const key of ['note', 'status', 'comment']) r[key].addEventListener('keydown', (event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          const target = rows[i + (event.shiftKey ? -1 : 1)]?.[key];
          target?.focus(); target?.select?.();
        });
      });

      async function save({ validate = false, reason } = {}) {
        const wrong = rows.find((r) => !valid(r) || (r.status.value === 'notee' && !r.note.value.trim()));
        if (wrong) { wrong.note.setAttribute('aria-invalid', 'true'); wrong.note.focus(); throw new Error(`${tr('Note invalide')} (0 – ${a.max_score}) : ${wrong.g.last_name} ${wrong.g.first_name}`); }
        await api(`/assessments/${a.id}/grades`, { method: 'PUT', body: { validate, reason,
          grades: rows.map((r) => ({ student_id: r.g.student_id, value: parseNote(r.note.value), status: r.status.value || null, comment: r.comment.value })) } });
        toast(tr('Enregistré'));
        await refresh();
      }

      const exportNotes = () => exportWorkbook([[tr('Élève'), tr('Code Massar'), tr('Note'), tr('Statut'), tr('Appréciation')],
        ...rows.map((r) => [`${r.g.last_name} ${r.g.first_name}`, r.g.massar || '', parseNote(r.note.value) ?? '', tr(GRADE[r.status.value]), r.comment.value])],
      tr('Note'), lang() === 'ar', `notes-${a.class_name}-${a.date}.xlsx`);

      const file = h('input', { type: 'file', accept: '.xlsx,.csv', hidden: true });
      file.addEventListener('change', () => run(async () => {
        const chosen = file.files[0];
        file.value = '';
        if (!chosen) return;
        let matrix;
        try { matrix = /\.csv$/i.test(chosen.name) ? parseCsv(await chosen.text()) : readXlsx(await chosen.arrayBuffer()); }
        catch { throw new Error(tr('Fichier illisible')); }
        importRows(matrix);
      }));
      function importRows(matrix) {
        const names = (label) => [norm(label), norm(AR[label] || label)];
        const column = (cells, ...labels) => cells.findIndex((c) => labels.some((l) => names(l).some((n) => norm(c).trim() === n)));
        const at = matrix.findIndex((cells) => column(cells, 'Note') >= 0 && (column(cells, 'Code Massar', 'Massar') >= 0 || column(cells, 'Élève') >= 0));
        if (at < 0) throw new Error(tr('Colonnes « Massar » ou « Élève » et « Note » introuvables'));
        const header = matrix[at];
        const col = { massar: column(header, 'Code Massar', 'Massar'), name: column(header, 'Élève'), note: column(header, 'Note'), status: column(header, 'Statut'), comment: column(header, 'Appréciation') };
        const byMassar = new Map(rows.filter((r) => r.g.massar).map((r) => [norm(r.g.massar).trim(), r]));
        const byName = new Map(rows.map((r) => [norm(`${r.g.last_name} ${r.g.first_name}`).trim(), r]));
        let done = 0, unknown = 0;
        for (const cells of matrix.slice(at + 1)) {
          const r = byMassar.get(norm(cells[col.massar] ?? '').trim()) || byName.get(norm(cells[col.name] ?? '').trim());
          if (!r) { unknown++; continue; }
          const text = String(cells[col.note] ?? '').trim();
          const wanted = col.status >= 0 ? Object.entries(GRADE).find(([k, l]) => k && names(l).includes(norm(cells[col.status] ?? '').trim()))?.[0] : null;
          const parsed = parseNote(text);
          r.note.value = text === '' ? '' : Number.isNaN(parsed) ? text : String(Math.round(parsed * 100) / 100);
          r.status.value = text !== '' ? 'notee' : wanted && wanted !== 'notee' ? wanted : '';
          if (col.comment >= 0) r.comment.value = String(cells[col.comment] ?? '').slice(0, 200);
          r.note.setAttribute('aria-invalid', String(!valid(r)));
          done++;
        }
        dirty = done > 0;
        summary();
        toast(`${done} ${tr('lignes importées (à enregistrer)')}${unknown ? ` · ${unknown} ${tr('non reconnues')}` : ''}`, !done);
      }

      const buttons = [];
      if (writable) buttons.push(file, ui.button('Upload', tr('Importer Excel'), () => file.click()));
      buttons.push(ui.button('Download', tr('Exporter'), () => run(exportNotes)));
      if (canWrite) buttons.push(ui.button('Clock3', tr('Historique'), () => run(() => consult(meta))));
      buttons.push(h('span', { class: 'st-spacer' }));
      if (writable && a.status === 'brouillon') {
        buttons.push(ui.button('Check', tr('Enregistrer le brouillon'), () => run(() => save())),
          ui.button('ShieldCheck', tr('Valider définitivement'), async () => { if (await ui.ask(tr('Valider définitivement ? Les notes seront verrouillées.'), { title: a.title })) run(() => save({ validate: true })); }, 'primary'));
      }
      if (correcting) {
        buttons.push(ui.button('Undo2', tr('Annuler'), async () => { if (await leave()) open(); }),
          ui.button('Check', tr('Enregistrer la correction'), async () => {
            const reason = await ui.askText(tr('Motif de la correction'));
            if (reason) run(() => save({ reason }));
          }, 'primary'));
      } else if (isDirection && (a.status === 'validee' || a.status === 'publiee')) {
        buttons.push(ui.button('Pencil', tr('Corriger'), () => open(true)));
        if (a.status === 'validee') buttons.push(ui.button('ShieldCheck', tr('Publier'), () => setStatus(a, 'publiee', refresh), 'primary'));
      }
      actions.replaceChildren(statusPill(a.status), a.status !== 'brouillon' && !correcting ? h('span', { class: 'st-muted' }, tr('Notes verrouillées.')) : '', ...buttons);
      if (!rows.length) { box.replaceChildren(ui.empty(tr('Aucun élève dans cette classe'), '', 'Users')); return; }
      summary();
      box.replaceChildren(ui.table(['Élève', 'Code Massar', 'Note', 'Statut', 'Appréciation'].map(tr), rows.map((r) => line(`${r.g.last_name} ${r.g.first_name}`, r.g.massar || '—', r.note, r.status, r.comment))));
      if (writable) rows[0].note.focus();
    }
    loadList();
  }

  /* ================= Résultats et statistiques ================= */
  function resultsView(view) {
    const filters = h('div', { class: 'st-filters' }), out = h('div', { class: 'st-gap' });
    view.append(ui.panel(filters), out);
    let seq = 0, sheet = null;

    function drawFilters() {
      const preview = h('input', { type: 'checkbox', checked: R.preview ? true : null });
      preview.addEventListener('change', () => { R.preview = preview.checked; load(); });
      filters.replaceChildren(
        select('Année scolaire', years.map((y) => [y.id, y.label]), R.year, (v) => { R.year = v; R.classId = ''; drawFilters(); load(); }),
        select('Classe', [['', tr('Toutes les classes')], ...yearClasses(R.year).map((c) => [c.id, c.name])], R.classId, (v) => { R.classId = v; load(); }),
        select('Période', [[1, tr('Semestre 1')], [2, tr('Semestre 2')], [0, tr('Annuel')]], R.semester, (v) => { R.semester = v; load(); }),
        h('label', { class: 'tt2-check' }, preview, tr('Inclure les évaluations validées non publiées')),
        h('span', { class: 'st-spacer' }),
        ui.button('FileSpreadsheet', 'Excel', () => { if (!sheet) return toast(tr('Aucun résultat'), true); exportWorkbook([sheet.heads, ...sheet.rows], tr('Moyenne'), lang() === 'ar', `resultats-${localToday()}.xlsx`); }),
        ui.button('Printer', tr('Imprimer / PDF'), () => { if (!sheet) return toast(tr('Aucun résultat'), true); ui.printSheet(h('div', {}, h('h1', {}, sheet.title), ui.table(sheet.heads, sheet.rows.map((r) => line(...r.map(shown)))))); }));
    }

    const results = (classId, semester) => api(`/results/${classId}?semester=${semester}${R.preview ? '&preview=1' : ''}`);
    const distribution = (values) => block('Distribution des notes', [tr('Moyenne'), tr('Élèves'), ''],
      values.length ? BINS.map(([low, high]) => { const n = values.filter((v) => v >= low && v < high).length; return line(`${low} – ${Math.floor(high)}`, n, bar(n / values.length)); }) : [], 'Aucun résultat');
    const note = () => h('p', { class: 'st-muted' }, [tr('Calcul sur les notes publiées. Coefficients des matières issus du module Matières (1 si non configuré).'),
      R.preview ? tr('Aperçu : inclut les évaluations validées non publiées.') : '', isTeacher ? tr('Résultats limités à vos matières.') : ''].filter(Boolean).join(' '));

    async function load() {
      const mine = ++seq;
      sheet = null;
      out.replaceChildren(ui.loading());
      try {
        const content = R.classId ? await classContent() : await schoolContent();
        if (mine === seq) out.replaceChildren(...content);
      } catch (e) { if (mine === seq) out.replaceChildren(ui.failure(e.message, load)); }
    }

    async function schoolContent() {
      const list = yearClasses(R.year).filter((c) => !c.archived);
      const data = [];
      for (let i = 0; i < list.length; i += 6) data.push(...await Promise.all(list.slice(i, i + 6).map(async (c) => ({ c, r: await results(c.id, R.semester) }))));
      const graded = data.filter((x) => x.r.stats.graded);
      const values = graded.flatMap((x) => x.r.students.filter((s) => s.general != null).map((s) => s.general));
      const weak = graded.flatMap((x) => x.r.students.filter((s) => s.general != null && s.general < 10).map((s) => ({ ...s, className: x.c.name }))).sort((a, b) => a.general - b.general);
      const heads = ['Classe', 'Évalués', 'Moyenne', 'Taux de réussite', 'Minimum', 'Maximum'].map(tr);
      const cells = ({ c, r }) => [c.name, `${r.stats.graded} / ${r.stats.count}`, r.stats.average, percent(r.stats.passing, r.stats.graded), r.stats.min, r.stats.max];
      sheet = { title: tr('Moyennes par classe'), heads, rows: graded.map(cells) };
      return [
        ui.metrics(ui.metric('NotebookPen', tr('Moyenne'), num(mean(values))), ui.metric('Check', tr('Taux de réussite'), percent(values.filter((v) => v >= 10).length, values.length)),
          ui.metric('Users', tr('Évalués'), values.length), ui.metric('CircleAlert', tr('Élèves en difficulté'), weak.length)),
        note(),
        block('Moyennes par classe', heads, graded.map((x) => line(h('button', { class: 'link', type: 'button', onclick: () => { R.classId = String(x.c.id); drawFilters(); load(); } }, x.c.name), ...cells(x).slice(1).map(shown))), 'Aucun résultat'),
        h('div', { class: 'st-two' }, distribution(values),
          block('Élèves en difficulté', ['Élève', 'Classe', 'Moyenne'].map(tr), weak.slice(0, 50).map((s) => line(`${s.last_name} ${s.first_name}`, s.className, num(s.general))), 'Aucun élève en difficulté')),
      ];
    }

    async function classContent() {
      const [s1, s2, annual, assessments] = await Promise.all([results(R.classId, 1), results(R.classId, 2), results(R.classId, 0), api(`/assessments?class_id=${R.classId}`)]);
      const sel = R.semester === '1' ? s1 : R.semester === '2' ? s2 : annual;
      const generalOf = (r) => new Map(r.students.map((s) => [s.id, s.general]));
      const g1 = generalOf(s1), g2 = generalOf(s2), g0 = generalOf(annual);
      const values = sel.students.filter((s) => s.general != null).map((s) => s.general);
      const heads = [tr('Élève'), tr('Code Massar'), ...sel.subjects.map((s) => s.name), tr('S1'), tr('S2'), tr('Annuelle'), tr('Rang'), tr('Mention')];
      const rows = sel.students.map((s) => [`${s.last_name} ${s.first_name}`, s.massar || '—', ...sel.subjects.map((x) => s.avgs[x.subject_id] ?? null),
        g1.get(s.id) ?? null, g2.get(s.id) ?? null, g0.get(s.id) ?? null, s.rank ? `${s.rank}/${sel.stats.graded}` : '—', s.mention || '—']);
      const className = classes.find((c) => String(c.id) === R.classId)?.name || '';
      sheet = { title: `${tr('Moyennes par élève')} · ${className} · ${tr(R.semester === '0' ? 'Annuel' : `Semestre ${R.semester}`)}`, heads, rows };

      const counted = assessments.filter((a) => a.average != null && (['publiee', 'archivee'].includes(a.status) || (R.preview && a.status === 'validee')));
      const months = [...new Set(counted.map((a) => a.date?.slice(0, 7)).filter(Boolean))].sort();
      const periods = [['Semestre 1', s1], ['Semestre 2', s2], ['Annuel', annual]].filter(([, r]) => r.stats.graded)
        .map(([label, r]) => line(tr(label), num(r.stats.average), percent(r.stats.passing, r.stats.graded)));
      const weak = sel.students.filter((s) => s.general != null && s.general < 10).sort((a, b) => a.general - b.general);

      return [
        ui.metrics(ui.metric('NotebookPen', tr('Moyenne de classe'), num(sel.stats.average)), ui.metric('Check', tr('Taux de réussite'), percent(sel.stats.passing, sel.stats.graded)),
          ui.metric('ChevronDown', tr('Minimum'), num(sel.stats.min)), ui.metric('ShieldCheck', tr('Maximum'), num(sel.stats.max))),
        note(),
        block('Moyennes par élève', heads, values.length ? rows.map((r) => line(...r.map(shown))) : [], 'Aucun résultat'),
        h('div', { class: 'st-two' },
          block('Moyennes par matière', ['Matière', 'Coef.', 'Moyenne', ''].map(tr), sel.subjects.filter((x) => sel.classAvg[x.subject_id] != null)
            .map((x) => line(x.name, num(x.coef), num(sel.classAvg[x.subject_id]), bar(sel.classAvg[x.subject_id] / 20))), 'Aucun résultat'),
          distribution(values)),
        h('div', { class: 'st-two' },
          ui.panel(ui.bar(tr('Évolution des résultats')), periods.length ? ui.table(['Période', 'Moyenne', 'Taux de réussite'].map(tr), periods) : ui.empty(tr('Aucun résultat'), '', 'NotebookPen'),
            months.length ? ui.table(['Mois', 'Moyenne', ''].map(tr), months.map((m) => { const v = mean(counted.filter((a) => a.date.startsWith(m)).map((a) => a.average)); return line(m.split('-').reverse().join('/'), num(v), bar(v / 20)); })) : ''),
          block('Élèves en difficulté', ['Élève', 'Moyenne', 'Matières < 10'].map(tr), weak.map((s) => line(`${s.last_name} ${s.first_name}`, num(s.general),
            sel.subjects.filter((x) => s.avgs[x.subject_id] != null && s.avgs[x.subject_id] < 10).map((x) => x.name).join(', ') || '—')), 'Aucun élève en difficulté')),
      ];
    }
    drawFilters();
    load();
  }

  /* ================= Réglages ================= */
  async function openSettings() {
    config = await api('/grade-config');
    const max = h('input', { type: 'number', min: '1', max: '1000', step: '0.5', value: config.max_score });
    const types = h('textarea', { rows: 5 });
    types.value = config.types.join('\n');
    ui.form({ title: `${tr('Réglages')} · ${tr('Évaluations')}`, drawer: true, nodes: [field('Barème par défaut', max), field('Types personnalisés (un par ligne)', types)],
      onSave: async () => {
        config = await api('/grade-config', { method: 'PUT', body: { max_score: Number(max.value), types: types.value.split('\n') } });
        toast(tr('Enregistré'));
      } });
  }
}
