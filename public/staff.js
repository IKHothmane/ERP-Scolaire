import { icon, dialog, preferences, savePreference } from './workspace.js';

const AR = {
  'Personnel': 'الموظفون', 'Nouveau membre': 'موظف جديد', 'Modifier le membre': 'تعديل الموظف', 'Importer': 'استيراد', 'Exporter': 'تصدير', 'Colonnes': 'الأعمدة', 'Chargement…': 'جارٍ التحميل…',
  'Total': 'المجموع', 'Actifs': 'النشطون', 'En congé': 'في عطلة', 'Inactifs': 'غير النشطين', 'Non géré': 'غير مدعوم', 'Actif': 'نشط', 'Inactif': 'غير نشط', 'Tous les statuts': 'كل الوضعيات',
  'Rechercher par nom, CIN, téléphone ou e-mail': 'البحث بالاسم أو البطاقة الوطنية أو الهاتف أو البريد', 'Toutes les fonctions': 'كل الوظائف', 'Tous les services': 'كل المصالح', 'Réinitialiser': 'إعادة التعيين',
  'Nom complet': 'الاسم الكامل', 'Fonction': 'الوظيفة', 'Service': 'المصلحة', 'Téléphone': 'الهاتف', 'E-mail': 'البريد الإلكتروني', 'Date d’embauche': 'تاريخ التوظيف', 'Statut': 'الوضعية', 'CIN': 'البطاقة الوطنية',
  'Actions': 'الإجراءات', 'Dossier': 'الملف', 'Plus d’actions': 'المزيد من الإجراءات', 'Précédent': 'السابق', 'Suivant': 'التالي', 'par page': 'في الصفحة', 'sur': 'من', 'Aucun membre trouvé': 'لم يتم العثور على أي موظف',
  'Aucun membre enregistré': 'لا يوجد موظفون مسجلون', 'Modifiez la recherche ou les filtres.': 'غيّر البحث أو عوامل التصفية.', 'Consulter le dossier': 'عرض الملف', 'Modifier': 'تعديل', 'Modifier l’affectation': 'تعديل الإسناد',
  'Consulter le planning': 'عرض التوقيت', 'Enregistrer une absence ou un congé': 'تسجيل غياب أو عطلة', 'Générer une attestation de travail': 'إنشاء شهادة عمل', 'Imprimer la fiche': 'طباعة البطاقة', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع',
  'Annuler': 'إلغاء', 'Enregistrer': 'حفظ', 'Fermer': 'إغلاق', 'Informations personnelles': 'المعلومات الشخصية', 'Fonction et affectation': 'الوظيفة والإسناد', 'Horaires et planning': 'الحصص والتوقيت',
  'Présences et absences': 'الحضور والغياب', 'Congés': 'العطل', 'Contrats et rémunération': 'العقود والأجور', 'Documents administratifs': 'الوثائق الإدارية', 'Historique': 'السجل', 'Identité': 'الهوية', 'Coordonnées': 'المعطيات الشخصية',
  'Poste': 'المنصب', 'Nom': 'الاسم العائلي', 'Prénom': 'الاسم الشخصي', 'Champ requis': 'حقل مطلوب', 'Format de CIN invalide': 'صيغة البطاقة الوطنية غير صحيحة', 'CIN déjà utilisé par': 'البطاقة الوطنية مستعملة من طرف',
  'Téléphone invalide': 'رقم هاتف غير صحيح', 'E-mail invalide': 'بريد إلكتروني غير صحيح', 'Corrigez les champs indiqués.': 'صحّح الحقول المشار إليها.', 'Membre créé': 'تم إنشاء الموظف', 'Modifications enregistrées': 'تم حفظ التعديلات',
  'Créer le membre': 'إنشاء الموظف', 'Archiver le membre': 'أرشفة الموظف', 'Restaurer le membre': 'استرجاع الموظف', 'Membre archivé': 'تمت أرشفة الموظف', 'Membre restauré': 'تم استرجاع الموظف',
  'Le membre passe au statut « inactif » : sa fiche et son historique sont conservés et il peut être restauré. Son compte utilisateur n’est pas modifié.': 'سيصبح الموظف «غير نشط»: تبقى بطاقته وسجله محفوظين ويمكن استرجاعه. حسابه كمستخدم لا يتغير.',
  'Le membre redevient « actif » (en poste).': 'سيعود الموظف «نشطا» (في منصبه).', 'La fonction est indépendante du rôle utilisateur et des permissions.': 'الوظيفة مستقلة عن دور المستخدم وصلاحياته.',
  'Gérer les comptes utilisateurs': 'تدبير حسابات المستخدمين', 'Ancienneté': 'الأقدمية', 'Service (déduit de la fonction)': 'المصلحة (مستنتجة من الوظيفة)', 'Direction': 'الإدارة', 'Administration': 'الإدارة الإدارية',
  'Finance': 'المالية', 'Vie scolaire': 'الحياة المدرسية', 'Transport': 'النقل', 'Sécurité': 'الأمن', 'Entretien': 'الصيانة', 'Bibliothèque': 'المكتبة', 'Santé': 'الصحة', 'Autres': 'أخرى',
  'Le planning et les horaires du personnel ne sont pas encore enregistrés : une nouvelle table est nécessaire.': 'توقيت الموظفين غير مسجل بعد: يلزم جدول جديد.',
  'Les présences et absences du personnel ne sont pas encore enregistrées : une nouvelle table est nécessaire.': 'حضور وغياب الموظفين غير مسجل بعد: يلزم جدول جديد.',
  'Les congés ne sont pas encore enregistrés : une nouvelle table est nécessaire. Le statut « En congé » ne peut donc pas être calculé.': 'العطل غير مسجلة بعد: يلزم جدول جديد، لذلك لا يمكن احتساب وضعية «في عطلة».',
  'Les contrats, le numéro CNSS et la rémunération ne sont pas encore enregistrés : de nouveaux champs sont nécessaires. Données réservées à la direction.': 'العقود ورقم الضمان الاجتماعي والأجر غير مسجلة بعد: يلزم إضافة حقول جديدة. معطيات خاصة بالإدارة.',
  'Les documents administratifs ne sont pas encore pris en charge : une nouvelle table est nécessaire. Données réservées à la direction.': 'الوثائق الإدارية غير مدعومة بعد: يلزم جدول جديد. معطيات خاصة بالإدارة.',
  'Date et heure': 'التاريخ والوقت', 'Utilisateur': 'المستخدم', 'Action': 'الإجراء', 'Création': 'إنشاء', 'Modification': 'تعديل', 'Suppression': 'حذف', 'Aucune opération enregistrée pour ce membre parmi les 300 dernières.': 'لا توجد عمليات مسجلة لهذا الموظف ضمن آخر 300 عملية.',
  'Membre introuvable': 'الموظف غير موجود', 'Retour au personnel': 'العودة إلى الموظفين', 'Importer du personnel': 'استيراد موظفين', 'Fichier CSV': 'ملف CSV', 'Encodage': 'الترميز', 'Télécharger le modèle': 'تحميل النموذج',
  'Ligne': 'السطر', 'Nouveau': 'جديد', 'Doublon de CIN (ignoré)': 'تكرار البطاقة الوطنية (متجاهل)', 'Erreur': 'خطأ', 'Importation…': 'جارٍ الاستيراد…', 'Fichier vide.': 'الملف فارغ.', 'Maximum 1000 lignes.': '1000 سطر كحد أقصى.',
  'Colonnes Nom et Prénom introuvables.': 'لم يتم العثور على عمودي الاسم العائلي والشخصي.', 'Aucune ligne importable.': 'لا يوجد أي سطر قابل للاستيراد.', 'Date invalide': 'تاريخ غير صحيح', 'membres': 'موظفون', 'Importer': 'استيراد', 'Fiche du personnel': 'بطاقة الموظف',
  'Imprimé le': 'طُبع في', 'ATTESTATION DE TRAVAIL': 'شهادة عمل', 'Aucune fonction': 'بدون وظيفة', 'Enregistrement indisponible : une nouvelle table est nécessaire.': 'التسجيل غير متاح: يلزم جدول جديد.',
  'Document non signé ni numéroté : à faire signer et cacheter par la direction.': 'وثيقة غير موقعة ولا مرقمة: يجب توقيعها وختمها من طرف الإدارة.', 'La Direction': 'الإدارة', 'Imprimer': 'طباعة',
};

