/* Module Comptabilité générale (distinct de Finances) : vue d'ensemble, journal, fournisseurs, trésorerie,
   grand livre et balances, états financiers, immobilisations, plan comptable et paramètres. */
import { exportWorkbook } from './workbook.js';
import { parseCsv, norm } from './csv.js';

const AR = {
  'Comptabilité générale': 'المحاسبة العامة', 'Vue d’ensemble': 'نظرة عامة', 'Journal comptable': 'اليومية المحاسبية', 'Dépenses et fournisseurs': 'المصاريف والموردون', 'Banque et caisse': 'البنك والصندوق', 'Grand livre et balance': 'دفتر الأستاذ والميزان', 'États financiers': 'القوائم المالية', 'Immobilisations': 'الأصول الثابتة', 'Plan et paramètres': 'الدليل والإعدادات',
  'Plan comptable simplifié inspiré du CGNC : à faire valider par un expert-comptable.': 'دليل محاسبي مبسط مستوحى من المعيار المغربي: يجب أن يصادق عليه خبير محاسب.',
  'Exercice': 'السنة المحاسبية', 'Toutes les périodes': 'كل الفترات', 'Du': 'من', 'Au': 'إلى', 'Produits': 'المنتوجات', 'Charges': 'التكاليف', 'Résultat net': 'النتيجة الصافية', 'Solde bancaire': 'رصيد البنك', 'Solde de caisse': 'رصيد الصندوق', 'Créances clients': 'ديون الزبناء', 'Dettes fournisseurs': 'ديون الموردين', 'Personnel et CNSS': 'المستخدمون والضمان الاجتماعي', 'Évolution mensuelle': 'التطور الشهري', 'Mois': 'الشهر', 'Résultat': 'النتيجة', 'Aucune donnée': 'لا توجد بيانات', 'Synchroniser Finances': 'مزامنة المالية', 'écritures créées': 'قيود منشأة', 'ignorées': 'متجاهلة', 'écritures en brouillon': 'قيود في المسودة',
  'Journal': 'اليومية', 'Tous les journaux': 'كل اليوميات', 'Statut': 'الوضعية', 'Tous les statuts': 'كل الوضعيات', 'Brouillon': 'مسودة', 'Validée': 'مصادق عليها', 'Contrepassée': 'معكوسة', 'Rechercher': 'بحث', 'Nouvelle écriture': 'قيد جديد', 'Date': 'التاريخ', 'Référence': 'المرجع', 'Compte': 'الحساب', 'Libellé': 'البيان', 'Débit': 'مدين', 'Crédit': 'دائن', 'Totaux': 'المجاميع', 'Aucune écriture': 'لا توجد قيود',
  'Consulter': 'عرض', 'Modifier': 'تعديل', 'Valider': 'مصادقة', 'Télécharger le justificatif': 'تحميل الوثيقة', 'Imprimer': 'طباعة', 'Contrepasser': 'عكس القيد', 'Consulter l’historique': 'عرض السجل', 'Supprimer le brouillon': 'حذف المسودة', 'Plus d’actions': 'المزيد من الإجراءات',
  'Ajouter une ligne': 'إضافة سطر', 'Retirer': 'سحب', 'Valider immédiatement': 'مصادقة فورية', 'Pièce justificative': 'وثيقة الإثبات', 'Écart': 'الفرق', 'Écriture enregistrée': 'تم حفظ القيد', 'Valider cette écriture ? Elle ne pourra plus être modifiée.': 'المصادقة على القيد؟ لن يمكن تعديله.', 'Supprimer ce brouillon ?': 'حذف هذه المسودة؟', 'Motif': 'السبب', 'Date de contrepassation': 'تاريخ العكس', 'Utilisateur': 'المستخدم', 'Action': 'الإجراء', 'Détail': 'التفاصيل', 'Enregistré': 'تم الحفظ', 'Champ requis': 'حقل مطلوب', 'Exporter': 'تصدير', 'Imprimer / PDF': 'طباعة / PDF', 'Lignes': 'الأسطر',
  'Factures fournisseurs': 'فواتير الموردين', 'Nouvelle facture fournisseur': 'فاتورة مورد جديدة', 'Dépense payée': 'مصروف مؤدى', 'Nouveau fournisseur': 'مورد جديد', 'Fournisseur': 'المورد', 'Fournisseurs': 'الموردون', 'Tous les fournisseurs': 'كل الموردين', 'Catégorie': 'الفئة', 'Toutes les catégories': 'كل الفئات', 'Échéance': 'الأجل', 'Montant': 'المبلغ', 'Payé': 'المؤدى', 'Solde': 'الرصيد', 'À payer': 'للأداء', 'Partielle': 'جزئية', 'Payée': 'مؤداة', 'En retard': 'متأخرة', 'Annulée': 'ملغاة', 'Non soldées': 'غير مسددة', 'Aucune facture': 'لا توجد فواتير',
  'Salaires': 'الأجور', 'CNSS': 'الضمان الاجتماعي', 'Loyer': 'الكراء', 'Eau': 'الماء', 'Électricité': 'الكهرباء', 'Entretien': 'الصيانة', 'Fournitures': 'اللوازم', 'Assurance': 'التأمين', 'Transport': 'النقل', 'Autres': 'أخرى',
  'N° de facture': 'رقم الفاتورة', 'Compte de charges': 'حساب التكاليف', 'Compte proposé par la catégorie': 'الحساب المقترح للفئة', 'Montant TTC': 'المبلغ مع الضريبة', 'Dont TVA récupérable': 'منها الضريبة القابلة للاسترجاع', 'Payer': 'أداء', 'Trésorerie': 'الخزينة', 'Mode': 'طريقة الأداء', 'Espèces': 'نقدا', 'Chèque': 'شيك', 'Virement': 'تحويل', 'Carte': 'بطاقة', 'Autre': 'أخرى', 'Joindre une pièce': 'إرفاق وثيقة', 'Annuler la facture': 'إلغاء الفاتورة', 'Annuler le paiement': 'إلغاء الأداء', 'Paiements': 'الأداءات', 'Pièces': 'الوثائق', 'Annulé': 'ملغى',
  'Historique des dépenses': 'سجل المصاريف', 'Aucune dépense': 'لا توجد مصاريف', 'Annuler la dépense': 'إلغاء المصروف', 'Annuler cette dépense par contre-passation ?': 'إلغاء المصروف بقيد عكسي؟', 'Bénéficiaire': 'المستفيد', 'Dette': 'الدين', 'Actif': 'مفعل', 'Inactif': 'معطل', 'Téléphone': 'الهاتف', 'Adresse': 'العنوان', 'Nom': 'الاسم', 'E-mail': 'البريد الإلكتروني', 'Aucun fournisseur': 'لا يوجد موردون', 'Activer': 'تفعيل', 'Désactiver': 'تعطيل',
  'Nouveau compte': 'حساب جديد', 'Virement interne': 'تحويل داخلي', 'Banque': 'البنك', 'Caisse': 'الصندوق', 'Type': 'النوع', 'RIB': 'الحساب البنكي', 'Ouverte': 'مفتوح', 'Fermée': 'مغلق', 'Mouvements': 'الحركات', 'Entrée': 'دخول', 'Sortie': 'خروج', 'Ouvrir la caisse': 'فتح الصندوق', 'Clôturer la caisse': 'إغلاق الصندوق', 'Historique de caisse': 'سجل الصندوق', 'Importer un relevé': 'استيراد كشف', 'Rapprochement': 'المقاربة', 'De': 'من حساب', 'Vers': 'إلى حساب', 'Compte de contrepartie': 'الحساب المقابل', 'Montant compté': 'المبلغ المعدود', 'Note': 'ملاحظة', 'Solde comptable': 'الرصيد المحاسبي', 'Ouverture': 'الافتتاح', 'Clôture': 'الإغلاق', 'Compté': 'المعدود', 'Aucun mouvement': 'لا توجد حركات',
  'lignes à importer': 'أسطر للاستيراد', 'importées': 'مستوردة', 'doublons ignorés': 'مكررات متجاهلة', 'Colonnes attendues : date, libellé, montant (ou débit et crédit), référence.': 'الأعمدة: التاريخ، البيان، المبلغ (أو مدين ودائن)، المرجع.', 'Colonnes « date » et « montant » introuvables': 'عمودا التاريخ والمبلغ غير موجودين', 'Importer': 'استيراد', 'Relevé': 'الكشف', 'Écriture rapprochée': 'القيد المقارب', 'Rapprocher': 'مقاربة', 'Annuler le rapprochement': 'إلغاء المقاربة', 'Supprimer la ligne': 'حذف السطر', 'Rapprochement automatique': 'مقاربة آلية', 'lignes rapprochées': 'أسطر مقاربة', 'Non rapproché (relevé)': 'غير مقارب (الكشف)', 'Non rapproché (comptabilité)': 'غير مقارب (المحاسبة)', 'Aucune écriture de même montant': 'لا يوجد قيد بنفس المبلغ', 'Aucune ligne de relevé': 'لا توجد أسطر',
  'Balance générale': 'ميزان المراجعة العام', 'Balance auxiliaire clients': 'ميزان الزبناء', 'Balance auxiliaire fournisseurs': 'ميزان الموردين', 'Grand livre': 'دفتر الأستاذ', 'Intitulé': 'العنوان', 'Ouverture ': 'رصيد الافتتاح', 'Solde d’ouverture': 'رصيد الافتتاح', 'Solde de clôture': 'رصيد الإغلاق', 'Tiers': 'الغير', 'Total': 'المجموع',
  'Compte de produits et charges (CPC)': 'حساب العائدات والتكاليف', 'Bilan': 'الموازنة', 'Rapport mensuel': 'تقرير شهري', 'Rapport annuel': 'تقرير سنوي', 'Sans comparaison': 'بدون مقارنة', 'Comparer avec': 'مقارنة مع', 'Résultat d’exploitation': 'نتيجة الاستغلال', 'Résultat financier': 'النتيجة المالية', 'Résultat courant': 'النتيجة الجارية', 'Résultat non courant': 'النتيجة غير الجارية', 'Impôts sur les résultats': 'الضريبة على النتائج', 'Actif ': 'الأصول', 'Passif': 'الخصوم', 'Total actif': 'مجموع الأصول', 'Total passif': 'مجموع الخصوم', 'Période': 'الفترة', 'Résultat non clôturé': 'نتيجة غير مقفلة',
  'Nouvelle immobilisation': 'أصل جديد', 'Équipement': 'التجهيزات', 'Véhicule': 'العربات', 'Mobilier': 'الأثاث', 'Matériel informatique': 'المعدات المعلوماتية', 'Date d’acquisition': 'تاريخ الاقتناء', 'Valeur d’acquisition': 'قيمة الاقتناء', 'Valeur résiduelle': 'القيمة المتبقية', 'Durée (années)': 'المدة (سنوات)', 'Méthode': 'الطريقة', 'Linéaire': 'خطي', 'Dégressif': 'تنازلي', 'Coefficient dégressif': 'المعامل التنازلي', 'Compte d’immobilisation': 'حساب الأصل', 'Comptabiliser l’acquisition (contrepartie)': 'تسجيل الاقتناء (المقابل)', 'Déjà comptabilisée': 'مسجل سابقا',
  'Amortissements cumulés': 'الاهتلاكات المتراكمة', 'Valeur nette': 'القيمة الصافية', 'En service': 'قيد الاستعمال', 'Sortie le': 'خرج في', 'Aucune immobilisation': 'لا توجد أصول', 'Tableau des amortissements': 'جدول الاهتلاكات', 'Comptabiliser la dotation': 'تسجيل المخصص', 'Céder ou sortir': 'تفويت أو إخراج', 'Dotation': 'المخصص', 'Cumul': 'التراكم', 'Comptabilisée': 'مسجلة', 'Compte de dotation (classe 6)': 'حساب المخصص', 'Compte d’amortissement (classe 2)': 'حساب الاهتلاك', 'Cession': 'تفويت', 'Mise au rebut': 'إتلاف', 'Prix de cession': 'ثمن التفويت', 'Encaissé sur': 'استلم في', 'Compte de valeur nette sortie': 'حساب القيمة الصافية', 'Compte de produit de cession': 'حساب عائد التفويت', 'Créez les comptes nécessaires dans le plan comptable si la liste est incomplète.': 'أنشئ الحسابات اللازمة في الدليل المحاسبي.', 'Aucune dotation à comptabiliser': 'لا يوجد مخصص للتسجيل', 'Méthode à valider par un expert-comptable (prorata mensuel).': 'طريقة يجب المصادقة عليها (تناسب شهري).',
  'Plan comptable': 'الدليل المحاسبي', 'Code': 'الرمز', 'Classe': 'الصنف', 'Journaux': 'اليوميات', 'Nouveau journal': 'يومية جديدة', 'Exercices comptables': 'السنوات المحاسبية', 'Nouvel exercice': 'سنة محاسبية جديدة', 'Début': 'البداية', 'Fin': 'النهاية', 'Ouvert': 'مفتوح', 'Verrouillé': 'مقفل', 'Clôturé': 'مغلق', 'Verrouiller': 'قفل', 'Rouvrir': 'إعادة فتح', 'Clôturer': 'إغلاق', 'Clôturer définitivement cet exercice ? Les comptes de produits et charges seront soldés vers le résultat.': 'إغلاق نهائي؟ سترصد حسابات العائدات والتكاليف في النتيجة.', 'Aucun exercice': 'لا توجد سنة محاسبية', 'Verrouillage des périodes': 'قفل الفترات', 'Verrouillé jusqu’au (inclus)': 'مقفل إلى غاية', 'Fiscalité et TVA': 'الضرائب والقيمة المضافة', 'Régime TVA': 'نظام الضريبة', 'Non précisé': 'غير محدد', 'Non assujetti': 'غير خاضع', 'Assujetti': 'خاضع', 'Identifiant fiscal': 'التعريف الضريبي', 'ICE': 'التعريف الموحد', 'Taxe professionnelle': 'الرسم المهني', 'Périodicité de déclaration': 'دورية التصريح', 'Mensuelle': 'شهرية', 'Trimestrielle': 'فصلية', 'Taux de TVA applicables (séparés par ;)': 'أسعار الضريبة المعتمدة (مفصولة بـ ;)', 'Aucun taux n’est proposé par défaut : saisissez ceux validés par votre expert-comptable.': 'لا توجد أسعار افتراضية: أدخل الأسعار المصادق عليها.',
};

