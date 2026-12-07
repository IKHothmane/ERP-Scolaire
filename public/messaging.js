/* Messagerie : composition, historique, modèles, automatisations, paramètres et notifications reçues. */
const AR = {
  'Messagerie': 'المراسلة', 'Nouveau message': 'رسالة جديدة', 'Historique': 'السجل', 'Modèles de messages': 'نماذج الرسائل', 'Automatisations': 'الأتمتة', 'Paramètres': 'الإعدادات', 'Reçus': 'الواردة',
  'Envoyés': 'مرسلة', 'Distribués': 'وصلت', 'En attente': 'في الانتظار', 'Échecs': 'فاشلة', 'dont statuts simulés (démonstration)': 'منها حالات محاكاة',
  'Canal': 'القناة', 'E-mail': 'البريد الإلكتروني', 'Notification interne': 'إشعار داخلي', 'Destinataires': 'المرسل إليهم', 'Parents': 'الآباء', 'Élèves': 'التلاميذ', 'Enseignants': 'الأساتذة', 'Personnel': 'المستخدمون', 'Classes': 'الأقسام', 'Niveaux': 'المستويات', 'Groupes': 'المجموعات',
  'Rechercher': 'بحث', 'Tous les filtres': 'الكل', 'Coordonnées disponibles': 'معلومات متوفرة', 'Coordonnées manquantes': 'معلومات ناقصة', 'Tout sélectionner': 'تحديد الكل', 'Tout désélectionner': 'إلغاء التحديد', 'sélectionnés': 'محدد',
  'Tél.': 'هاتف', 'Compte': 'حساب', 'Indisponible': 'غير متوفر', 'Modèle': 'النموذج', 'Message libre': 'رسالة حرة', 'Objet': 'الموضوع', 'Message': 'الرسالة', 'caractères': 'حرف', 'segments SMS': 'أجزاء SMS',
  'Pièce jointe (PDF ou image, 600 Ko)': 'مرفق (PDF أو صورة)', 'Programmer (facultatif)': 'برمجة (اختياري)', 'Aperçu': 'معاينة', 'destinataires': 'مرسل إليه', 'coordonnées manquantes': 'بدون معلومات', 'doublons écartés': 'مكرر', 'refus': 'رفض',
  'Envoyer': 'إرسال', 'Préparer les messages': 'تحضير الرسائل', 'Programmer': 'برمجة', 'Enregistrer en brouillon': 'حفظ كمسودة', 'Confirmer l’envoi à': 'تأكيد الإرسال إلى', 'Précédent': 'السابق', 'Suivant': 'التالي',
  'Date': 'التاريخ', 'Du': 'من', 'Au': 'إلى', 'Destinataire': 'المرسل إليه', 'Contact': 'الاتصال', 'Statut': 'الوضعية', 'Tous les canaux': 'كل القنوات', 'Tous les statuts': 'كل الوضعيات', 'Aucun message': 'لا توجد رسائل', 'Exporter CSV': 'تصدير CSV',
  'Brouillon': 'مسودة', 'Programmé': 'مبرمجة', 'Envoyé': 'أرسلت', 'Distribué': 'وصلت', 'Lu': 'قرئت', 'Échec': 'فشل', 'Annulé': 'ملغاة', 'simulé': 'محاكاة',
  'Consulter': 'عرض', 'Copier': 'نسخ', 'Dupliquer': 'تكرار', 'Nouvelle tentative': 'إعادة المحاولة', 'Annuler': 'إلغاء', 'Ouvrir dans WhatsApp': 'فتح في واتساب', 'Ouvrir l’e-mail': 'فتح البريد', 'Marquer comme envoyé': 'تأشير كمرسلة', 'Actualiser le statut': 'تحديث الوضعية', 'Copié': 'تم النسخ', 'Plus d’actions': 'المزيد',
  'Les réponses entrantes ne sont pas disponibles : aucune réception n’est configurée chez le fournisseur.': 'استقبال الردود غير متوفر.',
  'Ajouter un modèle': 'إضافة نموذج', 'Nom': 'الاسم', 'Langue': 'اللغة', 'Catégorie': 'الصنف', 'Modifier': 'تعديل', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع', 'Archivé': 'مؤرشف', 'Actif': 'نشط', 'Aucun modèle': 'لا توجد نماذج',
  'Absence': 'الغياب', 'Retard': 'التأخر', 'Paiement': 'الأداء', 'Inscription': 'التسجيل', 'Bulletin': 'النقط', 'Événement': 'حدث', 'Urgence': 'استعجال',
  'Absences': 'الغياب', 'Retards': 'التأخرات', 'Rappel des impayés': 'تذكير المتأخرات', 'Rappel avant échéance': 'تذكير قبل الأجل', 'Publication des bulletins': 'نشر النقط', 'Rendez-vous': 'المواعيد', 'Réinscriptions': 'إعادة التسجيل', 'Anniversaires': 'أعياد الميلاد',
  'Activée': 'مفعلة', 'Heure': 'الساعة', 'Jours (1=lundi)': 'الأيام', 'Délai (jours)': 'المهلة (أيام)', 'Date de campagne': 'تاريخ الحملة', 'Toutes les classes': 'كل الأقسام', 'Enregistrer': 'حفظ', 'Enregistré': 'تم الحفظ',
  'Chaque événement n’est notifié qu’une fois, au parent, dans les horaires autorisés.': 'يشعر كل حدث مرة واحدة ضمن الأوقات المسموحة.',
  'Exécution manuelle': 'تنفيذ يدوي', 'Absences du jour': 'غياب اليوم', 'Impayés échus': 'المتأخرات', 'messages préparés': 'رسائل محضرة',
  'Identité de l’expéditeur': 'هوية المرسل', 'Envois autorisés de': 'الإرسال من', 'à': 'إلى', 'Refus de communication': 'رفض التواصل', 'Ajouter un refus': 'إضافة رفض', 'Retirer': 'حذف', 'Aucun refus': 'لا يوجد',
  'Mode': 'النمط', 'Manuel': 'يدوي', 'Automatique': 'آلي', 'Fournisseur': 'المزود', 'Variables serveur': 'متغيرات الخادم', 'Définie': 'معرفة', 'Absente': 'غير معرفة', 'Tester la connexion': 'اختبار الاتصال', 'Connecté': 'متصل', 'Connexion refusée': 'رفض الاتصال',
  'Les clés API se configurent uniquement dans l’environnement du serveur ; leurs valeurs ne sont jamais affichées.': 'تضبط المفاتيح في الخادم فقط.',
  'L’envoi SMTP automatique n’est pas intégré : les e-mails s’ouvrent dans votre logiciel de messagerie.': 'إرسال SMTP الآلي غير متوفر.',
  'Mode manuel : rien n’est envoyé automatiquement. Les messages WhatsApp s’ouvrent prêts à envoyer.': 'نمط يدوي: لا يرسل شيء آليا.',
  'Aucune notification': 'لا توجد إشعارات', 'Marquer comme lu': 'تأشير كمقروء', 'Pièce jointe': 'مرفق',
};
const STATE = { draft: ['Brouillon', 'mut'], scheduled: ['Programmé', 'warn'], queued: ['En attente', 'warn'], sent: ['Envoyé', 'ok'], delivered: ['Distribué', 'ok'], read: ['Lu', 'ok'], failed: ['Échec', 'bad'], cancelled: ['Annulé', 'mut'] };
const AUTO = { absence: 'Absences', retard: 'Retards', impaye: 'Rappel des impayés', echeance: 'Rappel avant échéance', bulletin: 'Publication des bulletins', rendezvous: 'Rendez-vous', reinscription: 'Réinscriptions', anniversaire: 'Anniversaires' };
const CHANNEL = { whatsapp: 'WhatsApp', sms: 'SMS', email: 'E-mail', interne: 'Notification interne' };
const CATEGORY = { absence: 'Absence', retard: 'Retard', paiement: 'Paiement', inscription: 'Inscription', bulletin: 'Bulletin', evenement: 'Événement', urgence: 'Urgence' };
const AUDIENCE = { parents: 'Parents', students: 'Élèves', teachers: 'Enseignants', staff: 'Personnel', classes: 'Classes', levels: 'Niveaux', groups: 'Groupes' };
const GSM = /^[A-Za-z0-9 \r\n@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà^{}\\[\]~|€]*$/;
let current = 'compose';
let draft = null; // message à dupliquer

