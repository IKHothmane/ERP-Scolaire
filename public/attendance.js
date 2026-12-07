/* Module Absences et retards : faire l'appel, historique, statistiques. */
import { exportWorkbook } from './workbook.js';

const AR = {
  'Absences et retards': 'الغياب والتأخر', 'Faire l’appel': 'تسجيل الحضور', 'Historique des absences': 'سجل الغياب', 'Statistiques': 'الإحصائيات', 'Réglages': 'الإعدادات',
  'Classe': 'القسم', 'Toutes les classes': 'جميع الأقسام', 'Date': 'التاريخ', 'Type d’appel': 'نوع التسجيل', 'Journée': 'اليوم كاملا', 'Demi-journée': 'نصف يوم', 'Cours': 'الحصة', 'Matin': 'الصباح', 'Après-midi': 'المساء', 'Séance': 'الحصة', 'Annulé': 'ملغى',
  'Présent': 'حاضر', 'Absent': 'غائب', 'En retard': 'متأخر', 'Présents': 'الحاضرون', 'Absents': 'الغائبون', 'Retards': 'التأخرات', 'Non renseignés': 'غير محددين', 'Élève': 'التلميذ', 'Statut': 'الوضعية', 'Détails': 'التفاصيل',
  'Marquer tous présents': 'تحديد الجميع حاضرين', 'Enregistrer l’appel': 'حفظ التسجيل', 'Appel enregistré': 'تم حفظ التسجيل', 'Motif': 'السبب', 'Minutes': 'الدقائق', 'Justification': 'التبرير', 'En attente': 'في الانتظار', 'Justifiée': 'مبرر', 'Non justifiée': 'غير مبرر',
  'Justificatif': 'وثيقة التبرير', 'Certificat médical': 'شهادة طبية', 'élèves non renseignés': 'تلاميذ غير محددين', 'Indiquez les minutes de retard': 'حدد دقائق التأخر', 'Aucun élève dans cette classe': 'لا يوجد تلاميذ في هذا القسم', 'Aucune classe': 'لا توجد أقسام', 'Aucun cours à cette date': 'لا توجد حصص في هذا التاريخ',
  'Jour non travaillé : exclu des statistiques.': 'يوم غير مشتغل: مستثنى من الإحصائيات.', 'Vacances : exclu des statistiques.': 'عطلة: مستثناة من الإحصائيات.', 'Un appel d’un autre type existe déjà à cette date.': 'يوجد تسجيل من نوع آخر في هذا التاريخ.',
  'Accès refusé': 'غير مسموح', 'Cette classe ne vous est pas affectée': 'هذا القسم غير مسند إليك', 'Ce cours ne vous est pas affecté': 'هذه الحصة غير مسندة إليك', 'Cet appel a été enregistré par un autre utilisateur': 'سجّل مستخدم آخر هذا الحضور',
  'absences non justifiées récentes': 'غيابات حديثة غير مبررة', 'message(s) en file d’attente (Messagerie)': 'رسائل في قائمة الانتظار (المراسلة)', 'message(s) en cours d’envoi aux parents': 'رسائل قيد الإرسال إلى الآباء',
  'Rechercher un élève': 'البحث عن تلميذ', 'Tous les statuts': 'كل الوضعيات', 'Toutes les justifications': 'كل التبريرات', 'Du': 'من', 'Au': 'إلى', 'Durée': 'المدة', 'Saisi par': 'سجّله', 'Imprimer / PDF': 'طباعة / PDF', '1 séance': 'حصة واحدة',
  'Consulter': 'عرض', 'Modifier': 'تعديل', 'Justifier': 'تبرير', 'Joindre un document': 'إرفاق وثيقة', 'Consulter le dossier élève': 'عرض ملف التلميذ', 'Plus d’actions': 'المزيد من الإجراءات', 'Aucune absence ni retard': 'لا يوجد غياب أو تأخر',
  'Documents': 'الوثائق', 'Aucun document': 'لا توجد وثائق', 'Supprimer': 'حذف', 'Supprimer ce document ?': 'حذف هذه الوثيقة؟', 'Historique des modifications': 'سجل التعديلات', 'Aucune modification enregistrée': 'لا توجد تعديلات مسجلة', 'Avant': 'قبل', 'Après': 'بعد', 'Utilisateur': 'المستخدم',
  'Fichier PDF, PNG ou JPEG (4 Mo maximum)': 'ملف PDF أو PNG أو JPEG (4 ميغابايت كحد أقصى)', 'Choisissez un fichier': 'اختر ملفا', 'Enregistré': 'تم الحفظ',
  'Taux de présence': 'نسبة الحضور', 'Absences': 'الغياب', 'Absences justifiées': 'غياب مبرر', 'Non justifiées': 'غير مبرر', 'Évolution': 'التطور', 'Par jour': 'يومي', 'Par semaine': 'أسبوعي', 'Par mois': 'شهري', 'Période': 'الفترة', 'Présence': 'الحضور', 'Semaine du': 'أسبوع',
  'Classes les plus concernées': 'الأقسام الأكثر تأثرا', 'Élèves les plus concernés': 'التلاميذ الأكثر تأثرا', 'Alertes d’absences répétées': 'تنبيهات الغياب المتكرر', 'Jours': 'الأيام', 'Aucune alerte': 'لا توجد تنبيهات', 'Appels non effectués': 'تسجيلات غير منجزة', 'Tous les appels sont effectués': 'تم إنجاز جميع التسجيلات', 'Séances saisies': 'الحصص المسجلة', 'Aucune donnée pour cette période': 'لا توجد بيانات لهذه الفترة',
  'Jours non travaillés et vacances exclus. Une absence = un élève et un jour. Taux calculé sur les appels enregistrés :': 'تستثنى أيام العطل. الغياب = تلميذ ويوم. النسبة محسوبة على التسجيلات المنجزة:',
  'Notification automatique des parents': 'إشعار الآباء تلقائيا', 'Aucun fournisseur d’envoi n’est configuré : les messages restent en file d’attente dans Messagerie.': 'لا يوجد مزود إرسال: تبقى الرسائل في قائمة الانتظار.', 'Seuil d’alerte (jours d’absence non justifiée)': 'عتبة التنبيه (أيام غياب غير مبرر)', 'Sur les derniers (jours)': 'خلال آخر (أيام)', 'Vacances et jours fériés': 'العطل', 'Début': 'البداية', 'Fin': 'النهاية', 'Libellé': 'التسمية', 'Ajouter une période': 'إضافة فترة',
};