const STATE = { brouillon: ['Brouillon', 'mut'], validee: ['Validée', 'ok'], contrepassee: ['Contrepassée', 'warn'] };
const BILL = { a_payer: ['À payer', 'mut'], partielle: ['Partielle', 'warn'], payee: ['Payée', 'ok'], en_retard: ['En retard', 'bad'], annulee: ['Annulée', 'mut'] };
const CATEGORY = { salaires: 'Salaires', cnss: 'CNSS', loyer: 'Loyer', eau: 'Eau', electricite: 'Électricité', entretien: 'Entretien', fournitures: 'Fournitures', assurance: 'Assurance', transport: 'Transport', autres: 'Autres' };
const CHARGE = { salaires: '6171', cnss: '6174', loyer: '6131', eau: '6125', electricite: '6125', entretien: '6133', fournitures: '6121', assurance: '6134', transport: '6142' };
const METHOD = { virement: 'Virement', cheque: 'Chèque', especes: 'Espèces', carte: 'Carte', autre: 'Autre' };
const ASSET = { equipement: 'Équipement', vehicule: 'Véhicule', mobilier: 'Mobilier', informatique: 'Matériel informatique' };
const ASSET_ACCOUNT = { equipement: '2332', vehicule: '2340', mobilier: '2332', informatique: '2335' };
const FY = { ouvert: ['Ouvert', 'ok'], verrouille: ['Verrouillé', 'warn'], cloture: ['Clôturé', 'mut'] };
const pad = (n) => String(n).padStart(2, '0');
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const toNumber = (v) => Number(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
const cents = (n) => Math.round((Number(n) || 0) * 100);
const isoDate = (v) => {
  const s = String(v || '').trim();
  const fr = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  return fr ? `${fr[3]}-${pad(fr[2])}-${pad(fr[1])}` : s;
};
const view = { tab: 'overview', year: '', from: '', to: '' };

export async function renderAccounting(root, ctx) {
  const { h, api, can, fdate, pill, toast, money, ui } = ctx;
  const lang = ctx.lang || (() => document.documentElement.lang || 'fr');
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const canWrite = can('admin', 'directeur', 'comptable');
  const isDirection = can('admin', 'directeur');
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };

  /* ---------- petits composants ---------- */
  let uid = 0;
  const field = (label, control) => { const id = 'acc' + (++uid); control.id = id; return h('div', {}, h('label', { for: id }, tr(label)), control); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const select = (list, value, attrs = {}) => {
    const s = h('select', attrs, ...list.map(([v, l]) => h('option', { value: v }, l)));
    s.value = String(value ?? list[0]?.[0] ?? '');
    return s;
  };
  const entries = (map) => Object.entries(map).map(([k, v]) => [k, tr(Array.isArray(v) ? v[0] : v)]);
  const check = (label, checked) => { const box = h('input', { type: 'checkbox' }); box.checked = !!checked; return { box, node: h('label', { class: 'tt2-check' }, box, tr(label)) }; };
  const query = (obj) => new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== '' && v != null)).toString();
  const heads = (...list) => list.map((x) => (Array.isArray(x) ? [tr(x[0]), x[1]] : x ? tr(x) : ''));
  const right = (v) => h('td', { class: 'right' }, v);
  const cell = (v) => h('td', {}, v ?? '—');
  const rowMenu = (label, items) => {
    const list = items.filter(Boolean);
    return h('td', {}, h('div', { class: 'st-row-actions' }, list.length ? ui.more(`${tr('Plus d’actions')} · ${label}`, list) : ''));
  };
  const state = (map, key) => pill(tr(map[key][0]), map[key][1]);
  const nothing = (label, name = 'FileText') => ui.empty(tr(label), '', name);
  const debounce = (fn) => { let timer; return () => { clearTimeout(timer); timer = setTimeout(fn, 300); }; };
  const period = () => query({ from: view.from, to: view.to });
  const exportRows = (rows, name, format) => (format === 'csv'
    ? ui.download(`${name}-${localToday()}.csv`, ui.toCsv(rows))
    : exportWorkbook(rows, name.slice(0, 31), lang() === 'ar', `${name}-${localToday()}.xlsx`));
  const exportButtons = (name, title, data) => [
    ui.button('FileSpreadsheet', 'Excel', () => run(async () => exportRows(await data(), name, 'xlsx'))),
    ui.button('Printer', tr('Imprimer / PDF'), () => run(async () => {
      const [head, ...rows] = await data();
      ui.printSheet(h('div', {}, h('h2', {}, title()), h('p', {}, `${view.from ? fdate(view.from) : '…'} — ${view.to ? fdate(view.to) : fdate(localToday())}`),
        ui.table(head, rows.map((r) => h('tr', {}, ...r.map((v) => h('td', { class: typeof v === 'number' ? 'right' : '' }, typeof v === 'number' ? money(v) : v)))))));
    })),
  ];
  /** Pagination côté navigateur pour les listes courtes (plan comptable, balances…). */
  function localPages(headings, rows, render, size = 50, footer) {
    const node = h('div');
    let offset = 0;
    const draw = () => {
      node.replaceChildren(
        ui.table(headings, [...rows.slice(offset, offset + size).map(render), ...(footer ? [footer()] : [])]),
        rows.length > size ? ui.pagination({ total: rows.length, offset, size, go: (o) => { offset = o; draw(); } }) : '');
    };
    draw();
    return node;
  }
  /** Liste paginée côté serveur. */
  function serverPages(url, headings, render, empty, size = 25) {
    const box = h('div'), foot = h('div');
    let offset = 0;
    const draw = async () => {
      const rows = await api(`${url()}&limit=${size}&offset=${offset}`);
      foot.replaceChildren(ui.pagination({ total: rows.total, offset, size, go: (o) => { offset = o; run(draw); } }));
      box.replaceChildren(rows.length ? ui.table(headings, rows.map(render)) : nothing(empty));
    };
    return { node: h('div', {}, box, foot), draw, reset: () => { offset = 0; return draw(); } };
  }
  const totalRow = (cells) => h('tr', {}, ...cells.map((c) => (typeof c === 'number' ? right(h('b', {}, money(c))) : h('td', {}, h('b', {}, c)))));

  /* ---------- pièces justificatives ---------- */
  const fileInput = () => h('input', { type: 'file', accept: 'application/pdf,image/png,image/jpeg' });
  async function upload(entity, id, file) {
    const res = await fetch(`/api/accounting/documents/${entity}/${id}?name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `Erreur ${res.status}`);
  }
  const fileLink = (d) => h('a', { class: 'ui-link', href: `/api/accounting/files/${d.id}`, download: d.name || '' }, d.name);
  const downloadFile = (id) => { const a = h('a', { href: `/api/accounting/files/${id}`, download: '' }); document.body.append(a); a.click(); a.remove(); };
  function attach(entity, id, after) {
    const file = fileInput();
    ui.form({ title: tr('Joindre une pièce'), nodes: [field('Pièce justificative', file)], onSave: async () => {
      if (!file.files[0]) throw new Error(tr('Champ requis'));
      await upload(entity, id, file.files[0]);
      toast(tr('Enregistré'));
      await after?.();
    } });
  }

  /* ---------- données communes ---------- */
  let accounts = [], journals = [], years = [];
  const loadRefs = async () => {
    [accounts, journals, years] = await Promise.all([api('/accounts?limit=5000'), api('/accounting/journals'), api('/accounting/fiscal-years')]);
  };
  await loadRefs();
  const active = () => accounts.filter((a) => a.active !== 0);
  const accountOptions = (filter = () => true, empty = '—') => [['', empty], ...active().filter(filter).map((a) => [a.id, `${a.code} ${a.name}`])];
  const idOfCode = (code) => accounts.find((a) => a.code === code)?.id ?? '';

  const host = h('div');
  let body = h('div');
  const head = ui.head(tr('Comptabilité générale'), tr('Plan comptable simplifié inspiré du CGNC : à faire valider par un expert-comptable.'));
  const actions = head.lastChild;
  let reload = async () => {};

  /* ================= écritures ================= */
  function entryNode(e) {
    return h('div', {},
      h('p', {}, `${e.journal} · ${fdate(e.date)}${e.ref ? ` · ${e.ref}` : ''} · `, state(STATE, e.state)),
      h('p', {}, e.label),
      ui.table(heads('Compte', 'Libellé', ['Débit', 'right'], ['Crédit', 'right']), e.lines.map((l) => h('tr', {},
        cell(`${l.code} ${l.name}`), cell(l.label || ''), right(l.debit ? money(l.debit) : ''), right(l.credit ? money(l.credit) : '')))));
  }
  async function showEntry(id) {
    const e = await api(`/accounting/entries/${id}`);
    ui.form({ title: tr('Consulter'), drawer: true, nodes: [entryNode(e), ...e.documents.map((d) => h('p', {}, fileLink(d)))] });
  }
  async function showHistory(id) {
    const rows = await api(`/accounting/entries/${id}/history`);
    ui.form({ title: tr('Consulter l’historique'), drawer: true, nodes: [rows.length
      ? ui.table(heads('Date', 'Utilisateur', 'Action', 'Détail'), rows.map((r) => h('tr', {}, cell(r.at), cell(r.user_name), cell(r.action), cell(r.detail))))
      : nothing('Aucune donnée')] });
  }
  async function entryForm(existing) {
    const journal = select(journals.filter((j) => j.active !== 0).map((j) => [j.code, `${j.code} — ${j.name}`]), existing?.journal || 'OD');
    const date = input('date', existing?.date || localToday()), ref = input('text', existing?.ref || '', { maxlength: 40 }), label = input('text', existing?.label || '', { maxlength: 200 });
    const list = h('div'), totals = h('p'), file = fileInput(), validate = check('Valider immédiatement', false);
    const lines = [];
    const sum = () => {
      const d = lines.reduce((s, l) => s + cents(toNumber(l.debit.value)), 0), c = lines.reduce((s, l) => s + cents(toNumber(l.credit.value)), 0);
      totals.replaceChildren(h('b', {}, `${tr('Débit')} ${money(d / 100)} · ${tr('Crédit')} ${money(c / 100)} · ${tr('Écart')} ${money((d - c) / 100)}`));
    };
    const addLine = (line = {}) => {
      const row = {
        account: select(accountOptions(), line.account_id ?? '', { 'aria-label': tr('Compte') }),
        label: input('text', line.label || '', { placeholder: tr('Libellé'), 'aria-label': tr('Libellé') }),
        debit: input('number', line.debit || '', { step: '0.01', min: '0', placeholder: tr('Débit'), 'aria-label': tr('Débit') }),
        credit: input('number', line.credit || '', { step: '0.01', min: '0', placeholder: tr('Crédit'), 'aria-label': tr('Crédit') }),
        extra: { student_id: line.student_id, supplier_id: line.supplier_id },
      };
      const node = h('div', { class: 'st-assign-row' }, row.account, row.label, row.debit, row.credit);
      node.append(ui.iconButton('X', tr('Retirer'), () => { lines.splice(lines.indexOf(row), 1); node.remove(); sum(); }));
      row.debit.addEventListener('input', sum);
      row.credit.addEventListener('input', sum);
      lines.push(row);
      list.append(node);
      sum();
    };
    (existing?.lines || [{}, {}]).forEach(addLine);
    const requestKey = newKey();
    let savedId = existing?.id ?? null;
    ui.form({ title: tr(existing ? 'Modifier' : 'Nouvelle écriture'), drawer: true, nodes: [
      h('div', { class: 'st-grid' }, field('Journal', journal), field('Date', date), field('Référence', ref), field('Libellé', label)),
      list, ui.button('Plus', tr('Ajouter une ligne'), () => addLine(), 'sm'), totals, field('Pièce justificative', file), validate.node,
    ], onSave: async () => {
      const data = { journal: journal.value, date: date.value, ref: ref.value, label: label.value,
        lines: lines.map((l) => ({ account_id: Number(l.account.value), label: l.label.value, debit: toNumber(l.debit.value) || 0, credit: toNumber(l.credit.value) || 0, ...l.extra })) };
      if (savedId) await api(`/accounting/entries/${savedId}`, { method: 'PUT', body: data });
      else savedId = (await api('/accounting/entries', { method: 'POST', body: { ...data, status: 'brouillon', request_key: requestKey } })).id;
      if (file.files[0]) { await upload('entry', savedId, file.files[0]); file.value = ''; }
      if (validate.box.checked) await api(`/accounting/entries/${savedId}/validate`, { method: 'POST' });
      toast(tr('Écriture enregistrée'));
      await reload();
    } });
  }
  function reverseForm(row) {
    const date = input('date', localToday()), reason = input('text', '');
    ui.form({ title: tr('Contrepasser'), saveLabel: tr('Contrepasser'), nodes: [field('Date de contrepassation', date), field('Motif', reason)], onSave: async () => {
      await api(`/accounting/entries/${row.entry_id}/reverse`, { method: 'POST', body: { date: date.value, reason: reason.value } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  const lineItems = (l) => [
    { icon: 'Eye', label: tr('Consulter'), run: () => showEntry(l.entry_id) },
    canWrite && l.state === 'brouillon' && { icon: 'Pencil', label: tr('Modifier'), run: async () => entryForm(await api(`/accounting/entries/${l.entry_id}`)) },
    canWrite && l.state === 'brouillon' && { icon: 'Check', label: tr('Valider'), run: async () => {
      if (!await ui.ask(tr('Valider cette écriture ? Elle ne pourra plus être modifiée.'))) return;
      await api(`/accounting/entries/${l.entry_id}/validate`, { method: 'POST' });
      await reload();
    } },
    canWrite && { icon: 'Upload', label: tr('Joindre une pièce'), run: () => attach('entry', l.entry_id, reload) },
    l.document_id && { icon: 'Download', label: tr('Télécharger le justificatif'), run: () => downloadFile(l.document_id) },
    { icon: 'Printer', label: tr('Imprimer'), run: async () => ui.printSheet(entryNode(await api(`/accounting/entries/${l.entry_id}`))) },
    canWrite && l.state === 'validee' && !l.source_type && { icon: 'Undo2', label: tr('Contrepasser'), run: () => reverseForm(l) },
    { icon: 'ScrollText', label: tr('Consulter l’historique'), run: () => showHistory(l.entry_id) },
    canWrite && l.state === 'brouillon' && { icon: 'Trash2', label: tr('Supprimer le brouillon'), danger: true, run: async () => {
      if (!await ui.ask(tr('Supprimer ce brouillon ?'), { danger: true })) return;
      await api(`/accounting/entries/${l.entry_id}`, { method: 'DELETE' });
      await reload();
    } },
  ];

  /* ================= vue d'ensemble ================= */
  async function overviewTab() {
    const target = body;
    const s = await api(`/accounting/overview?${period()}`);
    if (target !== body) return;
    actions.replaceChildren(...(canWrite ? [ui.button('RefreshCw', tr('Synchroniser Finances'), () => run(async () => {
      const r = await api('/accounting/sync', { method: 'POST' });
      toast(`${r.posted} ${tr('écritures créées')} · ${r.skipped} ${tr('ignorées')}${r.errors.length ? ` · ${r.errors[0]}` : ''}`, r.errors.length > 0);
      await reload();
    }))] : []));
    const max = Math.max(1, ...s.months.flatMap((m) => [m.produits, m.charges]));
    target.replaceChildren(
      ui.metrics(ui.metric('Banknote', tr('Produits'), money(s.produits)), ui.metric('FileText', tr('Charges'), money(s.charges)), ui.metric('Check', tr('Résultat net'), money(s.resultat))),
      ui.metrics(ui.metric('Wallet', tr('Solde bancaire'), money(s.banque)), ui.metric('Wallet', tr('Solde de caisse'), money(s.caisse)), ui.metric('Users', tr('Créances clients'), money(s.clients)),
        ui.metric('Clock3', tr('Dettes fournisseurs'), money(s.fournisseurs), s.personnel ? `${tr('Personnel et CNSS')} : ${money(s.personnel)}` : '')),
      ui.panel(ui.bar(tr('Évolution mensuelle')), s.drafts ? h('div', { class: 'st-note' }, `${s.drafts} ${tr('écritures en brouillon')}`) : '',
        s.months.length ? ui.table(heads('Mois', 'Produits', ['Produits', 'right'], 'Charges', ['Charges', 'right'], ['Résultat', 'right']), s.months.map((m) => h('tr', {},
          cell(m.period), h('td', {}, h('progress', { max, value: m.produits, 'aria-label': tr('Produits') })), right(money(m.produits)),
          h('td', {}, h('progress', { max, value: m.charges, 'aria-label': tr('Charges') })), right(money(m.charges)), right(money(m.resultat))))) : nothing('Aucune donnée')));
    reload = overviewTab;
  }

  /* ================= journal ================= */
  const journalFilter = { journal: '', status: '', q: '', size: 50 };
  async function journalTab() {
    const box = h('div'), foot = h('div');
    let offset = 0;
    const params = (extra) => query({ ...extra, journal: journalFilter.journal, status: journalFilter.status, q: journalFilter.q, from: view.from, to: view.to });
    const draw = async () => {
      const r = await api(`/accounting/lines?${params({ limit: journalFilter.size, offset })}`);
      foot.replaceChildren(ui.pagination({ total: r.total, offset, size: journalFilter.size, go: (o) => { offset = o; run(draw); } }));
      box.replaceChildren(r.rows.length ? ui.table(heads('Date', 'Référence', 'Compte', 'Libellé', ['Débit', 'right'], ['Crédit', 'right'], 'Statut', ''), [
        ...r.rows.map((l) => h('tr', {}, cell(fdate(l.date)), cell(`${l.journal} · ${l.ref || l.entry_id}`), h('td', {}, l.code, h('div', { class: 'st-muted' }, l.name)), cell(l.label),
          right(l.debit ? money(l.debit) : ''), right(l.credit ? money(l.credit) : ''), h('td', {}, state(STATE, l.state)), rowMenu(l.ref || l.entry_id, lineItems(l)))),
        totalRow(['Σ', tr('Totaux'), '', '', r.debit, r.credit, '', '']),
      ]) : nothing('Aucune écriture'));
    };
    const bind = (el, name, event = 'change') => { el.addEventListener(event, debounce(() => { journalFilter[name] = name === 'size' ? Number(el.value) : el.value; offset = 0; run(draw); })); return el; };
    const search = bind(input('search', journalFilter.q, { placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') }), 'q', 'input');
    const data = async () => {
      const r = await api(`/accounting/lines?${params({ limit: 10000 })}`);
      return [heads('Date', 'Journal', 'Référence', 'Compte', 'Intitulé', 'Libellé', 'Débit', 'Crédit', 'Statut'),
        ...r.rows.map((l) => [l.date, l.journal, l.ref || '', l.code, l.name, l.label, l.debit, l.credit, tr(STATE[l.state][0])])];
    };
    actions.replaceChildren(
      ...(canWrite ? [ui.button('Plus', tr('Nouvelle écriture'), () => run(() => entryForm()), 'primary')] : []),
      ui.button('FileSpreadsheet', 'Excel', () => run(async () => exportRows(await data(), 'journal', 'xlsx'))),
      ui.button('Download', 'CSV', () => run(async () => exportRows(await data(), 'journal', 'csv'))));
    body.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, ui.search(search),
      bind(select([['', tr('Tous les journaux')], ...journals.map((j) => [j.code, `${j.code} — ${j.name}`])], journalFilter.journal, { 'aria-label': tr('Journal') }), 'journal'),
      bind(select([['', tr('Tous les statuts')], ...entries(STATE)], journalFilter.status, { 'aria-label': tr('Statut') }), 'status'),
      h('span', { class: 'st-spacer' }), bind(select([[25, '25'], [50, '50'], [100, '100']], journalFilter.size, { 'aria-label': tr('Lignes') }), 'size')), box, foot));
    reload = draw;
    await draw();
  }

  /* ================= dépenses et fournisseurs ================= */
  async function treasuryOptions(empty) {
    const list = (await api('/accounting/treasury')).filter((t) => t.active);
    return [...(empty ? [['', empty]] : []), ...list.map((t) => [t.id, `${t.name} (${money(t.balance)})`])];
  }
  function supplierForm(supplier) {
    const f = {
      name: input('text', supplier?.name), ice: input('text', supplier?.ice), if_number: input('text', supplier?.if_number),
      phone: input('text', supplier?.phone), email: input('email', supplier?.email), address: input('text', supplier?.address),
    };
    ui.form({ title: tr(supplier ? 'Modifier' : 'Nouveau fournisseur'), drawer: true, nodes: [field('Nom', f.name), field('ICE', f.ice), field('Identifiant fiscal', f.if_number), field('Téléphone', f.phone), field('E-mail', f.email), field('Adresse', f.address)], onSave: async () => {
      const data = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value]));
      await api(supplier ? `/accounting/suppliers/${supplier.id}` : '/accounting/suppliers', { method: supplier ? 'PUT' : 'POST', body: data });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function billForm() {
    const [suppliers, tax] = await Promise.all([api('/accounting/suppliers'), api('/accounting/tax-config')]);
    const supplier = select([['', '—'], ...suppliers.filter((s) => s.active).map((s) => [s.id, s.name])], '');
    const category = select(entries(CATEGORY), 'fournitures');
    const account = select(accountOptions((a) => a.class === 6, tr('Compte proposé par la catégorie')), idOfCode(CHARGE.fournitures));
    category.addEventListener('change', () => { account.value = String(idOfCode(CHARGE[category.value]) || ''); });
    const number = input('text', ''), label = input('text', ''), date = input('date', localToday()), due = input('date', localToday());
    const amount = input('number', '', { step: '0.01', min: '0.01' }), vat = input('number', '', { step: '0.01', min: '0' });
    const file = fileInput(), requestKey = newKey();
    let savedId = null;
    ui.form({ title: tr('Nouvelle facture fournisseur'), drawer: true, nodes: [
      field('Fournisseur', supplier), h('div', { class: 'st-grid' }, field('Catégorie', category), field('Compte de charges', account), field('N° de facture', number), field('Libellé', label), field('Date', date), field('Échéance', due), field('Montant TTC', amount),
        tax.regime === 'assujetti' ? field('Dont TVA récupérable', vat) : ''),
      tax.regime === 'assujetti' && tax.rates?.length ? h('p', { class: 'st-muted' }, `TVA : ${tax.rates.join(' % · ')} %`) : '',
      field('Pièce justificative', file),
    ], onSave: async () => {
      if (!savedId) {
        savedId = (await api('/accounting/bills', { method: 'POST', body: { supplier_id: supplier.value, category: category.value, account_id: account.value, number: number.value, label: label.value, date: date.value, due_date: due.value, amount: toNumber(amount.value), vat_amount: toNumber(vat.value) || 0, request_key: requestKey } })).id;
      }
      if (file.files[0]) await upload('bill', savedId, file.files[0]);
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function payForm(bill) {
    const treasury = select(await treasuryOptions());
    const amount = input('number', bill.balance.toFixed(2), { step: '0.01', min: '0.01', max: bill.balance.toFixed(2) });
    const method = select(entries(METHOD), 'virement'), date = input('date', localToday(), { max: localToday() }), reference = input('text', '');
    const requestKey = newKey();
    ui.form({ title: `${tr('Payer')} · ${bill.label}`, saveLabel: tr('Payer'), nodes: [field('Trésorerie', treasury), field('Montant', amount), field('Mode', method), field('Date', date), field('Référence', reference)], onSave: async () => {
      await api(`/accounting/bills/${bill.id}/payments`, { method: 'POST', body: { treasury_id: treasury.value, amount: toNumber(amount.value), method: method.value, paid_on: date.value, reference: reference.value, request_key: requestKey } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function cancelWithReason(url, title) {
    const reason = await ui.askText(tr('Motif'), { title: tr(title), confirmLabel: tr(title), danger: true });
    if (!reason) return false;
    await api(url, { method: 'POST', body: { reason } });
    toast(tr('Enregistré'));
    await reload();
    return true;
  }
  async function showBill(id) {
    const d = await api(`/accounting/bills/${id}`);
    let close = () => {};
    close = ui.form({ title: d.bill.label, drawer: true, nodes: [
      h('p', {}, `${d.bill.supplier || '—'} · ${d.bill.number || ''} · ${fdate(d.bill.date)} → ${fdate(d.bill.due_date)} · `, state(BILL, d.bill.status)),
      h('p', {}, `${tr('Montant')} ${money(d.bill.amount)} · ${tr('Payé')} ${money(d.bill.paid)} · ${tr('Solde')} ${money(d.bill.balance)}`),
      d.payments.length ? h('div', { class: 'st-section' }, h('h3', {}, tr('Paiements')), ui.table(heads('Date', 'Trésorerie', 'Mode', ['Montant', 'right'], ''), d.payments.map((p) => h('tr', {},
        cell(fdate(p.paid_on)), cell(p.treasury), cell(tr(METHOD[p.method] || p.method)), right(money(p.amount)),
        p.voided_at ? h('td', {}, pill(tr('Annulé'), 'bad')) : rowMenu(p.id, [canWrite && { icon: 'Ban', label: tr('Annuler le paiement'), danger: true, run: async () => { if (await cancelWithReason(`/accounting/bill-payments/${p.id}/cancel`, 'Annuler le paiement')) close(); } }]))))) : '',
      d.documents.length ? h('div', { class: 'st-section' }, h('h3', {}, tr('Pièces')), ...d.documents.map((x) => h('p', {}, fileLink(x)))) : '',
    ] });
  }
  async function expenseForm() {
    const treasury = select(await treasuryOptions());
    const label = input('text', ''), account = select(accountOptions((a) => a.class === 6), ''), amount = input('number', '', { step: '0.01', min: '0.01' });
    const date = input('date', localToday()), method = select(entries(METHOD), 'virement'), payee = input('text', ''), ref = input('text', '');
    ui.form({ title: tr('Dépense payée'), drawer: true, nodes: [field('Libellé', label), field('Compte de charges', account), h('div', { class: 'st-grid' }, field('Montant', amount), field('Date', date), field('Trésorerie', treasury), field('Mode', method), field('Bénéficiaire', payee), field('Référence', ref))], onSave: async () => {
      await api('/expenses', { method: 'POST', body: { label: label.value, account_id: Number(account.value), amount: toNumber(amount.value), date: date.value, treasury_id: Number(treasury.value), method: method.value, payee: payee.value, ref: ref.value } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  const billFilter = { q: '', status: 'open', category: '', supplier_id: '' };
  async function expensesTab() {
    const target = body;
    const suppliers = await api('/accounting/suppliers');
    if (target !== body) return;
    const bills = serverPages(() => `/accounting/bills?${query({ q: billFilter.q, category: billFilter.category, supplier_id: billFilter.supplier_id, status: billFilter.status === 'open' ? '' : billFilter.status, open: billFilter.status === 'open' ? '1' : '', from: view.from, to: view.to })}`,
      heads('Date', 'Fournisseur', 'Libellé', 'Catégorie', 'Échéance', ['Montant', 'right'], ['Solde', 'right'], 'Statut', ''),
      (b) => h('tr', {}, cell(fdate(b.date)), cell(b.supplier), h('td', {}, b.label, h('div', { class: 'st-muted' }, b.number || '')), cell(tr(CATEGORY[b.category])), cell(fdate(b.due_date)), right(money(b.amount)), right(money(b.balance)), h('td', {}, state(BILL, b.status)),
        rowMenu(b.label, [
          { icon: 'Eye', label: tr('Consulter'), run: () => showBill(b.id) },
          canWrite && !b.voided_at && b.balance > 0 && { icon: 'Banknote', label: tr('Payer'), run: () => payForm(b) },
          canWrite && { icon: 'Upload', label: tr('Joindre une pièce'), run: () => attach('bill', b.id, reload) },
          b.document_id && { icon: 'Download', label: tr('Télécharger le justificatif'), run: () => downloadFile(b.document_id) },
          canWrite && !b.voided_at && !b.paid && { icon: 'Trash2', label: tr('Annuler la facture'), danger: true, run: () => cancelWithReason(`/accounting/bills/${b.id}/cancel`, 'Annuler la facture') },
        ])), 'Aucune facture');
    const history = serverPages(() => '/expenses?voided=1', heads('Date', 'Libellé', 'Compte', 'Bénéficiaire', 'Mode', ['Montant', 'right'], ''),
      (x) => h('tr', {}, cell(fdate(x.date)), cell(x.label), cell(`${x.code} ${x.account}`), cell(x.payee), cell(tr(METHOD[x.method] || x.method)), right(money(x.amount)),
        x.voided_at ? h('td', {}, pill(tr('Annulé'), 'bad')) : rowMenu(x.label, [canWrite && { icon: 'Ban', label: tr('Annuler la dépense'), danger: true, run: async () => {
          if (!await ui.ask(tr('Annuler cette dépense par contre-passation ?'), { danger: true })) return;
          await api(`/expenses/${x.id}`, { method: 'DELETE' });
          await reload();
        } }])), 'Aucune dépense');
    const bind = (el, name, event = 'change') => { el.addEventListener(event, debounce(() => { billFilter[name] = el.value; run(bills.reset); })); return el; };
    actions.replaceChildren(...(canWrite ? [
      ui.button('Plus', tr('Nouvelle facture fournisseur'), () => run(billForm), 'primary'),
      ui.button('Banknote', tr('Dépense payée'), () => run(expenseForm)),
      ui.button('Users', tr('Nouveau fournisseur'), () => supplierForm()),
    ] : []));
    target.replaceChildren(
      ui.panel(ui.bar(tr('Factures fournisseurs')), h('div', { class: 'st-filters' },
        ui.search(bind(input('search', billFilter.q, { placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') }), 'q', 'input')),
        bind(select([['', tr('Tous les statuts')], ['open', tr('Non soldées')], ...entries(BILL)], billFilter.status, { 'aria-label': tr('Statut') }), 'status'),
        bind(select([['', tr('Toutes les catégories')], ...entries(CATEGORY)], billFilter.category, { 'aria-label': tr('Catégorie') }), 'category'),
        bind(select([['', tr('Tous les fournisseurs')], ...suppliers.map((s) => [s.id, s.name])], billFilter.supplier_id, { 'aria-label': tr('Fournisseur') }), 'supplier_id')), bills.node),
      ui.panel(ui.bar(tr('Fournisseurs')), suppliers.length ? localPages(heads('Nom', 'ICE', 'Téléphone', ['Dette', 'right'], 'Statut', ''), suppliers, (s) => h('tr', {},
        cell(s.name), cell(s.ice), cell(s.phone), right(money(s.due)), h('td', {}, pill(tr(s.active ? 'Actif' : 'Inactif'), s.active ? 'ok' : 'mut')),
        rowMenu(s.name, canWrite ? [
          { icon: 'Pencil', label: tr('Modifier'), run: () => supplierForm(s) },
          { icon: s.active ? 'Ban' : 'Check', label: tr(s.active ? 'Désactiver' : 'Activer'), run: async () => { await api(`/accounting/suppliers/${s.id}`, { method: 'PUT', body: { active: !s.active } }); await reload(); } },
        ] : [])), 25) : nothing('Aucun fournisseur', 'Users')),
      ui.panel(ui.bar(tr('Historique des dépenses')), history.node));
    reload = expensesTab;
    await Promise.all([bills.draw(), history.draw()]);
  }

  /* ================= banque et caisse ================= */
  let selected = null;
  function treasuryForm(t) {
    const kind = select([['banque', tr('Banque')], ['caisse', tr('Caisse')]], t?.kind || 'banque');
    const name = input('text', t?.name), bank = input('text', t?.bank_name), rib = input('text', t?.rib);
    ui.form({ title: tr(t ? 'Modifier' : 'Nouveau compte'), nodes: [t ? '' : field('Type', kind), field('Nom', name), field('Banque', bank), field('RIB', rib)], onSave: async () => {
      const data = { name: name.value, bank_name: bank.value, rib: rib.value };
      await api(t ? `/accounting/treasury/${t.id}` : '/accounting/treasury', { method: t ? 'PUT' : 'POST', body: t ? data : { ...data, kind: kind.value } });
      await loadRefs();
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  function movementForm(t, type) {
    const amount = input('number', '', { step: '0.01', min: '0.01' }), date = input('date', localToday(), { max: localToday() });
    const account = select(accountOptions((a) => a.id !== t.account_id), ''), label = input('text', ''), ref = input('text', '');
    const requestKey = newKey();
    ui.form({ title: `${tr(type === 'entree' ? 'Entrée' : 'Sortie')} · ${t.name}`, nodes: [field('Montant', amount), field('Date', date), field('Compte de contrepartie', account), field('Libellé', label), field('Référence', ref)], onSave: async () => {
      await api(`/accounting/treasury/${t.id}/movements`, { method: 'POST', body: { type, amount: toNumber(amount.value), date: date.value, account_id: Number(account.value), label: label.value, ref: ref.value, request_key: requestKey } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  function transferForm(list) {
    const options = list.filter((t) => t.active).map((t) => [t.id, `${t.name} (${money(t.balance)})`]);
    const from = select(options, options[0]?.[0]), to = select(options, options[1]?.[0] ?? options[0]?.[0]);
    const amount = input('number', '', { step: '0.01', min: '0.01' }), date = input('date', localToday(), { max: localToday() }), label = input('text', '');
    const requestKey = newKey();
    ui.form({ title: tr('Virement interne'), nodes: [field('De', from), field('Vers', to), field('Montant', amount), field('Date', date), field('Libellé', label)], onSave: async () => {
      await api('/accounting/transfers', { method: 'POST', body: { from_id: from.value, to_id: to.value, amount: toNumber(amount.value), date: date.value, label: label.value, request_key: requestKey } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  function cashForm(t) {
    const closing = !!t.session;
    const counted = input('number', '', { step: '0.01', min: '0' }), note = input('text', '');
    const title = tr(closing ? 'Clôturer la caisse' : 'Ouvrir la caisse');
    ui.form({ title: `${title} · ${t.name}`, saveLabel: title, nodes: [h('p', {}, `${tr('Solde comptable')} : ${money(t.balance)}`), field('Montant compté', counted), field('Note', note)], onSave: async () => {
      if (counted.value === '') throw new Error(tr('Champ requis'));
      const r = await api(`/accounting/treasury/${t.id}/sessions/${closing ? 'close' : 'open'}`, { method: 'POST', body: { counted: toNumber(counted.value), note: note.value } });
      toast(closing ? `${tr('Écart')} : ${money(r.difference)}` : tr('Enregistré'), closing && r.difference !== 0);
      await reload();
    } });
  }
  async function cashHistory(t) {
    const list = serverPages(() => `/accounting/treasury/${t.id}/sessions?`, heads('Ouverture', ['Compté', 'right'], 'Clôture', ['Compté', 'right'], ['Solde comptable', 'right'], ['Écart', 'right'], 'Utilisateur'),
      (s) => h('tr', {}, cell(s.opened_at), right(money(s.opening_counted)), cell(s.closed_at), right(s.closed_at ? money(s.closing_counted) : '—'), right(s.closed_at ? money(s.closing_book) : '—'), right(s.closed_at ? money(s.difference) : '—'), cell([s.opener, s.closer].filter(Boolean).join(' / '))), 'Aucune donnée');
    ui.form({ title: `${tr('Historique de caisse')} · ${t.name}`, drawer: true, nodes: [list.node] });
    await list.draw();
  }
  function importStatement(t) {
    const file = h('input', { type: 'file', accept: '.csv,text/csv' });
    const info = h('p', { class: 'st-muted' }, tr('Colonnes attendues : date, libellé, montant (ou débit et crédit), référence.'));
    let rows = [];
    file.addEventListener('change', () => run(async () => {
      rows = [];
      if (!file.files[0]) return;
      const [header, ...data] = parseCsv(await file.files[0].text());
      const names = (header || []).map(norm);
      const find = (...keys) => names.findIndex((n) => keys.some((k) => n.startsWith(k)));
      const at = { date: find('date'), label: find('libelle', 'label', 'designation', 'description'), amount: find('montant', 'amount'), debit: find('debit'), credit: find('credit'), reference: find('ref') };
      if (at.date < 0 || (at.amount < 0 && at.debit < 0 && at.credit < 0)) throw new Error(tr('Colonnes « date » et « montant » introuvables'));
      const num = (r, i) => (i < 0 || !String(r[i] || '').trim() ? 0 : toNumber(r[i]));
      rows = data.map((r) => ({ date: isoDate(r[at.date]), label: at.label < 0 ? '' : r[at.label], reference: at.reference < 0 ? '' : r[at.reference],
        // sur un relevé, un crédit est une entrée d'argent
        amount: at.amount >= 0 ? num(r, at.amount) : Math.abs(num(r, at.credit)) - Math.abs(num(r, at.debit)) }));
      info.textContent = `${rows.length} ${tr('lignes à importer')}`;
    }));
    ui.form({ title: `${tr('Importer un relevé')} · ${t.name}`, saveLabel: tr('Importer'), nodes: [file, info], onSave: async () => {
      if (!rows.length) throw new Error(tr('Champ requis'));
      const r = await api(`/accounting/treasury/${t.id}/statement`, { method: 'POST', body: { rows } });
      toast(`${r.inserted} ${tr('importées')} · ${r.duplicates} ${tr('doublons ignorés')}`);
      await reload();
    } });
  }
  async function reconciliation(t) {
    const box = h('div');
    const draw = async () => {
      const r = await api(`/accounting/treasury/${t.id}/reconciliation`);
      const matchForm = (line) => {
        const candidates = r.unmatched_entries.filter((x) => cents(x.amount) === cents(line.amount));
        if (!candidates.length) return toast(tr('Aucune écriture de même montant'), true);
        const choice = select(candidates.map((x) => [x.id, `${fdate(x.date)} · ${x.label}`]), candidates[0].id);
        ui.form({ title: tr('Rapprocher'), nodes: [h('p', {}, `${fdate(line.date)} · ${line.label} · ${money(line.amount)}`), field('Écriture rapprochée', choice)], onSave: async () => {
          await api(`/accounting/bank-lines/${line.id}/match`, { method: 'POST', body: { entry_line_id: Number(choice.value) } });
          await draw();
        } });
      };
      box.replaceChildren(
        h('div', { class: 'st-kpis' }, ...[['Solde comptable', r.book_balance], ['Non rapproché (relevé)', r.unmatched_statement], ['Non rapproché (comptabilité)', r.unmatched_book]]
          .map(([l, v]) => h('div', {}, h('span', {}, tr(l)), h('b', {}, money(v))))),
        canWrite ? ui.button('Check', tr('Rapprochement automatique'), () => run(async () => {
          const out = await api(`/accounting/treasury/${t.id}/reconcile-auto`, { method: 'POST' });
          toast(`${out.matched} ${tr('lignes rapprochées')}`);
          await draw();
        }), 'sm') : '',
        r.lines.length ? localPages(heads('Date', 'Relevé', ['Montant', 'right'], 'Écriture rapprochée', ''), r.lines, (line) => h('tr', {},
          cell(fdate(line.date)), h('td', {}, line.label, h('div', { class: 'st-muted' }, line.reference || '')), right(money(line.amount)),
          cell(line.entry_line_id ? `${fdate(line.entry_date)} · ${line.entry_label}` : '—'),
          rowMenu(line.label, !canWrite ? [] : line.entry_line_id
            ? [{ icon: 'Undo2', label: tr('Annuler le rapprochement'), run: async () => { await api(`/accounting/bank-lines/${line.id}/unmatch`, { method: 'POST' }); await draw(); } }]
            : [{ icon: 'Check', label: tr('Rapprocher'), run: () => matchForm(line) },
              { icon: 'Trash2', label: tr('Supprimer la ligne'), danger: true, run: async () => { await api(`/accounting/bank-lines/${line.id}`, { method: 'DELETE' }); await draw(); } }])), 25)
          : nothing('Aucune ligne de relevé'));
    };
    ui.form({ title: `${tr('Rapprochement')} · ${t.name}`, drawer: true, nodes: [box] });
    await draw();
  }
  async function treasuryTab() {
    const target = body;
    const list = await api('/accounting/treasury');
    if (target !== body) return;
    const current = list.find((t) => t.id === selected) || list[0];
    selected = current?.id ?? null;
    const movements = serverPages(() => `/accounting/treasury/${selected}/movements?${period()}`, heads('Date', 'Libellé', 'Référence', ['Entrée', 'right'], ['Sortie', 'right'], ''),
      (m) => h('tr', {}, cell(fdate(m.date)), cell(m.label), cell(m.ref), right(m.debit ? money(m.debit) : ''), right(m.credit ? money(m.credit) : ''),
        rowMenu(m.entry_id, [{ icon: 'Eye', label: tr('Consulter'), run: () => showEntry(m.entry_id) }])), 'Aucun mouvement');
    actions.replaceChildren(...(canWrite ? [
      ui.button('Plus', tr('Nouveau compte'), () => treasuryForm()),
      ui.button('ArrowRightLeft', tr('Virement interne'), () => transferForm(list), 'primary'),
    ] : []));
    target.replaceChildren(
      ui.panel(ui.table(heads('Nom', 'Type', 'Compte', 'Caisse', ['Solde', 'right'], ''), list.map((t) => h('tr', {},
        h('td', {}, t.name, h('div', { class: 'st-muted' }, [t.bank_name, t.rib].filter(Boolean).join(' · '))), cell(tr(t.kind === 'banque' ? 'Banque' : 'Caisse')), cell(t.code),
        h('td', {}, t.kind === 'caisse' ? pill(tr(t.session ? 'Ouverte' : 'Fermée'), t.session ? 'ok' : 'mut') : '—'), right(money(t.balance)),
        rowMenu(t.name, [
          { icon: 'Eye', label: tr('Mouvements'), run: async () => { selected = t.id; await treasuryTab(); } },
          canWrite && t.active && { icon: 'Plus', label: tr('Entrée'), run: () => movementForm(t, 'entree') },
          canWrite && t.active && { icon: 'Banknote', label: tr('Sortie'), run: () => movementForm(t, 'sortie') },
          canWrite && t.kind === 'caisse' && t.active && { icon: t.session ? 'LockKeyhole' : 'Wallet', label: tr(t.session ? 'Clôturer la caisse' : 'Ouvrir la caisse'), run: () => cashForm(t) },
          t.kind === 'caisse' && { icon: 'ScrollText', label: tr('Historique de caisse'), run: () => cashHistory(t) },
          canWrite && t.kind === 'banque' && t.active && { icon: 'Upload', label: tr('Importer un relevé'), run: () => importStatement(t) },
          t.kind === 'banque' && t.active && { icon: 'ArrowRightLeft', label: tr('Rapprochement'), run: () => reconciliation(t) },
          canWrite && { icon: 'Pencil', label: tr('Modifier'), run: () => treasuryForm(t) },
          canWrite && !['5141', '5161'].includes(t.code) && { icon: t.active ? 'Ban' : 'Check', label: tr(t.active ? 'Désactiver' : 'Activer'), run: async () => { await api(`/accounting/treasury/${t.id}`, { method: 'PUT', body: { active: !t.active } }); await reload(); } },
        ]))))),
      current ? ui.panel(ui.bar(`${tr('Mouvements')} · ${current.name}`), movements.node) : '');
    reload = treasuryTab;
    if (current) await movements.draw();
  }

  /* ================= grand livre et balances ================= */
  const ledger = { mode: 'general', account: '' };
  async function ledgerTab() {
    const box = h('div');
    const mode = select([['general', tr('Balance générale')], ['clients', tr('Balance auxiliaire clients')], ['fournisseurs', tr('Balance auxiliaire fournisseurs')], ['ledger', tr('Grand livre')]], ledger.mode, { 'aria-label': tr('Type') });
    const account = select([['', '—'], ...accounts.map((a) => [a.id, `${a.code} ${a.name}`])], ledger.account, { 'aria-label': tr('Compte') });
    let data = async () => [];
    const openLedger = (id) => { ledger.mode = 'ledger'; ledger.account = id; mode.value = 'ledger'; account.value = String(id); run(draw); };
    const columns = ['Solde d’ouverture', 'Débit', 'Crédit', 'Solde de clôture'];
    const amounts = (r) => [r.opening, r.debit, r.credit, r.closing];
    async function draw() {
      ledger.mode = mode.value;
      ledger.account = account.value;
      account.hidden = ledger.mode !== 'ledger';
      if (ledger.mode === 'ledger') {
        if (!ledger.account) { box.replaceChildren(nothing('Compte')); data = async () => [heads('Compte')]; return; }
        const url = `/accounting/ledger/${ledger.account}?${period()}`;
        const first = await api(`${url}&limit=1`);
        let offset = 0;
        const table = h('div');
        const page = async () => {
          const r = await api(`${url}&limit=50&offset=${offset}`);
          table.replaceChildren(
            ui.table(heads('Date', 'Journal', 'Référence', 'Libellé', ['Débit', 'right'], ['Crédit', 'right'], ['Solde', 'right']), r.rows.map((x) => h('tr', {},
              h('td', {}, h('button', { class: 'ui-link', type: 'button', onclick: () => run(() => showEntry(x.entry_id)) }, fdate(x.date))), cell(x.journal), cell(x.ref), cell(x.label),
              right(x.debit ? money(x.debit) : ''), right(x.credit ? money(x.credit) : ''), right(money(x.balance))))),
            ui.pagination({ total: r.total, offset, size: 50, go: (o) => { offset = o; run(page); } }));
        };
        box.replaceChildren(h('div', { class: 'st-kpis' }, ...[['Solde d’ouverture', first.opening], ['Débit', first.total_debit], ['Crédit', first.total_credit], ['Solde de clôture', first.balance]]
          .map(([l, v]) => h('div', {}, h('span', {}, tr(l)), h('b', {}, money(v))))), table);
        data = async () => {
          const all = await api(`${url}&limit=10000`);
          return [heads('Date', 'Journal', 'Référence', 'Libellé', 'Débit', 'Crédit', 'Solde'), ...all.rows.map((x) => [x.date, x.journal, x.ref || '', x.label, x.debit, x.credit, x.balance])];
        };
        await page();
        return;
      }
      const general = ledger.mode === 'general';
      const r = general ? await api(`/accounting/trial-balance?${period()}`) : await api(`/accounting/auxiliary?type=${ledger.mode}&${period()}`);
      const sums = [0, 1, 2, 3].map((i) => r.rows.reduce((s, x) => s + cents(amounts(x)[i]), 0) / 100);
      const names = general ? ['Compte', 'Intitulé'] : ['Tiers'];
      box.replaceChildren(r.rows.length ? localPages(heads(...names, ...columns.map((c) => [c, 'right'])), r.rows, (x) => h('tr', {},
        general ? h('td', {}, h('button', { class: 'ui-link', type: 'button', onclick: () => openLedger(x.id) }, x.code)) : '', cell(x.name), ...amounts(x).map((v) => right(money(v)))), 50,
      () => totalRow([...(general ? [''] : []), tr('Totaux'), ...sums])) : nothing('Aucune donnée'));
      data = async () => [heads(...names, ...columns), ...r.rows.map((x) => [...(general ? [x.code] : []), x.name, ...amounts(x)]), [...(general ? [''] : []), tr('Totaux'), ...sums]];
    }
    [mode, account].forEach((el) => el.addEventListener('change', () => run(draw)));
    actions.replaceChildren(...exportButtons('balance', () => mode.selectedOptions[0].textContent, () => data()));
    body.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, mode, account), box));
    reload = draw;
    await draw();
  }

  /* ================= états financiers ================= */
  const statement = { type: 'cpc', compare: '' };
  async function statementsTab() {
    const box = h('div');
    const type = select([['cpc', tr('Compte de produits et charges (CPC)')], ['bilan', tr('Bilan')], ['month', tr('Rapport mensuel')], ['year', tr('Rapport annuel')]], statement.type, { 'aria-label': tr('Type') });
    const compare = select([['', tr('Sans comparaison')], ...years.map((y) => [y.id, `${tr('Comparer avec')} ${y.label}`])], statement.compare, { 'aria-label': tr('Comparer avec') });
    let data = [];
    async function draw() {
      statement.type = type.value;
      statement.compare = compare.value;
      const other = years.find((y) => String(y.id) === statement.compare);
      compare.hidden = statement.type === 'month' || statement.type === 'year';
      let rows, headings;
      if (statement.type === 'month' || statement.type === 'year') {
        const r = await api(`/accounting/periods?group=${statement.type}&${period()}`);
        headings = ['Période', 'Produits', 'Charges', 'Résultat'];
        rows = r.map((x) => [x.period, x.produits, x.charges, x.resultat]);
      } else if (statement.type === 'cpc') {
        const [a, b] = await Promise.all([api(`/accounting/income-statement?${period()}`), other ? api(`/accounting/income-statement?${query({ from: other.start_date, to: other.end_date })}`) : null]);
        headings = ['Intitulé', 'Montant', ...(other ? [other.label] : [])];
        const merged = (key) => {
          const codes = [...new Set([...a[key], ...(b?.[key] || [])].map((x) => x.code))].sort();
          return codes.map((code) => {
            const x = a[key].find((y) => y.code === code), z = b?.[key].find((y) => y.code === code);
            return [`${code} ${(x || z).name}`, x?.amount || 0, ...(other ? [z?.amount || 0] : [])];
          });
        };
        const line = (label, pick) => [tr(label), pick(a), ...(other ? [pick(b)] : [])];
        rows = [...merged('produits'), line('Produits', (x) => x.total_produits), ...merged('charges'), line('Charges', (x) => x.total_charges),
          line('Résultat d’exploitation', (x) => x.levels.exploitation), line('Résultat financier', (x) => x.levels.financier), line('Résultat courant', (x) => x.levels.courant),
          line('Résultat non courant', (x) => x.levels.non_courant), line('Impôts sur les résultats', (x) => x.levels.impots), line('Résultat net', (x) => x.levels.net)];
      } else {
        const [a, b] = await Promise.all([api(`/accounting/balance-sheet?${query({ date: view.to })}`), other ? api(`/accounting/balance-sheet?date=${other.end_date}`) : null]);
        headings = ['Intitulé', 'Montant', ...(other ? [other.label] : [])];
        const side = (key) => {
          const keys = [...new Set([...a[key], ...(b?.[key] || [])].map((x) => x.code))].sort();
          return keys.map((code) => {
            const x = a[key].find((y) => y.code === code), z = b?.[key].find((y) => y.code === code);
            return [code ? `${code} ${(x || z).name}` : tr((x || z).name), x?.amount || 0, ...(other ? [z?.amount || 0] : [])];
          });
        };
        rows = [...side('actif'), [tr('Total actif'), a.total_actif, ...(other ? [b.total_actif] : [])], ...side('passif'), [tr('Total passif'), a.total_passif, ...(other ? [b.total_passif] : [])]];
      }
      data = [heads(...headings), ...rows];
      box.replaceChildren(rows.length ? ui.table(headings.map((x, i) => (i ? [tr(x), 'right'] : tr(x))), rows.map((r) => h('tr', {}, ...r.map((v, i) => (i ? right(money(v)) : cell(v)))))) : nothing('Aucune donnée'));
    }
    [type, compare].forEach((el) => el.addEventListener('change', () => run(draw)));
    actions.replaceChildren(...exportButtons('etats-financiers', () => type.selectedOptions[0].textContent, async () => data));
    body.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, type, compare), box));
    reload = draw;
    await draw();
  }

  /* ================= immobilisations ================= */
  function assetForm() {
    const category = select(entries(ASSET), 'equipement');
    const account = select(accountOptions((a) => a.class === 2), idOfCode(ASSET_ACCOUNT.equipement));
    category.addEventListener('change', () => { account.value = String(idOfCode(ASSET_ACCOUNT[category.value]) || ''); });
    const label = input('text', ''), ref = input('text', ''), date = input('date', localToday()), value = input('number', '', { step: '0.01', min: '0.01' });
    const residual = input('number', 0, { step: '0.01', min: '0' }), duration = input('number', '', { min: 1, max: 50 });
    const method = select([['lineaire', tr('Linéaire')], ['degressif', tr('Dégressif')]], 'lineaire'), coefficient = input('number', '', { step: '0.1', min: '1.1', max: '5' });
    const counterpart = select(accountOptions((a) => a.class === 4 || a.class === 5, tr('Déjà comptabilisée')), '');
    const coefficientField = field('Coefficient dégressif', coefficient);
    coefficientField.hidden = true;
    method.addEventListener('change', () => { coefficientField.hidden = method.value !== 'degressif'; });
    ui.form({ title: tr('Nouvelle immobilisation'), drawer: true, nodes: [field('Libellé', label), h('div', { class: 'st-grid' }, field('Catégorie', category), field('Compte d’immobilisation', account), field('Date d’acquisition', date), field('Valeur d’acquisition', value),
      field('Valeur résiduelle', residual), field('Durée (années)', duration), field('Méthode', method), coefficientField), field('Référence', ref), field('Comptabiliser l’acquisition (contrepartie)', counterpart),
      h('p', { class: 'st-muted' }, tr('Méthode à valider par un expert-comptable (prorata mensuel).'))], onSave: async () => {
      await api('/accounting/assets', { method: 'POST', body: { label: label.value, category: category.value, asset_account_id: account.value, acquired_on: date.value, value: toNumber(value.value), residual: toNumber(residual.value) || 0, years: Number(duration.value), method: method.value, coefficient: toNumber(coefficient.value), reference: ref.value, counterpart_id: counterpart.value } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  const dotationFields = (asset) => ({
    expense: select(accountOptions((a) => a.class === 6), asset.expense_account_id || idOfCode('6193')),
    amort: select(accountOptions((a) => a.class === 2), asset.amort_account_id || ''),
  });
  const hint = () => h('p', { class: 'st-muted' }, tr('Créez les comptes nécessaires dans le plan comptable si la liste est incomplète.'));
  async function showSchedule(asset) {
    const d = await api(`/accounting/assets/${asset.id}`);
    const headings = ['Exercice', 'Dotation', 'Cumul', 'Valeur nette', 'Comptabilisée'];
    const rows = d.schedule.map((r) => [`${fdate(r.from)} → ${fdate(r.to)}`, r.amount, r.cumulated, r.nbv, r.posted == null ? '—' : money(r.posted)]);
    const table = () => ui.table(heads(...headings), rows.map((r) => h('tr', {}, cell(r[0]), right(money(r[1])), right(money(r[2])), right(money(r[3])), right(r[4]))));
    ui.form({ title: `${tr('Tableau des amortissements')} · ${asset.label}`, drawer: true, nodes: [
      h('div', { class: 'st-filters' }, ui.button('FileSpreadsheet', 'Excel', () => exportRows([heads(...headings), ...rows], 'amortissements', 'xlsx')),
        ui.button('Printer', tr('Imprimer / PDF'), () => ui.printSheet(h('div', {}, h('h2', {}, asset.label), table())))),
      table(),
    ] });
  }
  async function depreciate(asset) {
    const d = await api(`/accounting/assets/${asset.id}`);
    const next = d.schedule.find((r) => r.posted == null);
    if (!next) return toast(tr('Aucune dotation à comptabiliser'), true);
    const f = dotationFields(d.asset);
    ui.form({ title: `${tr('Comptabiliser la dotation')} · ${asset.label}`, saveLabel: tr('Comptabiliser la dotation'), nodes: [h('p', {}, `${fdate(next.from)} → ${fdate(next.to)} : ${money(next.amount)}`), field('Compte de dotation (classe 6)', f.expense), field('Compte d’amortissement (classe 2)', f.amort), hint()], onSave: async () => {
      await api(`/accounting/assets/${asset.id}/post`, { method: 'POST', body: { year: next.year, expense_account_id: f.expense.value, amort_account_id: f.amort.value } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function dispose(asset) {
    const treasury = select(await treasuryOptions('—'), '');
    const kind = select([['cession', tr('Cession')], ['sortie', tr('Mise au rebut')]], 'cession');
    const date = input('date', localToday(), { max: localToday() }), price = input('number', '', { step: '0.01', min: '0.01' }), note = input('text', '');
    const f = dotationFields(asset);
    const loss = select(accountOptions((a) => a.class === 6), ''), gain = select(accountOptions((a) => a.class === 7), '');
    const saleFields = h('div', {}, field('Prix de cession', price), field('Encaissé sur', treasury), field('Compte de produit de cession', gain));
    kind.addEventListener('change', () => { saleFields.hidden = kind.value !== 'cession'; });
    ui.form({ title: `${tr('Céder ou sortir')} · ${asset.label}`, drawer: true, nodes: [field('Type', kind), field('Date', date), saleFields, field('Compte de valeur nette sortie', loss), field('Compte de dotation (classe 6)', f.expense), field('Compte d’amortissement (classe 2)', f.amort), field('Note', note), hint()], onSave: async () => {
      await api(`/accounting/assets/${asset.id}/dispose`, { method: 'POST', body: { kind: kind.value, date: date.value, price: toNumber(price.value), treasury_id: treasury.value, gain_account_id: gain.value, loss_account_id: loss.value, expense_account_id: f.expense.value, amort_account_id: f.amort.value, note: note.value } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function assetsTab() {
    const list = serverPages(() => '/accounting/assets?', heads('Libellé', 'Catégorie', 'Date d’acquisition', ['Valeur d’acquisition', 'right'], ['Amortissements cumulés', 'right'], ['Valeur nette', 'right'], 'Statut', ''),
      (a) => h('tr', {}, h('td', {}, a.label, h('div', { class: 'st-muted' }, a.reference || '')), cell(tr(ASSET[a.category])), cell(fdate(a.acquired_on)), right(money(a.value)), right(money(a.cumulated)), right(money(a.disposed_on ? 0 : a.nbv)),
        h('td', {}, a.disposed_on ? pill(`${tr('Sortie le')} ${fdate(a.disposed_on)}`, 'mut') : pill(tr('En service'), 'ok')),
        rowMenu(a.label, [
          { icon: 'CalendarRange', label: tr('Tableau des amortissements'), run: () => showSchedule(a) },
          canWrite && !a.disposed_on && { icon: 'Check', label: tr('Comptabiliser la dotation'), run: () => depreciate(a) },
          canWrite && { icon: 'Upload', label: tr('Joindre une pièce'), run: () => attach('asset', a.id) },
          { icon: 'Eye', label: tr('Pièces'), run: async () => {
            const docs = await api(`/accounting/documents/asset/${a.id}`);
            ui.form({ title: `${tr('Pièces')} · ${a.label}`, nodes: docs.length ? docs.map((x) => h('p', {}, fileLink(x))) : [nothing('Aucune donnée')] });
          } },
          canWrite && !a.disposed_on && { icon: 'Archive', label: tr('Céder ou sortir'), danger: true, run: () => dispose(a) },
        ])), 'Aucune immobilisation');
    actions.replaceChildren(...(canWrite ? [ui.button('Plus', tr('Nouvelle immobilisation'), () => assetForm(), 'primary')] : []));
    body.replaceChildren(ui.panel(list.node));
    reload = list.draw;
    await list.draw();
  }

  /* ================= plan comptable et paramètres ================= */
  function accountForm(a) {
    const code = input('text', a?.code, { maxlength: 12, inputmode: 'numeric' }), name = input('text', a?.name);
    ui.form({ title: tr(a ? 'Modifier' : 'Nouveau compte'), nodes: [field('Code', code), field('Intitulé', name)], onSave: async () => {
      const value = code.value.trim();
      if (!/^[1-7]\d{2,11}$/.test(value)) throw new Error(`${tr('Code')} : 1-7, 3+`);
      await api(a ? `/accounts/${a.id}` : '/accounts', { method: a ? 'PUT' : 'POST', body: { code: value, name: name.value, class: Number(value[0]), active: a ? a.active !== 0 : true } });
      await loadRefs();
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  function journalForm(j) {
    const code = input('text', j?.code, { maxlength: 6 }), name = input('text', j?.name);
    code.disabled = !!j;
    ui.form({ title: tr(j ? 'Modifier' : 'Nouveau journal'), nodes: [field('Code', code), field('Nom', name)], onSave: async () => {
      await api(j ? `/accounting/journals/${j.id}` : '/accounting/journals', { method: j ? 'PUT' : 'POST', body: { code: code.value, name: name.value } });
      await loadRefs();
      await reload();
    } });
  }
  function yearForm(y) {
    const label = input('text', y?.label), start = input('date', y?.start_date), end = input('date', y?.end_date);
    ui.form({ title: tr(y ? 'Modifier' : 'Nouvel exercice'), nodes: [field('Libellé', label), field('Début', start), field('Fin', end)], onSave: async () => {
      await api(y ? `/accounting/fiscal-years/${y.id}` : '/accounting/fiscal-years', { method: y ? 'PUT' : 'POST', body: { label: label.value, start_date: start.value, end_date: end.value } });
      await loadRefs();
      drawPeriod();
      await reload();
    } });
  }
  async function settingsTab() {
    const target = body;
    const [lock, tax] = await Promise.all([api('/accounting/lock'), api('/accounting/tax-config')]);
    if (target !== body) return;
    const search = input('search', '', { placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    const chart = h('div');
    const drawChart = () => {
      const needle = norm(search.value);
      chart.replaceChildren(localPages(heads('Code', 'Intitulé', 'Classe', 'Statut', ''), accounts.filter((a) => norm(`${a.code} ${a.name}`).includes(needle)), (a) => h('tr', {},
        cell(a.code), cell(a.name), cell(a.class), h('td', {}, pill(tr(a.active !== 0 ? 'Actif' : 'Inactif'), a.active !== 0 ? 'ok' : 'mut')),
        rowMenu(a.code, canWrite ? [
          { icon: 'Pencil', label: tr('Modifier'), run: () => accountForm(a) },
          { icon: a.active !== 0 ? 'Ban' : 'Check', label: tr(a.active !== 0 ? 'Désactiver' : 'Activer'), run: async () => { await api(`/accounts/${a.id}`, { method: 'PUT', body: { active: a.active === 0 } }); await loadRefs(); drawChart(); } },
        ] : [])), 25));
    };
    search.addEventListener('input', debounce(drawChart));
    drawChart();
    const lockDate = input('date', lock.date || '', { 'aria-label': tr('Verrouillé jusqu’au (inclus)') });
    const saveLock = () => run(async () => {
      await api('/accounting/lock', { method: 'PUT', body: { date: lockDate.value || null } });
      toast(tr('Enregistré'));
    });
    const regime = select([['', tr('Non précisé')], ['non_assujetti', tr('Non assujetti')], ['assujetti', tr('Assujetti')]], tax.regime || '');
    const periodicity = select([['', tr('Non précisé')], ['mensuelle', tr('Mensuelle')], ['trimestrielle', tr('Trimestrielle')]], tax.periodicity || '');
    const ifNumber = input('text', tax.if_number), ice = input('text', tax.ice), tp = input('text', tax.tp), rates = input('text', (tax.rates || []).join(' ; '));
    const saveTax = () => run(async () => {
      await api('/accounting/tax-config', { method: 'PUT', body: { regime: regime.value, periodicity: periodicity.value, if_number: ifNumber.value, ice: ice.value, tp: tp.value, rates: rates.value.split(';').map((x) => x.trim()).filter(Boolean).map(toNumber) } });
      toast(tr('Enregistré'));
    });
    const add = (label, fn) => (canWrite ? ui.button('Plus', tr(label), fn, 'sm') : '');
    actions.replaceChildren();
    target.replaceChildren(
      ui.panel(ui.bar(tr('Plan comptable'), add('Nouveau compte', () => accountForm())), h('div', { class: 'st-filters' }, ui.search(search)), chart),
      ui.panel(ui.bar(tr('Journaux'), add('Nouveau journal', () => journalForm())), ui.table(heads('Code', 'Nom', 'Statut', ''), journals.map((j) => h('tr', {},
        cell(j.code), cell(j.name), h('td', {}, pill(tr(j.active !== 0 ? 'Actif' : 'Inactif'), j.active !== 0 ? 'ok' : 'mut')),
        rowMenu(j.code, canWrite ? [
          { icon: 'Pencil', label: tr('Modifier'), run: () => journalForm(j) },
          { icon: j.active !== 0 ? 'Ban' : 'Check', label: tr(j.active !== 0 ? 'Désactiver' : 'Activer'), run: async () => { await api(`/accounting/journals/${j.id}`, { method: 'PUT', body: { active: j.active === 0 } }); await loadRefs(); await reload(); } },
        ] : []))))),
      ui.panel(ui.bar(tr('Exercices comptables'), add('Nouvel exercice', () => yearForm())), years.length ? ui.table(heads('Libellé', 'Début', 'Fin', 'Statut', ''), years.map((y) => h('tr', {},
        cell(y.label), cell(fdate(y.start_date)), cell(fdate(y.end_date)), h('td', {}, state(FY, y.status)),
        rowMenu(y.label, !canWrite || y.status === 'cloture' ? [] : [
          y.status === 'ouvert' && { icon: 'Pencil', label: tr('Modifier'), run: () => yearForm(y) },
          (y.status === 'ouvert' || isDirection) && { icon: 'LockKeyhole', label: tr(y.status === 'ouvert' ? 'Verrouiller' : 'Rouvrir'), run: async () => {
            await api(`/accounting/fiscal-years/${y.id}/status`, { method: 'POST', body: { status: y.status === 'ouvert' ? 'verrouille' : 'ouvert' } });
            await loadRefs();
            await reload();
          } },
          isDirection && { icon: 'Archive', label: tr('Clôturer'), danger: true, run: async () => {
            if (!await ui.ask(tr('Clôturer définitivement cet exercice ? Les comptes de produits et charges seront soldés vers le résultat.'), { danger: true, confirmLabel: tr('Clôturer') })) return;
            const r = await api(`/accounting/fiscal-years/${y.id}/close`, { method: 'POST' });
            toast(`${tr('Résultat net')} : ${money(r.result)}`);
            await loadRefs();
            await reload();
          } },
        ])))) : nothing('Aucun exercice', 'CalendarRange')),
      ui.panel(ui.bar(tr('Verrouillage des périodes')), h('div', { class: 'st-filters' }, h('span', {}, tr('Verrouillé jusqu’au (inclus)')), lockDate, canWrite ? ui.button('LockKeyhole', tr('Verrouiller'), saveLock, 'sm') : '')),
      ui.panel(ui.bar(tr('Fiscalité et TVA'), canWrite ? ui.button('Check', tr('Valider'), saveTax, 'sm') : ''),
        h('div', { class: 'st-note' }, tr('Aucun taux n’est proposé par défaut : saisissez ceux validés par votre expert-comptable.')),
        h('div', { class: 'st-form st-pad' }, h('div', { class: 'st-grid' }, field('Régime TVA', regime), field('Périodicité de déclaration', periodicity), field('Identifiant fiscal', ifNumber), field('ICE', ice), field('Taxe professionnelle', tp), field('Taux de TVA applicables (séparés par ;)', rates)))));
    reload = settingsTab;
  }

  /* ================= navigation ================= */
  const TABS = {
    overview: ['Vue d’ensemble', overviewTab], journal: ['Journal comptable', journalTab], expenses: ['Dépenses et fournisseurs', expensesTab], treasury: ['Banque et caisse', treasuryTab],
    ledger: ['Grand livre et balance', ledgerTab], statements: ['États financiers', statementsTab], assets: ['Immobilisations', assetsTab], settings: ['Plan et paramètres', settingsTab],
  };
  async function open(name) {
    view.tab = name;
    actions.replaceChildren();
    body = h('div', {}, ui.loading());
    host.replaceChildren(body);
    const target = body;
    try { await TABS[name][1](); } catch (e) { target.replaceChildren(ui.failure(e.message, () => open(name))); }
  }

  // filtres d'exercice et de période, communs aux onglets
  const periodBar = h('div', { class: 'st-filters' });
  function drawPeriod() {
    const year = select([['', tr('Toutes les périodes')], ...years.map((y) => [y.id, y.label])], view.year, { 'aria-label': tr('Exercice') });
    const from = input('date', view.from, { 'aria-label': tr('Du'), title: tr('Du') });
    const to = input('date', view.to, { 'aria-label': tr('Au'), title: tr('Au') });
    year.addEventListener('change', () => {
      const y = years.find((x) => String(x.id) === year.value);
      Object.assign(view, { year: year.value, from: y?.start_date || '', to: y?.end_date || '' });
      from.value = view.from;
      to.value = view.to;
      run(() => open(view.tab));
    });
    [from, to].forEach((el) => el.addEventListener('change', () => {
      Object.assign(view, { year: '', from: from.value, to: to.value });
      year.value = '';
      run(() => open(view.tab));
    }));
    periodBar.replaceChildren(h('span', {}, tr('Exercice')), year, from, to);
  }
  drawPeriod();
  const tabs = ui.tabs(Object.entries(TABS).map(([k, [label]]) => [k, tr(label)]), view.tab, (name) => open(name));
  root.append(head, periodBar, tabs, host);
  await open(view.tab);
}
