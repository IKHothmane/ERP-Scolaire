/* Admissions : suivi des candidatures jusqu'à l'inscription. */
const AR = {
  'Admissions': 'التسجيلات', 'Candidatures et inscriptions': 'طلبات الترشيح والتسجيل', 'Nouvelle candidature': 'طلب جديد', 'Formulaire en ligne': 'الاستمارة الإلكترونية',
  'Ouvrir les préinscriptions en ligne': 'فتح التسجيل القبلي', 'Fermer les préinscriptions en ligne': 'إغلاق التسجيل القبلي',
  'Nouvelle': 'جديد', 'Entretien / test': 'مقابلة / اختبار', 'Liste d’attente': 'لائحة الانتظار', 'Acceptée': 'مقبول', 'Refusée': 'مرفوض', 'Inscrite': 'مسجل',
  'Tous les statuts': 'كل الحالات', 'Tous les niveaux': 'كل المستويات', 'Rechercher': 'بحث', 'Élève': 'التلميذ', 'Niveau': 'المستوى', 'Tuteur': 'ولي الأمر', 'Téléphone': 'الهاتف', 'Statut': 'الحالة', 'Pièces': 'الوثائق',
  'Prénom': 'الاسم', 'Nom': 'النسب', 'Sexe': 'الجنس', 'Date de naissance': 'تاريخ الازدياد', 'Établissement précédent': 'المؤسسة السابقة', 'Nom du tuteur': 'اسم ولي الأمر', 'E-mail': 'البريد الإلكتروني', 'Message': 'رسالة',
  'Date et heure d’entretien': 'موعد المقابلة', 'Note du test (/20)': 'نقطة الاختبار (/20)', 'Observations': 'ملاحظات', 'Pièces reçues': 'الوثائق المستلمة',
  'Acte de naissance': 'عقد الازدياد', 'Photos': 'صور', 'Bulletins antérieurs': 'بيانات النقط السابقة', 'Certificat de départ': 'شهادة المغادرة', 'CIN du tuteur': 'بطاقة ولي الأمر', 'Carnet de santé': 'الدفتر الصحي',
  'Modifier': 'تعديل', 'Inscrire': 'تسجيل', 'Classe': 'القسم', 'places': 'مقاعد', 'Places disponibles': 'المقاعد المتوفرة', 'Aucune candidature': 'لا توجد طلبات', 'Enregistré': 'تم الحفظ', 'Passer à': 'تغيير إلى',
};
const STATUS = { nouvelle: ['Nouvelle', ''], entretien: ['Entretien / test', ''], attente: ['Liste d’attente', ''], acceptee: ['Acceptée', 'ok'], refusee: ['Refusée', 'bad'], inscrite: ['Inscrite', 'ok'] };
const DOC = { acte_naissance: 'Acte de naissance', photos: 'Photos', bulletins: 'Bulletins antérieurs', certificat_depart: 'Certificat de départ', cin_tuteur: 'CIN du tuteur', carnet_sante: 'Carnet de santé' };

