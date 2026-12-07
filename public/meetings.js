/* Visioconférence : planification, calendrier et dossier de réunion. */
const AR = {
  'Visioconférence': 'الاجتماعات المرئية', 'Réunions en ligne et cours à distance': 'الاجتماعات والدروس عن بعد', 'Planifier une réunion': 'برمجة اجتماع',
  'Programmées': 'المبرمجة', 'Aujourd’hui': 'اليوم', 'Terminées': 'المنتهية', 'Annulées': 'الملغاة', 'À venir': 'القادمة', 'Calendrier': 'التقويم', 'Historique': 'السجل',
  'Rechercher': 'بحث', 'Toutes les classes': 'كل الأقسام', 'Tous les organisateurs': 'كل المنظمين', 'Tous les enseignants': 'كل الأساتذة', 'Tous les types': 'كل الأنواع', 'Tous les statuts': 'كل الحالات',
  'Titre': 'العنوان', 'Date': 'التاريخ', 'Heure': 'الساعة', 'Organisateur': 'المنظم', 'Participants': 'المشاركون', 'Durée': 'المدة', 'Plateforme': 'المنصة', 'Statut': 'الحالة', 'Type': 'النوع', 'Description': 'الوصف',
  'Programmée': 'مبرمجة', 'En cours': 'جارية', 'Terminée': 'منتهية', 'Annulée': 'ملغاة', 'Statut calculé selon l’horaire programmé, sans suivi des connexions.': 'الحالة محسوبة حسب التوقيت المبرمج دون تتبع الاتصالات.',
  'Cours en ligne': 'درس عن بعد', 'Soutien scolaire': 'الدعم المدرسي', 'Réunion parents-professeurs': 'اجتماع الآباء والأساتذة', 'Conseil de classe': 'مجلس القسم', 'Réunion administrative': 'اجتماع إداري', 'Autre': 'آخر',
  'Durée (minutes)': 'المدة (دقائق)', 'Lien de réunion': 'رابط الاجتماع', 'Laisser vide pour générer une salle Jitsi.': 'اتركه فارغا لإنشاء قاعة Jitsi.',
  'Rappel avant la réunion': 'تذكير قبل الاجتماع', 'Aucun': 'بدون', '15 minutes': '15 دقيقة', '1 heure': 'ساعة', '1 jour': 'يوم', 'Canal': 'القناة',
  'Cours E-learning lié': 'الدرس الإلكتروني المرتبط', 'Créneau de l’emploi du temps': 'حصة استعمال الزمن', 'Classes': 'الأقسام', 'Élèves': 'التلاميذ', 'Parents': 'الآباء', 'Enseignants': 'الأساتذة', 'Personnel': 'الموظفون',
  'Filtrer la liste': 'تصفية اللائحة', 'Choisissez au moins un participant': 'اختر مشاركا واحدا على الأقل',
  'Consulter': 'عرض', 'Modifier': 'تعديل', 'Rejoindre': 'انضمام', 'Copier le lien': 'نسخ الرابط', 'Envoyer une invitation': 'إرسال دعوة', 'Envoyer un rappel': 'إرسال تذكير', 'Dupliquer': 'نسخ الاجتماع', 'Reporter': 'تأجيل', 'Annuler la réunion': 'إلغاء الاجتماع',
  'Confirmer l’annulation de': 'تأكيد إلغاء', 'Les participants ne sont pas prévenus automatiquement.': 'لا يتم إشعار المشاركين تلقائيا.',
  'Envoyer': 'إرسال', 'En file d’attente': 'في الانتظار', 'Envoyés': 'مرسلة', 'Échecs': 'فاشلة', 'Lien copié': 'تم نسخ الرابط', 'Enregistré': 'تم الحفظ',
  'Informations générales': 'معلومات عامة', 'Participants invités': 'المدعوون', 'Lien de connexion': 'رابط الاتصال', 'Documents associés': 'الوثائق المرفقة', 'Historique des notifications': 'سجل الإشعارات',
  'Ajouter un document': 'إضافة وثيقة', 'Fichier (PDF ou image, 4 Mo)': 'ملف (PDF أو صورة، 4 ميغا)', 'Retour': 'رجوع', 'Aucune réunion': 'لا يوجد اجتماع', 'Aucun document': 'لا توجد وثائق', 'Aucune notification': 'لا توجد إشعارات',
  'Invitation': 'دعوة', 'Rappel': 'تذكير', 'Précédent': 'السابق', 'Suivant': 'التالي', 'Champ requis': 'حقل مطلوب', 'Plus d’actions': 'إجراءات أخرى',
  'Activez la salle d’attente ou un mot de passe dans le service de visioconférence. L’enregistrement n’est jamais activé par l’application.': 'فعّل قاعة الانتظار أو كلمة المرور في خدمة الاجتماع. التطبيق لا يفعّل التسجيل أبدا.',
};
const STATUS = { programmee: ['Programmée', ''], en_cours: ['En cours', 'ok'], terminee: ['Terminée', ''], annulee: ['Annulée', 'bad'] };
const KIND = { cours: 'Cours en ligne', soutien: 'Soutien scolaire', reunion_parents: 'Réunion parents-professeurs', conseil: 'Conseil de classe', administrative: 'Réunion administrative', autre: 'Autre' };
const PROVIDER = { jitsi: 'Jitsi Meet', meet: 'Google Meet', zoom: 'Zoom', teams: 'Microsoft Teams', autre: 'Autre' };
const GROUPS = { class: 'Classes', student: 'Élèves', parent: 'Parents', teacher: 'Enseignants', staff: 'Personnel' };

