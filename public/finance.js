/* Module Finances : vue d'ensemble, factures, encaissements, impayés et relances, tarifs, rapports. */
import { exportWorkbook } from './workbook.js';

const AR = {
  'Finances': 'المالية', 'Vue d’ensemble': 'نظرة عامة', 'Factures': 'الفواتير', 'Encaissements': 'الأداءات', 'Impayés et relances': 'المتأخرات والتذكير', 'Tarifs et frais': 'التعريفات والرسوم', 'Rapports': 'التقارير',
  'Année scolaire': 'السنة الدراسية', 'Toutes les années': 'كل السنوات', 'Total facturé': 'مجموع الفواتير', 'Facturé': 'المفوتر', 'Encaissé': 'المحصل', 'Reste à encaisser': 'الباقي للتحصيل', 'Impayés échus': 'المتأخرات', 'Taux de recouvrement': 'نسبة التحصيل',
  'Évolution mensuelle des encaissements': 'التطور الشهري للمداخيل', 'Répartition des revenus': 'توزيع المداخيل', 'Prochaines échéances': 'الآجال القادمة', 'Factures en retard': 'فواتير متأخرة', 'Aucune donnée': 'لا توجد بيانات', 'Mois': 'الشهر', 'Service': 'الخدمة',
  'Scolarité': 'التمدرس', 'Inscription': 'التسجيل', 'Réinscription': 'إعادة التسجيل', 'Transport': 'النقل', 'Cantine': 'المطعم', 'Assurance': 'التأمين', 'Fournitures': 'اللوازم', 'Activités': 'الأنشطة', 'Autre': 'أخرى',
  'Brouillon': 'مسودة', 'À payer': 'للأداء', 'Partiellement payée': 'مؤداة جزئيا', 'Payée': 'مؤداة', 'En retard': 'متأخرة', 'Annulée': 'ملغاة', 'Statut': 'الوضعية', 'Tous les statuts': 'كل الوضعيات', 'Classe': 'القسم', 'Toutes les classes': 'جميع الأقسام', 'Type de frais': 'نوع الرسوم', 'Tous les frais': 'كل الرسوم', 'Du': 'من', 'Au': 'إلى',
  'Élève, parent ou n° de facture': 'تلميذ أو ولي أمر أو رقم الفاتورة', 'Nouvelle facture': 'فاتورة جديدة', 'Générer les factures': 'إنشاء الفواتير', 'Exporter': 'تصدير', 'N°': 'الرقم', 'Élève': 'التلميذ', 'Libellé': 'البيان', 'Échéance': 'الأجل', 'Montant': 'المبلغ', 'Payé': 'المؤدى', 'Solde': 'الرصيد', 'Aucune facture': 'لا توجد فواتير', 'Lignes': 'الأسطر',
  'Consulter': 'عرض', 'Encaisser': 'استخلاص', 'Télécharger le PDF': 'تحميل PDF', 'Imprimer': 'طباعة', 'Consulter les paiements': 'عرض الأداءات', 'Envoyer au parent': 'إرسال إلى الولي', 'Relancer': 'تذكير', 'Émettre un avoir': 'إصدار إشعار دائن', 'Échéancier': 'جدول الأداء', 'Émettre la facture': 'إصدار الفاتورة', 'Annuler la facture': 'إلغاء الفاتورة', 'Plus d’actions': 'المزيد من الإجراءات',
  'Remise': 'تخفيض', 'Motif de la remise': 'سبب التخفيض', 'Enregistrer en brouillon': 'حفظ كمسودة', 'Facture créée': 'تم إنشاء الفاتورة', 'Portée': 'النطاق', 'Un élève': 'تلميذ واحد', 'Une classe': 'قسم', 'Un cycle': 'سلك', 'Tout l’établissement': 'المؤسسة كلها', 'Cycle': 'السلك', 'Première échéance': 'الأجل الأول', 'Tarif': 'التعريفة', 'Aperçu': 'معاينة', 'Générer': 'إنشاء', 'factures à créer': 'فواتير للإنشاء', 'élèves': 'تلاميذ', 'ignorées (déjà facturées)': 'متجاهلة (مفوترة)', 'factures créées': 'فواتير منشأة', 'Faites d’abord l’aperçu': 'قم بالمعاينة أولا',
  'Préscolaire': 'الأولي', 'Primaire': 'الابتدائي', 'Collège': 'الإعدادي', 'Lycée': 'الثانوي', 'Niveau': 'المستوى',
  'Mode': 'طريقة الأداء', 'Tous les modes': 'كل الطرق', 'Espèces': 'نقدا', 'Chèque': 'شيك', 'Virement': 'تحويل', 'Carte bancaire': 'بطاقة بنكية', 'Date': 'التاريخ', 'Référence': 'المرجع', 'À encaisser': 'للاستخلاص', 'Paiement enregistré': 'تم تسجيل الأداء', 'Reçu': 'الوصل', 'Reçu PDF': 'وصل PDF', 'Caissier': 'أمين الصندوق', 'Aucun paiement': 'لا توجد أداءات', 'Historique des paiements': 'سجل الأداءات', 'Rechercher un élève ou une famille': 'ابحث عن تلميذ أو أسرة', 'Aucune facture à régler': 'لا توجد فواتير للأداء', 'Encaisser la sélection': 'استخلاص المحدد', 'Sélectionnez au moins une facture': 'اختر فاتورة على الأقل', 'Reçu, référence, élève…': 'وصل، مرجع، تلميذ…',
  'Rembourser': 'استرداد', 'Chèque rejeté': 'شيك مرفوض', 'Annuler le paiement': 'إلغاء الأداء', 'Motif': 'السبب', 'Motif obligatoire': 'السبب إلزامي', 'Remboursé': 'مسترد', 'Annulé': 'ملغى', 'Rejeté': 'مرفوض', 'Remboursement enregistré': 'تم تسجيل الاسترداد', 'Avoir émis': 'تم إصدار الإشعار', 'Avoirs': 'إشعارات دائنة', 'Remboursements': 'المبالغ المستردة', 'Paiements': 'الأداءات', 'Net à payer': 'الصافي', 'Auteur': 'المستخدم',
  'Annuler cette facture ? Une écriture comptable inverse sera créée.': 'إلغاء الفاتورة؟ سيتم إنشاء قيد محاسبي عكسي.', 'Facture annulée': 'تم إلغاء الفاتورة', 'Émettre définitivement cette facture ?': 'إصدار هذه الفاتورة نهائيا؟', 'Enregistré': 'تم الحفظ',
  'Famille': 'الأسرة', 'Enfants': 'الأبناء', 'Montant dû': 'المبلغ المستحق', 'Jours de retard': 'أيام التأخر', 'Sans parent rattaché': 'بدون ولي أمر', 'Aucun impayé': 'لا توجد متأخرات', 'Canal': 'القناة', 'Relancer la sélection': 'تذكير المحدد', 'Sélectionnez au moins une famille': 'اختر أسرة على الأقل', 'Historique des relances': 'سجل التذكيرات', 'Aucune relance': 'لا توجد تذكيرات', 'Parent': 'ولي الأمر', 'En attente': 'في الانتظار', 'Envoyé': 'مرسل', 'Échec': 'فشل', 'Ouvrir WhatsApp': 'فتح واتساب', 'Marquer envoyé': 'تعليم كمرسل', 'ignorés': 'متجاهلة', 'en attente': 'في الانتظار', 'envoyés': 'مرسلة', 'échecs': 'فاشلة',
  'Mode file d’attente : aucun message n’est envoyé automatiquement.': 'وضع قائمة الانتظار: لا ترسل الرسائل تلقائيا.', 'Ajouter une ligne': 'إضافة سطر', 'Répartir en': 'التقسيم إلى', 'mensualités': 'أقساط شهرية', 'Laisser vide pour supprimer l’échéancier.': 'اتركه فارغا لحذف الجدول.',
  'Tarifs': 'التعريفات', 'Nouveau tarif': 'تعريفة جديدة', 'Modifier': 'تعديل', 'Supprimer': 'حذف', 'Aucun tarif': 'لا توجد تعريفات', 'Catégorie': 'الفئة', 'Nom personnalisé': 'اسم مخصص', 'Périodicité': 'الدورية', 'Mensuel': 'شهري', 'Trimestriel': 'فصلي', 'Annuel': 'سنوي', 'Nombre d’échéances': 'عدد الأقساط', 'Mois facturés': 'الأشهر المفوترة', 'Jour d’échéance': 'يوم الأجل', 'Supprimer ce tarif ? Les factures existantes sont conservées.': 'حذف التعريفة؟ تبقى الفواتير.',
  'Remises, bourses et exonérations': 'التخفيضات والمنح والإعفاءات', 'Nouvelle remise': 'تخفيض جديد', 'Réduction fratrie': 'تخفيض الإخوة', 'Bourse': 'منحة', 'Exonération': 'إعفاء', 'Type': 'النوع', 'Nom': 'الاسم', 'Valeur': 'القيمة', 'Pourcentage': 'نسبة مئوية', 'Montant fixe': 'مبلغ ثابت', 'À partir de l’enfant n°': 'ابتداء من الطفل رقم', 'Active': 'مفعلة', 'Inactive': 'معطلة', 'Activer': 'تفعيل', 'Désactiver': 'تعطيل', 'Aucune remise': 'لا توجد تخفيضات', 'Appliquées aux prochaines factures générées.': 'تطبق على الفواتير المنشأة لاحقا.',
  'Tarifs individuels': 'تعريفات فردية', 'Nouveau tarif individuel': 'تعريفة فردية جديدة', 'Tarif de base': 'التعريفة الأصلية', 'Aucun tarif individuel': 'لا توجد تعريفات فردية', 'Retirer': 'سحب',
  'Encaissements par période': 'الأداءات حسب الفترة', 'Revenus par service': 'المداخيل حسب الخدمة', 'Revenus par classe': 'المداخيل حسب القسم', 'Revenus par cycle': 'المداخيل حسب السلك', 'Prévisions d’encaissement': 'توقعات التحصيل', 'Rapport des impayés': 'تقرير المتأخرات', 'Par mode et caissier': 'حسب الطريقة وأمين الصندوق', 'Rapport': 'التقرير', 'Journalier': 'يومي', 'Mensuel ': 'شهري', 'Imprimer / PDF': 'طباعة / PDF',
  'Période': 'الفترة', 'Encaissé brut': 'المحصل الإجمالي', 'Net': 'الصافي', 'Reste': 'الباقي', 'Champ requis': 'حقل مطلوب',
};

