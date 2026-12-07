/* Module Matières et coefficients : catalogue des matières + configuration par année, niveau et filière. */
import { exportWorkbook } from './workbook.js';

const AR = {
  'Matières et coefficients': 'المواد والمعاملات', 'Catalogue des matières': 'دليل المواد', 'matière': 'مادة', 'matières': 'مواد', 'Code': 'الرمز', 'Nom français': 'الاسم بالفرنسية', 'Nom arabe': 'الاسم بالعربية',
  'Cycles concernés': 'الأسلاك المعنية', 'Statut': 'الوضعية', 'Active': 'نشطة', 'Archivée': 'مؤرشفة', 'Actives': 'النشطة', 'Archivées': 'المؤرشفة', 'Toutes': 'الكل', 'Ajouter': 'إضافة', 'Importer': 'استيراد', 'Exporter': 'تصدير',
  'Nouvelle matière': 'مادة جديدة', 'Modifier la matière': 'تعديل المادة', 'Consulter': 'عرض', 'Modifier': 'تعديل', 'Affecter aux niveaux': 'إسناد إلى المستويات', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع',
  'Rechercher par code ou nom': 'البحث بالرمز أو الاسم', 'Tous les cycles': 'كل الأسلاك', 'Plus d’actions': 'المزيد من الإجراءات', 'Annuler': 'إلغاء', 'Enregistrer': 'حفظ', 'Fermer': 'إغلاق', 'Confirmer': 'تأكيد',
  'Préscolaire': 'التعليم الأولي', 'Primaire': 'الابتدائي', 'Collège': 'الإعدادي', 'Lycée': 'الثانوي التأهيلي', 'Année scolaire': 'السنة الدراسية', 'Cycle': 'السلك', 'Niveau': 'المستوى', 'Filière': 'الشعبة',
  'Tous les niveaux': 'كل المستويات', 'Filière commune': 'شعبة مشتركة', 'Matière': 'المادة', 'Coefficient': 'المعامل', 'Heures / semaine': 'الساعات / الأسبوع', 'Type': 'النوع', 'Obligatoire': 'إجبارية', 'Facultative': 'اختيارية',
  'Ajouter une matière': 'إضافة مادة', 'Enregistrer les modifications': 'حفظ التعديلات', 'Annuler les modifications': 'التراجع عن التعديلات', 'Total': 'المجموع', 'Retirer du niveau': 'إزالة من المستوى',
  'Copier une configuration': 'نسخ تكوين', 'Exporter en Excel': 'تصدير Excel', 'Exporter en PDF': 'تصدير PDF', 'À retirer': 'ستُزال', 'Année source': 'السنة المصدر', 'Niveau source': 'المستوى المصدر',
  'Écraser les valeurs existantes': 'استبدال القيم الموجودة', 'Aucune matière': 'لا توجد مواد', 'Aucun résultat': 'لا توجد نتائج', 'Modifiez la recherche ou les filtres.': 'غيّر البحث أو عوامل التصفية.',
  'Aucune matière affectée à ce niveau': 'لا توجد مواد مسندة لهذا المستوى', 'Réinitialiser': 'إعادة التعيين', 'Précédent': 'السابق', 'Suivant': 'التالي', 'Enregistré': 'تم الحفظ', 'Matière archivée': 'تمت أرشفة المادة',
  'Matière restaurée': 'تم استرجاع المادة', 'Classes': 'الأقسام', 'Évaluations': 'التقويمات', 'Cours': 'الحصص', 'Année': 'السنة', 'Enseignant': 'الأستاذ', 'Importer des matières': 'استيراد مواد', 'Retirer': 'إزالة',
  'Nouvelle filière': 'شعبة جديدة', 'Aucune': 'لا شيء', 'Imprimé le': 'طُبع في', 'Configuration': 'التكوين',
};

const CYCLES = [['prescolaire', 'Préscolaire'], ['primaire', 'Primaire'], ['college', 'Collège'], ['lycee', 'Lycée']];
const SIZE = 25;
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
const num = (v) => (v === '' || v == null ? NaN : Number(String(v).replace(',', '.')));
const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 });

