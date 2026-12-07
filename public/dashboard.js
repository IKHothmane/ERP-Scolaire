import { dialog, icon, preferences, savePreference } from './workspace.js';

export async function renderDashboard(root, { h, api, t, user, year, allowed, lang, cycleNames, refresh }) {
  const number = new Intl.NumberFormat(lang === 'ar' ? 'ar-MA' : 'fr-MA', { maximumFractionDigits: 1 });
  const mad = new Intl.NumberFormat(lang === 'ar' ? 'ar-MA' : 'fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 2 });
  const fmtDate = (value) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA' : 'fr-MA', { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(value.length === 10 ? value + 'T00:00:00Z' : value.replace(' ', 'T') + 'Z'));
  const pct = (value, total) => total ? number.format(value / total * 100) + ' %' : '—';
  const filters = { cycle: '', class: '', period: '0', ...preferences(user, 'dashboard-filters:' + year, {}) };
  const query = new URLSearchParams({ view: 'overview', ...filters });
  if (year) query.set('year', year);
  let d;
  try {
    d = await api('/dashboard?' + query);
  } catch (error) {
    if (error.status !== 400 || !filters.class) throw error;
    filters.class = '';
    savePreference(user, 'dashboard-filters:' + year, filters);
    query.delete('class');
    d = await api('/dashboard?' + query);
  }
  if (!root.isConnected) return;
  let hidden = preferences(user, 'dashboard-hidden', []);
  const title = t('Tableau de bord');
  const widgets = [];
  const sheet = [[title, d.year?.label ?? ''], [t('Période'), d.start && d.end ? d.start + ' – ' + d.end : '']];
  const textButton = (label, glyph, action) => h('button', { class: 'ui-button', onclick: action }, icon(glyph), t(label));
  const jump = (key, label, glyph = 'ArrowUpRight') => allowed.has(key)
    ? h('a', { class: 'ui-link', href: '#' + key }, t(label), icon(glyph)) : null;
  const empty = (label = 'Aucune donnée pour cette période') => h('p', { class: 'empty-state' }, t(label));
  const stat = (label, value, glyph, key) => {
    sheet.push([t(label), value]);
    return h(key && allowed.has(key) ? 'a' : 'div', { class: 'metric', href: key && allowed.has(key) ? '#' + key : null },
      h('div', { class: 'metric-label' }, icon(glyph), t(label)), h('strong', {}, number.format(value)));
  };
  const panel = (id, label, body, { link, sub = '', wide = false } = {}) => {
    widgets.push([id, label]);
    return h('section', { class: 'dash-panel' + (wide ? ' panel-wide' : ''), 'data-widget': id, hidden: hidden.includes(id) },
      h('header', { class: 'panel-header' }, h('div', {}, h('h2', {}, t(label)), sub && h('p', {}, t(sub))), link),
      h('div', { class: 'panel-body' }, body));
  };
  const rows = (items) => h('dl', { class: 'data-rows' }, items.map(([label, value, kind]) =>
    h('div', {}, h('dt', {}, t(label)), h('dd', { class: kind ?? '' }, value))));
  const scopeSelect = (name, label, choices) => {
    const select = h('select', { 'aria-label': t(label), onchange: () => {
      filters[name] = select.value;
      if (name === 'cycle') filters.class = '';
      savePreference(user, 'dashboard-filters:' + year, filters);
      refresh();
    } }, choices.map(([value, label]) => h('option', { value: String(value) }, t(label))));
    select.value = filters[name];
    return h('label', {}, t(label), select);
  };

  const personalize = textButton('Personnaliser', 'SlidersHorizontal', () => {
    const choices = h('div', { class: 'widget-choices' }, widgets.map(([id, label]) =>
      h('label', {}, h('input', { type: 'checkbox', checked: !hidden.includes(id), onchange: (event) => {
        hidden = event.target.checked ? hidden.filter((key) => key !== id) : [...hidden, id];
        savePreference(user, 'dashboard-hidden', hidden);
        root.querySelector('[data-widget="' + id + '"]').hidden = !event.target.checked;
      } }), t(label))));
    dialog(h, t('Personnaliser'), choices, personalize);
  });
  const exportButton = h('details', { class: 'export-menu' },
    h('summary', { class: 'ui-button' }, icon('Download'), t('Exporter'), icon('ChevronDown')),
    h('div', { class: 'account-menu' },
      h('button', { onclick: () => { exportButton.open = false; window.print(); } }, icon('FileText'), t('Imprimer / PDF')),
      h('button', { onclick: async () => {
        exportButton.open = false;
        try {
          const { exportWorkbook } = await import('./workbook.js');
          exportWorkbook(sheet, title, lang === 'ar');
        } catch (error) { root.prepend(h('p', { class: 'err', role: 'alert' }, error.message)); }
      } }, icon('Download'), 'Excel (.xlsx)')));
  const subtitle = d.start && d.end ? fmtDate(d.start) + ' – ' + fmtDate(d.end) : d.year?.label;
  root.classList.add('dashboard');
  root.append(h('div', { class: 'dashboard-title' }, h('div', {},
    h('h1', {}, title), subtitle && h('p', {}, subtitle)),
    h('div', { class: 'dashboard-actions noprint' }, personalize, exportButton)));
  root.append(h('div', { class: 'dashboard-filter noprint' },
    h('span', { class: 'filter-caption' }, icon('SlidersHorizontal'), t('Filtres')),
    d.options && scopeSelect('cycle', 'Cycle', [['', 'Tous les cycles'], ...Object.entries(cycleNames)]),
    d.options && scopeSelect('class', 'Classe', [['', 'Toutes les classes'], ...d.options
      .filter((item) => !filters.cycle || item.cycle === filters.cycle).map((item) => [item.id, item.name])]),
    scopeSelect('period', 'Période', [['0', 'Année entière'], ['1', 'Semestre 1'], ['2', 'Semestre 2']])));

  if (['trial', 'unlicensed'].includes(d.license?.status)) root.append(h('aside', { class: 'dash-alert', role: 'status' },
    icon('CircleAlert'), h('span', {}, d.license.status === 'trial'
      ? t('Licence d’évaluation') + ' · ' + number.format(d.license.days_left) + ' ' + t('jours restants')
      : t('Licence expirée · lecture seule')), jump('license', 'Gérer la licence')));
  const grid = h('div', { class: 'dashboard-grid' });
  const charts = [];
  function series(data, label, currency = false) {
    sheet.push([], [t('Mois'), t(label)], ...data.map((row) => [row.month, row.total]));
    if (!data.length) return empty();
    const chart = h('canvas', { role: 'img', 'aria-label': t(label), dir: 'ltr' });
    const details = h('details', { class: 'chart-values' }, h('summary', {}, t('Voir les valeurs')),
      rows(data.map(({ month, total }) => [month, currency ? mad.format(total) : number.format(total)])));
    charts.push([chart, data, label, currency]);
    return [h('div', { class: 'chart-frame' }, chart), details];
  }
  if (d.counts) {
    const metrics = [['Élèves', 'students', 'GraduationCap'], ['Parents', 'parents', 'ContactRound'],
      ['Enseignants', 'teachers', 'Users'], ['Personnel', 'staff', 'BriefcaseBusiness'], ['Classes', 'classes', 'School']];
    root.append(h('section', { class: 'dashboard-metrics', 'aria-label': t('Effectifs') },
      metrics.filter(([, key]) => key in d.counts).map(([label, key, glyph]) => stat(label, d.counts[key], glyph, key))));
  }
  if (d.finance) {
    const f = d.finance;
    const financeRows = [['Facturé', f.billed], ['Encaissé', f.collected], ['Reste à encaisser', f.outstanding],
      ['Échéances futures', f.forecast]];
    sheet.push([], ...financeRows.map(([label, value]) => [t(label), value]), [t('Taux de recouvrement'), pct(f.collected, f.billed)], [t('Factures en retard'), f.overdue]);
    grid.append(panel('payments', 'Encaissements mensuels', series(f.months, 'Encaissements mensuels', true),
      { wide: true, sub: 'Paiements valides par mois · MAD', link: jump('finance', 'Finances') }),
    panel('finance', 'Situation financière', [
      h('div', { class: 'rate-head' }, h('span', {}, t('Taux de recouvrement')), h('strong', {}, pct(f.collected, f.billed))),
      f.billed > 0 && h('meter', { min: 0, max: 100, value: Math.max(0, Math.min(100, f.collected / f.billed * 100)), 'aria-label': t('Taux de recouvrement') }),
      rows(financeRows.map(([label, val]) => [label, mad.format(val)])),
    ], { sub: 'Factures émises sur la période' }));
  }
  if (d.by_level) {
    const max = Math.max(1, ...d.by_level.map((item) => item.n));
    const levels = d.by_level.map(({ name, name_ar, n }) => {
      const label = (lang === 'ar' && name_ar) || name;
      sheet.push([label, n]);
      return h('div', { class: 'enrollment-row' }, h('span', {}, label),
        h('meter', { min: 0, max, value: n, 'aria-label': label }), h('b', {}, number.format(n)));
    });
    grid.append(panel('population', 'Effectifs par niveau', [
      h('div', { class: 'cycle-totals' }, d.by_cycle.map(({ cycle, n }) =>
        h('div', {}, h('span', {}, t(cycleNames[cycle])), h('b', {}, number.format(n))))),
      levels.length ? h('div', { class: 'enrollment-bars' }, levels) : empty(),
    ], { wide: true, link: jump('classes', 'Classes') }));
    grid.append(panel('enrollments', 'Évolution des inscriptions', series(d.enrollments, 'Évolution des inscriptions'),
      { sub: 'Dates d’entrée enregistrées' }));
  }
  if (d.attendance) {
    const { absences, delays, rate, sessions } = d.attendance;
    const presence = rate == null ? '—' : pct(rate, 1);
    sheet.push([t('Absences'), absences], [t('Retards'), delays], [t('Taux de présence'), presence]);
    grid.append(panel('attendance', 'Présence', [
      rows([['Absences', number.format(absences)], ['Retards', number.format(delays)], ['Taux de présence', presence],
        ['Appels comptabilisés', number.format(sessions)]]),
      rate == null && h('p', { class: 'panel-note' }, t('Aucun appel avec effectif enregistré.')),
    ], { link: jump('attendance', 'Absences') }));
  }
  if (d.results) {
    const { passing, graded } = d.results;
    sheet.push([t('Élèves évalués'), graded], [t('Moyenne ≥ 10/20'), passing]);
    grid.append(panel('results', 'Résultats scolaires', rows([['Taux de réussite', pct(passing, graded)],
      ['Élèves évalués', number.format(graded)], ['Moyenne ≥ 10/20', number.format(passing)]]),
    { link: jump('bulletins', 'Bulletins') }));
  }
  if (d.finance) grid.append(panel('forecast', 'Prévisions d’encaissement',
    series(d.finance.projected, 'Prévisions d’encaissement', true),
    { sub: 'Soldes dus par mois d’échéance · MAD' }));
  if (d.finance || d.backup_warnings?.length) grid.append(panel('alerts', 'Alertes et impayés', [
    ...(d.backup_warnings || []).map((warning) => h('p', { class: 'dash-alert' }, icon('CircleAlert'), warning)),
    d.finance && rows([['Factures en retard', number.format(d.finance.overdue), d.finance.overdue ? 'text-alert' : ''],
      ['Montant en retard', mad.format(d.finance.overdue_amount), d.finance.overdue ? 'text-alert' : '']]),
    jump('finance', 'Consulter les factures'),
    d.backup_warnings?.length && jump('backups', 'Sauvegardes'),
  ]));
  const calendar = [...d.calendar, ...(d.finance?.due || []).map((item) => ({ ...item, label: 'Échéances à encaisser' }))]
    .sort((a, b) => a.date.localeCompare(b.date));
  sheet.push([], [t('Calendrier scolaire')], ...calendar.map((item) => [item.date, t(item.label), item.amount ?? '']));
  grid.append(panel('calendar', 'Calendrier scolaire', calendar.length ? h('ol', { class: 'agenda' }, calendar.map((item) =>
    h('li', {}, h('time', { datetime: item.date }, fmtDate(item.date)), item.page ? jump(item.page, item.label) : h('span', {}, t(item.label)),
      item.amount != null && h('b', {}, mad.format(item.amount))))) : empty(), { link: jump('timetable', 'Emploi du temps') }));
  if (d.finance || d.loans_open != null) grid.append(panel('tasks', 'Tâches administratives', [
    d.finance && h('div', { class: 'task-line' }, icon('ListTodo'), h('span', {}, t('Suivre les factures en retard')), h('b', {}, d.finance.overdue)),
    d.loans_open != null && h('div', { class: 'task-line' }, icon('BookOpen'), h('span', {}, t('Suivre les prêts en cours')), h('b', {}, d.loans_open)),
    h('div', { class: 'quick-links' }, jump('finance', 'Finances'), jump('library', 'Bibliothèque')),
  ]));
  if (d.activity) grid.append(panel('activity', 'Activités récentes', d.activity.length
    ? h('div', { class: 'feed' }, d.activity.map((item) => h('article', {}, h('b', {}, t(item.action), ' · ', t(item.entity ?? '')),
      h('time', { datetime: item.at }, fmtDate(item.at))))) : empty(), { link: jump('audit', "Journal d'activité") }));
  if (d.children) grid.append(panel('children', user.role === 'parent' ? 'Mes enfants' : 'Mon dossier',
    d.children.length ? rows(d.children.map((c) => [c.first_name + ' ' + c.last_name, c.class_name || '—'])) : empty(),
    { wide: true, link: jump('bulletins', 'Bulletins') }));
  if (d.family) {
    sheet.push([t('Solde à régler'), d.family.outstanding]);
    grid.append(panel('billing', 'Scolarité et paiements', rows([['Solde à régler', mad.format(d.family.outstanding)]]),
      { link: jump('finance', 'Finances'), sub: 'Factures émises sur la période' }));
  }
  if (d.classes) grid.append(panel('teaching', 'Mes classes', d.classes.length
    ? h('ul', { class: 'class-list' }, d.classes.map((item) => h('li', {}, item.name))) : empty(),
    { wide: true, link: jump('timetable', 'Emploi du temps') }));
  grid.append(panel('announcements', 'Annonces', d.announcements.length
    ? h('div', { class: 'feed' }, d.announcements.map((a) => h('article', {},
      h('b', {}, a.title), h('time', { datetime: a.created_on }, fmtDate(a.created_on)), h('p', {}, a.body))))
    : empty('Aucune annonce'), { link: jump('announcements', 'Annonces') }));
  const quickKeys = ['students', 'attendance', 'grades', 'finance', 'bulletins', 'timetable'].filter((key) => allowed.has(key));
  grid.append(panel('quick', 'Actions rapides', h('div', { class: 'quick-links' },
    quickKeys.map((key) => jump(key, allowed.get(key))))));
  root.append(grid);
  for (const [canvas, data, label, currency] of charts) {
    const font = { family: lang === 'ar' ? '"IBM Plex Sans Arabic", Inter, sans-serif' : 'Inter, sans-serif', size: 11 };
    const formatter = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA' : 'fr-MA', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    const chart = new window.Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.map((item) => formatter.format(new Date(item.month + '-01T00:00:00Z'))),
        datasets: [{ label: t(label), data: data.map((item) => item.total), backgroundColor: '#183E65', maxBarThickness: 38, borderRadius: 3 }],
      },
      options: {
        animation: false, responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { rtl: lang === 'ar',
          callbacks: { label: (item) => currency ? mad.format(item.parsed.y) : number.format(item.parsed.y) } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#667085', font, maxRotation: 0, autoSkip: true } },
          y: { beginAtZero: true, grid: { color: '#E0E4E9' }, border: { display: false }, ticks: { color: '#667085', font, maxTicksLimit: 5 } },
        },
      },
    });
    root.cleanupCharts ??= [];
    root.cleanupCharts.push(() => chart.destroy());
  }
}
