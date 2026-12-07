/* Import des élèves : fichier XLSX/CSV, correspondance, validation, importation. */
import { exportWorkbook } from './workbook.js';
import { parseCsv, toCsv, download } from './csv.js';

const AR = {
  'Import Massar': 'استيراد مسار', 'Import des élèves depuis Excel ou CSV': 'استيراد التلاميذ من Excel أو CSV', 'Fichier': 'الملف', 'Correspondance': 'مطابقة الأعمدة', 'Validation': 'التحقق', 'Importation': 'الاستيراد',
  'Glissez un fichier XLSX ou CSV ici': 'اسحب ملف XLSX أو CSV هنا', 'Choisir un fichier': 'اختيار ملف', 'Télécharger le modèle Excel': 'تنزيل نموذج Excel', 'Historique des importations': 'سجل الاستيراد',
  'Année scolaire': 'السنة الدراسية', 'Correspondance des colonnes': 'مطابقة الأعمدة', 'Correspondance des classes': 'مطابقة الأقسام', 'Aperçu': 'معاينة', 'Ignorer': 'تجاهل', 'Automatique': 'تلقائي', 'Précédent': 'السابق', 'Suivant': 'التالي',
  'Code Massar': 'رمز مسار', 'Nom': 'النسب', 'Prénom': 'الاسم', 'Sexe': 'الجنس', 'Date de naissance': 'تاريخ الازدياد', 'Lieu de naissance': 'مكان الازدياد', 'Classe': 'القسم', 'Adresse': 'العنوان', 'Nom tuteur': 'اسم ولي الأمر', 'Téléphone': 'الهاتف',
  'Valides': 'صالحة', 'Doublons': 'مكررة', 'Erreurs': 'أخطاء', 'Toutes': 'الكل', 'Ligne': 'السطر', 'Élève': 'التلميذ', 'Décision': 'القرار', 'Parent existant': 'ولي أمر موجود', 'Créer': 'إنشاء',
  'Ne pas modifier': 'عدم التغيير', 'Compléter les champs vides': 'إكمال الحقول الفارغة', 'Remplacer par le fichier': 'استبدال بمحتوى الملف', 'Rattacher': 'ربط', 'Rattacher tous les parents proposés': 'ربط كل أولياء الأمور المقترحين',
  'Créer les parents inconnus pour les nouveaux élèves': 'إنشاء أولياء الأمور الجدد', 'Importer les lignes valides et ignorer les erreurs': 'استيراد السطور الصالحة وتجاهل الأخطاء', 'Télécharger les erreurs': 'تنزيل الأخطاء',
  'Je confirme l’importation': 'أؤكد الاستيراد', 'Importer': 'استيراد', 'À créer': 'للإنشاء', 'À mettre à jour': 'للتحديث', 'Ignorés': 'متجاهلة', 'Créés': 'تم إنشاؤها', 'Mis à jour': 'تم تحديثها', 'Parents rattachés': 'أولياء مرتبطون', 'Import terminé': 'انتهى الاستيراد', 'Nouvel import': 'استيراد جديد',
  'Changements': 'التغييرات', 'Aucun changement': 'لا تغيير', 'Remplacements à confirmer': 'استبدالات للتأكيد', 'Je confirme le remplacement des valeurs ci-dessus': 'أؤكد استبدال القيم أعلاه',
  'Date': 'التاريخ', 'Auteur': 'المنفذ', 'Lignes': 'السطور', 'Aucun import': 'لا يوجد استيراد', 'Fichier illisible ou trop volumineux (5 Mo maximum)': 'ملف غير مقروء أو كبير (5 ميغا كحد أقصى)',
};
const FIELDS = [
  ['massar', 'Code Massar', ['code massar', 'massar', 'cne', 'code', 'numero massar', 'n massar', 'رمز مسار', 'الرمز', 'رقم التلميذ', 'رمز التلميذ']],
  ['last_name', 'Nom', ['nom', 'nom eleve', 'nom de l eleve', 'last name', 'nom famille', 'النسب', 'الاسم العائلي']],
  ['first_name', 'Prénom', ['prenom', 'prenom eleve', 'prenom de l eleve', 'first name', 'الاسم', 'الاسم الشخصي']],
  ['gender', 'Sexe', ['sexe', 'genre', 'gender', 'الجنس', 'النوع']],
  ['birth_date', 'Date de naissance', ['date naissance', 'date de naissance', 'naissance', 'date nais', 'birth date', 'تاريخ الازدياد', 'تاريخ الولاده', 'تاريخ الميلاد']],
  ['birth_place', 'Lieu de naissance', ['lieu naissance', 'lieu de naissance', 'ville naissance', 'مكان الازدياد', 'مكان الولاده']],
  ['class', 'Classe', ['classe', 'division', 'groupe', 'section', 'class', 'القسم']],
  ['address', 'Adresse', ['adresse', 'address', 'العنوان']],
  ['parent_name', 'Nom tuteur', ['nom tuteur', 'tuteur', 'parent', 'nom parent', 'nom pere', 'pere', 'nom du tuteur', 'ولي الامر', 'اسم ولي الامر', 'الاب']],
  ['parent_phone', 'Téléphone', ['telephone', 'tel', 'gsm', 'telephone tuteur', 'tel tuteur', 'tel parent', 'mobile', 'الهاتف', 'هاتف ولي الامر']],
];
const key = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/ة/g, 'ه').toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();
const failure = 'Fichier illisible ou trop volumineux (5 Mo maximum)';

