/* Module Emploi du temps : calendrier hebdomadaire / journalier par classe, enseignant ou salle, avec glisser-déposer,
   redimensionnement, exceptions par date (annulation, remplacement), configuration, génération et publication. */
import { exportWorkbook } from './workbook.js';

const AR = {
  'Emploi du temps': 'استعمال الزمن', 'Aujourd’hui': 'اليوم', 'Semaine': 'أسبوع', 'Jour': 'يوم', 'Classe': 'القسم', 'Enseignant': 'الأستاذ', 'Salle': 'القاعة', 'Ajouter un cours': 'إضافة حصة', 'Modifier le cours': 'تعديل الحصة',
  'Lundi': 'الاثنين', 'Mardi': 'الثلاثاء', 'Mercredi': 'الأربعاء', 'Jeudi': 'الخميس', 'Vendredi': 'الجمعة', 'Samedi': 'السبت', 'Matière': 'المادة', 'Début': 'البداية', 'Fin': 'النهاية', 'Récurrence': 'التكرار',
  'Chaque semaine': 'كل أسبوع', 'Planifié': 'مبرمج', 'Annulé': 'ملغى', 'Remplacé': 'معوَّض', 'Brouillon': 'مسودة', 'Publié': 'منشور', 'Archivé': 'مؤرشف', 'Consulter': 'عرض', 'Modifier': 'تعديل', 'Déplacer': 'نقل',
  'Dupliquer': 'نسخ', 'Remplacer l’enseignant': 'تعويض الأستاذ', 'Annuler ce cours': 'إلغاء هذه الحصة', 'Supprimer': 'حذف', 'Plus d’actions': 'المزيد من الإجراءات', 'Annuler': 'إلغاء', 'Enregistrer': 'حفظ', 'Fermer': 'إغلاق',
  'Confirmer': 'تأكيد', 'Année scolaire': 'السنة الدراسية', 'Cycle': 'السلك', 'Niveau': 'المستوى', 'Tous les cycles': 'كل الأسلاك', 'Tous les niveaux': 'كل المستويات', 'Pause': 'استراحة', 'Récréation': 'فسحة', 'Cours': 'حصة',
  'Configuration': 'التكوين', 'Jours travaillés': 'أيام العمل', 'Créneaux horaires': 'الفترات الزمنية', 'Horaires du Ramadan': 'توقيت رمضان', 'Salles': 'القاعات', 'Disponibilités des enseignants': 'توفر الأساتذة',
  'Génération automatique': 'التوليد التلقائي', 'Dupliquer l’emploi du temps': 'نسخ استعمال الزمن', 'Publier': 'نشر', 'Repasser en brouillon': 'إرجاع إلى مسودة', 'Archiver': 'أرشفة', 'Historique des publications': 'سجل النشر',
  'Exporter en Excel': 'تصدير Excel', 'Imprimer / PDF': 'طباعة / PDF', 'Heures planifiées': 'الساعات المبرمجة', 'Heures requises': 'الساعات المطلوبة', 'Restantes': 'المتبقية', 'Non planifiée': 'غير مبرمجة', 'Complet': 'مكتمل',
  'Incomplet': 'ناقص', 'Dépassement': 'تجاوز', 'Aucun cours planifié': 'لا توجد حصص مبرمجة', 'Aucune classe': 'لا توجد أقسام', 'Jour non travaillé': 'يوم غير مشتغل', 'Date': 'التاريخ', 'Motif': 'السبب', 'Rétablir': 'استرجاع',
  'Chargement…': 'جارٍ التحميل…', 'Enseignant remplaçant': 'الأستاذ البديل', 'Conflits': 'التعارضات', 'Jour d’indisponibilité': 'يوم عدم التوفر', 'Retirer': 'إزالة', 'Ajouter': 'إضافة', 'Type': 'النوع', 'Libellé': 'التسمية',
};

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const PX = 0.95; // pixels par minute
const SNAP = 5;
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
const pad = (n) => String(n).padStart(2, '0');
const toMin = (t) => Number(String(t).slice(0, 2)) * 60 + Number(String(t).slice(3, 5));
const toTime = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const isoDow = (d) => ((d.getDay() + 6) % 7) + 1;
const snap = (m) => Math.round(m / SNAP) * SNAP;
const hoursText = (min) => `${(min / 60).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} h`;

