/* Messagerie SMS / WhatsApp : composition, historique, modèles, automatisations, paramètres. */
const AR = {
  'Messagerie SMS / WhatsApp': 'المراسلة SMS / واتساب', 'Nouveau message': 'رسالة جديدة', 'Historique': 'السجل', 'Modèles de messages': 'نماذج الرسائل', 'Automatisations': 'الأتمتة', 'Paramètres': 'الإعدادات',
  'Canal': 'القناة', 'Destinataires': 'المرسل إليهم', 'Parents sélectionnés': 'آباء محددون', 'Une classe': 'قسم', 'Un cycle': 'سلك', 'Tous les parents': 'كل الآباء', 'Enseignants': 'الأساتذة', 'Personnel': 'المستخدمون', 'Classe': 'القسم', 'Cycle': 'السلك', 'Préscolaire': 'الأولي', 'Primaire': 'الابتدائي', 'Collège': 'الإعدادي', 'Lycée': 'الثانوي',
  'Rechercher': 'بحث', 'Sans sélection, tous sont destinataires.': 'بدون تحديد يرسل للجميع.', 'Modèle': 'النموذج', 'Message libre': 'رسالة حرة', 'Message': 'الرسالة', 'Variables': 'المتغيرات', 'Aperçu': 'معاينة', 'destinataires': 'مرسل إليه', 'numéros invalides': 'أرقام غير صالحة', 'Envoyer': 'إرسال', 'Préparer les messages': 'تحضير الرسائل', 'Enregistrer en brouillon': 'حفظ كمسودة', 'Confirmer l’envoi à': 'تأكيد الإرسال إلى',
  'Date': 'التاريخ', 'Destinataire': 'المرسل إليه', 'Téléphone': 'الهاتف', 'Statut': 'الوضعية', 'Tous les canaux': 'كل القنوات', 'Tous les statuts': 'كل الوضعيات', 'Aucun message': 'لا توجد رسائل',
  'Brouillon': 'مسودة', 'En attente': 'في الانتظار', 'Envoyé': 'أرسلت', 'Distribué': 'وصلت', 'Lu': 'قرئت', 'Échec': 'فشل', 'Annulé': 'ملغاة',
  'Consulter': 'عرض', 'Copier': 'نسخ', 'Renvoyer': 'إعادة الإرسال', 'Annuler': 'إلغاء', 'Ouvrir dans WhatsApp': 'فتح في واتساب', 'Marquer comme envoyé': 'تأشير كمرسلة', 'Actualiser le statut': 'تحديث الوضعية', 'Copié': 'تم النسخ', 'Plus d’actions': 'المزيد',
  'Ajouter un modèle': 'إضافة نموذج', 'Nom': 'الاسم', 'Langue': 'اللغة', 'Modifier': 'تعديل', 'Dupliquer': 'نسخ النموذج', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع', 'Archivé': 'مؤرشف', 'Actif': 'نشط', 'Aucun modèle': 'لا توجد نماذج',
  'Notification des absences': 'إشعار الغياب', 'Notification des retards': 'إشعار التأخر', 'Relance des impayés': 'تذكير المتأخرات', 'Rappel avant échéance': 'تذكير قبل الأجل', 'Publication des bulletins': 'نشر النقط', 'Activée': 'مفعلة', 'Heure': 'الساعة', 'Jours (1=lundi)': 'الأيام (1=الإثنين)', 'Fréquence ou délai (jours)': 'الدورية أو المهلة (أيام)', 'Enregistrer': 'حفظ', 'Enregistré': 'تم الحفظ',
  'Les automatisations utilisent le modèle français correspondant ; un même événement n’est notifié qu’une fois.': 'تستعمل الأتمتة النموذج الفرنسي، ولا يكرر الإشعار.',
  'Exécution manuelle': 'تنفيذ يدوي', 'Absences du jour': 'غياب اليوم', 'Impayés échus': 'المتأخرات', 'messages préparés': 'رسائل محضرة',
  'Mode': 'النمط', 'Manuel': 'يدوي', 'Automatique': 'آلي', 'Fournisseur': 'المزود', 'Variables serveur': 'متغيرات الخادم', 'Définie': 'معرفة', 'Absente': 'غير معرفة', 'Tester la connexion': 'اختبار الاتصال', 'Connecté': 'متصل', 'Connexion refusée': 'رفض الاتصال',
  'Les clés API se configurent uniquement dans l’environnement du serveur (MSG_PROVIDER et variables du fournisseur).': 'تضبط المفاتيح في بيئة الخادم فقط.',
  'Mode manuel : rien n’est envoyé automatiquement. Les messages WhatsApp s’ouvrent prêts à envoyer.': 'نمط يدوي: لا يرسل شيء آليا.',
};
const STATE = { draft: ['Brouillon', 'mut'], queued: ['En attente', 'warn'], sent: ['Envoyé', 'ok'], delivered: ['Distribué', 'ok'], read: ['Lu', 'ok'], failed: ['Échec', 'bad'], cancelled: ['Annulé', 'mut'] };
const AUTO = { absence: 'Notification des absences', retard: 'Notification des retards', impaye: 'Relance des impayés', echeance: 'Rappel avant échéance', bulletin: 'Publication des bulletins' };
const CHANNEL = [['whatsapp', 'WhatsApp'], ['sms', 'SMS']];
let current = 'compose';

