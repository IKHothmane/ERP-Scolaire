/* Module Classes : liste, panneau Ajouter/Modifier, dossier de classe, affectations, duplication, archivage. */
const AR = {
  'Classes': 'الأقسام', 'classe': 'قسم', 'classes': 'أقسام', 'Importer': 'استيراد', 'Exporter': 'تصدير', 'Ajouter': 'إضافة', 'Nouvelle classe': 'قسم جديد', 'Modifier la classe': 'تعديل القسم',
  'Élèves inscrits': 'التلاميذ المسجلون', 'Places disponibles': 'المقاعد المتاحة', 'Taux d’occupation': 'نسبة الامتلاء', 'Classe': 'القسم', 'Cycle': 'السلك', 'Niveau': 'المستوى', 'Filière': 'الشعبة', 'Section': 'الفوج',
  'Professeur principal': 'الأستاذ الرئيسي', 'Salle': 'القاعة', 'Effectif / capacité': 'العدد / الطاقة', 'Statut': 'الوضعية', 'Active': 'نشط', 'Archivée': 'مؤرشف', 'Disponible': 'متاح', 'Complète': 'مكتمل',
  'En sureffectif': 'فائض', 'Année scolaire': 'السنة الدراسية', 'Capacité maximale': 'الطاقة الاستيعابية القصوى', 'Rechercher par classe, salle ou professeur': 'البحث بالقسم أو القاعة أو الأستاذ',
  'Préscolaire': 'التعليم الأولي', 'Primaire': 'الابتدائي', 'Collège': 'الإعدادي', 'Lycée': 'الثانوي التأهيلي', 'Tous les cycles': 'كل الأسلاك', 'Tous les niveaux': 'كل المستويات', 'Toutes les filières': 'كل الشعب',
  'Actives': 'النشطة', 'Archivées': 'المؤرشفة', 'Toutes': 'الكل', 'Toutes les années': 'كل السنوات', 'Réinitialiser': 'إعادة التعيين', 'Dossier': 'الملف', 'Plus d’actions': 'المزيد من الإجراءات',
  'Consulter le dossier': 'عرض الملف', 'Modifier': 'تعديل', 'Affecter des élèves': 'إلحاق تلاميذ', 'Transférer des élèves': 'نقل تلاميذ', 'Affecter des enseignants': 'إسناد الأساتذة', 'Consulter l’emploi du temps': 'عرض استعمال الزمن',
  'Imprimer la liste des élèves': 'طباعة لائحة التلاميذ', 'Dupliquer la classe': 'نسخ القسم', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع', 'Annuler': 'إلغاء', 'Enregistrer': 'حفظ', 'Fermer': 'إغلاق',
  'Informations générales': 'معلومات عامة', 'Liste des élèves': 'لائحة التلاميذ', 'Enseignants et matières': 'الأساتذة والمواد', 'Emploi du temps': 'استعمال الزمن', 'Absences et retards': 'الغياب والتأخر',
  'Notes et résultats': 'النقط والنتائج', 'Bulletins': 'بيانات النقط', 'Retour aux classes': 'العودة إلى الأقسام', 'Classe introuvable': 'القسم غير موجود', 'Aucune classe': 'لا توجد أقسام', 'Aucun résultat': 'لا توجد نتائج',
  'Nom de la classe': 'اسم القسم', 'Aucune classe enregistrée': 'لا توجد أقسام مسجلة', 'Modifiez la recherche ou les filtres.': 'غيّر البحث أو عوامل التصفية.', 'Effectif': 'العدد', 'Capacité': 'الطاقة', 'Places': 'المقاعد',
  'Occupation': 'الامتلاء', 'Historique par année scolaire': 'السجل حسب السنة الدراسية', 'Année': 'السنة', 'Nom': 'الاسم', 'Prénom': 'الاسم الشخصي', 'Code Massar': 'رمز مسار', 'Sexe': 'الجنس', 'Naissance': 'الازدياد',
  'Matière': 'المادة', 'Coefficient': 'المعامل', 'Heures / semaine': 'الساعات / الأسبوع', 'Heures planifiées': 'الساعات المبرمجة', 'Enseignant': 'الأستاذ', 'Non affecté': 'غير مسند', 'Élève': 'التلميذ',
  'Absences': 'الغيابات', 'dont justifiées': 'منها مبررة', 'Retards': 'التأخرات', 'Minutes de retard': 'دقائق التأخر', 'Date': 'التاريخ', 'Évaluation': 'التقويم', 'Type': 'النوع', 'Coef.': 'المعامل', 'Moyenne /20': 'المعدل /20',
  'Moyenne générale': 'المعدل العام', 'Rang': 'الرتبة', 'Mention': 'الملاحظة', 'Semestre 1': 'الأسدوس الأول', 'Semestre 2': 'الأسدوس الثاني', 'Annuel': 'السنوي', 'Importer des classes': 'استيراد أقسام',
  'Confirmer': 'تأكيد', 'Désignation': 'التسمية', 'Enregistré': 'تم الحفظ', 'Classe archivée': 'تمت أرشفة القسم', 'Classe restaurée': 'تم استرجاع القسم', 'Classe dupliquée': 'تم نسخ القسم', 'Aucun élève': 'لا يوجد تلاميذ',
  'Rechercher un élève': 'البحث عن تلميذ', 'Classe de destination': 'القسم المستقبل', 'Matières': 'المواد', 'Retirer': 'إزالة', 'Copier les matières et enseignants': 'نسخ المواد والأساتذة', 'Imprimé le': 'طُبع في',
  'Ouvrir l’emploi du temps': 'فتح استعمال الزمن', 'Aucun cours planifié': 'لا توجد حصص مبرمجة', 'Aucune évaluation': 'لا توجد تقويمات', 'Aucune absence ni retard': 'لا غياب ولا تأخر', 'Aucun élève dans cette classe': 'لا يوجد تلاميذ في هذا القسم',
};

const CYCLES = [['prescolaire', 'Préscolaire'], ['primaire', 'Primaire'], ['college', 'Collège'], ['lycee', 'Lycée']];
/* Filières proposées (suggestions modifiables) pour le lycée marocain ; aucune filière au préscolaire, au primaire et au collège. */
const BAC_COMMON = ['Sciences économiques', 'Sciences de gestion comptable', 'Lettres', 'Sciences humaines', 'Sciences et technologies électriques', 'Sciences et technologies mécaniques', 'Sciences agronomiques'];
const TRACKS = {
  TC: ['Sciences', 'Lettres et sciences humaines', 'Technologique'],
  '1BAC': ['Sciences expérimentales', 'Sciences mathématiques', ...BAC_COMMON],
  '2BAC': ['Sciences physiques', 'Sciences de la vie et de la terre', 'Sciences mathématiques A', 'Sciences mathématiques B', ...BAC_COMMON],
};
const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const SIZE = 25;
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
const minutes = (time) => { const [a, b] = String(time).split(':').map(Number); return a * 60 + (b || 0); };
const hoursText = (min) => `${(min / 60).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} h`;

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

