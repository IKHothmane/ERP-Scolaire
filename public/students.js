import { icon, dialog, preferences, savePreference } from './workspace.js';

const AR = {
  'Justification': 'التبرير', 'Justifiée': 'مبرر', 'Non justifiée': 'غير مبرر', 'En attente': 'في الانتظار',
  'Élèves': 'التلاميذ', 'élève': 'تلميذ', 'élèves': 'تلاميذ', 'affichés': 'معروض', 'Nouvel élève': 'تلميذ جديد', 'Modifier l’élève': 'تعديل التلميذ', 'Importer': 'استيراد', 'Exporter': 'تصدير',
  'Exporter en CSV': 'تصدير CSV', 'Colonnes': 'الأعمدة', 'Rechercher par nom, prénom ou code Massar': 'البحث بالاسم أو النسب أو رمز مسار', 'Année': 'السنة', 'Toutes les années': 'كل السنوات',
  'Cycle': 'السلك', 'Tous les cycles': 'كل الأسلاك', 'Niveau': 'المستوى', 'Tous les niveaux': 'كل المستويات', 'Classe': 'القسم', 'Toutes les classes': 'كل الأقسام', 'Sexe': 'الجنس', 'Tous les sexes': 'الجنسان',
  'Masculin': 'ذكر', 'Féminin': 'أنثى', 'Statut': 'الوضعية', 'Actifs': 'النشطون', 'Tous les statuts': 'كل الوضعيات', 'Inscrit': 'مسجل', 'Pré-inscrit': 'مسجل مبدئيا', 'Diplômé': 'حاصل على الشهادة', 'Radié': 'مشطب عليه',
  'Archivés': 'المؤرشفون', 'Inscrits': 'المسجلون', 'Pré-inscrits': 'المسجلون مبدئيا', 'Diplômés': 'الحاصلون على الشهادة', 'Réinitialiser': 'إعادة التعيين', 'Nom': 'الاسم العائلي', 'Prénom': 'الاسم الشخصي', 'Code Massar': 'رمز مسار',
  'Naissance': 'تاريخ الازدياد', 'Date d’inscription': 'تاريخ التسجيل', 'Adresse': 'العنوان', 'Actions': 'الإجراءات', 'Dossier': 'الملف', 'Plus d’actions': 'المزيد من الإجراءات', 'Précédent': 'السابق', 'Suivant': 'التالي',
  'par page': 'في الصفحة', 'sur': 'من', 'Aucun élève trouvé': 'لم يتم العثور على أي تلميذ', 'Modifiez la recherche ou les filtres.': 'غيّر البحث أو عوامل التصفية.', 'Aucun élève enregistré': 'لا يوجد تلاميذ مسجلون',
  'Chargement…': 'جارٍ التحميل…', 'Consulter le dossier': 'عرض الملف', 'Modifier': 'تعديل', 'Attestation de scolarité': 'شهادة مدرسية', 'Associer un parent': 'ربط ولي أمر', 'Changer de classe': 'تغيير القسم',
  'Consulter les paiements': 'عرض الأداءات', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع', 'Supprimer': 'حذف', 'Annuler': 'إلغاء', 'Enregistrer': 'حفظ', 'Fermer': 'إغلاق', 'Dossier élève': 'ملف التلميذ',
  'Informations': 'المعلومات', 'Parents': 'الأولياء', 'Absences': 'الغياب', 'Bulletins': 'بيانات النقط', 'Finances': 'المالية', 'Identité': 'الهوية', 'Identité et état civil': 'الهوية والحالة المدنية',
  'Nom en arabe': 'الاسم بالعربية', 'Inscription': 'التسجيل', 'Coordonnées': 'المعطيات الشخصية', 'Lieu de naissance': 'مكان الازدياد', 'Date de naissance': 'تاريخ الازدياد', 'Notes': 'ملاحظات',
  'Notes internes': 'ملاحظات داخلية', 'Aucune': 'لا شيء', 'Aucun parent lié': 'لا يوجد ولي أمر مرتبط', 'Père': 'الأب', 'Mère': 'الأم', 'Tuteur': 'الوصي', 'Parent': 'ولي الأمر', 'Lien': 'الصلة', 'Téléphone': 'الهاتف',
  'Profession': 'المهنة', 'Dissocier': 'فصل', 'Absence': 'غياب', 'Retard': 'تأخر', 'Justifié': 'مبرر', 'Oui': 'نعم', 'Non': 'لا', 'Motif': 'السبب', 'Date': 'التاريخ', 'Type': 'النوع', 'Durée': 'المدة',
  'Absences justifiées': 'غيابات مبررة', 'Retards': 'التأخرات', 'Aucune absence ni retard': 'لا غياب ولا تأخر', 'Période': 'الفترة', 'Semestre 1': 'الأسدوس الأول', 'Semestre 2': 'الأسدوس الثاني', 'Annuel': 'السنوي',
  'Moyenne générale': 'المعدل العام', 'Rang': 'الرتبة', 'Mention': 'الملاحظة', 'Indisponible': 'غير متوفر', 'PDF': 'PDF', 'Facturé': 'المبلغ المفوتر', 'Payé': 'المبلغ المؤدى', 'Reste à payer': 'المبلغ المتبقي',
  'Aucune facture': 'لا توجد فواتير', 'Facture': 'الفاتورة', 'Libellé': 'البيان', 'Échéance': 'الاستحقاق', 'Montant': 'المبلغ', 'Reste': 'المتبقي', 'Payée': 'مؤداة', 'Impayée': 'غير مؤداة', 'Partielle': 'جزئية', 'À payer': 'للأداء',
  'Ouvrir les finances': 'فتح المالية', 'Champ requis': 'حقل مطلوب', 'Format de code Massar invalide': 'صيغة رمز مسار غير صحيحة', 'Date dans le futur': 'تاريخ في المستقبل',
  'Date antérieure à la naissance': 'تاريخ سابق للازدياد', 'E-mail invalide': 'بريد إلكتروني غير صحيح', 'Corrigez les champs indiqués.': 'صحّح الحقول المشار إليها.', 'Confirmer et forcer': 'تأكيد وفرض',
  'Élève créé': 'تم إنشاء التلميذ', 'Modifications enregistrées': 'تم حفظ التعديلات', 'Créer l’élève': 'إنشاء التلميذ', 'Date de l’inscription': 'تاريخ التسجيل', 'Sans classe': 'بدون قسم',
  'Supprimer l’élève': 'حذف التلميذ', 'Supprimer définitivement': 'حذف نهائي', 'Archiver l’élève': 'أرشفة التلميذ', 'Restaurer l’élève': 'استرجاع التلميذ', 'Nouvelle classe': 'القسم الجديد', 'Changer': 'تغيير',
  'Parent à associer': 'ولي الأمر المراد ربطه', 'Rechercher un parent': 'البحث عن ولي أمر', 'Associer': 'ربط', 'Sélectionnez un parent': 'اختر ولي أمر', 'Sélectionnez une classe': 'اختر قسما',
  'Attestation réservée aux élèves inscrits': 'الشهادة خاصة بالتلاميذ المسجلين', 'Parent associé': 'تم ربط ولي الأمر', 'Classe modifiée': 'تم تغيير القسم', 'Élève archivé': 'تمت أرشفة التلميذ', 'Élève restauré': 'تم استرجاع التلميذ',
  'Élève supprimé': 'تم حذف التلميذ', 'Parent dissocié': 'تم فصل ولي الأمر', 'Le parent sera dissocié de cet élève (la fiche du parent est conservée).': 'سيتم فصل ولي الأمر عن هذا التلميذ (ملف ولي الأمر محفوظ).',
  'Cette action est irréversible.': 'هذا الإجراء لا رجعة فيه.', 'sera supprimé définitivement. Cette action est irréversible.': 'سيتم حذفه نهائيا. هذا الإجراء لا رجعة فيه.',
  'L’élève est marqué « radié » : il disparaît des effectifs et des listes actives. Son historique scolaire et financier est conservé et il peut être restauré.': 'سيوسم التلميذ بـ«مشطب عليه»: يختفي من الأعداد واللوائح النشطة، ويبقى سجله الدراسي والمالي محفوظا ويمكن استرجاعه.',
  'L’élève redevient « inscrit » et réapparaît dans les listes actives.': 'سيعود التلميذ «مسجلا» ويظهر من جديد في اللوائح النشطة.', 'Archiver à la place': 'أرشفة بدلا من ذلك',
  'ans': 'سنة', 'Aucun résultat': 'لا توجد نتائج', 'Importer des élèves': 'استيراد تلاميذ',
};