const FUNCTIONS = ['Directeur', 'Secrétaire', 'Comptable', 'Surveillant général', 'Réceptionniste', 'Chauffeur', 'Agent de sécurité', 'Agent d’entretien', 'Bibliothécaire', 'Infirmier'];
const COLUMNS = [['position', 'Fonction'], ['service', 'Service'], ['phone', 'Téléphone'], ['email', 'E-mail'], ['hired', 'Date d’embauche'], ['status', 'Statut'], ['cin', 'CIN']];
const DEFAULT_COLUMNS = ['position', 'service', 'phone', 'email', 'hired', 'status'];
const SIZES = [25, 50, 100];
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
const norm = (value) => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const normCin = (value) => String(value ?? '').replace(/[\s.-]/g, '').toUpperCase();
const fullName = (s) => `${s.last_name} ${s.first_name}`;
const isActive = (s) => s.active !== 0;
/** Le service n'est pas enregistré : il est déduit de la fonction (aucune donnée saisie n'est inventée). */
function serviceOf(position) {
  const p = norm(position).replace(/[^a-z0-9]+/g, ' ');
  if (!p.trim()) return 'Autres';
  if (/(directeur|directrice|direction)/.test(p)) return 'Direction';
  if (/(secretaire|reception)/.test(p)) return 'Administration';
  if (/(comptable|econome|caissier|finance)/.test(p)) return 'Finance';
  if (/(surveillant|vie scolaire|conseiller)/.test(p)) return 'Vie scolaire';
  if (/(chauffeur|transport)/.test(p)) return 'Transport';
  if (/(securite|gardien)/.test(p)) return 'Sécurité';
  if (/(entretien|menage|nettoy)/.test(p)) return 'Entretien';
  if (/bibliothec/.test(p)) return 'Bibliothèque';
  if (/(infirm|medecin)/.test(p)) return 'Santé';
  return 'Autres';
}
const SERVICES = ['Direction', 'Administration', 'Finance', 'Vie scolaire', 'Transport', 'Sécurité', 'Entretien', 'Bibliothèque', 'Santé', 'Autres'];