export async function renderSubjects(root, arg, ctx) {
  const { h, api, can, pill, toast, lang, ui } = ctx;
  const { icon, norm } = ui;
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const canWrite = can('admin', 'directeur');
  const cycleLabel = (key) => tr((CYCLES.find(([k]) => k === key) || [key, key])[1]);
  const optionList = (select, items, empty) => { select.replaceChildren(...(empty != null ? [h('option', { value: '' }, empty)] : []), ...items.map(([v, l]) => h('option', { value: v }, l))); };
  let uid = 0;
  const field = (label, input, required) => { const id = 'sbf' + (++uid); input.id = id; return h('div', {}, h('label', { for: id }, tr(label), required ? h('i', {}, ' *') : ''), input); };

  const loading = ui.loading(); root.append(loading);
  let subjects = [], levels = [], years = [], ls = [], classes = [];
  const levelById = new Map(), yearById = new Map(), subjectById = new Map();
  async function loadAll() {
    [subjects, levels, years, ls, classes] = await Promise.all([api('/subjects?limit=5000'), api('/levels'), api('/years'), api('/level_subjects?limit=5000'), api('/classes?limit=5000')]);
    levels.sort((a, b) => a.position - b.position);
    for (const [m, rows] of [[levelById, levels], [yearById, years], [subjectById, subjects]]) { m.clear(); rows.forEach((r) => m.set(r.id, r)); }
  }
  try { await loadAll(); } catch (e) { loading.replaceWith(ui.failure(e.message)); return; }
  loading.remove();
  const current = years.find((y) => y.current) || years[0];
  const cyclesOf = (sid) => [...new Set(ls.filter((x) => x.subject_id === sid).map((x) => levelById.get(x.level_id)?.cycle).filter(Boolean))].sort((a, b) => CYCLES.findIndex(([k]) => k === a) - CYCLES.findIndex(([k]) => k === b));

  const head = ui.head(tr('Matières et coefficients'), '');
  const body = h('div');
  let tab = arg === 'coefficients' ? 'coefficients' : 'catalogue';
  const dirty = { fn: () => false };
  const tabsHolder = h('div');
  const mkTabs = () => ui.tabs([['catalogue', tr('Catalogue des matières')], ['coefficients', tr('Matières et coefficients')]], tab, async (key) => {
    if (dirty.fn() && !await ui.ask('Des modifications non enregistrées seront perdues.', { title: tr('Annuler les modifications'), confirmLabel: tr('Confirmer'), danger: true })) { tabsHolder.replaceChildren(mkTabs()); return; }
    tab = key; history.replaceState(null, '', '#subjects/' + key); route();
  });
  tabsHolder.append(mkTabs());
  root.append(head, ui.panel(tabsHolder), h('div', { class: 'st-gap' }, body));
  const route = () => { dirty.fn = () => false; body.replaceChildren(); (tab === 'catalogue' ? renderCatalogue : renderCoefficients)(); };

  /* ============ 1. Catalogue ============ */
  function renderCatalogue() {
    const state = { q: '', cycle: '', status: 'active', sort: 'code', dir: 1, page: 1 };
    const metricsBox = h('div'); const filterBar = h('div', { class: 'st-filters' }); const box = h('div', { class: 'st-table-wrap' }); const foot = h('div');
    const q = h('input', { type: 'search', placeholder: tr('Rechercher par code ou nom'), 'aria-label': tr('Rechercher') });
    let filtered = [];
    const mk = (key, all, items) => { const s = h('select', { 'aria-label': all }); optionList(s, items, all); s.value = state[key]; s.addEventListener('change', () => { state[key] = s.value; state.page = 1; draw(); }); return s; };
    const statusSel = mk('status', tr('Toutes'), [['active', tr('Actives')], ['archived', tr('Archivées')]]);
    const reset = ui.button('', tr('Réinitialiser'), () => { Object.assign(state, { q: '', cycle: '', status: 'active', page: 1 }); q.value = ''; cycleSel.value = ''; statusSel.value = 'active'; draw(); }, 'sm');
    const cycleSel = mk('cycle', tr('Tous les cycles'), CYCLES.filter(([k]) => levels.some((l) => l.cycle === k)).map(([k, l]) => [k, tr(l)]));
    filterBar.append(ui.search(q), cycleSel, statusSel, h('span', { class: 'st-spacer' }), reset);
    let timer; q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = q.value; state.page = 1; draw(); }, 200); });
    const sortVal = { code: (s) => s.code || '', name: (s) => s.name, ar: (s) => s.name_ar || '', cycles: (s) => cyclesOf(s.id).join(','), status: (s) => (s.archived ? 1 : 0) };

    function exportCsv() {
      ui.download(`matieres-${new Date().toISOString().slice(0, 10)}.csv`, ui.toCsv([['Code', 'Nom', 'Nom arabe', 'Cycles', 'Statut'], ...filtered.map((s) => [s.code, s.name, s.name_ar, cyclesOf(s.id).map(cycleLabel).join(' | '), s.archived ? 'Archivée' : 'Active'])]));
    }
    function openForm(s) {
      const code = h('input', { type: 'text', maxlength: 20, autocomplete: 'off', value: s?.code || '' });
      const name = h('input', { type: 'text', autocomplete: 'off', value: s?.name || '' });
      const ar = h('input', { type: 'text', dir: 'rtl', autocomplete: 'off', value: s?.name_ar || '' });
      ui.form({ title: s ? tr('Modifier la matière') : tr('Nouvelle matière'), drawer: true, nodes: [h('div', { class: 'st-grid' }, field('Code', code), field('Nom français', name, true), field('Nom arabe', ar))],
        onSave: async () => {
          const bodyData = { name: name.value.trim(), name_ar: ar.value.trim() || null, code: code.value.trim().toUpperCase() || null };
          if (!bodyData.name) throw new Error(tr('Nom français') + ' : champ requis');
          if (s) await api(`/subjects/${s.id}`, { method: 'PUT', body: bodyData }); else await api('/subjects', { method: 'POST', body: bodyData });
          toast(tr('Enregistré')); await loadAll(); draw();
        } });
    }
    async function consult(s) {
      const u = await api(`/subjects/${s.id}/usage`);
      ui.form({ title: `${s.code ? s.code + ' · ' : ''}${s.name}`, nodes: [h('div', { class: 'st-kpis' }, ...[[tr('Niveau'), u.levels.length], [tr('Classes'), u.classes.length], [tr('Évaluations'), u.grades], [tr('Cours'), u.timetable]].map(([l, v]) => h('div', {}, h('span', {}, l), h('b', {}, v)))),
        h('p', { class: 'st-muted' }, [s.name_ar, s.archived ? tr('Archivée') : tr('Active')].filter(Boolean).join(' · ')),
        h('div', { class: 'st-sub' }, tr('Configuration')), u.levels.length ? ui.table([tr('Année'), tr('Niveau'), tr('Filière'), [tr('Coefficient'), 'right'], [tr('Heures / semaine'), 'right'], tr('Type')], u.levels.map((x) => h('tr', {}, h('td', {}, x.year), h('td', {}, x.level), h('td', {}, x.track || '—'), h('td', { class: 'right' }, x.coef), h('td', { class: 'right' }, x.hours_week ?? '—'), h('td', {}, x.mandatory ? tr('Obligatoire') : tr('Facultative'))))) : h('p', { class: 'st-muted' }, tr('Aucune')),
        h('div', { class: 'st-sub' }, tr('Classes')), u.classes.length ? ui.table([tr('Classes'), tr('Année'), tr('Enseignant')], u.classes.map((x) => h('tr', {}, h('td', {}, h('a', { class: 'ui-link', href: `#classes/${x.id}` }, x.name)), h('td', {}, x.year), h('td', {}, x.teacher || '—')))) : h('p', { class: 'st-muted' }, tr('Aucune'))] });
    }
    function assign(s) {
      const year = h('select', {}); optionList(year, years.map((y) => [y.id, y.label])); year.value = String(current?.id || '');
      const list = h('div');
      const draw2 = () => {
        const y = Number(year.value);
        const rows = levels.map((l) => {
          const cur = ls.find((x) => x.subject_id === s.id && x.level_id === l.id && x.year_id === y && x.track === '');
          const on = h('input', { type: 'checkbox', checked: cur ? true : null, 'aria-label': l.name });
          const coef = h('input', { type: 'number', step: '0.5', min: '0', value: cur?.coef ?? '', disabled: !cur, 'aria-label': tr('Coefficient') });
          const hrs = h('input', { type: 'number', step: '0.5', min: '0', value: cur?.hours_week ?? '', disabled: !cur, 'aria-label': tr('Heures / semaine') });
          const kind = h('select', { disabled: !cur, 'aria-label': tr('Type') }, h('option', { value: 1 }, tr('Obligatoire')), h('option', { value: 0 }, tr('Facultative'))); kind.value = cur && !cur.mandatory ? '0' : '1';
          on.addEventListener('change', () => { [coef, hrs, kind].forEach((el) => { el.disabled = !on.checked; }); });
          return { l, cur, on, coef, hrs, kind, tr: h('tr', {}, h('td', {}, on), h('td', {}, `${l.name}`, h('small', { class: 'st-muted' }, ' · ' + cycleLabel(l.cycle))), h('td', {}, coef), h('td', {}, hrs), h('td', {}, kind)) };
        });
        list.replaceChildren(ui.table(['', tr('Niveau'), tr('Coefficient'), tr('Heures / semaine'), tr('Type')], rows.map((r) => r.tr)));
        list.rows = rows;
      };
      year.addEventListener('change', draw2); draw2();
      ui.form({ title: `${tr('Affecter aux niveaux')} — ${s.name}`, saveLabel: tr('Enregistrer'), nodes: [field('Année scolaire', year, true), list, h('p', { class: 'st-muted' }, 'Le coefficient et le volume horaire sont saisis par l’établissement ; aucune valeur officielle n’est préremplie.')],
        onSave: async () => {
          const y = Number(year.value); let n = 0;
          for (const r of list.rows) {
            if (!r.on.checked && !r.cur) continue;
            if (r.on.checked && !(num(r.coef.value) > 0)) throw new Error(`${r.l.name} : coefficient requis (supérieur à 0)`);
            const same = r.on.checked && r.cur && r.cur.coef === num(r.coef.value) && (r.cur.hours_week ?? 0) === (num(r.hrs.value) || 0) && !!r.cur.mandatory === (r.kind.value === '1');
            if (same || (!r.on.checked && !r.cur)) continue;
            try { await api('/level_subjects/bulk', { method: 'POST', body: { year_id: y, level_id: r.l.id, track: '', rows: r.on.checked ? [{ subject_id: s.id, coef: num(r.coef.value), hours_week: num(r.hrs.value) || 0, mandatory: Number(r.kind.value) }] : [], remove: r.on.checked ? [] : [s.id] } }); n++; }
            catch (e) { await loadAll(); draw(); throw new Error(`${r.l.name} : ${e.message}`); }
          }
          await loadAll(); draw(); toast(`${tr('Enregistré')} (${n})`);
        } });
    }
    async function setArchived(s, value) {
      if (!await ui.ask(`${s.name} — ${value ? 'La matière reste dans l’historique mais ne pourra plus être affectée à de nouveaux niveaux.' : 'La matière redevient disponible.'}`, { title: value ? tr('Archiver') : tr('Restaurer'), confirmLabel: value ? tr('Archiver') : tr('Restaurer') })) return;
      await api(`/subjects/${s.id}`, { method: 'PUT', body: { archived: value ? 1 : 0 } });
      toast(tr(value ? 'Matière archivée' : 'Matière restaurée')); await loadAll(); draw();
    }
    function openImport() {
      const file = h('input', { type: 'file', accept: '.csv,text/csv' });
      const preview = h('div', { class: 'st-muted' }, 'Colonnes : Code ; Nom ; Nom arabe');
      let valid = [];
      file.addEventListener('change', async () => {
        valid = [];
        const table = ui.parseCsv(await file.files[0].text());
        const header = (table[0] || []).map(norm);
        const col = (...n) => header.findIndex((x) => n.includes(x));
        const idx = { code: col('code'), name: col('nom', 'nom francais', 'name', 'matiere'), ar: col('nom arabe', 'arabe', 'name ar') };
        if (idx.name < 0) { preview.replaceChildren(ui.alertBox('Colonne obligatoire : Nom')); return; }
        const names = new Set(subjects.map((s) => norm(s.name))), codes = new Set(subjects.map((s) => (s.code || '').toUpperCase()).filter(Boolean));
        const rows = table.slice(1).map((r, i) => {
          const name = (r[idx.name] || '').trim(), code = idx.code >= 0 ? (r[idx.code] || '').trim().toUpperCase() : '', ar = idx.ar >= 0 ? (r[idx.ar] || '').trim() : '';
          let st = ['OK', 'ok'];
          if (!name) st = ['Nom requis', 'bad']; else if (names.has(norm(name))) st = ['Doublon de nom (ignoré)', 'bad']; else if (code && codes.has(code)) st = ['Doublon de code (ignoré)', 'bad'];
          else { names.add(norm(name)); if (code) codes.add(code); valid.push({ name, code: code || null, name_ar: ar || null }); }
          return h('tr', {}, h('td', {}, i + 2), h('td', {}, code), h('td', {}, name), h('td', {}, pill(st[0], st[1])));
        });
        preview.replaceChildren(h('p', {}, `${valid.length} / ${rows.length}`), ui.table(['#', tr('Code'), tr('Nom français'), tr('Statut')], rows));
      });
      ui.form({ title: tr('Importer des matières'), saveLabel: tr('Importer'), nodes: [file, preview], onSave: async () => {
        if (!valid.length) throw new Error('Aucune ligne valide');
        let n = 0;
        try { for (const b of valid) { await api('/subjects', { method: 'POST', body: b }); n++; } } catch (e) { await loadAll(); draw(); throw new Error(`${n} / ${valid.length} — ${e.message}`); }
        toast(`${n} ✓`); await loadAll(); draw();
      } });
    }
    const menuItems = (s) => [{ icon: 'Eye', label: tr('Consulter'), run: () => consult(s) },
      ...(canWrite ? [{ icon: 'Pencil', label: tr('Modifier'), run: () => openForm(s) }, { icon: 'Settings2', label: tr('Affecter aux niveaux'), disabled: !!s.archived, run: () => assign(s) }, '-',
        s.archived ? { icon: 'ArchiveRestore', label: tr('Restaurer'), run: () => setArchived(s, false) } : { icon: 'Archive', label: tr('Archiver'), run: () => setArchived(s, true) }] : [])];

    function draw() {
      const needle = norm(state.q);
      filtered = subjects.filter((s) => (state.status === '' || (state.status === 'archived' ? s.archived : !s.archived)) && (!state.cycle || cyclesOf(s.id).includes(state.cycle)) && (!needle || norm(`${s.code || ''} ${s.name} ${s.name_ar || ''}`).includes(needle)));
      const get = sortVal[state.sort];
      filtered.sort((a, b) => collator.compare(String(get(a)), String(get(b))) * state.dir || collator.compare(a.name, b.name));
      head.subtitle.textContent = `${subjects.filter((s) => !s.archived).length} ${tr('matières')}`;
      if (!filtered.length) { box.replaceChildren(ui.empty(tr(subjects.length ? 'Aucun résultat' : 'Aucune matière'), subjects.length ? tr('Modifiez la recherche ou les filtres.') : '', 'BookOpen', !subjects.length && canWrite ? ui.button('Plus', tr('Nouvelle matière'), () => openForm(null), 'primary') : '')); foot.replaceChildren(); return; }
      const pages = Math.max(1, Math.ceil(filtered.length / SIZE)); state.page = Math.min(state.page, pages);
      const th = (key, label) => { const on = state.sort === key; return h('th', { 'aria-sort': on ? (state.dir === 1 ? 'ascending' : 'descending') : 'none' }, h('button', { class: 'st-sort', type: 'button', 'aria-pressed': String(on), onclick: () => { if (on) state.dir = -state.dir; else { state.sort = key; state.dir = 1; } draw(); } }, label, icon(on ? (state.dir === 1 ? 'ChevronUp' : 'ChevronDown') : 'ChevronsUpDown'))); };
      box.replaceChildren(h('table', { class: 'st-table' }, h('thead', {}, h('tr', {}, th('code', tr('Code')), th('name', tr('Nom français')), th('ar', tr('Nom arabe')), th('cycles', tr('Cycles concernés')), th('status', tr('Statut')), h('th', {}))),
        h('tbody', {}, ...filtered.slice((state.page - 1) * SIZE, state.page * SIZE).map((s) => h('tr', { class: s.archived ? 'archived' : '' },
          h('td', {}, s.code || '—'), h('td', {}, h('div', { class: 'st-person' }, h('button', { class: 'link', type: 'button', onclick: () => consult(s) }, s.name))), h('td', { class: 'st-ar', dir: 'rtl' }, s.name_ar || '—'),
          h('td', {}, cyclesOf(s.id).map(cycleLabel).join(', ') || '—'), h('td', {}, s.archived ? pill(tr('Archivée'), 'mut') : pill(tr('Active'), 'ok')),
          h('td', {}, h('div', { class: 'st-row-actions' }, ui.more(`${tr('Plus d’actions')} · ${s.name}`, () => menuItems(s)))))))));
      foot.replaceChildren(ui.pagination({ total: filtered.length, offset: (state.page - 1) * SIZE, size: SIZE, go: (o) => { state.page = o / SIZE + 1; draw(); } }));
    }
    const actions = h('div', { class: 'st-actions', style: 'justify-content:flex-end;margin-bottom:10px' }, canWrite ? ui.button('Upload', tr('Importer'), openImport) : '', ui.button('Download', tr('Exporter'), exportCsv), canWrite ? ui.button('Plus', tr('Ajouter'), () => openForm(null), 'primary') : '');
    body.append(actions, metricsBox, ui.panel(filterBar, box, foot));
    draw();
  }

  /* ============ 2. Matières et coefficients ============ */
  function renderCoefficients() {
    const state = { year: String(current?.id || ''), cycle: '', level: '', track: '' };
    state.cycle = levels[0]?.cycle || ''; state.level = String(levels.find((l) => l.cycle === state.cycle)?.id || '');
    const extraTracks = new Map(); // filières ajoutées localement (non encore enregistrées)
    let draft = [], baseline = [];
    const isDirty = () => JSON.stringify(draft) !== JSON.stringify(baseline);
    dirty.fn = isDirty;
    const filterBar = h('div', { class: 'st-filters' }); const box = h('div', { class: 'st-table-wrap' }); const foot = h('div', { class: 'st-foot' });
    const key = (x) => `${x.subject_id}`;

    const tracksOf = () => {
      const set = new Set();
      ls.filter((x) => String(x.level_id) === state.level && x.track).forEach((x) => set.add(x.track));
      classes.filter((c) => String(c.level_id) === state.level && c.track).forEach((c) => set.add(c.track));
      (extraTracks.get(state.level) || []).forEach((t) => set.add(t));
      return [...set].sort(collator.compare);
    };
    function readBaseline() {
      const y = Number(state.year), l = Number(state.level);
      baseline = ls.filter((x) => x.year_id === y && x.level_id === l && x.track === state.track)
        .map((x) => ({ subject_id: x.subject_id, coef: String(x.coef), hours: x.hours_week == null ? '' : String(x.hours_week), mandatory: x.mandatory ? 1 : 0, existing: true, removed: false }))
        .sort((a, b) => collator.compare(subjectById.get(a.subject_id)?.name, subjectById.get(b.subject_id)?.name));
      draft = JSON.parse(JSON.stringify(baseline));
    }
    async function confirmLeave() { return !isDirty() || ui.ask('Des modifications non enregistrées seront perdues.', { title: tr('Annuler les modifications'), confirmLabel: tr('Confirmer'), danger: true }); }
    function buildFilters() {
      const mk = (k, all, items, onChange) => { const s = h('select', { 'aria-label': all || k }); optionList(s, items, all); s.value = state[k]; s.addEventListener('change', async () => { if (!await confirmLeave()) { s.value = state[k]; return; } onChange(s.value); }); return s; };
      const levelItems = () => levels.filter((l) => !state.cycle || l.cycle === state.cycle).map((l) => [l.id, l.name]);
      const trackSel = h('select', { 'aria-label': tr('Filière') }); optionList(trackSel, [...tracksOf().map((t) => [t, t]), ['__new', '+ ' + tr('Nouvelle filière')]], tr('Filière commune')); trackSel.value = state.track;
      trackSel.addEventListener('change', async () => {
        if (!await confirmLeave()) { trackSel.value = state.track; return; }
        if (trackSel.value === '__new') {
          const name = await ui.askText(tr('Nouvelle filière'), { title: tr('Nouvelle filière'), confirmLabel: tr('Confirmer') });
          if (!name) { trackSel.value = state.track; return; }
          extraTracks.set(state.level, [...(extraTracks.get(state.level) || []), name]); state.track = name;
        } else state.track = trackSel.value;
        refresh();
      });
      filterBar.replaceChildren(
        mk('year', null, years.map((y) => [y.id, y.label]), (v) => { state.year = v; refresh(); }),
        mk('cycle', null, CYCLES.filter(([k]) => levels.some((l) => l.cycle === k)).map(([k, l]) => [k, tr(l)]), (v) => { state.cycle = v; state.level = String(levels.find((l) => l.cycle === v)?.id || ''); state.track = ''; refresh(); }),
        mk('level', null, levelItems(), (v) => { state.level = v; state.track = ''; refresh(); }), trackSel, h('span', { class: 'st-spacer' }),
        ui.button('Copy', tr('Copier une configuration'), openCopy, 'sm'), ui.button('FileSpreadsheet', tr('Exporter en Excel'), exportExcel, 'sm'), ui.button('Printer', tr('Exporter en PDF'), exportPdf, 'sm'));
    }
    function refresh() { readBaseline(); buildFilters(); draw(); }

    function draw() {
      const kept = draft.filter((r) => !r.removed);
      const totalCoef = kept.reduce((t, r) => t + (num(r.coef) || 0), 0), totalHours = kept.reduce((t, r) => t + (num(r.hours) || 0), 0);
      const dirtyNow = isDirty();
      const save = h('button', { class: 'ui-button primary', type: 'button', disabled: !dirtyNow || !canWrite, onclick: saveAll }, icon('Save'), h('span', {}, tr('Enregistrer les modifications')));
      const cancel = h('button', { class: 'ui-button', type: 'button', disabled: !dirtyNow, onclick: () => { draft = JSON.parse(JSON.stringify(baseline)); draw(); } }, icon('Undo2'), h('span', {}, tr('Annuler les modifications')));
      const add = canWrite ? ui.button('Plus', tr('Ajouter une matière'), openAdd, 'primary') : '';
      const toolbar = h('div', { class: 'st-filters' }, h('b', { class: 'st-title' }, `${levelById.get(Number(state.level))?.name || ''} · ${yearById.get(Number(state.year))?.label || ''}${state.track ? ' · ' + state.track : ''}`), h('span', { class: 'st-spacer' }), canWrite ? [cancel, save, add] : '');
      const rows = draft.map((r) => {
        const s = subjectById.get(r.subject_id);
        const coef = h('input', { type: 'number', step: '0.5', min: '0', value: r.coef, disabled: !canWrite || r.removed, 'aria-label': tr('Coefficient'), 'aria-invalid': r.removed || num(r.coef) > 0 ? 'false' : 'true' });
        const hrs = h('input', { type: 'number', step: '0.5', min: '0', value: r.hours, disabled: !canWrite || r.removed, 'aria-label': tr('Heures / semaine') });
        const kind = h('select', { disabled: !canWrite || r.removed, 'aria-label': tr('Type') }, h('option', { value: 1 }, tr('Obligatoire')), h('option', { value: 0 }, tr('Facultative'))); kind.value = String(r.mandatory);
        coef.addEventListener('input', () => { r.coef = coef.value; coef.setAttribute('aria-invalid', num(r.coef) > 0 ? 'false' : 'true'); totals(); });
        hrs.addEventListener('input', () => { r.hours = hrs.value; totals(); });
        kind.addEventListener('change', () => { r.mandatory = Number(kind.value); toolbarState(); });
        return h('tr', { class: r.removed ? 'archived' : '' }, h('td', {}, s?.name || r.subject_id, s?.code ? h('small', { class: 'st-muted' }, ' · ' + s.code) : '', r.removed ? [' ', pill(tr('À retirer'), 'warn')] : '', !r.existing ? [' ', pill('+', 'ok')] : ''),
          h('td', { class: 'right' }, coef), h('td', { class: 'right' }, hrs), h('td', {}, kind),
          h('td', {}, h('div', { class: 'st-row-actions' }, canWrite ? ui.more(`${tr('Plus d’actions')} · ${s?.name || ''}`, [r.removed ? { icon: 'Undo2', label: tr('Annuler les modifications'), run: () => { r.removed = false; draw(); } }
            : { icon: 'Trash2', label: tr('Retirer du niveau'), danger: true, run: () => { if (r.existing) r.removed = true; else draft.splice(draft.indexOf(r), 1); draw(); } }]) : '')));
      });
      const totalsRow = h('tr', { class: 'st-total' }, h('td', {}, h('b', {}, tr('Total'))), h('td', { class: 'right' }, h('b', { id: 'sb-coef' }, fmt(totalCoef))), h('td', { class: 'right' }, h('b', { id: 'sb-hours' }, fmt(totalHours))), h('td', {}), h('td', {}));
      box.replaceChildren(draft.length ? h('table', { class: 'st-table' }, h('thead', {}, h('tr', {}, h('th', {}, tr('Matière')), h('th', { class: 'right' }, tr('Coefficient')), h('th', { class: 'right' }, tr('Heures / semaine')), h('th', {}, tr('Type')), h('th', {}))), h('tbody', {}, ...rows, totalsRow))
        : ui.empty(tr('Aucune matière affectée à ce niveau'), '', 'BookOpen', canWrite ? h('div', { class: 'st-actions', style: 'justify-content:center;margin-top:8px' }, ui.button('Plus', tr('Ajouter une matière'), openAdd, 'primary'), ui.button('Copy', tr('Copier une configuration'), openCopy)) : ''));
      function totals() { const k = draft.filter((r) => !r.removed); const a = box.querySelector('#sb-coef'), b = box.querySelector('#sb-hours'); if (a) a.textContent = fmt(k.reduce((t, r) => t + (num(r.coef) || 0), 0)); if (b) b.textContent = fmt(k.reduce((t, r) => t + (num(r.hours) || 0), 0)); toolbarState(); }
      function toolbarState() { draw.partial?.(); }
      foot.replaceChildren(h('span', {}, `${kept.length} ${tr('matières')}`), h('span', {}, `${tr('Total')} : ${fmt(totalCoef)} · ${fmt(totalHours)} h`));
      body.querySelector('.sb-toolbar')?.replaceChildren(...toolbar.children);
    }
    draw.partial = () => { const t = body.querySelector('.sb-toolbar'); if (!t) return; const d = isDirty(); t.querySelectorAll('button').forEach((b) => { if (b.textContent.includes(tr('Enregistrer les modifications'))) b.disabled = !d || !canWrite; if (b.textContent.includes(tr('Annuler les modifications'))) b.disabled = !d; }); };

    function validate() {
      const seen = new Set();
      for (const r of draft.filter((x) => !x.removed)) {
        const name = subjectById.get(r.subject_id)?.name;
        if (seen.has(r.subject_id)) throw new Error(`${name} : doublon`);
        seen.add(r.subject_id);
        if (!(num(r.coef) > 0) || num(r.coef) > 100) throw new Error(`${name} : coefficient invalide (supérieur à 0, 100 au plus)`);
        if (r.hours !== '' && !(num(r.hours) >= 0 && num(r.hours) <= 60)) throw new Error(`${name} : volume horaire invalide (0 à 60 h)`);
      }
    }
    async function saveAll() {
      try {
        validate();
        const result = await api('/level_subjects/bulk', { method: 'POST', body: { year_id: Number(state.year), level_id: Number(state.level), track: state.track,
          rows: draft.filter((r) => !r.removed).map((r) => ({ subject_id: r.subject_id, coef: num(r.coef), hours_week: r.hours === '' ? 0 : num(r.hours), mandatory: r.mandatory })), remove: draft.filter((r) => r.removed && r.existing).map((r) => r.subject_id) } });
        await loadAll(); readBaseline(); draw();
        toast(`${tr('Enregistré')} · +${result.added} / −${result.removed}`);
      } catch (e) { toast(e.message, true); }
    }
    function openAdd() {
      const used = new Set(draft.filter((r) => !r.removed).map((r) => r.subject_id));
      const available = subjects.filter((s) => !s.archived && !used.has(s.id)).sort((a, b) => collator.compare(a.name, b.name));
      if (!available.length) { toast(tr('Aucune matière'), true); return; }
      const subject = h('select', {}); optionList(subject, available.map((s) => [s.id, (s.code ? s.code + ' · ' : '') + s.name]));
      const coef = h('input', { type: 'number', step: '0.5', min: '0' }), hrs = h('input', { type: 'number', step: '0.5', min: '0' });
      const kind = h('select', {}, h('option', { value: 1 }, tr('Obligatoire')), h('option', { value: 0 }, tr('Facultative')));
      ui.form({ title: tr('Ajouter une matière'), saveLabel: tr('Ajouter'), nodes: [h('div', { class: 'st-grid' }, h('div', { class: 'full' }, field('Matière', subject, true)), field('Coefficient', coef, true), field('Heures / semaine', hrs), field('Type', kind))],
        onSave: async () => {
          if (!(num(coef.value) > 0)) throw new Error(tr('Coefficient') + ' : valeur supérieure à 0 requise');
          if (hrs.value !== '' && !(num(hrs.value) >= 0)) throw new Error(tr('Heures / semaine') + ' : valeur invalide');
          const sid = Number(subject.value); const back = draft.find((r) => r.subject_id === sid);
          if (back) Object.assign(back, { coef: coef.value, hours: hrs.value, mandatory: Number(kind.value), removed: false });
          else draft.push({ subject_id: sid, coef: coef.value, hours: hrs.value, mandatory: Number(kind.value), existing: false, removed: false });
          draft.sort((a, b) => collator.compare(subjectById.get(a.subject_id)?.name, subjectById.get(b.subject_id)?.name)); draw();
        } });
    }
    function openCopy() {
      const prev = years.filter((y) => y.label < (yearById.get(Number(state.year))?.label || '')).sort((a, b) => collator.compare(b.label, a.label))[0];
      const year = h('select', {}); optionList(year, years.map((y) => [y.id, y.label])); year.value = String(prev?.id || state.year);
      const level = h('select', {}); optionList(level, levels.map((l) => [l.id, `${cycleLabel(l.cycle)} — ${l.name}`])); level.value = state.level;
      const track = h('select', {}); const fill = () => { const y = Number(year.value), l = Number(level.value); optionList(track, [...new Set(ls.filter((x) => x.year_id === y && x.level_id === l).map((x) => x.track))].map((t) => [t, t || tr('Filière commune')])); track.value = ls.some((x) => x.year_id === y && x.level_id === l && x.track === state.track) ? state.track : (track.options[0]?.value ?? ''); };
      year.addEventListener('change', fill); level.addEventListener('change', fill); fill();
      const over = h('input', { type: 'checkbox' });
      ui.form({ title: tr('Copier une configuration'), saveLabel: tr('Copier une configuration'), nodes: [h('div', { class: 'st-grid' }, field('Année source', year, true), field('Niveau source', level, true), field('Filière', track)), h('label', { class: 'st-pick-row' }, over, tr('Écraser les valeurs existantes')),
        h('p', { class: 'st-muted' }, 'Les valeurs copiées apparaissent dans le tableau ; elles ne sont enregistrées qu’avec « Enregistrer les modifications ».')],
        onSave: async () => {
          const src = ls.filter((x) => x.year_id === Number(year.value) && x.level_id === Number(level.value) && x.track === track.value);
          if (!src.length) throw new Error(tr('Aucune matière affectée à ce niveau'));
          let n = 0;
          for (const x of src) {
            if (subjectById.get(x.subject_id)?.archived) continue;
            const mine = draft.find((r) => r.subject_id === x.subject_id);
            const values = { coef: String(x.coef), hours: x.hours_week == null ? '' : String(x.hours_week), mandatory: x.mandatory ? 1 : 0 };
            if (mine) { if (mine.removed || over.checked) { Object.assign(mine, values, { removed: false }); n++; } } else { draft.push({ subject_id: x.subject_id, ...values, existing: false, removed: false }); n++; }
          }
          draft.sort((a, b) => collator.compare(subjectById.get(a.subject_id)?.name, subjectById.get(b.subject_id)?.name)); draw(); toast(`${n} ✓`);
        } });
    }
    function sheetRows() {
      const l = levelById.get(Number(state.level)), y = yearById.get(Number(state.year));
      const kept = baseline.filter((r) => r.existing);
      return { l, y, rows: kept.map((r) => [subjectById.get(r.subject_id)?.code || '', subjectById.get(r.subject_id)?.name || '', subjectById.get(r.subject_id)?.name_ar || '', num(r.coef), r.hours === '' ? '' : num(r.hours), r.mandatory ? tr('Obligatoire') : tr('Facultative')]) };
    }
    async function exportGuard() { if (isDirty()) { toast('Enregistrez ou annulez les modifications avant l’export.', true); return false; } return true; }
    async function exportExcel() {
      if (!await exportGuard()) return;
      const { l, y, rows } = sheetRows();
      const total = [tr('Total'), '', '', rows.reduce((t, r) => t + (r[3] || 0), 0), rows.reduce((t, r) => t + (r[4] || 0), 0), ''];
      exportWorkbook([[`${l?.name || ''} — ${y?.label || ''}${state.track ? ' — ' + state.track : ''}`], [], [tr('Code'), tr('Matière'), tr('Nom arabe'), tr('Coefficient'), tr('Heures / semaine'), tr('Type')], ...rows, total], 'Coefficients', lang() === 'ar', `coefficients-${(l?.code || 'niveau')}-${y?.label || ''}.xlsx`);
    }
    async function exportPdf() {
      if (!await exportGuard()) return;
      const { l, y, rows } = sheetRows();
      ui.printSheet(h('div', {}, h('h1', {}, `${tr('Matières et coefficients')} · ${l?.name || ''}`), h('p', { class: 'st-muted' }, `${y?.label || ''}${state.track ? ' · ' + state.track : ''}`),
        h('table', {}, h('thead', {}, h('tr', {}, ...[tr('Code'), tr('Matière'), tr('Nom arabe'), tr('Coefficient'), tr('Heures / semaine'), tr('Type')].map((x) => h('th', {}, x)))),
          h('tbody', {}, ...rows.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c ?? ''))), ), h('tr', {}, h('td', {}, h('b', {}, tr('Total'))), h('td'), h('td'), h('td', {}, h('b', {}, fmt(rows.reduce((t, r) => t + (r[3] || 0), 0)))), h('td', {}, h('b', {}, fmt(rows.reduce((t, r) => t + (r[4] || 0), 0)))), h('td')))),
        h('p', { class: 'st-muted' }, `${tr('Imprimé le')} ${new Date().toLocaleDateString('fr-FR')}`)));
    }
    body.append(ui.panel(filterBar), h('div', { class: 'st-gap' }, ui.panel(h('div', { class: 'st-filters sb-toolbar' }), box, foot)));
    readBaseline(); buildFilters(); draw();
  }

  route();
  head.subtitle.textContent = `${subjects.filter((s) => !s.archived).length} ${tr('matières')}`;
}
