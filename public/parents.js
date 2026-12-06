import { icon, dialog, preferences, savePreference } from './workspace.js';

const AR = {
  'Parents': 'الأولياء', 'parent': 'ولي أمر', 'parents': 'أولياء', 'Nouveau parent': 'ولي أمر جديد', 'Modifier le parent': 'تعديل ولي الأمر', 'Importer': 'استيراد', 'Exporter': 'تصدير', 'Colonnes': 'الأعمدة',
  'Élèves associés': 'التلاميذ المرتبطون', 'élève associé': 'تلميذ مرتبط', 'élèves associés': 'تلاميذ مرتبطون', 'affichés': 'معروض', 'Parents sans élève': 'أولياء بدون تلميذ', 'Chargement…': 'جارٍ التحميل…',
  'Rechercher par nom, CIN, téléphone ou e-mail': 'البحث بالاسم أو البطاقة الوطنية أو الهاتف أو البريد', 'Tous les statuts': 'كل الوضعيات', 'Actif': 'نشط', 'Sans élève': 'بدون تلميذ', 'Inactif': 'غير نشط',
  'Statut': 'الوضعية', 'Tous les enfants': 'كل الأبناء', 'Aucun enfant': 'بدون أبناء', '1 enfant': 'ابن واحد', '2 enfants ou plus': 'ابنان أو أكثر', 'Toutes les données': 'كل المعطيات', 'CIN manquant': 'البطاقة الوطنية مفقودة',
  'Téléphone manquant': 'الهاتف مفقود', 'Téléphone partagé': 'هاتف مشترك', 'E-mail manquant': 'البريد مفقود', 'Réinitialiser': 'إعادة التعيين', 'Nom': 'الاسم', 'Nom et prénom': 'الاسم الكامل', 'Prénom': 'الاسم الشخصي',
  'CIN': 'البطاقة الوطنية', 'Téléphone': 'الهاتف', 'E-mail': 'البريد الإلكتروني', 'Profession': 'المهنة', 'Adresse': 'العنوان', 'Enfants associés': 'الأبناء المرتبطون', 'Actions': 'الإجراءات', 'Dossier': 'الملف',
  'Plus d’actions': 'المزيد من الإجراءات', 'Précédent': 'السابق', 'Suivant': 'التالي', 'par page': 'في الصفحة', 'sur': 'من', 'Aucun parent trouvé': 'لم يتم العثور على أي ولي أمر', 'Modifiez la recherche ou les filtres.': 'غيّر البحث أو عوامل التصفية.',
  'Aucun parent enregistré': 'لا يوجد أولياء مسجلون', 'Consulter le dossier': 'عرض الملف', 'Modifier': 'تعديل', 'Associer ou dissocier un élève': 'ربط أو فصل تلميذ', 'Consulter les paiements': 'عرض الأداءات', 'Archiver': 'أرشفة',
  'Supprimer': 'حذف', 'Annuler': 'إلغاء', 'Enregistrer': 'حفظ', 'Informations': 'المعلومات', 'Enfants': 'الأبناء', 'Factures et paiements': 'الفواتير والأداءات', 'Documents': 'الوثائق', 'Historique': 'السجل',
  'Identité': 'الهوية', 'Coordonnées': 'المعطيات الشخصية', 'Champ requis': 'حقل مطلوب', 'Format de CIN invalide': 'صيغة البطاقة الوطنية غير صحيحة', 'CIN déjà utilisé par': 'البطاقة الوطنية مستعملة من طرف',
  'Téléphone invalide': 'رقم هاتف غير صحيح', 'E-mail invalide': 'بريد إلكتروني غير صحيح', 'Ce numéro est déjà utilisé par': 'هذا الرقم مستعمل من طرف', 'Corrigez les champs indiqués.': 'صحّح الحقول المشار إليها.',
  'Parent créé': 'تم إنشاء ولي الأمر', 'Modifications enregistrées': 'تم حفظ التعديلات', 'Créer le parent': 'إنشاء ولي الأمر', 'Rechercher par nom ou code Massar': 'البحث بالاسم أو رمز مسار', 'Aucun élève associé': 'لا يوجد تلميذ مرتبط',
  'Aucun résultat': 'لا توجد نتائج', 'Lien de parenté': 'صلة القرابة', 'Père': 'الأب', 'Mère': 'الأم', 'Tuteur': 'الوصي', 'Parent': 'ولي الأمر', 'Retirer': 'إزالة', 'Associer': 'ربط',
  'Élèves à associer': 'التلاميذ المراد ربطهم', 'Valider': 'تأكيد', 'Liens mis à jour': 'تم تحديث الروابط', 'Archivage indisponible : une colonne d’archivage doit d’abord être ajoutée à la base.': 'الأرشفة غير متاحة: يجب أولا إضافة عمود للأرشفة في قاعدة البيانات.',
  'Supprimer le parent': 'حذف ولي الأمر', 'Supprimer définitivement': 'حذف نهائي', 'sera supprimé définitivement. Cette action est irréversible.': 'سيتم حذفه نهائيا. هذا الإجراء لا رجعة فيه.', 'Parent supprimé': 'تم حذف ولي الأمر',
  'Dissociez d’abord les élèves associés avant de supprimer ce parent.': 'افصل التلاميذ المرتبطين أولا قبل حذف ولي الأمر هذا.', 'Facturé': 'المبلغ المفوتر', 'Payé': 'المبلغ المؤدى', 'Reste à payer': 'المبلغ المتبقي',
  'Aucune facture': 'لا توجد فواتير', 'Élève': 'التلميذ', 'Facture': 'الفاتورة', 'Libellé': 'البيان', 'Échéance': 'الاستحقاق', 'Montant': 'المبلغ', 'Reste': 'المتبقي', 'Payée': 'مؤداة', 'Impayée': 'غير مؤداة', 'Partielle': 'جزئية',
  'À payer': 'للأداء', 'Paiements enregistrés': 'الأداءات المسجلة', 'Date': 'التاريخ', 'Mode': 'الطريقة', 'Reçu': 'الوصل', 'Annulé': 'ملغى', 'Classe': 'القسم', 'Code Massar': 'رمز مسار', 'Ouvrir le dossier élève': 'فتح ملف التلميذ',
  'Documents émis pour les élèves associés': 'الوثائق الصادرة للتلاميذ المرتبطين', 'Type': 'النوع', 'Numéro': 'الرقم', 'Signé': 'موقّع', 'Oui': 'نعم', 'Non': 'لا', 'Attestation de scolarité': 'شهادة مدرسية',
  'Aucun document émis': 'لا توجد وثائق صادرة', 'Les pièces propres au parent (CIN, justificatifs) ne sont pas encore prises en charge.': 'وثائق ولي الأمر الخاصة (البطاقة الوطنية، الإثباتات) غير مدعومة بعد.',
  'Réservé à la direction.': 'خاص بالإدارة.', 'Date et heure': 'التاريخ والوقت', 'Utilisateur': 'المستخدم', 'Action': 'الإجراء', 'Aucune opération enregistrée pour ce parent parmi les 300 dernières.': 'لا توجد عمليات مسجلة لهذا الولي ضمن آخر 300 عملية.',
  'Création': 'إنشاء', 'Modification': 'تعديل', 'Suppression': 'حذف', 'Parent introuvable': 'ولي الأمر غير موجود', 'Retour aux parents': 'العودة إلى الأولياء', 'Chargement des élèves associés…': 'جارٍ تحميل التلاميذ المرتبطين…',
  'Importer des parents': 'استيراد أولياء', 'Fichier CSV': 'ملف CSV', 'Encodage': 'الترميز', 'Télécharger le modèle': 'تحميل النموذج', 'Aperçu': 'معاينة', 'Ligne': 'السطر', 'Nouveau': 'جديد', 'Doublon de CIN (ignoré)': 'تكرار البطاقة الوطنية (متجاهل)',
  'Téléphone déjà utilisé': 'هاتف مستعمل', 'Erreur': 'خطأ', 'Importer': 'استيراد', 'Importation…': 'جارٍ الاستيراد…', 'Choisissez un fichier CSV.': 'اختر ملف CSV.', 'Colonnes Nom et Prénom introuvables.': 'لم يتم العثور على عمودي الاسم العائلي والشخصي.',
  'Fichier vide.': 'الملف فارغ.', 'Maximum 2000 lignes.': '2000 سطر كحد أقصى.', 'Aucune ligne importable.': 'لا يوجد أي سطر قابل للاستيراد.', 'Fermer': 'إغلاق', 'Dissocier': 'فصل', 'Exporter en CSV': 'تصدير CSV', 'Liens des élèves': 'روابط التلاميذ',
  'élèves': 'تلاميذ', 'élève': 'تلميذ', 'Statut de l’élève': 'وضعية التلميذ', 'Inscrit': 'مسجل', 'Pré-inscrit': 'مسجل مبدئيا', 'Radié': 'مشطب عليه', 'Diplômé': 'حاصل على الشهادة', 'Téléphone partagé avec': 'هاتف مشترك مع',
};

