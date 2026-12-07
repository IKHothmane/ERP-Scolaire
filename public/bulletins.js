import { QrCode, Ecc } from './vendor/qrcodegen.js';

const base = '/bulletin-records';
const arabic = {
  'Gestion des bulletins': 'إدارة بيانات النقط', 'Bulletin individuel': 'بيان النقط الفردي',
  'Modèles et paramètres': 'النماذج والإعدادات', 'À générer': 'للتوليد', 'Incomplets': 'غير مكتملة',
  'Validés': 'معتمدة', 'Publiés': 'منشورة', 'Brouillon': 'مسودة', 'Incomplet': 'غير مكتمل',
  'Validé': 'معتمد', 'Publié': 'منشور', 'Archivé': 'مؤرشف', 'Générer les bulletins': 'توليد بيانات النقط',
  'Consulter le bulletin': 'عرض بيان النقط', 'Modifier les appréciations': 'تعديل الملاحظات',
  'Valider': 'اعتماد', 'Publier': 'نشر', 'Publier aux parents': 'النشر لأولياء الأمور',
  'Révoquer la publication': 'إلغاء النشر', 'Archiver': 'أرشفة', 'Motif de révocation': 'سبب إلغاء النشر',
  'Motif de correction': 'سبب التصحيح', 'Moyenne générale': 'المعدل العام', 'Rang': 'الرتبة',
  'Mention': 'الميزة', 'Code Massar': 'رمز مسار', 'Niveau': 'المستوى', 'Cycle': 'السلك',
  'Publications récentes': 'المنشورات الحديثة', 'Toutes les classes': 'جميع الأقسام',
  'Tous les cycles': 'جميع الأسلاك', 'Tous les niveaux': 'جميع المستويات', 'Annuel': 'سنوي',
  'Préscolaire': 'التعليم الأولي', 'Primaire': 'الابتدائي', 'Collège': 'الإعدادي', 'Lycée': 'الثانوي التأهيلي',
  'Sélectionner la page': 'تحديد الصفحة', 'Sélectionner': 'تحديد', 'sélectionné(s)': 'محدد',
  'Aucun bulletin': 'لا توجد بيانات نقط', 'Aucun résultat': 'لا توجد نتائج',
  'Exporter': 'تصدير', 'Télécharger en PDF': 'تنزيل PDF', 'Télécharger en ZIP': 'تنزيل ZIP',
  'PDF de la sélection': 'PDF للتحديد', 'Imprimer la classe': 'طباعة القسم', 'Aperçu avant impression': 'معاينة قبل الطباعة',
  'Appréciation générale': 'الملاحظة العامة', 'Décision du conseil de classe': 'قرار مجلس القسم',
  'Coefficient': 'المعامل', 'Moyenne /20': 'المعدل /20', 'Moyenne de classe': 'معدل القسم',
  'Enseignant': 'الأستاذ', 'Appréciation': 'الملاحظة', 'Assiduité': 'المواظبة',
  'Absences justifiées': 'غيابات مبررة', 'Absences non justifiées': 'غيابات غير مبررة', 'Retards': 'التأخرات',
  'Signature du professeur principal': 'توقيع الأستاذ الرئيسي', 'Signature et cachet de la direction': 'توقيع وخاتم الإدارة',
  'Notes manquantes ou évaluations en attente': 'نقط ناقصة أو تقييمات قيد الانتظار', 'Historique des publications': 'سجل النشر',
  'Publication révoquée': 'نشر ملغى', 'Vérifier le bulletin': 'التحقق من بيان النقط',
  'Bulletin annuel': 'بيان النقط السنوي', 'Bulletin du semestre': 'بيان النقط للأسدوس',
  'Langue du bulletin': 'لغة بيان النقط', 'Français': 'الفرنسية', 'Arabe': 'العربية', 'Bilingue': 'ثنائي اللغة',
  'Décimales': 'الأرقام العشرية', 'Arrondi': 'التقريب', 'Au plus proche': 'الأقرب',
  'Par défaut': 'إلى الأسفل', 'Par excès': 'إلى الأعلى', 'Seuil de réussite /20': 'عتبة النجاح /20',
  'En-tête': 'الترويسة', 'Pied de page': 'التذييل', 'Logo': 'الشعار', 'Retirer le logo': 'إزالة الشعار',
  'Mentions (seuil | français | arabe)': 'الميزات (العتبة | الفرنسية | العربية)',
  'Informations affichées': 'المعلومات المعروضة', 'Date de naissance': 'تاريخ الميلاد',
  'Enregistrer le modèle': 'حفظ النموذج', 'Modèle enregistré': 'تم حفظ النموذج',
  'Bulletins traités': 'بيانات النقط المعالجة', 'Aucun bulletin modifiable dans la sélection': 'لا يوجد بيان قابل للتعديل في التحديد',
  'Sélectionnez des élèves ou une classe.': 'حدد تلاميذ أو قسماً.',
  'Publication visible dans le portail des parents associés.': 'يظهر المنشور في حسابات أولياء الأمور المرتبطين.',
  'Archiver les bulletins sélectionnés ?': 'أرشفة بيانات النقط المحددة؟',
  'Prendre connaissance du bulletin': 'تأكيد الاطلاع على بيان النقط', 'Prise de connaissance enregistrée': 'تم تسجيل الاطلاع',
  'Sélectionnez un bulletin dans la liste.': 'حدد بيان نقط من القائمة.',
  'Appréciations enregistrées': 'تم حفظ الملاحظات', 'Nouveau bulletin': 'بيان نقط جديد',
  'Résultats, suivi des validations et publication aux familles.': 'النتائج وتتبع الاعتماد والنشر للأسر.',
};