export async function renderMessaging(root, { h, api, can, pill, toast, lang, ui }) {
  const tr = (s) => (lang() === 'ar' && AR[s]) || s;
  const manage = can('admin', 'directeur');
  const select = (list, value) => { const s = h('select', {}, ...list.map(([v, l]) => h('option', { value: v }, l))); if (value != null) s.value = value; return s; };
  const field = (label, control) => h('div', {}, h('label', {}, tr(label)), control);
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  const when = (v) => new Date(`${v.replace(' ', 'T')}Z`).toLocaleString(lang() === 'ar' ? 'ar-MA' : 'fr-MA', { dateStyle: 'short', timeStyle: 'short' });
  const menu = (items) => h('td', {}, h('div', { class: 'st-row-actions' }, ui.more(tr('Plus d’actions'), items.filter(Boolean))));
  const config = await api('/messaging/provider');

  async function compose(box) {
    const [templates, classes] = await Promise.all([api('/messaging/templates'), api('/classes')]);
    const channel = select(CHANNEL);
    const audience = select([['parents', tr('Parents sélectionnés')], ['class', tr('Une classe')], ['cycle', tr('Un cycle')], ['all', tr('Tous les parents')], ['teachers', tr('Enseignants')], ...(manage ? [['staff', tr('Personnel')]] : [])]);
    const klass = select(classes.map((c) => [c.id, c.name]));
    const cycle = select([['prescolaire', tr('Préscolaire')], ['primaire', tr('Primaire')], ['college', tr('Collège')], ['lycee', tr('Lycée')]]);
    const classBox = field('Classe', klass), cycleBox = field('Cycle', cycle);
    const picked = new Set();
    const search = h('input', { type: 'search', placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    const list = h('div', { style: 'max-height:200px;overflow:auto' });
    const picker = h('div', {}, search, list);
    let people = [];
    const drawPeople = () => {
      const q = search.value.toLowerCase();
      list.replaceChildren(...people.filter((p) => `${p.name} ${p.detail || ''}`.toLowerCase().includes(q)).slice(0, 100).map((p) => {
        const check = h('input', { type: 'checkbox' });
        check.checked = picked.has(p.id);
        check.addEventListener('change', () => { check.checked ? picked.add(p.id) : picked.delete(p.id); output.replaceChildren(); });
        return h('label', { class: 'tt2-check' }, check, `${p.name}${p.detail ? ` — ${p.detail}` : ''}`);
      }));
    };
    const sync = () => run(async () => {
      const type = audience.value;
      classBox.hidden = type !== 'class';
      cycleBox.hidden = type !== 'cycle';
      picker.hidden = !['parents', 'teachers', 'staff'].includes(type);
      picked.clear();
      output.replaceChildren();
      if (!picker.hidden) { people = await api(`/messaging/recipients?type=${type}`); drawPeople(); }
    });
    const active = templates.filter((t) => !t.archived_at);
    const template = select([['', tr('Message libre')], ...active.map((t) => [t.id, `${t.name} (${t.lang.toUpperCase()})`])]);
    const text = h('textarea', { rows: 5, maxlength: 600, dir: 'auto' });
    const output = h('div', { role: 'status' });
    const payload = (extra) => ({ channel: channel.value, audience: audience.value, ids: [...picked], class_id: klass.value, cycle: cycle.value, body: text.value, ...extra });
    const preview = async () => {
      const r = await api('/messaging/compose', { method: 'POST', body: payload({ preview: true }) });
      output.replaceChildren(h('p', {}, h('b', {}, `${r.count} ${tr('destinataires')}`), r.invalid ? ` · ${r.invalid} ${tr('numéros invalides')}` : ''), h('div', { class: 'st-note', dir: 'auto' }, r.sample));
      return r;
    };
    const send = (draft) => run(async () => {
      const r = await preview();
      if (!draft && !await ui.ask(`${tr('Confirmer l’envoi à')} ${r.count} ${tr('destinataires')} ?`)) return;
      const out = await api('/messaging/compose', { method: 'POST', body: payload({ draft }) });
      toast(Object.entries(out).filter(([, n]) => n).map(([k, n]) => `${n} ${tr(STATE[k][0])}`).join(' · '), out.failed > 0);
    });
    search.addEventListener('input', drawPeople);
    audience.addEventListener('change', sync);
    template.addEventListener('change', () => { const t = active.find((x) => String(x.id) === template.value); if (t) text.value = t.body; output.replaceChildren(); });
    [channel, klass, cycle, text].forEach((el) => el.addEventListener('input', () => output.replaceChildren()));
    box.replaceChildren(ui.panel(h('div', { class: 'st-pad st-form' },
      h('div', { class: 'st-grid' }, field('Canal', channel), field('Destinataires', audience), classBox, cycleBox),
      picker, field('Modèle', template), field('Message', text),
      h('p', { class: 'st-muted' }, `${tr('Variables')} : {parent} {eleve} {classe} {date} {montant} {ecole}`),
      h('div', { class: 'st-filters' }, ui.button('Eye', tr('Aperçu'), () => run(preview)), ui.button('Save', tr('Enregistrer en brouillon'), () => send(true)),
        ui.button('Check', tr(config.live ? 'Envoyer' : 'Préparer les messages'), () => send(false), 'primary')),
      output)));
    await sync();
  }

  async function history(box) {
    const search = h('input', { type: 'search', placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    const channel = select([['', tr('Tous les canaux')], ...CHANNEL]);
    const status = select([['', tr('Tous les statuts')], ...Object.entries(STATE).map(([k, v]) => [k, tr(v[0])])]);
    const list = h('div');
    let offset = 0, timer;
    const act = (url, body) => run(async () => { await api(url, { method: 'POST', body }); await draw(); });
    const draw = async () => {
      const rows = await api(`/messaging/history?${new URLSearchParams({ q: search.value, channel: channel.value, status: status.value, limit: 25, offset })}`);
      list.replaceChildren(rows.length ? ui.table(['Date', 'Canal', 'Destinataire', 'Téléphone', 'Message', 'Statut', ''].map((x) => x && tr(x)), rows.map((m) => h('tr', {},
        h('td', {}, when(m.created_at)), h('td', {}, m.channel === 'sms' ? 'SMS' : 'WhatsApp'), h('td', {}, m.name || '—'), h('td', {}, m.phone),
        h('td', { dir: 'auto' }, m.body.length > 60 ? `${m.body.slice(0, 60)}…` : m.body),
        h('td', {}, pill(tr(STATE[m.state_now][0]), STATE[m.state_now][1])),
        menu([
          { icon: 'Eye', label: tr('Consulter'), run: () => ui.form({ title: m.name || m.phone, nodes: [h('p', { dir: 'auto' }, m.body), m.error ? h('p', { class: 'st-muted' }, m.error) : ''] }) },
          { icon: 'Copy', label: tr('Copier'), run: async () => { await navigator.clipboard.writeText(m.body); toast(tr('Copié')); } },
          m.link && { icon: 'ArrowUpRight', label: tr('Ouvrir dans WhatsApp'), run: () => window.open(m.link, '_blank', 'noopener') },
          m.state_now === 'queued' && !config.live && { icon: 'Check', label: tr('Marquer comme envoyé'), run: () => act(`/messages/${m.id}/mark-sent`) },
          m.state_now !== 'queued' && { icon: 'Repeat', label: tr('Renvoyer'), run: () => act(`/messages/${m.id}/resend`) },
          ['queued', 'draft'].includes(m.state_now) && { icon: 'Ban', label: tr('Annuler'), danger: true, run: () => act(`/messages/${m.id}/cancel`) },
          config.provider === 'twilio' && ['sent', 'delivered'].includes(m.state_now) && { icon: 'RefreshCw', label: tr('Actualiser le statut'), run: () => act(`/messages/${m.id}/refresh`) },
        ])))) : ui.empty(tr('Aucun message'), '', 'Mail'),
      ui.pagination({ total: rows.total, offset, size: 25, go: (o) => { offset = o; run(draw); } }));
    };
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { offset = 0; run(draw); }, 300); });
    [channel, status].forEach((el) => el.addEventListener('change', () => { offset = 0; run(draw); }));
    box.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, ui.search(search), channel, status), list));
    await draw();
  }

  async function templates(box) {
    const rows = await api('/messaging/templates');
    const edit = (t, copy) => {
      const name = h('input', { value: t ? `${t.name}${copy ? ' (copie)' : ''}` : '', maxlength: 80 });
      const language = select([['fr', 'Français'], ['ar', 'العربية']], t?.lang || 'fr');
      const body = h('textarea', { rows: 6, maxlength: 600, dir: 'auto' });
      body.value = t?.body || '';
      ui.form({ title: tr(t && !copy ? 'Modifier' : 'Ajouter un modèle'), drawer: true, nodes: [field('Nom', name), field('Langue', language), field('Message', body)], onSave: async () => {
        await api(t && !copy ? `/messaging/templates/${t.id}` : '/messaging/templates', { method: t && !copy ? 'PUT' : 'POST', body: { name: name.value, lang: language.value, body: body.value } });
        await templates(box);
      } });
    };
    box.replaceChildren(ui.panel(ui.bar('', ui.button('Plus', tr('Ajouter un modèle'), () => edit(), 'sm')),
      rows.length ? ui.table(['Nom', 'Langue', 'Message', 'Statut', ''].map((x) => x && tr(x)), rows.map((t) => h('tr', {},
        h('td', {}, t.name), h('td', {}, t.lang.toUpperCase()), h('td', { dir: 'auto' }, t.body), h('td', {}, pill(tr(t.archived_at ? 'Archivé' : 'Actif'), t.archived_at ? 'mut' : 'ok')),
        menu([
          { icon: 'Pencil', label: tr('Modifier'), run: () => edit(t) },
          { icon: 'Copy', label: tr('Dupliquer'), run: () => edit(t, true) },
          { icon: t.archived_at ? 'ArchiveRestore' : 'Archive', label: tr(t.archived_at ? 'Restaurer' : 'Archiver'), run: () => run(async () => { await api(`/messaging/templates/${t.id}`, { method: 'PUT', body: { archived: !t.archived_at } }); await templates(box); }) },
        ])))) : ui.empty(tr('Aucun modèle'), '', 'Mail')));
  }

  async function automations(box) {
    const values = await api('/messaging/automations');
    const controls = Object.entries(values).map(([key, a]) => {
      const on = h('input', { type: 'checkbox' });
      on.checked = a.on;
      const time = h('input', { type: 'time', value: a.time }), days = h('input', { value: a.days, size: 12 }), every = h('input', { type: 'number', min: 1, max: 60, value: a.every });
      const channel = select(CHANNEL, a.channel);
      [on, time, days, every, channel].forEach((el) => { el.disabled = !manage; });
      return { key, value: () => ({ on: on.checked, time: time.value, days: days.value, every: every.value, channel: channel.value }),
        row: h('tr', {}, h('td', {}, tr(AUTO[key])), h('td', {}, h('label', { class: 'tt2-check' }, on, tr('Activée'))), h('td', {}, time), h('td', {}, days),
          h('td', {}, ['impaye', 'echeance'].includes(key) ? every : '—'), h('td', {}, channel)) };
    });
    const now = (url) => run(async () => {
      if (!await ui.ask(`${tr('Exécution manuelle')} ?`)) return;
      const r = await api(url, { method: 'POST', body: { channel: 'whatsapp' } });
      toast(`${r.total} ${tr('messages préparés')}`);
    });
    box.replaceChildren(ui.panel(
      h('div', { class: 'st-note' }, tr('Les automatisations utilisent le modèle français correspondant ; un même événement n’est notifié qu’une fois.')),
      ui.table(['Automatisations', 'Statut', 'Heure', 'Jours (1=lundi)', 'Fréquence ou délai (jours)', 'Canal'].map(tr), controls.map((c) => c.row)),
      h('div', { class: 'st-filters' }, manage ? ui.button('Check', tr('Enregistrer'), () => run(async () => {
        await api('/messaging/automations', { method: 'PUT', body: Object.fromEntries(controls.map((c) => [c.key, c.value()])) });
        toast(tr('Enregistré'));
      }), 'primary') : '', h('span', { class: 'st-spacer' }),
      ui.button('Bell', tr('Absences du jour'), () => now('/messages/absences-today')), ui.button('Banknote', tr('Impayés échus'), () => now('/messages/overdue')))));
  }

  function settings(box) {
    const result = h('span', { role: 'status' });
    box.replaceChildren(ui.panel(h('div', { class: 'st-pad' },
      h('p', {}, `${tr('Fournisseur')} : ${config.provider} · ${tr('Mode')} : ${tr(config.live ? 'Automatique' : 'Manuel')}`),
      config.live ? '' : h('p', { class: 'st-muted' }, tr('Mode manuel : rien n’est envoyé automatiquement. Les messages WhatsApp s’ouvrent prêts à envoyer.')),
      h('p', { class: 'st-muted' }, tr('Les clés API se configurent uniquement dans l’environnement du serveur (MSG_PROVIDER et variables du fournisseur).')),
      config.variables.length ? ui.table([tr('Variables serveur'), tr('Statut')], config.variables.map((v) => h('tr', {}, h('td', {}, v.name), h('td', {}, pill(tr(v.set ? 'Définie' : 'Absente'), v.set ? 'ok' : 'bad'))))) : '',
      config.live && manage ? h('div', { class: 'st-filters' }, ui.button('RefreshCw', tr('Tester la connexion'), () => run(async () => {
        const r = await api('/messaging/test-connection', { method: 'POST' });
        result.replaceChildren(pill(tr(r.connected ? 'Connecté' : 'Connexion refusée'), r.connected ? 'ok' : 'bad'));
      })), result) : '')));
  }

  const TABS = { compose: ['Nouveau message', compose], history: ['Historique', history], templates: ['Modèles de messages', templates], automations: ['Automatisations', automations], settings: ['Paramètres', settings] };
  const host = h('div');
  const open = async (key) => {
    current = key;
    const box = h('div', {}, ui.loading());
    host.replaceChildren(box);
    try { await TABS[key][1](box); } catch (e) { box.replaceChildren(ui.failure(e.message, () => open(key))); }
  };
  root.append(ui.head(tr('Messagerie SMS / WhatsApp'), ''), ui.tabs(Object.entries(TABS).map(([k, v]) => [k, tr(v[0])]), current, open), host);
  await open(current);
}