const RELATION = { pere: 'Père', mere: 'Mère', tuteur: 'Tuteur', parent: 'Parent' };
const PSTATUS = { actif: ['Actif', 'ok'], sans: ['Sans élève', 'warn'], inactif: ['Inactif', 'mut'] };
const SSTATUS = { inscrit: 'Inscrit', preinscrit: 'Pré-inscrit', radie: 'Radié', diplome: 'Diplômé' };
const INVOICE = { payee: ['Payée', 'ok'], impayee: ['Impayée', 'bad'], partielle: ['Partielle', 'warn'], a_payer: ['À payer', 'mut'] };
const COLUMNS = [['cin', 'CIN'], ['phone', 'Téléphone'], ['email', 'E-mail'], ['job', 'Profession'], ['children', 'Enfants associés'], ['status', 'Statut'], ['address', 'Adresse']];
const DEFAULT_COLUMNS = ['cin', 'phone', 'children', 'status'];
const SIZES = [25, 50, 100];
const TABS = [['infos', 'Informations'], ['enfants', 'Enfants'], ['finances', 'Factures et paiements'], ['documents', 'Documents'], ['historique', 'Historique']];
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
const norm = (value) => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const normCin = (value) => String(value ?? '').replace(/[\s.-]/g, '').toUpperCase();
const normPhone = (value) => { const digits = String(value ?? '').replace(/\D/g, ''); return digits.length >= 9 ? digits.slice(-9) : digits; };
const fullName = (p) => `${p.last_name} ${p.first_name}`;

/* caches partagés pendant la session (rechargés après 2 minutes) */
let studentsCache = null;
let linksCache = null;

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