const COURSE = 1000;
const STATUS = { present: 'Présent', absence: 'Absent', retard: 'En retard' };
const JUSTIF = { attente: ['En attente', 'warn'], justifiee: ['Justifiée', 'ok'], non_justifiee: ['Non justifiée', 'bad'] };
const PAGE_SIZE = 50;
const pad = (n) => String(n).padStart(2, '0');
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const modeOf = (p) => (p === 0 ? 'jour' : p === 21 || p === 22 ? 'demi' : 'cours');

export async function renderAttendance(root, arg, ctx) {
  const { h, api, can, fdate, pill, toast, lang, ui } = ctx;
  const { icon } = ui;
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const privileged = can('admin', 'directeur', 'secretaire');
  const canConfig = can('admin', 'directeur');
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  let uid = 0;
  const field = (label, input) => { const id = 'att' + (++uid); input.id = id; return h('div', {}, h('label', { for: id }, tr(label)), input); };
  const select = (label, options, value, onChange) => {
    const s = h('select', { 'aria-label': tr(label) }, ...options.map(([v, l, disabled]) => h('option', { value: v, disabled }, l)));
    s.value = String(value);
    if (onChange) s.addEventListener('change', () => onChange(s.value));
    return s;
  };
  const dateInput = (label, value, onChange, max) => {
    const i = h('input', { type: 'date', value, max, 'aria-label': tr(label), title: tr(label) });
    i.addEventListener('change', () => onChange(i.value));
    return i;
  };
  const justifPill = (key) => pill(tr(JUSTIF[key][0]), JUSTIF[key][1]);
  const justifSelect = (value, onChange) => select('Justification', Object.entries(JUSTIF).map(([k, [l]]) => [k, tr(l)]), value, onChange);
  const fileInput = () => h('input', { type: 'file', accept: 'application/pdf,image/png,image/jpeg', 'aria-label': tr('Justificatif') });
  const checkbox = (label, checked) => { const box = h('input', { type: 'checkbox', checked: checked ? true : null }); return { box, node: h('label', { class: 'tt2-check' }, box, tr(label)) }; };
  async function upload(attendanceId, file, medical) {
    const res = await fetch(`/api/attendance/${attendanceId}/documents?name=${encodeURIComponent(file.name)}&medical=${medical ? 1 : 0}`, { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `Erreur ${res.status}`);
  }
  const courseLabel = (r) => (r.period === 0 ? tr('Journée') : r.period === 21 ? tr('Matin') : r.period === 22 ? tr('Après-midi')
    : r.period >= COURSE ? `${r.subject || tr('Cours')} · ${r.start_time || hhmm(r.period - COURSE)}` : `${tr('Séance')} ${r.period}`);
  const duration = (r) => (r.kind === 'retard' ? `${r.minutes || 0} min` : r.start_time && r.end_time ? `${toMin(r.end_time) - toMin(r.start_time)} min`
    : r.period === 0 ? tr('Journée') : r.period === 21 || r.period === 22 ? tr('Demi-journée') : tr('1 séance'));

  const head = ui.head(tr('Absences et retards'), '', canConfig ? ui.button('Settings2', tr('Réglages'), () => run(openSettings)) : '');
  const holder = h('div', {}, ui.loading());
  root.append(head, holder);
  let classes, years, cfg;
  try { [classes, years, cfg] = await Promise.all([api('/classes?limit=5000'), api('/years'), api('/attendance/config')]); }
  catch (e) { holder.replaceChildren(ui.failure(e.message)); return; }
  const year = years.find((y) => y.current) || years[0];
  const currentClasses = classes.filter((c) => !c.archived && (!year || c.year_id === year.id));
  const classOptions = (list) => list.map((c) => [c.id, c.name]);
  const S = { classId: String(currentClasses[0]?.id || ''), date: localToday(), period: 0, auto: true };
  const H = { q: '', classId: '', kind: '', justification: '', from: year?.start_date || '', to: '', sort: 'date', dir: 'desc', offset: 0 };
  const T = { from: year?.start_date || '', to: '', classId: '', group: 'month', day: '' };

  const body = h('div', { class: 'st-gap' });
  const views = { appel: rollView, historique: historyView, statistiques: statsView };
  let current = views[arg] ? arg : 'appel';
  let tabBar;
  function show(key) {
    current = key;
    history.replaceState(null, '', '#attendance/' + key);
    const box = h('div');
    body.replaceChildren(box);
    views[key](box);
  }
  const drawTabs = () => ui.tabs([['appel', tr('Faire l’appel')], ['historique', tr('Historique des absences')], ['statistiques', tr('Statistiques')]], current, show);
  tabBar = drawTabs();
  holder.replaceChildren(tabBar, body);
  show(current);

  /* ================= Faire l'appel ================= */
  function rollView(view) {
    if (!currentClasses.length) { view.append(ui.panel(ui.empty(tr('Aucune classe'), '', 'ClipboardCheck'))); return; }
    const filters = h('div', { class: 'st-filters' });
    const notes = h('div');
    const kpis = h('div');
    const box = h('div', { class: 'st-table-wrap' });
    const actions = h('div', { class: 'st-filters' });
    view.append(kpis, ui.panel(filters, notes, actions, box));
    let seq = 0;

    async function load() {
      const mine = ++seq;
      box.replaceChildren(ui.loading()); actions.replaceChildren(); kpis.replaceChildren(); notes.replaceChildren();
      let data;
      try { data = await api(`/attendance/session?class_id=${S.classId}&date=${S.date}&period=${S.period}`); }
      catch (e) { if (mine === seq) box.replaceChildren(ui.failure(e.message, load)); return; }
      if (mine !== seq || !view.isConnected) return;
      // à l'ouverture, on affiche directement l'appel déjà enregistré ce jour-là
      if (S.auto) { S.auto = false; if (!data.roll && data.rolls.length) { S.period = data.rolls[0].period; return load(); } }
      const mode = modeOf(S.period);
      let options = [];
      if (mode === 'demi') options = [[21, tr('Matin')], [22, tr('Après-midi')]];
      else if (mode === 'cours') {
        options = data.courses.map((c) => [c.period, `${c.start_time}–${c.end_time} · ${c.subject}${c.cancelled ? ` (${tr('Annulé')})` : ''}`, c.cancelled && !data.rolls.some((r) => r.period === c.period)]);
        for (const r of data.rolls) if (modeOf(r.period) === 'cours' && !options.some((o) => o[0] === r.period)) options.push([r.period, r.period >= COURSE ? hhmm(r.period - COURSE) : `${tr('Séance')} ${r.period}`]);
        // sans emploi du temps : séances numérotées
        if (!options.length && !can('enseignant')) options = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, `${tr('Séance')} ${n}`]);
        const usable = options.filter((o) => !o[2]);
        if (usable.length && !usable.some((o) => o[0] === S.period)) { S.period = usable[0][0]; return load(); }
      }
      drawFilters(mode, options);
      if (mode === 'cours' && !options.some((o) => o[0] === S.period)) { box.replaceChildren(ui.empty(tr('Aucun cours à cette date'), '', 'CalendarRange')); return; }
      drawSheet(data);
    }

    function drawFilters(mode, options) {
      const sub = options.length ? select('Séance', options, S.period, (v) => { S.period = Number(v); load(); }) : '';
      if (sub) sub.style.maxWidth = '280px';
      filters.replaceChildren(
        select('Classe', classOptions(currentClasses), S.classId, (v) => { S.classId = v; S.period = 0; S.auto = true; load(); }),
        dateInput('Date', S.date, (v) => { if (v) { S.date = v; S.period = 0; S.auto = true; load(); } }, localToday()),
        select('Type d’appel', [['jour', tr('Journée')], ['demi', tr('Demi-journée')], ['cours', tr('Cours')]], mode, (v) => { S.period = v === 'jour' ? 0 : v === 'demi' ? 21 : COURSE; load(); }),
        sub);
    }

    function drawSheet(data) {
      const readOnly = !!(data.denied || data.conflict);
      const rows = data.students.map((s) => ({ ...s, file: null, medical: false }));
      const messages = [];
      if (data.holiday != null) messages.push(`${tr('Vacances : exclu des statistiques.')} ${data.holiday}`);
      else if (!data.working) messages.push(tr('Jour non travaillé : exclu des statistiques.'));
      if (data.conflict) messages.push(tr('Un appel d’un autre type existe déjà à cette date.'));
      if (data.denied) messages.push(tr(data.denied));
      if (data.roll) messages.push([tr('Appel enregistré'), data.roll.recorded_by_name, data.roll.recorded_at ? new Date(data.roll.recorded_at.replace(' ', 'T') + 'Z').toLocaleString('fr-FR') : ''].filter(Boolean).join(' · '));
      notes.replaceChildren(...messages.map((m) => h('div', { class: 'st-note' }, m)));

      const metrics = () => {
        const n = (v) => rows.filter((r) => r.status === v).length;
        kpis.replaceChildren(ui.metrics(ui.metric('Check', tr('Présents'), n('present')), ui.metric('X', tr('Absents'), n('absence')),
          ui.metric('Clock3', tr('Retards'), n('retard')), ui.metric('CircleAlert', tr('Non renseignés'), n(''))));
      };
      if (!rows.length) { box.replaceChildren(ui.empty(tr('Aucun élève dans cette classe'), '', 'Users')); return; }

      const lines = rows.map((r) => {
        const seg = h('div', { class: 'st-seg', role: 'group', 'aria-label': `${tr('Statut')} · ${r.last_name} ${r.first_name}` });
        const extra = h('div', { class: 'st-att-extra' });
        const node = h('tr', {}, h('td', {}, h('div', {}, `${r.last_name} ${r.first_name}`),
          r.alert >= data.threshold ? h('small', { class: 'st-muted' }, `⚠ ${r.alert} ${tr('absences non justifiées récentes')}`) : ''),
        h('td', {}, seg), h('td', {}, extra));
        const draw = () => {
          seg.replaceChildren(...Object.entries(STATUS).map(([key, label]) => h('button', { type: 'button', 'aria-pressed': String(r.status === key), disabled: readOnly,
            onclick: () => { r.status = r.status === key ? '' : key; node.classList.remove('st-missing'); draw(); metrics(); } }, tr(label))));
          extra.replaceChildren();
          if (r.status !== 'absence' && r.status !== 'retard') return;
          if (r.status === 'retard') {
            const min = h('input', { type: 'number', min: '1', max: '600', value: r.minutes ?? '', placeholder: 'min', disabled: readOnly, 'aria-label': tr('Minutes') });
            min.addEventListener('input', () => { r.minutes = min.value; });
            extra.append(min);
          }
          const reason = h('input', { class: 'st-wide-input', value: r.reason || '', placeholder: tr('Motif'), maxlength: '200', disabled: readOnly, 'aria-label': tr('Motif') });
          reason.addEventListener('input', () => { r.reason = reason.value; });
          const justification = justifSelect(r.justification, (v) => { r.justification = v; });
          justification.disabled = readOnly;
          extra.append(reason, justification);
          if (privileged && !readOnly) {
            const pick = fileInput(); pick.hidden = true;
            const name = h('small', { class: 'st-muted' }, r.file?.name || (r.documents ? `${r.documents} ${tr('Documents')}` : ''));
            const medical = checkbox('Certificat médical', r.medical);
            medical.node.hidden = !r.file;
            medical.box.addEventListener('change', () => { r.medical = medical.box.checked; });
            pick.addEventListener('change', () => { r.file = pick.files[0] || null; name.textContent = r.file?.name || ''; medical.node.hidden = !r.file; });
            extra.append(pick, ui.iconButton('Upload', tr('Joindre un document'), () => pick.click()), name, medical.node);
          }
        };
        draw();
        return { r, node, draw };
      });
      metrics();
      box.replaceChildren(ui.table([tr('Élève'), tr('Statut'), tr('Détails')], lines.map((l) => l.node)));
      if (readOnly) return;

      const allPresent = ui.button('Check', tr('Marquer tous présents'), () => { for (const l of lines) { l.r.status = 'present'; l.node.classList.remove('st-missing'); l.draw(); } metrics(); });
      const save = ui.button('ClipboardCheck', tr('Enregistrer l’appel'), async () => {
        const missing = lines.filter((l) => !l.r.status);
        if (missing.length) { missing.forEach((l) => l.node.classList.add('st-missing')); toast(`${missing.length} ${tr('élèves non renseignés')}`, true); return; }
        if (rows.some((r) => r.status === 'retard' && !(Number(r.minutes) > 0))) { toast(tr('Indiquez les minutes de retard'), true); return; }
        save.disabled = true;
        try {
          const records = rows.filter((r) => r.status !== 'present').map((r) => ({ student_id: r.id, kind: r.status, minutes: r.minutes, justification: r.justification, reason: r.reason || '' }));
          const res = await api('/attendance/bulk', { method: 'POST', body: { class_id: Number(S.classId), date: S.date, period: S.period, records } });
          toast(tr('Appel enregistré'));
          for (const r of rows) if (r.file && res.ids[r.id]) await run(() => upload(res.ids[r.id], r.file, r.medical));
          if (res.notified) toast(`${res.notified} ${tr(cfg.live ? 'message(s) en cours d’envoi aux parents' : 'message(s) en file d’attente (Messagerie)')}`);
          await load();
        } catch (e) { toast(e.message, true); save.disabled = false; }
      }, 'primary');
      actions.replaceChildren(h('span', { class: 'st-spacer' }), allPresent, save);
    }
    drawFilters(modeOf(S.period), []);
    load();
  }

  /* ================= Historique ================= */
  function historyView(view) {
    const box = h('div', { class: 'st-table-wrap' });
    const foot = h('div');
    let seq = 0, timer;
    const reload = () => { H.offset = 0; load(); };
    const search = h('input', { type: 'search', placeholder: tr('Rechercher un élève'), 'aria-label': tr('Rechercher un élève'), value: H.q });
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { H.q = search.value; reload(); }, 250); });
    const filters = h('div', { class: 'st-filters' }, ui.search(search),
      select('Classe', [['', tr('Toutes les classes')], ...classOptions(classes)], H.classId, (v) => { H.classId = v; reload(); }),
      select('Statut', [['', tr('Tous les statuts')], ['absence', tr('Absent')], ['retard', tr('En retard')]], H.kind, (v) => { H.kind = v; reload(); }),
      select('Justification', [['', tr('Toutes les justifications')], ...Object.entries(JUSTIF).map(([k, [l]]) => [k, tr(l)])], H.justification, (v) => { H.justification = v; reload(); }),
      dateInput('Du', H.from, (v) => { H.from = v; reload(); }), dateInput('Au', H.to, (v) => { H.to = v; reload(); }),
      h('span', { class: 'st-spacer' }),
      ui.button('FileSpreadsheet', 'Excel', () => run(exportExcel)), ui.button('Printer', tr('Imprimer / PDF'), () => run(print)));
    view.append(ui.panel(filters, box, foot));

    const query = (limit, offset) => new URLSearchParams({ class_id: H.classId, kind: H.kind, justification: H.justification, from: H.from, to: H.to, q: H.q, sort: H.sort, dir: H.dir, limit, offset });
    const COLS = [['student', 'Élève'], ['class', 'Classe'], ['date', 'Date'], [null, 'Cours'], ['status', 'Statut'], [null, 'Durée'], ['justification', 'Justification'], ['recorder', 'Saisi par']];
    const cells = (r) => [`${r.last_name} ${r.first_name}`, r.class_name || '—', fdate(r.date), courseLabel(r), tr(STATUS[r.kind]), duration(r), tr(JUSTIF[r.justification][0]), r.recorded_by_name || '—'];
    const header = () => COLS.map(([, label]) => tr(label));

    async function load() {
      const mine = ++seq;
      box.replaceChildren(ui.loading());
      try {
        const list = await api(`/attendance/history?${query(PAGE_SIZE, H.offset)}`);
        if (mine !== seq) return;
        const total = list.total ?? list.length;
        if (!list.length) { box.replaceChildren(ui.empty(tr('Aucune absence ni retard'), '', 'ClipboardCheck')); foot.replaceChildren(); return; }
        const heads = COLS.map(([key, label]) => (key ? h('button', { class: 'st-sort', type: 'button', onclick: () => { H.dir = H.sort === key && H.dir === 'asc' ? 'desc' : 'asc'; H.sort = key; reload(); } },
          `${tr(label)}${H.sort === key ? (H.dir === 'asc' ? ' ↑' : ' ↓') : ''}`) : tr(label)));
        box.replaceChildren(ui.table([...heads, ''], list.map((r) => {
          const values = cells(r);
          values[6] = h('span', {}, justifPill(r.justification), r.documents ? h('span', { class: 'st-muted', title: tr('Documents') }, ' ', icon('FileText'), String(r.documents)) : '');
          return h('tr', {}, ...values.map((v) => h('td', {}, v)), h('td', {}, h('div', { class: 'st-row-actions' }, ui.more(tr('Plus d’actions'), () => [
            { icon: 'Eye', label: tr('Consulter'), run: () => consult(r) },
            r.editable ? { icon: 'Pencil', label: tr('Modifier'), run: () => edit(r) } : null,
            r.editable ? { icon: 'ShieldCheck', label: tr('Justifier'), run: () => justify(r) } : null,
            privileged ? { icon: 'Upload', label: tr('Joindre un document'), run: () => attach(r) } : null,
            privileged ? { icon: 'Users', label: tr('Consulter le dossier élève'), run: () => { location.hash = '#students/@' + r.student_id; } } : null,
          ]))));
        })));
        foot.replaceChildren(ui.pagination({ total, offset: H.offset, size: PAGE_SIZE, go: (o) => { H.offset = o; load(); } }));
      } catch (e) { if (mine === seq) { box.replaceChildren(ui.failure(e.message, load)); foot.replaceChildren(); } }
    }

    const title = (r) => `${r.last_name} ${r.first_name} · ${fdate(r.date)}`;
    const describe = (x) => (x ? [tr(STATUS[x.kind]), x.kind === 'retard' ? `${x.minutes || 0} min` : '', tr(JUSTIF[x.justification]?.[0] || ''), x.reason].filter(Boolean).join(' · ') : '—');
    async function consult(r) {
      const detail = await api(`/attendance/${r.id}`);
      const info = h('table', { class: 'st-mini' }, h('tbody', {}, ...cells(r).map((v, i) => h('tr', {}, h('th', {}, header()[i]), h('td', {}, v))), h('tr', {}, h('th', {}, tr('Motif')), h('td', {}, r.reason || '—'))));
      const docs = h('div');
      if (privileged) {
        docs.append(h('h4', {}, tr('Documents')), ...(detail.documents.length ? detail.documents.map((d) => {
          const row = h('div', { class: 'st-link-row' }, h('div', {}, h('a', { class: 'ui-link', href: `/api/attendance/documents/${d.id}`, download: d.name }, icon('Download'), d.name),
            h('small', {}, [d.medical ? tr('Certificat médical') : '', `${Math.ceil(d.size / 1024)} Ko`, d.uploaded_by].filter(Boolean).join(' · '))),
          ui.iconButton('Trash2', tr('Supprimer'), async () => {
            if (!await ui.ask(`${tr('Supprimer ce document ?')} ${d.name}`, { title: tr('Supprimer'), confirmLabel: tr('Supprimer'), danger: true })) return;
            await run(async () => { await api(`/attendance/documents/${d.id}`, { method: 'DELETE' }); row.remove(); load(); });
          }));
          return row;
        }) : [h('p', { class: 'st-muted' }, tr('Aucun document'))]));
      }
      const log = detail.history.length
        ? h('table', { class: 'st-mini' }, h('thead', {}, h('tr', {}, ...['Date', 'Utilisateur', 'Avant', 'Après'].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...detail.history.map((x) => h('tr', {}, h('td', {}, new Date(x.at.replace(' ', 'T') + 'Z').toLocaleString('fr-FR')), h('td', {}, x.user || '—'), h('td', {}, describe(x.before)), h('td', {}, describe(x.after))))))
        : h('p', { class: 'st-muted' }, tr('Aucune modification enregistrée'));
      ui.form({ title: title(r), nodes: [info, docs, h('h4', {}, tr('Historique des modifications')), log], drawer: true });
    }
    const saved = () => { toast(tr('Enregistré')); load(); };
    function edit(r) {
      const min = h('input', { type: 'number', min: '1', max: '600', value: r.minutes ?? '' });
      const minField = field('Minutes', min);
      const kind = select('Statut', [['absence', tr('Absent')], ['retard', tr('En retard')]], r.kind, (v) => { minField.hidden = v !== 'retard'; });
      minField.hidden = r.kind !== 'retard';
      const reason = h('input', { value: r.reason || '', maxlength: '200' });
      ui.form({ title: title(r), nodes: [field('Statut', kind), minField, field('Motif', reason)], onSave: async () => {
        if (kind.value === 'retard' && !(Number(min.value) > 0)) throw new Error(tr('Indiquez les minutes de retard'));
        await api(`/attendance/${r.id}`, { method: 'PUT', body: { kind: kind.value, minutes: min.value, reason: reason.value } }); saved();
      } });
    }
    function justify(r) {
      const status = justifSelect(r.justification);
      const reason = h('input', { value: r.reason || '', maxlength: '200' });
      ui.form({ title: title(r), nodes: [field('Justification', status), field('Motif', reason)], onSave: async () => { await api(`/attendance/${r.id}`, { method: 'PUT', body: { justification: status.value, reason: reason.value } }); saved(); } });
    }
    function attach(r) {
      const file = fileInput();
      const medical = checkbox('Certificat médical');
      ui.form({ title: title(r), nodes: [field('Fichier PDF, PNG ou JPEG (4 Mo maximum)', file), medical.node], onSave: async () => {
        if (!file.files[0]) throw new Error(tr('Choisissez un fichier'));
        await upload(r.id, file.files[0], medical.box.checked); saved();
      } });
    }

    async function everything() {
      const all = [];
      for (;;) {
        const part = await api(`/attendance/history?${query(5000, all.length)}`);
        all.push(...part);
        if (!part.length || all.length >= (part.total ?? 0)) return all;
      }
    }
    async function exportExcel() {
      const all = await everything();
      exportWorkbook([[...header(), tr('Motif')], ...all.map((r) => [...cells(r), r.reason || ''])], tr('Absences'), lang() === 'ar', `absences-${localToday()}.xlsx`);
    }
    async function print() {
      const all = await everything();
      const period = [H.from && `${tr('Du')} ${fdate(H.from)}`, H.to && `${tr('Au')} ${fdate(H.to)}`].filter(Boolean).join(' ');
      ui.printSheet(h('div', {}, h('h1', {}, tr('Historique des absences')), h('p', {}, period), ui.table(header(), all.map((r) => h('tr', {}, ...cells(r).map((v) => h('td', {}, v)))))));
    }
    load();
  }

  /* ================= Statistiques ================= */
  function statsView(view) {
    const out = h('div', { class: 'st-gap' });
    let seq = 0;
    view.append(ui.panel(h('div', { class: 'st-filters' },
      select('Classe', [['', tr('Toutes les classes')], ...classOptions(currentClasses)], T.classId, (v) => { T.classId = v; load(); }),
      dateInput('Du', T.from, (v) => { T.from = v; load(); }), dateInput('Au', T.to, (v) => { T.to = v; load(); }),
      select('Évolution', [['day', tr('Par jour')], ['week', tr('Par semaine')], ['month', tr('Par mois')]], T.group, (v) => { T.group = v; load(); }))), out);

    const percent = (v) => (v == null ? '—' : `${(v * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`);
    const block = (title, heads, rows, emptyText, ...extra) => ui.panel(ui.bar(tr(title), ...extra), rows.length ? ui.table(heads.map(tr), rows) : ui.empty(tr(emptyText), '', 'ClipboardCheck'));
    const line = (...values) => h('tr', {}, ...values.map((v) => h('td', {}, v)));

    async function load() {
      const mine = ++seq;
      out.replaceChildren(ui.loading());
      let d;
      try { d = await api(`/attendance/stats?${new URLSearchParams({ class_id: T.classId, from: T.from, to: T.to, group: T.group, day: T.day })}`); }
      catch (e) { if (mine === seq) out.replaceChildren(ui.failure(e.message, load)); return; }
      if (mine !== seq) return;
      const label = (key) => (d.group === 'month' ? key.split('-').reverse().join('/') : d.group === 'week' ? `${tr('Semaine du')} ${fdate(key)}` : fdate(key));
      const bar = (rate) => (rate == null ? '—' : h('div', {}, percent(rate), h('div', { class: 'st-bar' }, h('i', { style: `width:${Math.round(rate * 100)}%` }))));
      const day = dateInput('Date', d.day, (v) => { T.day = v; load(); }, localToday());
      out.replaceChildren(
        ui.metrics(ui.metric('ClipboardCheck', tr('Taux de présence'), percent(d.rate)), ui.metric('X', tr('Absences'), d.absences),
          ui.metric('ShieldCheck', tr('Absences justifiées'), d.justifiee), ui.metric('CircleAlert', tr('Non justifiées'), d.non_justifiee),
          ui.metric('Clock3', tr('En attente'), d.attente), ui.metric('Clock3', tr('Retards'), d.delays)),
        h('p', { class: 'st-muted' }, `${tr('Jours non travaillés et vacances exclus. Une absence = un élève et un jour. Taux calculé sur les appels enregistrés :')} ${d.rolls}`),
        block('Évolution', ['Période', 'Présence', 'Absences', 'Retards'], d.series.map((x) => line(label(x.key), bar(x.rate), x.absences, x.delays)), 'Aucune donnée pour cette période'),
        h('div', { class: 'st-two' },
          block('Classes les plus concernées', ['Classe', 'Présence', 'Absences', 'Retards'], d.classes.map((x) => line(x.name || '—', percent(x.rate), x.absences, x.delays)), 'Aucune donnée pour cette période'),
          block('Élèves les plus concernés', ['Élève', 'Classe', 'Absences', 'Retards'], d.students.map((x) => line(x.name, x.class_name || '—', x.absences, x.delays)), 'Aucune donnée pour cette période')),
        h('div', { class: 'st-two' },
          block('Alertes d’absences répétées', ['Élève', 'Classe', 'Jours'], d.alerts.map((x) => line(x.name, x.class_name || '—', x.days)), 'Aucune alerte',
            h('span', { class: 'st-muted' }, `≥ ${d.threshold} / ${d.window_days} ${tr('Jours')}`)),
          block('Appels non effectués', ['Classe', 'Séances saisies', ''], d.missing.map((x) => line(x.name, `${x.done} / ${x.total}`,
            ui.button('ClipboardCheck', tr('Faire l’appel'), () => {
              Object.assign(S, { classId: String(x.class_id), date: d.day, period: 0, auto: true });
              current = 'appel'; const next = drawTabs(); tabBar.replaceWith(next); tabBar = next; show('appel');
            }, 'sm'))), d.day_working ? 'Tous les appels sont effectués' : 'Jour non travaillé : exclu des statistiques.', day)));
    }
    load();
  }

  /* ================= Réglages ================= */
  async function openSettings() {
    cfg = await api('/attendance/config');
    const sms = checkbox('SMS', cfg.channels.includes('sms'));
    const whatsapp = checkbox('WhatsApp', cfg.channels.includes('whatsapp'));
    const threshold = h('input', { type: 'number', min: '1', max: '100', value: cfg.threshold });
    const windowDays = h('input', { type: 'number', min: '1', max: '366', value: cfg.window_days });
    const list = h('div');
    const holidays = [];
    const addHoliday = (x = {}) => {
      const entry = { start: h('input', { type: 'date', value: x.start || '', 'aria-label': tr('Début'), style: 'width:140px' }), end: h('input', { type: 'date', value: x.end || '', 'aria-label': tr('Fin'), style: 'width:140px' }),
        label: h('input', { type: 'text', value: x.label || '', placeholder: tr('Libellé'), 'aria-label': tr('Libellé'), maxlength: '60' }) };
      const row = h('div', { class: 'st-assign-row' }, entry.start, entry.end, entry.label, ui.iconButton('X', tr('Supprimer'), () => { row.remove(); holidays.splice(holidays.indexOf(entry), 1); }));
      holidays.push(entry); list.append(row);
    };
    cfg.holidays.forEach(addHoliday);
    ui.form({ title: `${tr('Réglages')} · ${tr('Absences et retards')}`, drawer: true, nodes: [
      h('h4', {}, tr('Notification automatique des parents')), h('div', {}, sms.node, whatsapp.node),
      cfg.live ? '' : h('p', { class: 'st-muted' }, tr('Aucun fournisseur d’envoi n’est configuré : les messages restent en file d’attente dans Messagerie.')),
      field('Seuil d’alerte (jours d’absence non justifiée)', threshold), field('Sur les derniers (jours)', windowDays),
      h('h4', {}, tr('Vacances et jours fériés')), list, ui.button('Plus', tr('Ajouter une période'), () => addHoliday(), 'sm')],
    onSave: async () => {
      cfg = await api('/attendance/config', { method: 'PUT', body: { channels: [sms.box.checked && 'sms', whatsapp.box.checked && 'whatsapp'].filter(Boolean), threshold: Number(threshold.value), window_days: Number(windowDays.value),
        holidays: holidays.map((x) => ({ start: x.start.value, end: x.end.value, label: x.label.value })) } });
      toast(tr('Enregistré')); show(current);
    } });
  }
}