/** UTF-8 / UTF-16 sinon Windows-1256 (arabe : lettres accentuées consécutives) ou Windows-1252. */
function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { /* encodage ancien */ }
  let high = 0, runs = 0;
  for (let i = 0; i < bytes.length; i++) if (bytes[i] >= 0xc0) { high++; if (bytes[i + 1] >= 0xc0) runs++; }
  return new TextDecoder(high && runs / high > 0.4 ? 'windows-1256' : 'windows-1252').decode(bytes);
}

/** Première feuille d'un classeur XLSX. */
function readXlsx(bytes) {
  let total = 0;
  const zip = window.fflate.unzipSync(bytes, { filter: (f) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(f.name) && (total += f.originalSize) < 40e6 });
  const xml = (name) => (zip[name] ? new DOMParser().parseFromString(window.fflate.strFromU8(zip[name]), 'application/xml') : null);
  const tags = (node, name) => (node ? [...node.getElementsByTagName(name)] : []);
  const shared = tags(xml('xl/sharedStrings.xml'), 'si').map((si) => tags(si, 't').filter((t) => t.parentNode.nodeName !== 'rPh').map((t) => t.textContent).join(''));
  const first = tags(xml('xl/workbook.xml'), 'sheet')[0]?.getAttribute('r:id');
  const target = tags(xml('xl/_rels/workbook.xml.rels'), 'Relationship').find((r) => r.getAttribute('Id') === first)?.getAttribute('Target');
  const sheet = xml(target ? `xl/${target.replace(/^\/?(xl\/)?/, '')}` : 'xl/worksheets/sheet1.xml');
  if (!sheet) throw new Error(failure);
  return tags(sheet, 'row').map((row) => {
    const out = [];
    tags(row, 'c').forEach((c, i) => {
      const letters = /^[A-Z]+/.exec(c.getAttribute('r') || '')?.[0];
      const column = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : i;
      if (column >= 100) return;
      const type = c.getAttribute('t'), value = tags(c, 'v')[0]?.textContent ?? '';
      out[column] = type === 's' ? shared[Number(value)] ?? '' : type === 'inlineStr' ? tags(c, 't').map((t) => t.textContent).join('') : value;
    });
    return Array.from(out, (v) => v ?? '');
  }).filter((r) => r.some((v) => v.trim() !== ''));
}