const KIND = { scolarite: 'Scolarité', inscription: 'Inscription', transport: 'Transport', cantine: 'Cantine', assurance: 'Assurance', autre: 'Autre' };
const CATEGORY = { inscription: 'inscription', reinscription: 'inscription', scolarite: 'scolarite', transport: 'transport', cantine: 'cantine', assurance: 'assurance', fournitures: 'autre', activites: 'autre', autre: 'autre' };
const CATEGORY_LABEL = { ...KIND, reinscription: 'Réinscription', fournitures: 'Fournitures', activites: 'Activités' };
const STATUS = { brouillon: ['Brouillon', 'mut'], a_payer: ['À payer', 'mut'], partielle: ['Partiellement payée', 'warn'], payee: ['Payée', 'ok'], impayee: ['En retard', 'bad'], annulee: ['Annulée', 'mut'] };
const METHOD = { especes: 'Espèces', cheque: 'Chèque', virement: 'Virement', carte: 'Carte bancaire', autre: 'Autre' };
const CYCLES = { prescolaire: 'Préscolaire', primaire: 'Primaire', college: 'Collège', lycee: 'Lycée' };
const MSG_STATUS = { queued: ['En attente', 'warn'], sent: ['Envoyé', 'ok'], failed: ['Échec', 'bad'] };
const SCHOOL_MONTHS = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8];
const pad = (n) => String(n).padStart(2, '0');
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const toNumber = (v) => Number(String(v).replace(',', '.'));
const cents = (n) => Math.round(n * 100) / 100;
let currentTab = 'overview';