const states = { brouillon: 'Brouillon', incomplet: 'Incomplet', valide: 'Validé', publie: 'Publié', archive: 'Archivé' };
const cycles = { prescolaire: 'Préscolaire', primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' };
const fields = { coefficient: 'Coefficient', class_average: 'Moyenne de classe', teacher: 'Enseignant',
  comments: 'Appréciation', rank: 'Rang', attendance: 'Assiduité', massar: 'Code Massar', birth: 'Date de naissance' };
const reportUrl = (id, publication) => base + '/' + id + (publication ? '?publication=' + publication : '');

export async function renderBulletins(root, { h, api, t, ui, modal, toast, user, lang }) {
  const tr = (label) => lang() === 'ar' ? arabic[label] || t(label) : label;
  const family = ['parent', 'eleve'].includes(user.role);
  const director = ['admin', 'directeur'].includes(user.role);
  const manager = director || user.role === 'secretaire';
  const number = new Intl.NumberFormat(lang() === 'ar' ? 'ar-MA' : 'fr-MA');
  const opts = await api(base + '/options');
  if (!root.isConnected) return;
  root.classList.add('bulletins-module');
  const defaultYear = opts.years.find((y) => y.current) || opts.years[0];
  const last = opts.notices[0];
  const filter = { year_id: String(last?.year_id ?? defaultYear?.id ?? ''), semester: String(last?.semester ?? 1),
    cycle: '', level_id: '', class_id: '', q: '', sort: 'last_name', dir: 'asc', offset: 0 };
  let tab = family ? 'individual' : 'manage';
  let active = null;
  let publication = null;
  const selection = new Set();
  const content = h('div');
  const tabs = h('div', { class: 'bulletin-tabs noprint', 'aria-label': tr('Bulletins') });
  const printed = h('div', { class: 'bulletin-print-stack' });
  const title = ui.head(tr('Bulletins'), tr('Résultats, suivi des validations et publication aux familles.'));
  title.classList.add('noprint');
  root.append(title, tabs, content, printed);
  const make = (icon, label, onClick, cls) => ui.button(icon, tr(label), () => Promise.resolve().then(onClick).catch((e) => toast(e.message, true)), cls);
  const select = (label, entries, value, onChange) => {
    const control = h('select', { 'aria-label': tr(label), onchange: onChange ? (e) => onChange(e.target.value) : null },
      entries.map(([id, name]) => h('option', { value: String(id) }, tr(name))));
    control.value = String(value ?? '');
    return control;
  };
  const query = () => new URLSearchParams(filter);
  const dates = (v) => v ? v.slice(0, 10) : '—';
  const fullname = (row) => row.last_name + ' ' + row.first_name;
  const fmt = (n) => n == null ? '—' : number.format(n);
  const state = (row) => h('span', { class: 'pill ' + ({ incomplet: 'warn', valide: 'ok', publie: 'ok' }[row.status] || 'mut') },
    tr(states[row.status] || 'À générer'));
  const sem = (value) => value === 0 ? tr('Annuel') : tr('Semestre ' + value);

  function show(name) {
    tab = name;
    tabs.replaceChildren(...[['manage', 'Gestion des bulletins', !family], ['individual', 'Bulletin individuel', true],
      ['templates', 'Modèles et paramètres', director]].filter((x) => x[2]).map(([key, label]) =>
      h('button', { type: 'button', class: 'sec', 'aria-current': key === tab ? 'page' : null, onclick: () => show(key) }, tr(label))));
    content.replaceChildren(ui.loading());
    const stage = h('div');
    content.replaceChildren(stage);
    const callback = { manage: manage, individual: individual, templates: templates }[name];
    Promise.resolve(callback(stage)).catch((error) => { if (stage.isConnected) stage.replaceChildren(ui.failure(error.message, () => show(name))); });
  }

  function open(id, rev = null) {
    active = id;
    publication = rev;
    show('individual');
  }

  function filters(includeSchool) {
    const classes = opts.classes.filter((c) => String(c.year_id) === filter.year_id);
    const levels = [...new Map(classes.filter((c) => !filter.cycle || c.cycle === filter.cycle).map((c) =>
      [c.level_id, [c.level_id, lang() === 'ar' && c.name_ar ? c.name_ar : c.level]])).values()];
    const scoped = classes.filter((c) => (!filter.cycle || c.cycle === filter.cycle) && (!filter.level_id || String(c.level_id) === filter.level_id));
    const update = (field, value) => {
      filter[field] = value;
      if (field === 'year_id') filter.cycle = '';
      if (['year_id', 'cycle'].includes(field)) filter.level_id = '';
      if (['year_id', 'cycle', 'level_id'].includes(field)) filter.class_id = '';
      filter.offset = 0;
      selection.clear();
      if (tab === 'individual') { active = null; publication = null; }
      show(tab);
    };
    const field = (key, label, entries) => h('label', {}, tr(label), select(label, entries, filter[key], (v) => update(key, v)));
    return h('div', { class: 'bulletin-filters st-filters noprint' },
      field('year_id', 'Année scolaire', opts.years.map((y) => [y.id, y.label])),
      field('semester', 'Période', [[1, 'Semestre 1'], [2, 'Semestre 2'], [0, 'Annuel']]),
      includeSchool && field('cycle', 'Cycle', [['', 'Tous les cycles'], ...Object.entries(cycles)]),
      includeSchool && field('level_id', 'Niveau', [['', 'Tous les niveaux'], ...levels]),
      includeSchool && field('class_id', 'Classe', [['', 'Toutes les classes'], ...scoped.map((c) => [c.id, c.name])]));
  }

  function printDocs(docs) {
    printed.replaceChildren(...docs.map((b) => sheet(b, h)));
    document.body.classList.add('printing-bulletins');
    try { window.print(); } finally { document.body.classList.remove('printing-bulletins'); printed.replaceChildren(); }
  }

  async function requestExport(format, wholeClass = false) {
    if ((!selection.size || wholeClass) && !filter.class_id) throw new Error(tr('Sélectionnez des élèves ou une classe.'));
    const body = {
      filters: wholeClass ? { ...filter, q: '' } : filter,
      ids: !wholeClass && selection.size ? [...selection] : undefined,
      format,
    };
    if (format === 'preview') return printDocs(await api(base + '/export', { method: 'POST', body }));
    const res = await fetch('/api' + base + '/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json()).error);
    const href = URL.createObjectURL(await res.blob());
    const a = h('a', { href, download: format === 'pdf' ? 'bulletins.pdf' : 'bulletins.zip' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  async function apply(action, ids, reason) {
    if (!ids?.length && !filter.class_id) throw new Error(tr('Sélectionnez des élèves ou une classe.'));
    if (action === 'publish' && !await ui.ask(tr('Publication visible dans le portail des parents associés.'), { title: tr('Publier') })) return;
    if (action === 'archive' && !await ui.ask(tr('Archiver les bulletins sélectionnés ?'), { title: tr('Archiver') })) return;
    const result = await api(base + '/actions', { method: 'POST', body: { action, filters: filter, ids, reason } });
    toast(result.changed ? tr('Bulletins traités') + ' · ' + number.format(result.changed) : tr('Aucun bulletin modifiable dans la sélection'));
    selection.clear();
    show(tab);
  }

  function revoke(row) {
    const reason = h('textarea', { rows: 3, required: true, maxlength: 400, 'aria-label': tr('Motif de révocation') });
    modal(tr('Révoquer la publication'), [h('label', {}, tr('Motif de révocation'), reason)],
      () => apply('revoke', [row.student_id], reason.value), tr('Confirmer'));
  }

  const pdf = (b, download) => '/api' + base + '/' + b.id + '/pdf?' + new URLSearchParams({
    ...(b.publication ? { publication: b.publication } : {}), ...(download ? { download: 1 } : {}),
  });
  function rowActions(b) {
    const canEdit = (manager || user.role === 'enseignant') && ['brouillon', 'incomplet'].includes(b.status);
    return [
      { icon: 'Eye', label: tr('Consulter le bulletin'), run: () => open(b.id) },
      canEdit && { icon: 'NotebookPen', label: tr('Modifier les appréciations'), run: async () => comments(await api(reportUrl(b.id))) },
      { icon: 'Download', label: tr('Télécharger en PDF'), run: () => h('a', { href: pdf(b, true) }).click() },
      { icon: 'Printer', label: tr('Imprimer'), run: async () => printDocs([await api(reportUrl(b.id))]) },
      director && b.status === 'brouillon' && { icon: 'Check', label: tr('Valider'), run: () => apply('validate', [b.student_id]) },
      director && b.status === 'valide' && { icon: 'Megaphone', label: tr('Publier aux parents'), run: () => apply('publish', [b.student_id]) },
      director && ['publie', 'archive'].includes(b.status) && b.publication_id &&
        { icon: 'X', label: tr('Révoquer la publication'), run: () => revoke(b) },
      director && b.status !== 'archive' && { icon: 'FolderOpen', label: tr('Archiver'), run: () => apply('archive', [b.student_id]) },
    ];
  }

  async function manage(stage) {
    const results = h('div', {}, ui.loading());
    const metrics = h('div', { class: 'dashboard-metrics bulletin-metrics noprint' });
    const actions = h('div', { class: 'st-actions' });
    const search = h('input', { type: 'search', value: filter.q, placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    let timeout, sequence = 0;
    stage.append(metrics, ui.panel(filters(true), h('div', { class: 'st-filters noprint' }, ui.search(search), h('span', { class: 'st-spacer' }), actions), results));
    const refresh = async () => {
      const ticket = ++sequence;
      results.replaceChildren(ui.loading());
      try {
        const data = await api(base + '?' + query());
        if (!stage.isConnected || ticket !== sequence) return;
        render(data);
      } catch (e) {
        if (ticket === sequence) results.replaceChildren(ui.failure(e.message, refresh));
      }
    };
    search.addEventListener('input', () => {
      clearTimeout(timeout);
      ++sequence;
      filter.q = search.value;
      filter.offset = 0;
      selection.clear();
      timeout = setTimeout(refresh, 200);
    });
    function buttons() {
      const ids = () => selection.size ? [...selection] : undefined;
      const exportButton = make('Download', 'Exporter', () => ui.menu(exportButton, [
        { icon: 'Download', label: tr('Télécharger en ZIP'), run: () => requestExport('zip') },
        { icon: 'FileText', label: tr('PDF de la sélection'), run: () => requestExport('pdf') },
        filter.class_id && { icon: 'Printer', label: tr('Imprimer la classe'), run: () => requestExport('preview', true) },
        director && { icon: 'FolderOpen', label: tr('Archiver'), run: () => apply('archive', ids()) },
      ]));
      exportButton.setAttribute('aria-haspopup', 'menu');
      const controls = [
        manager && make('FileText', 'Générer les bulletins', () => apply('generate', ids()), 'primary'),
        director && make('Check', 'Valider', () => apply('validate', ids())),
        director && make('Megaphone', 'Publier', () => apply('publish', ids())),
        exportButton,
      ];
      actions.replaceChildren(selection.size ? h('span', { class: 'muted' }, fmt(selection.size) + ' ' + tr('sélectionné(s)')) : '', ...controls.filter(Boolean));
      if (!selection.size && !filter.class_id) for (const b of actions.querySelectorAll('button')) b.disabled = true;
    }
    function render(data) {
      buttons();
      metrics.replaceChildren(...[['pending', 'À générer'], ['incomplet', 'Incomplets'], ['valide', 'Validés'], ['publie', 'Publiés']]
        .map(([key, label]) => h('div', { class: 'metric' }, h('span', { class: 'metric-label' }, tr(label)), h('strong', {}, fmt(data.counts[key])))));
      if (!data.rows.length) {
        results.replaceChildren(ui.empty(tr('Aucun résultat'), '', 'FileText'));
        return;
      }
      const all = h('input', { type: 'checkbox', checked: data.rows.every((r) => selection.has(r.student_id)), 'aria-label': tr('Sélectionner la page'),
        onchange: () => {
          for (const row of data.rows) all.checked ? selection.add(row.student_id) : selection.delete(row.student_id);
          render(data);
        } });
      all.indeterminate = !all.checked && data.rows.some((r) => selection.has(r.student_id));
      const sort = (key, label) => h('button', { type: 'button', class: 'bulletin-sort', 'aria-pressed': String(filter.sort === key),
        onclick: () => {
          filter.dir = filter.sort === key && filter.dir === 'asc' ? 'desc' : 'asc';
          filter.sort = key;
          filter.offset = 0;
          refresh();
        } }, tr(label), filter.sort === key ? (filter.dir === 'asc' ? ' ↑' : ' ↓') : '');
      const heads = [all, ...[['last_name', 'Élève'], ['massar', 'Code Massar'], ['class_name', 'Classe'], ['general', 'Moyenne générale'],
        ['rank', 'Rang'], ['mention', 'Mention'], ['status', 'Statut']].map(([key, label]) => sort(key, label)), ''];
      const rows = data.rows.map((row) => h('tr', {}, h('td', {}, h('input', { type: 'checkbox', checked: selection.has(row.student_id),
        'aria-label': tr('Sélectionner') + ' ' + fullname(row), onchange: (e) => {
          e.target.checked ? selection.add(row.student_id) : selection.delete(row.student_id);
          all.checked = data.rows.every((r) => selection.has(r.student_id));
          all.indeterminate = !all.checked && data.rows.some((r) => selection.has(r.student_id));
          buttons();
        } })),
      h('td', {}, row.id ? h('button', { class: 'bulletin-sort bulletin-name', onclick: () => open(row.id) }, fullname(row)) : h('b', {}, fullname(row))),
      h('td', { dir: 'ltr' }, row.massar || '—'), h('td', {}, row.class_name), h('td', {}, fmt(row.general)),
      h('td', {}, fmt(row.rank)), h('td', {}, (lang() === 'ar' && row.mention_ar) || row.mention || '—'),
      h('td', {}, state(row), row.missing ? h('small', { class: 'bulletin-missing', title: tr('Notes manquantes ou évaluations en attente') }, fmt(row.missing)) : ''),
      h('td', {}, row.id ? ui.more(tr('Plus d’actions') + ' · ' + fullname(row), rowActions(row))
        : manager ? make('FileText', 'Générer les bulletins', () => apply('generate', [row.student_id]), 'sm') : '')));
      const back = make('', '‹', () => { filter.offset -= data.pageSize; refresh(); });
      const next = make('', '›', () => { filter.offset += data.pageSize; refresh(); });
      back.setAttribute('aria-label', tr('Précédent'));
      next.setAttribute('aria-label', tr('Suivant'));
      back.disabled = !filter.offset;
      next.disabled = filter.offset + data.pageSize >= data.total;
      results.replaceChildren(ui.table(heads, rows), h('div', { class: 'bulletin-pagination noprint' },
        h('span', {}, fmt(filter.offset + 1) + '–' + fmt(Math.min(filter.offset + data.pageSize, data.total)) + ' / ' + fmt(data.total)), back, next));
    }
    buttons();
    await refresh();
  }

  function comments(b) {
    const form = h('div', { class: 'bulletin-form' });
    const inputs = new Map();
    for (const line of b.lines) {
      if (b.assigned && !b.assigned.includes(line.subject_id)) continue;
      const value = h('textarea', { rows: 2, maxlength: 400, value: line.comment });
      value.value = line.comment || '';
      inputs.set(line.subject_id, value);
      form.append(h('label', {}, (lang() === 'ar' && line.subject_ar) || line.subject, value));
    }
    if (!inputs.size && !manager) return;
    const general = h('textarea', { rows: 2, maxlength: 400 });
    const decision = h('textarea', { rows: 2, maxlength: 400 });
    const reason = h('textarea', { rows: 2, maxlength: 400 });
    general.value = b.appreciation || '';
    decision.value = b.decision || '';
    if (manager) form.append(h('label', {}, tr('Appréciation générale'), general), h('label', {}, tr('Décision du conseil de classe'), decision));
    if (b.history.length) form.append(h('label', {}, tr('Motif de correction'), reason));
    modal(tr('Modifier les appréciations'), [form], async () => {
      await api(reportUrl(b.id) + '/comments', { method: 'PUT', body: {
        comments: Object.fromEntries([...inputs].map(([id, el]) => [id, el.value])),
        appreciation: general.value, decision: decision.value, reason: reason.value,
      } });
      toast(tr('Appréciations enregistrées'));
      show(tab);
    });
  }

  async function individual(stage) {
    stage.append(ui.panel(filters(!family)));
    const pending = h('div', { class: 'bulletin-individual noprint' }, ui.loading());
    stage.append(pending);
    const notices = h('div', { class: 'st-actions' }, ...opts.notices.map((n) => make('Bell', tr('Nouveau bulletin') + ' · ' + n.year + ' · ' + sem(n.semester),
      () => { filter.year_id = String(n.year_id); filter.semester = String(n.semester); open(n.id); })));
    if (opts.notices.length) stage.insertBefore(ui.panel(ui.bar(tr('Publications récentes'), notices)), pending);
    const listQuery = query();
    listQuery.set('offset', '0');
    listQuery.set('picker', '1');
    listQuery.delete('q');
    const data = await api(base + '?' + listQuery);
    if (!stage.isConnected) return;
    const items = data.rows.filter((r) => r.id);
    if (family && !active && items.length) active = items[0].id;
    const fields = items.map((r) => [r.id, fullname(r) + ' · ' + r.class_name]);
    let b;
    if (active) {
      b = await api(reportUrl(active, publication));
      if (!stage.isConnected) return;
      if (!fields.some(([id]) => id === b.id)) fields.unshift([b.id, fullname(b.student) + ' · ' + b.class]);
      const noticeIndex = opts.notices.findIndex((n) => n.id === b.id);
      if (user.role === 'parent' && noticeIndex >= 0) {
        await api(reportUrl(b.id) + '/read', { method: 'POST' });
        opts.notices.splice(noticeIndex, 1);
      }
    }
    const controls = h('div', { class: 'st-filters noprint' },
      select('Élève', [['', 'Sélectionnez un bulletin dans la liste.'], ...fields], active || '', (id) => open(Number(id) || null)),
      b && state(b),
      b && make('Printer', 'Imprimer', () => printDocs([b]), 'primary'),
      b && h('a', { class: 'ui-button', href: pdf({ id: b.id, publication }, true) }, tr('Télécharger en PDF')),
      b && !publication && (manager || user.role === 'enseignant') && ['brouillon', 'incomplet'].includes(b.status) &&
        make('NotebookPen', 'Modifier les appréciations', () => comments(b)),
      b && user.role === 'parent' && make('Check', 'Prendre connaissance du bulletin', () => {
        const pw = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': tr('Mot de passe') });
        modal(tr('Prendre connaissance du bulletin'), [pw], async () => {
          await api(reportUrl(b.id) + '/ack', { method: 'POST', body: { password: pw.value } });
          toast(tr('Prise de connaissance enregistrée'));
        });
      }));
    pending.replaceChildren(ui.panel(controls));
    if (!b) {
      pending.append(ui.empty(tr(items.length ? 'Sélectionnez un bulletin dans la liste.' : 'Aucun bulletin'), '',
        'FileText', !family ? make('FileText', 'Gestion des bulletins', () => show('manage')) : null));
      return;
    }
    if (b.history.length) pending.append(ui.panel(h('div', { class: 'st-filters' },
      h('label', {}, tr('Historique des publications'), select('Historique des publications',
        [['', tr('Bulletin individuel')], ...b.history.map((rev) => [rev.id, dates(rev.published_at) + ' · #' + rev.id + (rev.revoked_at ? ' · ' + tr('Publication révoquée') : '')])],
        publication || '', (id) => open(b.id, Number(id) || null))))));
    if (b.revoked_at) pending.append(ui.failure(tr('Publication révoquée')));
    if (b.missing?.length) pending.append(ui.panel(h('div', { class: 'st-pad muted' },
      h('b', {}, tr('Notes manquantes ou évaluations en attente')),
      h('p', {}, b.missing.map((m) => ((lang() === 'ar' && m.subject_ar) || m.subject) + ' (' + fmt(m.count) + ')').join(' · ')))));
    pending.append(h('h2', { class: 'bulletin-preview-title' }, tr('Aperçu avant impression')), h('div', { class: 'bulletin-preview' }, sheet(b, h)));
  }

  async function templates(stage) {
    const all = await api(base + '/templates');
    if (!stage.isConnected) return;
    const zone = h('div');
    const chooser = select('Cycle', Object.entries(cycles), 'primaire', draw);
    stage.append(ui.panel(h('div', { class: 'st-filters' }, h('label', {}, tr('Cycle'), chooser)), zone));
    draw(chooser.value);
    function draw(cycle) {
      const current = all[cycle];
      const edit = (label, element) => h('label', {}, tr(label), element);
      const language = select('Langue du bulletin', [['fr', 'Français'], ['ar', 'Arabe'], ['bi', 'Bilingue']], current.language);
      const decimals = select('Décimales', [[0, '0'], [1, '1'], [2, '2']], current.decimals);
      const rounding = select('Arrondi', [['nearest', 'Au plus proche'], ['floor', 'Par défaut'], ['ceil', 'Par excès']], current.rounding);
      const threshold = h('input', { type: 'number', min: 0, max: 20, step: '0.01', required: true, value: current.threshold });
      const header = h('textarea', { maxlength: 400, rows: 2 });
      const footer = h('textarea', { maxlength: 400, rows: 2 });
      header.value = current.header;
      footer.value = current.footer;
      const mentions = h('textarea', { rows: 5, dir: 'auto', required: true });
      mentions.value = current.mentions.map(({ min, fr, ar }) => [min, fr, ar].join(' | ')).join('\n');
      const checks = Object.entries(fields).map(([key, label]) => [key, label,
        h('input', { type: 'checkbox', checked: current.fields.includes(key) })]);
      const logo = h('input', { type: 'file', accept: 'image/png,image/jpeg' });
      const preview = h('div', { class: 'bulletin-logo-preview' });
      let photo = current.logo;
      let read = Promise.resolve();
      function displayLogo() {
        preview.replaceChildren(...(photo ? [h('img', { src: photo, alt: tr('Logo') }),
          make('X', 'Retirer le logo', () => { photo = ''; logo.value = ''; displayLogo(); })] : []));
      }
      displayLogo();
      logo.addEventListener('change', () => {
        read = new Promise((resolve) => {
          const file = logo.files[0];
          if (!file) return resolve();
          if (file.size > 95000 || !['image/png', 'image/jpeg'].includes(file.type)) {
            toast('Logo JPG ou PNG · 95 Ko maximum', true);
            logo.value = '';
            return resolve();
          }
          const reader = new FileReader();
          reader.addEventListener('load', () => { photo = reader.result; displayLogo(); resolve(); });
          reader.addEventListener('error', () => { toast(reader.error.message, true); resolve(); });
          reader.readAsDataURL(file);
        });
      });
      const form = h('form', { class: 'bulletin-form st-pad' },
        h('div', { class: 'bulletin-template-grid' }, edit('Langue du bulletin', language), edit('Décimales', decimals),
          edit('Arrondi', rounding), edit('Seuil de réussite /20', threshold)),
        edit('Logo', logo), preview, edit('En-tête', header), edit('Pied de page', footer), edit('Mentions (seuil | français | arabe)', mentions),
        h('fieldset', { class: 'bulletin-checks' }, h('legend', {}, tr('Informations affichées')),
          ...checks.map(([, label, checkbox]) => h('label', {}, checkbox, tr(label)))),
        h('div', { class: 'st-actions' }, h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer le modèle'))));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const save = form.querySelector('[type=submit]');
        save.disabled = true;
        try {
          await read;
          all[cycle] = await api(base + '/templates/' + cycle, { method: 'PUT', body: {
            language: language.value, decimals: Number(decimals.value), rounding: rounding.value, threshold: Number(threshold.value),
            header: header.value, footer: footer.value, logo: photo, fields: checks.filter(([, , el]) => el.checked).map(([key]) => key),
            mentions: mentions.value.split('\n').filter((s) => s.trim()).map((s) => {
              const [min, fr, ar] = s.split('|').map((v) => v.trim());
              return { min: min ? Number(min) : null, fr, ar };
            }),
          } });
          toast(tr('Modèle enregistré'));
        } catch (error) { toast(error.message, true); }
        finally { save.disabled = false; }
      });
      zone.replaceChildren(form);
    }
  }
  show(tab);
}

function sheet(b, h) {
  const m = b.model;
  const rtl = m.language === 'ar';
  const l = (fr, ar) => rtl ? ar : m.language === 'bi' ? h('span', {}, fr, h('small', { lang: 'ar', dir: 'rtl' }, ar)) : fr;
  const nameAr = [b.student.last_name_ar, b.student.first_name_ar].filter(Boolean).join(' ');
  const name = b.student.last_name + ' ' + b.student.first_name;
  const field = (key) => m.fields.includes(key);
  const grade = (n) => n == null ? '—' : n.toFixed(m.decimals);
  const heading = b.semester ? l('Bulletin du semestre ' + b.semester, 'بيان النقط للأسدوس ' + b.semester)
    : l('Bulletin annuel', 'بيان النقط السنوي');
  const cols = [
    [true, l('Matière', 'المادة'), (row) => l(row.subject, row.subject_ar || row.subject)],
    [field('coefficient'), l('Coef.', 'المعامل'), (row) => row.coef],
    [true, l('Moyenne /20', 'المعدل /20'), (row) => grade(row.average)],
    [field('class_average'), l('Classe /20', 'معدل القسم'), (row) => grade(row.class_average)],
    [field('teacher'), l('Enseignant', 'الأستاذ'), (row) => row.teacher],
    [field('comments'), l('Appréciation', 'الملاحظة'), (row) => row.comment || '—'],
  ].filter(([enabled]) => enabled);
  const part = (label, value) => h('section', { class: 'bulletin-doc-note' }, h('h4', {}, label), h('p', {}, value || '—'));
  const verifyUrl = b.code ? location.origin + '/verify.html?code=' + b.code : '';
  const qr = verifyUrl ? QrCode.encodeText(verifyUrl, Ecc.MEDIUM) : null;
  let canvas;
  if (qr) {
    const scale = 3;
    canvas = h('canvas', { width: (qr.size + 8) * scale, height: (qr.size + 8) * scale, 'aria-label': 'QR', class: 'bulletin-qr' });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#17212E';
    for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) ctx.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
    }
  }
  return h('article', { class: 'bulletin-paper', dir: rtl ? 'rtl' : 'ltr', lang: rtl ? 'ar' : 'fr' },
    h('header', { class: 'bulletin-doc-header' }, m.logo && h('img', { src: m.logo, alt: 'Logo' }),
      h('div', {}, h('strong', {}, l(b.school.name || 'Établissement', b.school.name_ar || b.school.name || 'المؤسسة')),
        h('p', {}, [b.school.address, b.school.city, b.school.phone, b.school.email].filter(Boolean).join(' · ')),
        m.header && h('p', {}, m.header))),
    h('div', { class: 'bulletin-doc-title' }, h('h2', {}, heading), h('p', {}, b.year),
      h('h3', {}, l(name, nameAr || name)), h('p', {}, [b.class, b.level, field('massar') && b.student.massar,
        field('birth') && b.student.birth_date].filter(Boolean).join(' · '))),
    h('table', {}, h('thead', {}, h('tr', {}, cols.map(([, label]) => h('th', { scope: 'col' }, label)))),
      h('tbody', {}, b.lines.map((row) => h('tr', {}, cols.map(([, , value]) => h('td', {}, value(row))))))),
    h('div', { class: 'bulletin-doc-summary' },
      h('div', {}, l('Moyenne générale', 'المعدل العام'), h('strong', {}, grade(b.general) + ' / 20')),
      field('rank') && h('div', {}, l('Rang', 'الرتبة'), h('strong', {}, b.rank ? b.rank + ' / ' + b.class_size : '—')),
      h('div', {}, l('Mention', 'الميزة'), h('strong', {}, l(b.mention || '—', b.mention_ar || '—'))),
      b.passing != null && h('div', {}, l('Seuil de réussite', 'عتبة النجاح'), h('strong', {}, b.passing ? l('Atteint', 'محققة') : l('Non atteint', 'غير محققة')))),
    field('attendance') && h('section', { class: 'bulletin-doc-attendance' },
      h('div', {}, l('Absences justifiées', 'غيابات مبررة'), h('strong', {}, b.attendance.justified)),
      h('div', {}, l('Absences non justifiées', 'غيابات غير مبررة'), h('strong', {}, b.attendance.absences - b.attendance.justified)),
      h('div', {}, l('Retards', 'التأخرات'), h('strong', {}, b.attendance.retards))),
    part(l('Appréciation générale', 'الملاحظة العامة'), b.appreciation),
    part(l('Décision du conseil de classe', 'قرار مجلس القسم'), b.decision),
    h('footer', { class: 'bulletin-doc-footer' },
      h('div', {}, l('Signature du professeur principal', 'توقيع الأستاذ الرئيسي')),
      h('div', {}, l('Signature et cachet de la direction', 'توقيع وخاتم الإدارة')),
      qr && h('a', { href: verifyUrl, target: '_blank', rel: 'noopener', 'aria-label': 'Vérifier le bulletin' }, canvas)),
    b.code && h('p', { class: 'bulletin-code', dir: 'ltr' }, b.code),
    m.footer && h('p', { class: 'bulletin-code' }, m.footer));
}
