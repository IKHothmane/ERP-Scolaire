/* Établissement : informations, années scolaires, organisation pédagogique, personnalisation et paramètres. */
const AR = {
  'Établissement': 'المؤسسة', 'Identité, années scolaires et paramètres': 'الهوية والسنوات الدراسية والإعدادات', 'Informations générales': 'معلومات عامة', 'Années scolaires': 'السنوات الدراسية',
  'Organisation pédagogique': 'التنظيم التربوي', 'Personnalisation': 'التخصيص', 'Paramètres généraux': 'الإعدادات العامة', 'Enregistrer': 'حفظ',
  'Identité': 'الهوية', 'Logo, nom et type de l’établissement': 'الشعار والاسم ونوع المؤسسة', 'Logo (PNG ou JPEG, 95 Ko)': 'الشعار', 'Nom en français': 'الاسم بالفرنسية', 'Nom en arabe': 'الاسم بالعربية', 'Type d’établissement': 'نوع المؤسسة',
  'Maternelle': 'روض', 'Primaire': 'ابتدائي', 'Collège': 'إعدادي', 'Lycée': 'ثانوي', 'Groupe scolaire': 'مجموعة مدرسية', 'Nom du directeur': 'اسم المدير',
  'Coordonnées': 'معلومات الاتصال', 'Adresse': 'العنوان', 'Ville': 'المدينة', 'Téléphone': 'الهاتف', 'E-mail': 'البريد الإلكتروني', 'Site web': 'الموقع',
  'Références administratives': 'المراجع الإدارية', 'Numéro d’autorisation': 'رقم الترخيص', 'Code établissement Massar': 'رمز مسار', 'Académie régionale (AREF)': 'الأكاديمية الجهوية', 'Direction provinciale': 'المديرية الإقليمية',
  'Année': 'السنة', 'Début': 'البداية', 'Fin': 'النهاية', 'Effectif': 'عدد التلاميذ', 'Statut': 'الحالة', 'Active': 'نشطة', 'En préparation': 'في التحضير', 'Clôturée': 'مغلقة', 'Archivée': 'مؤرشفة',
  'Nouvelle année scolaire': 'سنة دراسية جديدة', 'Consulter': 'عرض', 'Modifier': 'تعديل', 'Activer': 'تفعيل', 'Clôturer': 'إغلاق', 'Archiver': 'أرشفة', 'Rouvrir': 'إعادة الفتح', 'Périodes': 'الفترات',
  'Préparer l’année suivante': 'تحضير السنة المقبلة', 'Semestres': 'الأسدسات', 'Trimestres': 'الأثلاث', 'Découpage': 'التقسيم', 'Semestre': 'الأسدس', 'Trimestre': 'الثلث', 'Classes': 'الأقسام', 'Libellé': 'التسمية',
  'Les notes et bulletins restent calculés par semestre.': 'تبقى النقط وبيانات النتائج محسوبة حسب الأسدس.', 'Confirmer pour': 'تأكيد بالنسبة إلى', 'Plus d’actions': 'إجراءات أخرى',
  'Niveaux et cycles': 'الأسلاك والمستويات', 'Cycle': 'السلك', 'Code': 'الرمز', 'Nom': 'الاسم', 'Ordre': 'الترتيب', 'Ajouter un niveau': 'إضافة مستوى', 'Supprimer': 'حذف', 'Préscolaire': 'التعليم الأولي',
  'Les filières se définissent sur les classes et les matières.': 'تحدد المسالك في الأقسام والمواد.', 'Jours d’ouverture et horaires': 'أيام العمل والتوقيت', 'Un créneau par ligne : 08:30-09:30 cours (ou pause, recreation)': 'حصة في كل سطر: 08:30-09:30 cours أو pause',
  'Salles et capacités': 'القاعات وسعتها', 'Salle ; capacité ; campus ; bâtiment ; étage': 'القاعة ؛ السعة ؛ الموقع ؛ المبنى ؛ الطابق', 'Vacances et jours fériés': 'العطل', 'Une période par ligne : Libellé ; AAAA-MM-JJ ; AAAA-MM-JJ': 'سطر لكل عطلة: التسمية ؛ البداية ؛ النهاية',
  'Les périodes d’évaluation se configurent dans l’onglet Années scolaires.': 'تحدد فترات التقويم في تبويب السنوات الدراسية.',
  'Identité visuelle': 'الهوية البصرية', 'Couleur principale': 'اللون الرئيسي', 'En-tête des documents': 'ترويسة الوثائق', 'Pied de page des documents': 'تذييل الوثائق', 'Cachet (PNG ou JPEG, 95 Ko)': 'ختم المؤسسة', 'Langue par défaut': 'اللغة الافتراضية', 'Aperçu': 'معاينة', 'Retirer': 'إزالة',
  'Formats': 'الصيغ', 'Devise': 'العملة', 'Fuseau horaire': 'المنطقة الزمنية', 'Format des dates': 'صيغة التاريخ', 'Notation': 'التنقيط', 'Barème par défaut': 'السلم الافتراضي',
  'Configurer les mentions (Bulletins)': 'إعداد الميزات', 'Configurer les notifications (Messagerie)': 'إعداد الإشعارات', 'Modules facultatifs actifs': 'الوحدات الاختيارية المفعلة',
  'Bibliothèque': 'المكتبة', 'Transport': 'النقل', 'Discipline': 'الانضباط', 'E-learning': 'التعليم عن بعد', 'Visioconférence': 'الاجتماعات المرئية', 'Messagerie': 'المراسلة', 'Comptabilité': 'المحاسبة',
  'Enregistré': 'تم الحفظ', 'Code établissement': 'رمز المؤسسة', 'Modifications non enregistrées. Quitter ?': 'توجد تعديلات غير محفوظة. هل تريد المغادرة؟',
};
const TYPES = { maternelle: 'Maternelle', primaire: 'Primaire', college: 'Collège', lycee: 'Lycée', groupe: 'Groupe scolaire' };
const CYCLES = { prescolaire: 'Préscolaire', primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' };
const MODULES = { admissions: 'Admissions', library: 'Bibliothèque', transport: 'Transport', discipline: 'Discipline', elearning: 'E-learning', meetings: 'Visioconférence', messaging: 'Messagerie', accounting: 'Comptabilité' };

export async function renderEstablishment(root, ctx) {
  const { h, api, fdate, pill, toast, ui, applyBranding } = ctx;
  const lang = ctx.lang;
  const tr = (s) => (lang() === 'ar' && AR[s]) || s;
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  const put = (url, body) => api(url, { method: 'PUT', body });
  const post = (url, body = {}) => api(url, { method: 'POST', body });

  let uid = 0;
  const field = (label, control, wide) => { control.id = `es${++uid}`; return h('div', { class: wide ? 'es-wide' : '' }, h('label', { for: control.id }, tr(label)), control); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const area = (value, rows = 5) => { const a = h('textarea', { rows }); a.value = value ?? ''; return a; };
  const select = (list, value) => { const s = h('select', {}, ...list.map(([v, l]) => h('option', { value: v }, l))); s.value = String(value ?? list[0]?.[0] ?? ''); return s; };
  const lines = (a) => a.value.split('\n').map((l) => l.trim()).filter(Boolean);

  /** Section avec son propre bouton « Enregistrer », affiché seulement après une modification. */
  const section = (title, description, nodes, save) => {
    const grid = h('div', { class: 'es-grid' }, ...nodes);
    const button = save ? ui.button('Save', tr('Enregistrer'), () => run(async () => {
      await save();
      button.hidden = true;
      delete grid.dataset.dirty;
      window.erpDirty = !!root.querySelector('[data-dirty]');
      toast(tr('Enregistré'));
    }), 'primary') : '';
    if (button) button.hidden = true;
    const dirty = () => { button.hidden = false; grid.dataset.dirty = '1'; window.erpDirty = true; };
    if (save) { grid.addEventListener('input', dirty); grid.addEventListener('change', dirty); }
    const node = h('section', { class: 'es-section' }, h('div', { class: 'es-head' }, h('div', {}, h('h2', {}, tr(title)), description ? h('p', {}, tr(description)) : ''), button), grid);
    node.dirty = dirty;
    return node;
  };

  /** Champ image avec aperçu ; value() retourne la data URL courante. */
  const picture = (label, initial, changed) => {
    let value = initial || '';
    const img = h('img', { class: 'es-logo', alt: tr(label) });
    const show = () => { img.hidden = !value; if (value) img.src = value; };
    const file = h('input', { type: 'file', accept: '.png,.jpg,.jpeg' });
    file.addEventListener('change', () => {
      const f = file.files[0];
      if (!f) return;
      if (f.size > 95000 || !['image/png', 'image/jpeg'].includes(f.type)) { toast(tr(label), true); file.value = ''; return; }
      const reader = new FileReader();
      reader.onload = () => { value = reader.result; show(); changed(); };
      reader.readAsDataURL(f);
    });
    show();
    const node = h('div', {}, field(label, file), img, ui.button('Trash2', tr('Retirer'), () => { value = ''; file.value = ''; show(); changed(); }));
    node.value = () => value;
    return node;
  };

  let data;
  const load = async () => { data = await api('/establishment'); };
  const body = h('div');
  let tab = sessionStorage.getItem('es-tab') || 'info';
  const reload = async () => { await load(); await draw(); };

  /* ---------- 1. informations ---------- */
  function info() {
    const s = data.school, controls = {};
    const make = (key, label, control, wide) => { controls[key] = control; return field(label, control, wide); };
    const text = (key, label, type = 'text', wide = false) => make(key, label, input(type, s[key], { maxlength: 200 }), wide);
    let brandSection;
    const logo = picture('Logo (PNG ou JPEG, 95 Ko)', data.branding.logo, () => brandSection.dirty());
    const saveSchool = async () => put('/school', Object.fromEntries(Object.entries(controls).map(([k, c]) => [k, c.value.trim()])));
    brandSection = section('Identité', 'Logo, nom et type de l’établissement', [logo, text('name', 'Nom en français'), text('name_ar', 'Nom en arabe'),
      make('type', 'Type d’établissement', select([['', '—'], ...Object.entries(TYPES).map(([k, v]) => [k, tr(v)])], s.type ?? '')), text('director', 'Nom du directeur'), data.code ? field('Code établissement', input('text', data.code, { readonly: true })) : ''],
    async () => { await saveSchool(); await put('/establishment/branding', { logo: logo.value() }); data.branding.logo = logo.value(); });
    return [brandSection,
      section('Coordonnées', '', [text('address', 'Adresse', 'text', true), text('city', 'Ville'), text('phone', 'Téléphone', 'tel'), text('whatsapp', 'WhatsApp', 'tel'), text('email', 'E-mail', 'email'), text('website', 'Site web', 'url')], saveSchool),
      section('Références administratives', '', [text('ice', 'ICE'), text('tax_id', 'IF'), text('rc', 'RC'), text('auth_number', 'Numéro d’autorisation'), text('massar_code', 'Code établissement Massar'), text('academie', 'Académie régionale (AREF)'), text('direction_provinciale', 'Direction provinciale')], saveSchool)];
  }

  /* ---------- 2. années ---------- */
  const yearState = (y) => (y.archived_at ? ['Archivée', ''] : y.closed_at ? ['Clôturée', 'warn'] : y.current ? ['Active', 'ok'] : ['En préparation', '']);
  const yearForm = (y) => {
    const label = input('text', y?.label), start = input('date', y?.start_date), end = input('date', y?.end_date);
    ui.form({ title: y ? `${tr('Modifier')} · ${y.label}` : tr('Nouvelle année scolaire'), nodes: [field('Libellé', label), field('Début', start), field('Fin', end)], onSave: async () => {
      const v = { label: label.value.trim(), start_date: start.value, end_date: end.value };
      if (y) await put(`/years/${y.id}`, v); else await post('/years', { ...v, current: 0 });
      await reload();
    } });
  };
  const periodForm = (y) => {
    const rows = h('div');
    let fields = [];
    const kind = select([['2', tr('Semestres')], ['3', tr('Trimestres')]], y.periods.length || 2);
    const build = () => {
      const n = Number(kind.value);
      fields = Array.from({ length: n }, (_, i) => {
        const p = y.periods.length === n ? y.periods[i] : null;
        return [input('text', p?.name || `${tr(n === 2 ? 'Semestre' : 'Trimestre')} ${i + 1}`), input('date', p?.start_date), input('date', p?.end_date)];
      });
      rows.replaceChildren(...fields.map(([name, a, b]) => h('div', { class: 'es-grid' }, field('Libellé', name, true), field('Début', a), field('Fin', b))));
    };
    kind.addEventListener('change', build);
    build();
    ui.form({ title: `${tr('Périodes')} · ${y.label}`, drawer: true, nodes: [field('Découpage', kind), h('p', { class: 'st-muted' }, tr('Les notes et bulletins restent calculés par semestre.')), rows], onSave: async () => {
      await put(`/years/${y.id}/periods`, { periods: fields.map(([n, a, b]) => ({ name: n.value, start_date: a.value, end_date: b.value })) });
      await reload();
    } });
  };
  const view = (y) => ui.form({ title: y.label, nodes: [h('p', {}, `${fdate(y.start_date)} – ${fdate(y.end_date)}`), h('p', {}, `${tr('Effectif')} : ${y.students} · ${tr('Classes')} : ${y.classes}`),
    y.periods.length ? ui.table([tr('Périodes'), tr('Début'), tr('Fin')], y.periods.map((p) => h('tr', {}, h('td', {}, p.name), h('td', {}, fdate(p.start_date)), h('td', {}, fdate(p.end_date))))) : ''] });
  const state = (y, action, label) => run(async () => {
    if (!await ui.ask(`${tr('Confirmer pour')} ${y.label} : ${tr(label)} ?`, { danger: action === 'close' })) return;
    await post(`/years/${y.id}/state`, { action });
    await reload();
  });
  function years() {
    const latest = data.years[0];
    return [h('div', { class: 'es-actions' }, ui.button('Plus', tr('Nouvelle année scolaire'), () => yearForm(), 'primary'),
      latest ? ui.button('Copy', tr('Préparer l’année suivante'), () => run(async () => { if (await ui.ask(`${tr('Préparer l’année suivante')} (${latest.label}) ?`)) { await post(`/years/${latest.id}/prepare`); await reload(); } })) : ''),
    ui.panel(ui.table([tr('Année'), tr('Début'), tr('Fin'), tr('Effectif'), tr('Statut'), ''], data.years.map((y) => {
      const [label, tone] = yearState(y);
      return h('tr', {}, h('td', {}, y.label), h('td', {}, fdate(y.start_date)), h('td', {}, fdate(y.end_date)), h('td', {}, String(y.students)), h('td', {}, pill(tr(label), tone)),
        h('td', {}, ui.more(`${tr('Plus d’actions')} · ${y.label}`, [
          { icon: 'Eye', label: tr('Consulter'), run: () => view(y) },
          !y.closed_at && { icon: 'Pencil', label: tr('Modifier'), run: () => yearForm(y) },
          !y.closed_at && { icon: 'CalendarRange', label: tr('Périodes'), run: () => periodForm(y) },
          !y.closed_at && !y.current && { icon: 'Check', label: tr('Activer'), run: () => state(y, 'activate', 'Activer') },
          !y.closed_at && !y.current && { icon: 'LockKeyhole', label: tr('Clôturer'), run: () => state(y, 'close', 'Clôturer') },
          y.closed_at && !y.archived_at && { icon: 'Archive', label: tr('Archiver'), run: () => state(y, 'archive', 'Archiver') },
          y.closed_at && ctx.user().role === 'admin' && { icon: 'ArchiveRestore', label: tr('Rouvrir'), run: () => state(y, 'reopen', 'Rouvrir') },
        ].filter(Boolean))));
    })))];
  }

  /* ---------- 3. organisation pédagogique ---------- */
  async function organisation() {
    const [levels, tt] = await Promise.all([api('/levels'), api('/timetable/config')]);
    const levelForm = (l) => {
      const cycle = select(Object.entries(CYCLES).map(([k, v]) => [k, tr(v)]), l?.cycle), code = input('text', l?.code), name = input('text', l?.name), nameAr = input('text', l?.name_ar), position = input('number', l?.position ?? levels.length + 1);
      ui.form({ title: tr(l ? 'Modifier' : 'Ajouter un niveau'), nodes: [field('Cycle', cycle), field('Code', code), field('Nom en français', name), field('Nom en arabe', nameAr), field('Ordre', position)], onSave: async () => {
        const v = { cycle: cycle.value, code: code.value.trim(), name: name.value.trim(), name_ar: nameAr.value.trim(), position: Number(position.value) };
        if (l) await put(`/levels/${l.id}`, v); else await post('/levels', v);
        await draw();
      } });
    };
    const levelBox = h('section', { class: 'es-section' }, h('div', { class: 'es-head' }, h('div', {}, h('h2', {}, tr('Niveaux et cycles')), h('p', {}, tr('Les filières se définissent sur les classes et les matières.'))), ui.button('Plus', tr('Ajouter un niveau'), () => levelForm())),
      ui.table([tr('Cycle'), tr('Code'), tr('Nom'), ''], levels.map((l) => h('tr', {}, h('td', {}, tr(CYCLES[l.cycle])), h('td', {}, l.code), h('td', {}, lang() === 'ar' && l.name_ar ? l.name_ar : l.name),
        h('td', {}, ui.more(`${tr('Plus d’actions')} · ${l.name}`, [{ icon: 'Pencil', label: tr('Modifier'), run: () => levelForm(l) },
          { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: () => run(async () => { if (await ui.ask(`${tr('Supprimer')} ${l.name} ?`, { danger: true })) { await api(`/levels/${l.id}`, { method: 'DELETE' }); await draw(); } }) }]))))));

    const days = [1, 2, 3, 4, 5, 6].map((d) => { const box = h('input', { type: 'checkbox' }); box.checked = (tt.days || [1, 2, 3, 4, 5, 6]).includes(d); return [d, box]; });
    const slots = area((tt.slots || []).map((s) => `${s.start}-${s.end} ${s.type}`).join('\n'), 8);
    const rooms = area((tt.rooms || []).map((r) => { const loc = data.general.locations?.[r] || {}; return [r, data.general.rooms[r] ?? '', loc.campus, loc.building, loc.floor].join(' ; '); }).join('\n'), 6);
    const holidays = area(data.general.holidays.map((x) => `${x.label} ; ${x.start} ; ${x.end}`).join('\n'), 6);
    const saveTimetable = async () => {
      const roomList = lines(rooms).map((l) => l.split(';').map((x) => x.trim()));
      if (roomList.length > 200 || new Set(roomList.map(r => r[0])).size !== roomList.length || roomList.some(([name,cap,...location]) => !name || name.length > 40 || !/^\d{0,5}$/.test(cap || '') || location.length > 3 || location.some(v => v.length > 80))) throw new Error(tr('Salle ; capacité ; campus ; bâtiment ; étage'));
      await put('/timetable/config', { ...tt, days: days.filter(([, b]) => b.checked).map(([d]) => d), rooms: roomList.map((r) => r[0]),
        slots: lines(slots).map((l) => { const [time, type = 'cours'] = l.split(/\s+/); const [start, end] = time.split('-'); return { start, end, type }; }) });
      data.general = await put('/establishment/general', { locations: roomList.map(([room,,campus = '',building = '',floor = '']) => ({room,campus,building,floor})), rooms: Object.fromEntries(roomList.map(([name, cap]) => [name, Number(cap) || 0])) });
    };
    return [levelBox,
      section('Jours d’ouverture et horaires', 'Un créneau par ligne : 08:30-09:30 cours (ou pause, recreation)', [h('div', { class: 'es-wide es-days' }, ...days.map(([d, box]) => h('label', { class: 'tt2-check' }, box, ' ', new Date(2024, 0, d).toLocaleDateString(lang() === 'ar' ? 'ar-MA' : 'fr-MA', { weekday: 'long' })))), field('Jours d’ouverture et horaires', slots, true)], saveTimetable),
      section('Salles et capacités', 'Salle ; capacité ; campus ; bâtiment ; étage', [field('Salles et capacités', rooms, true)], saveTimetable),
      section('Vacances et jours fériés', 'Une période par ligne : Libellé ; AAAA-MM-JJ ; AAAA-MM-JJ', [field('Vacances et jours fériés', holidays, true)], async () => {
        data.general = await put('/establishment/general', { holidays: lines(holidays).map((l) => { const [label, start, end] = l.split(';').map((x) => x.trim()); return { label, start, end: end || start }; }) });
      }),
      h('p', { class: 'st-muted' }, tr('Les périodes d’évaluation se configurent dans l’onglet Années scolaires.'))];
  }

  /* ---------- 4. personnalisation ---------- */
  function custom() {
    const b = data.branding;
    let box;
    const changed = () => { box.dirty(); preview(); };
    const logo = picture('Logo (PNG ou JPEG, 95 Ko)', b.logo, changed);
    const stamp = picture('Cachet (PNG ou JPEG, 95 Ko)', data.stamp, changed);
    const color = input('color', b.color || '#183e65'), header = area(b.header, 2), footer = area(b.footer, 2);
    const language = select([['fr', 'Français'], ['ar', 'العربية']], b.language);
    const sheet = h('div', { class: 'es-preview es-wide', 'aria-label': tr('Aperçu') });
    function preview() {
      const image = (src, cls) => (src ? h('img', { class: cls, src, alt: '' }) : '');
      const title = h('strong', {}, data.school.name || '');
      title.style.color = color.value;
      const rule = h('hr');
      rule.style.borderColor = color.value;
      sheet.replaceChildren(h('small', {}, tr('Aperçu')), image(logo.value(), 'es-logo'), title, h('div', {}, header.value), rule, h('div', { class: 'es-blank' }), image(stamp.value(), 'es-logo'), h('small', {}, footer.value));
    }
    for (const c of [color, header, footer]) c.addEventListener('input', preview);
    box = section('Identité visuelle', '', [logo, stamp, field('Couleur principale', color), field('Langue par défaut', language), field('En-tête des documents', header, true), field('Pied de page des documents', footer, true), sheet], async () => {
      await put('/establishment/branding', { logo: logo.value(), stamp: stamp.value(), color: color.value === '#183e65' ? '' : color.value, header: header.value, footer: footer.value, language: language.value });
      await load();
      await applyBranding();
    });
    preview();
    return [box];
  }

  /* ---------- 5. paramètres ---------- */
  async function settings() {
    const grading = await api('/grade-config');
    const format = select([['dmy', 'JJ/MM/AAAA'], ['iso', 'AAAA-MM-JJ']], data.general.date_format);
    const max = input('number', grading.max_score, { min: 1, max: 1000 });
    const boxes = data.modules.map((m) => { const box = h('input', { type: 'checkbox' }); box.checked = !data.general.disabled.includes(m); return [m, box]; });
    return [
      section('Formats', '', [field('Devise', input('text', 'MAD', { readonly: true })), field('Fuseau horaire', input('text', 'Africa/Casablanca', { readonly: true })), field('Format des dates', format)], async () => {
        data.general = await put('/establishment/general', { date_format: format.value });
        await applyBranding();
      }),
      section('Notation', '', [field('Barème par défaut', max), h('div', {}, h('a', { class: 'ui-link', href: '#bulletins' }, tr('Configurer les mentions (Bulletins)')), h('br'), h('a', { class: 'ui-link', href: '#messaging' }, tr('Configurer les notifications (Messagerie)')))],
        async () => put('/grade-config', { max_score: Number(max.value), types: grading.types })),
      section('Modules facultatifs actifs', '', boxes.map(([m, box]) => h('label', { class: 'tt2-check' }, box, ' ', tr(MODULES[m]))), async () => {
        data.general = await put('/establishment/general', { disabled: boxes.filter(([, b]) => !b.checked).map(([m]) => m) });
        window.erpDirty = false;
        location.reload();
      }),
    ];
  }

  let token = 0;
  async function draw() {
    const mine = ++token;
    window.erpDirty = false;
    try {
      const nodes = await { info, years, organisation, custom, settings }[tab]();
      if (mine === token) body.replaceChildren(...nodes);
    } catch (e) { if (mine === token) body.replaceChildren(ui.failure(e.message, draw)); }
  }
  try { await load(); } catch (e) { root.replaceChildren(ui.failure(e.message)); return; }
  const tabs = h('div');
  const drawTabs = () => tabs.replaceChildren(ui.tabs([['info', tr('Informations générales')], ['years', tr('Années scolaires')], ['organisation', tr('Organisation pédagogique')], ['custom', tr('Personnalisation')], ['settings', tr('Paramètres généraux')]], tab, (k) => {
    if (k === tab) return;
    if (window.erpDirty && !confirm(tr('Modifications non enregistrées. Quitter ?'))) { drawTabs(); return; }
    tab = k;
    sessionStorage.setItem('es-tab', k);
    draw();
  }));
  drawTabs();
  root.replaceChildren(ui.head(tr('Établissement'), tr('Identité, années scolaires et paramètres')), tabs, body);
  await draw();
}