export async function renderTimetable(root, arg, ctx) {
  const { h, api, can, fdate, pill, toast, lang, ui } = ctx;
  const { icon, norm } = ui;
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const canWrite = can('admin', 'directeur', 'secretaire');
  const optionList = (select, items, empty) => { select.replaceChildren(...(empty != null ? [h('option', { value: '' }, empty)] : []), ...items.map(([v, l]) => h('option', { value: v }, l))); };
  let uid = 0;
  const field = (label, input, required) => { const id = 'ttf' + (++uid); input.id = id; return h('div', {}, h('label', { for: id }, tr(label), required ? h('i', {}, ' *') : ''), input); };

  const loading = ui.loading(); root.append(loading);
  let classes = [], levels = [], years = [], teachers = [], subjects = [], rows = [], config = {}, states = [], exceptions = [], unav = [];
  const classById = new Map(), levelById = new Map(), teacherById = new Map(), subjectById = new Map(), stateById = new Map();
  const S = { view: 'class', mode: 'week', date: new Date(), year: '', cycle: '', level: '', classId: '', teacherId: '', room: '' };
  const range = () => (S.mode === 'week' ? [mondayOf(S.date), addDays(mondayOf(S.date), 6)] : [S.date, S.date]);
  async function loadRows() {
    const [a, b] = range();
    [rows, states, exceptions] = await Promise.all([api('/timetable-view'), api('/timetable/state'), api(`/timetable/exceptions?from=${isoDate(a)}&to=${isoDate(b)}`)]);
    stateById.clear(); states.forEach((s) => stateById.set(s.class_id, s));
  }
  try {
    [classes, levels, years, teachers, subjects, config] = await Promise.all([api('/classes?limit=5000'), api('/levels'), api('/years'), api('/teachers'), api('/subjects?limit=5000'), api('/timetable/config')]);
    if (canWrite) unav = await api('/timetable/unavailability');
    await loadRows();
  } catch (e) { loading.replaceWith(ui.failure(e.message)); return; }
  loading.remove();
  levels.sort((a, b) => a.position - b.position);
  classes.forEach((c) => classById.set(c.id, c)); levels.forEach((l) => levelById.set(l.id, l)); teachers.forEach((t) => teacherById.set(t.id, t)); subjects.forEach((s) => subjectById.set(s.id, s));
  const tName = (id) => { const t = teacherById.get(id); return t ? `${t.last_name} ${t.first_name}` : ''; };
  const current = years.find((y) => y.current) || years[0];
  const startClass = arg ? classById.get(Number(arg)) : null;
  S.year = String(startClass?.year_id || current?.id || '');
  const classesFiltered = () => classes.filter((c) => (!S.year || String(c.year_id) === S.year) && (!S.cycle || levelById.get(c.level_id)?.cycle === S.cycle) && (!S.level || String(c.level_id) === S.level) && (!c.archived || String(c.id) === S.classId))
    .sort((a, b) => (levelById.get(a.level_id)?.position ?? 0) - (levelById.get(b.level_id)?.position ?? 0) || collator.compare(a.name, b.name));
  S.classId = String(startClass?.id || classesFiltered()[0]?.id || '');
  const roomList = () => [...new Set([...(config.rooms || []), ...classes.map((c) => c.room), ...rows.map((r) => r.room)].filter(Boolean))].sort(collator.compare);
  S.teacherId = String(teachers.find((t) => t.active !== 0)?.id || '');
  S.room = roomList()[0] || '';
  const workDays = () => (config.days?.length ? config.days : [...new Set([1, 2, 3, 4, 5, ...(rows.some((r) => r.day === 6) ? [6] : [])])]).sort();
  const ramadanOn = (iso) => !!(config.ramadan?.enabled && iso >= config.ramadan.start_date && iso <= config.ramadan.end_date);
  const slotsFor = (iso) => (ramadanOn(iso) ? config.ramadan.slots : config.slots) || [];
  function shown(r, iso) {
    if (ramadanOn(iso)) {
      const normal = (config.slots || []).filter((s) => s.type === 'cours'), ram = config.ramadan.slots.filter((s) => s.type === 'cours');
      const i = normal.findIndex((s) => s.start === r.start_time && s.end === r.end_time);
      if (i >= 0 && ram[i]) return [toMin(ram[i].start), toMin(ram[i].end)];
    }
    return [toMin(r.start_time), toMin(r.end_time)];
  }
  const exceptionOf = (r, iso) => exceptions.find((e) => e.timetable_id === r.id && e.date === iso);
  const visibleRows = () => rows.filter((r) => (S.view === 'class' ? String(r.class_id) === S.classId : S.view === 'teacher' ? String(r.teacher_id) === S.teacherId : (r.room || '') === S.room));
  const overlap = (a, b) => a.day === b.day && a.start_time < b.end_time && a.end_time > b.start_time;
  function conflictIds() {
    const bad = new Set();
    const list = visibleRows();
    for (const r of list) for (const o of rows) {
      if (o.id === r.id || !overlap(r, o)) continue;
      if (o.class_id === r.class_id || (r.teacher_id && o.teacher_id === r.teacher_id) || (r.room && o.room === r.room && o.class_id !== r.class_id)) { bad.add(r.id); bad.add(o.id); }
    }
    return bad;
  }
  const viewTitle = () => (S.view === 'class' ? classById.get(Number(S.classId))?.name : S.view === 'teacher' ? tName(Number(S.teacherId)) : S.room) || '';
  async function refresh() { await loadRows(); drawAll(); }
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };

  /* ---------- en-tête, filtres ---------- */
  const head = ui.head(tr('Emploi du temps'), '');
  const filterBar = h('div', { class: 'st-filters' });
  const board = h('div', { class: 'st-table-wrap' });
  const side = h('div', { class: 'st-gap' });
  const banner = h('div');
  const dateLabel = h('b', { class: 'st-title' });
  const hoursCache = new Map();

  function menuGlobal() {
    const st = S.view === 'class' ? stateById.get(Number(S.classId))?.status || 'brouillon' : null;
    const items = [];
    if (canWrite) {
      items.push({ icon: 'Settings2', label: tr('Configuration'), run: openConfig }, { icon: 'UserCheck', label: tr('Disponibilités des enseignants'), run: openUnavailability }, '-');
      if (S.view === 'class' && S.classId) items.push({ icon: 'Sun', label: tr('Génération automatique'), run: openGenerate }, { icon: 'Copy', label: tr('Dupliquer l’emploi du temps'), run: openDuplicate },
        st !== 'publie' ? { icon: 'Check', label: tr('Publier'), run: () => setState('publie') } : { icon: 'Undo2', label: tr('Repasser en brouillon'), run: () => setState('brouillon') },
        st !== 'archive' ? { icon: 'Archive', label: tr('Archiver'), run: () => setState('archive') } : { icon: 'ArchiveRestore', label: tr('Repasser en brouillon'), run: () => setState('brouillon') },
        { icon: 'Clock3', label: tr('Historique des publications'), run: openHistory });
      items.push('-');
    }
    items.push({ icon: 'FileSpreadsheet', label: tr('Exporter en Excel'), run: exportExcel }, { icon: 'Printer', label: tr('Imprimer / PDF'), run: printView });
    return items;
  }
  function buildFilters() {
    const mk = (get, set, items, empty, onChange) => { const s = h('select', { 'aria-label': empty || '' }); optionList(s, items, empty); s.value = get(); s.addEventListener('change', () => { set(s.value); (onChange || drawAll)(); }); return s; };
    const viewSel = mk(() => S.view, (v) => { S.view = v; }, [['class', tr('Classe')], ['teacher', tr('Enseignant')], ['room', tr('Salle')]], null, () => { buildFilters(); drawAll(); });
    const parts = [viewSel];
    if (S.view === 'class') {
      const cyc = [['prescolaire', 'Préscolaire'], ['primaire', 'Primaire'], ['college', 'Collège'], ['lycee', 'Lycée']].filter(([k]) => levels.some((l) => l.cycle === k));
      parts.push(mk(() => S.year, (v) => { S.year = v; resetClass(); }, years.map((y) => [y.id, y.label]), tr('Année scolaire'), () => { buildFilters(); drawAll(); }),
        mk(() => S.cycle, (v) => { S.cycle = v; S.level = ''; resetClass(); }, cyc.map(([k, l]) => [k, l]), tr('Tous les cycles'), () => { buildFilters(); drawAll(); }),
        mk(() => S.level, (v) => { S.level = v; resetClass(); }, levels.filter((l) => !S.cycle || l.cycle === S.cycle).map((l) => [l.id, l.name]), tr('Tous les niveaux'), () => { buildFilters(); drawAll(); }),
        mk(() => S.classId, (v) => { S.classId = v; history.replaceState(null, '', '#timetable/' + v); }, classesFiltered().map((c) => [c.id, c.name]), null));
    } else if (S.view === 'teacher') parts.push(mk(() => S.teacherId, (v) => { S.teacherId = v; }, teachers.filter((t) => t.active !== 0).map((t) => [t.id, tName(t.id)]), null));
    else parts.push(mk(() => S.room, (v) => { S.room = v; }, roomList().map((r) => [r, r]), null));
    const modeSel = h('div', { class: 'st-pager' }, ...['week', 'day'].map((m) => h('button', { class: 'page', type: 'button', 'aria-current': S.mode === m ? 'page' : null, onclick: async () => { S.mode = m; await refresh(); buildFilters(); } }, tr(m === 'week' ? 'Semaine' : 'Jour'))));
    filterBar.replaceChildren(...parts, h('span', { class: 'st-spacer' }), ui.iconButton('ChevronLeft', tr('Précédent'), () => shift(-1)), dateLabel, ui.iconButton('ChevronRight', tr('Suivant'), () => shift(1)), ui.button('', tr('Aujourd’hui'), () => { S.date = new Date(); refresh(); }, 'sm'), modeSel);
  }
  function resetClass() { S.classId = String(classesFiltered()[0]?.id || ''); }
  async function shift(n) { S.date = addDays(S.date, n * (S.mode === 'week' ? 7 : 1)); await refresh(); }

  /* ---------- calendrier ---------- */
  function drawAll() {
    const st = S.view === 'class' && S.classId ? stateById.get(Number(S.classId))?.status || 'brouillon' : null;
    head.subtitle.replaceChildren(viewTitle(), ...(st ? [' · ', pill(tr({ brouillon: 'Brouillon', publie: 'Publié', archive: 'Archivé' }[st]), { brouillon: 'warn', publie: 'ok', archive: 'mut' }[st])] : []));
    const [a, b] = range();
    dateLabel.textContent = S.mode === 'week' ? `${fdate(isoDate(a))} → ${fdate(isoDate(b))}` : `${tr(DAYS[isoDow(S.date) - 1])} ${fdate(isoDate(S.date))}`;
    drawBoard(); drawSide();
  }
  function drawBoard() {
    const list = visibleRows();
    const bad = conflictIds();
    banner.replaceChildren(bad.size ? ui.alertBox(`${tr('Conflits')} : ${bad.size}`) : '');
    const mon = mondayOf(S.date);
    const cols = S.mode === 'week' ? workDays() : workDays().filter((d) => d === isoDow(S.date));
    if (!cols.length) { board.replaceChildren(ui.empty(tr('Jour non travaillé'), '', 'CalendarDays')); return; }
    const dateOfCol = (d) => isoDate(S.mode === 'week' ? addDays(mon, d - 1) : S.date);
    let lo = 8 * 60, hi = 18 * 60; const marks = [];
    for (const d of cols) { for (const r of list.filter((x) => x.day === d)) marks.push(...shown(r, dateOfCol(d))); for (const sl of slotsFor(dateOfCol(d))) marks.push(toMin(sl.start), toMin(sl.end)); }
    if (marks.length) { lo = Math.floor(Math.min(lo, ...marks) / 60) * 60; hi = Math.ceil(Math.max(hi, ...marks) / 60) * 60; }
    const height = (hi - lo) * PX;
    const gutter = h('div', { class: 'tt2-gutter', style: `height:${height}px` }, ...Array.from({ length: (hi - lo) / 60 }, (_, i) => h('span', { style: `top:${i * 60 * PX}px` }, toTime(lo + i * 60))));
    const columns = cols.map((d) => {
      const iso = dateOfCol(d);
      const col = h('div', { class: 'tt2-col' + (ramadanOn(iso) ? ' ramadan' : ''), style: `height:${height}px`, 'data-day': d });
      for (const sl of slotsFor(iso)) {
        if (sl.type === 'cours') col.append(h('div', { class: 'tt2-slot', style: `top:${(toMin(sl.start) - lo) * PX}px;height:${(toMin(sl.end) - toMin(sl.start)) * PX}px` }));
        else col.append(h('div', { class: 'tt2-band', style: `top:${(toMin(sl.start) - lo) * PX}px;height:${(toMin(sl.end) - toMin(sl.start)) * PX}px` }, h('span', {}, sl.label || tr(sl.type === 'pause' ? 'Pause' : 'Récréation'))));
      }
      for (const r of list.filter((x) => x.day === d)) col.append(eventEl(r, iso, lo, bad.has(r.id)));
      if (canWrite) col.addEventListener('click', (e) => { if (e.target.closest('.tt2-ev')) return; const y = e.clientY - col.getBoundingClientRect().top; addAt(d, snap(lo + y / PX), iso); });
      return h('div', { class: 'tt2-day' }, h('div', { class: 'tt2-dayhead' + (iso === isoDate(new Date()) ? ' today' : '') }, tr(DAYS[d - 1]), h('small', {}, fdate(iso).slice(0, 5))), col);
    });
    const grid = h('div', { class: 'tt2', style: `grid-template-columns:48px repeat(${cols.length},minmax(${S.mode === 'week' ? 120 : 260}px,1fr))` }, h('div', { class: 'tt2-corner' }), ...columns.map((c) => c.firstChild), h('div', { class: 'tt2-gutterbox' }, gutter), ...columns.map((c) => c.lastChild));
    board.replaceChildren(grid);
    if (!list.length) board.append(h('div', { class: 'st-muted st-pad' }, tr('Aucun cours planifié')));
    grid.dataset.lo = lo;
    grid.dataset.hi = hi;
  }
  function eventEl(r, iso, lo, isBad) {
    const [s, e] = shown(r, iso);
    const ex = exceptionOf(r, iso);
    const lines = S.view === 'class' ? [r.teacher, r.room] : S.view === 'teacher' ? [r.class_name, r.room] : [r.class_name, r.teacher];
    const el = h('div', { class: 'tt2-ev' + (ex ? ' ' + ex.status : '') + (isBad ? ' conflict' : ''), tabindex: 0, role: 'button', 'aria-label': `${r.subject} ${toTime(s)}–${toTime(e)}`, style: `top:${(s - lo) * PX}px;height:${Math.max(18, (e - s) * PX - 2)}px` },
      h('b', {}, r.subject), h('span', {}, `${toTime(s)}–${toTime(e)}`), h('span', {}, lines.filter(Boolean).join(' · ')),
      ex?.status === 'remplace' ? h('span', { class: 'sub' }, `↻ ${ex.substitute}`) : '', ex?.status === 'annule' ? h('span', { class: 'sub' }, tr('Annulé')) : '');
    const more = h('button', { class: 'icon-button tt2-more', type: 'button', 'aria-haspopup': 'menu', 'aria-label': `${tr('Plus d’actions')} · ${r.subject}`, title: tr('Plus d’actions') }, icon('Ellipsis'));
    more.addEventListener('click', (ev) => { ev.stopPropagation(); ui.menu(more, eventItems(r, iso)); });
    el.append(more);
    if (canWrite) el.append(h('span', { class: 'tt2-resize', 'aria-hidden': 'true' }));
    el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') consult(r, iso); });
    attachDrag(el, r, iso, lo, s, e);
    return el;
  }
  function attachDrag(el, r, iso, lo, s, e) {
    el.addEventListener('pointerdown', (down) => {
      if (down.button !== 0 || down.target.closest('.tt2-more')) return;
      const resize = down.target.classList.contains('tt2-resize');
      const x0 = down.clientX, y0 = down.clientY;
      const colsEls = [...el.closest('.tt2').querySelectorAll('.tt2-col')];
      const own = el.parentElement;
      const target = { day: r.day, start: s, end: e };
      let moved = false;
      const move = (m) => {
        const dx = m.clientX - x0, dy = m.clientY - y0;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        if (!canWrite || ramadanOn(iso)) return;
        if (!moved) { moved = true; el.setPointerCapture?.(down.pointerId); el.classList.add('drag'); }
        if (resize) { target.end = Math.max(s + 15, snap(e + dy / PX)); el.style.height = `${(target.end - s) * PX - 2}px`; return; }
        const dur = e - s;
        target.start = Math.max(0, snap(s + dy / PX)); target.end = target.start + dur;
        el.style.top = `${(target.start - lo) * PX}px`;
        const col = colsEls.find((c) => { const b = c.getBoundingClientRect(); return m.clientX >= b.left && m.clientX < b.right; });
        if (col) { target.day = Number(col.dataset.day); el.style.transform = `translateX(${col.getBoundingClientRect().left - own.getBoundingClientRect().left}px)`; }
      };
      const up = async () => {
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        el.classList.remove('drag');
        if (!moved) { if (!resize) consult(r, iso); return; }
        if (!canWrite) return;
        if (ramadanOn(iso)) { toast('Modification impossible pendant la période du Ramadan : modifiez l’horaire normal.', true); drawBoard(); return; }
        const changed = target.day !== r.day || target.start !== s || target.end !== e;
        if (!changed) { drawBoard(); return; }
        if (!await ui.ask('Ce cours se répète chaque semaine : la modification s’applique à toute la série.', { title: tr(resize ? 'Modifier le cours' : 'Déplacer'), confirmLabel: tr('Confirmer') })) { drawBoard(); return; }
        try { await api(`/timetable/${r.id}`, { method: 'PUT', body: { day: target.day, start_time: toTime(target.start), end_time: toTime(target.end) } }); toast(tr('Enregistrer') + ' ✓'); } catch (err) { toast(err.message, true); }
        await refresh();
      };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }

  /* ---------- heures requises / planifiées (vue classe) ---------- */
  async function drawSide() {
    side.replaceChildren();
    if (S.view !== 'class' || !S.classId || !canWrite) return;
    const c = classById.get(Number(S.classId)); if (!c) return;
    const key = `${c.id}`;
    try {
      if (!hoursCache.has(key)) hoursCache.set(key, Promise.all([api(`/classes/${c.id}/subjects`), api(`/level_subjects?level_id=${c.level_id}&year_id=${c.year_id}&limit=5000`)]));
      const [subs, ls] = await hoursCache.get(key);
      const planned = new Map();
      for (const r of rows.filter((x) => x.class_id === c.id)) planned.set(r.subject_id, (planned.get(r.subject_id) || 0) + toMin(r.end_time) - toMin(r.start_time));
      const need = (sid) => (ls.find((x) => x.subject_id === sid && x.track === (c.track || '')) || ls.find((x) => x.subject_id === sid && x.track === ''))?.hours_week;
      const tableRows = subs.map((s) => { const req = need(s.subject_id), p = planned.get(s.subject_id) || 0; const left = req > 0 ? req * 60 - p : null;
        const state = req > 0 ? (p === 0 ? pill(tr('Non planifiée'), 'bad') : left > 0 ? pill(tr('Incomplet'), 'warn') : left < 0 ? pill(tr('Dépassement'), 'bad') : pill(tr('Complet'), 'ok')) : '';
        return h('tr', {}, h('td', {}, s.name), h('td', { class: 'right' }, req > 0 ? hoursText(req * 60) : '—'), h('td', { class: 'right' }, hoursText(p)), h('td', { class: 'right' }, left == null ? '—' : hoursText(Math.max(0, left))), h('td', {}, s.teacher || pill('—', 'mut')), h('td', {}, state)); });
      side.replaceChildren(ui.panel(ui.bar(`${tr('Heures planifiées')} · ${c.name}`), subs.length ? ui.table([tr('Matière'), [tr('Heures requises'), 'right'], [tr('Heures planifiées'), 'right'], [tr('Restantes'), 'right'], tr('Enseignant'), ''], tableRows) : ui.empty(tr('Aucune classe'), '', 'BookOpen')));
    } catch { /* panneau facultatif */ }
  }

  /* ---------- actions sur un cours ---------- */
  function addAt(day, start, iso) {
    const slot = slotsFor(iso).find((s) => s.type === 'cours' && toMin(s.start) <= start && toMin(s.end) > start);
    const cs = ramadanOn(iso) ? null : slot;
    openForm(null, { day, start: cs ? toMin(cs.start) : start, end: cs ? toMin(cs.end) : start + 60 });
  }
  const seriesAsk = (title) => ui.ask('Ce cours se répète chaque semaine : la modification s’applique à toute la série.', { title, confirmLabel: tr('Confirmer') });
  function eventItems(r, iso) {
    const items = [{ icon: 'Eye', label: tr('Consulter'), run: () => consult(r, iso) }];
    if (canWrite) items.push({ icon: 'Pencil', label: tr('Modifier'), run: async () => { if (await seriesAsk(tr('Modifier le cours'))) openForm(r); } },
      { icon: 'Move', label: tr('Déplacer'), run: async () => { if (await seriesAsk(tr('Déplacer'))) openMove(r); } }, { icon: 'Copy', label: tr('Dupliquer'), run: () => openMove(r, true) },
      { icon: 'RefreshCw', label: tr('Remplacer l’enseignant'), run: () => openException(r, iso, 'remplace') }, { icon: 'Ban', label: tr('Annuler ce cours'), run: () => openException(r, iso, 'annule') }, '-',
      { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: async () => { if (await ui.ask(`${r.subject} — ${tr('Chaque semaine')}`, { title: tr('Supprimer'), confirmLabel: tr('Supprimer'), danger: true })) { await api(`/timetable/${r.id}`, { method: 'DELETE' }); toast(tr('Supprimer') + ' ✓'); await refresh(); } } });
    return items;
  }
  function consult(r, iso) {
    const exs = exceptions.filter((x) => x.timetable_id === r.id);
    const [s, e] = shown(r, iso);
    const pairs = [['Matière', r.subject], ['Classe', r.class_name], ['Enseignant', r.teacher], ['Salle', r.room], ['Jour', tr(DAYS[r.day - 1])], ['Horaire', `${r.start_time}–${r.end_time}`], ['Récurrence', tr('Chaque semaine')]];
    if (ramadanOn(iso)) pairs.push([tr('Horaires du Ramadan'), `${toTime(s)}–${toTime(e)}`]);
    ui.form({ title: `${r.subject} · ${r.class_name}`, nodes: [h('dl', { class: 'data-rows' }, ...pairs.map(([k, v]) => h('div', {}, h('dt', {}, tr(k)), h('dd', {}, v || '—')))),
      exs.length ? h('div', {}, h('div', { class: 'st-sub' }, `${tr('Annulé')} / ${tr('Remplacé')}`), ui.table([tr('Date'), tr('Type'), tr('Enseignant remplaçant'), tr('Motif'), ''], exs.map((x) => h('tr', {}, h('td', {}, fdate(x.date)), h('td', {}, x.status === 'annule' ? pill(tr('Annulé'), 'mut') : pill(tr('Remplacé'), 'warn')), h('td', {}, x.substitute || '—'), h('td', {}, x.note || ''),
        h('td', {}, canWrite ? ui.button('Undo2', tr('Rétablir'), async () => { await api(`/timetable/exceptions/${x.id}`, { method: 'DELETE' }); await refresh(); toast(tr('Rétablir') + ' ✓'); }, 'sm') : ''))))) : ''] });
  }
  function timeInput(minutes) { return h('input', { type: 'time', step: 300, value: toTime(minutes) }); }
  function openMove(r, copy) {
    const day = h('select', {}); optionList(day, workDays().map((d) => [d, tr(DAYS[d - 1])])); day.value = String(r.day);
    const start = timeInput(toMin(r.start_time));
    ui.form({ title: tr(copy ? 'Dupliquer' : 'Déplacer') + ` — ${r.subject}`, nodes: [h('div', { class: 'st-grid' }, field('Jour', day, true), field('Début', start, true))],
      onSave: async () => {
        const dur = toMin(r.end_time) - toMin(r.start_time), st = toMin(start.value);
        const body = { day: Number(day.value), start_time: toTime(st), end_time: toTime(st + dur) };
        if (copy) await api('/timetable', { method: 'POST', body: { class_id: r.class_id, subject_id: r.subject_id, teacher_id: r.teacher_id, room: r.room, ...body } }); else await api(`/timetable/${r.id}`, { method: 'PUT', body });
        await refresh();
      } });
  }
  function openException(r, iso, status) {
    const mon = mondayOf(S.date);
    const date = h('input', { type: 'date', value: iso || isoDate(addDays(mon, r.day - 1)) });
    const note = h('input', { type: 'text', maxlength: 200 });
    const teacher = h('select', {}); optionList(teacher, teachers.filter((t) => t.active !== 0 && t.id !== r.teacher_id).map((t) => [t.id, tName(t.id)]));
    ui.form({ title: tr(status === 'annule' ? 'Annuler ce cours' : 'Remplacer l’enseignant') + ` — ${r.subject}`,
      nodes: [h('div', { class: 'st-grid' }, field('Date', date, true), status === 'remplace' ? field('Enseignant remplaçant', teacher, true) : '', h('div', { class: 'full' }, field('Motif', note))), h('p', { class: 'st-muted' }, 'Cette date uniquement : le reste de la série n’est pas modifié.')],
      onSave: async () => { await api(`/timetable/${r.id}/exception`, { method: 'POST', body: { date: date.value, status, substitute_teacher_id: status === 'remplace' ? Number(teacher.value) : null, note: note.value.trim() || null } }); await refresh(); toast(tr(status === 'annule' ? 'Annulé' : 'Remplacé') + ' ✓'); } });
  }
  async function openForm(r, preset = {}) {
    const edit = !!r;
    const klass = h('select', {}); optionList(klass, classes.filter((c) => !c.archived || c.id === r?.class_id).sort((a, b) => collator.compare(a.name, b.name)).map((c) => [c.id, `${c.name} · ${years.find((y) => y.id === c.year_id)?.label || ''}`]));
    klass.value = String(r?.class_id || (S.view === 'class' ? S.classId : '') || klass.options[0]?.value || '');
    const subject = h('select', {}), teacher = h('select', {});
    const room = h('input', { type: 'text', maxlength: 40, autocomplete: 'off', value: r?.room ?? (S.view === 'room' ? S.room : '') }); const dl = h('datalist', { id: 'ttr' + (++uid) }, ...roomList().map((x) => h('option', { value: x }))); room.setAttribute('list', dl.id);
    const day = h('select', {}); optionList(day, [...new Set([...workDays(), ...(r ? [r.day] : [])])].sort().map((d) => [d, tr(DAYS[d - 1])])); day.value = String(r?.day || preset.day || workDays()[0]);
    const start = timeInput(r ? toMin(r.start_time) : preset.start ?? 8 * 60), end = timeInput(r ? toMin(r.end_time) : preset.end ?? (preset.start ?? 8 * 60) + 60);
    const info = h('p', { class: 'st-muted' }, tr('Récurrence') + ' : ' + tr('Chaque semaine'));
    let assigned = [];
    async function loadSubjects() {
      assigned = await api(`/classes/${klass.value}/subjects`);
      optionList(subject, assigned.map((s) => [s.subject_id, s.name]));
      if (r && Number(klass.value) === r.class_id) subject.value = String(r.subject_id);
      fillTeachers();
    }
    function fillTeachers() {
      const a = assigned.find((s) => String(s.subject_id) === subject.value);
      const sub = subjectById.get(Number(subject.value));
      const own = teachers.filter((t) => t.active !== 0 && (t.id === a?.teacher_id)), same = teachers.filter((t) => t.active !== 0 && t.id !== a?.teacher_id && t.subject_id === Number(subject.value));
      optionList(teacher, [...own, ...same].map((t) => [t.id, tName(t.id) + (t.id === a?.teacher_id ? ' ★' : '')]), '—');
      teacher.value = r && Number(klass.value) === r.class_id && String(r.subject_id) === subject.value ? String(r.teacher_id || '') : (a?.teacher_id ? String(a.teacher_id) : (preset.teacher_id ? String(preset.teacher_id) : (S.view === 'teacher' && S.teacherId && same.some((t) => String(t.id) === S.teacherId) ? S.teacherId : '')));
      void sub;
    }
    klass.addEventListener('change', loadSubjects); subject.addEventListener('change', fillTeachers);
    await loadSubjects();
    ui.form({ title: tr(edit ? 'Modifier le cours' : 'Ajouter un cours'), drawer: true,
      nodes: [h('div', { class: 'st-grid' }, h('div', { class: 'full' }, field('Classe', klass, true)), h('div', { class: 'full' }, field('Matière', subject, true)), h('div', { class: 'full' }, field('Enseignant', teacher)), field('Salle', room), field('Jour', day, true), field('Début', start, true), field('Fin', end, true), dl), info],
      onSave: async () => {
        const body = { class_id: Number(klass.value), subject_id: Number(subject.value), teacher_id: teacher.value ? Number(teacher.value) : null, room: room.value.trim() || null, day: Number(day.value), start_time: start.value, end_time: end.value };
        if (!body.subject_id) throw new Error(tr('Matière') + ' : requise');
        if (edit) await api(`/timetable/${r.id}`, { method: 'PUT', body }); else await api('/timetable', { method: 'POST', body });
        toast(tr('Enregistrer') + ' ✓'); await refresh();
      } });
  }

  /* ---------- configuration, disponibilités, génération, publication ---------- */
  function slotEditor(list) {
    const state = list.map((x) => ({ ...x }));
    const box = h('div');
    const draw = () => box.replaceChildren(...state.map((s, i) => {
      const a = h('input', { type: 'time', value: s.start, 'aria-label': tr('Début') }), b = h('input', { type: 'time', value: s.end, 'aria-label': tr('Fin') });
      const t = h('select', { 'aria-label': tr('Type') }, h('option', { value: 'cours' }, tr('Cours')), h('option', { value: 'pause' }, tr('Pause')), h('option', { value: 'recreation' }, tr('Récréation'))); t.value = s.type;
      const l = h('input', { type: 'text', maxlength: 40, value: s.label || '', placeholder: tr('Libellé'), 'aria-label': tr('Libellé') });
      a.addEventListener('input', () => { s.start = a.value; }); b.addEventListener('input', () => { s.end = b.value; }); t.addEventListener('change', () => { s.type = t.value; }); l.addEventListener('input', () => { s.label = l.value; });
      return h('div', { class: 'st-assign-row' }, a, b, t, l, ui.iconButton('Trash2', tr('Retirer'), () => { state.splice(i, 1); draw(); }));
    }));
    draw();
    return { node: h('div', {}, box, ui.button('Plus', tr('Ajouter'), () => { const last = state.at(-1); state.push({ start: last ? last.end : '08:00', end: last ? toTime(toMin(last.end) + 60) : '09:00', type: 'cours', label: '' }); draw(); }, 'sm')), get: () => state.filter((x) => x.start && x.end) };
  }
  function openConfig() {
    const days = h('div', { class: 'st-actions' }, ...DAYS.map((d, i) => { const box = h('input', { type: 'checkbox', checked: workDays().includes(i + 1) ? true : null, 'data-day': i + 1 }); return h('label', { class: 'tt2-check' }, box, tr(d)); }));
    const slots = slotEditor(config.slots || []);
    const ram = config.ramadan || { enabled: false, start_date: '', end_date: '', slots: [] };
    const ramOn = h('input', { type: 'checkbox', checked: ram.enabled ? true : null });
    const rs = h('input', { type: 'date', value: ram.start_date || '' }), re = h('input', { type: 'date', value: ram.end_date || '' });
    const ramSlots = slotEditor(ram.slots || []);
    const roomsArea = h('textarea', { rows: 4 }, ''); roomsArea.value = (config.rooms || roomList()).join('\n');
    const ramBox = h('div', {}, h('div', { class: 'st-grid' }, field('Début', rs), field('Fin', re)), ramSlots.node);
    ramBox.hidden = !ram.enabled; ramOn.addEventListener('change', () => { ramBox.hidden = !ramOn.checked; });
    ui.form({ title: tr('Configuration'), drawer: true, saveLabel: tr('Enregistrer'),
      nodes: [h('div', { class: 'st-sub' }, tr('Jours travaillés')), days, h('div', { class: 'st-sub' }, tr('Créneaux horaires')), slots.node, h('div', { class: 'st-sub' }, tr('Salles')), roomsArea,
        h('div', { class: 'st-sub' }, tr('Horaires du Ramadan')), h('label', { class: 'tt2-check' }, ramOn, tr('Horaires du Ramadan')), ramBox],
      onSave: async () => {
        const body = { days: [...days.querySelectorAll('input')].filter((x) => x.checked).map((x) => Number(x.dataset.day)), slots: slots.get(), rooms: roomsArea.value.split('\n').map((x) => x.trim()).filter(Boolean),
          ramadan: ramOn.checked ? { enabled: true, start_date: rs.value, end_date: re.value, slots: ramSlots.get() } : { enabled: false } };
        config = await api('/timetable/config', { method: 'PUT', body }); toast(tr('Enregistrer') + ' ✓'); buildFilters(); drawAll();
      } });
  }
  function openUnavailability() {
    const teacher = h('select', {}); optionList(teacher, teachers.filter((t) => t.active !== 0).map((t) => [t.id, tName(t.id)])); teacher.value = S.teacherId || teacher.options[0]?.value;
    const list = h('div'); const day = h('select', {}); optionList(day, workDays().map((d) => [d, tr(DAYS[d - 1])]));
    const a = h('input', { type: 'time', value: '08:00' }), b = h('input', { type: 'time', value: '10:00' }), why = h('input', { type: 'text', maxlength: 100 });
    const draw = () => { const mine = unav.filter((u) => String(u.teacher_id) === teacher.value); list.replaceChildren(mine.length ? ui.table([tr('Jour'), tr('Début'), tr('Fin'), tr('Motif'), ''], mine.map((u) => h('tr', {}, h('td', {}, tr(DAYS[u.day - 1])), h('td', {}, u.start_time), h('td', {}, u.end_time), h('td', {}, u.reason || ''), h('td', {}, ui.iconButton('Trash2', tr('Retirer'), () => run(async () => { await api(`/timetable/unavailability/${u.id}`, { method: 'DELETE' }); unav = await api('/timetable/unavailability'); draw(); }))))) ) : h('p', { class: 'st-muted' }, '—')); };
    teacher.addEventListener('change', draw); draw();
    ui.form({ title: tr('Disponibilités des enseignants'), saveLabel: tr('Ajouter'), nodes: [field('Enseignant', teacher, true), list, h('div', { class: 'st-sub' }, tr('Jour d’indisponibilité')), h('div', { class: 'st-grid' }, field('Jour', day), field('Motif', why), field('Début', a), field('Fin', b))],
      onSave: async () => { await api('/timetable/unavailability', { method: 'POST', body: { teacher_id: Number(teacher.value), day: Number(day.value), start_time: a.value, end_time: b.value, reason: why.value.trim() || null } }); unav = await api('/timetable/unavailability'); toast(tr('Ajouter') + ' ✓'); openUnavailability(); } });
  }
  function resultDialog(title, summary, items) {
    ui.form({ title, nodes: [h('p', {}, summary), items.length ? ui.table([tr('Matière'), 'Détail'], items.map((x) => h('tr', {}, h('td', {}, x.subject), h('td', {}, `${x.missing != null ? hoursText(x.missing) + ' · ' : ''}${x.reason || ''}`)))) : ''] });
  }
  async function openGenerate() {
    const c = classById.get(Number(S.classId));
    if (!await ui.ask(`${c.name} — Les cours manquants sont placés dans les créneaux libres, sans modifier les cours existants ni créer de conflit. Les contraintes impossibles sont listées.`, { title: tr('Génération automatique'), confirmLabel: tr('Confirmer') })) return;
    await run(async () => { const r = await api('/timetable/generate', { method: 'POST', body: { class_id: c.id } }); await refresh(); resultDialog(tr('Génération automatique'), `${r.created} ✓`, r.unplaced); });
  }
  function openDuplicate() {
    const from = classById.get(Number(S.classId));
    const to = h('select', {}); optionList(to, classes.filter((c) => c.id !== from.id && !c.archived).map((c) => [c.id, c.name]));
    ui.form({ title: `${tr('Dupliquer l’emploi du temps')} — ${from.name}`, nodes: [field('Classe', to, true), h('p', { class: 'st-muted' }, 'Les cours en conflit (enseignant, salle, volume horaire) ne sont pas copiés et sont listés.')],
      onSave: async () => { const r = await api('/timetable/duplicate', { method: 'POST', body: { from_class_id: from.id, to_class_id: Number(to.value) } }); await refresh(); resultDialog(tr('Dupliquer l’emploi du temps'), `${r.copied} ✓`, r.skipped.map((x) => ({ subject: `${x.subject} (${tr(DAYS[x.day - 1])} ${x.start})`, reason: x.reason }))); } });
  }
  async function setState(status) {
    await run(async () => { await api('/timetable/state', { method: 'POST', body: { class_id: Number(S.classId), status } }); await refresh(); toast(tr({ brouillon: 'Brouillon', publie: 'Publié', archive: 'Archivé' }[status]) + ' ✓'); });
  }
  async function openHistory() {
    await run(async () => {
      const list = await api(`/timetable/history?class_id=${S.classId}`);
      ui.form({ title: `${tr('Historique des publications')} — ${viewTitle()}`, nodes: [list.length ? ui.table([tr('Date'), '', ''], list.map((x) => h('tr', {}, h('td', {}, x.published_at), h('td', {}, x.by || ''), h('td', {}, ui.button('Eye', tr('Consulter'), () => ui.form({ title: `${viewTitle()} · ${x.published_at}`, nodes: [ui.table([tr('Jour'), tr('Début'), tr('Fin'), tr('Matière'), tr('Enseignant'), tr('Salle')], x.snapshot.map((c) => h('tr', {}, h('td', {}, tr(DAYS[c.day - 1])), h('td', {}, c.start_time), h('td', {}, c.end_time), h('td', {}, c.subject), h('td', {}, c.teacher || ''), h('td', {}, c.room || ''))))] }), 'sm'))))) : ui.empty('—')] });
    });
  }
  function exportRows() {
    return visibleRows().sort((a, b) => a.day - b.day || a.start_time.localeCompare(b.start_time)).map((r) => [tr(DAYS[r.day - 1]), r.start_time, r.end_time, r.subject, r.class_name, r.teacher || '', r.room || '']);
  }
  function exportExcel() {
    const header = [tr('Jour'), tr('Début'), tr('Fin'), tr('Matière'), tr('Classe'), tr('Enseignant'), tr('Salle')];
    exportWorkbook([[`${tr('Emploi du temps')} — ${viewTitle()}`], [], header, ...exportRows()], tr('Emploi du temps'), lang() === 'ar', `emploi-du-temps-${norm(viewTitle()).replace(/[^a-z0-9]+/g, '-') || 'export'}.xlsx`);
  }
  function printView() {
    const list = exportRows();
    ui.printSheet(h('div', {}, h('h1', {}, `${tr('Emploi du temps')} · ${viewTitle()}`), list.length ? h('table', {}, h('thead', {}, h('tr', {}, ...[tr('Jour'), tr('Début'), tr('Fin'), tr('Matière'), tr('Classe'), tr('Enseignant'), tr('Salle')].map((x) => h('th', {}, x)))), h('tbody', {}, ...list.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c)))))) : h('p', {}, tr('Aucun cours planifié')),
      h('p', { class: 'st-muted' }, new Date().toLocaleDateString('fr-FR'))));
  }

  head.querySelector('.st-actions').append(...(canWrite ? [ui.button('Plus', tr('Ajouter un cours'), () => openForm(null, {}), 'primary')] : []), ui.more(tr('Plus d’actions'), menuGlobal));
  root.append(head, banner, ui.panel(filterBar, board), side);
  buildFilters(); drawAll();
}