const STATUS = { preinscrit: ['Pré-inscrit', 'warn'], inscrit: ['Inscrit', 'ok'], radie: ['Radié', 'mut'], diplome: ['Diplômé', 'mut'] };
const CYCLES = [['prescolaire', 'Préscolaire'], ['primaire', 'Primaire'], ['college', 'Collège'], ['lycee', 'Lycée']];
const INVOICE = { payee: ['Payée', 'ok'], impayee: ['Impayée', 'bad'], partielle: ['Partielle', 'warn'], a_payer: ['À payer', 'mut'] };
const RELATION = { parent: 'Parent', pere: 'Père', mere: 'Mère', tuteur: 'Tuteur' };
const COLUMNS = [['massar', 'Code Massar'], ['class', 'Classe'], ['level', 'Niveau'], ['gender', 'Sexe'], ['birth', 'Naissance'], ['status', 'Statut'], ['enrolled', 'Date d’inscription'], ['address', 'Adresse']];
const DEFAULT_COLUMNS = ['massar', 'class', 'level', 'gender', 'birth', 'status'];
const SIZES = [25, 50, 100];
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
const norm = (value) => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function ensureStyles(h) {
  if (document.getElementById('students-css')) return Promise.resolve();
  return new Promise((resolve) => {
    const link = h('link', { id: 'students-css', rel: 'stylesheet', href: '/students.css' });
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
}

export async function renderStudents(root, initialSearch, ctx) {
  const { h, api, can, user, fdate, pill, toast, lang } = ctx;
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const rtl = () => lang() === 'ar';
  const canWrite = can('admin', 'directeur', 'secretaire');
  await ensureStyles(h);

  const wanted = /^@(\d+)$/.exec(initialSearch || ''); // lien direct vers un dossier
  const state = { q: wanted ? '' : initialSearch || '', year: '', cycle: '', level: '', classId: '', gender: '', status: 'actifs', sort: 'name', dir: 1, page: 1,
    size: preferences(user, 'students-size', 25), cols: new Set(preferences(user, 'students-cols', DEFAULT_COLUMNS)) };
  if (!SIZES.includes(state.size)) state.size = 25;
  let students = [];
  let classes = [], levels = [], years = [];
  const classById = new Map(), levelById = new Map(), yearById = new Map();
  let filtered = [];

  const loading = h('div', { class: 'st-empty' }, tr('Chargement…'));
  root.append(loading);
  try {
    [students, classes, levels, years] = await Promise.all([api('/students?limit=5000'), api('/classes'), api('/levels'), api('/years')]);
  } catch (error) { loading.replaceWith(h('div', { class: 'err', role: 'alert' }, error.message)); return; }
  for (const c of classes) classById.set(c.id, c);
  for (const l of levels) levelById.set(l.id, l);
  for (const y of years) yearById.set(y.id, y);
  const currentYear = years.find((y) => y.current);
  state.year = currentYear && classes.some((c) => c.year_id === currentYear.id) ? String(currentYear.id) : '';
  loading.remove();

  const prep = (s) => {
    const cls = classById.get(s.class_id);
    const lvl = cls ? levelById.get(cls.level_id) : null;
    s._cls = cls; s._lvl = lvl;
    s._search = norm([s.last_name, s.first_name, s.first_name, s.last_name, s.massar, s.first_name_ar, s.last_name_ar].join(' '));
  };
  students.forEach(prep);

  /* ---------- outils ---------- */
  const initials = (s) => ((s.last_name || '?')[0] + (s.first_name || '')[0]).toUpperCase();
  const fullName = (s) => `${s.last_name} ${s.first_name}`;
  const ageOf = (date) => {
    if (!date) return null;
    const d = new Date(date), n = new Date();
    let a = n.getFullYear() - d.getFullYear();
    if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a -= 1;
    return a >= 0 ? a : null;
  };
  const statusPill = (status) => { const [label, kind] = STATUS[status] || [status, 'mut']; return pill(tr(label), kind); };
  const avatar = (s, big) => h('span', { class: 'st-avatar' + (big ? ' lg' : ''), 'aria-hidden': 'true' }, initials(s));
  const alertBox = (message, extra) => h('div', { class: 'st-alert', role: 'alert' }, icon('CircleAlert'), h('div', { class: 'st-alert-text' }, message, extra || ''));
  const iconButton = (name, label, onclick) => h('button', { class: 'icon-button', type: 'button', 'aria-label': label, title: label, onclick }, icon(name));
  const uiButton = (name, label, onclick, cls = '') => h('button', { class: 'ui-button ' + cls, type: 'button', onclick }, name ? icon(name) : '', h('span', {}, label));
  const rows = (pairs) => h('dl', { class: 'data-rows' }, ...pairs.map(([k, v]) => h('div', {}, h('dt', {}, tr(k)), h('dd', {}, v == null || v === '' ? '—' : v))));
  const money = ctx.money;

  async function reload() {
    students = await api('/students?limit=5000');
    students.forEach(prep);
    draw();
  }

  /* ---------- menus flottants ---------- */
  let popover = null;
  function closePopover(restore) {
    if (!popover) return;
    const { node, anchor, off } = popover;
    popover = null;
    off();
    node.remove();
    if (restore) anchor.focus();
  }
  function openPopover(anchor, node) {
    closePopover();
    const host = anchor.closest('dialog') || document.body;
    host.append(node);
    const box = anchor.getBoundingClientRect();
    const width = node.offsetWidth, height = node.offsetHeight;
    let top = box.bottom + 4;
    if (top + height > innerHeight - 8) top = Math.max(8, box.top - height - 4);
    let left = rtl() ? box.left : box.right - width;
    left = Math.min(Math.max(8, left), Math.max(8, innerWidth - width - 8));
    node.style.top = top + 'px';
    node.style.left = left + 'px';
    const onDown = (event) => { if (!node.contains(event.target) && !anchor.contains(event.target)) closePopover(); };
    const onKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePopover(true); return; }
      if (event.key === 'Tab') { closePopover(); return; }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = [...node.querySelectorAll('button:not([disabled]), input')];
      if (!items.length) return;
      event.preventDefault();
      const at = items.indexOf(document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
        : (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    };
    const onAway = () => closePopover();
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', onAway);
    addEventListener('scroll', onAway, true);
    popover = { node, anchor, off: () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onAway);
      removeEventListener('scroll', onAway, true);
    } };
    node.querySelector('button:not([disabled]), input')?.focus();
  }
  function openMenu(anchor, items) {
    const node = h('div', { class: 'st-menu', role: 'menu' }, ...items.map((item) => (item === '-' ? h('hr') : h('button', {
      type: 'button', role: 'menuitem', class: item.danger ? 'danger' : '', disabled: item.disabled, title: item.title,
      onclick: () => { closePopover(); item.run(); },
    }, icon(item.icon), item.label))));
    openPopover(anchor, node);
  }

  /* ---------- boîtes de dialogue d'action ---------- */
  /** run({force}) : action serveur. Les erreurs de capacité / doublon (409) proposent de forcer. */
  function actionDialog({ title, message, nodes = [], confirmLabel, danger, run, fallback, done, trigger }) {
    const feedback = h('div');
    const body = h('div', { class: 'st-confirm' }, message ? h('p', {}, message) : '', ...nodes, feedback);
    const buttons = h('div', { class: 'foot' });
    const cancel = h('button', { class: 'ui-button', type: 'button', onclick: () => box.close() }, h('span', {}, tr('Annuler')));
    const ok = h('button', { class: 'ui-button ' + (danger ? 'danger' : 'primary'), type: 'button' }, h('span', {}, confirmLabel));
    buttons.append(cancel, ok);
    body.append(buttons);
    const box = dialog(h, title, body, trigger);
    const attempt = async (action, options) => {
      feedback.replaceChildren();
      buttons.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try {
        await action(options);
        box.close();
        await reload();
        document.querySelector('dialog.st-wide')?.dispatchEvent(new CustomEvent('student-changed'));
        done?.();
      } catch (error) {
        buttons.querySelectorAll('button').forEach((b) => { b.disabled = false; });
        const extra = [];
        if (error.status === 409 && /complète|doublon/.test(error.message)) {
          extra.push(h('div', {}, uiButton('', tr('Confirmer et forcer'), () => attempt(action, { force: true }), 'sm')));
        } else if (error.status === 409 && fallback) {
          extra.push(h('div', {}, uiButton('Archive', tr('Archiver à la place'), () => attempt(fallback, {}), 'sm')));
        }
        feedback.replaceChildren(alertBox(error.message, extra));
      }
    };
    ok.addEventListener('click', () => attempt(run, {}));
    return box;
  }
  const put = (id, body, options = {}) => api(`/students/${id}`, { method: 'PUT', body: options.force ? { ...body, force: true } : body });

  /* ---------- actions sur un élève ---------- */
  const A = {
    open: (s, tab) => openDossier(s.id, tab),
    edit: (s) => openForm(s),
    certificate: (s) => {
      if (s.status !== 'inscrit') { toast(tr('Attestation réservée aux élèves inscrits'), true); return; }
      window.open(`/api/pdf/attestation/${s.id}`, '_blank', 'noopener');
    },
    link: (s) => openLink(s),
    move: (s) => openMove(s),
    pay: (s) => openDossier(s.id, 'finances'),
    archive: (s, trigger) => actionDialog({ title: tr('Archiver l’élève'), trigger, confirmLabel: tr('Archiver'),
      message: `${fullName(s)} — ${tr('L’élève est marqué « radié » : il disparaît des effectifs et des listes actives. Son historique scolaire et financier est conservé et il peut être restauré.')}`,
      run: (options) => put(s.id, { status: 'radie' }, options), done: () => toast(tr('Élève archivé')) }),
    restore: (s, trigger) => actionDialog({ title: tr('Restaurer l’élève'), trigger, confirmLabel: tr('Restaurer'),
      message: `${fullName(s)} — ${tr('L’élève redevient « inscrit » et réapparaît dans les listes actives.')}`,
      run: (options) => put(s.id, { status: 'inscrit' }, options), done: () => toast(tr('Élève restauré')) }),
    remove: (s, trigger) => actionDialog({ title: tr('Supprimer l’élève'), trigger, confirmLabel: tr('Supprimer définitivement'), danger: true,
      message: `${fullName(s)} ${tr('sera supprimé définitivement. Cette action est irréversible.')}`,
      run: () => api(`/students/${s.id}`, { method: 'DELETE' }), fallback: () => put(s.id, { status: 'radie' }),
      done: () => { document.querySelector('dialog.st-wide')?.close(); toast(tr('Élève supprimé')); } }),
  };
  function menuItems(s, trigger, inDossier, goTab) {
    const archived = s.status === 'radie';
    const items = [];
    if (!inDossier) items.push({ icon: 'Eye', label: tr('Consulter le dossier'), run: () => A.open(s) });
    if (canWrite) items.push({ icon: 'Pencil', label: tr('Modifier'), run: () => A.edit(s) });
    items.push({ icon: 'FileText', label: tr('Attestation de scolarité'), disabled: s.status !== 'inscrit', title: s.status !== 'inscrit' ? tr('Attestation réservée aux élèves inscrits') : undefined, run: () => A.certificate(s) });
    if (canWrite) {
      items.push({ icon: 'UserPlus', label: tr('Associer un parent'), run: () => A.link(s) });
      items.push({ icon: 'ArrowRightLeft', label: tr('Changer de classe'), disabled: archived, run: () => A.move(s) });
    }
    items.push({ icon: 'Wallet', label: tr('Consulter les paiements'), run: () => (goTab ? goTab('finances') : A.pay(s)) });
    if (canWrite) {
      items.push('-');
      items.push(archived ? { icon: 'ArchiveRestore', label: tr('Restaurer'), run: () => A.restore(s, trigger) } : { icon: 'Archive', label: tr('Archiver'), run: () => A.archive(s, trigger) });
      items.push({ icon: 'Trash2', label: tr('Supprimer'), danger: true, run: () => A.remove(s, trigger) });
    }
    return items;
  }

  /* ---------- formulaire Ajouter / Modifier (panneau latéral) ---------- */
  let uid = 0;
  function field(label, input, { required, full } = {}) {
    const id = 'stf' + (++uid);
    input.id = id;
    const error = h('span', { class: 'st-fe', id: id + 'e', hidden: true });
    input.setAttribute('aria-describedby', id + 'e');
    if (required) input.setAttribute('aria-required', 'true');
    const wrap = h('div', { class: full ? 'full' : '' }, h('label', { for: id }, tr(label), required ? h('i', {}, ' *') : ''), input, error);
    return { wrap, input, fail(message) { error.hidden = !message; error.textContent = message || ''; input.setAttribute('aria-invalid', message ? 'true' : 'false'); } };
  }
  const text = (extra = {}) => h('input', { type: 'text', autocomplete: 'off', ...extra });
  const choice = (list, empty = '—') => {
    const select = h('select', {}, h('option', { value: '' }, empty));
    for (const [value, label] of list) select.append(h('option', { value }, tr(label)));
    return select;
  };

  function openForm(student) {
    const editing = !!student;
    const cur = student || {};
    const f = {
      last_name: field('Nom', text(), { required: true }),
      first_name: field('Prénom', text(), { required: true }),
      gender: field('Sexe', choice([['M', 'Masculin'], ['F', 'Féminin']])),
      birth_date: field('Date de naissance', h('input', { type: 'date' })),
      birth_place: field('Lieu de naissance', text()),
      massar: field('Code Massar', text({ placeholder: 'ex. R123456789' })),
      last_name_ar: field('الاسم العائلي', text({ dir: 'rtl', class: 'st-ar' })),
      first_name_ar: field('الاسم الشخصي', text({ dir: 'rtl', class: 'st-ar' })),
      class_id: field('Classe', h('select', {})),
      status: field('Statut', choice([['inscrit', 'Inscrit'], ['preinscrit', 'Pré-inscrit'], ['radie', 'Radié'], ['diplome', 'Diplômé']], '—')),
      enrolled_on: field('Date d’inscription', h('input', { type: 'date' })),
      address: field('Adresse', text(), { full: true }),
      notes: field('Notes internes', h('textarea', { rows: 3, maxlength: 1000 }), { full: true }),
    };
    // classes : année en cours, plus la classe actuelle de l'élève
    const classSelect = f.class_id.input;
    classSelect.append(h('option', { value: '' }, tr('Sans classe')));
    const usable = classes.filter((c) => !currentYear || c.year_id === currentYear.id || c.id === cur.class_id);
    for (const level of [...levels].sort((a, b) => a.position - b.position)) {
      const group = usable.filter((c) => c.level_id === level.id);
      if (!group.length) continue;
      classSelect.append(h('optgroup', { label: level.name }, ...group.map((c) => h('option', { value: c.id }, c.name + (currentYear && c.year_id !== currentYear.id ? ` · ${yearById.get(c.year_id)?.label ?? ''}` : '')))));
    }
    for (const [key, item] of Object.entries(f)) item.input.value = cur[key] ?? (key === 'status' && !editing ? 'inscrit' : key === 'enrolled_on' && !editing ? new Date().toISOString().slice(0, 10) : '');

    const feedback = h('div');
    const read = (key) => { const v = f[key].input.value.trim(); return v === '' ? null : v; };
    const validate = () => {
      const errors = {};
      for (const key of ['last_name', 'first_name']) if (!read(key)) errors[key] = tr('Champ requis');
      const massar = read('massar');
      if (massar && massar !== cur.massar && !/^[A-Za-z0-9]{6,20}$/.test(massar)) errors.massar = tr('Format de code Massar invalide');
      const today = new Date().toISOString().slice(0, 10);
      if (read('birth_date') && read('birth_date') > today) errors.birth_date = tr('Date dans le futur');
      if (read('enrolled_on') && read('birth_date') && read('enrolled_on') < read('birth_date')) errors.enrolled_on = tr('Date antérieure à la naissance');
      return errors;
    };
    for (const [key, item] of Object.entries(f)) item.input.addEventListener('input', () => { if (item.input.getAttribute('aria-invalid') === 'true') { const e = validate(); item.fail(e[key]); } });

    const submit = h('button', { class: 'ui-button primary', type: 'submit' }, h('span', {}, editing ? tr('Enregistrer') : tr('Créer l’élève')));
    const cancel = h('button', { class: 'ui-button', type: 'button', onclick: () => box.close() }, h('span', {}, tr('Annuler')));
    const send = async (force) => {
      feedback.replaceChildren();
      const errors = validate();
      Object.entries(f).forEach(([key, item]) => item.fail(errors[key]));
      const first = Object.keys(errors)[0];
      if (first) { f[first].input.focus(); feedback.replaceChildren(alertBox(tr('Corrigez les champs indiqués.'))); return; }
      const body = {};
      for (const key of Object.keys(f)) body[key] = read(key);
      if (body.class_id) body.class_id = Number(body.class_id);
      if (!body.status) { if (editing) delete body.status; else body.status = 'inscrit'; }
      if (force) body.force = true;
      submit.disabled = true;
      try {
        if (editing) await api(`/students/${cur.id}`, { method: 'PUT', body });
        else await api('/students', { method: 'POST', body });
        box.close();
        toast(editing ? tr('Modifications enregistrées') : tr('Élève créé'));
        await reload();
        if (editing) document.querySelector('dialog.st-wide')?.dispatchEvent(new CustomEvent('student-changed'));
      } catch (error) {
        submit.disabled = false;
        const extra = error.status === 409 && /complète|doublon/.test(error.message) ? [h('div', {}, uiButton('', tr('Confirmer et forcer'), () => send(true), 'sm'))] : [];
        feedback.replaceChildren(alertBox(error.message, extra));
      }
    };
    const section = (iconName, title, ...fields) => h('section', { class: 'st-section' }, h('h3', {}, icon(iconName), tr(title)), h('div', { class: 'st-grid' }, ...fields.map((x) => x.wrap)));
    const form = h('form', { class: 'st-form', novalidate: true, onsubmit: (event) => { event.preventDefault(); send(false); } },
      feedback,
      h('div', { class: 'st-form-body' },
        section('GraduationCap', 'Identité et état civil', f.last_name, f.first_name, f.gender, f.birth_date, f.birth_place, f.massar),
        section('Languages', 'Nom en arabe', f.last_name_ar, f.first_name_ar),
        section('School', 'Inscription', f.class_id, f.status, f.enrolled_on),
        section('FileText', 'Coordonnées', f.address, f.notes)),
      h('div', { class: 'st-form-foot' }, cancel, submit));
    const box = dialog(h, editing ? `${tr('Modifier l’élève')} · ${fullName(cur)}` : tr('Nouvel élève'), form);
    box.classList.add('st-drawer');
    f.last_name.input.focus();
  }

  /* ---------- changer de classe / associer un parent ---------- */
  function openMove(s) {
    const own = classById.get(s.class_id);
    const yearId = own ? own.year_id : currentYear?.id;
    const select = h('select', {}, h('option', { value: '' }, tr('Sélectionnez une classe')));
    for (const level of [...levels].sort((a, b) => a.position - b.position)) {
      const group = classes.filter((c) => c.level_id === level.id && (!yearId || c.year_id === yearId));
      if (group.length) select.append(h('optgroup', { label: level.name }, ...group.map((c) => h('option', { value: c.id }, c.name))));
    }
    select.value = s.class_id ?? '';
    const f = field('Nouvelle classe', select);
    actionDialog({ title: `${tr('Changer de classe')} · ${fullName(s)}`, nodes: [f.wrap], confirmLabel: tr('Changer'),
      run: async (options) => {
        if (!select.value) { f.fail(tr('Sélectionnez une classe')); throw new Error(tr('Sélectionnez une classe')); }
        await put(s.id, { class_id: Number(select.value) }, options);
        toast(tr('Classe modifiée'));
      } });
  }
  async function openLink(s, after) {
    let parents = [];
    try { parents = await api('/parents?limit=5000'); } catch (error) { toast(error.message, true); return; }
    const full = await api(`/students/${s.id}/full`).catch(() => ({ parents: [] }));
    const linked = new Set(full.parents.map((p) => p.id));
    const search = h('input', { type: 'search', placeholder: tr('Rechercher un parent'), 'aria-label': tr('Rechercher un parent') });
    const list = h('select', { size: 7, 'aria-label': tr('Parent à associer') });
    const relation = choice(Object.entries(RELATION), '—');
    relation.value = 'parent';
    const fill = () => {
      const needle = norm(search.value);
      list.replaceChildren(...parents.filter((p) => !linked.has(p.id) && norm(`${p.last_name} ${p.first_name} ${p.cin || ''} ${p.phone || ''}`).includes(needle)).slice(0, 200)
        .map((p) => h('option', { value: p.id }, `${p.last_name} ${p.first_name}${p.phone ? ' · ' + p.phone : ''}`)));
    };
    search.addEventListener('input', fill);
    fill();
    const fe = field('Lien', relation);
    actionDialog({ title: `${tr('Associer un parent')} · ${fullName(s)}`, nodes: [search, list, fe.wrap], confirmLabel: tr('Associer'),
      run: async () => {
        if (!list.value) throw new Error(tr('Sélectionnez un parent'));
        await api(`/students/${s.id}/parents`, { method: 'POST', body: { parent_id: Number(list.value), relation: relation.value || 'parent' } });
        toast(tr('Parent associé'));
      }, done: after });
    list.style.marginTop = '8px';
  }

  /* ---------- dossier élève ---------- */
  async function openDossier(id, startTab = 'infos') {
    const body = h('div', {}, h('div', { class: 'st-empty' }, tr('Chargement…')));
    const box = dialog(h, tr('Dossier élève'), body);
    box.classList.add('st-wide');
    let s;
    try { s = await api(`/students/${id}/full`); } catch (error) { body.replaceChildren(alertBox(error.message)); return; }
    s.status = s.status || 'inscrit';
    const tabs = [['infos', 'Informations'], ['parents', 'Parents'], ['absences', 'Absences'], ['bulletins', 'Bulletins'], ['finances', 'Finances']];
    const panel = h('div', { class: 'st-tabpanel', role: 'tabpanel' });
    const list = h('div', { class: 'st-tabs', role: 'tablist' });
    const buttons = new Map();
    const head = h('div', { class: 'st-dossier-head' });
    const drawHead = () => {
      const age = ageOf(s.birth_date);
      const more = iconButton('Ellipsis', tr('Plus d’actions'), () => openMenu(more, menuItems(s, more, true, (key) => show(key))));
      head.replaceChildren(avatar(s, true), h('div', { class: 'who' }, h('h2', {}, fullName(s)),
        h('div', { class: 'meta' }, s.massar ? h('span', { dir: 'ltr' }, s.massar) : '', s.class_name ? h('span', {}, `${s.class_name}${s.level_name ? ' · ' + s.level_name : ''}`) : '', age != null ? h('span', {}, `${age} ${tr('ans')}`) : '', statusPill(s.status))),
        canWrite ? uiButton('Pencil', tr('Modifier'), () => A.edit(s)) : '',
        canWrite ? h('a', { class: 'ui-link', href: '#library/student-' + s.id, onclick: () => box.close() },
          lang() === 'ar' ? 'إعارات المكتبة' : 'Prêts de bibliothèque') : '', more);
    };
    drawHead();

    const cache = new Map();
    const builders = {
      infos: async () => {
        const age = ageOf(s.birth_date);
        return h('div', { class: 'st-cols' },
          h('div', {}, rows([['Code Massar', s.massar], ['Nom', s.last_name], ['Prénom', s.first_name], ['Sexe', s.gender ? tr(s.gender === 'M' ? 'Masculin' : 'Féminin') : ''],
            ['Date de naissance', s.birth_date ? `${fdate(s.birth_date)}${age != null ? ` (${age} ${tr('ans')})` : ''}` : ''], ['Lieu de naissance', s.birth_place]]),
          rows([['Nom en arabe', s.last_name_ar || s.first_name_ar ? h('span', { class: 'st-ar', dir: 'rtl' }, `${s.last_name_ar || ''} ${s.first_name_ar || ''}`.trim()) : '']])),
          h('div', {}, rows([['Classe', s.class_name], ['Niveau', s.level_name ? `${s.level_name}${s.cycle ? ' · ' + tr(CYCLES.find((c) => c[0] === s.cycle)?.[1] || '') : ''}` : ''],
            ['Statut', statusPill(s.status)], ['Date d’inscription', s.enrolled_on ? fdate(s.enrolled_on) : ''], ['Adresse', s.address], ['Notes internes', s.notes]])));
      },
      parents: async () => {
        const wrap = h('div', {});
        const refresh = async () => {
          const fresh = await api(`/students/${s.id}/full`);
          s.parents = fresh.parents;
          cache.delete('parents');
          show('parents');
        };
        if (canWrite) wrap.append(h('div', { class: 'st-actions', style: 'margin-bottom:8px' }, uiButton('UserPlus', tr('Associer un parent'), () => openLink(s, refresh), 'sm')));
        if (!s.parents.length) wrap.append(h('p', { class: 'st-muted' }, tr('Aucun parent lié')));
        for (const p of s.parents) {
          wrap.append(h('div', { class: 'st-link-row' },
            h('div', {}, h('b', {}, `${p.last_name} ${p.first_name}`), h('small', {}, [tr(RELATION[p.relation] || p.relation), p.phone, p.job].filter(Boolean).join(' · '))),
            canWrite ? iconButton('X', tr('Dissocier'), () => actionDialog({ title: `${tr('Dissocier')} · ${p.last_name} ${p.first_name}`, confirmLabel: tr('Dissocier'), message: tr('Le parent sera dissocié de cet élève (la fiche du parent est conservée).'),
              run: () => api(`/students/${s.id}/parents/${p.id}`, { method: 'DELETE' }), done: () => { toast(tr('Parent dissocié')); refresh(); } })) : ''));
        }
        return wrap;
      },
      absences: async () => {
        const records = await api(`/attendance?student_id=${s.id}`);
        const abs = records.filter((r) => r.kind === 'absence');
        const kpi = (label, value) => h('div', {}, h('span', {}, tr(label)), h('b', {}, String(value)));
        const wrap = h('div', {}, h('div', { class: 'st-kpis' }, kpi('Absence', abs.length), kpi('Absences justifiées', abs.filter((r) => r.justified).length), kpi('Retards', records.length - abs.length)));
        if (canWrite) wrap.append(h('a', { class: 'ui-link', href: '#discipline/student-' + s.id, onclick: () => box.close() },
          lang() === 'ar' ? 'سجل الانضباط' : 'Historique disciplinaire'));
        if (!records.length) { wrap.append(h('p', { class: 'st-muted' }, tr('Aucune absence ni retard'))); return wrap; }
        wrap.append(h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' },
          h('thead', {}, h('tr', {}, ...['Date', 'Type', 'Durée', 'Justification', 'Motif', ...(canWrite ? ['Actions'] : [])].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...records.slice(0, 100).map((r) => h('tr', {}, h('td', {}, fdate(r.date)), h('td', {}, tr(r.kind === 'absence' ? 'Absence' : 'Retard')),
            h('td', {}, r.kind === 'retard' && r.minutes ? `${r.minutes} min` : '—'), h('td', {}, tr({ justifiee: 'Justifiée', non_justifiee: 'Non justifiée', attente: 'En attente' }[r.justification] || (r.justified ? 'Justifiée' : 'En attente'))), h('td', {}, r.reason || '—'),
            canWrite ? h('td', {}, (r.kind === 'retard' || r.justification === 'non_justifiee') &&
              h('a', { class: 'ui-link', href: '#discipline/attendance-' + s.id + '-' + r.id, onclick: () => box.close() },
                lang() === 'ar' ? 'الإبلاغ عن حادث' : 'Déclarer un incident')) : null))))));
        return wrap;
      },
      bulletins: async () => {
        const periods = [[1, 'Semestre 1'], [2, 'Semestre 2'], [0, 'Annuel']];
        const results = await Promise.all(periods.map(([n]) => api(`/bulletin/${s.id}?semester=${n}`).catch(() => null)));
        return h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' },
          h('thead', {}, h('tr', {}, ...['Période', 'Moyenne générale', 'Rang', 'Mention', ''].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...periods.map(([n, label], i) => {
            const b = results[i];
            return h('tr', {}, h('td', {}, tr(label)), h('td', {}, b?.general != null ? `${b.general} / 20` : '—'), h('td', {}, b?.rank ? `${b.rank}/${b.class_size}` : '—'),
              h('td', {}, b?.mention || '—'), h('td', { class: 'right' }, b ? h('a', { class: 'ui-link', href: `/api/pdf/bulletin/${s.id}?semester=${n}`, target: '_blank', rel: 'noopener' }, icon('FileText'), tr('PDF')) : tr('Indisponible')));
          }))));
      },
      finances: async () => {
        const invoices = await api(`/invoices?student_id=${s.id}&limit=200`);
        const sum = (key) => invoices.reduce((total, i) => total + (Number(i[key]) || 0), 0);
        const kpi = (label, value) => h('div', {}, h('span', {}, tr(label)), h('b', {}, money(value)));
        const wrap = h('div', {}, h('div', { class: 'st-kpis' }, kpi('Facturé', sum('due_total')), kpi('Payé', sum('paid')), kpi('Reste à payer', sum('balance'))));
        if (!invoices.length) { wrap.append(h('p', { class: 'st-muted' }, tr('Aucune facture'))); return wrap; }
        wrap.append(h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' },
          h('thead', {}, h('tr', {}, ...['Facture', 'Libellé', 'Échéance', 'Montant', 'Reste', 'Statut'].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...invoices.map((i) => { const [label, kind] = INVOICE[i.status] || [i.status, 'mut'];
            return h('tr', {}, h('td', {}, i.number), h('td', {}, i.label), h('td', {}, fdate(i.due_date)), h('td', {}, money(i.due_total)), h('td', {}, money(i.balance)), h('td', {}, pill(tr(label), kind))); })))),
        h('p', {}, h('a', { class: 'ui-link', href: '#finance', onclick: () => box.close() }, icon('Wallet'), tr('Ouvrir les finances'))));
        return wrap;
      },
    };
    async function show(key) {
      closePopover();
      for (const [k, b] of buttons) { b.setAttribute('aria-selected', String(k === key)); b.tabIndex = k === key ? 0 : -1; }
      panel.setAttribute('aria-labelledby', 'sttab-' + key);
      if (!cache.has(key)) {
        panel.replaceChildren(h('p', { class: 'st-muted' }, tr('Chargement…')));
        try { cache.set(key, await builders[key]()); } catch (error) { panel.replaceChildren(alertBox(error.message)); return; }
      }
      if (buttons.get(key).getAttribute('aria-selected') === 'true') panel.replaceChildren(cache.get(key));
    }
    for (const [key, label] of tabs) {
      const b = h('button', { type: 'button', role: 'tab', id: 'sttab-' + key, onclick: () => show(key) }, tr(label));
      b.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const keys = tabs.map((x) => x[0]);
        const step = (event.key === 'ArrowRight' ? 1 : -1) * (rtl() ? -1 : 1);
        const at = event.key === 'Home' ? 0 : event.key === 'End' ? keys.length - 1 : (keys.indexOf(key) + step + keys.length) % keys.length;
        buttons.get(keys[at]).focus();
        show(keys[at]);
      });
      buttons.set(key, b);
      list.append(b);
    }
    box.addEventListener('student-changed', async () => {
      try { Object.assign(s, await api(`/students/${s.id}/full`)); } catch { /* conservé */ }
      cache.clear(); drawHead(); show([...buttons].find(([, b]) => b.getAttribute('aria-selected') === 'true')?.[0] || 'infos');
    });
    body.replaceChildren(head, list, panel);
    show(buttons.has(startTab) ? startTab : 'infos');
  }

  /* ---------- liste : filtres, tri, pagination ---------- */
  const search = h('input', { type: 'search', placeholder: tr('Rechercher par nom, prénom ou code Massar'), 'aria-label': tr('Rechercher par nom, prénom ou code Massar'), value: state.q });
  const selects = {
    year: h('select', { 'aria-label': tr('Année') }), cycle: h('select', { 'aria-label': tr('Cycle') }), level: h('select', { 'aria-label': tr('Niveau') }),
    classId: h('select', { 'aria-label': tr('Classe') }), gender: h('select', { 'aria-label': tr('Sexe') }), status: h('select', { 'aria-label': tr('Statut') }),
  };
  const options = (select, list) => { select.replaceChildren(...list.map(([value, label]) => h('option', { value }, label))); };
  function fillFilters() {
    options(selects.year, [['', tr('Toutes les années')], ...[...years].sort((a, b) => collator.compare(b.label, a.label)).map((y) => [String(y.id), y.label])]);
    options(selects.cycle, [['', tr('Tous les cycles')], ...CYCLES.map(([v, l]) => [v, tr(l)])]);
    const lv = [...levels].filter((l) => !state.cycle || l.cycle === state.cycle).sort((a, b) => a.position - b.position);
    if (state.level && !lv.some((l) => String(l.id) === state.level)) state.level = '';
    options(selects.level, [['', tr('Tous les niveaux')], ...lv.map((l) => [String(l.id), l.name])]);
    const cl = classes.filter((c) => (!state.year || String(c.year_id) === state.year) && (!state.level || String(c.level_id) === state.level)
      && (!state.cycle || levelById.get(c.level_id)?.cycle === state.cycle)).sort((a, b) => collator.compare(a.name, b.name));
    if (state.classId && !cl.some((c) => String(c.id) === state.classId)) state.classId = '';
    options(selects.classId, [['', tr('Toutes les classes')], ...cl.map((c) => [String(c.id), c.name])]);
    options(selects.gender, [['', tr('Tous les sexes')], ['M', tr('Masculin')], ['F', tr('Féminin')]]);
    options(selects.status, [['actifs', tr('Actifs')], ['inscrit', tr('Inscrits')], ['preinscrit', tr('Pré-inscrits')], ['diplome', tr('Diplômés')], ['radie', tr('Archivés')], ['', tr('Tous les statuts')]]);
    for (const [key, select] of Object.entries(selects)) select.value = state[key];
  }
  const reset = uiButton('X', tr('Réinitialiser'), () => {
    Object.assign(state, { q: '', cycle: '', level: '', classId: '', gender: '', status: 'actifs', page: 1 });
    search.value = '';
    fillFilters(); draw();
  }, 'sm');
  reset.hidden = true;
  for (const [key, select] of Object.entries(selects)) select.addEventListener('change', () => { state[key] = select.value; state.page = 1; fillFilters(); draw(); });
  let timer;
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = search.value; state.page = 1; draw(); }, 150); });

  const sorters = {
    name: (a, b) => collator.compare(a.last_name, b.last_name) || collator.compare(a.first_name, b.first_name),
    massar: (a, b) => collator.compare(a.massar || '￿', b.massar || '￿'),
    class: (a, b) => collator.compare(a._cls?.name || '￿', b._cls?.name || '￿'),
    level: (a, b) => (a._lvl?.position ?? 999) - (b._lvl?.position ?? 999),
    gender: (a, b) => collator.compare(a.gender || '', b.gender || ''),
    birth: (a, b) => collator.compare(a.birth_date || '', b.birth_date || ''),
    status: (a, b) => collator.compare(a.status, b.status),
    enrolled: (a, b) => collator.compare(a.enrolled_on || '', b.enrolled_on || ''),
    address: (a, b) => collator.compare(a.address || '', b.address || ''),
  };
  const cellOf = {
    massar: (s) => h('td', { dir: 'ltr', class: 'st-bidi' }, s.massar || '—'),
    class: (s) => h('td', {}, s._cls?.name || '—'),
    level: (s) => h('td', {}, s._lvl?.name || '—'),
    gender: (s) => h('td', {}, s.gender ? tr(s.gender === 'M' ? 'Masculin' : 'Féminin') : '—'),
    birth: (s) => h('td', {}, s.birth_date ? fdate(s.birth_date) : '—'),
    status: (s) => h('td', {}, statusPill(s.status)),
    enrolled: (s) => h('td', {}, s.enrolled_on ? fdate(s.enrolled_on) : '—'),
    address: (s) => h('td', {}, s.address || '—'),
  };

  function applyFilters() {
    const tokens = norm(state.q).split(/\s+/).filter(Boolean);
    filtered = students.filter((s) => {
      if (state.year && s._cls && String(s._cls.year_id) !== state.year) return false;
      if (state.cycle && s._lvl?.cycle !== state.cycle) return false;
      if (state.level && String(s._lvl?.id) !== state.level) return false;
      if (state.classId && String(s.class_id) !== state.classId) return false;
      if (state.gender && s.gender !== state.gender) return false;
      if (state.status === 'actifs' ? s.status === 'radie' : state.status && s.status !== state.status) return false;
      return tokens.every((token) => s._search.includes(token));
    });
    const compare = sorters[state.sort] || sorters.name;
    filtered.sort((a, b) => compare(a, b) * state.dir || sorters.name(a, b));
  }

  const subtitle = h('p', {});
  const tableBox = h('div', { class: 'st-table-wrap' });
  const foot = h('div', { class: 'st-foot' });
  function draw() {
    applyFilters();
    const pages = Math.max(1, Math.ceil(filtered.length / state.size));
    state.page = Math.min(state.page, pages);
    const from = (state.page - 1) * state.size;
    const slice = filtered.slice(from, from + state.size);
    const activeCount = students.filter((s) => s.status !== 'radie').length;
    subtitle.textContent = `${activeCount} ${tr(activeCount > 1 ? 'élèves' : 'élève')} · ${filtered.length} ${tr('affichés')}`;
    reset.hidden = !(state.q || state.cycle || state.level || state.classId || state.gender || state.status !== 'actifs');

    if (!filtered.length) {
      tableBox.replaceChildren(h('div', { class: 'st-empty' }, icon('Search'), h('b', {}, tr(students.length ? 'Aucun élève trouvé' : 'Aucun élève enregistré')),
        students.length ? tr('Modifiez la recherche ou les filtres.') : (canWrite ? uiButton('Plus', tr('Nouvel élève'), () => openForm(null), 'primary') : '')));
      foot.replaceChildren();
      return;
    }
    const head = (key, label) => {
      const active = state.sort === key;
      const button = h('button', { class: 'st-sort', type: 'button', 'aria-pressed': String(active), onclick: () => {
        if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = 1; }
        draw();
      } }, tr(label), icon(active ? (state.dir === 1 ? 'ChevronUp' : 'ChevronDown') : 'ChevronsUpDown'));
      return h('th', { 'aria-sort': active ? (state.dir === 1 ? 'ascending' : 'descending') : 'none' }, button);
    };
    const visible = COLUMNS.filter(([key]) => state.cols.has(key));
    const table = h('table', { class: 'st-table' },
      h('thead', {}, h('tr', {}, head('name', 'Nom'), ...visible.map(([key, label]) => head(key, label)), h('th', { class: 'right' }, h('span', { class: 'st-muted' }, tr('Actions'))))),
      h('tbody', {}, ...slice.map((s) => {
        const more = h('button', { class: 'icon-button', type: 'button', 'aria-haspopup': 'menu', 'aria-label': `${tr('Plus d’actions')} · ${fullName(s)}`, title: tr('Plus d’actions') }, icon('Ellipsis'));
        more.addEventListener('click', () => openMenu(more, menuItems(s, more, false)));
        const open = h('button', { class: 'link', type: 'button', onclick: () => openDossier(s.id) }, fullName(s));
        return h('tr', { class: s.status === 'radie' ? 'archived' : '' },
          h('td', {}, h('div', { class: 'st-person' }, avatar(s), h('div', { style: 'min-width:0' }, open, s.first_name_ar || s.last_name_ar ? h('small', { class: 'st-ar', dir: 'rtl' }, `${s.last_name_ar || ''} ${s.first_name_ar || ''}`.trim()) : ''))),
          ...visible.map(([key]) => cellOf[key](s)),
          h('td', {}, h('div', { class: 'st-row-actions' }, uiButton('Eye', tr('Dossier'), () => openDossier(s.id), 'sm'), more)));
      })));
    tableBox.replaceChildren(table);

    const pageNumbers = [...new Set([1, state.page - 1, state.page, state.page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
    const pager = h('div', { class: 'st-pager' }, h('button', { class: 'icon-button', type: 'button', 'aria-label': tr('Précédent'), disabled: state.page <= 1, onclick: () => { state.page -= 1; draw(); } }, icon('ChevronLeft')));
    pageNumbers.forEach((n, i) => {
      if (i && n - pageNumbers[i - 1] > 1) pager.append(h('span', { 'aria-hidden': 'true' }, '…'));
      pager.append(h('button', { class: 'page', type: 'button', 'aria-current': n === state.page ? 'page' : null, onclick: () => { state.page = n; draw(); } }, String(n)));
    });
    pager.append(h('button', { class: 'icon-button', type: 'button', 'aria-label': tr('Suivant'), disabled: state.page >= pages, onclick: () => { state.page += 1; draw(); } }, icon('ChevronRight')));
    const size = h('select', { 'aria-label': tr('par page') }, ...SIZES.map((n) => h('option', { value: n }, `${n} / ${tr('par page')}`)));
    size.value = String(state.size);
    size.addEventListener('change', () => { state.size = Number(size.value); state.page = 1; savePreference(user, 'students-size', state.size); draw(); });
    foot.replaceChildren(h('span', {}, `${from + 1}–${from + slice.length} ${tr('sur')} ${filtered.length}`), h('div', { class: 'st-actions' }, size, pager));
  }

  function exportCsv() {
    applyFilters();
    const header = ['Code Massar', 'Nom', 'Prénom', 'Sexe', 'Date de naissance', 'Lieu de naissance', 'Classe', 'Niveau', 'Statut', 'Date d’inscription', 'Adresse'];
    const cell = (value) => {
      let v = String(value ?? '');
      if (/^[=+@\t\r]/.test(v)) v = "'" + v;
      return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    };
    const lines = [header, ...filtered.map((s) => [s.massar, s.last_name, s.first_name, s.gender, s.birth_date, s.birth_place, s._cls?.name, s._lvl?.name, STATUS[s.status]?.[0] || s.status, s.enrolled_on, s.address])];
    const blob = new Blob(['﻿' + lines.map((row) => row.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = h('a', { href: url, download: `eleves-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const columnsButton = uiButton('Columns3', tr('Colonnes'), () => {
    const node = h('div', { class: 'st-menu st-colmenu', role: 'group', 'aria-label': tr('Colonnes') }, ...COLUMNS.map(([key, label]) => {
      const box = h('input', { type: 'checkbox', checked: state.cols.has(key) ? true : null });
      box.addEventListener('change', () => {
        if (box.checked) state.cols.add(key); else state.cols.delete(key);
        savePreference(user, 'students-cols', [...state.cols]);
        draw();
      });
      return h('label', {}, box, tr(label));
    }));
    openPopover(columnsButton, node);
  });
  columnsButton.setAttribute('aria-haspopup', 'true');

  fillFilters();
  root.append(
    h('div', { class: 'st-head' }, h('div', {}, h('h1', {}, tr('Élèves')), subtitle),
      h('div', { class: 'st-actions' },
        canWrite ? h('a', { class: 'ui-button', href: '#import' }, icon('Upload'), h('span', {}, tr('Importer'))) : '',
        uiButton('Download', tr('Exporter en CSV'), exportCsv),
        canWrite ? uiButton('Plus', tr('Nouvel élève'), () => openForm(null), 'primary') : '')),
    h('div', { class: 'st-panel' },
      h('div', { class: 'st-filters', role: 'search' }, h('div', { class: 'st-search' }, icon('Search'), search),
        selects.year, selects.cycle, selects.level, selects.classId, selects.gender, selects.status, reset, h('span', { class: 'st-spacer' }), columnsButton),
      tableBox, foot));
  draw();
  if (wanted) openDossier(Number(wanted[1]), 'absences');
}