export async function renderAdmissions(root, ctx) {
  const { h, api, can, pill, toast, ui, lang } = ctx;
  const tr = (s) => (lang() === 'ar' && AR[s]) || s;
  const write = can('admissions', 'write');
  let data = await api('/admissions');
  const filter = { q: '', status: '', level: '' };
  const box = h('div'), list = h('div');
  const reload = async () => { data = await api('/admissions'); draw(); toast(tr('Enregistré')); };
  const run = async (fn) => { try { await fn(); await reload(); } catch (e) { toast(e.message, true); } };
  let uid = 0;
  const field = (label, control) => { control.id = `ad${++uid}`; return h('div', {}, h('label', { for: control.id }, tr(label)), control); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const select = (options, value) => { const s = h('select', {}, ...options.map(([v, l]) => h('option', { value: v }, l))); s.value = String(value ?? options[0]?.[0] ?? ''); return s; };

  function edit(a = {}) {
    const c = {
      first_name: input('text', a.first_name), last_name: input('text', a.last_name), gender: select([['', '—'], ['M', 'M'], ['F', 'F']], a.gender ?? ''),
      birth_date: input('date', a.birth_date), level_id: select(data.levels.map((l) => [l.id, l.name]), a.level_id), previous_school: input('text', a.previous_school),
      parent_name: input('text', a.parent_name), parent_phone: input('tel', a.parent_phone), parent_email: input('email', a.parent_email), message: input('text', a.message),
    };
    const labels = ['Prénom', 'Nom', 'Sexe', 'Date de naissance', 'Niveau', 'Établissement précédent', 'Nom du tuteur', 'Téléphone', 'E-mail', 'Message'];
    const nodes = Object.values(c).map((control, i) => field(labels[i], control));
    let docs = [];
    if (a.id) {
      Object.assign(c, { interview_at: input('datetime-local', a.interview_at), test_score: input('number', a.test_score, { min: 0, max: 20, step: 0.25 }), notes: input('text', a.notes) });
      nodes.push(field('Date et heure d’entretien', c.interview_at), field('Note du test (/20)', c.test_score), field('Observations', c.notes));
      docs = data.docs.map((d) => { const box2 = h('input', { type: 'checkbox', value: d }); box2.checked = a.documents.includes(d); return box2; });
      nodes.push(h('fieldset', {}, h('legend', {}, tr('Pièces reçues')), ...docs.map((d) => h('label', { style: 'display:block' }, d, ' ', tr(DOC[d.value])))));
    }
    ui.form({ title: a.id ? `${a.first_name} ${a.last_name}` : tr('Nouvelle candidature'), nodes, drawer: true, onSave: async () => {
      const body = Object.fromEntries(Object.entries(c).map(([k, i]) => [k, i.value]));
      body.documents = docs.filter((d) => d.checked).map((d) => d.value);
      await api(a.id ? `/admissions/${a.id}` : '/admissions', { method: a.id ? 'PUT' : 'POST', body });
      await reload();
    } });
  }

  function enroll(a) {
    const cls = select(data.classes.filter((c) => c.level_id === a.level_id).map((c) => [c.id, `${c.name} — ${Math.max(0, c.capacity - c.enrolled)} ${tr('places')}`]));
    ui.form({ title: `${tr('Inscrire')} ${a.first_name} ${a.last_name}`, nodes: [field('Classe', cls)], saveLabel: tr('Inscrire'), onSave: async () => {
      await api(`/admissions/${a.id}/enroll`, { method: 'POST', body: { class_id: Number(cls.value) } });
      await reload();
    } });
  }

  const actions = (a) => (a.status === 'inscrite' ? '' : ui.more(`${a.first_name} ${a.last_name}`, [
    { icon: 'Pencil', label: tr('Modifier'), run: () => edit(a) },
    a.status === 'acceptee' && { icon: 'Plus', label: tr('Inscrire'), run: () => enroll(a) },
    ...data.next[a.status].map((s) => ({ icon: 'ChevronRight', label: `${tr('Passer à')} : ${tr(STATUS[s][0])}`, danger: s === 'refusee', run: async () => {
      if (s === 'refusee' && !await ui.ask(`${tr('Passer à')} : ${tr(STATUS[s][0])}`, { danger: true })) return;
      await run(() => api(`/admissions/${a.id}/status`, { method: 'POST', body: { status: s } }));
    } })),
  ]));

  function rows() {
    const q = ui.norm(filter.q);
    const found = data.items.filter((a) => (!filter.status || a.status === filter.status) && (!filter.level || String(a.level_id) === filter.level)
      && (!q || ui.norm(`${a.first_name} ${a.last_name} ${a.parent_name} ${a.parent_phone}`).includes(q)));
    list.replaceChildren(found.length ? ui.table([tr('Élève'), tr('Niveau'), tr('Tuteur'), tr('Téléphone'), tr('Pièces'), tr('Statut'), ''],
      found.map((a) => h('tr', {}, h('td', {}, `${a.last_name} ${a.first_name}`), h('td', {}, a.level), h('td', {}, a.parent_name), h('td', {}, h('bdi', {}, a.parent_phone)),
        h('td', {}, `${a.documents.length}/${data.docs.length}`), h('td', {}, pill(tr(STATUS[a.status][0]), STATUS[a.status][1])), h('td', { class: 'right' }, write ? actions(a) : ''))))
      : ui.empty(tr('Aucune candidature')));
  }
  function draw() {
    const count = (s) => data.items.filter((a) => a.status === s).length;
    const free = data.classes.reduce((n, c) => n + Math.max(0, c.capacity - c.enrolled), 0);
    const q = h('input', { type: 'search', placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher'), value: filter.q, oninput: () => { filter.q = q.value; rows(); } });
    const status = select([['', tr('Tous les statuts')], ...Object.entries(STATUS).map(([k, v]) => [k, tr(v[0])])], filter.status);
    const level = select([['', tr('Tous les niveaux')], ...data.levels.map((l) => [l.id, l.name])], filter.level);
    status.addEventListener('change', () => { filter.status = status.value; rows(); });
    level.addEventListener('change', () => { filter.level = level.value; rows(); });
    box.replaceChildren(
      ui.head(tr('Admissions'), `${tr('Candidatures et inscriptions')} · ${data.year?.label || ''}`,
        data.online ? h('a', { class: 'ui-button', href: '/preinscription', target: '_blank', rel: 'noopener' }, tr('Formulaire en ligne')) : '',
        write ? ui.button('', tr(data.online ? 'Fermer les préinscriptions en ligne' : 'Ouvrir les préinscriptions en ligne'), () => run(() => api('/admissions/online', { method: 'PUT', body: { online: !data.online } }))) : '',
        write ? ui.button('Plus', tr('Nouvelle candidature'), () => edit(), 'primary') : ''),
      ui.metrics(ui.metric('Users', tr('Nouvelle'), count('nouvelle')), ui.metric('Users', tr('Liste d’attente'), count('attente')),
        ui.metric('Users', tr('Acceptée'), count('acceptee')), ui.metric('Users', tr('Places disponibles'), free)),
      ui.panel(h('div', { class: 'st-filters' }, ui.search(q), status, level), list));
    rows();
  }
  root.append(box);
  draw();
}
