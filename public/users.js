/* Utilisateurs : comptes, matrice des droits et sessions actives. */
const AR = {
  'Utilisateurs': 'المستخدمون', 'Comptes, droits et sessions': 'الحسابات والصلاحيات والجلسات', 'Ajouter un utilisateur': 'إضافة مستخدم', 'Total': 'المجموع', 'Actifs': 'النشطون', 'Inactifs': 'غير النشطين', 'Invitations en attente': 'دعوات في الانتظار',
  'Rôles et permissions': 'الأدوار والصلاحيات', 'Sessions actives': 'الجلسات النشطة', 'Rechercher par nom, e-mail ou téléphone': 'بحث بالاسم أو البريد أو الهاتف', 'Tous les rôles': 'كل الأدوار', 'Tous les statuts': 'كل الحالات', 'Par page': 'لكل صفحة',
  'Utilisateur': 'المستخدم', 'E-mail': 'البريد الإلكتروني', 'Rôle': 'الدور', 'Dernière connexion': 'آخر دخول', 'Statut': 'الحالة', 'Actif': 'نشط', 'Invitation en attente': 'دعوة في الانتظار', 'Désactivé': 'معطل', 'Verrouillé': 'مقفل', 'Aucun utilisateur': 'لا يوجد مستخدم',
  'Administrateur': 'مدير النظام', 'Directeur': 'المدير', 'Secrétaire': 'الكاتب', 'Comptable': 'المحاسب', 'Caissier': 'أمين الصندوق', 'Surveillant général': 'الحارس العام', 'Enseignant': 'الأستاذ', 'Bibliothécaire': 'قيم المكتبة', 'Responsable transport': 'مسؤول النقل', 'Parent': 'ولي الأمر', 'Élève': 'التلميذ',
  'Nom et prénom': 'الاسم الكامل', 'Téléphone': 'الهاتف', 'Dossier associé': 'الملف المرتبط', 'Mode d’accès': 'طريقة الولوج', 'Invitation (valable 7 jours)': 'دعوة (صالحة 7 أيام)', 'Mot de passe temporaire': 'كلمة مرور مؤقتة', 'Changement obligatoire à la première connexion': 'تغيير إلزامي عند أول دخول',
  'À transmettre à la personne. Il ne sera plus affiché.': 'سلمها للمعني. لن تظهر مرة أخرى.', 'Copier': 'نسخ', 'Copié': 'تم النسخ', 'Enregistré': 'تم الحفظ',
  'Consulter le profil': 'عرض الملف', 'Modifier': 'تعديل', 'Modifier le rôle': 'تغيير الدور', 'Gérer les permissions': 'تدبير الصلاحيات', 'Réinitialiser le mot de passe': 'إعادة تعيين كلمة المرور', 'Renvoyer l’invitation': 'إعادة إرسال الدعوة', 'Déconnecter toutes les sessions': 'قطع كل الجلسات', 'Consulter l’activité': 'عرض النشاط', 'Désactiver': 'تعطيل', 'Réactiver': 'إعادة التفعيل', 'Plus d’actions': 'إجراءات أخرى',
  'Les restrictions ne peuvent que retirer des droits du rôle.': 'القيود تسحب فقط من صلاحيات الدور.', 'Module': 'الوحدة', 'Consulter': 'عرض', 'Créer': 'إنشاء', 'Archiver': 'أرشفة', 'Exporter': 'تصدير', 'Valider': 'مصادقة',
  'Droits de base appliqués par le serveur ; certains modules ajoutent des limites (classes de l’enseignant, enfants du parent). L’export suit la consultation.': 'الصلاحيات الأساسية المطبقة من الخادم؛ بعض الوحدات تضيف قيودا.',
  'Appareil': 'الجهاز', 'Navigateur': 'المتصفح', 'Dernière activité': 'آخر نشاط', 'Connexion': 'الدخول', 'Révoquer la session': 'إلغاء الجلسة', 'Session actuelle': 'الجلسة الحالية', 'Date': 'التاريخ', 'Action': 'العملية', 'Objet': 'العنصر', 'Auteur': 'المنفذ', 'Confirmer pour': 'تأكيد بالنسبة إلى', 'Aucun résultat': 'لا توجد نتائج',
  'Élèves': 'التلاميذ', 'Enseignants et personnel': 'الأساتذة والموظفون', 'Classes et matières': 'الأقسام والمواد', 'Emploi du temps': 'استعمال الزمن', 'Absences': 'الغياب', 'Notes et bulletins': 'النقط', 'Discipline': 'الانضباط', 'Finances': 'المالية', 'Comptabilité': 'المحاسبة', 'Bibliothèque': 'المكتبة', 'Transport': 'النقل', 'E-learning': 'التعليم عن بعد', 'Visioconférence': 'الاجتماعات المرئية', 'Messagerie': 'المراسلة', 'Documents': 'الوثائق', 'Établissement': 'المؤسسة',
};
export const ROLE_LABELS = { admin: 'Administrateur', directeur: 'Directeur', secretaire: 'Secrétaire', comptable: 'Comptable', caissier: 'Caissier', surveillant: 'Surveillant général', enseignant: 'Enseignant', bibliothecaire: 'Bibliothécaire', resp_transport: 'Responsable transport', parent: 'Parent', eleve: 'Élève' };
const STATUS = { active: ['Actif', 'ok'], invited: ['Invitation en attente', 'warn'], disabled: ['Désactivé', 'mut'], locked: ['Verrouillé', 'bad'] };
const MODULES = { students: 'Élèves', teachers: 'Enseignants et personnel', classes: 'Classes et matières', timetable: 'Emploi du temps', attendance: 'Absences', grades: 'Notes et bulletins', discipline: 'Discipline', finance: 'Finances', accounting: 'Comptabilité', library: 'Bibliothèque', transport: 'Transport', elearning: 'E-learning', meetings: 'Visioconférence', messaging: 'Messagerie', documents: 'Documents', school: 'Établissement' };
const ACTIONS = { read: 'Consulter', create: 'Créer', update: 'Modifier', archive: 'Archiver', validate: 'Valider' };
const REF = { eleve: 'students', parent: 'parents', enseignant: 'teachers' };