export async function renderMeetings(root, arg, ctx) {
  const { h, api, can, fdate, pill, toast, ui } = ctx;
  const lang = ctx.lang || (() => document.documentElement.lang || 'fr');
  const tr = (s) => (lang() === 'ar' && AR[s]) || s;
  const locale = () => (lang() === 'ar' ? 'ar-MA' : 'fr-MA');
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };

  let uid = 0;
  const field = (label, control) => { control.id = `mt${++uid}`; return h('div', {}, h('label', { for: control.id }, tr(label)), control); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const select = (list, value, attrs = {}) => { const s = h('select', attrs, ...list.map(([v, l]) => h('option', { value: v }, l))); s.value = String(value ?? list[0]?.[0] ?? ''); return s; };
  const entries = (map) => Object.entries(map).map(([k, v]) => [k, tr(v)]);
  const badge = (m) => pill(tr(STATUS[m.status][0]), STATUS[m.status][1]);
  const day = (m) => m.starts_at.slice(0, 10);
  const hour = (m) => m.starts_at.slice(11, 16);
  const who = (m) => (m.participants.length ? `${m.participants.slice(0, 2).map((p) => p.name).join(', ')}${m.participants.length > 2 ? ` +${m.participants.length - 2}` : ''}` : m.class_name || '—');
  const open = (m) => m.status === 'programmee' || m.status === 'en_cours';

  const join = (m) => window.open(m.url, '_blank', 'noopener,noreferrer');
  const copy = (m) => run(async () => { await navigator.clipboard.writeText(m.url); toast(tr('Lien copié')); });

  /* ---------- planification ---------- */
  async function planner(source, mode, after) {
    const o = await api('/meetings/options');
    const m = source || {};
    const editing = mode === 'edit' || mode === 'postpone';
    const title = input('text', m.title, { maxlength: 200 }), notes = h('textarea', { rows: 3 });
    notes.value = m.notes || '';
    const kind = select(entries(KIND), m.kind || 'cours');
    const date = input('date', mode === 'copy' ? '' : m.starts_at?.slice(0, 10)), time = input('time', m.starts_at?.slice(11, 16));
    const duration = input('number', m.duration_min || 45, { min: 5, max: 600 });
    const organizer = o.organizers.length ? select(o.organizers.map((u) => [u.id, u.name]), m.organizer_id ?? '') : null;
    if (organizer && !m.organizer_id) organizer.selectedIndex = 0;
    const provider = select(Object.entries(PROVIDER).filter(([k]) => k !== 'autre' || m.provider === 'autre'), m.provider || 'jitsi');
    const url = input('url', mode === 'copy' && m.provider === 'jitsi' ? '' : m.url);
    provider.addEventListener('change', () => { url.value = provider.value === m.provider && mode !== 'copy' ? m.url : ''; });
    const reminder = select([['', tr('Aucun')], ['15', tr('15 minutes')], ['60', tr('1 heure')], ['1440', tr('1 jour')]], m.reminder_min ?? '');
    const channel = select([['whatsapp', 'WhatsApp'], ['sms', 'SMS']], m.reminder_channel || 'whatsapp');
    const course = select([['', '—'], ...o.courses.map((c) => [c.id, c.name])], m.course_id ?? '');
    const slot = select([['', '—'], ...o.slots.map((s) => [s.id, `${new Date(2024, 0, s.day).toLocaleDateString(locale(), { weekday: 'short' })} ${s.start_time} · ${s.name}`])], '');

    const chosen = new Set((m.participants || []).map((p) => `${p.kind}:${p.ref_id}`));
    if (!m.participants?.length && m.class_id) chosen.add(`class:${m.class_id}`);
    const boxes = new Map();
    const groups = Object.entries(GROUPS).map(([key, label]) => {
      const items = o[key].map((x) => {
        const box = h('input', { type: 'checkbox' });
        box.checked = chosen.has(`${key}:${x.id}`);
        boxes.set(`${key}:${x.id}`, box);
        return h('label', { class: 'tt2-check' }, box, ' ', x.name);
      });
      const search = input('search', '', { placeholder: tr('Filtrer la liste'), 'aria-label': tr('Filtrer la liste') });
      search.addEventListener('input', () => items.forEach((n) => { n.hidden = !ui.norm(n.textContent).includes(ui.norm(search.value)); }));
      const count = o[key].filter((x) => chosen.has(`${key}:${x.id}`)).length;
      return h('details', { class: 'mt-group', open: count > 0 }, h('summary', {}, `${tr(label)}${count ? ` (${count})` : ''}`), search, h('div', { class: 'mt-list' }, ...items));
    });

    // Un créneau choisi prérempli la prochaine date correspondante, les horaires et la classe.
    slot.addEventListener('change', () => {
      const s = o.slots.find((x) => String(x.id) === slot.value);
      if (!s) return;
      const next = new Date();
      next.setDate(next.getDate() + ((s.day - next.getDay() + 7) % 7 || 7));
      date.value = next.toLocaleDateString('sv');
      time.value = s.start_time;
      const [a, b] = [s.start_time, s.end_time].map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)));
      duration.value = b - a;
      const box = boxes.get(`class:${s.class_id}`);
      if (box) box.checked = true;
    });

    ui.form({ title: tr(mode === 'postpone' ? 'Reporter' : editing ? 'Modifier' : 'Planifier une réunion'), drawer: true,
      nodes: mode === 'postpone' ? [field('Date', date), field('Heure', time), field('Durée (minutes)', duration)] : [
        field('Titre', title), field('Description', notes), field('Type', kind), field('Créneau de l’emploi du temps', slot), field('Date', date), field('Heure', time), field('Durée (minutes)', duration),
        organizer ? field('Organisateur', organizer) : '', h('div', {}, h('label', {}, tr('Participants')), ...groups),
        field('Plateforme', provider), field('Lien de réunion', url), h('small', { class: 'st-muted' }, tr('Laisser vide pour générer une salle Jitsi.')),
        field('Rappel avant la réunion', reminder), field('Canal', channel), field('Cours E-learning lié', course),
        h('p', { class: 'st-note' }, tr('Activez la salle d’attente ou un mot de passe dans le service de visioconférence. L’enregistrement n’est jamais activé par l’application.'))],
      onSave: async () => {
        if (!date.value || !time.value) throw new Error(tr('Champ requis'));
        const body = { starts_at: `${date.value}T${time.value}`, duration_min: Number(duration.value) };
        if (mode !== 'postpone') {
          const participants = [...boxes].filter(([, b]) => b.checked).map(([k]) => { const [p, id] = k.split(':'); return { kind: p, ref_id: Number(id) }; });
          if (!participants.length) throw new Error(tr('Choisissez au moins un participant'));
          Object.assign(body, { title: title.value.trim(), notes: notes.value, kind: kind.value, provider: provider.value, url: url.value.trim(), participants,
            reminder_min: reminder.value || null, reminder_channel: channel.value, course_id: course.value || null });
          if (organizer) body.organizer_id = Number(organizer.value);
        }
        const r = await api(editing ? `/meetings/${m.id}` : '/meetings', { method: editing ? 'PUT' : 'POST', body });
        toast(tr('Enregistré'));
        await after(editing ? m.id : r.id);
      } });
  }

  const send = (m, type, after) => {
    const channel = select([['whatsapp', 'WhatsApp'], ['sms', 'SMS']], m.reminder_channel || 'whatsapp');
    ui.form({ title: tr(type === 'rappel' ? 'Envoyer un rappel' : 'Envoyer une invitation'), saveLabel: tr('Envoyer'), nodes: [h('p', {}, m.title), field('Canal', channel)], onSave: async () => {
      const r = await api(`/meetings/${m.id}/notify`, { method: 'POST', body: { type, channel: channel.value } });
      toast(`${tr('En file d’attente')} : ${r.queued} · ${tr('Envoyés')} : ${r.sent} · ${tr('Échecs')} : ${r.failed}`);
      await after();
    } });
  };

  const menu = (m, after) => ui.more(`${tr('Plus d’actions')} · ${m.title}`, [
    { icon: 'Eye', label: tr('Consulter'), run: () => { location.hash = `#meetings/${m.id}`; } },
    m.can_manage && open(m) && { icon: 'Pencil', label: tr('Modifier'), run: () => run(() => planner(m, 'edit', after)) },
    open(m) && { icon: 'Video', label: tr('Rejoindre'), run: () => join(m) },
    { icon: 'Copy', label: tr('Copier le lien'), run: () => copy(m) },
    m.can_notify && open(m) && { icon: 'Mail', label: tr('Envoyer une invitation'), run: () => send(m, 'invitation', after) },
    m.can_notify && open(m) && { icon: 'Bell', label: tr('Envoyer un rappel'), run: () => send(m, 'rappel', after) },
    can('admin', 'directeur', 'secretaire', 'enseignant') && { icon: 'Repeat', label: tr('Dupliquer'), run: () => run(() => planner(m, 'copy', async (id) => { location.hash = `#meetings/${id}`; })) },
    m.can_manage && open(m) && { icon: 'CalendarRange', label: tr('Reporter'), run: () => run(() => planner(m, 'postpone', after)) },
    m.can_manage && open(m) && { icon: 'Ban', label: tr('Annuler la réunion'), danger: true, run: () => run(async () => {
      if (!await ui.ask(`${tr('Confirmer l’annulation de')} « ${m.title} » ? ${tr('Les participants ne sont pas prévenus automatiquement.')}`, { danger: true })) return;
      await api(`/meetings/${m.id}`, { method: 'DELETE' });
      await after();
    }) },
  ].filter(Boolean));

  /* ---------- dossier ---------- */
  async function folder(id) {
    const m = await api(`/meetings/${id}`);
    const reload = () => folder(id);
    const section = (title, ...nodes) => h('section', { class: 'mt-section' }, h('h2', {}, tr(title)), ...nodes);
    const info = [['Type', tr(KIND[m.kind] || m.kind)], ['Date', fdate(day(m))], ['Heure', hour(m)], ['Durée', `${m.duration_min} min`], ['Organisateur', m.host_name || '—'], ['Plateforme', PROVIDER[m.provider]],
      ...(m.course_title ? [['Cours E-learning lié', m.course_title]] : [])];
    const addFile = () => {
      const file = h('input', { type: 'file', accept: '.pdf,.png,.jpg,.jpeg' });
      ui.form({ title: tr('Ajouter un document'), nodes: [field('Fichier (PDF ou image, 4 Mo)', file)], onSave: async () => {
        const f = file.files[0];
        if (!f) throw new Error(tr('Champ requis'));
        const res = await fetch(`/api/meetings/${id}/files?name=${encodeURIComponent(f.name)}`, { method: 'POST', headers: { 'Content-Type': f.type }, body: f });
        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `Erreur ${res.status}`);
        await reload();
      } });
    };
    root.replaceChildren(h('div', {}, h('a', { class: 'ui-link', href: '#meetings' }, tr('Retour')),
      ui.head(m.title, `${fdate(day(m))} · ${hour(m)}`, badge(m), open(m) ? ui.button('Video', tr('Rejoindre'), () => join(m), 'primary') : '', ui.button('Copy', tr('Copier le lien'), () => copy(m)),
        m.can_manage && open(m) ? ui.button('Pencil', tr('Modifier'), () => run(() => planner(m, 'edit', reload))) : '', menu(m, reload)),
      h('p', { class: 'st-muted' }, tr('Statut calculé selon l’horaire programmé, sans suivi des connexions.')),
      section('Informations générales', m.notes ? h('p', { class: 'mt-text' }, m.notes) : '', h('dl', { class: 'mt-info' }, ...info.flatMap(([k, v]) => [h('dt', {}, tr(k)), h('dd', {}, v)]))),
      section('Participants invités', m.participants.length ? ui.table([tr('Participants'), tr('Type')], m.participants.map((p) => h('tr', {}, h('td', {}, p.name), h('td', {}, tr(GROUPS[p.kind]))))) : h('p', {}, m.class_name || '—')),
      section('Lien de connexion', h('a', { class: 'ui-link mt-url', href: m.url, target: '_blank', rel: 'noopener noreferrer' }, m.url.split('#')[0])),
      section('Documents associés', m.files.length ? h('ul', {}, ...m.files.map((f) => h('li', {}, h('a', { class: 'ui-link', href: `/api/meeting-files/${f.id}`, download: f.name }, f.name)))) : h('p', { class: 'st-muted' }, tr('Aucun document')),
        m.can_manage ? ui.button('Upload', tr('Ajouter un document'), addFile) : ''),
      m.can_manage ? section('Historique des notifications', m.notifications.length ? ui.table([tr('Date'), tr('Type'), tr('Canal'), tr('En file d’attente'), tr('Envoyés'), tr('Échecs'), tr('Organisateur')],
        m.notifications.map((n) => h('tr', {}, ...[n.created_at, tr(n.type === 'rappel' ? 'Rappel' : 'Invitation'), n.channel, n.queued, n.sent, n.failed, n.author || '—'].map((v) => h('td', {}, String(v))))))
        : h('p', { class: 'st-muted' }, tr('Aucune notification'))) : ''));
  }

  /* ---------- liste ---------- */
  async function dashboard() {
    let rows = await api('/meetings');
    let tab = sessionStorage.getItem('mt-tab') || 'next';
    let month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const filters = { q: '', cls: '', host: '', kind: '', status: '' };
    const kpis = h('div'), tools = h('div', { class: 'st-filters' }), body = h('div');
    const classesOf = (m) => [...m.participants.filter((p) => p.kind === 'class').map((p) => p.name), ...(m.class_name ? [m.class_name] : [])];
    const filtered = () => rows.filter((m) => (!filters.q || ui.norm(`${m.title} ${m.host_name || ''} ${who(m)}`).includes(ui.norm(filters.q)))
      && (!filters.cls || classesOf(m).includes(filters.cls)) && (!filters.host || m.host_name === filters.host)
      && (!filters.kind || m.kind === filters.kind) && (!filters.status || m.status === filters.status));
    const table = (list) => (list.length ? ui.panel(ui.table([tr('Titre'), tr('Date'), tr('Heure'), tr('Organisateur'), tr('Participants'), tr('Durée'), tr('Plateforme'), tr('Statut'), ''],
      list.map((m) => h('tr', {}, h('td', {}, h('a', { class: 'ui-link', href: `#meetings/${m.id}` }, m.title), h('div', { class: 'st-muted' }, tr(KIND[m.kind] || m.kind))),
        ...[fdate(day(m)), hour(m), m.host_name || '—', who(m), `${m.duration_min} min`, PROVIDER[m.provider]].map((v) => h('td', {}, v)), h('td', {}, badge(m)), h('td', {}, menu(m, reload))))))
      : ui.empty(tr('Aucune réunion'), '', 'Video'));
    const calendar = (list) => {
      const first = (month.getDay() + 6) % 7, count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      const move = (n) => { month = new Date(month.getFullYear(), month.getMonth() + n, 1); draw(); };
      const cells = [...Array(7)].map((_, i) => h('div', { class: 'mt-day mt-dow' }, new Date(2024, 0, i + 1).toLocaleDateString(locale(), { weekday: 'short' })));
      for (let i = 0; i < first; i++) cells.push(h('div', { class: 'mt-day mt-blank' }));
      for (let d = 1; d <= count; d++) {
        const key = new Date(month.getFullYear(), month.getMonth(), d).toLocaleDateString('sv');
        cells.push(h('div', { class: `mt-day${key === new Date().toLocaleDateString('sv') ? ' mt-today' : ''}` }, h('b', {}, String(d)),
          ...list.filter((m) => day(m) === key).map((m) => h('a', { href: `#meetings/${m.id}`, class: m.status === 'annulee' ? 'mt-off' : '', title: m.title }, `${hour(m)} ${m.title}`))));
      }
      return h('div', {}, h('div', { class: 'mt-nav' }, ui.button('ChevronLeft', tr('Précédent'), () => move(-1)), h('strong', {}, month.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })), ui.button('ChevronRight', tr('Suivant'), () => move(1))),
        h('div', { class: 'mt-calendar' }, ...cells));
    };
    const draw = () => {
      const list = filtered();
      body.replaceChildren(tab === 'calendar' ? calendar(list) : table(tab === 'next' ? list.filter(open) : list.filter((m) => !open(m)).reverse()));
    };
    const drawKpis = () => {
      const count = (fn) => rows.filter(fn).length;
      const today = new Date().toLocaleDateString('sv');
      kpis.replaceChildren(ui.metrics(ui.metric('CalendarDays', tr('Programmées'), count((m) => m.status === 'programmee')), ui.metric('Clock3', tr('Aujourd’hui'), count((m) => day(m) === today && m.status !== 'annulee')),
        ui.metric('Check', tr('Terminées'), count((m) => m.status === 'terminee')), ui.metric('Ban', tr('Annulées'), count((m) => m.status === 'annulee'))));
    };
    async function reload() { rows = await api('/meetings'); drawKpis(); draw(); }
    const choose = (key, label, values) => {
      const s = select([['', tr(label)], ...values], '', { 'aria-label': tr(label) });
      s.addEventListener('change', () => { filters[key] = s.value; draw(); });
      return s;
    };
    const unique = (list) => [...new Set(list.filter(Boolean))].sort().map((v) => [v, v]);
    const q = input('search', '', { placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    q.addEventListener('input', () => { filters.q = q.value; draw(); });
    tools.append(ui.search(q), choose('cls', 'Toutes les classes', unique(rows.flatMap(classesOf))), choose('host', 'Tous les organisateurs', unique(rows.map((m) => m.host_name))),
      choose('kind', 'Tous les types', entries(KIND)), choose('status', 'Tous les statuts', Object.entries(STATUS).map(([k, v]) => [k, tr(v[0])])));
    root.replaceChildren(h('div', {}, ui.head(tr('Visioconférence'), tr('Réunions en ligne et cours à distance'),
      can('admin', 'directeur', 'secretaire', 'enseignant') ? ui.button('Plus', tr('Planifier une réunion'), () => run(() => planner(null, 'new', reload)), 'primary') : ''),
    kpis, ui.tabs([['next', tr('À venir')], ['calendar', tr('Calendrier')], ['history', tr('Historique')]], tab, (k) => { tab = k; sessionStorage.setItem('mt-tab', k); draw(); }), tools, body));
    drawKpis();
    draw();
  }

  try {
    if (arg) await folder(Number(arg));
    else await dashboard();
  } catch (e) { root.replaceChildren(ui.failure(e.message, () => renderMeetings(root, arg, ctx))); }
}