export async function renderClasses(root, arg, ctx) {
  const { h, api, can, fdate, pill, toast, lang, ui } = ctx;
  const { icon } = ui;
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const canWrite = can('admin', 'directeur', 'secretaire');
  const norm = ui.norm;

  let classes = [], levels = [], years = [], teachers = [], students = [], subjects = [];
  const levelById = new Map(), yearById = new Map(), teacherById = new Map(), subjectById = new Map(), enrolled = new Map(), roster = new Map();
  const loading = ui.loading();
  root.append(loading);
  async function loadAll() {
    [classes, levels, years, teachers, students, subjects] = await Promise.all([api('/classes?limit=5000'), api('/levels'), api('/years'), api('/teachers'), api('/students?limit=5000'), api('/subjects?limit=5000')]);
    for (const [map, rows] of [[levelById, levels], [yearById, years], [teacherById, teachers], [subjectById, subjects]]) { map.clear(); rows.forEach((r) => map.set(r.id, r)); }
    enrolled.clear(); roster.clear();
    for (const s of students) {
      if (!s.class_id || !['inscrit', 'preinscrit'].includes(s.status)) continue;
      if (!roster.has(s.class_id)) roster.set(s.class_id, []);
      roster.get(s.class_id).push(s);
      if (s.status === 'inscrit') enrolled.set(s.class_id, (enrolled.get(s.class_id) || 0) + 1);
    }
    levels.sort((a, b) => a.position - b.position);
  }
  try { await loadAll(); } catch (error) { loading.replaceWith(ui.failure(error.message)); return; }
  loading.remove();

  /* ---------- données dérivées ---------- */
  const cnt = (c) => enrolled.get(c.id) || 0;
  const free = (c) => (c.capacity ? Math.max(0, c.capacity - cnt(c)) : null);
  const occupation = (c) => (!c.capacity ? ['—', 'mut'] : cnt(c) > c.capacity ? ['En sureffectif', 'bad'] : cnt(c) === c.capacity ? ['Complète', 'warn'] : ['Disponible', 'ok']);
  const cycleOf = (c) => levelById.get(c.level_id)?.cycle || '';
  const cycleLabel = (key) => tr((CYCLES.find(([k]) => k === key) || [key, key || '—'])[1]);
  const teacherName = (id) => { const t = teacherById.get(id); return t ? `${t.last_name} ${t.first_name}` : ''; };
  const studentName = (s) => `${s.last_name} ${s.first_name}`;
  const yearLabel = (id) => yearById.get(id)?.label || '';
  const statusPill = (c) => (c.archived ? pill(tr('Archivée'), 'mut') : pill(tr('Active'), 'ok'));
  const occPill = (c) => { const [label, kind] = occupation(c); return label === '—' ? '' : pill(tr(label), kind); };
  const go = (id, tab) => { location.hash = '#classes' + (id ? '/' + id + (tab ? '/' + tab : '') : ''); };
  const optionList = (select, items, empty) => { select.replaceChildren(...(empty != null ? [h('option', { value: '' }, empty)] : []), ...items.map(([v, l]) => h('option', { value: v }, l))); };
  async function refresh() { await loadAll(); }

  const putStudent = async (s, body) => {
    try { await api(`/students/${s.id}`, { method: 'PUT', body }); } catch (e) {
      if (e.status === 409 && /complète/.test(e.message) && can('admin', 'directeur') && await ui.ask(e.message, { title: tr('Confirmer'), confirmLabel: tr('Confirmer') })) await api(`/students/${s.id}`, { method: 'PUT', body: { ...body, force: true } });
      else throw e;
    }
  };

  /* ---------- panneau Ajouter / Modifier ---------- */
  let uid = 0;
  const field = (label, input, required) => { const id = 'clf' + (++uid); input.id = id; const warn = h('span', { class: 'st-fw', hidden: true }); return { wrap: h('div', {}, h('label', { for: id }, tr(label), required ? h('i', {}, ' *') : ''), input, warn), warn, input }; };

  function openForm(c, prefill = {}) {
    const edit = !!c;
    const base = c || prefill;
    const current = years.find((y) => y.current) || years[0];
    const name = h('input', { type: 'text', autocomplete: 'off', maxlength: 40, value: base.name || '' });
    const year = h('select', {}); optionList(year, years.map((y) => [y.id, y.label]));
    const cycle = h('select', {}); optionList(cycle, CYCLES.filter(([k]) => levels.some((l) => l.cycle === k)).map(([k, l]) => [k, tr(l)]));
    const level = h('select', {});
    const track = h('input', { type: 'text', autocomplete: 'off', maxlength: 40, value: base.track || '' });
    const trackList = h('datalist', { id: 'clt' + (++uid) }); track.setAttribute('list', trackList.id);
    const section = h('input', { type: 'text', autocomplete: 'off', maxlength: 20, value: base.section || '' });
    const teacher = h('select', {}); optionList(teacher, teachers.filter((t) => t.active !== 0 || t.id === base.main_teacher_id).map((t) => [t.id, teacherName(t.id)]), '—');
    const room = h('input', { type: 'text', autocomplete: 'off', maxlength: 40, value: base.room || '' });
    const capacity = h('input', { type: 'number', min: 1, max: 500, step: 1, value: edit ? (c.capacity ?? '') : (base.capacity ?? 30) });
    year.value = String(base.year_id || current?.id || '');
    level.value = '';
    const initialLevel = levelById.get(base.level_id);
    cycle.value = initialLevel?.cycle || cycle.options[0]?.value || '';
    const fName = field('Nom de la classe', name, true), fYear = field('Année scolaire', year, true), fCycle = field('Cycle', cycle, true), fLevel = field('Niveau', level, true), fTrack = field('Filière', track),
      fSection = field('Section', section), fTeacher = field('Professeur principal', teacher), fRoom = field('Salle', room), fCap = field('Capacité maximale', capacity);
    let touched = !!(edit && c.name);
    const levelsOf = () => levels.filter((l) => l.cycle === cycle.value);
    function syncLevels() {
      const keep = level.value;
      optionList(level, levelsOf().map((l) => [l.id, l.name]));
      level.value = levelsOf().some((l) => String(l.id) === keep) ? keep : (initialLevel && initialLevel.cycle === cycle.value ? String(initialLevel.id) : String(levelsOf()[0]?.id || ''));
      syncTracks();
    }
    function syncTracks() {
      const lv = levelById.get(Number(level.value));
      const lycee = cycle.value === 'lycee';
      track.disabled = !lycee;
      if (!lycee) track.value = '';
      const list = lycee ? (TRACKS[lv?.code] || [...new Set(Object.values(TRACKS).flat())]) : [];
      trackList.replaceChildren(...list.map((t) => h('option', { value: t })));
      track.placeholder = lycee ? '' : tr('Aucune filière à ce niveau');
      suggest();
    }
    function suggest() {
      if (touched) return;
      const lv = levelById.get(Number(level.value));
      name.value = [lv?.code, section.value.trim()].filter(Boolean).join('-');
      warn();
    }
    function warn() {
      const y = Number(year.value);
      const others = classes.filter((x) => x.id !== c?.id && x.year_id === y && !x.archived);
      const showRoom = room.value.trim() && others.find((x) => x.room && norm(x.room) === norm(room.value));
      fRoom.warn.hidden = !showRoom; fRoom.warn.textContent = showRoom ? `${tr('Salle')} : ${showRoom.name}` : '';
      const showTeacher = teacher.value && others.find((x) => String(x.main_teacher_id) === teacher.value);
      fTeacher.warn.hidden = !showTeacher; fTeacher.warn.textContent = showTeacher ? `${tr('Professeur principal')} : ${showTeacher.name}` : '';
      const n = edit ? cnt(c) : 0;
      fCap.warn.hidden = !(edit && capacity.value && Number(capacity.value) < n); fCap.warn.textContent = `${tr('Effectif')} : ${n}`;
    }
    cycle.addEventListener('change', syncLevels);
    level.addEventListener('change', syncTracks);
    name.addEventListener('input', () => { touched = true; });
    section.addEventListener('input', suggest);
    [year, teacher, room, capacity].forEach((el) => el.addEventListener('input', warn));
    syncLevels();
    if (edit) { name.value = c.name; level.value = String(c.level_id); track.value = c.track || ''; syncTracks(); name.value = c.name; track.value = c.track || ''; }
    if (!edit && prefill.level_id) { level.value = String(prefill.level_id); syncTracks(); }
    teacher.value = base.main_teacher_id ? String(base.main_teacher_id) : '';
    warn();
    const grid = h('div', { class: 'st-grid' }, fName.wrap, fYear.wrap, fCycle.wrap, fLevel.wrap, fTrack.wrap, fSection.wrap, fTeacher.wrap, fRoom.wrap, fCap.wrap, trackList);
    grid.firstChild.classList.add('full');
    return new Promise((resolve) => {
      let saved = false;
      const close = ui.form({
        title: edit ? tr('Modifier la classe') : tr('Nouvelle classe'), nodes: [grid], drawer: true,
        onSave: async () => {
          const body = { year_id: Number(year.value), level_id: Number(level.value), name: name.value.trim(), track: track.value.trim(), section: section.value.trim(),
            main_teacher_id: teacher.value ? Number(teacher.value) : null, room: room.value.trim() || null, capacity: capacity.value ? Number(capacity.value) : null };
          if (!body.name) throw new Error(tr('Nom de la classe') + ' : ' + 'champ requis');
          const result = edit ? await api(`/classes/${c.id}`, { method: 'PUT', body }) : await api('/classes', { method: 'POST', body });
          saved = edit ? c.id : result.id;
          toast(tr('Enregistré'));
          await refresh();
        },
      });
      document.querySelector('dialog.st-drawer')?.addEventListener('close', () => resolve(saved));
      void close;
    });
  }

  /* ---------- affectation et transfert d'élèves ---------- */
  function studentPicker(candidates, max) {
    const picked = new Set();
    const query = h('input', { type: 'search', placeholder: tr('Rechercher un élève'), 'aria-label': tr('Rechercher un élève') });
    const info = h('p', { class: 'st-muted' });
    const list = h('div', { class: 'st-pick-list' });
    const draw = () => {
      const needle = norm(query.value);
      const rows = candidates.filter((s) => !needle || norm(`${studentName(s)} ${s.massar || ''}`).includes(needle));
      list.replaceChildren(...(rows.length ? rows.map((s) => {
        const box = h('input', { type: 'checkbox', checked: picked.has(s.id) ? true : null });
        box.addEventListener('change', () => { if (box.checked) picked.add(s.id); else picked.delete(s.id); count(); });
        return h('label', { class: 'st-pick-row' }, box, h('span', {}, studentName(s), s.massar ? h('small', {}, s.massar) : ''));
      }) : [h('p', { class: 'st-muted' }, tr('Aucun élève'))]));
      count();
    };
    const count = () => { info.textContent = `${picked.size} / ${candidates.length}` + (max != null ? ` · ${tr('Places disponibles')} : ${max}` : ''); };
    query.addEventListener('input', draw);
    const all = ui.button('', '✓', () => { const needle = norm(query.value); candidates.filter((s) => !needle || norm(`${studentName(s)} ${s.massar || ''}`).includes(needle)).forEach((s) => picked.add(s.id)); draw(); }, 'sm');
    all.title = 'Tout sélectionner';
    draw();
    return { node: h('div', { class: 'st-pick' }, h('div', { class: 'st-actions' }, query, all), info, list), picked };
  }
  async function moveStudents(list, classId) {
    let done = 0;
    try { for (const s of list) { await putStudent(s, { class_id: classId }); done++; } }
    catch (e) { await refresh(); throw new Error(`${done} / ${list.length} — ${e.message}`); }
    await refresh();
    return done;
  }
  function assignStudents(c, after) {
    const candidates = students.filter((s) => !s.class_id && ['inscrit', 'preinscrit'].includes(s.status));
    if (!candidates.length) { toast(tr('Aucun élève') + ' (sans classe)', true); return; }
    const pick = studentPicker(candidates, free(c));
    ui.form({ title: `${tr('Affecter des élèves')} — ${c.name}`, nodes: [pick.node], saveLabel: tr('Affecter des élèves'), onSave: async () => {
      const list = candidates.filter((s) => pick.picked.has(s.id));
      if (!list.length) throw new Error(tr('Aucun élève'));
      const done = await moveStudents(list, c.id); toast(`${done} ✓`); after?.();
    } });
  }
  function transferStudents(c, after) {
    const mine = roster.get(c.id) || [];
    const targets = classes.filter((x) => x.id !== c.id && x.year_id === c.year_id && !x.archived);
    if (!mine.length || !targets.length) { toast(mine.length ? tr('Aucune classe') : tr('Aucun élève dans cette classe'), true); return; }
    const target = h('select', {}); optionList(target, targets.map((x) => [x.id, `${x.name}${x.capacity ? ` · ${free(x)} ${tr('Places').toLowerCase()}` : ''}`]));
    const pick = studentPicker(mine, null);
    ui.form({ title: `${tr('Transférer des élèves')} — ${c.name}`, nodes: [field('Classe de destination', target, true).wrap, pick.node], saveLabel: tr('Transférer des élèves'), onSave: async () => {
      const list = mine.filter((s) => pick.picked.has(s.id));
      if (!list.length) throw new Error(tr('Aucun élève'));
      const done = await moveStudents(list, Number(target.value)); toast(`${done} ✓`); after?.();
    } });
  }

  /* ---------- enseignants et matières ---------- */
  async function assignTeachers(c, after) {
    const rows = await api(`/classes/${c.id}/subjects`);
    const state = rows.map((x) => ({ subject_id: x.subject_id, teacher_id: x.teacher_id }));
    const main = h('select', {}); optionList(main, teachers.filter((t) => t.active !== 0 || t.id === c.main_teacher_id).map((t) => [t.id, teacherName(t.id)]), '—'); main.value = c.main_teacher_id ? String(c.main_teacher_id) : '';
    const list = h('div');
    const subjectOptions = (s) => subjects.filter((x) => !x.archived || x.id === s.subject_id).map((x) => [x.id, x.name]);
    const teacherSelect = (s) => {
      const el = h('select', { 'aria-label': tr('Enseignant') }, h('option', { value: '' }, '— ' + tr('Enseignant') + ' —'));
      const own = teachers.filter((t) => t.active !== 0 && t.subject_id === s.subject_id), others = teachers.filter((t) => t.active !== 0 && t.subject_id !== s.subject_id);
      for (const t of [...own, ...others]) el.append(h('option', { value: t.id }, teacherName(t.id) + (t.subject_id === s.subject_id ? ' ★' : '')));
      el.value = s.teacher_id ?? '';
      el.addEventListener('change', () => { s.teacher_id = el.value ? Number(el.value) : null; });
      return el;
    };
    const draw = () => list.replaceChildren(...(state.length ? state.map((s, i) => {
      const subject = h('select', { 'aria-label': tr('Matière') }); optionList(subject, subjectOptions(s)); subject.value = String(s.subject_id);
      const holder = h('div', { class: 'st-assign-row' }, subject, teacherSelect(s), ui.iconButton('Trash2', tr('Retirer'), () => { state.splice(i, 1); draw(); }));
      subject.addEventListener('change', () => { s.subject_id = Number(subject.value); holder.replaceChildren(subject, teacherSelect(s), ui.iconButton('Trash2', tr('Retirer'), () => { state.splice(i, 1); draw(); })); });
      return holder;
    }) : [ui.empty(tr('Matières'), '', 'BookOpen')]));
    draw();
    const addable = subjects.filter((x) => !x.archived && !state.some((s) => s.subject_id === x.id));
    ui.form({ title: `${tr('Affecter des enseignants')} — ${c.name}`, saveLabel: tr('Enregistrer'), drawer: true,
      nodes: [field('Professeur principal', main).wrap, h('div', { class: 'st-sub' }, tr('Matières')), list, ui.button('Plus', tr('Matières'), () => { const x = subjects.find((y) => !y.archived && !state.some((s) => s.subject_id === y.id)); if (x) { state.push({ subject_id: x.id, teacher_id: null }); draw(); } }, 'sm'), addable.length ? '' : ''],
      onSave: async () => {
        const ids = state.map((s) => s.subject_id);
        if (new Set(ids).size !== ids.length) throw new Error('Une matière est affectée deux fois.');
        await api(`/classes/${c.id}/subjects`, { method: 'PUT', body: state });
        const mt = main.value ? Number(main.value) : null;
        if (mt !== (c.main_teacher_id ?? null)) await api(`/classes/${c.id}`, { method: 'PUT', body: { main_teacher_id: mt } });
        toast(tr('Enregistré')); await refresh(); after?.();
      } });
  }

  /* ---------- duplication, archivage, impression ---------- */
  function duplicate(c) {
    const nextYear = years.filter((y) => y.label > yearLabel(c.year_id)).sort((a, b) => collator.compare(a.label, b.label))[0];
    const name = h('input', { type: 'text', value: nextYear ? c.name : `${c.name} (copie)`, maxlength: 40 });
    const year = h('select', {}); optionList(year, years.map((y) => [y.id, y.label])); year.value = String((nextYear || yearById.get(c.year_id)).id);
    const withSubjects = h('input', { type: 'checkbox', checked: true });
    ui.form({ title: `${tr('Dupliquer la classe')} — ${c.name}`, saveLabel: tr('Dupliquer la classe'),
      nodes: [h('div', { class: 'st-grid' }, field('Nom de la classe', name, true).wrap, field('Année scolaire', year, true).wrap), h('label', { class: 'st-pick-row' }, withSubjects, tr('Copier les matières et enseignants'))],
      onSave: async () => {
        const created = await api('/classes', { method: 'POST', body: { year_id: Number(year.value), level_id: c.level_id, name: name.value.trim(), track: c.track || '', section: c.section || '', main_teacher_id: c.main_teacher_id, room: c.room, capacity: c.capacity } });
        if (withSubjects.checked) {
          const rows = await api(`/classes/${c.id}/subjects`);
          await api(`/classes/${created.id}/subjects`, { method: 'PUT', body: rows.map((x) => ({ subject_id: x.subject_id, teacher_id: x.teacher_id })) });
        }
        toast(tr('Classe dupliquée')); await refresh(); if (Number.isInteger(arg) || arg) go(created.id); else draw();
      } });
  }
  async function setArchived(c, value, after) {
    const ok = await ui.ask(`${c.name} — ${value ? 'Classe archivée : conservée dans l’historique, retirée des listes actives.' : 'La classe redevient active.'}`, { title: value ? tr('Archiver') : tr('Restaurer'), confirmLabel: value ? tr('Archiver') : tr('Restaurer') });
    if (!ok) return;
    await api(`/classes/${c.id}`, { method: 'PUT', body: { archived: value ? 1 : 0 } });
    toast(tr(value ? 'Classe archivée' : 'Classe restaurée')); await refresh(); after?.();
  }
  function printRoster(c) {
    const list = [...(roster.get(c.id) || [])].sort((a, b) => collator.compare(studentName(a), studentName(b)));
    ui.printSheet(h('div', {}, h('h1', {}, `${c.name} · ${yearLabel(c.year_id)}`),
      h('p', { class: 'st-muted' }, [levelById.get(c.level_id)?.name, c.track, c.room && `${tr('Salle')} ${c.room}`, c.main_teacher_id && teacherName(c.main_teacher_id), `${cnt(c)}${c.capacity ? ' / ' + c.capacity : ''}`].filter(Boolean).join(' · ')),
      h('table', {}, h('thead', {}, h('tr', {}, ...['N°', 'Nom', 'Prénom', 'Code Massar', 'Sexe', 'Naissance'].map((x) => h('th', {}, x === 'N°' ? x : tr(x))))),
        h('tbody', {}, ...list.map((s, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, s.last_name), h('td', {}, s.first_name), h('td', {}, s.massar || ''), h('td', {}, s.gender || ''), h('td', {}, s.birth_date ? fdate(s.birth_date) : ''))))),
      h('p', { class: 'st-muted' }, `${tr('Imprimé le')} ${fdate(new Date().toISOString().slice(0, 10))}`)));
  }
  function menuItems(c, inDossier, after) {
    const items = [];
    if (!inDossier) items.push({ icon: 'Eye', label: tr('Consulter le dossier'), run: () => go(c.id) });
    if (canWrite) items.push({ icon: 'Pencil', label: tr('Modifier'), run: async () => { await openForm(c); after?.(); } });
    if (canWrite) items.push('-', { icon: 'UserPlus', label: tr('Affecter des élèves'), disabled: !!c.archived, run: () => assignStudents(c, after) },
      { icon: 'ArrowRightLeft', label: tr('Transférer des élèves'), disabled: !!c.archived || !(roster.get(c.id) || []).length, run: () => transferStudents(c, after) },
      { icon: 'BriefcaseBusiness', label: tr('Affecter des enseignants'), disabled: !!c.archived, run: () => assignTeachers(c, after) });
    items.push('-', { icon: 'CalendarRange', label: tr('Consulter l’emploi du temps'), run: () => (inDossier ? go(c.id, 'emploi') : go(c.id, 'emploi')) },
      { icon: 'Printer', label: tr('Imprimer la liste des élèves'), run: () => printRoster(c) });
    if (canWrite) items.push('-', { icon: 'Copy', label: tr('Dupliquer la classe'), run: () => duplicate(c) },
      c.archived ? { icon: 'ArchiveRestore', label: tr('Restaurer'), run: () => setArchived(c, false, after) } : { icon: 'Archive', label: tr('Archiver'), run: () => setArchived(c, true, after) });
    return items;
  }

  /* ---------- import / export ---------- */
  function openImport() {
    const file = h('input', { type: 'file', accept: '.csv,text/csv' });
    const preview = h('div', { class: 'st-muted' }, 'Colonnes : Nom ; Année ; Niveau ; Filière ; Section ; Salle ; Capacité');
    let valid = [];
    const current = years.find((y) => y.current);
    file.addEventListener('change', async () => {
      valid = [];
      const table = ctx.ui.parseCsv(await file.files[0].text());
      if (table.length < 2) { preview.replaceChildren(ui.alertBox('Fichier vide')); return; }
      const head = table[0].map((x) => norm(x));
      const col = (...names) => head.findIndex((x) => names.includes(x));
      const idx = { name: col('nom', 'classe', 'name'), year: col('annee', 'annee scolaire', 'year'), level: col('niveau', 'level'), track: col('filiere', 'track'), section: col('section'), room: col('salle', 'room'), cap: col('capacite', 'capacity') };
      if (idx.name < 0 || idx.level < 0) { preview.replaceChildren(ui.alertBox('Colonnes obligatoires : Nom et Niveau')); return; }
      const seen = new Set(classes.map((x) => `${x.year_id}|${norm(x.name)}`));
      const rows = table.slice(1).map((r, i) => {
        const get = (k) => (idx[k] >= 0 ? (r[idx[k]] || '').trim() : '');
        const level = levels.find((l) => norm(l.code) === norm(get('level')) || norm(l.name) === norm(get('level')));
        const year = get('year') ? years.find((y) => norm(y.label) === norm(get('year'))) : current;
        const cap = get('cap') === '' ? null : Number(get('cap'));
        let state = ['OK', 'ok'];
        if (!get('name')) state = ['Nom requis', 'bad'];
        else if (!level) state = ['Niveau inconnu', 'bad'];
        else if (!year) state = ['Année inconnue', 'bad'];
        else if (cap != null && (!Number.isInteger(cap) || cap < 1 || cap > 500)) state = ['Capacité invalide', 'bad'];
        else if (seen.has(`${year.id}|${norm(get('name'))}`)) state = ['Doublon (ignoré)', 'bad'];
        else seen.add(`${year.id}|${norm(get('name'))}`);
        if (state[1] === 'ok') valid.push({ year_id: year.id, level_id: level.id, name: get('name'), track: cycleOfLevel(level) === 'lycee' ? get('track') : '', section: get('section'), room: get('room') || null, capacity: cap });
        return h('tr', {}, h('td', {}, i + 2), h('td', {}, get('name')), h('td', {}, level?.code || get('level')), h('td', {}, year?.label || get('year')), h('td', {}, pill(state[0], state[1])));
      });
      preview.replaceChildren(h('p', {}, `${valid.length} / ${rows.length}`), ui.table(['#', tr('Classe'), tr('Niveau'), tr('Année'), tr('Statut')], rows));
    });
    const cycleOfLevel = (l) => l.cycle;
    ui.form({ title: tr('Importer des classes'), saveLabel: tr('Importer'), nodes: [file, preview], onSave: async () => {
      if (!valid.length) throw new Error('Aucune ligne valide');
      let n = 0;
      try { for (const body of valid) { await api('/classes', { method: 'POST', body }); n++; } } catch (e) { await refresh(); draw(); throw new Error(`${n} / ${valid.length} — ${e.message}`); }
      toast(`${n} ✓`); await refresh(); draw();
    } });
  }
  function exportCsv(list) {
    const lines = [['Nom', 'Année', 'Cycle', 'Niveau', 'Filière', 'Section', 'Professeur principal', 'Salle', 'Effectif', 'Capacité', 'Places disponibles', 'Occupation', 'Statut'],
      ...list.map((c) => [c.name, yearLabel(c.year_id), cycleLabel(cycleOf(c)), levelById.get(c.level_id)?.name, c.track, c.section, teacherName(c.main_teacher_id), c.room, cnt(c), c.capacity, free(c) ?? '', occupation(c)[0], c.archived ? 'Archivée' : 'Active'])];
    ui.download(`classes-${new Date().toISOString().slice(0, 10)}.csv`, ui.toCsv(lines));
  }

  /* ---------- liste ---------- */
  const current = years.find((y) => y.current);
  const state = { q: '', year: current ? String(current.id) : '', cycle: '', level: '', track: '', status: 'active', sort: 'name', dir: 1, page: 1 };
  let draw = () => {};
  function renderList() {
    root.replaceChildren();
    const subtitle = h('p', {}, '');
    const head = h('div', { class: 'st-head' }, h('div', {}, h('h1', {}, tr('Classes')), subtitle),
      h('div', { class: 'st-actions' }, canWrite ? ui.button('Upload', tr('Importer'), openImport) : '', ui.button('Download', tr('Exporter'), () => exportCsv(filtered)), canWrite ? ui.button('Plus', tr('Ajouter'), async () => { await openForm(null, { year_id: Number(state.year) || undefined }); draw(); }, 'primary') : ''));
    const metricsBox = h('div'); const filterBar = h('div', { class: 'st-filters' }); const box = h('div', { class: 'st-table-wrap' }); const foot = h('div');
    const q = h('input', { type: 'search', placeholder: tr('Rechercher par classe, salle ou professeur'), 'aria-label': tr('Rechercher'), value: state.q });
    const mk = (key, all, items) => { const s = h('select', { 'aria-label': all }); optionList(s, items, all); s.value = state[key]; s.addEventListener('change', () => { state[key] = s.value; if (key === 'cycle') state.level = ''; if (key === 'cycle' || key === 'level') state.track = ''; state.page = 1; build(); }); return s; };
    const build = () => {
      const lvlItems = levels.filter((l) => !state.cycle || l.cycle === state.cycle).map((l) => [l.id, l.name]);
      const trackItems = [...new Set(classes.filter((c) => c.track && (!state.level || String(c.level_id) === state.level)).map((c) => c.track))].sort(collator.compare).map((t) => [t, t]);
      filterBar.replaceChildren(ui.search(q), mk('year', tr('Toutes les années'), years.map((y) => [y.id, y.label])), mk('cycle', tr('Tous les cycles'), CYCLES.filter(([k]) => levels.some((l) => l.cycle === k)).map(([k, l]) => [k, tr(l)])),
        mk('level', tr('Tous les niveaux'), lvlItems), mk('track', tr('Toutes les filières'), trackItems), mk('status', tr('Toutes'), [['active', tr('Actives')], ['archived', tr('Archivées')]]),
        h('span', { class: 'st-spacer' }), resetBtn);
      draw();
    };
    const resetBtn = ui.button('', tr('Réinitialiser'), () => { Object.assign(state, { q: '', cycle: '', level: '', track: '', status: 'active', year: current ? String(current.id) : '', page: 1 }); q.value = ''; build(); }, 'sm');
    let timer; q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = q.value; state.page = 1; draw(); }, 200); });
    let filtered = [];
    const sortVal = {
      name: (c) => c.name, cycle: (c) => CYCLES.findIndex(([k]) => k === cycleOf(c)), level: (c) => levelById.get(c.level_id)?.position ?? 0, track: (c) => c.track || '', teacher: (c) => teacherName(c.main_teacher_id),
      room: (c) => c.room || '', fill: (c) => (c.capacity ? cnt(c) / c.capacity : -1), status: (c) => (c.archived ? 1 : 0),
    };
    draw = () => {
      const needle = norm(state.q);
      filtered = classes.filter((c) => (!state.year || String(c.year_id) === state.year) && (!state.cycle || cycleOf(c) === state.cycle) && (!state.level || String(c.level_id) === state.level) && (!state.track || c.track === state.track)
        && (state.status === '' || (state.status === 'archived' ? c.archived : !c.archived)) && (!needle || norm(`${c.name} ${c.room || ''} ${teacherName(c.main_teacher_id)}`).includes(needle)));
      const get = sortVal[state.sort];
      filtered.sort((a, b) => { const x = get(a), y = get(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y))) * state.dir || collator.compare(a.name, b.name); });
      const seats = filtered.filter((c) => c.capacity), cap = seats.reduce((n, c) => n + c.capacity, 0), used = seats.reduce((n, c) => n + cnt(c), 0);
      subtitle.textContent = `${classes.filter((c) => !c.archived).length} ${tr('classes')} · ${filtered.length} ${tr('Classe').toLowerCase()}(s)`;
      metricsBox.replaceChildren(ui.metrics(ui.metric('School', tr('Classes'), filtered.length), ui.metric('GraduationCap', tr('Élèves inscrits'), filtered.reduce((n, c) => n + cnt(c), 0)),
        ui.metric('UserPlus', tr('Places disponibles'), seats.reduce((n, c) => n + free(c), 0)), ui.metric('Activity', tr('Taux d’occupation'), cap ? `${Math.round((used / cap) * 100)} %` : '—')));
      if (!filtered.length) { box.replaceChildren(ui.empty(tr(classes.length ? 'Aucun résultat' : 'Aucune classe enregistrée'), classes.length ? tr('Modifiez la recherche ou les filtres.') : '', 'Search', !classes.length && canWrite ? ui.button('Plus', tr('Nouvelle classe'), async () => { await openForm(null); draw(); }, 'primary') : '')); foot.replaceChildren(); return; }
      const pages = Math.max(1, Math.ceil(filtered.length / SIZE)); state.page = Math.min(state.page, pages);
      const slice = filtered.slice((state.page - 1) * SIZE, state.page * SIZE);
      const th = (key, label) => { const on = state.sort === key; return h('th', { 'aria-sort': on ? (state.dir === 1 ? 'ascending' : 'descending') : 'none' }, h('button', { class: 'st-sort', type: 'button', 'aria-pressed': String(on), onclick: () => { if (on) state.dir = -state.dir; else { state.sort = key; state.dir = 1; } draw(); } }, label, icon(on ? (state.dir === 1 ? 'ChevronUp' : 'ChevronDown') : 'ChevronsUpDown'))); };
      box.replaceChildren(h('table', { class: 'st-table' }, h('thead', {}, h('tr', {}, th('name', tr('Classe')), th('cycle', tr('Cycle')), th('level', tr('Niveau')), th('track', tr('Filière')), th('teacher', tr('Professeur principal')), th('room', tr('Salle')), th('fill', tr('Effectif / capacité')), th('status', tr('Statut')), h('th', {}))),
        h('tbody', {}, ...slice.map((c) => {
          const more = ui.more(`${tr('Plus d’actions')} · ${c.name}`, () => menuItems(c, false, draw));
          const pct = c.capacity ? Math.min(100, Math.round((cnt(c) / c.capacity) * 100)) : 0;
          return h('tr', { class: c.archived ? 'archived' : '' },
            h('td', {}, h('div', { class: 'st-person' }, h('div', {}, h('button', { class: 'link', type: 'button', onclick: () => go(c.id) }, c.name), h('small', {}, yearLabel(c.year_id) + (c.section ? ` · ${c.section}` : ''))))),
            h('td', {}, cycleLabel(cycleOf(c))), h('td', {}, levelById.get(c.level_id)?.name || ''), h('td', {}, c.track || '—'), h('td', {}, teacherName(c.main_teacher_id) || '—'), h('td', {}, c.room || '—'),
            h('td', {}, h('div', { class: 'st-fill' }, `${cnt(c)}${c.capacity ? ' / ' + c.capacity : ''}`, ' ', occPill(c)), c.capacity ? h('div', { class: 'st-bar' + (cnt(c) > c.capacity ? ' over' : ''), 'aria-hidden': 'true' }, h('i', { style: `width:${pct}%` })) : ''),
            h('td', {}, statusPill(c)), h('td', {}, h('div', { class: 'st-row-actions' }, ui.button('Eye', tr('Dossier'), () => go(c.id), 'sm'), more)));
        }))));
      foot.replaceChildren(ui.pagination({ total: filtered.length, offset: (state.page - 1) * SIZE, size: SIZE, go: (o) => { state.page = o / SIZE + 1; draw(); } }));
    };
    root.append(head, metricsBox, ui.panel(filterBar, box, foot));
    build();
  }

  /* ---------- dossier de classe ---------- */
  function emploiGrid(rows) {
    const slots = [...new Set(rows.map((r) => r.start_time + '-' + r.end_time))].sort();
    const days = [1, 2, 3, 4, 5, 6].filter((d) => d <= 5 || rows.some((r) => r.day === 6));
    const grid = h('div', { class: 'tt', style: `grid-template-columns:90px repeat(${days.length},1fr)` }, h('div', { class: 'h' }, ''), ...days.map((d) => h('div', { class: 'h' }, DAYS[d - 1])));
    for (const sl of slots) {
      grid.append(h('div', { class: 'h' }, sl.replace('-', ' → ')));
      for (const d of days) {
        const r = rows.find((x) => x.day === d && x.start_time + '-' + x.end_time === sl);
        grid.append(r ? h('div', { class: 's' }, h('b', {}, r.subject), h('br'), h('span', { class: 'muted' }, r.teacher || ''), h('br'), h('span', { class: 'muted' }, r.room || '')) : h('div', {}, ''));
      }
    }
    return grid;
  }
  async function renderDossier(id) {
    root.replaceChildren();
    const c = classes.find((x) => x.id === id);
    const back = h('a', { class: 'ui-link', href: '#classes', style: 'margin-bottom:10px' }, icon('ChevronLeft'), tr('Retour aux classes'));
    if (!c) { root.append(back, ui.panel(ui.empty(tr('Classe introuvable'), '', 'School'))); return; }
    const year = yearById.get(c.year_id);
    const headBox = h('div', { class: 'st-dossier-head' });
    const kpis = h('div', { class: 'st-kpis' });
    const content = h('div', { class: 'st-tabpanel' });
    const paint = () => {
      const cc = classes.find((x) => x.id === id) || c;
      headBox.replaceChildren(h('div', { class: 'who' }, h('h2', {}, cc.name), h('div', { class: 'meta' }, h('span', {}, yearLabel(cc.year_id)), h('span', {}, levelById.get(cc.level_id)?.name || ''), cc.track ? h('span', {}, cc.track) : '', statusPill(cc), occPill(cc))),
        h('div', { class: 'st-actions' }, canWrite ? ui.button('Pencil', tr('Modifier'), async () => { await openForm(cc); paint(); show(tab); }) : '', ui.more(`${tr('Plus d’actions')} · ${cc.name}`, () => menuItems(cc, true, () => { paint(); show(tab); }))));
      kpis.replaceChildren(...[[tr('Effectif'), cnt(cc)], [tr('Capacité'), cc.capacity ?? '—'], [tr('Places disponibles'), free(cc) ?? '—'], [tr('Occupation'), cc.capacity ? `${Math.round((cnt(cc) / cc.capacity) * 100)} %` : '—']].map(([l, v]) => h('div', {}, h('span', {}, l), h('b', {}, v))));
    };
    let tab = TABS.some(([k]) => k === location.hash.split('/')[2]) ? location.hash.split('/')[2] : 'infos';
    const rowsOf = (pairs) => h('dl', { class: 'data-rows' }, ...pairs.map(([k, v]) => h('div', {}, h('dt', {}, tr(k)), h('dd', {}, v == null || v === '' ? '—' : v))));
    const semSelect = (onChange) => { const s = h('select', { 'aria-label': tr('Semestre 1') }, h('option', { value: 1 }, tr('Semestre 1')), h('option', { value: 2 }, tr('Semestre 2')), h('option', { value: 0 }, tr('Annuel'))); s.addEventListener('change', onChange); return s; };
    const TABS_IMPL = {
      infos: async () => {
        const cc = classes.find((x) => x.id === id);
        const history = classes.filter((x) => x.id !== id && norm(x.name) === norm(cc.name)).sort((a, b) => collator.compare(yearLabel(b.year_id), yearLabel(a.year_id)));
        return h('div', {}, h('div', { class: 'st-cols' }, rowsOf([['Année scolaire', yearLabel(cc.year_id)], ['Cycle', cycleLabel(cycleOf(cc))], ['Niveau', levelById.get(cc.level_id)?.name], ['Filière', cc.track], ['Section', cc.section]]),
          rowsOf([['Professeur principal', teacherName(cc.main_teacher_id)], ['Salle', cc.room], ['Capacité', cc.capacity], ['Places', free(cc)], ['Statut', cc.archived ? tr('Archivée') : tr('Active')]])),
          h('div', { class: 'st-sub' }, tr('Historique par année scolaire')),
          history.length ? ui.table([tr('Année'), tr('Effectif / capacité'), tr('Statut'), ''], history.map((x) => h('tr', {}, h('td', {}, yearLabel(x.year_id)), h('td', {}, `${cnt(x)}${x.capacity ? ' / ' + x.capacity : ''}`), h('td', {}, statusPill(x)), h('td', {}, h('a', { class: 'ui-link', href: `#classes/${x.id}` }, tr('Dossier'))))))
            : h('p', { class: 'st-muted' }, '—'));
      },
      eleves: async () => {
        const cc = classes.find((x) => x.id === id);
        const list = [...(roster.get(id) || [])].sort((a, b) => collator.compare(studentName(a), studentName(b)));
        const reload = async () => { show('eleves'); paint(); };
        const tools = h('div', { class: 'st-actions', style: 'margin-bottom:10px' }, canWrite && !cc.archived ? ui.button('UserPlus', tr('Affecter des élèves'), () => assignStudents(cc, reload), 'sm') : '', canWrite && !cc.archived ? ui.button('ArrowRightLeft', tr('Transférer des élèves'), () => transferStudents(cc, reload), 'sm') : '', ui.button('Printer', tr('Imprimer la liste des élèves'), () => printRoster(cc), 'sm'));
        return h('div', {}, tools, list.length ? ui.table([tr('Nom'), tr('Code Massar'), tr('Sexe'), tr('Naissance'), tr('Statut')], list.map((s) => h('tr', {}, h('td', {}, h('a', { class: 'ui-link', href: `#students/${encodeURIComponent(studentName(s))}` }, studentName(s))), h('td', {}, s.massar || ''), h('td', {}, s.gender || ''), h('td', {}, s.birth_date ? fdate(s.birth_date) : ''), h('td', {}, s.status === 'inscrit' ? pill('Inscrit', 'ok') : pill('Pré-inscrit', 'warn')))))
          : ui.empty(tr('Aucun élève dans cette classe'), '', 'Users'));
      },
      matieres: async () => {
        const cc = classes.find((x) => x.id === id);
        const [subs, ls, slots] = await Promise.all([api(`/classes/${id}/subjects`), api(`/level_subjects?level_id=${cc.level_id}&year_id=${cc.year_id}&limit=5000`), api(`/timetable-view?class_id=${id}`)]);
        const planned = new Map();
        for (const s of slots) planned.set(s.subject_id, (planned.get(s.subject_id) || 0) + minutes(s.end_time) - minutes(s.start_time));
        const hoursOf = (sid) => (ls.find((x) => x.subject_id === sid && x.track === (cc.track || '')) || ls.find((x) => x.subject_id === sid && x.track === ''))?.hours_week;
        const tools = h('div', { class: 'st-actions', style: 'margin-bottom:10px' }, canWrite && !cc.archived ? ui.button('BriefcaseBusiness', tr('Affecter des enseignants'), () => assignTeachers(cc, () => { show('matieres'); paint(); }), 'sm') : '');
        return h('div', {}, tools, subs.length ? ui.table([tr('Matière'), [tr('Coefficient'), 'right'], [tr('Heures / semaine'), 'right'], [tr('Heures planifiées'), 'right'], tr('Enseignant')], subs.map((s) => { const hw = hoursOf(s.subject_id); const p = planned.get(s.subject_id) || 0;
          return h('tr', {}, h('td', {}, s.name), h('td', { class: 'right' }, s.coef), h('td', { class: 'right' }, hw ?? '—'), h('td', { class: 'right' }, hw != null && p / 60 !== hw ? pill(hoursText(p), p / 60 > hw ? 'bad' : 'warn') : hoursText(p)), h('td', {}, s.teacher || pill(tr('Non affecté'), 'warn'))); }))
          : ui.empty(tr('Matières'), '', 'BookOpen'));
      },
      emploi: async () => {
        const rows = await api(`/timetable-view?class_id=${id}`);
        return h('div', {}, h('div', { class: 'st-actions', style: 'margin-bottom:10px' }, ui.button('CalendarRange', tr('Ouvrir l’emploi du temps'), () => { location.hash = '#timetable/' + id; }, 'sm')), rows.length ? h('div', { class: 'st-table-wrap' }, emploiGrid(rows)) : ui.empty(tr('Aucun cours planifié'), '', 'CalendarRange'));
      },
      absences: async () => {
        const cc = classes.find((x) => x.id === id); const y = yearById.get(cc.year_id);
        const rows = await api(`/attendance?class_id=${id}&from=${y?.start_date || ''}&to=${y?.end_date || ''}&limit=5000`);
        const by = new Map();
        for (const r of rows) { const a = by.get(r.student_id) || { abs: 0, just: 0, late: 0, min: 0 }; if (r.kind === 'absence') { a.abs++; if (r.justified) a.just++; } else { a.late++; a.min += r.minutes || 0; } by.set(r.student_id, a); }
        const list = (roster.get(id) || []).filter((s) => by.has(s.id)).sort((a, b) => collator.compare(studentName(a), studentName(b)));
        const total = [...by.values()].reduce((t, a) => ({ abs: t.abs + a.abs, just: t.just + a.just, late: t.late + a.late }), { abs: 0, just: 0, late: 0 });
        return h('div', {}, h('div', { class: 'st-kpis' }, ...[[tr('Absences'), total.abs], [tr('dont justifiées'), total.just], [tr('Retards'), total.late]].map(([l, v]) => h('div', {}, h('span', {}, l), h('b', {}, v)))),
          list.length ? ui.table([tr('Élève'), [tr('Absences'), 'right'], [tr('dont justifiées'), 'right'], [tr('Retards'), 'right'], [tr('Minutes de retard'), 'right']], list.map((s) => { const a = by.get(s.id); return h('tr', {}, h('td', {}, studentName(s)), h('td', { class: 'right' }, a.abs), h('td', { class: 'right' }, a.just), h('td', { class: 'right' }, a.late), h('td', { class: 'right' }, a.min)); })) : ui.empty(tr('Aucune absence ni retard'), '', 'ClipboardCheck'));
      },
      notes: async (box) => {
        const sem = semSelect(() => draw());
        const out = h('div');
        async function draw() {
          out.replaceChildren(ui.loading());
          try {
            const list = await api(`/assessments?class_id=${id}&semester=${sem.value || 1}`);
            const stats = await pool(list, 6, async (a) => { const g = await api(`/assessments/${a.id}/grades`); const vals = g.grades.filter((x) => x.value != null && !x.absent); return { avg: vals.length ? vals.reduce((t, x) => t + (x.value / g.assessment.max_score) * 20, 0) / vals.length : null, n: vals.length, total: g.grades.length }; });
            out.replaceChildren(list.length ? ui.table([tr('Date'), tr('Matière'), tr('Évaluation'), tr('Type'), tr('Coef.'), [tr('Moyenne /20'), 'right'], 'Notes'], list.map((a, i) => h('tr', {}, h('td', {}, fdate(a.date)), h('td', {}, a.subject), h('td', {}, a.title), h('td', {}, a.kind), h('td', {}, a.weight), h('td', { class: 'right' }, stats[i].avg == null ? '—' : stats[i].avg.toFixed(2)), h('td', {}, `${stats[i].n} / ${stats[i].total}`)))) : ui.empty(tr('Aucune évaluation'), '', 'NotebookPen'));
          } catch (e) { out.replaceChildren(ui.failure(e.message, draw)); }
        }
        sem.value = '1'; box.append(h('div', { class: 'st-actions', style: 'margin-bottom:10px' }, sem), out); await draw(); return null;
      },
      bulletins: async (box) => {
        const sem = semSelect(() => draw());
        const out = h('div');
        async function draw() {
          out.replaceChildren(ui.loading());
          const list = [...(roster.get(id) || [])].filter((s) => s.status === 'inscrit').sort((a, b) => collator.compare(studentName(a), studentName(b)));
          if (!list.length) { out.replaceChildren(ui.empty(tr('Aucun élève dans cette classe'), '', 'Users')); return; }
          const res = await pool(list, 6, (s) => api(`/bulletin/${s.id}?semester=${sem.value}`).catch(() => null));
          const first = res.find(Boolean);
          out.replaceChildren(first ? h('div', { class: 'st-kpis' }, ...[[tr('Moyenne générale'), first.class_average ?? '—'], ['Max', first.class_max ?? '—'], ['Min', first.class_min ?? '—']].map(([l, v]) => h('div', {}, h('span', {}, l), h('b', {}, v)))) : '',
            ui.table([tr('Élève'), [tr('Moyenne générale'), 'right'], [tr('Rang'), 'right'], tr('Mention'), ''], list.map((s, i) => { const b = res[i]; return h('tr', {}, h('td', {}, studentName(s)), h('td', { class: 'right' }, b?.general ?? '—'), h('td', { class: 'right' }, b?.rank ? `${b.rank}/${b.class_size}` : '—'), h('td', {}, b?.mention || ''), h('td', {}, h('a', { class: 'ui-link', href: `/api/pdf/bulletin/${s.id}?semester=${sem.value}`, target: '_blank', rel: 'noopener' }, 'PDF'))); })));
        }
        sem.value = '1'; box.append(h('div', { class: 'st-actions', style: 'margin-bottom:10px' }, sem), out); await draw(); return null;
      },
    };
    async function show(key) {
      tab = key;
      history.replaceState(null, '', `#classes/${id}/${key}`);
      content.replaceChildren(ui.loading());
      try {
        const box = h('div');
        const node = await TABS_IMPL[key](box);
        content.replaceChildren(node || box);
      } catch (e) { content.replaceChildren(ui.failure(e.message, () => show(key))); }
    }
    root.append(back, ui.panel(headBox, h('div', { class: 'st-pad' }, kpis), ui.tabs(TABS.map(([k, l]) => [k, tr(l)]), tab, show), content));
    paint(); await show(tab);
  }

  const TABS = [['infos', 'Informations générales'], ['eleves', 'Liste des élèves'], ['matieres', 'Enseignants et matières'], ['emploi', 'Emploi du temps'], ['absences', 'Absences et retards'], ['notes', 'Notes et résultats'], ['bulletins', 'Bulletins']];
  if (arg) await renderDossier(Number(arg)); else renderList();
}