function ensureStyles(h) {
  if (document.getElementById('students-css')) return Promise.resolve();
  return new Promise((resolve) => {
    const link = h('link', { id: 'students-css', rel: 'stylesheet', href: '/students.css' });
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
}

function parseCsv(textValue) {
  const source = String(textValue).replace(/^﻿/, '');
  const first = source.split(/\r?\n/, 1)[0] || '';
  const delimiter = [';', ',', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c === '"') { if (source[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell.replace(/\r$/, '')); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim() !== ''));
}

export async function renderStaff(root, arg, ctx) {
  const { h, api, can, user, fdate, pill, toast, lang } = ctx;
  const tr = (value) => (lang() === 'ar' && AR[value]) || value;
  const rtl = () => lang() === 'ar';
  const canWrite = can('admin', 'directeur');
  await ensureStyles(h);

  const loading = h('div', { class: 'st-empty' }, tr('Chargement…'));
  root.append(loading);
  let staff;
  try { staff = await api('/staff?limit=5000'); } catch (error) { loading.replaceWith(h('div', { class: 'err', role: 'alert' }, error.message)); return; }
  loading.remove();

  const initials = (s) => ((s.last_name || '?')[0] + (s.first_name || '')[0]).toUpperCase();
  const avatar = (s, big) => h('span', { class: 'st-avatar' + (big ? ' lg' : ''), 'aria-hidden': 'true' }, initials(s));
  const alertBox = (message) => h('div', { class: 'st-alert', role: 'alert' }, icon('CircleAlert'), h('div', { class: 'st-alert-text' }, message));
  const iconButton = (name, label, onclick) => h('button', { class: 'icon-button', type: 'button', 'aria-label': label, title: label, onclick }, icon(name));
  const uiButton = (name, label, onclick, cls = '') => h('button', { class: 'ui-button ' + cls, type: 'button', onclick }, name ? icon(name) : '', h('span', {}, label));
  const rows = (pairs) => h('dl', { class: 'data-rows' }, ...pairs.map(([k, v]) => h('div', {}, h('dt', {}, tr(k)), h('dd', {}, v == null || v === '' ? '—' : v))));
  const statusPill = (s) => (isActive(s) ? pill(tr('Actif'), 'ok') : pill(tr('Inactif'), 'mut'));
  const note = (message) => h('div', { class: 'st-alert st-note', role: 'note' }, icon('CircleAlert'), h('div', { class: 'st-alert-text' }, tr(message)));
  const seniority = (date) => {
    if (!date) return '';
    const from = new Date(date), now = new Date();
    let months = (now.getFullYear() - from.getFullYear()) * 12 + now.getMonth() - from.getMonth();
    if (now.getDate() < from.getDate()) months -= 1;
    if (months < 0) return '';
    const y = Math.floor(months / 12), m = months % 12;
    return [y ? `${y} ${rtl() ? 'سنة' : y > 1 ? 'ans' : 'an'}` : '', m || !y ? `${m} ${rtl() ? 'شهر' : 'mois'}` : ''].filter(Boolean).join(' ');
  };
  const positionList = () => [...new Set([...FUNCTIONS, ...staff.map((s) => s.position).filter(Boolean)])].sort(collator.compare);
  let uid = 0;
  function field(label, input, { required, full } = {}) {
    const id = 'sf' + (++uid);
    input.id = id;
    const error = h('span', { class: 'st-fe', id: id + 'e', hidden: true });
    input.setAttribute('aria-describedby', id + 'e');
    if (required) input.setAttribute('aria-required', 'true');
    const wrap = h('div', { class: full ? 'full' : '' }, h('label', { for: id }, tr(label), required ? h('i', {}, ' *') : ''), input, error);
    return { wrap, input, fail(message) { error.hidden = !message; error.textContent = message || ''; input.setAttribute('aria-invalid', message ? 'true' : 'false'); } };
  }
  const textInput = (extra = {}) => h('input', { type: 'text', autocomplete: 'off', ...extra });

  let popover = null;
  function closePopover(restore) {
    if (!popover) return;
    const { node, anchor, off } = popover;
    popover = null; off(); node.remove();
    if (restore) anchor.focus();
  }
  function openPopover(anchor, node) {
    closePopover();
    (anchor.closest('dialog') || document.body).append(node);
    const box = anchor.getBoundingClientRect();
    const width = node.offsetWidth, height = node.offsetHeight;
    let top = box.bottom + 4;
    if (top + height > innerHeight - 8) top = Math.max(8, box.top - height - 4);
    const left = Math.min(Math.max(8, rtl() ? box.left : box.right - width), Math.max(8, innerWidth - width - 8));
    node.style.top = top + 'px'; node.style.left = left + 'px';
    const onDown = (event) => { if (!node.contains(event.target) && !anchor.contains(event.target)) closePopover(); };
    const onKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePopover(true); return; }
      if (event.key === 'Tab') { closePopover(); return; }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = [...node.querySelectorAll('button:not([disabled]), input')];
      if (!items.length) return;
      event.preventDefault();
      const at = items.indexOf(document.activeElement);
      items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    };
    const away = () => closePopover();
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', away);
    addEventListener('scroll', away, true);
    popover = { node, anchor, off: () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('resize', away);
      removeEventListener('scroll', away, true);
    } };
    node.querySelector('button:not([disabled]), input')?.focus();
  }
  function openMenu(anchor, items) {
    openPopover(anchor, h('div', { class: 'st-menu', role: 'menu' }, ...items.map((item) => (item === '-' ? h('hr') : h('button', {
      type: 'button', role: 'menuitem', class: item.danger ? 'danger' : '', disabled: item.disabled, title: item.title,
      onclick: () => { closePopover(); item.run(); },
    }, icon(item.icon), item.label)))));
  }
  function actionDialog({ title, message, confirmLabel, run, done, trigger }) {
    const feedback = h('div');
    const buttons = h('div', { class: 'foot' });
    const body = h('div', { class: 'st-confirm' }, message ? h('p', {}, message) : '', feedback, buttons);
    const ok = h('button', { class: 'ui-button primary', type: 'button' }, h('span', {}, confirmLabel));
    buttons.append(h('button', { class: 'ui-button', type: 'button', onclick: () => box.close() }, h('span', {}, tr('Annuler'))), ok);
    const box = dialog(h, title, body, trigger);
    ok.addEventListener('click', async () => {
      feedback.replaceChildren();
      buttons.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try { await run(); box.close(); await done?.(); } catch (error) {
        buttons.querySelectorAll('button').forEach((b) => { b.disabled = false; });
        feedback.replaceChildren(alertBox(error.message));
      }
    });
  }
  function downloadFile(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = h('a', { href: url, download: name });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const csvCell = (value) => {
    let v = String(value ?? '');
    if (/^[=+@\t\r]/.test(v)) v = "'" + v;
    return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  const printRoot = (node) => {
    const sheet = h('div', { class: 'st-print-root' }, h('div', { class: 'st-sheet' }, node));
    document.body.append(sheet);
    document.body.classList.add('st-printing');
    const cleanup = () => { sheet.remove(); document.body.classList.remove('st-printing'); removeEventListener('afterprint', cleanup); };
    addEventListener('afterprint', cleanup);
    window.print();
  };

  /* ---------- formulaire Ajouter / Modifier (panneau latéral) ---------- */
  function openForm(member, after, focus) {
    const editing = !!member;
    const cur = member || {};
    let savedId = cur.id;
    const listId = 'stpos' + (++uid);
    const f = {
      last_name: field('Nom', textInput(), { required: true }),
      first_name: field('Prénom', textInput(), { required: true }),
      cin: field('CIN', textInput({ placeholder: 'ex. AB123456' })),
      phone: field('Téléphone', textInput({ type: 'tel', inputmode: 'tel', dir: 'ltr', class: 'st-bidi' })),
      email: field('E-mail', textInput({ type: 'email', dir: 'ltr', class: 'st-bidi' })),
      position: field('Fonction', textInput({ list: listId })),
      hire_date: field('Date d’embauche', h('input', { type: 'date' })),
    };
    for (const [key, item] of Object.entries(f)) item.input.value = cur[key] ?? '';
    const read = (key) => { const v = f[key].input.value.trim(); return v === '' ? null : v; };
    const service = h('span', { class: 'st-muted' });
    const showService = () => { service.textContent = read('position') ? `${tr('Service (déduit de la fonction)')} : ${tr(serviceOf(read('position')))}` : ''; };
    f.position.input.addEventListener('input', showService);
    f.position.wrap.append(service);
    showService();
    const validate = () => {
      const errors = {};
      for (const key of ['last_name', 'first_name']) if (!read(key)) errors[key] = tr('Champ requis');
      const cin = normCin(read('cin'));
      if (cin) {
        const owner = staff.find((s) => s.id !== savedId && normCin(s.cin) === cin);
        if (owner) errors.cin = `${tr('CIN déjà utilisé par')} ${fullName(owner)}`;
        else if (cin !== normCin(cur.cin) && !/^[A-Z]{1,2}\d{3,8}$/.test(cin)) errors.cin = tr('Format de CIN invalide');
      }
      if (read('phone') && !/^\+?[0-9 .()-]{6,20}$/.test(read('phone'))) errors.phone = tr('Téléphone invalide');
      if (read('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(read('email'))) errors.email = tr('E-mail invalide');
      return errors;
    };
    for (const [key, item] of Object.entries(f)) item.input.addEventListener('input', () => { if (item.input.getAttribute('aria-invalid') === 'true') item.fail(validate()[key]); });
    const feedback = h('div');
    const submit = h('button', { class: 'ui-button primary', type: 'submit' }, h('span', {}, editing ? tr('Enregistrer') : tr('Créer le membre')));
    const send = async () => {
      feedback.replaceChildren();
      const errors = validate();
      Object.entries(f).forEach(([key, item]) => item.fail(errors[key]));
      const first = Object.keys(errors)[0];
      if (first) { f[first].input.focus(); feedback.replaceChildren(alertBox(tr('Corrigez les champs indiqués.'))); return; }
      const body = {};
      for (const key of Object.keys(f)) body[key] = read(key);
      if (body.cin) body.cin = normCin(body.cin);
      submit.disabled = true;
      try {
        if (savedId) await api(`/staff/${savedId}`, { method: 'PUT', body });
        else { savedId = (await api('/staff', { method: 'POST', body: { ...body, active: 1 } })).id; staff.push({ ...body, id: savedId, active: 1 }); }
        const at = staff.findIndex((s) => s.id === savedId);
        staff[at] = { ...staff[at], ...body, id: savedId };
        box.close();
        toast(editing ? tr('Modifications enregistrées') : tr('Membre créé'));
        await after?.(staff[at]);
      } catch (error) { submit.disabled = false; feedback.replaceChildren(alertBox(error.message)); }
    };
    const section = (iconName, title, ...items) => h('section', { class: 'st-section' }, h('h3', {}, icon(iconName), tr(title)), h('div', { class: 'st-grid' }, ...items.map((x) => x.wrap)));
    const form = h('form', { class: 'st-form', novalidate: true, onsubmit: (event) => { event.preventDefault(); send(); } }, feedback,
      h('div', { class: 'st-form-body' }, section('Users', 'Identité', f.last_name, f.first_name, f.cin), section('Mail', 'Coordonnées', f.phone, f.email), section('BriefcaseBusiness', 'Poste', f.position, f.hire_date),
        h('datalist', { id: listId }, ...positionList().map((p) => h('option', { value: p }))),
        h('p', { class: 'st-muted', style: 'margin-top:12px' }, tr('La fonction est indépendante du rôle utilisateur et des permissions.'))),
      h('div', { class: 'st-form-foot' }, h('button', { class: 'ui-button', type: 'button', onclick: () => box.close() }, h('span', {}, tr('Annuler'))), submit));
    const box = dialog(h, editing ? `${tr('Modifier le membre')} · ${fullName(cur)}` : tr('Nouveau membre'), form);
    box.classList.add('st-drawer');
    (f[focus] || f.last_name).input.focus();
  }

  /* ---------- actions ---------- */
  const go = (id, tab) => { location.hash = '#staff/' + id + (tab ? '/' + tab : ''); };
  function setActive(member, value, trigger, after) {
    actionDialog({ title: tr(value ? 'Restaurer le membre' : 'Archiver le membre'), trigger, confirmLabel: tr(value ? 'Restaurer' : 'Archiver'),
      message: `${fullName(member)} — ${tr(value ? 'Le membre redevient « actif » (en poste).' : 'Le membre passe au statut « inactif » : sa fiche et son historique sont conservés et il peut être restauré. Son compte utilisateur n’est pas modifié.')}`,
      run: async () => { await api(`/staff/${member.id}`, { method: 'PUT', body: { active: value } }); const at = staff.findIndex((s) => s.id === member.id); if (at >= 0) staff[at] = { ...staff[at], active: value }; },
      done: () => { toast(tr(value ? 'Membre restauré' : 'Membre archivé')); after?.(); } });
  }
  function printCard(member) {
    printRoot(h('div', {}, h('h1', {}, `${tr('Fiche du personnel')} · ${fullName(member)}`),
      rows([['Nom', member.last_name], ['Prénom', member.first_name], ['CIN', member.cin], ['Fonction', member.position], ['Service', member.position ? tr(serviceOf(member.position)) : ''], ['Téléphone', member.phone], ['E-mail', member.email],
        ['Date d’embauche', member.hire_date ? fdate(member.hire_date) : ''], ['Ancienneté', seniority(member.hire_date)], ['Statut', isActive(member) ? tr('Actif') : tr('Inactif')]]),
      h('p', { class: 'st-muted' }, `${tr('Imprimé le')} ${fdate(new Date().toISOString().slice(0, 10))}`)));
  }
  async function printCertificate(member) {
    let school = {};
    try { school = await api('/school'); } catch { /* en-tête réduit */ }
    const today = fdate(new Date().toISOString().slice(0, 10));
    const present = isActive(member);
    const text = `${tr('La Direction')}${school.name ? ` — ${school.name}` : ''} atteste que ${fullName(member)}${member.cin ? `, titulaire de la CIN n° ${member.cin},` : ''} ${present ? 'exerce' : 'a exercé'} au sein de l’établissement${member.position ? ` en qualité de ${member.position}` : ''}${member.hire_date ? ` depuis le ${fdate(member.hire_date)}` : ''}.`;
    printRoot(h('div', {}, h('h1', { style: 'text-align:center' }, school.name || ''), h('p', { class: 'st-muted', style: 'text-align:center' }, [school.address, school.city, school.phone].filter(Boolean).join(' · ')),
      h('h2', { style: 'text-align:center;margin:28px 0' }, tr('ATTESTATION DE TRAVAIL')), h('p', { style: 'font-size:15px;line-height:1.8;text-align:justify' }, text),
      h('p', { style: 'font-size:15px;margin-top:18px' }, 'La présente attestation est délivrée à l’intéressé(e) pour servir et valoir ce que de droit.'),
      h('p', { style: 'margin-top:36px' }, `${school.city ? `Fait à ${school.city}, le ` : 'Le '}${today}`), h('p', { style: 'margin-top:8px' }, tr('La Direction')),
      h('p', { class: 'st-muted', style: 'margin-top:60px;font-size:11px' }, tr('Document non signé ni numéroté : à faire signer et cacheter par la direction.'))));
  }
  function menuItems(member, trigger, mc) {
    const items = [];
    if (!mc.inDossier) items.push({ icon: 'Eye', label: tr('Consulter le dossier'), run: () => go(member.id) });
    if (canWrite) {
      items.push({ icon: 'Pencil', label: tr('Modifier'), run: () => openForm(member, mc.after) });
      items.push({ icon: 'BriefcaseBusiness', label: tr('Modifier l’affectation'), run: () => openForm(member, mc.after, 'position') });
    }
    items.push({ icon: 'CalendarDays', label: tr('Consulter le planning'), run: () => (mc.goTab ? mc.goTab('planning') : go(member.id, 'planning')) });
    if (canWrite) items.push({ icon: 'ClipboardCheck', label: tr('Enregistrer une absence ou un congé'), disabled: true, title: tr('Enregistrement indisponible : une nouvelle table est nécessaire.'), run: () => {} });
    items.push({ icon: 'FileText', label: tr('Générer une attestation de travail'), run: () => printCertificate(member) });
    items.push({ icon: 'Printer', label: tr('Imprimer la fiche'), run: () => printCard(member) });
    if (canWrite) {
      items.push('-');
      items.push(isActive(member) ? { icon: 'Archive', label: tr('Archiver'), run: () => setActive(member, 0, trigger, mc.after) } : { icon: 'ArchiveRestore', label: tr('Restaurer'), run: () => setActive(member, 1, trigger, mc.after) });
    }
    return items;
  }

  /* ---------- import CSV ---------- */
  const IMPORT_ALIASES = {
    last_name: ['nom', 'nom de famille', 'last name'], first_name: ['prenom', 'first name'], cin: ['cin', 'cni'], position: ['fonction', 'poste', 'position'],
    phone: ['telephone', 'tel', 'gsm', 'mobile', 'phone'], email: ['email', 'e mail', 'mail', 'courriel'], hire_date: ['date d embauche', 'date embauche', 'embauche', 'hire date'],
  };
  const IMPORT_HEADERS = ['Nom', 'Prénom', 'CIN', 'Fonction', 'Téléphone', 'E-mail', 'Date d’embauche'];
  const parseDate = (value) => {
    const v = String(value || '').trim();
    if (!v) return null;
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
    const iso = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : (/^\d{4}-\d{2}-\d{2}/.exec(v) || [''])[0];
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso)) ? iso : undefined;
  };
  function openImport(after) {
    const file = h('input', { type: 'file', accept: '.csv,.txt', 'aria-label': tr('Fichier CSV') });
    const encoding = h('select', { 'aria-label': tr('Encodage') }, h('option', { value: 'utf-8' }, 'UTF-8'), h('option', { value: 'windows-1252' }, 'Windows-1252'));
    const out = h('div');
    const status = h('p', { class: 'st-muted', role: 'status' });
    let ready = [];
    const importButton = h('button', { class: 'ui-button primary', type: 'button', disabled: true }, icon('Upload'), h('span', {}, tr('Importer')));
    const analyse = (source) => {
      const table = parseCsv(source);
      if (table.length < 2) throw new Error(tr('Fichier vide.'));
      if (table.length > 1001) throw new Error(tr('Maximum 1000 lignes.'));
      const index = {};
      table[0].forEach((head, i) => { const n = norm(head).replace(/[^a-z0-9]+/g, ' ').trim(); for (const [key, aliases] of Object.entries(IMPORT_ALIASES)) if (index[key] === undefined && aliases.includes(n)) index[key] = i; });
      if (index.last_name === undefined || index.first_name === undefined) throw new Error(tr('Colonnes Nom et Prénom introuvables.'));
      const seen = new Set(staff.map((s) => normCin(s.cin)).filter(Boolean));
      return table.slice(1).map((cells, i) => {
        const get = (key) => (index[key] === undefined ? '' : String(cells[index[key]] ?? '').trim());
        const rec = { last_name: get('last_name'), first_name: get('first_name'), cin: normCin(get('cin')) || null, position: get('position') || null, phone: get('phone') || null, email: get('email') || null, hire_date: null, active: 1 };
        let state = ['Nouveau', 'ok'];
        const date = parseDate(get('hire_date'));
        if (!rec.last_name || !rec.first_name) state = [`${tr('Erreur')} : ${tr('Champ requis')}`, 'bad'];
        else if (rec.cin && seen.has(rec.cin)) state = ['Doublon de CIN (ignoré)', 'bad'];
        else if (rec.cin && !/^[A-Z]{1,2}\d{3,8}$/.test(rec.cin)) state = [`${tr('Erreur')} : ${tr('Format de CIN invalide')}`, 'bad'];
        else if (rec.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email)) state = [`${tr('Erreur')} : ${tr('E-mail invalide')}`, 'bad'];
        else if (rec.phone && !/^\+?[0-9 .()-]{6,20}$/.test(rec.phone)) state = [`${tr('Erreur')} : ${tr('Téléphone invalide')}`, 'bad'];
        else if (date === undefined) state = [`${tr('Erreur')} : ${tr('Date invalide')}`, 'bad'];
        else rec.hire_date = date;
        const importable = state[1] !== 'bad';
        if (importable && rec.cin) seen.add(rec.cin);
        return { line: i + 2, rec, state, importable };
      });
    };
    const read = () => {
      out.replaceChildren(); importButton.disabled = true; ready = [];
      const picked = file.files[0];
      if (!picked) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const list = analyse(String(reader.result));
          ready = list.filter((x) => x.importable);
          out.replaceChildren(h('p', { class: 'st-muted' }, `${list.length} ${tr('Ligne')} · ${tr('Nouveau')} : ${ready.length} · ${tr('Erreur')} : ${list.length - ready.length}`),
            h('div', { class: 'st-table-wrap', style: 'max-height:40dvh' }, h('table', { class: 'st-mini' },
              h('thead', {}, h('tr', {}, ...['Ligne', 'Nom complet', 'CIN', 'Fonction', 'Statut'].map((c) => h('th', {}, tr(c))))),
              h('tbody', {}, ...list.slice(0, 200).map((x) => h('tr', {}, h('td', {}, x.line), h('td', {}, `${x.rec.last_name} ${x.rec.first_name}`), h('td', {}, x.rec.cin || '—'), h('td', {}, x.rec.position || '—'), h('td', {}, pill(tr(x.state[0]), x.state[1]))))))));
          importButton.disabled = !ready.length;
          if (!ready.length) out.append(alertBox(tr('Aucune ligne importable.')));
        } catch (error) { out.replaceChildren(alertBox(error.message)); }
      };
      reader.readAsText(picked, encoding.value);
    };
    file.addEventListener('change', read);
    encoding.addEventListener('change', read);
    importButton.addEventListener('click', async () => {
      importButton.disabled = true;
      let created = 0;
      try {
        for (const item of ready) {
          status.textContent = `${tr('Importation…')} ${created}/${ready.length}`;
          const { id } = await api('/staff', { method: 'POST', body: item.rec });
          staff.push({ ...item.rec, id });
          created++;
        }
        box.close();
        toast(`${created} ${tr('membres')}`);
      } catch (error) {
        staff = await api('/staff?limit=5000').catch(() => staff);
        out.replaceChildren(alertBox(`${error.message} (${created}/${ready.length})`));
      }
      after?.();
    });
    const body = h('div', { class: 'st-pad' },
      h('div', { class: 'st-actions' }, file, encoding, uiButton('FileDown', tr('Télécharger le modèle'), () => downloadFile('modele-personnel.csv', '﻿' + IMPORT_HEADERS.join(';') + '\r\n', 'text/csv;charset=utf-8'), 'sm')),
      h('div', { style: 'margin-top:12px' }, out, status),
      h('div', { class: 'st-form-foot', style: 'margin:12px -16px -14px' }, importButton));
    const box = dialog(h, tr('Importer du personnel'), body);
    box.classList.add('st-wide');
  }

  /* ================= PAGE LISTE ================= */
  function listPage() {
    const state = { q: '', position: '', service: '', status: 'actifs', sort: 'name', dir: 1, page: 1,
      size: preferences(user, 'staff-size', 25), cols: new Set(preferences(user, 'staff-cols', DEFAULT_COLUMNS)) };
    if (!SIZES.includes(state.size)) state.size = 25;
    let filtered = [];
    const search = h('input', { type: 'search', placeholder: tr('Rechercher par nom, CIN, téléphone ou e-mail'), 'aria-label': tr('Rechercher par nom, CIN, téléphone ou e-mail') });
    const selects = { position: h('select', { 'aria-label': tr('Fonction') }), service: h('select', { 'aria-label': tr('Service') }), status: h('select', { 'aria-label': tr('Statut') }) };
    const fill = (select, list) => select.replaceChildren(...list.map(([value, label]) => h('option', { value }, label)));
    const refillFilters = () => {
      fill(selects.position, [['', tr('Toutes les fonctions')], ...[...new Set(staff.map((s) => s.position).filter(Boolean))].sort(collator.compare).map((p) => [p, p])]);
      fill(selects.service, [['', tr('Tous les services')], ...SERVICES.filter((sv) => staff.some((s) => serviceOf(s.position) === sv)).map((sv) => [sv, tr(sv)])]);
      fill(selects.status, [['actifs', tr('Actifs')], ['inactifs', tr('Inactifs')], ['', tr('Tous les statuts')]]);
      Object.entries(selects).forEach(([key, select]) => { select.value = state[key]; });
    };
    refillFilters();
    Object.entries(selects).forEach(([key, select]) => select.addEventListener('change', () => { state[key] = select.value; state.page = 1; draw(); }));
    const reset = uiButton('X', tr('Réinitialiser'), () => { Object.assign(state, { q: '', position: '', service: '', status: 'actifs', page: 1 }); search.value = ''; refillFilters(); draw(); }, 'sm');
    reset.hidden = true;
    let timer;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = search.value; state.page = 1; draw(); }, 150); });
    const sorters = {
      name: (a, b) => collator.compare(a.last_name, b.last_name) || collator.compare(a.first_name, b.first_name),
      position: (a, b) => collator.compare(a.position || '￿', b.position || '￿'),
      service: (a, b) => collator.compare(serviceOf(a.position), serviceOf(b.position)),
      phone: (a, b) => collator.compare(a.phone || '￿', b.phone || '￿'),
      email: (a, b) => collator.compare(a.email || '￿', b.email || '￿'),
      cin: (a, b) => collator.compare(a.cin || '￿', b.cin || '￿'),
      hired: (a, b) => collator.compare(a.hire_date || '', b.hire_date || ''),
      status: (a, b) => Number(isActive(b)) - Number(isActive(a)),
    };
    const cellOf = {
      position: (s) => h('td', {}, s.position || '—'),
      service: (s) => h('td', {}, s.position ? tr(serviceOf(s.position)) : '—'),
      phone: (s) => h('td', { dir: 'ltr', class: 'st-bidi' }, s.phone || '—'),
      email: (s) => h('td', {}, s.email || '—'),
      hired: (s) => h('td', {}, s.hire_date ? fdate(s.hire_date) : '—'),
      status: (s) => h('td', {}, statusPill(s)),
      cin: (s) => h('td', { dir: 'ltr', class: 'st-bidi' }, s.cin || '—'),
    };
    const applyFilters = () => {
      const tokens = norm(state.q).split(/\s+/).filter(Boolean);
      filtered = staff.filter((s) => {
        if (state.status === 'actifs' ? !isActive(s) : state.status === 'inactifs' ? isActive(s) : false) return false;
        if (state.position && s.position !== state.position) return false;
        if (state.service && serviceOf(s.position) !== state.service) return false;
        if (!tokens.length) return true;
        const hay = norm([s.last_name, s.first_name, s.first_name, s.last_name, s.cin, s.phone, s.email, s.position].join(' '));
        return tokens.every((token) => hay.includes(token));
      });
      const compare = sorters[state.sort] || sorters.name;
      filtered.sort((a, b) => compare(a, b) * state.dir || sorters.name(a, b));
    };
    const metrics = h('div', { class: 'dashboard-metrics st-metrics' });
    const metric = (iconName, label, value, hint) => h('div', { class: 'metric', title: hint }, h('div', { class: 'metric-label' }, icon(iconName), tr(label)), h('strong', {}, String(value)));
    const tableBox = h('div', { class: 'st-table-wrap' });
    const foot = h('div', { class: 'st-foot' });
    function draw() {
      applyFilters();
      const active = staff.filter(isActive).length;
      metrics.replaceChildren(metric('Users', 'Total', staff.length), metric('UserCheck', 'Actifs', active), metric('CalendarDays', 'En congé', '—', tr('Non géré')), metric('Archive', 'Inactifs', staff.length - active));
      const pages = Math.max(1, Math.ceil(filtered.length / state.size));
      state.page = Math.min(state.page, pages);
      const from = (state.page - 1) * state.size;
      const slice = filtered.slice(from, from + state.size);
      reset.hidden = !(state.q || state.position || state.service || state.status !== 'actifs');
      if (!filtered.length) {
        tableBox.replaceChildren(h('div', { class: 'st-empty' }, icon('Search'), h('b', {}, tr(staff.length ? 'Aucun membre trouvé' : 'Aucun membre enregistré')),
          staff.length ? tr('Modifiez la recherche ou les filtres.') : (canWrite ? uiButton('Plus', tr('Nouveau membre'), () => openForm(null, () => { refillFilters(); draw(); }), 'primary') : '')));
        foot.replaceChildren();
        return;
      }
      const head = (key, label) => {
        const on = state.sort === key;
        return h('th', { 'aria-sort': on ? (state.dir === 1 ? 'ascending' : 'descending') : 'none' },
          h('button', { class: 'st-sort', type: 'button', 'aria-pressed': String(on), onclick: () => { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = 1; } draw(); } },
            tr(label), icon(on ? (state.dir === 1 ? 'ChevronUp' : 'ChevronDown') : 'ChevronsUpDown')));
      };
      const visible = COLUMNS.filter(([key]) => state.cols.has(key));
      const changed = () => { refillFilters(); draw(); };
      tableBox.replaceChildren(h('table', { class: 'st-table' },
        h('thead', {}, h('tr', {}, head('name', 'Nom complet'), ...visible.map(([key, label]) => head(key, label)), h('th', { class: 'right' }, h('span', { class: 'st-muted' }, tr('Actions'))))),
        h('tbody', {}, ...slice.map((s) => {
          const more = h('button', { class: 'icon-button', type: 'button', 'aria-haspopup': 'menu', 'aria-label': `${tr('Plus d’actions')} · ${fullName(s)}`, title: tr('Plus d’actions') }, icon('Ellipsis'));
          more.addEventListener('click', () => openMenu(more, menuItems(s, more, { after: changed })));
          return h('tr', { class: isActive(s) ? '' : 'archived' }, h('td', {}, h('div', { class: 'st-person' }, avatar(s), h('div', { style: 'min-width:0' }, h('button', { class: 'link', type: 'button', onclick: () => go(s.id) }, fullName(s))))),
            ...visible.map(([key]) => cellOf[key](s)),
            h('td', {}, h('div', { class: 'st-row-actions' }, uiButton('Eye', tr('Dossier'), () => go(s.id), 'sm'), more)));
        }))));
      const numbers = [...new Set([1, state.page - 1, state.page, state.page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
      const pager = h('div', { class: 'st-pager' }, h('button', { class: 'icon-button', type: 'button', 'aria-label': tr('Précédent'), disabled: state.page <= 1, onclick: () => { state.page -= 1; draw(); } }, icon('ChevronLeft')));
      numbers.forEach((n, i) => {
        if (i && n - numbers[i - 1] > 1) pager.append(h('span', { 'aria-hidden': 'true' }, '…'));
        pager.append(h('button', { class: 'page', type: 'button', 'aria-current': n === state.page ? 'page' : null, onclick: () => { state.page = n; draw(); } }, String(n)));
      });
      pager.append(h('button', { class: 'icon-button', type: 'button', 'aria-label': tr('Suivant'), disabled: state.page >= pages, onclick: () => { state.page += 1; draw(); } }, icon('ChevronRight')));
      const size = h('select', { 'aria-label': tr('par page') }, ...SIZES.map((n) => h('option', { value: n }, `${n} / ${tr('par page')}`)));
      size.value = String(state.size);
      size.addEventListener('change', () => { state.size = Number(size.value); state.page = 1; savePreference(user, 'staff-size', state.size); draw(); });
      foot.replaceChildren(h('span', {}, `${from + 1}–${from + slice.length} ${tr('sur')} ${filtered.length}`), h('div', { class: 'st-actions' }, size, pager));
    }
    function exportCsv() {
      applyFilters();
      const header = ['Nom', 'Prénom', 'CIN', 'Fonction', 'Service', 'Téléphone', 'E-mail', 'Date d’embauche', 'Statut'];
      const lines = [header, ...filtered.map((s) => [s.last_name, s.first_name, s.cin, s.position, s.position ? serviceOf(s.position) : '', s.phone, s.email, s.hire_date, isActive(s) ? 'Actif' : 'Inactif'])];
      downloadFile(`personnel-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + lines.map((row) => row.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
    }
    const columnsButton = uiButton('Columns3', tr('Colonnes'), () => {
      openPopover(columnsButton, h('div', { class: 'st-menu st-colmenu', role: 'group', 'aria-label': tr('Colonnes') }, ...COLUMNS.map(([key, label]) => {
        const box = h('input', { type: 'checkbox', checked: state.cols.has(key) ? true : null });
        box.addEventListener('change', () => { if (box.checked) state.cols.add(key); else state.cols.delete(key); savePreference(user, 'staff-cols', [...state.cols]); draw(); });
        return h('label', {}, box, tr(label));
      })));
    });
    columnsButton.setAttribute('aria-haspopup', 'true');
    const changed = () => { refillFilters(); draw(); };
    root.append(
      h('div', { class: 'st-head' }, h('div', {}, h('h1', {}, tr('Personnel'))),
        h('div', { class: 'st-actions' }, canWrite ? uiButton('Upload', tr('Importer'), () => openImport(changed)) : '', uiButton('Download', tr('Exporter'), exportCsv),
          canWrite ? uiButton('Plus', tr('Nouveau membre'), () => openForm(null, changed), 'primary') : '')),
      metrics,
      h('div', { class: 'st-panel' },
        h('div', { class: 'st-filters', role: 'search' }, h('div', { class: 'st-search' }, icon('Search'), search), selects.position, selects.service, selects.status, reset, h('span', { class: 'st-spacer' }), columnsButton),
        tableBox, foot));
    draw();
  }

  /* ================= PAGE DOSSIER ================= */
  function dossierPage(id) {
    const back = h('a', { class: 'ui-link', href: '#staff', style: 'margin-bottom:10px' }, icon('ChevronLeft'), tr('Retour au personnel'));
    let member = staff.find((s) => s.id === id);
    if (!member) { root.append(back, alertBox(tr('Membre introuvable'))); return; }
    const head = h('div', { class: 'st-dossier-head' });
    const list = h('div', { class: 'st-tabs', role: 'tablist' });
    const panel = h('div', { class: 'st-tabpanel', role: 'tabpanel' });
    const buttons = new Map();
    const cache = new Map();
    let current = 'infos';
    const drawHead = () => {
      const more = iconButton('Ellipsis', tr('Plus d’actions'), () => openMenu(more, menuItems(member, more, { inDossier: true, after: refresh, goTab: (key) => show(key) })));
      head.replaceChildren(avatar(member, true), h('div', { class: 'who' }, h('h2', {}, fullName(member)),
        h('div', { class: 'meta' }, member.position ? h('span', {}, member.position) : '', member.phone ? h('span', { dir: 'ltr' }, member.phone) : '', member.email ? h('span', {}, member.email) : '', statusPill(member))),
        canWrite ? uiButton('Pencil', tr('Modifier'), () => openForm(member, refresh)) : '',
        canWrite ? h('a', { class: 'ui-link', href: '#library/staff-' + id },
          lang() === 'ar' ? 'إعارات المكتبة' : 'Prêts de bibliothèque') : '', more);
    };
    async function refresh() {
      try { const latest = await api(`/staff/${id}`); member = latest; const at = staff.findIndex((s) => s.id === id); if (at >= 0) staff[at] = latest; } catch { /* conservé */ }
      cache.clear(); drawHead(); show(current);
    }
    const builders = {
      infos: async () => h('div', {}, h('div', { class: 'st-cols' },
        h('div', {}, rows([['Nom', member.last_name], ['Prénom', member.first_name], ['CIN', member.cin ? h('span', { dir: 'ltr' }, member.cin) : '']])),
        h('div', {}, rows([['Téléphone', member.phone ? h('span', { dir: 'ltr' }, member.phone) : ''], ['E-mail', member.email]]))),
        h('p', { class: 'st-muted' }, tr('La fonction est indépendante du rôle utilisateur et des permissions.'))),
      fonction: async () => h('div', {}, rows([['Fonction', member.position], ['Service (déduit de la fonction)', member.position ? tr(serviceOf(member.position)) : ''], ['Date d’embauche', member.hire_date ? fdate(member.hire_date) : ''], ['Ancienneté', seniority(member.hire_date)], ['Statut', statusPill(member)]]),
        can('admin') ? h('p', {}, h('a', { class: 'ui-link', href: '#users' }, icon('UsersRound'), tr('Gérer les comptes utilisateurs'))) : ''),
      planning: async () => note('Le planning et les horaires du personnel ne sont pas encore enregistrés : une nouvelle table est nécessaire.'),
      presences: async () => note('Les présences et absences du personnel ne sont pas encore enregistrées : une nouvelle table est nécessaire.'),
      conges: async () => note('Les congés ne sont pas encore enregistrés : une nouvelle table est nécessaire. Le statut « En congé » ne peut donc pas être calculé.'),
      contrats: async () => note('Les contrats, le numéro CNSS et la rémunération ne sont pas encore enregistrés : de nouveaux champs sont nécessaires. Données réservées à la direction.'),
      documents: async () => note('Les documents administratifs ne sont pas encore pris en charge : une nouvelle table est nécessaire. Données réservées à la direction.'),
      historique: async () => {
        const entries = (await api('/audit')).filter((a) => a.entity === 'staff' && a.entity_id === id);
        if (!entries.length) return h('p', { class: 'st-muted' }, tr('Aucune opération enregistrée pour ce membre parmi les 300 dernières.'));
        const label = { create: 'Création', update: 'Modification', delete: 'Suppression' };
        return h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' }, h('thead', {}, h('tr', {}, ...['Date et heure', 'Utilisateur', 'Action'].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...entries.map((a) => h('tr', {}, h('td', {}, a.at), h('td', {}, a.user || '—'), h('td', {}, tr(label[a.action] || a.action)))))));
      },
    };
    const tabs = [['infos', 'Informations personnelles'], ['fonction', 'Fonction et affectation'], ['planning', 'Horaires et planning'], ['presences', 'Présences et absences'], ['conges', 'Congés'],
      ['contrats', 'Contrats et rémunération'], ['documents', 'Documents administratifs'], ['historique', 'Historique']];
    async function show(key) {
      closePopover();
      current = key;
      for (const [k, b] of buttons) { b.setAttribute('aria-selected', String(k === key)); b.tabIndex = k === key ? 0 : -1; }
      panel.setAttribute('aria-labelledby', 'sttab-' + key);
      if (!cache.has(key)) {
        panel.replaceChildren(h('p', { class: 'st-muted' }, tr('Chargement…')));
        try { cache.set(key, await builders[key]()); } catch (error) { if (current === key) panel.replaceChildren(alertBox(error.message)); return; }
      }
      if (current === key) panel.replaceChildren(cache.get(key));
      history.replaceState(null, '', `#staff/${id}/${key}`);
    }
    for (const [key, label] of tabs) {
      const b = h('button', { type: 'button', role: 'tab', id: 'sttab-' + key, onclick: () => show(key) }, tr(label));
      b.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const keys = tabs.map((x) => x[0]);
        const step = (event.key === 'ArrowRight' ? 1 : -1) * (rtl() ? -1 : 1);
        const at = event.key === 'Home' ? 0 : event.key === 'End' ? keys.length - 1 : (keys.indexOf(key) + step + keys.length) % keys.length;
        buttons.get(keys[at]).focus(); show(keys[at]);
      });
      buttons.set(key, b); list.append(b);
    }
    drawHead();
    root.append(back, h('div', { class: 'st-panel' }, head, list, panel));
    const wanted = location.hash.split('/')[2];
    show(buttons.has(wanted) ? wanted : 'infos');
  }

  if (/^\d+$/.test(arg || '')) dossierPage(Number(arg));
  else listPage();
}