export async function renderMessaging(root, { h, api, can, pill, toast, lang, ui }) {
  const tr = (s) => (lang() === 'ar' && AR[s]) || s;
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  const when = (v) => new Date(`${v.replace(' ', 'T')}Z`).toLocaleString(lang() === 'ar' ? 'ar-MA' : 'fr-MA', { dateStyle: 'short', timeStyle: 'short' });

  /* ---------- notifications reçues (tous les rôles) ---------- */
  async function inbox(box) {
    const rows = await api('/messaging/inbox');
    box.replaceChildren(ui.panel(h('div', { class: 'msg-inbox' }, ...(rows.length ? rows.map((m) => h('article', {},
      h('b', { dir: 'auto' }, m.subject || tr('Notification interne')), ' ', h('small', { class: 'st-muted' }, when(m.created_at)),
      h('p', { dir: 'auto' }, m.body),
      m.file_id ? h('a', { href: `/api/messaging/files/${m.file_id}` }, `${tr('Pièce jointe')} : ${m.file}`) : '',
      m.state === 'delivered' ? ui.button('Check', tr('Marquer comme lu'), () => run(async () => { await api(`/messaging/inbox/${m.id}/read`, { method: 'POST' }); await inbox(box); }), 'sm') : ''))
      : [ui.empty(tr('Aucune notification'), '', 'Mail')]))));
  }

  const config = await api('/messaging/provider').catch(() => null);
  if (!config) { // parent, élève, enseignant : lecture de ses propres notifications uniquement
    const box = h('div');
    root.append(ui.head(tr('Messagerie'), ''), box);
    await inbox(box);
    return;
  }
  const manage = can('admin', 'directeur');
  const select = (list, value) => { const s = h('select', {}, ...list.map(([v, l]) => h('option', { value: v }, l))); if (value != null) s.value = value; return s; };
  const entries = (map) => Object.entries(map).map(([k, v]) => [k, tr(v)]);
  let uid = 0;
  const field = (label, control) => { control.id ||= `msg${++uid}`; return h('div', {}, h('label', { for: control.id }, tr(label)), control); };
  const menu = (items) => h('td', {}, h('div', { class: 'st-row-actions' }, ui.more(tr('Plus d’actions'), items.filter(Boolean))));
  const indicators = h('div');
  const refresh = async () => {
    const s = await api('/messaging/stats');
    indicators.replaceChildren(ui.metrics(ui.metric('ArrowUpRight', tr('Envoyés'), s.sent), ui.metric('Check', tr('Distribués'), s.delivered), ui.metric('Clock3', tr('En attente'), s.pending), ui.metric('CircleAlert', tr('Échecs'), s.failed)),
      s.simulated ? h('p', { class: 'st-muted' }, `${s.simulated} ${tr('dont statuts simulés (démonstration)')}`) : '');
  };

  async function compose(box) {
    const [templates] = await Promise.all([api('/messaging/templates')]);
    const channel = select(entries(CHANNEL), draft?.channel);
    const audience = select(entries(AUDIENCE).filter(([k]) => k !== 'staff' || manage));
    const picked = new Set();
    let people = [], samples = [], at = 0, seq = 0, timer, file = null, summary = null;
    const search = h('input', { type: 'search', placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    const filter = select([['', tr('Tous les filtres')], ['yes', tr('Coordonnées disponibles')], ['no', tr('Coordonnées manquantes')]]);
    const list = h('div', { class: 'msg-list' }), count = h('b'), counter = h('small', { class: 'st-muted' }), info = h('p', { class: 'st-muted' }), bubble = h('div', { class: 'msg-bubble', dir: 'auto' }), who = h('p', {});
    const reachable = (p) => (!('phone' in p) ? true : channel.value === 'email' ? p.email : channel.value === 'interne' ? p.account : p.phone);
    const shown = () => {
      const q = ui.norm(search.value);
      return people.filter((p) => ui.norm(`${p.name} ${p.detail}`).includes(q) && (!filter.value || (filter.value === 'yes') === !!reachable(p)));
    };
    const total = () => { count.textContent = `${picked.size} ${tr('sélectionnés')}`; };
    const drawPeople = () => {
      list.replaceChildren(...shown().slice(0, 300).map((p) => {
        const check = h('input', { type: 'checkbox' });
        check.checked = picked.has(p.id);
        check.addEventListener('change', () => { check.checked ? picked.add(p.id) : picked.delete(p.id); total(); later(); });
        const contacts = 'phone' in p ? [p.phone && tr('Tél.'), p.email && tr('E-mail'), p.account && tr('Compte')].filter(Boolean).join(' · ') || '—' : '';
        return h('label', { class: 'msg-row' }, check, h('span', {}, p.name, p.detail ? h('small', {}, ` · ${p.detail}`) : ''), h('small', {}, reachable(p) ? contacts : `${tr('Indisponible')} (${contacts})`));
      }));
      total();
    };
    const text = h('textarea', { rows: 6, maxlength: 600, dir: 'auto' });
    const subject = h('input', { maxlength: 120, dir: 'auto' });
    const attach = h('input', { type: 'file', accept: '.pdf,.png,.jpg,.jpeg' });
    const schedule = h('input', { type: 'datetime-local' });
    const subjectBox = field('Objet', subject), fileBox = field('Pièce jointe (PDF ou image, 600 Ko)', attach);
    const payload = (extra) => ({ channel: channel.value, audience: audience.value, ids: [...picked], body: text.value, subject: subject.value, ...extra });
    const paint = () => {
      const sample = samples[at];
      who.replaceChildren(sample ? h('b', {}, `${sample.name}${sample.ok ? '' : ` — ${tr('Indisponible')}`}`) : '');
      bubble.textContent = sample ? sample.text : text.value;
      info.textContent = summary ? `${summary.count} ${tr('destinataires')} · ${summary.invalid} ${tr('coordonnées manquantes')} · ${summary.duplicates} ${tr('doublons écartés')} · ${summary.refused} ${tr('refus')}` : '';
    };
    const preview = async () => {
      const mine = ++seq;
      if (!picked.size || !text.value.trim()) { samples = []; summary = null; paint(); return null; }
      const r = await api('/messaging/compose', { method: 'POST', body: payload({ preview: true }) });
      if (mine !== seq) return r;
      summary = r; samples = r.samples; at = Math.min(at, Math.max(0, samples.length - 1)); paint();
      return r;
    };
    function later() {
      const n = [...text.value].length, unicode = !GSM.test(text.value);
      const segments = !n ? 0 : n <= (unicode ? 70 : 160) ? 1 : Math.ceil(n / (unicode ? 67 : 153));
      counter.textContent = `${n}/600 ${tr('caractères')}${channel.value === 'sms' ? ` · ${segments} ${tr('segments SMS')}` : ''}`;
      clearTimeout(timer);
      timer = setTimeout(() => run(preview), 400);
    }
    const adapt = () => {
      subjectBox.hidden = !['email', 'interne'].includes(channel.value);
      fileBox.hidden = channel.value !== 'interne';
      drawPeople(); later();
    };
    const load = () => run(async () => { picked.clear(); people = await api(`/messaging/recipients?type=${audience.value}`); drawPeople(); later(); });
    const active = templates.filter((t) => !t.archived_at);
    const template = select([['', tr('Message libre')], ...active.map((t) => [t.id, `${t.name} (${t.lang.toUpperCase()})`])]);
    template.addEventListener('change', () => { const t = active.find((x) => String(x.id) === template.value); if (t) { text.value = t.body; later(); } });
    const variables = h('div', { class: 'msg-vars' }, ...['parent', 'eleve', 'classe', 'date', 'montant', 'ecole'].map((v) => h('button', { type: 'button', class: 'ui-button', onclick: () => { text.setRangeText(`{${v}}`, text.selectionStart, text.selectionEnd, 'end'); text.focus(); later(); } }, `{${v}}`)));
    attach.addEventListener('change', () => {
      file = null;
      const f = attach.files[0];
      if (!f) return;
      if (f.size > 600000) { attach.value = ''; toast(tr('Pièce jointe (PDF ou image, 600 Ko)'), true); return; }
      const reader = new FileReader();
      reader.onload = () => { file = { name: f.name, data: String(reader.result).split(',')[1] }; };
      reader.readAsDataURL(f);
    });
    const send = (asDraft) => run(async () => {
      const r = await preview();
      if (!r) throw new Error(tr('Destinataires'));
      if (!asDraft && !await ui.ask(`${tr('Confirmer l’envoi à')} ${r.count} ${tr('destinataires')} ?`)) return;
      const out = await api('/messaging/compose', { method: 'POST', body: payload({ draft: asDraft, scheduled_at: schedule.value || null, file: channel.value === 'interne' ? file : null }) });
      toast(Object.entries(out).filter(([, n]) => n).map(([k, n]) => `${n} ${tr(STATE[k][0])}`).join(' · '), out.failed > 0);
      await refresh();
    });
    search.addEventListener('input', drawPeople);
    filter.addEventListener('change', drawPeople);
    audience.addEventListener('change', load);
    channel.addEventListener('change', adapt);
    text.addEventListener('input', later);
    if (draft) { text.value = draft.body; subject.value = draft.subject || ''; draft = null; }
    const move = (step) => { if (samples.length) { at = (at + step + samples.length) % samples.length; paint(); } };
    box.replaceChildren(h('div', { class: 'msg-compose' },
      ui.panel(h('div', { class: 'st-pad st-form' },
        h('div', { class: 'st-grid' }, field('Canal', channel), field('Destinataires', audience)),
        h('div', { class: 'msg-bar' }, ui.search(search), filter),
        h('div', { class: 'msg-bar' }, count, h('span', { class: 'st-spacer' }),
          ui.button('', tr('Tout sélectionner'), () => { shown().forEach((p) => picked.add(p.id)); drawPeople(); later(); }, 'sm'),
          ui.button('', tr('Tout désélectionner'), () => { picked.clear(); drawPeople(); later(); }, 'sm')),
        list, field('Modèle', template), subjectBox, field('Message', text), variables, counter, fileBox, field('Programmer (facultatif)', schedule),
        h('div', { class: 'msg-bar' }, ui.button('Save', tr('Enregistrer en brouillon'), () => send(true)),
          ui.button('Check', tr(config.live ? 'Envoyer' : 'Préparer les messages'), () => send(false), 'primary')))),
      h('div', { class: 'msg-preview' }, ui.panel(h('div', { class: 'st-pad' }, h('b', {}, tr('Aperçu')), who, bubble, info,
        h('div', { class: 'msg-bar' }, ui.button('ChevronLeft', tr('Précédent'), () => move(-1), 'sm'), ui.button('ChevronRight', tr('Suivant'), () => move(1), 'sm')))))));
    subjectBox.hidden = !['email', 'interne'].includes(channel.value);
    fileBox.hidden = channel.value !== 'interne';
    await load();
  }

  async function history(box) {
    const search = h('input', { type: 'search', placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    const channel = select([['', tr('Tous les canaux')], ...entries(CHANNEL)]);
    const status = select([['', tr('Tous les statuts')], ...Object.entries(STATE).map(([k, v]) => [k, tr(v[0])])]);
    const from = h('input', { type: 'date', 'aria-label': tr('Du'), title: tr('Du') }), to = h('input', { type: 'date', 'aria-label': tr('Au'), title: tr('Au') });
    const list = h('div');
    let offset = 0, timer;
    const query = (extra) => `/messaging/history?${new URLSearchParams({ q: search.value, channel: channel.value, status: status.value, from: from.value, to: to.value, ...extra })}`;
    const act = (url) => run(async () => { await api(url, { method: 'POST' }); await draw(); await refresh(); });
    const state = (m) => h('span', {}, pill(tr(STATE[m.state_now][0]), STATE[m.state_now][1]), m.simulated ? ` (${tr('simulé')})` : '');
    const exportCsv = () => run(async () => {
      const rows = await api(query({ limit: 500, offset: 0 }));
      ui.download('messages.csv', ui.toCsv([['Date', 'Canal', 'Destinataire', 'Contact', 'Message', 'Statut', 'Simulé'], ...rows.map((m) => [when(m.created_at), CHANNEL[m.channel], m.name, m.phone, m.body, STATE[m.state_now][0], m.simulated ? 'oui' : 'non'])]));
    });
    const detail = (m) => ui.form({ title: m.name || m.phone, nodes: [h('p', {}, `${tr(CHANNEL[m.channel])} · ${m.phone} · ${when(m.created_at)}`), h('p', {}, state(m)),
      m.scheduled_at ? h('p', {}, `${tr('Programmé')} : ${m.scheduled_at.replace('T', ' ')}`) : '', m.subject ? h('b', { dir: 'auto' }, m.subject) : '', h('p', { dir: 'auto' }, m.body),
      m.file ? h('a', { href: `/api/messaging/files/${m.file_id}` }, m.file) : '', m.error ? h('p', { class: 'st-muted' }, m.error) : ''] });
    const draw = async () => {
      const rows = await api(query({ limit: 25, offset }));
      list.replaceChildren(rows.length ? ui.table(['Date', 'Canal', 'Destinataire', 'Contact', 'Message', 'Statut'].map(tr).concat(''), rows.map((m) => h('tr', {},
        h('td', {}, when(m.created_at)), h('td', {}, tr(CHANNEL[m.channel])), h('td', {}, m.name || '—'), h('td', {}, h('bdi', {}, m.phone)),
        h('td', { dir: 'auto' }, m.body.length > 60 ? `${m.body.slice(0, 60)}…` : m.body), h('td', {}, state(m)),
        menu([
          { icon: 'Eye', label: tr('Consulter'), run: () => detail(m) },
          { icon: 'Copy', label: tr('Copier'), run: async () => { await navigator.clipboard.writeText(m.body); toast(tr('Copié')); } },
          { icon: 'Plus', label: tr('Dupliquer'), run: () => { draft = m; open('compose'); tabsHost.replaceChildren(tabBar()); } },
          m.link && { icon: 'ArrowUpRight', label: tr(m.channel === 'email' ? 'Ouvrir l’e-mail' : 'Ouvrir dans WhatsApp'), run: () => window.open(m.link, '_blank', 'noopener') },
          m.state_now === 'queued' && !m.simulated && (!config.live || m.channel === 'email') && { icon: 'Check', label: tr('Marquer comme envoyé'), run: () => act(`/messages/${m.id}/mark-sent`) },
          ['failed', 'draft'].includes(m.state_now) && !m.simulated && { icon: 'Repeat', label: tr(m.state_now === 'draft' ? 'Envoyer' : 'Nouvelle tentative'), run: () => act(`/messages/${m.id}/resend`) },
          ['queued', 'draft', 'scheduled'].includes(m.state_now) && { icon: 'Ban', label: tr('Annuler'), danger: true, run: () => act(`/messages/${m.id}/cancel`) },
          config.provider === 'twilio' && ['sent', 'delivered'].includes(m.state_now) && { icon: 'RefreshCw', label: tr('Actualiser le statut'), run: () => act(`/messages/${m.id}/refresh`) },
        ])))) : ui.empty(tr('Aucun message'), '', 'Mail'),
      ui.pagination({ total: rows.total, offset, size: 25, go: (o) => { offset = o; run(draw); } }));
    };
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { offset = 0; run(draw); }, 300); });
    [channel, status, from, to].forEach((el) => el.addEventListener('change', () => { offset = 0; run(draw); }));
    box.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, ui.search(search), channel, status, from, to, ui.button('Download', tr('Exporter CSV'), exportCsv, 'sm')), list),
      h('p', { class: 'st-muted' }, tr('Les réponses entrantes ne sont pas disponibles : aucune réception n’est configurée chez le fournisseur.')));
    await draw();
  }

  async function templates(box) {
    const rows = await api('/messaging/templates');
    const edit = (t, copy) => {
      const name = h('input', { value: t ? `${t.name}${copy ? ' (copie)' : ''}` : '', maxlength: 80 });
      const language = select([['fr', 'Français'], ['ar', 'العربية']], t?.lang || 'fr');
      const category = select([['', '—'], ...entries(CATEGORY)], t?.category || '');
      const body = h('textarea', { rows: 6, maxlength: 600, dir: 'auto' });
      body.value = t?.body || '';
      ui.form({ title: tr(t && !copy ? 'Modifier' : 'Ajouter un modèle'), drawer: true, nodes: [field('Nom', name), field('Catégorie', category), field('Langue', language), field('Message', body)], onSave: async () => {
        await api(t && !copy ? `/messaging/templates/${t.id}` : '/messaging/templates', { method: t && !copy ? 'PUT' : 'POST', body: { name: name.value, lang: language.value, category: category.value, body: body.value } });
        await templates(box);
      } });
    };
    box.replaceChildren(ui.panel(ui.bar('', ui.button('Plus', tr('Ajouter un modèle'), () => edit(), 'sm')),
      rows.length ? ui.table(['Nom', 'Catégorie', 'Langue', 'Message', 'Statut'].map(tr).concat(''), rows.map((t) => h('tr', {},
        h('td', {}, t.name), h('td', {}, t.category ? tr(CATEGORY[t.category]) : '—'), h('td', {}, t.lang.toUpperCase()), h('td', { dir: 'auto' }, t.body), h('td', {}, pill(tr(t.archived_at ? 'Archivé' : 'Actif'), t.archived_at ? 'mut' : 'ok')),
        menu([
          { icon: 'Pencil', label: tr('Modifier'), run: () => edit(t) },
          { icon: 'Copy', label: tr('Dupliquer'), run: () => edit(t, true) },
          { icon: t.archived_at ? 'ArchiveRestore' : 'Archive', label: tr(t.archived_at ? 'Restaurer' : 'Archiver'), run: () => run(async () => { await api(`/messaging/templates/${t.id}`, { method: 'PUT', body: { archived: !t.archived_at } }); await templates(box); }) },
        ])))) : ui.empty(tr('Aucun modèle'), '', 'Mail')));
  }

  async function automations(box) {
    const [values, classes] = await Promise.all([api('/messaging/automations'), api('/classes')]);
    const controls = Object.entries(values).map(([key, a]) => {
      const on = h('input', { type: 'checkbox', 'aria-label': tr('Activée') });
      on.checked = a.on;
      const time = h('input', { type: 'time', value: a.time }), days = h('input', { value: a.days, size: 12 });
      const extra = key === 'reinscription' ? h('input', { type: 'date', value: a.date || '', title: tr('Date de campagne') }) : h('input', { type: 'number', min: 1, max: 60, value: a.every });
      const channel = select(entries(CHANNEL), a.channel);
      const klass = select([['', tr('Toutes les classes')], ...classes.map((c) => [c.id, c.name])], a.class_id || '');
      [on, time, days, extra, channel, klass].forEach((el) => { el.disabled = !manage; });
      return { key, value: () => ({ on: on.checked, time: time.value, days: days.value, every: key === 'reinscription' ? a.every : extra.value, date: key === 'reinscription' ? extra.value : '', channel: channel.value, class_id: klass.value }),
        row: h('tr', {}, h('td', {}, tr(AUTO[key])), h('td', {}, h('label', { class: 'msg-check' }, on, tr('Activée'))), h('td', {}, time), h('td', {}, days),
          h('td', {}, ['impaye', 'echeance', 'rendezvous', 'reinscription'].includes(key) ? extra : '—'), h('td', {}, channel), h('td', {}, klass)) };
    });
    const now = (url) => run(async () => {
      if (!await ui.ask(`${tr('Exécution manuelle')} ?`)) return;
      const r = await api(url, { method: 'POST', body: { channel: 'whatsapp' } });
      toast(`${r.total} ${tr('messages préparés')}`);
      await refresh();
    });
    box.replaceChildren(ui.panel(
      h('div', { class: 'st-note' }, tr('Chaque événement n’est notifié qu’une fois, au parent, dans les horaires autorisés.')),
      ui.table(['Automatisations', 'Statut', 'Heure', 'Jours (1=lundi)', 'Délai (jours)', 'Canal', 'Destinataires'].map(tr), controls.map((c) => c.row)),
      h('div', { class: 'st-filters' }, manage ? ui.button('Check', tr('Enregistrer'), () => run(async () => {
        await api('/messaging/automations', { method: 'PUT', body: Object.fromEntries(controls.map((c) => [c.key, c.value()])) });
        toast(tr('Enregistré'));
      }), 'primary') : '', h('span', { class: 'st-spacer' }),
      ui.button('Bell', tr('Absences du jour'), () => now('/messages/absences-today')), ui.button('Banknote', tr('Impayés échus'), () => now('/messages/overdue')))));
  }

  async function settings(box) {
    const [data, parents] = await Promise.all([api('/messaging/settings'), api('/messaging/recipients?type=parents')]);
    const sender = h('input', { value: data.sender, maxlength: 60 }), from = h('input', { type: 'time', value: data.from }), to = h('input', { type: 'time', value: data.to });
    const parent = select(parents.map((p) => [p.id, p.name])), channel = select(entries(CHANNEL));
    const optout = (parent_id, ch, refused) => run(async () => { await api('/messaging/optouts', { method: 'PUT', body: { parent_id, channel: ch, refused } }); await settings(box); });
    const result = h('span', { role: 'status' });
    const variables = [...config.variables, ...data.smtp];
    box.replaceChildren(
      ui.panel(h('div', { class: 'st-pad st-form' }, h('div', { class: 'st-grid' }, field('Identité de l’expéditeur', sender), field('Envois autorisés de', from), field('à', to)),
        manage ? ui.button('Check', tr('Enregistrer'), () => run(async () => { await api('/messaging/settings', { method: 'PUT', body: { sender: sender.value, from: from.value, to: to.value } }); toast(tr('Enregistré')); }), 'primary') : '')),
      ui.panel(ui.bar(tr('Refus de communication'), parent, channel, ui.button('Plus', tr('Ajouter un refus'), () => optout(Number(parent.value), channel.value, true), 'sm')),
        data.optouts.length ? ui.table([tr('Destinataire'), tr('Canal'), ''], data.optouts.map((o) => h('tr', {}, h('td', {}, o.name), h('td', {}, tr(CHANNEL[o.channel])), h('td', {}, ui.button('', tr('Retirer'), () => optout(o.parent_id, o.channel, false), 'sm'))))) : ui.empty(tr('Aucun refus'))),
      ui.panel(h('div', { class: 'st-pad' },
        h('p', {}, `${tr('Fournisseur')} : ${config.provider} · ${tr('Mode')} : ${tr(config.live ? 'Automatique' : 'Manuel')}`),
        config.live ? '' : h('p', { class: 'st-muted' }, tr('Mode manuel : rien n’est envoyé automatiquement. Les messages WhatsApp s’ouvrent prêts à envoyer.')),
        h('p', { class: 'st-muted' }, tr('Les clés API se configurent uniquement dans l’environnement du serveur ; leurs valeurs ne sont jamais affichées.')),
        h('p', { class: 'st-muted' }, tr('L’envoi SMTP automatique n’est pas intégré : les e-mails s’ouvrent dans votre logiciel de messagerie.')),
        ui.table([tr('Variables serveur'), tr('Statut')], variables.map((v) => h('tr', {}, h('td', {}, v.name), h('td', {}, pill(tr(v.set ? 'Définie' : 'Absente'), v.set ? 'ok' : 'mut'))))),
        config.live && manage ? h('div', { class: 'st-filters' }, ui.button('RefreshCw', tr('Tester la connexion'), () => run(async () => {
          const r = await api('/messaging/test-connection', { method: 'POST' });
          result.replaceChildren(pill(tr(r.connected ? 'Connecté' : 'Connexion refusée'), r.connected ? 'ok' : 'bad'));
        })), result) : '')));
  }

  const TABS = { compose: ['Nouveau message', compose], history: ['Historique', history], inbox: ['Reçus', inbox], templates: ['Modèles de messages', templates], automations: ['Automatisations', automations], settings: ['Paramètres', settings] };
  const host = h('div'), tabsHost = h('div');
  async function open(key) {
    current = key;
    const box = h('div', {}, ui.loading());
    host.replaceChildren(box);
    try { await TABS[key][1](box); } catch (e) { box.replaceChildren(ui.failure(e.message, () => open(key))); }
  }
  const tabBar = () => ui.tabs(Object.entries(TABS).map(([k, v]) => [k, tr(v[0])]), current, open);
  tabsHost.append(tabBar());
  root.append(ui.head(tr('Messagerie'), ''), indicators, tabsHost, host);
  await run(refresh);
  await open(current);
}