export async function renderFinance(root, arg, ctx) {
  const { h, api, can, fdate, pill, toast, lang, ui, money } = ctx;
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const family = can('parent', 'eleve');
  const canWrite = can('admin', 'directeur', 'comptable');
  const canMessage = can('admin', 'directeur', 'secretaire', 'comptable');
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  let uid = 0;
  const field = (label, input) => { const id = 'fin' + (++uid); input.id = id; return h('div', {}, h('label', { for: id }, tr(label)), input); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const select = (list, value, attrs = {}) => { const s = h('select', attrs, ...list.map(([v, l]) => h('option', { value: v }, l))); s.value = String(value ?? list[0]?.[0] ?? ''); return s; };
  const entries = (map) => Object.entries(map).map(([k, v]) => [k, tr(Array.isArray(v) ? v[0] : v)]);
  const check = (label, checked) => { const box = h('input', { type: 'checkbox' }); box.checked = !!checked; return { box, node: h('label', { class: 'tt2-check' }, box, label) }; };
  const query = (obj) => new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== '' && v != null)).toString();
  const right = (v) => h('td', { class: 'right' }, v);
  const rowMenu = (label, items) => h('td', {}, h('div', { class: 'st-row-actions' }, items.filter(Boolean).length ? ui.more(`${tr('Plus d’actions')} · ${label}`, items) : ''));
  const heads = (...list) => list.map((x) => (Array.isArray(x) ? [tr(x[0]), x[1]] : x ? tr(x) : ''));
  const statusPill = (s) => pill(tr(STATUS[s][0]), STATUS[s][1]);
  const openPdf = (url) => window.open(url, '_blank', 'noopener');
  const downloadPdf = (url, name) => { const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); };
  const link = (url, label) => h('a', { class: 'ui-link', href: url, target: '_blank', rel: 'noopener' }, label);
  const debounce = (fn) => { let timer; return () => { clearTimeout(timer); timer = setTimeout(fn, 300); }; };
  const exportRows = (rows, name, format) => (format === 'csv'
    ? ui.download(`${name}-${localToday()}.csv`, ui.toCsv(rows))
    : exportWorkbook(rows, name.slice(0, 31), lang() === 'ar', `${name}-${localToday()}.xlsx`));

  let years = [], classes = [], levels = [], config = { channels: ['sms', 'whatsapp'], messaging: 'outbox' };
  if (!family) {
    [years, classes, levels] = await Promise.all(['/years', '/classes', '/levels'].map((p) => api(p).catch(() => [])));
  }
  try { config = await api('/finance/config'); } catch { /* valeurs par défaut */ }
  const levelName = (id) => levels.find((l) => l.id === id)?.name || '—';
  const yearSel = select([['', tr('Toutes les années')], ...years.map((y) => [y.id, y.label])], years.find((y) => y.current)?.id ?? '', { 'aria-label': tr('Année scolaire') });
  const channelSel = () => select(config.channels.map((c) => [c, c === 'sms' ? 'SMS' : 'WhatsApp']), config.channels.includes('whatsapp') ? 'whatsapp' : config.channels[0], { 'aria-label': tr('Canal') });
  const studentOptions = async () => (await api('/students?limit=5000')).map((s) => [s.id, `${s.last_name} ${s.first_name}`]);
  const messageSummary = (r) => `${r.queued} ${tr('en attente')} · ${r.sent} ${tr('envoyés')} · ${r.failed} ${tr('échecs')} · ${r.skipped || 0} ${tr('ignorés')}`;

  const host = h('div');
  let body = h('div');
  const head = ui.head(tr('Finances'), '');
  const actions = head.lastChild;
  let reload = async () => {};

  /* ================= actions sur les factures ================= */
  async function collect(invoices, after) {
    const amounts = invoices.map((i) => input('number', i.balance.toFixed(2), { step: '0.01', min: '0.01', max: i.balance.toFixed(2), 'aria-label': `${tr('Montant')} ${i.number}` }));
    const method = select(Object.entries(METHOD).filter(([k]) => k !== 'autre').map(([k, v]) => [k, tr(v)]), 'especes');
    const date = input('date', localToday(), { max: localToday() });
    const reference = input('text', '');
    const total = h('b');
    const sum = () => { total.textContent = money(amounts.reduce((n, a) => n + (toNumber(a.value) || 0), 0)); };
    amounts.forEach((a) => a.addEventListener('input', sum));
    sum();
    const requestKey = newKey();
    ui.form({ title: tr('Encaisser'), drawer: true, saveLabel: tr('Encaisser'), nodes: [
      ui.table(heads('N°', ['Solde', 'right'], 'À encaisser'), invoices.map((i, n) => h('tr', {}, h('td', {}, `${i.number} · ${i.label}`), right(money(i.balance)), h('td', {}, amounts[n])))),
      h('p', {}, `${tr('Montant')} : `, total), h('div', { class: 'st-grid' }, field('Mode', method), field('Date', date)), field('Référence', reference),
    ], onSave: async () => {
      const allocations = invoices.map((i, n) => ({ invoice_id: i.id, amount: toNumber(amounts[n].value) })).filter((a) => a.amount > 0);
      const r = await api('/finance/payments', { method: 'POST', body: { allocations, method: method.value, paid_on: date.value, reference: reference.value.trim(), request_key: requestKey } });
      toast(tr('Paiement enregistré'));
      ui.form({ title: `${tr('Reçu')} ${r.receipt_no}`, nodes: [h('p', {}, tr('Paiement enregistré')), link(`/api/pdf/recu/${r.id}`, tr('Reçu PDF'))] });
      await (after || reload)();
    } });
  }

  function refund(p, after) {
    const left = cents(p.amount - p.refunded);
    const amount = input('number', left.toFixed(2), { step: '0.01', min: '0.01', max: left.toFixed(2) });
    const method = select(entries(METHOD), p.method);
    const reason = input('text', '');
    const requestKey = newKey();
    ui.form({ title: `${tr('Rembourser')} · ${p.receipt_no || p.id}`, saveLabel: tr('Rembourser'), nodes: [field('Montant', amount), field('Mode', method), field('Motif', reason)], onSave: async () => {
      await api(`/payments/${p.id}/refunds`, { method: 'POST', body: { amount: toNumber(amount.value), method: method.value, reason: reason.value, request_key: requestKey } });
      toast(tr('Remboursement enregistré'));
      await after();
    } });
  }
  async function voidPayment(p, kind, after) {
    const title = tr(kind === 'rejet' ? 'Chèque rejeté' : 'Annuler le paiement');
    const reason = await ui.askText(tr('Motif'), { title, confirmLabel: title, danger: true });
    if (!reason) return;
    await api(`/payments/${p.id}/cancel`, { method: 'POST', body: { reason, kind } });
    toast(tr('Enregistré'));
    await after();
  }
  const paymentItems = (p, after) => [
    !p.voided_at && { icon: 'FileText', label: tr('Reçu PDF'), run: () => openPdf(`/api/pdf/recu/${p.id}`) },
    canWrite && !p.voided_at && p.refunded < p.amount && { icon: 'Undo2', label: tr('Rembourser'), run: () => refund(p, after) },
    canWrite && !p.voided_at && !p.refunded && p.method === 'cheque' && { icon: 'CircleAlert', label: tr('Chèque rejeté'), danger: true, run: () => voidPayment(p, 'rejet', after) },
    canWrite && !p.voided_at && !p.refunded && { icon: 'Ban', label: tr('Annuler le paiement'), danger: true, run: () => voidPayment(p, 'annulation', after) },
  ];
  const paymentState = (p) => (p.voided_at ? pill(tr(p.void_kind === 'rejet' ? 'Rejeté' : 'Annulé'), 'bad') : p.refunded ? pill(`${tr('Remboursé')} ${money(p.refunded)}`, 'warn') : '');

  function invoiceSheet(d) {
    const i = d.invoice;
    return h('div', {},
      h('div', { class: 'st-kpis' }, ...[['Net à payer', i.due_total], ['Payé', i.paid], ['Solde', i.balance]].map(([l, v]) => h('div', {}, h('span', {}, tr(l)), h('b', {}, money(v))))),
      h('table', { class: 'st-mini' }, h('tbody', {}, ...[['Élève', `${i.last_name} ${i.first_name}${i.class_name ? ` · ${i.class_name}` : ''}`], ['Libellé', i.label], ['Type de frais', tr(KIND[i.kind] || 'Autre')],
        ['Échéance', fdate(i.eff_due)], ['Montant', money(i.amount)], ...(i.discount ? [['Remise', `${money(i.discount)}${i.discount_note ? ` · ${i.discount_note}` : ''}`]] : []),
        ...(i.cancel_reason ? [['Motif', i.cancel_reason]] : [])].map(([l, v]) => h('tr', {}, h('th', {}, tr(l)), h('td', {}, v))), h('tr', {}, h('th', {}, tr('Statut')), h('td', {}, statusPill(i.status))))));
  }
  async function detail(row) {
    const d = await api(`/invoices/${row.id}/detail`);
    let close = () => {};
    const after = async () => { close(); await reload(); };
    const section = (title, list, columns, line) => (list.length ? h('div', { class: 'st-section' }, h('h3', {}, tr(title)), ui.table(heads(...columns), list.map(line))) : '');
    close = ui.form({ title: d.invoice.number, drawer: true, nodes: [
      invoiceSheet(d),
      section('Paiements', d.payments, ['Date', ['Montant', 'right'], 'Mode', 'Caissier', ''], (p) => h('tr', {}, h('td', {}, fdate(p.paid_on), h('div', { class: 'st-muted' }, p.receipt_no || '', p.reference ? ` · ${p.reference}` : '')), right(money(p.amount)),
        h('td', {}, tr(METHOD[p.method]), ' ', paymentState(p)), h('td', {}, p.cashier || '—'), rowMenu(p.receipt_no || p.id, paymentItems(p, after)))),
      section('Remboursements', d.refunds, ['N°', 'Date', ['Montant', 'right'], 'Motif'], (r) => h('tr', {}, h('td', {}, r.number), h('td', {}, fdate(r.refunded_on)), right(money(r.amount)), h('td', {}, r.reason))),
      section('Avoirs', d.credit_notes, ['N°', 'Date', ['Montant', 'right'], 'Motif'], (a) => h('tr', {}, h('td', {}, link(`/api/pdf/avoir/${a.id}`, a.number)), h('td', {}, fdate(a.issued_on)), right(money(a.amount)), h('td', {}, a.reason))),
      section('Échéancier', d.installments, ['Échéance', ['Montant', 'right']], (x) => h('tr', {}, h('td', {}, fdate(x.due_date)), right(money(x.amount)))),
    ] });
  }

  async function installments(row) {
    const d = await api(`/invoices/${row.id}/detail`);
    const balance = d.invoice.balance;
    const list = h('div');
    const addRow = (date = '', amount = '') => {
      const line = h('div', { class: 'st-assign-row' }, input('date', date, { 'aria-label': tr('Échéance') }), input('number', amount, { step: '0.01', min: '0.01', 'aria-label': tr('Montant') }));
      line.append(ui.iconButton('X', tr('Retirer'), () => line.remove()));
      list.append(line);
    };
    d.installments.forEach((x) => addRow(x.due_date, x.amount));
    const count = input('number', 3, { min: 2, max: 24, 'aria-label': tr('mensualités') });
    const split = () => {
      const n = Math.min(24, Math.max(2, Math.floor(toNumber(count.value)) || 2));
      const part = Math.floor((balance * 100) / n) / 100;
      const [y, m, day] = localToday().split('-').map(Number);
      list.replaceChildren();
      for (let i = 1; i <= n; i++) {
        const when = new Date(Date.UTC(y, m - 1 + i, Math.min(day, 28))).toISOString().slice(0, 10);
        addRow(when, (i === n ? cents(balance - part * (n - 1)) : part).toFixed(2));
      }
    };
    ui.form({ title: `${tr('Échéancier')} · ${row.number}`, drawer: true, nodes: [
      h('p', {}, `${tr('Solde')} : ${money(balance)}. ${tr('Laisser vide pour supprimer l’échéancier.')}`),
      h('div', { class: 'st-filters' }, h('span', {}, tr('Répartir en')), count, h('span', {}, tr('mensualités')), ui.button('CalendarRange', tr('Générer'), split, 'sm'), ui.button('Plus', tr('Ajouter une ligne'), () => addRow(), 'sm')),
      list,
    ], onSave: async () => {
      const values = [...list.children].map((line) => { const [a, b] = line.querySelectorAll('input'); return { due_date: a.value, amount: toNumber(b.value) }; });
      await api(`/invoices/${row.id}/schedule`, { method: 'PUT', body: { installments: values } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }

  function creditNote(row) {
    const amount = input('number', row.balance.toFixed(2), { step: '0.01', min: '0.01', max: row.balance.toFixed(2) });
    const reason = input('text', '');
    const requestKey = newKey();
    ui.form({ title: `${tr('Émettre un avoir')} · ${row.number}`, saveLabel: tr('Émettre un avoir'), nodes: [field('Montant', amount), field('Motif', reason)], onSave: async () => {
      await api(`/invoices/${row.id}/credit-notes`, { method: 'POST', body: { amount: toNumber(amount.value), reason: reason.value, request_key: requestKey } });
      toast(tr('Avoir émis'));
      await reload();
    } });
  }
  function sendMessage(row, kind) {
    const channel = channelSel();
    const title = tr(kind === 'reminder' ? 'Relancer' : 'Envoyer au parent');
    ui.form({ title: `${title} · ${row.number}`, saveLabel: title, nodes: [field('Canal', channel), config.messaging === 'outbox' ? h('p', { class: 'st-muted' }, tr('Mode file d’attente : aucun message n’est envoyé automatiquement.')) : ''], onSave: async () => {
      const r = kind === 'reminder'
        ? await api('/finance/reminders', { method: 'POST', body: { channel: channel.value, student_ids: [row.student_id] } })
        : await api(`/invoices/${row.id}/notify`, { method: 'POST', body: { channel: channel.value } });
      toast(messageSummary(r));
    } });
  }
  async function cancelInvoice(row) {
    const reason = await ui.askText(tr('Annuler cette facture ? Une écriture comptable inverse sera créée.'), { title: tr('Annuler la facture'), confirmLabel: tr('Annuler la facture'), danger: true });
    if (!reason) return;
    await api(`/invoices/${row.id}/cancel`, { method: 'POST', body: { reason } });
    toast(tr('Facture annulée'));
    await reload();
  }
  const invoiceItems = (i) => {
    const live = i.status !== 'annulee' && i.status !== 'brouillon';
    return [
      { icon: 'Eye', label: tr('Consulter'), run: () => detail(i) },
      canWrite && i.status === 'brouillon' && { icon: 'Check', label: tr('Émettre la facture'), run: async () => { if (!await ui.ask(tr('Émettre définitivement cette facture ?'))) return; await api(`/invoices/${i.id}/issue`, { method: 'POST' }); await reload(); } },
      canWrite && live && i.balance > 0 && { icon: 'Banknote', label: tr('Encaisser'), run: () => collect([i]) },
      { icon: 'FileDown', label: tr('Télécharger le PDF'), run: () => downloadPdf(`/api/pdf/facture/${i.id}`, `facture-${i.number}.pdf`) },
      { icon: 'Printer', label: tr('Imprimer'), run: async () => { const d = await api(`/invoices/${i.id}/detail`); ui.printSheet(h('div', {}, h('h2', {}, i.number), invoiceSheet(d))); } },
      i.paid > 0 && { icon: 'Wallet', label: tr('Consulter les paiements'), run: () => detail(i) },
      canMessage && live && { icon: 'Bell', label: tr('Envoyer au parent'), run: () => sendMessage(i, 'invoice') },
      canMessage && i.overdue > 0 && { icon: 'Clock3', label: tr('Relancer'), run: () => sendMessage(i, 'reminder') },
      canWrite && live && i.balance > 0 && { icon: 'FileText', label: tr('Émettre un avoir'), run: () => creditNote(i) },
      canWrite && live && i.balance > 0 && { icon: 'CalendarRange', label: tr('Échéancier'), run: () => installments(i) },
      canWrite && i.status !== 'annulee' && i.paid === 0 && '-',
      canWrite && i.status !== 'annulee' && i.paid === 0 && { icon: 'Trash2', label: tr('Annuler la facture'), danger: true, run: () => cancelInvoice(i) },
    ].filter(Boolean);
  };

  async function newInvoice() {
    const student = select(await studentOptions(), '');
    const label = input('text', ''), amount = input('number', '', { step: '0.01', min: '0.01' }), discount = input('number', '', { step: '0.01', min: '0' });
    const note = input('text', ''), due = input('date', localToday()), kind = select(entries(KIND), 'scolarite');
    const draft = check(tr('Enregistrer en brouillon'));
    const requestKey = newKey();
    ui.form({ title: tr('Nouvelle facture'), drawer: true, nodes: [field('Élève', student), field('Libellé', label), h('div', { class: 'st-grid' }, field('Type de frais', kind), field('Échéance', due), field('Montant', amount), field('Remise', discount)), field('Motif de la remise', note), draft.node], onSave: async () => {
      await api('/invoices', { method: 'POST', body: { student_id: Number(student.value), label: label.value, amount: toNumber(amount.value), discount: discount.value ? toNumber(discount.value) : 0, discount_note: note.value, due_date: due.value, kind: kind.value, draft: draft.box.checked, check_duplicate: true, request_key: requestKey } });
      toast(tr('Facture créée'));
      await reload();
    } });
  }

  async function generate() {
    const [plans, students] = await Promise.all([api('/fee_plans'), studentOptions()]);
    const scope = select([['class', tr('Une classe')], ['student', tr('Un élève')], ['cycle', tr('Un cycle')], ['all', tr('Tout l’établissement')]], 'class');
    const student = select(students, ''), cls = select(classes.map((c) => [c.id, c.name]), ''), cycle = select(entries(CYCLES), 'primaire');
    const planKeys = [...new Map(plans.map((p) => [`${p.kind}|${p.category || ''}`, tr(CATEGORY_LABEL[p.category] || p.category || KIND[p.kind])])).entries()];
    const kind = select(planKeys, ''), first = input('date', localToday());
    const draft = check(tr('Enregistrer en brouillon'));
    const preview = h('div');
    const targets = { student: field('Élève', student), class: field('Classe', cls), cycle: field('Cycle', cycle) };
    const show = () => { for (const [k, node] of Object.entries(targets)) node.hidden = scope.value !== k; preview.replaceChildren(); };
    const payload = () => {
      const [k, category] = kind.value.split('|');
      const target = scope.value === 'student' ? { student_id: Number(student.value) } : scope.value === 'class' ? { class_id: Number(cls.value) } : scope.value === 'cycle' ? { cycle: cycle.value } : {};
      return { kind: k, category, first_due: first.value, ...target };
    };
    let previewed = '';
    const doPreview = () => run(async () => {
      const r = await api('/invoices/generate', { method: 'POST', body: { ...payload(), preview: true } });
      previewed = JSON.stringify(payload());
      preview.replaceChildren(h('p', {}, h('b', {}, `${r.count} ${tr('factures à créer')}`), ` · ${r.students} ${tr('élèves')} · ${money(r.total)}${r.discount ? ` · ${tr('Remise')} ${money(r.discount)}` : ''} · ${r.skipped} ${tr('ignorées (déjà facturées)')}`),
        r.lines.length ? ui.table(heads('Élève', 'Libellé', 'Échéance', ['Montant', 'right'], ['Remise', 'right']), r.lines.map((x) => h('tr', {}, h('td', {}, x.student, h('div', { class: 'st-muted' }, x.class_name)), h('td', {}, x.label), h('td', {}, fdate(x.due_date)), right(money(x.amount)), right(x.discount ? money(x.discount) : '—')))) : '');
    });
    [scope, student, cls, cycle, kind, first].forEach((e) => e.addEventListener('change', show));
    show();
    ui.form({ title: tr('Générer les factures'), drawer: true, saveLabel: tr('Générer'), nodes: [field('Portée', scope), ...Object.values(targets), h('div', { class: 'st-grid' }, field('Type de frais', kind), field('Première échéance', first)), draft.node, h('div', {}, ui.button('Eye', tr('Aperçu'), doPreview, 'sm')), preview], onSave: async () => {
      if (previewed !== JSON.stringify(payload()) || !preview.childNodes.length) throw new Error(tr('Faites d’abord l’aperçu'));
      const r = await api('/invoices/generate', { method: 'POST', body: { ...payload(), draft: draft.box.checked } });
      toast(`${r.created} ${tr('factures créées')}`);
      await reload();
    } });
  }

  /* ================= vue d'ensemble ================= */
  async function overview() {
    const view = body; // une réponse tardive ne doit pas écraser un autre onglet
    const s = await api(`/finance/summary?${query({ year_id: yearSel.value })}`);
    const nothing = () => ui.empty(tr('Aucune donnée'), '', 'Banknote');
    const max = Math.max(1, ...s.by_month.map((m) => m.total));
    const dueTable = (title, rows, late) => ui.panel(ui.bar(tr(title)), rows.length ? ui.table(heads('Élève', 'Échéance', ['Solde', 'right']), rows.map((i) => h('tr', {},
      h('td', {}, `${i.last_name} ${i.first_name}`, h('div', { class: 'st-muted' }, `${i.number} · ${i.label}`)), h('td', {}, fdate(i.eff_due), late ? h('div', { class: 'st-muted' }, `+${i.days_late} j`) : ''), right(money(late ? i.overdue : i.balance))))) : nothing());
    view.replaceChildren(
      ui.metrics(ui.metric('FileText', tr('Total facturé'), money(s.billed)), ui.metric('Banknote', tr('Encaissé'), money(s.collected)), ui.metric('Wallet', tr('Reste à encaisser'), money(s.outstanding)),
        ui.metric('CircleAlert', tr('Impayés échus'), money(s.overdue_amount), `${s.overdue_count} ${tr('Factures')}`), ui.metric('Check', tr('Taux de recouvrement'), s.recovery_rate == null ? '—' : `${s.recovery_rate.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`)),
      h('div', { class: 'st-two' },
        ui.panel(ui.bar(tr('Évolution mensuelle des encaissements')), s.by_month.length ? ui.table(heads('Mois', '', ['Encaissé', 'right']), s.by_month.map((m) => h('tr', {}, h('td', {}, m.month), h('td', {}, h('progress', { max, value: m.total, 'aria-label': m.month })), right(money(m.total))))) : nothing()),
        ui.panel(ui.bar(tr('Répartition des revenus')), s.by_kind.length ? ui.table(heads('Service', ['Facturé', 'right'], ['Encaissé', 'right']), s.by_kind.map((k) => h('tr', {}, h('td', {}, tr(KIND[k.kind] || 'Autre')), right(money(k.billed)), right(money(k.collected))))) : nothing())),
      h('div', { class: 'st-two' }, dueTable('Prochaines échéances', s.upcoming, false), dueTable('Factures en retard', s.late, true)));
  }

  /* ================= factures ================= */
  const filters = { q: '', class_id: '', kind: '', status: '', from: '', to: '', size: 25, offset: 0 };
  async function invoicesTab() {
    const box = h('div'), foot = h('div');
    const search = input('search', filters.q, { placeholder: tr('Élève, parent ou n° de facture'), 'aria-label': tr('Élève, parent ou n° de facture') });
    const bind = (el, name) => { el.addEventListener('change', () => { filters[name] = el.value; filters.offset = 0; run(draw); }); return el; };
    const cls = bind(select([['', tr('Toutes les classes')], ...classes.map((c) => [c.id, c.name])], filters.class_id, { 'aria-label': tr('Classe') }), 'class_id');
    const kind = bind(select([['', tr('Tous les frais')], ...entries(KIND)], filters.kind, { 'aria-label': tr('Type de frais') }), 'kind');
    const status = bind(select([['', tr('Tous les statuts')], ...entries(STATUS).filter(([k]) => !family || k !== 'brouillon')], filters.status, { 'aria-label': tr('Statut') }), 'status');
    const from = bind(input('date', filters.from, { 'aria-label': tr('Du'), title: tr('Du') }), 'from');
    const to = bind(input('date', filters.to, { 'aria-label': tr('Au'), title: tr('Au') }), 'to');
    const size = select([[25, '25'], [50, '50'], [100, '100']], filters.size, { 'aria-label': tr('Lignes') });
    size.addEventListener('change', () => { filters.size = Number(size.value); filters.offset = 0; run(draw); });
    search.addEventListener('input', debounce(() => { filters.q = search.value; filters.offset = 0; run(draw); }));
    const params = (extra) => query({ q: filters.q, class_id: filters.class_id, kind: filters.kind, status: filters.status, from: filters.from, to: filters.to, year_id: family ? '' : yearSel.value, all: '1', ...extra });
    const exportAll = (format) => run(async () => {
      const rows = await api(`/invoices?${params({ limit: 10000 })}`);
      exportRows([heads('N°', 'Élève', 'Classe', 'Libellé', 'Échéance', 'Montant', 'Payé', 'Solde', 'Statut'),
        ...rows.map((i) => [i.number, `${i.last_name} ${i.first_name}`, i.class_name || '', i.label, i.eff_due, i.due_total, i.paid, i.balance, tr(STATUS[i.status][0])])], 'factures', format);
    });
    actions.replaceChildren(...(family ? [] : [
      canWrite ? ui.button('Plus', tr('Nouvelle facture'), () => run(newInvoice)) : '',
      canWrite ? ui.button('FileText', tr('Générer les factures'), () => run(generate), 'primary') : '',
      ui.button('FileSpreadsheet', `${tr('Exporter')} Excel`, () => exportAll('xlsx')),
      ui.button('Download', 'CSV', () => exportAll('csv')),
    ]));
    body.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, ...(family ? [status] : [ui.search(search), cls, kind, status, from, to]), h('span', { class: 'st-spacer' }), size), box, foot));
    async function draw() {
      const rows = await api(`/invoices?${params({ limit: filters.size, offset: filters.offset })}`);
      head.subtitle.textContent = `${rows.total ?? rows.length} ${tr('Factures')}`;
      foot.replaceChildren(ui.pagination({ total: rows.total, offset: filters.offset, size: filters.size, go: (o) => { filters.offset = o; run(draw); } }));
      if (!rows.length) { box.replaceChildren(ui.empty(tr('Aucune facture'), '', 'Banknote')); return; }
      box.replaceChildren(ui.table(heads('N°', 'Élève', 'Libellé', 'Échéance', ['Montant', 'right'], ['Payé', 'right'], ['Solde', 'right'], 'Statut', ''), rows.map((i) => h('tr', {},
        h('td', {}, i.number), h('td', {}, `${i.last_name} ${i.first_name}`), h('td', {}, i.label), h('td', {}, fdate(i.eff_due)), right(money(i.due_total)), right(money(i.paid)), right(money(i.balance)), h('td', {}, statusPill(i.status)), rowMenu(i.number, invoiceItems(i))))));
    }
    reload = draw;
    await draw();
  }

  /* ================= encaissements ================= */
  const history = { q: '', method: '', from: '', to: '', offset: 0 };
  let familySearch = '';
  async function collectTab() {
    const found = h('div'), box = h('div'), foot = h('div');
    const search = input('search', familySearch, { placeholder: tr('Rechercher un élève ou une famille'), 'aria-label': tr('Rechercher un élève ou une famille') });
    async function families() {
      familySearch = search.value.trim();
      if (familySearch.length < 2) { found.replaceChildren(); return; }
      const list = await api(`/finance/families?${query({ q: familySearch })}`);
      if (!list.length) { found.replaceChildren(ui.empty(tr('Aucune facture à régler'), '', 'Banknote')); return; }
      found.replaceChildren(...list.map((f) => {
        const picks = f.invoices.map(() => { const c = h('input', { type: 'checkbox' }); c.checked = true; return c; });
        return h('div', {}, ui.bar(`${f.parents.map((p) => p.name).join(', ') || tr('Sans parent rattaché')} — ${f.students.map((s) => s.name).join(', ')} · ${money(f.balance)}`,
          canWrite ? ui.button('Banknote', tr('Encaisser la sélection'), () => run(async () => {
            const chosen = f.invoices.filter((_, n) => picks[n].checked);
            if (!chosen.length) throw new Error(tr('Sélectionnez au moins une facture'));
            await collect(chosen);
          }), 'sm primary') : ''),
        ui.table(heads('', 'N°', 'Élève', 'Libellé', 'Échéance', ['Solde', 'right'], 'Statut'), f.invoices.map((i, n) => { picks[n].setAttribute('aria-label', i.number); return h('tr', {}, h('td', {}, canWrite ? picks[n] : ''), h('td', {}, i.number), h('td', {}, `${i.last_name} ${i.first_name}`), h('td', {}, i.label), h('td', {}, fdate(i.eff_due)), right(money(i.balance)), h('td', {}, statusPill(i.status))); })));
      }));
    }
    async function draw() {
      const rows = await api(`/finance/payments?${query({ ...history, year_id: yearSel.value, limit: 25 })}`);
      foot.replaceChildren(ui.pagination({ total: rows.total, offset: history.offset, size: 25, go: (o) => { history.offset = o; run(draw); } }));
      box.replaceChildren(rows.length ? ui.table(heads('Reçu', 'Date', 'Élève', 'N°', ['Montant', 'right'], 'Mode', 'Référence', 'Caissier', 'Statut', ''), rows.map((p) => h('tr', {},
        h('td', {}, p.receipt_no || '—'), h('td', {}, fdate(p.paid_on)), h('td', {}, p.student), h('td', {}, p.number), right(money(p.amount)), h('td', {}, tr(METHOD[p.method])), h('td', {}, p.reference || '—'), h('td', {}, p.cashier || '—'), h('td', {}, paymentState(p)),
        rowMenu(p.receipt_no || p.id, paymentItems(p, reload))))) : ui.empty(tr('Aucun paiement'), '', 'Banknote'));
    }
    const bind = (el, name, event = 'change') => { el.addEventListener(event, debounce(() => { history[name] = el.value; history.offset = 0; run(draw); })); return el; };
    search.addEventListener('input', debounce(() => run(families)));
    body.replaceChildren(
      ui.panel(h('div', { class: 'st-filters' }, ui.search(search)), found),
      ui.panel(ui.bar(tr('Historique des paiements')), h('div', { class: 'st-filters' },
        ui.search(bind(input('search', history.q, { placeholder: tr('Reçu, référence, élève…'), 'aria-label': tr('Reçu, référence, élève…') }), 'q', 'input')),
        bind(select([['', tr('Tous les modes')], ...entries(METHOD)], history.method, { 'aria-label': tr('Mode') }), 'method'),
        bind(input('date', history.from, { 'aria-label': tr('Du') }), 'from'), bind(input('date', history.to, { 'aria-label': tr('Au') }), 'to')), box, foot));
    reload = async () => { await families(); await draw(); };
    await reload();
  }

  /* ================= impayés et relances ================= */
  const late = { class_id: '', offset: 0, history: 0 };
  async function overdueTab() {
    const box = h('div'), foot = h('div'), log = h('div'), logFoot = h('div');
    const channel = channelSel();
    const cls = select([['', tr('Toutes les classes')], ...classes.map((c) => [c.id, c.name])], late.class_id, { 'aria-label': tr('Classe') });
    cls.addEventListener('change', () => { late.class_id = cls.value; late.offset = 0; run(draw); });
    let picked = [];
    const remind = async (ids) => {
      if (!ids.length) throw new Error(tr('Sélectionnez au moins une famille'));
      toast(messageSummary(await api('/finance/reminders', { method: 'POST', body: { channel: channel.value, student_ids: ids } })));
      await drawLog();
    };
    async function draw() {
      const rows = await api(`/finance/overdue?${query({ class_id: late.class_id, year_id: yearSel.value, limit: 25, offset: late.offset })}`);
      foot.replaceChildren(ui.pagination({ total: rows.total, offset: late.offset, size: 25, go: (o) => { late.offset = o; run(draw); } }));
      picked = rows.map((f) => ({ family: f, box: h('input', { type: 'checkbox', 'aria-label': f.students.map((s) => s.name).join(', ') }) }));
      box.replaceChildren(rows.length ? ui.table(heads('', 'Famille', 'Enfants', 'Factures', ['Montant dû', 'right'], ['Jours de retard', 'right'], ''), picked.map(({ family: f, box: c }) => {
        const names = f.students.map((s) => s.name).join(', ');
        return h('tr', {}, h('td', {}, canMessage ? c : ''), h('td', {}, f.parents.length ? f.parents.map((p) => h('div', {}, p.name, h('span', { class: 'st-muted' }, p.phone ? ` · ${p.phone}` : ''))) : tr('Sans parent rattaché')),
          h('td', {}, names), h('td', {}, String(f.invoices.length)), right(money(f.overdue)), right(String(f.days)),
          rowMenu(names, [canMessage && { icon: 'Bell', label: tr('Relancer'), run: () => remind(f.students.map((s) => s.id)) },
            canWrite && { icon: 'Banknote', label: tr('Encaisser'), run: () => collect(f.invoices) },
            ...(canWrite ? f.invoices.slice(0, 10).map((i) => ({ icon: 'CalendarRange', label: `${tr('Échéancier')} ${i.number}`, run: () => installments(i) })) : []),
            ...f.invoices.slice(0, 10).map((i) => ({ icon: 'Eye', label: `${tr('Consulter')} ${i.number}`, run: () => detail(i) }))].filter(Boolean)));
      })) : ui.empty(tr('Aucun impayé'), '', 'Check'));
    }
    async function drawLog() {
      if (!canMessage) return;
      const rows = await api(`/finance/reminders?${query({ limit: 25, offset: late.history })}`);
      logFoot.replaceChildren(ui.pagination({ total: rows.total, offset: late.history, size: 25, go: (o) => { late.history = o; run(drawLog); } }));
      log.replaceChildren(rows.length ? ui.table(heads('Date', 'Parent', 'Élève', 'Canal', 'Statut', 'Auteur', ''), rows.map((m) => h('tr', {},
        h('td', {}, fdate(m.created_at.slice(0, 10))), h('td', {}, m.parent || '—'), h('td', {}, m.student || '—'), h('td', {}, m.channel === 'sms' ? 'SMS' : 'WhatsApp'),
        h('td', {}, pill(tr(MSG_STATUS[m.status][0]), MSG_STATUS[m.status][1]), m.error ? h('div', { class: 'st-muted' }, m.error) : ''), h('td', {}, m.author || '—'),
        h('td', {}, m.link ? link(m.link, tr('Ouvrir WhatsApp')) : '', m.status === 'queued' ? ui.button('Check', tr('Marquer envoyé'), () => run(async () => { await api(`/messages/${m.id}/mark-sent`, { method: 'POST' }); await drawLog(); }), 'sm') : '')))) : ui.empty(tr('Aucune relance'), '', 'Bell'));
    }
    body.replaceChildren(
      ui.panel(h('div', { class: 'st-filters' }, cls, h('span', { class: 'st-spacer' }), ...(canMessage ? [channel, ui.button('Bell', tr('Relancer la sélection'), () => run(() => remind(picked.filter((p) => p.box.checked).flatMap((p) => p.family.students.map((s) => s.id)))), 'sm primary')] : [])),
        canMessage && config.messaging === 'outbox' ? h('div', { class: 'st-note' }, tr('Mode file d’attente : aucun message n’est envoyé automatiquement.')) : '', box, foot),
      canMessage ? ui.panel(ui.bar(tr('Historique des relances')), log, logFoot) : '');
    reload = async () => { await draw(); await drawLog(); };
    await reload();
  }

  /* ================= tarifs et frais ================= */
  function planForm(plan) {
    const scope = select([['level', tr('Niveau')], ['cycle', tr('Cycle')]], 'level');
    const level = select(levels.map((l) => [l.id, l.name]), plan?.level_id ?? levels[0]?.id), cycle = select(entries(CYCLES), 'primaire');
    const category = select(Object.keys(CATEGORY).map((k) => [k, tr(CATEGORY_LABEL[k])]), plan ? (CATEGORY[plan.category] ? plan.category : plan.category ? 'autre' : plan.kind) : 'scolarite');
    const custom = input('text', plan?.category && !CATEGORY[plan.category] ? plan.category : '', { maxlength: 60 });
    const label = input('text', plan?.label ?? ''), amount = input('number', plan?.amount ?? '', { step: '0.01', min: '0.01' });
    const frequency = select([['mensuel', tr('Mensuel')], ['trimestriel', tr('Trimestriel')], ['annuel', tr('Annuel')]], plan?.frequency || (plan?.months === 1 ? 'annuel' : 'mensuel'));
    const count = input('number', plan?.months ?? 10, { min: 1, max: 12 }), day = input('number', plan?.due_day ?? 5, { min: 1, max: 31 });
    const chosen = String(plan?.bill_months || '').split(',').map(Number);
    const months = SCHOOL_MONTHS.map((m) => ({ m, ...check(pad(m), chosen.includes(m)) }));
    const levelField = field('Niveau', level), cycleField = field('Cycle', cycle), customField = field('Nom personnalisé', custom);
    const show = () => { levelField.hidden = scope.value !== 'level'; cycleField.hidden = scope.value !== 'cycle'; customField.hidden = category.value !== 'autre'; };
    scope.addEventListener('change', show); category.addEventListener('change', show); show();
    ui.form({ title: tr(plan ? 'Modifier' : 'Nouveau tarif'), drawer: true, nodes: [plan ? '' : field('Portée', scope), levelField, cycleField, field('Catégorie', category), customField, field('Libellé', label),
      h('div', { class: 'st-grid' }, field('Montant', amount), field('Périodicité', frequency), field('Nombre d’échéances', count), field('Jour d’échéance', day)),
      h('div', {}, h('label', {}, tr('Mois facturés')), ...months.map((x) => x.node))], onSave: async () => {
      const billed = months.filter((x) => x.box.checked).map((x) => pad(x.m));
      const value = toNumber(amount.value);
      if (!(value > 0)) throw new Error(tr('Champ requis'));
      const data = { label: label.value, kind: CATEGORY[category.value], category: category.value === 'autre' ? custom.value.trim() : category.value, amount: value, frequency: frequency.value, months: billed.length || Number(count.value) || 1, bill_months: billed.join(','), due_day: Number(day.value) || 5 };
      if (plan) await api(`/fee_plans/${plan.id}`, { method: 'PUT', body: { ...data, level_id: Number(level.value) } });
      else {
        const targets = scope.value === 'cycle' ? levels.filter((l) => l.cycle === cycle.value).map((l) => l.id) : [Number(level.value)];
        for (const id of targets) await api('/fee_plans', { method: 'POST', body: { ...data, level_id: id } });
      }
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function discountForm() {
    const type = select([['remise', tr('Remise')], ['fratrie', tr('Réduction fratrie')], ['bourse', tr('Bourse')], ['exoneration', tr('Exonération')]], 'remise');
    const name = input('text', ''), mode = select([['pct', tr('Pourcentage')], ['fixed', tr('Montant fixe')]], 'pct'), value = input('number', '', { step: '0.01', min: '0.01' });
    const student = select(await studentOptions(), ''), kind = select([['', tr('Tous les frais')], ...entries(KIND)], ''), rank = input('number', 2, { min: 2, max: 10 });
    const year = select([['', tr('Toutes les années')], ...years.map((y) => [y.id, y.label])], yearSel.value);
    const studentField = field('Élève', student), rankField = field('À partir de l’enfant n°', rank), valueFields = h('div', { class: 'st-grid' }, field('Mode', mode), field('Valeur', value));
    const show = () => { studentField.hidden = type.value === 'fratrie'; rankField.hidden = type.value !== 'fratrie'; valueFields.hidden = type.value === 'exoneration'; };
    type.addEventListener('change', show); show();
    ui.form({ title: tr('Nouvelle remise'), drawer: true, nodes: [field('Type', type), field('Nom', name), studentField, rankField, valueFields, field('Type de frais', kind), field('Année scolaire', year)], onSave: async () => {
      await api('/finance/discounts', { method: 'POST', body: { type: type.value, name: name.value, mode: mode.value, value: toNumber(value.value), student_id: Number(student.value), kind: kind.value, min_rank: Number(rank.value), year_id: year.value } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function studentFeeForm(plans) {
    const students = await api('/students?limit=5000');
    const student = select(students.map((s) => [s.id, `${s.last_name} ${s.first_name}`]), '');
    const plan = h('select');
    const amount = input('number', '', { step: '0.01', min: '0' });
    const fill = () => {
      const level = classes.find((c) => c.id === students.find((s) => s.id === Number(student.value))?.class_id)?.level_id;
      plan.replaceChildren(...plans.filter((p) => p.level_id === level).map((p) => h('option', { value: p.id }, `${p.label} (${money(p.amount)})`)));
    };
    student.addEventListener('change', fill); fill();
    ui.form({ title: tr('Nouveau tarif individuel'), nodes: [field('Élève', student), field('Tarif', plan), field('Montant', amount)], onSave: async () => {
      if (!plan.value || amount.value === '') throw new Error(tr('Champ requis'));
      await api('/finance/student-fees', { method: 'POST', body: { student_id: Number(student.value), fee_plan_id: Number(plan.value), amount: toNumber(amount.value) } });
      toast(tr('Enregistré'));
      await reload();
    } });
  }
  async function feesTab() {
    const view = body;
    async function draw() {
      const [plans, discounts, special] = await Promise.all([api('/fee_plans'), api('/finance/discounts'), api('/finance/student-fees')]);
      const addButton = (label, fn) => (canWrite ? ui.button('Plus', tr(label), () => run(fn), 'sm') : '');
      const TYPE = { remise: 'Remise', fratrie: 'Réduction fratrie', bourse: 'Bourse', exoneration: 'Exonération' };
      view.replaceChildren(
        ui.panel(ui.bar(tr('Tarifs'), addButton('Nouveau tarif', () => planForm())), plans.length ? ui.table(heads('Niveau', 'Libellé', 'Catégorie', ['Montant', 'right'], 'Périodicité', 'Mois facturés', ''), plans.map((p) => h('tr', {},
          h('td', {}, levelName(p.level_id)), h('td', {}, p.label), h('td', {}, tr(CATEGORY_LABEL[p.category] || p.category || KIND[p.kind])), right(money(p.amount)),
          h('td', {}, `${tr({ trimestriel: 'Trimestriel', annuel: 'Annuel' }[p.frequency] || (p.months === 1 ? 'Annuel' : 'Mensuel'))} × ${p.months}`), h('td', {}, p.bill_months || '—'),
          rowMenu(p.label, canWrite ? [{ icon: 'Pencil', label: tr('Modifier'), run: () => planForm(p) }, { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: async () => { if (!await ui.ask(tr('Supprimer ce tarif ? Les factures existantes sont conservées.'), { danger: true })) return; await api(`/fee_plans/${p.id}`, { method: 'DELETE' }); await draw(); } }] : [])))) : ui.empty(tr('Aucun tarif'), '', 'Banknote')),
        ui.panel(ui.bar(tr('Remises, bourses et exonérations'), addButton('Nouvelle remise', discountForm)), h('div', { class: 'st-note' }, tr('Appliquées aux prochaines factures générées.')),
          discounts.length ? ui.table(heads('Nom', 'Type', 'Élève', 'Type de frais', ['Valeur', 'right'], 'Statut', ''), discounts.map((d) => h('tr', {},
            h('td', {}, d.name), h('td', {}, tr(TYPE[d.type])), h('td', {}, d.student || (d.type === 'fratrie' ? `${tr('À partir de l’enfant n°')} ${d.min_rank}` : '—')), h('td', {}, d.kind ? tr(KIND[d.kind]) : tr('Tous les frais')),
            right(d.mode === 'pct' ? `${d.value} %` : money(d.value)), h('td', {}, pill(tr(d.active ? 'Active' : 'Inactive'), d.active ? 'ok' : 'mut')),
            rowMenu(d.name, canWrite ? [{ icon: d.active ? 'Ban' : 'Check', label: tr(d.active ? 'Désactiver' : 'Activer'), run: async () => { await api(`/finance/discounts/${d.id}/toggle`, { method: 'POST' }); await draw(); } }] : [])))) : ui.empty(tr('Aucune remise'), '', 'Banknote')),
        ui.panel(ui.bar(tr('Tarifs individuels'), addButton('Nouveau tarif individuel', () => studentFeeForm(plans))), special.length ? ui.table(heads('Élève', 'Tarif', ['Tarif de base', 'right'], ['Montant', 'right'], ''), special.map((f) => h('tr', {},
          h('td', {}, f.student), h('td', {}, f.label), right(money(f.base)), right(money(f.amount)),
          rowMenu(f.student, canWrite ? [{ icon: 'X', label: tr('Retirer'), run: async () => { await api(`/finance/student-fees/${f.student_id}/${f.fee_plan_id}`, { method: 'DELETE' }); await draw(); } }] : [])))) : ui.empty(tr('Aucun tarif individuel'), '', 'Banknote')));
    }
    reload = draw;
    await draw();
  }

  /* ================= rapports ================= */
  const report = { type: 'encaissements', group: 'month', from: '', to: '' };
  async function reportsTab() {
    const box = h('div');
    const types = [['encaissements', 'Encaissements par période'], ['service', 'Revenus par service'], ['classe', 'Revenus par classe'], ['cycle', 'Revenus par cycle'], ['previsions', 'Prévisions d’encaissement'], ['impayes', 'Rapport des impayés'], ['modes', 'Par mode et caissier']];
    const type = select(types.map(([k, l]) => [k, tr(l)]), report.type, { 'aria-label': tr('Rapport') });
    const group = select([['day', tr('Journalier')], ['month', tr('Mensuel')], ['year', tr('Annuel')]], report.group, { 'aria-label': tr('Période') });
    const from = input('date', report.from, { 'aria-label': tr('Du') }), to = input('date', report.to, { 'aria-label': tr('Au') });
    let sheet = null;
    const title = () => tr(types.find(([k]) => k === report.type)[1]);
    const show = (v, kind) => (kind === 'money' ? money(v) : kind === 'date' ? fdate(v) : kind === 'kind' ? tr(KIND[v] || 'Autre') : kind === 'method' ? tr(METHOD[v] || v) : kind === 'cycle' ? tr(CYCLES[v] || v) : String(v ?? '—'));
    async function draw() {
      Object.assign(report, { type: type.value, group: group.value, from: from.value, to: to.value });
      group.hidden = report.type !== 'encaissements';
      sheet = await api(`/finance/reports?${query({ ...report, year_id: yearSel.value })}`);
      const numeric = (c) => ['money', 'num'].includes(c.type);
      const totals = sheet.rows.length ? sheet.columns.map((c, i) => (numeric(c) && c.label !== 'Jours de retard' ? show(cents(sheet.rows.reduce((n, r) => n + (r[i] || 0), 0)), c.type) : i === 0 ? 'Total' : '')) : null;
      box.replaceChildren(sheet.rows.length ? ui.table(sheet.columns.map((c) => (numeric(c) ? [tr(c.label), 'right'] : tr(c.label))), [
        ...sheet.rows.map((r) => h('tr', {}, ...r.map((v, i) => h('td', { class: numeric(sheet.columns[i]) ? 'right' : '' }, show(v, sheet.columns[i].type))))),
        h('tr', {}, ...totals.map((v, i) => h('td', { class: numeric(sheet.columns[i]) ? 'right' : '' }, h('b', {}, v))))]) : ui.empty(tr('Aucune donnée'), '', 'Banknote'));
    }
    const data = () => [sheet.columns.map((c) => tr(c.label)), ...sheet.rows.map((r) => r.map((v, i) => (['money', 'num'].includes(sheet.columns[i].type) ? v : show(v, sheet.columns[i].type))))];
    const withData = (fn) => { if (!sheet?.rows.length) return toast(tr('Aucune donnée'), true); fn(); };
    [type, group, from, to].forEach((e) => e.addEventListener('change', () => run(draw)));
    actions.replaceChildren(
      ui.button('FileSpreadsheet', 'Excel', () => withData(() => exportRows(data(), `rapport-${report.type}`, 'xlsx'))),
      ui.button('Download', 'CSV', () => withData(() => exportRows(data(), `rapport-${report.type}`, 'csv'))),
      ui.button('Printer', tr('Imprimer / PDF'), () => withData(() => ui.printSheet(h('div', {}, h('h2', {}, title()), box.firstChild.cloneNode(true))))));
    body.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, type, group, from, to), box));
    reload = draw;
    await draw();
  }

  /* ================= navigation ================= */
  const TABS = { overview: ['Vue d’ensemble', overview], invoices: ['Factures', invoicesTab], collect: ['Encaissements', collectTab], overdue: ['Impayés et relances', overdueTab], fees: ['Tarifs et frais', feesTab], reports: ['Rapports', reportsTab] };
  async function open(name) {
    currentTab = name;
    actions.replaceChildren();
    head.subtitle.textContent = '';
    reload = () => open(name);
    body = h('div', {}, ui.loading());
    host.replaceChildren(body);
    const view = body;
    try { await TABS[name][1](); } catch (e) { view.replaceChildren(ui.failure(e.message, () => open(name))); }
  }

  if (family) {
    root.append(head, host);
    currentTab = 'invoices';
    filters.status = filters.status === 'brouillon' ? '' : filters.status;
    await open('invoices');
    return;
  }
  const tabs = ui.tabs(Object.entries(TABS).map(([k, [label]]) => [k, tr(label)]), currentTab, (name) => open(name));
  yearSel.addEventListener('change', () => { filters.offset = 0; history.offset = 0; late.offset = 0; open(currentTab); });
  root.append(head, h('div', { class: 'st-filters' }, h('span', {}, tr('Année scolaire')), yearSel), tabs, host);
  await open(currentTab);
}