export async function renderUsers(root, ctx) {
  const { h, api, toast, pill, ui } = ctx;
  const tr = (s) => (ctx.lang() === 'ar' && AR[s]) || s;
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  const when = (v) => (v ? new Date(typeof v === 'number' ? v : `${v.replace(' ', 'T')}${v.endsWith('Z') ? '' : 'Z'}`).toLocaleString(ctx.lang() === 'ar' ? 'ar-MA' : 'fr-MA') : '—');
  const roleName = (u) => tr(ROLE_LABELS[u.profile || u.role] || u.role);
  let uid = 0;
  const field = (label, control) => { control.id = `us${++uid}`; return h('div', {}, h('label', { for: control.id }, tr(label)), control); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const select = (list, value, attrs = {}) => { const s = h('select', attrs, ...list.map(([v, l]) => h('option', { value: v }, l))); s.value = String(value ?? list[0]?.[0] ?? ''); return s; };
  const check = (label, on) => { const box = h('input', { type: 'checkbox' }); box.checked = on; return [h('label', { class: 'tt2-check' }, box, ' ', tr(label)), box]; };
  const roles = () => Object.entries(ROLE_LABELS).map(([k, v]) => [k, tr(v)]);

  let users = [], tab = 'users';
  const kpis = h('div'), body = h('div');
  const filters = { q: '', role: '', status: '' };
  let size = 25, offset = 0;

  const secret = (password) => ui.form({ title: tr('Mot de passe temporaire'), nodes: [h('p', {}, tr('À transmettre à la personne. Il ne sera plus affiché.')), input('text', password, { readonly: true, 'aria-label': tr('Mot de passe temporaire') }),
    ui.button('Copy', tr('Copier'), () => run(async () => { await navigator.clipboard.writeText(password); toast(tr('Copié')); }))] });

  /** Liste « dossier associé » filtrée selon le rôle choisi. */
  const refPicker = (options, role, current) => {
    const box = select([['', '—']], '');
    const fill = () => {
      const list = options[REF[role.value] || 'staff'];
      box.replaceChildren(h('option', { value: '' }, '—'), ...list.map((x) => h('option', { value: x.id }, x.name)));
      box.value = String(current ?? '');
    };
    role.addEventListener('change', () => { current = ''; fill(); });
    fill();
    return box;
  };

  async function userForm(u) {
    const options = await api('/users/options');
    const name = input('text', u?.name), email = input('email', u?.email), phone = input('tel', u?.phone);
    const role = select(roles(), u ? u.profile || u.role : 'secretaire');
    const ref = refPicker(options, role, u?.ref_id);
    const mode = u ? null : select([['invite', tr('Invitation (valable 7 jours)')], ['temp', tr('Mot de passe temporaire')]], 'invite');
    const [mustNode, must] = check('Changement obligatoire à la première connexion', true);
    let created = null;
    ui.form({ title: tr(u ? 'Modifier' : 'Ajouter un utilisateur'), drawer: true,
      nodes: [field('Nom et prénom', name), field('E-mail', email), field('Téléphone', phone), u ? '' : field('Rôle', role), field('Dossier associé', ref), mode ? field('Mode d’accès', mode) : '', mode ? mustNode : ''],
      onSave: async () => {
        const data = { name: name.value.trim(), email: email.value.trim(), phone: phone.value.trim() };
        if (u) await api(`/users/${u.id}`, { method: 'PUT', body: { ...data, ...(String(u.ref_id ?? '') === ref.value ? {} : { ref_id: ref.value || null }) } });
        else created = await api('/users', { method: 'POST', body: { ...data, role: role.value, ref_id: ref.value || null, invite: mode.value === 'invite', generate: true, must_change: must.checked } });
        toast(tr('Enregistré'));
        await reload();
        if (created?.temporary_password) setTimeout(() => secret(created.temporary_password));
      } });
  }

  async function roleForm(u) {
    const options = await api('/users/options');
    const role = select(roles(), u.profile || u.role);
    const ref = refPicker(options, role, u.ref_id);
    ui.form({ title: `${tr('Modifier le rôle')} · ${u.name}`, nodes: [field('Rôle', role), field('Dossier associé', ref)], onSave: async () => {
      await api(`/users/${u.id}`, { method: 'PUT', body: { role: role.value, ref_id: ref.value || null } });
      await reload();
    } });
  }

  async function permissions(u) {
    const p = await api('/users/permissions');
    const base = p.roles[u.profile || u.role], boxes = [];
    const table = ui.table([tr('Module'), ...p.actions.map((a) => tr(ACTIONS[a]))], p.modules.filter((m) => base[m].length).map((m) => h('tr', {}, h('td', {}, tr(MODULES[m])), ...p.actions.map((a) => {
      if (!base[m].includes(a)) return h('td', {}, '—');
      const box = h('input', { type: 'checkbox', 'aria-label': `${tr(MODULES[m])} : ${tr(ACTIONS[a])}` });
      box.checked = !u.restrictions[m]?.includes(a);
      boxes.push([m, a, box]);
      return h('td', {}, box);
    }))));
    ui.form({ title: `${tr('Gérer les permissions')} · ${u.name}`, drawer: true, nodes: [h('p', { class: 'st-muted' }, tr('Les restrictions ne peuvent que retirer des droits du rôle.')), table], onSave: async () => {
      const restrictions = {};
      for (const [m, a, box] of boxes) if (!box.checked) (restrictions[m] ||= []).push(a);
      await api(`/users/${u.id}`, { method: 'PUT', body: { restrictions } });
      await reload();
    } });
  }

  const profile = (u) => ui.form({ title: u.name, drawer: true, nodes: [ui.table(['', ''], [['E-mail', u.email], ['Téléphone', u.phone || '—'], ['Rôle', roleName(u)], ['Statut', tr(STATUS[u.status][0])], ['Dernière connexion', when(u.last_login_at)]]
    .map(([k, v]) => h('tr', {}, h('th', {}, tr(k)), h('td', {}, v))))] });
  const activity = async (u) => {
    const rows = await api(`/users/${u.id}/activity`);
    ui.form({ title: `${tr('Consulter l’activité')} · ${u.name}`, drawer: true, nodes: [rows.length ? ui.table([tr('Date'), tr('Action'), tr('Objet'), tr('Auteur')],
      rows.map((r) => h('tr', {}, h('td', {}, when(r.at)), h('td', {}, r.action), h('td', {}, [r.entity, r.entity_id].filter((x) => x != null).join(' #')), h('td', {}, r.author || '—')))) : ui.empty(tr('Aucun résultat'))] });
  };
  const confirmThen = (label, u, fn, danger) => run(async () => {
    if (!await ui.ask(`${tr('Confirmer pour')} ${u.name} : ${tr(label)} ?`, { danger })) return;
    await fn();
    await reload();
  });
  const reset = (u, invite, label) => confirmThen(label, u, async () => {
    const r = await api(`/users/${u.id}/reset`, { method: 'POST', body: { invite } });
    secret(r.temporary_password);
  });

  const menu = (u) => {
    const self = u.id === ctx.user().id;
    return ui.more(`${tr('Plus d’actions')} · ${u.name}`, [
      { icon: 'Eye', label: tr('Consulter le profil'), run: () => profile(u) },
      { icon: 'Pencil', label: tr('Modifier'), run: () => run(() => userForm(u)) },
      !self && { icon: 'UsersRound', label: tr('Modifier le rôle'), run: () => run(() => roleForm(u)) },
      !self && u.role !== 'admin' && { icon: 'ShieldCheck', label: tr('Gérer les permissions'), run: () => run(() => permissions(u)) },
      !self && u.active && { icon: 'KeyRound', label: tr('Réinitialiser le mot de passe'), run: () => reset(u, false, 'Réinitialiser le mot de passe') },
      !self && u.status === 'invited' && { icon: 'Mail', label: tr('Renvoyer l’invitation'), run: () => reset(u, true, 'Renvoyer l’invitation') },
      { icon: 'LogOut', label: tr('Déconnecter toutes les sessions'), run: () => confirmThen('Déconnecter toutes les sessions', u, () => api(`/users/${u.id}/sessions`, { method: 'DELETE' })) },
      { icon: 'Activity', label: tr('Consulter l’activité'), run: () => run(() => activity(u)) },
      !self && u.active && { icon: 'Ban', label: tr('Désactiver'), danger: true, run: () => confirmThen('Désactiver', u, () => api(`/users/${u.id}`, { method: 'PUT', body: { active: false } }), true) },
      !u.active && { icon: 'UserCheck', label: tr('Réactiver'), run: () => confirmThen('Réactiver', u, () => api(`/users/${u.id}`, { method: 'PUT', body: { active: true } })) },
    ].filter(Boolean));
  };

  function list() {
    const results = h('div');
    const draw = () => {
      const q = ui.norm(filters.q);
      const rows = users.filter((u) => (!q || ui.norm(`${u.name} ${u.email} ${u.phone || ''}`).includes(q)) && (!filters.role || (u.profile || u.role) === filters.role) && (!filters.status || u.status === filters.status));
      if (offset >= rows.length) offset = 0;
      results.replaceChildren(rows.length ? ui.panel(ui.table([tr('Utilisateur'), tr('E-mail'), tr('Rôle'), tr('Dernière connexion'), tr('Statut'), ''], rows.slice(offset, offset + size).map((u) => h('tr', {},
        h('td', {}, u.name, u.phone ? h('div', { class: 'st-muted' }, u.phone) : ''), h('td', {}, u.email), h('td', {}, roleName(u)), h('td', {}, when(u.last_login_at)), h('td', {}, pill(tr(STATUS[u.status][0]), STATUS[u.status][1])), h('td', {}, menu(u))))),
      ui.pagination({ total: rows.length, offset, size, go: (o) => { offset = o; draw(); } })) : ui.empty(tr('Aucun utilisateur'), '', 'Users'));
    };
    const search = input('search', filters.q, { placeholder: tr('Rechercher par nom, e-mail ou téléphone'), 'aria-label': tr('Rechercher par nom, e-mail ou téléphone') });
    search.addEventListener('input', () => { filters.q = search.value; offset = 0; draw(); });
    const choose = (key, label, values) => { const s = select([['', tr(label)], ...values], filters[key], { 'aria-label': tr(label) }); s.addEventListener('change', () => { filters[key] = s.value; offset = 0; draw(); }); return s; };
    const per = select([25, 50, 100].map((n) => [n, String(n)]), size, { 'aria-label': tr('Par page') });
    per.addEventListener('change', () => { size = Number(per.value); offset = 0; draw(); });
    draw();
    return [h('div', { class: 'st-filters' }, ui.search(search), choose('role', 'Tous les rôles', roles()), choose('status', 'Tous les statuts', Object.entries(STATUS).map(([k, v]) => [k, tr(v[0])])), h('span', { class: 'st-spacer' }), per), results];
  }

  async function matrix() {
    const p = await api('/users/permissions');
    const role = select(roles(), 'directeur', { 'aria-label': tr('Rôle') });
    const box = h('div');
    const draw = () => {
      const m = p.roles[role.value];
      const mark = (on) => h('td', {}, on ? ui.icon('Check') : '—');
      box.replaceChildren(ui.panel(ui.table([tr('Module'), ...p.actions.map((a) => tr(ACTIONS[a])), tr('Exporter')],
        p.modules.map((mod) => h('tr', {}, h('td', {}, tr(MODULES[mod])), ...p.actions.map((a) => mark(m[mod].includes(a))), mark(m[mod].includes('read')))))));
    };
    role.addEventListener('change', draw);
    draw();
    return [h('div', { class: 'st-filters' }, role), h('p', { class: 'st-muted' }, tr('Droits de base appliqués par le serveur ; certains modules ajoutent des limites (classes de l’enseignant, enfants du parent). L’export suit la consultation.')), box];
  }

  async function sessions() {
    const rows = await api('/sessions');
    const device = (ua = '') => (/Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : '—');
    const browser = (ua = '') => (/Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '—');
    if (!rows.length) return [ui.empty(tr('Aucun résultat'))];
    return [ui.panel(ui.table([tr('Utilisateur'), tr('Appareil'), tr('Navigateur'), tr('Dernière activité'), tr('Connexion'), ''], rows.map((s) => h('tr', {},
      h('td', {}, s.name, h('div', { class: 'st-muted' }, s.email)), h('td', {}, device(s.user_agent || '')), h('td', {}, browser(s.user_agent || '')), h('td', {}, when(s.last_seen)), h('td', {}, when(s.created_at)),
      h('td', {}, s.current ? pill(tr('Session actuelle'), 'ok') : h('div', { class: 'st-row-actions' },
        ui.button('Ban', tr('Révoquer la session'), () => confirmThen('Révoquer la session', s, () => api(`/sessions/${s.id}`, { method: 'DELETE' }), true)),
        ui.button('LogOut', tr('Déconnecter toutes les sessions'), () => confirmThen('Déconnecter toutes les sessions', s, () => api(`/users/${s.user_id}/sessions`, { method: 'DELETE' }), true))))))))];
  }

  let token = 0;
  async function draw() {
    const mine = ++token;
    try {
      const nodes = await { users: list, roles: matrix, sessions }[tab]();
      if (mine === token) body.replaceChildren(...nodes);
    } catch (e) { if (mine === token) body.replaceChildren(ui.failure(e.message, draw)); }
  }
  async function reload() {
    users = await api('/users');
    const count = (fn) => users.filter(fn).length;
    kpis.replaceChildren(ui.metrics(ui.metric('Users', tr('Total'), users.length), ui.metric('UserCheck', tr('Actifs'), count((u) => u.status === 'active')),
      ui.metric('Ban', tr('Inactifs'), count((u) => !u.active)), ui.metric('Mail', tr('Invitations en attente'), count((u) => u.status === 'invited'))));
    await draw();
  }

  root.replaceChildren(ui.head(tr('Utilisateurs'), tr('Comptes, droits et sessions'), ui.button('Plus', tr('Ajouter un utilisateur'), () => run(() => userForm()), 'primary')), kpis,
    ui.tabs([['users', tr('Utilisateurs')], ['roles', tr('Rôles et permissions')], ['sessions', tr('Sessions actives')]], tab, (k) => { tab = k; draw(); }), body);
  try { await reload(); } catch (e) { body.replaceChildren(ui.failure(e.message, reload)); }
}
