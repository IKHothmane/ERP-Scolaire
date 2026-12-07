const vocabulary = `login|Connexion|تسجيل الدخول
create|Création|إنشاء
update|Modification|تعديل
delete|Suppression|حذف
archive|Archivage|أرشفة
restore|Restauration|استعادة
setup|Configuration initiale|الإعداد الأولي
password,password-reset|Changement de mot de passe|تغيير كلمة المرور
session-revoke,session-revoke-all|Révocation de session|إلغاء الجلسات
validate|Validation|مصادقة
publish|Publication|نشر
revoke|Révocation|إلغاء الاعتماد
generate|Génération|إصدار
download,backup-download|Téléchargement|تنزيل
new-version|Nouvelle version|نسخة جديدة
sign-and-issue|Signature et émission|توقيع وإصدار
issue|Émission|إصدار
attach|Ajout de pièce jointe|إرفاق وثيقة
comments|Modification des appréciations|تعديل الملاحظات
ack-bulletin|Accusé de réception|إشعار بالتوصل
cancel|Annulation|إلغاء
payment|Paiement|أداء
payment-void|Annulation de paiement|إلغاء الأداء
refund|Remboursement|استرداد
grades,grade|Notation|تنقيط
import,import-statement|Importation|استيراد
duplicate|Duplication|نسخ
status,template-status|Changement de statut|تغيير الحالة
notify|Notification|إشعار
signature|Signature|توقيع
sync,accounting-sync|Synchronisation|مزامنة
backup|Sauvegarde|نسخ احتياطي
backup-settings|Paramétrage des sauvegardes|إعداد النسخ الاحتياطي
backup-restore-requested|Demande de restauration|طلب استعادة
attendance|Présences|الحضور
automations|Automatisation|أتمتة
messages|Messagerie|المراسلة
license-install|Activation de licence|تفعيل الترخيص
accounting-lock|Verrouillage comptable|إقفال المحاسبة
cash-close,cash-open|Mouvement de caisse|حركة الصندوق
credit-note|Émission d’avoir|إصدار إشعار دائن
depreciation|Amortissement|استهلاك
disposal|Sortie d’immobilisation|تفويت أصل
discount-create,discount-toggle|Gestion des remises|تدبير التخفيضات
fiscal-year-close|Clôture de l’exercice|إقفال السنة المالية
fiscal-year-status|Statut de l’exercice|حالة السنة المالية
gps-token|Renouvellement de l’accès GPS|تجديد وصول التتبع
maintenance,maintenance-update|Entretien du véhicule|صيانة المركبة
prepare|Préparation|إعداد
reconcile,unreconcile|Rapprochement bancaire|مطابقة بنكية
reminders|Relance|تذكير
remove-signature|Retrait de signature|إزالة التوقيع
reorder-stops|Réorganisation des arrêts|ترتيب المحطات
resend|Renvoi|إعادة الإرسال
resiliation|Résiliation|فسخ
reverse|Contrepassation|عكس القيد
schedule,reschedule|Planification|جدولة
student-fee,student-fee-remove|Affectation des frais|تخصيص الرسوم
subscribe|Inscription|تسجيل
tax-config|Paramétrage fiscal|الإعداد الضريبي
template|Modèle|نموذج
transport-billing|Facturation du transport|فوترة النقل
trip-start|Départ du trajet|بدء الرحلة
trip-end|Fin du trajet|انتهاء الرحلة
trip-rider|Pointage du passager|تسجيل الراكب
trip-incident|Incident de trajet|حادث أثناء الرحلة
unavailability,unavailability-remove|Gestion des indisponibilités|تدبير عدم التوفر
invite|Invitation|دعوة
share-portal|Partage sur le portail|مشاركة عبر البوابة
stamp,document-stamp|Cachet|خاتم
submit|Soumission|تسليم
signer-permission|Autorisation de signature|صلاحية التوقيع
school,branding,general_config|Établissement|المؤسسة
users|Comptes utilisateurs|حسابات المستخدمين
students|Élèves|التلاميذ
parents,student_parents|Responsables légaux|أولياء الأمور
staff|Personnel|الموظفون
teachers|Enseignants|الأساتذة
classes|Classes|الأقسام
subjects,level_subjects|Matières|المواد
levels|Niveaux|المستويات
years,year_periods|Année scolaire|السنة الدراسية
enrollments|Inscriptions|التسجيلات
attendance_config,attendance_documents|Gestion des présences|تدبير الحضور
assessments,grade_config|Évaluations|التقييمات
bulletin_records|Bulletins scolaires|بيانات النقط
documents|Documents|الوثائق
entries,journals,accounting_documents|Comptabilité|المحاسبة
payments|Paiements|الأداءات
invoices|Factures|الفواتير
expenses|Dépenses|النفقات
assets|Immobilisations|الأصول الثابتة
suppliers,supplier_bills|Fournisseurs|الموردون
bank_lines,treasury_accounts|Trésorerie|الخزينة
fee_discounts,fee_plans|Frais de scolarité|الرسوم الدراسية
fiscal_years|Exercices comptables|السنوات المالية
incidents|Discipline|الانضباط
library,books,loans|Bibliothèque|المكتبة
vehicles,drivers,routes,transport_subs,transport_trips,transport_documents|Transport scolaire|النقل المدرسي
timetable,timetable_state,timetable_config,teacher_unavailability|Emploi du temps|استعمال الزمن
courses,lessons|Cours|الدروس
homework_submissions,quiz_attempts,quizzes|Travaux scolaires|الواجبات
meetings|Réunions|الاجتماعات
announcements|Annonces|الإعلانات`;
export async function renderAudit(root, { h, api, ui, t, ar, roles }) {
  const l = (fr, arabic) => ar ? arabic : fr;
  const labels = new Map();
  for (const line of vocabulary.split('\n')) {
    const [keys, fr, arabic] = line.split('|');
    for (const key of keys.split(',')) labels.set(key, l(fr, arabic));
  }
  const action = key => labels.get(key) || l('Opération métier', 'عملية إدارية');
  const module = key => labels.get(key) || l('Administration', 'الإدارة');
  const headers = [l('Date et heure','التاريخ والوقت'),t('Utilisateur'),t('Rôle'),l('Module','الوحدة'),t('Action'),l('Détails','التفاصيل')];
  const filters = h('div',{class:'st-filters'}), controls = {};
  for (const [key,label,type] of [['from',l('Du','من'),'date'],['to',l('Au','إلى'),'date'],['user',headers[1]],['module',headers[3]],['action',headers[4]]]) {
    const control = type ? h('input',{type}) : h('select',{}, h('option',{value:''},l('Tous','الكل')));
    controls[key] = control;
    filters.append(h('label',{},label,' ',control));
    control.onchange = () => load(0);
  }
  const stats = h('div'), table = h('div',{class:'st-table-wrap'}), foot = h('div');
  const context = row => [row.at+' UTC',row.user || (row.user_id ? '#'+row.user_id : '—'),t(roles[row.role] || '—'),module(row.entity),action(row.action)];
  function details(row) {
    const raw = row.detail ? JSON.parse(row.detail) : null;
    const nodes = [];
    if (row.entity_id != null) nodes.push([l('Référence','المرجع'),String(row.entity_id)]);
    const names = {before:l('Anciennes valeurs','القيم السابقة'),after:l('Nouvelles valeurs','القيم الجديدة'),reason:l('Motif','السبب')};
    names.avant = names.old = names.before; names.apres = names.new = names.after;
    if (raw && typeof raw === 'object') for (const [k,v] of Object.entries(raw)) nodes.push([names[k] || k, typeof v === 'object' ? JSON.stringify(v,null,2) : String(v)]);
    else if (raw != null) nodes.push([headers[5],String(raw)]);
    return nodes;
  }
  const parameters = () => new URLSearchParams(Object.entries(controls).map(([k,v]) => [k,v.value]));
  const exp = ui.button('Download',l('Exporter en CSV','تصدير CSV'), async () => {
    try {
      const {rows} = await api('/audit?view=journal&export=1&'+parameters());
      const lines = rows.map(r => [...context(r),details(r).map(([k,v]) => k+' · '+v).join('\n')].map(v => /^[\s]*[=+@-]/.test(v) ? "'"+v : v));
      ui.download('journal-activite.csv',ui.toCsv([headers,...lines]));
    } catch(e) { ui.form({title:headers[5],nodes:[ui.failure(e.message)]}); }
  });
  root.append(ui.head(t("Journal d'activité"),'',exp),stats,ui.panel(filters,table,foot));
  let sequence = 0, ready = false;
  async function load(offset) {
    const request = ++sequence;
    table.replaceChildren(ui.loading()); foot.replaceChildren();
    try {
      const {rows,stats:s,facets} = await api('/audit?view=journal&offset='+offset+'&facets='+(ready?'0':'1')+'&'+parameters());
      if (request !== sequence) return;
      if (facets) {
        for (const u of facets.users) controls.user.append(h('option',{value:u.id},u.name || '#'+u.id));
        for (const r of facets.modules) controls.module.append(h('option',{value:r.entity},module(r.entity)));
        for (const r of facets.actions) controls.action.append(h('option',{value:r.action},action(r.action)));
        ready = true;
      }
      stats.replaceChildren(ui.metrics(ui.metric('ScrollText',l('Événements','الأحداث'),s.total),ui.metric('KeyRound',l('Connexions','تسجيلات الدخول'),s.connections),ui.metric('Activity',l('Opérations','العمليات'),s.total-s.connections-s.alerts),ui.metric('Bell',l('Alertes','التنبيهات'),s.alerts)));
      table.replaceChildren(rows.length ? ui.table(headers,rows.map(r => h('tr',{},...context(r).map(v=>h('td',{},v)),h('td',{},ui.button('Eye',headers[5],()=>{
        const items = details(r);
        ui.form({title:action(r.action)+' · '+r.at+' UTC',nodes:items.length ? items.map(([k,v])=>h('section',{},h('strong',{},k),h('pre',{style:'white-space:pre-wrap;overflow-wrap:anywhere'},v))) : [h('p',{},l('Aucun détail enregistré.','لا توجد تفاصيل مسجلة.'))]});
      }))))) : ui.empty(t('Aucun événement'),'','ScrollText'));
      foot.replaceChildren(ui.pagination({total:s.total,offset,size:25,go:load}));
    } catch(e) { if(request===sequence){stats.replaceChildren();table.replaceChildren(ui.failure(e.message));} }
  }
  await load(0);
}