export async function renderParents(root, arg, ctx) {
  const { h, api, can, user, fdate, pill, toast, money, lang } = ctx;
  const tr = (value) => (lang() === 'ar' && AR[value]) || value;
  const rtl = () => lang() === 'ar';
  const canWrite = can('admin', 'directeur', 'secretaire');
  await ensureStyles(h);

  const loading = h('div', { class: 'st-empty' }, tr('Chargement…'));
  root.append(loading);
  let parents;
  try { parents = await api('/parents?limit=5000'); } catch (error) { loading.replaceWith(h('div', { class: 'err', role: 'alert' }, error.message)); return; }
  loading.remove();

  /* ---------- données : élèves et liens parent → élèves ---------- */
  const fresh = (cache) => cache && Date.now() - cache.at < 120000;
  const getStudents = () => {
    if (!fresh(studentsCache)) {
      const entry = { at: Date.now() };
      entry.promise = api('/students?limit=5000').then((list) => { list.forEach((s) => { s._n = norm(`${s.last_name} ${s.first_name} ${s.massar || ''}`); }); return list; });
      entry.promise.catch(() => { if (studentsCache === entry) studentsCache = null; });
      studentsCache = entry;
    }
    return studentsCache.promise;
  };
  /** Aucune API ne liste les enfants d'un parent : on lit la fiche (/students/:id/full) de chaque élève, 8 à la fois. */
  const ensureLinks = () => {
    if (!fresh(linksCache)) {
      const st = { at: Date.now(), map: new Map(), byId: new Map(), students: [], done: 0, ready: false, progress: null };
      st.promise = (async () => {
        st.students = await getStudents();
        st.students.forEach((s) => st.byId.set(s.id, s));
        let next = 0;
        const worker = async () => {
          while (next < st.students.length) {
            const s = st.students[next++];
            try {
              const full = await api(`/students/${s.id}/full`);
              for (const p of full.parents || []) {
                if (!st.map.has(p.id)) st.map.set(p.id, []);
                st.map.get(p.id).push({ student: s, relation: p.relation });
              }
            } catch { /* fiche inaccessible : ignorée */ }
            st.done++;
            if (st.done % 10 === 0) st.progress?.();
          }
        };
        await Promise.all(Array.from({ length: 8 }, worker));
        st.ready = true;
        st.at = Date.now();
        return st;
      })();
      st.promise.catch(() => { if (linksCache === st) linksCache = null; });
      linksCache = st;
    }
    return linksCache.promise;
  };
  const kidsOf = (id) => (linksCache?.map.get(id) || []);
  const linksReady = () => !!linksCache?.ready;
  const setKids = (id, wanted) => {
    if (!linksCache) return;
    linksCache.map.set(id, wanted.map((w) => ({ student: linksCache.byId.get(w.student_id), relation: w.relation })).filter((x) => x.student));
  };
  const statusOf = (id) => {
    if (!linksReady()) return null;
    const kids = kidsOf(id);
    if (!kids.length) return 'sans';
    return kids.some((k) => ['inscrit', 'preinscrit'].includes(k.student.status)) ? 'actif' : 'inactif';
  };
  let phoneCounts = new Map();
  let cinOwners = new Map();
  const derive = () => {
    phoneCounts = new Map(); cinOwners = new Map();
    for (const p of parents) {
      const phone = normPhone(p.phone);
      if (phone) phoneCounts.set(phone, (phoneCounts.get(phone) || 0) + 1);
      const cin = normCin(p.cin);
      if (cin) cinOwners.set(cin, p);
    }
  };
  derive();
  const phoneShared = (p) => { const n = normPhone(p.phone); return !!n && phoneCounts.get(n) > 1; };
  const phoneTwins = (p) => parents.filter((x) => x.id !== p.id && normPhone(x.phone) && normPhone(x.phone) === normPhone(p.phone));

  /* ---------- outils d'interface ---------- */
  const initials = (p) => ((p.last_name || '?')[0] + (p.first_name || '')[0]).toUpperCase();
  const avatar = (p, big) => h('span', { class: 'st-avatar' + (big ? ' lg' : ''), 'aria-hidden': 'true' }, initials(p));
  const alertBox = (message, extra) => h('div', { class: 'st-alert', role: 'alert' }, icon('CircleAlert'), h('div', { class: 'st-alert-text' }, message, extra || ''));
  const iconButton = (name, label, onclick) => h('button', { class: 'icon-button', type: 'button', 'aria-label': label, title: label, onclick }, icon(name));
  const uiButton = (name, label, onclick, cls = '') => h('button', { class: 'ui-button ' + cls, type: 'button', onclick }, name ? icon(name) : '', h('span', {}, label));
  const rows = (pairs) => h('dl', { class: 'data-rows' }, ...pairs.map(([k, v]) => h('div', {}, h('dt', {}, tr(k)), h('dd', {}, v == null || v === '' ? '—' : v))));
  const statusPill = (id) => { const key = statusOf(id); if (!key) return h('span', { class: 'st-muted' }, '…'); const [label, kind] = PSTATUS[key]; return pill(tr(label), kind); };
  const countLabel = (n, one, many) => `${n} ${tr(n > 1 ? many : one)}`;
  let uid = 0;
  function field(label, input, { required, full } = {}) {
    const id = 'pf' + (++uid);
    input.id = id;
    const error = h('span', { class: 'st-fe', id: id + 'e', hidden: true });
    input.setAttribute('aria-describedby', id + 'e');
    if (required) input.setAttribute('aria-required', 'true');
    const wrap = h('div', { class: full ? 'full' : '' }, h('label', { for: id }, tr(label), required ? h('i', {}, ' *') : ''), input, error);
    return { wrap, input, fail(message) { error.hidden = !message; error.textContent = message || ''; input.setAttribute('aria-invalid', message ? 'true' : 'false'); } };
  }
  const textInput = (extra = {}) => h('input', { type: 'text', autocomplete: 'off', ...extra });

  /* ---------- menus flottants ---------- */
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

  /* ---------- boîte de dialogue d'action ---------- */
  function actionDialog({ title, message, nodes = [], confirmLabel, danger, run, done, trigger }) {
    const feedback = h('div');
    const buttons = h('div', { class: 'foot' });
    const body = h('div', { class: 'st-confirm' }, message ? h('p', {}, message) : '', ...nodes, feedback, buttons);
    const ok = h('button', { class: 'ui-button ' + (danger ? 'danger' : 'primary'), type: 'button' }, h('span', {}, confirmLabel));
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
    return box;
  }

  /* ---------- sélecteur d'élèves (recherche nom / Massar, sélection multiple, lien de parenté) ---------- */
  function relationSelect(value) {
    const select = h('select', { 'aria-label': tr('Lien de parenté') });
    const keys = ['pere', 'mere', 'tuteur'];
    if (value && !keys.includes(value)) keys.push(value);
    for (const key of keys) select.append(h('option', { value: key }, tr(RELATION[key] || key)));
    select.value = value || 'pere';
    return select;
  }
  function picker(students, initial) {
    const byId = new Map(students.map((s) => [s.id, s]));
    const selected = new Map(initial.filter((i) => byId.has(i.student_id)).map((i) => [i.student_id, i.relation]));
    const selectedBox = h('div');
    const results = h('div', { class: 'st-pick-list' });
    const search = h('input', { type: 'search', placeholder: tr('Rechercher par nom ou code Massar'), 'aria-label': tr('Rechercher par nom ou code Massar') });
    const label = (s) => h('span', {}, h('b', {}, fullName(s)), h('small', {}, [s.massar, tr(SSTATUS[s.status] || s.status)].filter(Boolean).join(' · ')));
    const drawSelected = () => {
      selectedBox.replaceChildren(h('div', { class: 'st-sub' }, `${tr('Élèves associés')} (${selected.size})`),
        ...(selected.size ? [...selected].map(([id, relation]) => {
          const s = byId.get(id);
          const select = relationSelect(relation);
          select.addEventListener('change', () => selected.set(id, select.value));
          return h('div', { class: 'st-link-row' }, label(s), h('div', { class: 'st-actions' }, select, iconButton('X', `${tr('Retirer')} ${fullName(s)}`, () => { selected.delete(id); drawSelected(); drawResults(); })));
        }) : [h('p', { class: 'st-muted' }, tr('Aucun élève associé'))]));
    };
    const drawResults = () => {
      const tokens = norm(search.value).split(/\s+/).filter(Boolean);
      const found = students.filter((s) => !selected.has(s.id) && s.status !== 'radie' && tokens.every((token) => s._n.includes(token))).slice(0, 40);
      results.replaceChildren(...(found.length ? found.map((s) => {
        const box = h('input', { type: 'checkbox', 'aria-label': fullName(s) });
        box.addEventListener('change', () => { selected.set(s.id, 'pere'); drawSelected(); drawResults(); });
        return h('label', { class: 'st-pick-row' }, box, label(s));
      }) : [h('p', { class: 'st-muted' }, tr('Aucun résultat'))]));
    };
    search.addEventListener('input', drawResults);
    drawSelected(); drawResults();
    return { node: h('div', { class: 'st-pick' }, selectedBox, h('div', { class: 'st-sub' }, tr('Élèves à associer')), search, results),
      value: () => [...selected].map(([student_id, relation]) => ({ student_id, relation })) };
  }
  /** Applique la différence entre les liens initiaux et souhaités (API existantes : POST / DELETE /students/:id/parents). */
  async function syncLinks(parentId, initial, wanted) {
    const before = new Map(initial.map((i) => [i.student_id, i.relation]));
    const after = new Map(wanted.map((w) => [w.student_id, w.relation]));
    for (const [sid, relation] of after) {
      if (before.get(sid) !== relation) await api(`/students/${sid}/parents`, { method: 'POST', body: { parent_id: parentId, relation } });
    }
    for (const sid of before.keys()) if (!after.has(sid)) await api(`/students/${sid}/parents/${parentId}`, { method: 'DELETE' });
    setKids(parentId, wanted);
  }
  const currentLinks = (id) => kidsOf(id).map((k) => ({ student_id: k.student.id, relation: k.relation }));

  async function openLinks(parent, after, trigger) {
    let students;
    try { await ensureLinks(); students = await getStudents(); } catch (error) { toast(error.message, true); return; }
    const initial = currentLinks(parent.id);
    const pick = picker(students, initial);
    actionDialog({ title: `${tr('Associer ou dissocier un élève')} · ${fullName(parent)}`, nodes: [pick.node], confirmLabel: tr('Valider'), trigger,
      run: () => syncLinks(parent.id, initial, pick.value()), done: async () => { toast(tr('Liens mis à jour')); await after?.(); } });
  }

  /* ---------- formulaire Ajouter / Modifier (panneau latéral) ---------- */
  function openForm(parent, after) {
    const editing = !!parent;
    const cur = parent || {};
    const f = {
      last_name: field('Nom', textInput(), { required: true }),
      first_name: field('Prénom', textInput(), { required: true }),
      cin: field('CIN', textInput({ placeholder: 'ex. AB123456' })),
      phone: field('Téléphone', textInput({ type: 'tel', inputmode: 'tel', dir: 'ltr', class: 'st-bidi' })),
      email: field('E-mail', textInput({ type: 'email', dir: 'ltr', class: 'st-bidi' })),
      job: field('Profession', textInput()),
      address: field('Adresse', textInput(), { full: true }),
    };
    for (const [key, item] of Object.entries(f)) item.input.value = cur[key] ?? '';
    let savedId = cur.id;
    const read = (key) => { const v = f[key].input.value.trim(); return v === '' ? null : v; };
    const phoneWarn = h('span', { class: 'st-fw', hidden: true });
    f.phone.wrap.append(phoneWarn);
    const checkPhone = () => {
      const twins = read('phone') ? phoneTwins({ id: savedId ?? -1, phone: read('phone') }) : [];
      phoneWarn.hidden = !twins.length;
      phoneWarn.textContent = twins.length ? `${tr('Ce numéro est déjà utilisé par')} ${twins.slice(0, 2).map(fullName).join(', ')}${twins.length > 2 ? '…' : ''}` : '';
    };
    f.phone.input.addEventListener('input', checkPhone);
    checkPhone();
    const validate = () => {
      const errors = {};
      for (const key of ['last_name', 'first_name']) if (!read(key)) errors[key] = tr('Champ requis');
      const cin = normCin(read('cin'));
      if (cin) {
        const owner = cinOwners.get(cin);
        if (owner && owner.id !== savedId) errors.cin = `${tr('CIN déjà utilisé par')} ${fullName(owner)}`;
        else if (cin !== normCin(cur.cin) && !/^[A-Z]{1,2}\d{3,8}$/.test(cin)) errors.cin = tr('Format de CIN invalide');
      }
      if (read('phone') && !/^\+?[0-9 .()-]{6,20}$/.test(read('phone'))) errors.phone = tr('Téléphone invalide');
      if (read('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(read('email'))) errors.email = tr('E-mail invalide');
      return errors;
    };
    for (const [key, item] of Object.entries(f)) item.input.addEventListener('input', () => { if (item.input.getAttribute('aria-invalid') === 'true') item.fail(validate()[key]); });

    const feedback = h('div');
    const childrenSlot = h('div', {}, h('p', { class: 'st-muted' }, tr('Chargement des élèves associés…')));
    let pick = null;
    let initial = [];
    const submit = h('button', { class: 'ui-button primary', type: 'submit', disabled: true }, h('span', {}, editing ? tr('Enregistrer') : tr('Créer le parent')));
    (async () => {
      try {
        const students = await getStudents();
        if (editing) await ensureLinks();
        initial = editing ? currentLinks(cur.id) : [];
        pick = picker(students, initial);
        childrenSlot.replaceChildren(pick.node);
        submit.disabled = false;
      } catch (error) { childrenSlot.replaceChildren(alertBox(error.message)); }
    })();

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
        if (savedId) await api(`/parents/${savedId}`, { method: 'PUT', body });
        else { savedId = (await api('/parents', { method: 'POST', body })).id; parents.push({ ...body, id: savedId }); }
        const id = savedId;
        const saved = { ...cur, ...body, id };
        const at = parents.findIndex((p) => p.id === id);
        if (at >= 0) parents[at] = saved; else parents.push(saved);
        derive();
        if (pick) await syncLinks(id, initial, pick.value());
        box.close();
        toast(editing ? tr('Modifications enregistrées') : tr('Parent créé'));
        await after?.(saved);
      } catch (error) { submit.disabled = false; feedback.replaceChildren(alertBox(error.message)); }
    };
    const section = (iconName, title, ...items) => h('section', { class: 'st-section' }, h('h3', {}, icon(iconName), tr(title)), h('div', { class: 'st-grid' }, ...items.map((x) => x.wrap)));
    const form = h('form', { class: 'st-form', novalidate: true, onsubmit: (event) => { event.preventDefault(); send(); } }, feedback,
      h('div', { class: 'st-form-body' }, section('ContactRound', 'Identité', f.last_name, f.first_name, f.cin),
        section('Mail', 'Coordonnées', f.phone, f.email, f.job, f.address),
        h('section', { class: 'st-section' }, h('h3', {}, icon('GraduationCap'), tr('Élèves associés')), childrenSlot)),
      h('div', { class: 'st-form-foot' }, h('button', { class: 'ui-button', type: 'button', onclick: () => box.close() }, h('span', {}, tr('Annuler'))), submit));
    const box = dialog(h, editing ? `${tr('Modifier le parent')} · ${fullName(cur)}` : tr('Nouveau parent'), form);
    box.classList.add('st-drawer');
    f.last_name.input.focus();
  }

  /* ---------- actions ---------- */
  const go = (id, tab) => { location.hash = '#parents/' + id + (tab ? '/' + tab : ''); };
  function confirmDelete(parent, trigger, after) {
    actionDialog({ title: tr('Supprimer le parent'), trigger, confirmLabel: tr('Supprimer définitivement'), danger: true,
      message: `${fullName(parent)} ${tr('sera supprimé définitivement. Cette action est irréversible.')}`,
      run: async () => {
        await ensureLinks();
        if (kidsOf(parent.id).length) throw new Error(tr('Dissociez d’abord les élèves associés avant de supprimer ce parent.'));
        await api(`/parents/${parent.id}`, { method: 'DELETE' });
        parents = parents.filter((p) => p.id !== parent.id);
        linksCache?.map.delete(parent.id);
        derive();
      }, done: () => { toast(tr('Parent supprimé')); after?.(); } });
  }
  function menuItems(parent, trigger, ctxMenu) {
    const items = [];
    if (!ctxMenu.inDossier) items.push({ icon: 'Eye', label: tr('Consulter le dossier'), run: () => go(parent.id) });
    if (canWrite) {
      items.push({ icon: 'Pencil', label: tr('Modifier'), run: () => openForm(parent, ctxMenu.after) });
      items.push({ icon: 'UserPlus', label: tr('Associer ou dissocier un élève'), run: () => openLinks(parent, ctxMenu.after, trigger) });
    }
    items.push({ icon: 'Wallet', label: tr('Consulter les paiements'), run: () => (ctxMenu.goTab ? ctxMenu.goTab('finances') : go(parent.id, 'finances')) });
    if (canWrite) {
      items.push('-');
      items.push({ icon: 'Archive', label: tr('Archiver'), disabled: true, title: tr('Archivage indisponible : une colonne d’archivage doit d’abord être ajoutée à la base.'), run: () => {} });
      items.push({ icon: 'Trash2', label: tr('Supprimer'), danger: true, run: () => confirmDelete(parent, trigger, ctxMenu.afterDelete) });
    }
    return items;
  }

  /* ---------- import CSV ---------- */
  const IMPORT_ALIASES = {
    last_name: ['nom', 'nom de famille', 'last name'], first_name: ['prenom', 'first name'], cin: ['cin', 'cni', 'carte nationale'],
    phone: ['telephone', 'tel', 'gsm', 'mobile', 'phone'], email: ['email', 'e mail', 'mail', 'courriel'], job: ['profession', 'metier', 'job'], address: ['adresse', 'address'],
  };
  const IMPORT_HEADERS = ['Nom', 'Prénom', 'CIN', 'Téléphone', 'E-mail', 'Profession', 'Adresse'];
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
  function openImport(after) {
    const file = h('input', { type: 'file', accept: '.csv,.txt', 'aria-label': tr('Fichier CSV') });
    const encoding = h('select', { 'aria-label': tr('Encodage') }, h('option', { value: 'utf-8' }, 'UTF-8'), h('option', { value: 'windows-1252' }, 'Windows-1252'));
    const out = h('div');
    const status = h('p', { class: 'st-muted', role: 'status' });
    let ready = [];
    const importButton = h('button', { class: 'ui-button primary', type: 'button', disabled: true }, icon('Upload'), h('span', {}, tr('Importer')));
    const analyse = (textValue) => {
      const table = parseCsv(textValue);
      if (table.length < 2) throw new Error(tr('Fichier vide.'));
      if (table.length > 2001) throw new Error(tr('Maximum 2000 lignes.'));
      const index = {};
      table[0].forEach((head, i) => { const n = norm(head).replace(/[^a-z0-9]+/g, ' ').trim(); for (const [key, aliases] of Object.entries(IMPORT_ALIASES)) if (index[key] === undefined && aliases.includes(n)) index[key] = i; });
      if (index.last_name === undefined || index.first_name === undefined) throw new Error(tr('Colonnes Nom et Prénom introuvables.'));
      const seenCin = new Set(), seenPhone = new Map(parents.filter((p) => normPhone(p.phone)).map((p) => [normPhone(p.phone), true]));
      return table.slice(1).map((cells, i) => {
        const get = (key) => (index[key] === undefined ? '' : String(cells[index[key]] ?? '').trim());
        const rec = { last_name: get('last_name'), first_name: get('first_name'), cin: normCin(get('cin')) || null, phone: get('phone') || null, email: get('email') || null, job: get('job') || null, address: get('address') || null };
        let state = ['Nouveau', 'ok'];
        if (!rec.last_name || !rec.first_name) state = [tr('Erreur') + ' : ' + tr('Champ requis'), 'bad'];
        else if (rec.cin && (cinOwners.has(rec.cin) || seenCin.has(rec.cin))) state = ['Doublon de CIN (ignoré)', 'bad'];
        else if (rec.cin && !/^[A-Z]{1,2}\d{3,8}$/.test(rec.cin)) state = [tr('Erreur') + ' : ' + tr('Format de CIN invalide'), 'bad'];
        else if (rec.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email)) state = [tr('Erreur') + ' : ' + tr('E-mail invalide'), 'bad'];
        else if (rec.phone && !/^\+?[0-9 .()-]{6,20}$/.test(rec.phone)) state = [tr('Erreur') + ' : ' + tr('Téléphone invalide'), 'bad'];
        else if (rec.phone && seenPhone.has(normPhone(rec.phone))) state = ['Téléphone déjà utilisé', 'warn'];
        const importable = state[1] !== 'bad';
        if (importable && rec.cin) seenCin.add(rec.cin);
        if (importable && rec.phone) seenPhone.set(normPhone(rec.phone), true);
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
          const counts = { ok: ready.length, bad: list.length - ready.length, warn: list.filter((x) => x.state[1] === 'warn').length };
          out.replaceChildren(h('p', { class: 'st-muted' }, `${list.length} ${tr('Ligne')} · ${tr('Nouveau')} : ${ready.length} · ${tr('Erreur')} : ${counts.bad} · ${tr('Téléphone déjà utilisé')} : ${counts.warn}`),
            h('div', { class: 'st-table-wrap', style: 'max-height:40dvh' }, h('table', { class: 'st-mini' },
              h('thead', {}, h('tr', {}, ...['Ligne', 'Nom et prénom', 'CIN', 'Téléphone', 'Statut'].map((c) => h('th', {}, tr(c))))),
              h('tbody', {}, ...list.slice(0, 200).map((x) => h('tr', {}, h('td', {}, x.line), h('td', {}, `${x.rec.last_name} ${x.rec.first_name}`), h('td', {}, x.rec.cin || '—'), h('td', {}, x.rec.phone || '—'), h('td', {}, pill(tr(x.state[0]), x.state[1]))))))));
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
          const { id } = await api('/parents', { method: 'POST', body: item.rec });
          parents.push({ ...item.rec, id });
          created++;
        }
        derive();
        box.close();
        toast(`${created} ${tr('parents')}`);
        after?.();
      } catch (error) {
        parents = await api('/parents?limit=5000').catch(() => parents); derive();
        out.replaceChildren(alertBox(`${error.message} (${created}/${ready.length})`));
        after?.();
      }
    });
    const body = h('div', { class: 'st-pad' },
      h('div', { class: 'st-actions' }, file, encoding, uiButton('FileDown', tr('Télécharger le modèle'), () => downloadFile('modele-parents.csv', '﻿' + IMPORT_HEADERS.join(';') + '\r\n', 'text/csv;charset=utf-8'), 'sm')),
      h('div', { style: 'margin-top:12px' }, out, status),
      h('div', { class: 'st-form-foot', style: 'margin:12px -16px -14px' }, importButton));
    const box = dialog(h, tr('Importer des parents'), body);
    box.classList.add('st-wide');
  }

  /* ================= PAGE LISTE ================= */
  async function listPage() {
    const state = { q: '', status: '', kids: '', data: '', sort: 'name', dir: 1, page: 1,
      size: preferences(user, 'parents-size', 25), cols: new Set(preferences(user, 'parents-cols', DEFAULT_COLUMNS)) };
    if (!SIZES.includes(state.size)) state.size = 25;
    let filtered = [];

    const search = h('input', { type: 'search', placeholder: tr('Rechercher par nom, CIN, téléphone ou e-mail'), 'aria-label': tr('Rechercher par nom, CIN, téléphone ou e-mail') });
    const selects = { status: h('select', { 'aria-label': tr('Statut') }), kids: h('select', { 'aria-label': tr('Enfants associés') }), data: h('select', { 'aria-label': tr('Toutes les données') }) };
    const fillOptions = (select, list) => select.replaceChildren(...list.map(([value, label]) => h('option', { value }, tr(label))));
    fillOptions(selects.status, [['', 'Tous les statuts'], ['actif', 'Actif'], ['sans', 'Sans élève'], ['inactif', 'Inactif']]);
    fillOptions(selects.kids, [['', 'Tous les enfants'], ['0', 'Aucun enfant'], ['1', '1 enfant'], ['2+', '2 enfants ou plus']]);
    fillOptions(selects.data, [['', 'Toutes les données'], ['cin', 'CIN manquant'], ['phone', 'Téléphone manquant'], ['shared', 'Téléphone partagé'], ['email', 'E-mail manquant']]);
    const reset = uiButton('X', tr('Réinitialiser'), () => {
      Object.assign(state, { q: '', status: '', kids: '', data: '', page: 1 });
      search.value = '';
      Object.entries(selects).forEach(([key, select]) => { select.value = state[key]; });
      draw();
    }, 'sm');
    reset.hidden = true;
    Object.entries(selects).forEach(([key, select]) => select.addEventListener('change', () => { state[key] = select.value; state.page = 1; draw(); }));
    let timer;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = search.value; state.page = 1; draw(); }, 150); });

    const sorters = {
      name: (a, b) => collator.compare(a.last_name, b.last_name) || collator.compare(a.first_name, b.first_name),
      cin: (a, b) => collator.compare(a.cin || '￿', b.cin || '￿'),
      phone: (a, b) => collator.compare(a.phone || '￿', b.phone || '￿'),
      email: (a, b) => collator.compare(a.email || '￿', b.email || '￿'),
      job: (a, b) => collator.compare(a.job || '￿', b.job || '￿'),
      address: (a, b) => collator.compare(a.address || '￿', b.address || '￿'),
      children: (a, b) => kidsOf(a.id).length - kidsOf(b.id).length,
      status: (a, b) => collator.compare(statusOf(a.id) || '', statusOf(b.id) || ''),
    };
    const kidsCell = (p) => {
      if (!linksReady()) return h('td', {}, h('span', { class: 'st-muted' }, '…'));
      const kids = kidsOf(p.id);
      if (!kids.length) return h('td', {}, h('span', { class: 'st-muted' }, '—'));
      return h('td', { title: kids.map((k) => fullName(k.student)).join('\n') }, h('b', {}, String(kids.length)), ' ', h('span', { class: 'st-muted' }, kids.slice(0, 2).map((k) => k.student.first_name).join(', ') + (kids.length > 2 ? '…' : '')));
    };
    const cellOf = {
      cin: (p) => h('td', { dir: 'ltr', class: 'st-bidi' }, p.cin || '—'),
      phone: (p) => h('td', { dir: 'ltr', class: 'st-bidi' }, p.phone || '—', phoneShared(p) ? h('span', { class: 'st-shared', title: `${tr('Téléphone partagé avec')} ${phoneTwins(p).map(fullName).join(', ')}` }, icon('CircleAlert')) : ''),
      email: (p) => h('td', {}, p.email || '—'),
      job: (p) => h('td', {}, p.job || '—'),
      children: kidsCell,
      status: (p) => h('td', {}, statusPill(p.id)),
      address: (p) => h('td', {}, p.address || '—'),
    };
    const applyFilters = () => {
      const tokens = norm(state.q).split(/\s+/).filter(Boolean);
      filtered = parents.filter((p) => {
        if (state.status && statusOf(p.id) !== state.status) return false;
        if (state.kids) { const n = kidsOf(p.id).length; if (state.kids === '0' ? n !== 0 : state.kids === '1' ? n !== 1 : n < 2) return false; }
        if (state.data === 'cin' && p.cin) return false;
        if (state.data === 'phone' && p.phone) return false;
        if (state.data === 'email' && p.email) return false;
        if (state.data === 'shared' && !phoneShared(p)) return false;
        if (!tokens.length) return true;
        const hay = norm([p.last_name, p.first_name, p.first_name, p.last_name, p.cin, p.phone, p.email].join(' ')) + ' ' + normPhone(p.phone);
        return tokens.every((token) => hay.includes(token));
      });
      const compare = sorters[state.sort] || sorters.name;
      filtered.sort((a, b) => compare(a, b) * state.dir || sorters.name(a, b));
    };

    const metrics = h('div', { class: 'dashboard-metrics st-metrics' });
    const tableBox = h('div', { class: 'st-table-wrap' });
    const foot = h('div', { class: 'st-foot' });
    const progress = h('span', { class: 'st-muted', role: 'status' });
    const metric = (iconName, label, value) => h('div', { class: 'metric' }, h('div', { class: 'metric-label' }, icon(iconName), tr(label)), h('strong', {}, String(value)));

    function draw() {
      derive();
      applyFilters();
      const ready = linksReady();
      const linked = ready ? new Set([...linksCache.map.values()].flat().map((k) => k.student.id)).size : '…';
      const orphans = ready ? parents.filter((p) => !kidsOf(p.id).length).length : '…';
      metrics.replaceChildren(metric('ContactRound', 'Parents', parents.length), metric('GraduationCap', 'Élèves associés', linked), metric('UsersRound', 'Parents sans élève', orphans));
      const pages = Math.max(1, Math.ceil(filtered.length / state.size));
      state.page = Math.min(state.page, pages);
      const from = (state.page - 1) * state.size;
      const slice = filtered.slice(from, from + state.size);
      reset.hidden = !(state.q || state.status || state.kids || state.data);
      if (!filtered.length) {
        tableBox.replaceChildren(h('div', { class: 'st-empty' }, icon('Search'), h('b', {}, tr(parents.length ? 'Aucun parent trouvé' : 'Aucun parent enregistré')),
          parents.length ? tr('Modifiez la recherche ou les filtres.') : (canWrite ? uiButton('Plus', tr('Nouveau parent'), () => openForm(null, () => draw()), 'primary') : '')));
        foot.replaceChildren(progress);
        return;
      }
      const head = (key, label) => {
        const active = state.sort === key;
        return h('th', { 'aria-sort': active ? (state.dir === 1 ? 'ascending' : 'descending') : 'none' },
          h('button', { class: 'st-sort', type: 'button', 'aria-pressed': String(active), onclick: () => { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = 1; } draw(); } },
            tr(label), icon(active ? (state.dir === 1 ? 'ChevronUp' : 'ChevronDown') : 'ChevronsUpDown')));
      };
      const visible = COLUMNS.filter(([key]) => state.cols.has(key));
      tableBox.replaceChildren(h('table', { class: 'st-table' },
        h('thead', {}, h('tr', {}, head('name', 'Nom et prénom'), ...visible.map(([key, label]) => head(key, label)), h('th', { class: 'right' }, h('span', { class: 'st-muted' }, tr('Actions'))))),
        h('tbody', {}, ...slice.map((p) => {
          const more = h('button', { class: 'icon-button', type: 'button', 'aria-haspopup': 'menu', 'aria-label': `${tr('Plus d’actions')} · ${fullName(p)}`, title: tr('Plus d’actions') }, icon('Ellipsis'));
          more.addEventListener('click', () => openMenu(more, menuItems(p, more, { after: () => draw(), afterDelete: () => draw() })));
          return h('tr', {}, h('td', {}, h('div', { class: 'st-person' }, avatar(p), h('div', { style: 'min-width:0' }, h('button', { class: 'link', type: 'button', onclick: () => go(p.id) }, fullName(p)), p.job ? h('small', {}, p.job) : ''))),
            ...visible.map(([key]) => cellOf[key](p)),
            h('td', {}, h('div', { class: 'st-row-actions' }, uiButton('Eye', tr('Dossier'), () => go(p.id), 'sm'), more)));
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
      size.addEventListener('change', () => { state.size = Number(size.value); state.page = 1; savePreference(user, 'parents-size', state.size); draw(); });
      foot.replaceChildren(h('span', {}, `${from + 1}–${from + slice.length} ${tr('sur')} ${filtered.length}`, ' ', progress), h('div', { class: 'st-actions' }, size, pager));
    }

    function exportCsv() {
      applyFilters();
      const header = ['Nom', 'Prénom', 'CIN', 'Téléphone', 'E-mail', 'Profession', 'Adresse', 'Enfants associés', 'Nombre d’enfants', 'Statut'];
      const lines = [header, ...filtered.map((p) => [p.last_name, p.first_name, p.cin, p.phone, p.email, p.job, p.address, kidsOf(p.id).map((k) => fullName(k.student)).join(' | '), linksReady() ? kidsOf(p.id).length : '', statusOf(p.id) ? PSTATUS[statusOf(p.id)][0] : ''])];
      downloadFile(`parents-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + lines.map((row) => row.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
    }
    const columnsButton = uiButton('Columns3', tr('Colonnes'), () => {
      openPopover(columnsButton, h('div', { class: 'st-menu st-colmenu', role: 'group', 'aria-label': tr('Colonnes') }, ...COLUMNS.map(([key, label]) => {
        const box = h('input', { type: 'checkbox', checked: state.cols.has(key) ? true : null });
        box.addEventListener('change', () => { if (box.checked) state.cols.add(key); else state.cols.delete(key); savePreference(user, 'parents-cols', [...state.cols]); draw(); });
        return h('label', {}, box, tr(label));
      })));
    });
    columnsButton.setAttribute('aria-haspopup', 'true');

    root.append(
      h('div', { class: 'st-head' }, h('div', {}, h('h1', {}, tr('Parents'))),
        h('div', { class: 'st-actions' },
          canWrite ? uiButton('Upload', tr('Importer'), () => openImport(() => draw())) : '',
          uiButton('Download', tr('Exporter'), exportCsv),
          canWrite ? uiButton('Plus', tr('Nouveau parent'), () => openForm(null, () => draw()), 'primary') : '')),
      metrics,
      h('div', { class: 'st-panel' },
        h('div', { class: 'st-filters', role: 'search' }, h('div', { class: 'st-search' }, icon('Search'), search), selects.status, selects.kids, selects.data, reset, h('span', { class: 'st-spacer' }), columnsButton),
        tableBox, foot));
    draw();
    const st = (ensureLinks(), linksCache);
    st.progress = () => { if (!root.isConnected) return; progress.textContent = `${tr('Chargement des élèves associés…')} ${st.done}/${st.students.length}`; };
    st.promise.then(() => { progress.textContent = ''; if (root.isConnected) draw(); }).catch((error) => { progress.textContent = error.message; });
  }

  /* ================= PAGE DOSSIER ================= */
  async function dossierPage(id) {
    const back = h('a', { class: 'ui-link', href: '#parents', style: 'margin-bottom:10px' }, icon('ChevronLeft'), tr('Retour aux parents'));
    let parent = parents.find((p) => p.id === id);
    if (!parent) { root.append(back, alertBox(tr('Parent introuvable'))); return; }
    const head = h('div', { class: 'st-dossier-head' });
    const list = h('div', { class: 'st-tabs', role: 'tablist' });
    const panel = h('div', { class: 'st-tabpanel', role: 'tabpanel' });
    const buttons = new Map();
    const cache = new Map();
    let current = 'infos';

    const waitLinks = async () => {
      if (linksReady()) return;
      const st = (ensureLinks(), linksCache);
      st.progress = () => { if (!linksReady()) panel.replaceChildren(h('p', { class: 'st-muted', role: 'status' }, `${tr('Chargement des élèves associés…')} ${st.done}/${st.students.length}`)); };
      st.progress();
      await st.promise;
    };
    const drawHead = () => {
      const more = iconButton('Ellipsis', tr('Plus d’actions'), () => openMenu(more, menuItems(parent, more, { inDossier: true, after: refresh, goTab: (key) => show(key), afterDelete: () => { location.hash = '#parents'; } })));
      head.replaceChildren(avatar(parent, true), h('div', { class: 'who' }, h('h2', {}, fullName(parent)),
        h('div', { class: 'meta' }, parent.cin ? h('span', { dir: 'ltr' }, parent.cin) : '', parent.phone ? h('span', { dir: 'ltr' }, parent.phone) : '', parent.email ? h('span', {}, parent.email) : '', statusPill(parent.id))),
        canWrite ? uiButton('Pencil', tr('Modifier'), () => openForm(parent, refresh)) : '',
        canWrite ? uiButton('UserPlus', tr('Associer ou dissocier un élève'), () => openLinks(parent, refresh)) : '', more);
    };
    async function refresh() {
      try { const latest = await api(`/parents/${id}`); parent = latest; const at = parents.findIndex((p) => p.id === id); if (at >= 0) parents[at] = latest; derive(); } catch { /* conservé */ }
      cache.clear(); drawHead(); show(current);
    }

    const childRow = (k) => h('div', { class: 'st-link-row' },
      h('div', { class: 'st-person' }, h('span', { class: 'st-avatar' }, (k.student.last_name[0] + (k.student.first_name[0] || '')).toUpperCase()),
        h('div', {}, h('a', { class: 'ui-link', href: '#students/' + encodeURIComponent(k.student.massar || k.student.last_name) }, fullName(k.student)),
          h('small', {}, [k.student.massar, tr(SSTATUS[k.student.status] || k.student.status)].filter(Boolean).join(' · ')))),
      pill(tr(RELATION[k.relation] || k.relation), 'mut'));

    const builders = {
      infos: async () => {
        await waitLinks();
        const kids = kidsOf(id);
        const twins = phoneTwins(parent);
        return h('div', { class: 'st-cols' },
          h('div', {}, rows([['Nom', parent.last_name], ['Prénom', parent.first_name], ['CIN', parent.cin ? h('span', { dir: 'ltr' }, parent.cin) : ''], ['Profession', parent.job]])),
          h('div', {}, rows([['Téléphone', parent.phone ? h('span', {}, h('span', { dir: 'ltr' }, parent.phone), twins.length ? h('span', { class: 'st-shared', title: twins.map(fullName).join(', ') }, icon('CircleAlert')) : '') : ''],
            ['E-mail', parent.email], ['Adresse', parent.address], ['Enfants associés', String(kids.length)], ['Statut', statusPill(id)]]),
          twins.length ? h('p', { class: 'st-fw' }, `${tr('Téléphone partagé avec')} ${twins.map(fullName).join(', ')}`) : ''));
      },
      enfants: async () => {
        await waitLinks();
        const kids = kidsOf(id);
        const wrap = h('div', {});
        if (canWrite) wrap.append(h('div', { class: 'st-actions', style: 'margin-bottom:8px' }, uiButton('UserPlus', tr('Associer ou dissocier un élève'), () => openLinks(parent, refresh), 'sm')));
        wrap.append(...(kids.length ? kids.map(childRow) : [h('p', { class: 'st-muted' }, tr('Aucun élève associé'))]));
        return wrap;
      },
      finances: async () => {
        await waitLinks();
        const kids = kidsOf(id);
        if (!kids.length) return h('p', { class: 'st-muted' }, tr('Aucun élève associé'));
        const all = (await Promise.all(kids.map(async (k) => (await api(`/invoices?student_id=${k.student.id}&limit=200`)).map((i) => ({ ...i, child: k.student }))))).flat();
        const sum = (key) => all.reduce((total, i) => total + (Number(i[key]) || 0), 0);
        const kpi = (label, value) => h('div', {}, h('span', {}, tr(label)), h('b', {}, money(value)));
        const wrap = h('div', {}, h('div', { class: 'st-kpis' }, kpi('Facturé', sum('due_total')), kpi('Payé', sum('paid')), kpi('Reste à payer', sum('balance'))));
        if (!all.length) { wrap.append(h('p', { class: 'st-muted' }, tr('Aucune facture'))); return wrap; }
        wrap.append(h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' },
          h('thead', {}, h('tr', {}, ...['Élève', 'Facture', 'Libellé', 'Échéance', 'Montant', 'Reste', 'Statut'].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...all.map((i) => { const [label, kind] = INVOICE[i.status] || [i.status, 'mut'];
            return h('tr', {}, h('td', {}, i.child.first_name), h('td', {}, i.number), h('td', {}, i.label), h('td', {}, fdate(i.due_date)), h('td', {}, money(i.due_total)), h('td', {}, money(i.balance)), h('td', {}, pill(tr(label), kind))); })))));
        const paid = all.filter((i) => i.paid > 0).slice(0, 40);
        const payments = (await Promise.all(paid.map(async (i) => (await api(`/invoices/${i.id}/payments`).catch(() => [])).map((x) => ({ ...x, number: i.number, child: i.child }))))).flat()
          .sort((a, b) => collator.compare(b.paid_on, a.paid_on));
        if (payments.length) {
          wrap.append(h('div', { class: 'st-sub' }, tr('Paiements enregistrés')), h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' },
            h('thead', {}, h('tr', {}, ...['Date', 'Élève', 'Facture', 'Montant', 'Mode', 'Reçu'].map((c) => h('th', {}, tr(c))))),
            h('tbody', {}, ...payments.map((x) => h('tr', {}, h('td', {}, fdate(x.paid_on)), h('td', {}, x.child.first_name), h('td', {}, x.number), h('td', {}, money(x.amount)), h('td', {}, x.method),
              h('td', {}, x.voided_at ? pill(tr('Annulé'), 'bad') : h('a', { class: 'ui-link', href: `/api/pdf/recu/${x.id}`, target: '_blank', rel: 'noopener' }, icon('FileText'), tr('Reçu')))))))));
        }
        return wrap;
      },
      documents: async () => {
        await waitLinks();
        const kids = kidsOf(id);
        const wrap = h('div', {}, h('p', { class: 'st-muted' }, tr('Les pièces propres au parent (CIN, justificatifs) ne sont pas encore prises en charge.')));
        if (!kids.length) return wrap;
        wrap.append(h('div', { class: 'st-sub' }, tr('Documents émis pour les élèves associés')));
        let docs = null;
        try { docs = await api('/documents'); } catch (error) { wrap.append(alertBox(error.message)); }
        if (docs) {
          const ids = new Set(kids.map((k) => k.student.id));
          const mine = docs.filter((d) => ids.has(d.student_id));
          wrap.append(mine.length ? h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' },
            h('thead', {}, h('tr', {}, ...['Date', 'Type', 'Élève', 'Numéro', 'Signé'].map((c) => h('th', {}, tr(c))))),
            h('tbody', {}, ...mine.map((d) => h('tr', {}, h('td', {}, fdate(d.issued_on)), h('td', {}, d.label || d.type), h('td', {}, d.first_name || ''), h('td', { dir: 'ltr' }, d.code), h('td', {}, pill(tr(d.signed ? 'Oui' : 'Non'), d.signed ? 'ok' : 'mut'))))))) : h('p', { class: 'st-muted' }, tr('Aucun document émis')));
        }
        wrap.append(h('div', { class: 'st-actions', style: 'margin-top:10px' }, ...kids.filter((k) => k.student.status === 'inscrit').map((k) => h('a', { class: 'ui-button sm', href: `/api/pdf/attestation/${k.student.id}`, target: '_blank', rel: 'noopener' }, icon('FileText'), h('span', {}, `${tr('Attestation de scolarité')} · ${k.student.first_name}`)))));
        return wrap;
      },
      historique: async () => {
        if (!can('admin', 'directeur')) return h('p', { class: 'st-muted' }, tr('Réservé à la direction.'));
        const entries = (await api('/audit')).filter((a) => a.entity === 'parents' && a.entity_id === id);
        if (!entries.length) return h('p', { class: 'st-muted' }, tr('Aucune opération enregistrée pour ce parent parmi les 300 dernières.'));
        const label = { create: 'Création', update: 'Modification', delete: 'Suppression' };
        return h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-mini' },
          h('thead', {}, h('tr', {}, ...['Date et heure', 'Utilisateur', 'Action'].map((c) => h('th', {}, tr(c))))),
          h('tbody', {}, ...entries.map((a) => h('tr', {}, h('td', {}, a.at), h('td', {}, a.user || '—'), h('td', {}, tr(label[a.action] || a.action)))))));
      },
    };
    async function show(key) {
      closePopover();
      current = key;
      for (const [k, b] of buttons) { b.setAttribute('aria-selected', String(k === key)); b.tabIndex = k === key ? 0 : -1; }
      panel.setAttribute('aria-labelledby', 'ptab-' + key);
      if (!cache.has(key)) {
        panel.replaceChildren(h('p', { class: 'st-muted' }, tr('Chargement…')));
        try { cache.set(key, await builders[key]()); } catch (error) { if (current === key) panel.replaceChildren(alertBox(error.message)); return; }
      }
      if (current === key) panel.replaceChildren(cache.get(key));
      history.replaceState(null, '', `#parents/${id}/${key}`);
      drawHead();
    }
    for (const [key, label] of TABS) {
      const b = h('button', { type: 'button', role: 'tab', id: 'ptab-' + key, onclick: () => show(key) }, tr(label));
      b.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const keys = TABS.map((x) => x[0]);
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

  if (/^\d+$/.test(arg || '')) await dossierPage(Number(arg));
  else await listPage();
}