export async function renderImport(root, ctx) {
  const { h, api, ui, pill, toast } = ctx;
  const tr = (s) => (ctx.lang() === 'ar' && AR[s]) || s;
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  const select = (list, value, attrs = {}) => { const s = h('select', attrs, ...list.map(([v, l]) => h('option', { value: v }, l))); s.value = String(value ?? list[0]?.[0] ?? ''); return s; };
  const check = (label, on, change) => { const box = h('input', { type: 'checkbox' }); box.checked = on; box.addEventListener('change', () => change(box.checked)); return h('label', { class: 'tt2-check' }, box, ' ', tr(label)); };

  const [years, classes] = await Promise.all([api('/years'), api('/classes')]);
  const openYears = years.filter((y) => !y.closed_at);
  let state, step = 1;
  const body = h('div'), steps = h('ol', { class: 'im-steps' }), history = h('div');
  const reset = () => { state = { rows: null, filename: '', mapping: {}, year: (openYears.find((y) => y.current) || openYears[0])?.id ?? '', classMap: {}, result: null, decisions: {}, links: new Set(), skipErrors: false, createParents: true }; step = 1; };

  const payload = (commit) => ({ rows: state.rows, mapping: state.mapping, year_id: Number(state.year), class_map: state.classMap, filename: state.filename, commit,
    ...(commit ? { confirm_overwrite: state.confirmOverwrite === true, decisions: state.decisions, links: [...state.links], skip_errors: state.skipErrors, create_parents: state.createParents } : {}) });

  const changeList = (x) => (x.changes.length ? x.changes.map((c) => h('div', {}, `${tr(FIELDS.find(([k]) => k === (c.field === 'class_id' ? 'class' : c.field))[1])} : ${c.current || '—'} → ${c.file}`)) : h('div', { class: 'st-muted' }, tr('Aucun changement')));

  async function load(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) throw new Error(tr(failure));
    const bytes = new Uint8Array(await file.arrayBuffer());
    const rows = bytes[0] === 0x50 && bytes[1] === 0x4b ? readXlsx(bytes) : parseCsv(decode(bytes));
    if (rows.length < 2) throw new Error(tr(failure));
    state.rows = rows;
    state.filename = file.name;
    state.mapping = {};
    rows[0].forEach((title, i) => { const f = FIELDS.find(([k, , aliases]) => state.mapping[k] === undefined && aliases.includes(key(title))); if (f) state.mapping[f[0]] = i; });
    step = 2;
    draw();
  }

  function stepFile() {
    const input = h('input', { type: 'file', accept: '.xlsx,.csv,.txt', hidden: true });
    input.addEventListener('change', () => run(() => load(input.files[0])));
    const zone = h('div', { class: 'im-drop' }, ui.icon('Upload'), h('strong', {}, tr('Glissez un fichier XLSX ou CSV ici')), ui.button('FolderOpen', tr('Choisir un fichier'), () => input.click(), 'primary'),
      ui.button('FileSpreadsheet', tr('Télécharger le modèle Excel'), () => run(() => exportWorkbook([FIELDS.map(([, label]) => tr(label))], 'Eleves', ctx.lang() === 'ar', 'modele-import-eleves.xlsx'))), input);
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); run(() => load(e.dataTransfer.files[0])); });
    return [zone];
  }

  function stepMapping() {
    const [header, ...data] = state.rows;
    const classBox = h('div', { class: 'im-map' });
    const drawClasses = () => {
      const column = state.mapping.class;
      const names = column === undefined ? [] : [...new Set(data.map((r) => String(r[column] ?? '').trim()).filter(Boolean))].slice(0, 200);
      const list = classes.filter((c) => String(c.year_id) === String(state.year) && !c.archived);
      state.classMap = {};
      classBox.replaceChildren(...names.map((name) => {
        const match = list.find((c) => key(c.name) === key(name));
        if (match) state.classMap[name] = match.id;
        const s = select([['', '—'], ...list.map((c) => [c.id, c.name])], match?.id ?? '', { 'aria-label': name });
        s.addEventListener('change', () => { state.classMap[name] = Number(s.value); });
        return h('div', {}, h('label', {}, name), s);
      }));
    };
    const year = select(openYears.map((y) => [y.id, y.label]), state.year, { 'aria-label': tr('Année scolaire') });
    year.addEventListener('change', () => { state.year = year.value; drawClasses(); });
    const columns = h('div', { class: 'im-map' }, ...FIELDS.map(([k, label]) => {
      const s = select([['', tr('Ignorer')], ...header.map((t, i) => [i, t || `#${i + 1}`])], state.mapping[k] ?? '', { 'aria-label': tr(label) });
      s.addEventListener('change', () => { if (s.value === '') delete state.mapping[k]; else state.mapping[k] = Number(s.value); if (k === 'class') drawClasses(); preview(); });
      return h('div', {}, h('label', {}, tr(label) + (k === 'last_name' || k === 'first_name' ? ' *' : '')), s);
    }));
    const sample = h('div');
    const preview = () => {
      const used = FIELDS.filter(([k]) => state.mapping[k] !== undefined);
      sample.replaceChildren(ui.panel(ui.table(used.map(([, l]) => tr(l)), data.slice(0, 5).map((r) => h('tr', {}, ...used.map(([k]) => h('td', {}, String(r[state.mapping[k]] ?? ''))))))));
    };
    drawClasses();
    preview();
    return [h('div', {}, h('label', {}, tr('Année scolaire')), year), h('h3', {}, tr('Correspondance des colonnes')), columns, h('h3', {}, tr('Correspondance des classes')), classBox, h('h3', {}, `${tr('Aperçu')} · ${state.filename} (${data.length})`), sample,
      nav(() => { step = 1; draw(); }, () => run(async () => { state.result = await api('/import/students', { method: 'POST', body: payload(false) }); state.decisions = {}; state.links = new Set(); state.skipErrors = false; step = 3; draw(); }))];
  }

  const nav = (back, next, label = 'Suivant', disabled = false) => {
    const forward = ui.button('Check', tr(label), next, 'primary');
    forward.disabled = disabled;
    return h('div', { class: 'im-bar' }, ui.button('Undo2', tr('Précédent'), back), forward);
  };

  function stepValidation() {
    const r = state.result;
    let filter = '', offset = 0;
    const box = h('div'), actions = h('div');
    const rows = () => r.rows.filter((x) => !filter || x.action === filter);
    const draw50 = () => {
      const list = rows();
      box.replaceChildren(ui.panel(ui.table([tr('Ligne'), tr('Élève'), tr('Code Massar'), tr('Classe'), tr('Décision'), tr('Parent existant'), tr('Erreurs')], list.slice(offset, offset + 50).map((x) => {
        let decision = pill(tr('Créer'), 'ok');
        if (x.action === 'error') decision = pill(tr('Erreurs'), 'bad');
        else if (x.action === 'update') {
          decision = select([['skip', tr('Ne pas modifier')], ['fill', tr('Compléter les champs vides')], ['overwrite', tr('Remplacer par le fichier')]], state.decisions[x.line] || 'skip', { 'aria-label': `${tr('Décision')} ${x.line}` });
          decision.addEventListener('change', (e) => { state.decisions[x.line] = e.target.value; });
        }
        return h('tr', {}, h('td', {}, String(x.line)), h('td', {}, x.name, x.existing ? h('div', { class: 'st-muted' }, x.existing) : '', x.action === 'update' ? changeList(x) : ''), h('td', {}, x.massar || '—'), h('td', {}, x.class_name || '—'), h('td', {}, decision),
          h('td', {}, x.parent && x.action !== 'error' ? h('div', {}, x.parent, check('Rattacher', state.links.has(x.line), (on) => state.links[on ? 'add' : 'delete'](x.line))) : '—'), h('td', {}, x.errors.join(' ; ')));
      }))), ui.pagination({ total: list.length, offset, size: 50, go: (o) => { offset = o; draw50(); } }));
    };
    const choose = select([['', `${tr('Toutes')} (${r.rows.length})`], ['create', `${tr('Valides')} (${r.summary.create})`], ['update', `${tr('Doublons')} (${r.summary.update})`], ['error', `${tr('Erreurs')} (${r.summary.error})`]], '', { 'aria-label': tr('Validation') });
    choose.addEventListener('change', () => { filter = choose.value; offset = 0; draw50(); });
    const next = () => nav(() => { step = 2; draw(); }, () => { step = 4; draw(); }, 'Suivant', r.summary.create + r.summary.update === 0 || (r.summary.error > 0 && !state.skipErrors));
    const drawActions = () => actions.replaceChildren(next());
    draw50();
    drawActions();
    return [ui.metrics(ui.metric('Check', tr('Valides'), r.summary.create), ui.metric('Copy', tr('Doublons'), r.summary.update), ui.metric('CircleAlert', tr('Erreurs'), r.summary.error)),
      h('div', { class: 'im-bar' }, choose, r.summary.error ? ui.button('Download', tr('Télécharger les erreurs'), () => download('erreurs-import.csv',
        toCsv([[tr('Ligne'), tr('Élève'), tr('Code Massar'), tr('Classe'), tr('Erreurs')], ...r.rows.filter((x) => x.action === 'error').map((x) => [x.line, x.name, x.massar || '', x.class_name, x.errors.join(' ; ')])]))) : ''),
      r.rows.some((x) => x.parent) ? check('Rattacher tous les parents proposés', false, (on) => { state.links = new Set(on ? r.rows.filter((x) => x.parent && x.action !== 'error').map((x) => x.line) : []); draw50(); }) : '',
      check('Créer les parents inconnus pour les nouveaux élèves', state.createParents, (on) => { state.createParents = on; }),
      r.summary.error ? check('Importer les lignes valides et ignorer les erreurs', state.skipErrors, (on) => { state.skipErrors = on; drawActions(); }) : '', box, actions];
  }

  function stepImport() {
    const r = state.result;
    if (r.committed) {
      return [h('h3', {}, tr('Import terminé')), ui.metrics(ui.metric('UserPlus', tr('Créés'), r.result.created), ui.metric('Pencil', tr('Mis à jour'), r.result.updated), ui.metric('Ban', tr('Ignorés'), r.result.skipped), ui.metric('Users', tr('Parents rattachés'), r.result.parents)),
        ui.button('Plus', tr('Nouvel import'), () => { reset(); draw(); }, 'primary')];
    }
    const updates = r.rows.filter((x) => x.action === 'update' && ['fill', 'overwrite'].includes(state.decisions[x.line])).length;
    let confirmed = false, busy = false;
    const overwrites = r.rows.filter((x) => x.action === 'update' && state.decisions[x.line] === 'overwrite');
    state.confirmOverwrite = false;
    const actions = h('div');
    const drawActions = () => actions.replaceChildren(nav(() => { step = 3; draw(); }, () => run(async () => {
      if (busy) return;
      busy = true;
      try { state.result = await api('/import/students', { method: 'POST', body: payload(true) }); } finally { busy = false; }
      draw();
      await drawHistory();
    }), 'Importer', !confirmed || (overwrites.length > 0 && !state.confirmOverwrite)));
    drawActions();
    return [ui.metrics(ui.metric('UserPlus', tr('À créer'), r.summary.create), ui.metric('Pencil', tr('À mettre à jour'), updates), ui.metric('Ban', tr('Ignorés'), r.summary.update - updates + r.summary.error)),
      overwrites.length ? h('div', {}, h('h3', {}, `${tr('Remplacements à confirmer')} (${overwrites.length})`), ui.panel(ui.table([tr('Ligne'), tr('Élève'), tr('Changements')], overwrites.map((x) => h('tr', {}, h('td', {}, String(x.line)), h('td', {}, x.existing), h('td', {}, changeList(x)))))),
        check('Je confirme le remplacement des valeurs ci-dessus', false, (on) => { state.confirmOverwrite = on; drawActions(); })) : '',
      check('Je confirme l’importation', false, (on) => { confirmed = on; drawActions(); }), actions];
  }

  async function drawHistory() {
    const rows = await api('/import/history');
    history.replaceChildren(h('h3', {}, tr('Historique des importations')), rows.length ? ui.panel(ui.table([tr('Date'), tr('Fichier'), tr('Année scolaire'), tr('Auteur'), tr('Lignes'), tr('Créés'), tr('Mis à jour'), tr('Ignorés'), tr('Erreurs')],
      rows.map((x) => h('tr', {}, ...[x.created_at, x.filename, x.year, x.author, x.total, x.created, x.updated, x.skipped, x.errors].map((v) => h('td', {}, String(v ?? '—'))))))) : ui.empty(tr('Aucun import'), '', 'Upload'));
  }

  function draw() {
    steps.replaceChildren(...['Fichier', 'Correspondance', 'Validation', 'Importation'].map((label, i) => h('li', { 'aria-current': i + 1 === step ? 'step' : null }, tr(label))));
    body.replaceChildren(...[stepFile, stepMapping, stepValidation, stepImport][step - 1]());
  }

  reset();
  root.replaceChildren(ui.head(tr('Import Massar'), tr('Import des élèves depuis Excel ou CSV')), steps, body, history);
  draw();
  await run(drawHistory);
}
