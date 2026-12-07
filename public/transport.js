/* Module Transport scolaire : vue d'ensemble, lignes et arrêts, véhicules, chauffeurs, inscriptions, trajets (interface téléphone), échéances et rapports.
   Les parents et les élèves ne voient que leurs propres informations. */
import { exportWorkbook } from './workbook.js';
import { norm } from './csv.js';

const AR = {
  'Transport scolaire': 'النقل المدرسي', 'Vue d’ensemble': 'نظرة عامة', 'Lignes et arrêts': 'الخطوط والمحطات', 'Véhicules': 'العربات', 'Chauffeurs et accompagnateurs': 'السائقون والمرافقون', 'Inscriptions': 'التسجيلات', 'Trajets et suivi GPS': 'الرحلات والتتبع', 'Échéances et rapports': 'الآجال والتقارير',
  'Chauffeurs': 'السائقون', 'Lignes actives': 'الخطوط النشطة', 'Élèves transportés': 'التلاميذ المنقولون', 'Places disponibles': 'المقاعد الشاغرة', 'Taux d’occupation': 'نسبة الملء', 'Trajets en cours': 'رحلات جارية', 'Trajets terminés aujourd’hui': 'رحلات منتهية اليوم', 'Alertes administratives et techniques': 'تنبيهات إدارية وتقنية', 'Aucune alerte': 'لا توجد تنبيهات', 'Élément': 'العنصر', 'Date': 'التاريخ', 'Expiré': 'منتهي', 'Sous 30 jours': 'خلال 30 يوما',
  'Assurance': 'التأمين', 'Visite technique': 'الفحص التقني', 'Permis': 'رخصة السياقة', 'Document': 'وثيقة', 'Entretien': 'الصيانة', 'Réparation': 'الإصلاح', 'Carburant': 'الوقود', 'Autre': 'أخرى',
  'Nouvelle ligne': 'خط جديد', 'Ligne': 'الخط', 'Véhicule': 'العربة', 'Chauffeur': 'السائق', 'Accompagnateur': 'المرافق', 'Horaires': 'التوقيت', 'Effectif / capacité': 'العدد / السعة', 'Tarif mensuel': 'التعرفة الشهرية', 'Statut': 'الوضعية', 'Active': 'نشط', 'Archivée': 'مؤرشف', 'En trajet': 'في رحلة', 'Afficher les archivées': 'إظهار المؤرشفة', 'Aucune ligne': 'لا توجد خطوط', 'Rechercher': 'بحث',
  'Consulter le dossier': 'عرض الملف', 'Modifier': 'تعديل', 'Affecter un véhicule ou chauffeur': 'تعيين عربة أو سائق', 'Gérer les arrêts': 'تدبير المحطات', 'Consulter les élèves': 'عرض التلاميذ', 'Imprimer la liste des passagers': 'طباعة لائحة الركاب', 'Dupliquer la ligne': 'نسخ الخط', 'Archiver': 'أرشفة', 'Restaurer': 'استرجاع', 'Plus d’actions': 'المزيد',
  'Nom': 'الاسم', 'Sens': 'الاتجاه', 'Aller': 'الذهاب', 'Retour': 'العودة', 'Aller-retour': 'ذهاب وإياب', 'Jours de circulation': 'أيام العمل', 'Lun': 'اثن', 'Mar': 'ثلا', 'Mer': 'أرب', 'Jeu': 'خمي', 'Ven': 'جمع', 'Sam': 'سبت', 'Dim': 'أحد', 'Départ aller': 'انطلاق الذهاب', 'Arrivée aller': 'وصول الذهاب', 'Départ retour': 'انطلاق العودة', 'Arrivée retour': 'وصول العودة', 'Sans heure d’arrivée, un créneau de 60 minutes est réservé.': 'بدون ساعة الوصول يحجز حيز 60 دقيقة.',
  'Arrêt': 'المحطة', 'Arrêts': 'المحطات', 'Ajouter un arrêt': 'إضافة محطة', 'Heure aller': 'ساعة الذهاب', 'Heure retour': 'ساعة العودة', 'Latitude': 'خط العرض', 'Longitude': 'خط الطول', 'Monter': 'للأعلى', 'Descendre': 'للأسفل', 'Supprimer': 'حذف', 'Supprimer cet arrêt ?': 'حذف المحطة؟', 'Aucun arrêt': 'لا توجد محطات', 'Carte': 'الخريطة', 'Aucun fournisseur cartographique configuré : chaque arrêt géolocalisé s’ouvre dans OpenStreetMap.': 'لا يوجد مزود خرائط: كل محطة تفتح في OpenStreetMap.', 'Sans arrêt': 'بدون محطة', 'Élèves': 'التلاميذ', 'Élève': 'التلميذ', 'Classe': 'القسم', 'Aucun élève': 'لا يوجد تلاميذ', 'Affecter un élève': 'تعيين تلميذ',
  'Nouveau véhicule': 'عربة جديدة', 'Immatriculation': 'رقم التسجيل', 'Marque': 'العلامة', 'Modèle': 'الطراز', 'Capacité': 'السعة', 'Kilométrage': 'العداد', 'Type': 'النوع', 'Bus': 'حافلة', 'Minibus': 'حافلة صغيرة', 'Van': 'عربة نقل', 'Fin d’assurance': 'نهاية التأمين', 'Prochaine visite technique': 'الفحص التقني القادم', 'Disponible': 'متاحة', 'En service': 'في الخدمة', 'En maintenance': 'في الصيانة', 'Hors service': 'خارج الخدمة', 'Désactivé': 'معطل', 'Activer': 'تفعيل', 'Désactiver': 'تعطيل', 'Aucun véhicule': 'لا توجد عربات', 'Supprimer définitivement ?': 'حذف نهائي؟',
  'Entretien ou dépense': 'صيانة أو مصروف', 'Historique des entretiens et dépenses': 'سجل الصيانة والمصاريف', 'Libellé': 'البيان', 'Prévu le': 'مبرمج في', 'Réalisé le': 'أنجز في', 'Coût': 'التكلفة', 'Aucun entretien': 'لا توجد صيانة', 'Documents': 'الوثائق', 'Ajouter un document': 'إضافة وثيقة', 'Fichier': 'الملف', 'Expire le': 'ينتهي في', 'Aucun document': 'لا توجد وثائق', 'Jeton GPS': 'رمز GPS', 'Générer': 'إنشاء', 'Générer un nouveau jeton ? L’ancien cessera de fonctionner.': 'إنشاء رمز جديد؟ سيتوقف القديم.', 'Copiez ce jeton maintenant, il ne sera plus affiché.': 'انسخ الرمز الآن، لن يظهر مجددا.',
  'Nouvelle personne': 'شخص جديد', 'Rôle': 'الدور', 'Prénom': 'الاسم الشخصي', 'Téléphone': 'الهاتف', 'N° de permis': 'رقم الرخصة', 'Catégorie': 'الصنف', 'Expiration': 'انتهاء الصلاحية', 'Affectations': 'التعيينات', 'Disponibilité': 'التوفر', 'Indisponible': 'غير متاح', 'Dossier Personnel': 'ملف المستخدم', 'Aucun (saisie libre)': 'بدون', 'Indisponibilité ou remplacement': 'غياب أو تعويض', 'Du': 'من', 'Au': 'إلى', 'Motif': 'السبب', 'Remplaçant': 'المعوض', 'Aucun': 'لا أحد', 'Planning hebdomadaire': 'البرنامج الأسبوعي', 'Indisponibilités et remplacements': 'الغيابات والتعويضات', 'Personne': 'الشخص', 'Aucune indisponibilité': 'لا توجد غيابات', 'Historique des trajets': 'سجل الرحلات', 'Aucun dossier': 'لا توجد ملفات',
  'Nouvelle inscription': 'تسجيل جديد', 'Formule': 'الصيغة', 'Tarif net': 'التعرفة الصافية', 'Période': 'الفترة', 'Actif': 'نشط', 'Suspendu': 'موقوف', 'Résilié': 'مفسوخ', 'Tous les statuts': 'كل الوضعيات', 'Toutes les lignes': 'كل الخطوط', 'Modifier ou changer de ligne': 'تعديل أو تغيير الخط', 'Suspendre': 'توقيف', 'Réactiver': 'إعادة التفعيل', 'Résilier': 'فسخ', 'Résilier cette inscription ?': 'فسخ التسجيل؟', 'Historique': 'السجل', 'Tarif personnalisé (vide = tarif de la ligne)': 'تعرفة خاصة (فارغ = تعرفة الخط)', 'Remise mensuelle (MAD)': 'التخفيض الشهري', 'Motif de la remise': 'سبب التخفيض', 'Date de début': 'تاريخ البداية', 'Date de fin': 'تاريخ النهاية', 'Aucune inscription': 'لا توجد تسجيلات',
  'Facturer le mois': 'فوترة الشهر', 'Mois': 'الشهر', 'Échéance': 'الأجل', 'Aperçu': 'معاينة', 'factures à créer': 'فواتير للإنشاء', 'ignorées (déjà facturées ou montant nul)': 'متجاهلة', 'factures créées': 'فواتير منشأة', 'Créer les factures': 'إنشاء الفواتير', 'Montant': 'المبلغ', 'Remise': 'التخفيض', 'Les factures sont créées dans Finances ; aucun mois déjà facturé n’est refacturé.': 'تنشأ الفواتير في المالية دون تكرار.',
  'Trajets du jour': 'رحلات اليوم', 'Démarrer le trajet': 'بدء الرحلة', 'Ouvrir': 'فتح', 'Terminer le trajet': 'إنهاء الرحلة', 'Terminer ce trajet ? Les élèves encore attendus seront notés absents.': 'إنهاء الرحلة؟ سيسجل المنتظرون غائبين.', 'En cours': 'جارية', 'Terminé': 'منتهية', 'À faire': 'لم تبدأ', 'Aucun trajet prévu aujourd’hui': 'لا توجد رحلات اليوم', 'Retour aux trajets': 'رجوع', 'Attendu': 'منتظر', 'À bord': 'على المتن', 'Déposé': 'نزل', 'Absent': 'غائب', 'Monté': 'صعد', 'Annuler': 'إلغاء', 'Signaler un incident ou une panne': 'التبليغ عن حادث أو عطب', 'Signaler un retard': 'التبليغ عن تأخر', 'Incident': 'حادث', 'Panne': 'عطب', 'Retard': 'تأخر', 'Description': 'الوصف', 'Durée du retard (minutes)': 'مدة التأخر (دقائق)', 'Les parents concernés seront notifiés.': 'سيتم إشعار الأولياء.',
  'Partager ma position': 'مشاركة موقعي', 'Arrêter le partage': 'إيقاف المشاركة', 'Position envoyée à': 'أرسل الموقع على', 'Recherche de la position…': 'جار البحث عن الموقع…', 'La géolocalisation exige un navigateur compatible et une connexion HTTPS.': 'يتطلب تحديد الموقع اتصالا آمنا HTTPS.', 'Dernière actualisation': 'آخر تحديث', 'Aucune position reçue': 'لم يتم استقبال أي موقع', 'Voir sur la carte': 'عرض على الخريطة', 'Positions en direct': 'المواقع المباشرة', 'Actualiser': 'تحديث', 'Aucune position pour un trajet en cours': 'لا توجد مواقع لرحلة جارية', 'Vitesse': 'السرعة', 'Incidents': 'الحوادث', 'Aucun incident': 'لا توجد حوادث', 'Aucun trajet': 'لا توجد رحلات',
  'Départ bloqué': 'الانطلاق ممنوع', 'Ligne archivée': 'خط مؤرشف', 'Sens non desservi': 'اتجاه غير مخدوم', 'Pas de circulation ce jour': 'لا تعمل هذا اليوم', 'Aucun véhicule affecté': 'لا توجد عربة', 'Véhicule indisponible': 'العربة غير متاحة', 'Assurance expirée': 'التأمين منتهي', 'Visite technique expirée': 'الفحص التقني منتهي', 'Chauffeur indisponible sans remplaçant': 'السائق غائب دون معوض', 'Aucun chauffeur affecté': 'لا يوجد سائق', 'Chauffeur inactif': 'السائق معطل', 'Permis expiré': 'رخصة منتهية', 'Véhicule déjà en trajet': 'العربة في رحلة', 'Chauffeur déjà en trajet': 'السائق في رحلة', 'Accompagnateur déjà en trajet': 'المرافق في رحلة',
  'Entretiens programmés': 'الصيانة المبرمجة', 'Revenus facturés': 'المداخيل المفوترة', 'Revenus encaissés': 'المداخيل المحصلة', 'Dépenses': 'المصاريف', 'Occupation par ligne': 'الملء حسب الخط', 'Historique des présences': 'سجل الحضور', 'Montée': 'الصعود', 'Descente': 'النزول', 'Taux': 'النسبة', 'Places': 'المقاعد', 'Imprimer / PDF': 'طباعة / PDF', 'Aucune donnée': 'لا توجد بيانات', 'Enregistré': 'تم الحفظ', 'Champ requis': 'حقل مطلوب', 'Utilisateur': 'المستخدم', 'Détail': 'التفاصيل', 'Action': 'الإجراء',
  'Mes enfants': 'أبنائي', 'Mon transport': 'نقلي', 'Aucune inscription au transport': 'لا يوجد تسجيل في النقل',
};

const FORMULA = { aller: 'Aller', retour: 'Retour', aller_retour: 'Aller-retour' };
const DIRECTION = { aller: 'Aller', retour: 'Retour', both: 'Aller-retour' };
const SUB = { actif: ['Actif', 'ok'], suspendu: ['Suspendu', 'warn'], resilie: ['Résilié', 'mut'] };
const RIDER = { attendu: ['Attendu', 'mut'], a_bord: ['À bord', 'warn'], depose: ['Déposé', 'ok'], absent: ['Absent', 'bad'] };
const COST = { entretien: 'Entretien', reparation: 'Réparation', carburant: 'Carburant', assurance: 'Assurance', autre: 'Autre' };
const ALERT = { assurance: 'Assurance', visite: 'Visite technique', permis: 'Permis', document: 'Document', entretien: 'Entretien' };
const INCIDENT = { incident: 'Incident', panne: 'Panne', retard: 'Retard' };
const PEOPLE = { chauffeur: 'Chauffeur', accompagnateur: 'Accompagnateur' };
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const pad = (n) => String(n).padStart(2, '0');
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const mapUrl = (lat, lng) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
const view = { tab: 'overview', trip: null };

/* Partage de la position du téléphone : uniquement pendant un trajet, arrêté en quittant le module. */
const gps = { trip: null, watch: null, sent: 0, status: '' };
function stopGps() {
  if (gps.watch != null) navigator.geolocation.clearWatch(gps.watch);
  Object.assign(gps, { trip: null, watch: null, sent: 0, status: '' });
}
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#transport')) stopGps(); });

export async function renderTransport(root, ctx) {
  const { h, api, can, fdate, pill, toast, money, ui, loaders } = ctx;
  const lang = ctx.lang || (() => document.documentElement.lang || 'fr');
  const tr = (text) => (lang() === 'ar' && AR[text]) || text;
  const canWrite = can('admin', 'directeur', 'secretaire');
  const canBill = can('admin', 'directeur', 'comptable');
  const direction = can('admin', 'directeur');
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };

  /* ---------- composants ---------- */
  let uid = 0;
  const field = (label, control) => { const id = 'trp' + (++uid); control.id = id; return h('div', {}, h('label', { for: id }, tr(label)), control); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const select = (list, value, attrs = {}) => {
    const s = h('select', attrs, ...list.map(([v, l]) => h('option', { value: v }, l)));
    s.value = String(value ?? list[0]?.[0] ?? '');
    return s;
  };
  const entries = (map) => Object.entries(map).map(([k, v]) => [k, tr(Array.isArray(v) ? v[0] : v)]);
  const query = (obj) => new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== '' && v != null)).toString();
  const heads = (...list) => list.map((x) => (Array.isArray(x) ? [tr(x[0]), x[1]] : x ? tr(x) : ''));
  const cell = (v) => h('td', {}, v === 0 ? '0' : v || '—');
  const right = (v) => h('td', { class: 'right' }, v);
  const state = (map, key) => pill(tr(map[key][0]), map[key][1]);
  const nothing = (label, name = 'Bus') => ui.empty(tr(label), '', name);
  const rowMenu = (label, items) => { const list = items.filter(Boolean); return h('td', {}, h('div', { class: 'st-row-actions' }, list.length ? ui.more(`${tr('Plus d’actions')} · ${label}`, list) : '')); };
  const section = (title, ...kids) => h('div', { class: 'st-section' }, h('h3', {}, tr(title)), ...kids);
  const when = (v) => (v ? new Date(`${v.replace(' ', 'T')}Z`).toLocaleString(lang() === 'ar' ? 'ar-MA' : 'fr-MA', { dateStyle: 'short', timeStyle: 'short' }) : '—');
  const fullName = (p) => `${p.last_name} ${p.first_name}`;
  const debounce = (fn) => { let timer; return () => { clearTimeout(timer); timer = setTimeout(fn, 250); }; };
  const exportRows = (rows, name) => exportWorkbook(rows, name.slice(0, 31), lang() === 'ar', `${name}-${localToday()}.xlsx`);
  const printRows = (title, rows) => {
    const [head, ...body] = rows;
    ui.printSheet(h('div', {}, h('h2', {}, title), h('p', {}, fdate(localToday())), ui.table(head, body.map((r) => h('tr', {}, ...r.map((v) => h('td', {}, v ?? '')))))));
  };
  const exportButtons = (name, title, data) => [
    ui.button('FileSpreadsheet', 'Excel', () => run(async () => exportRows(await data(), name)), 'sm'),
    ui.button('Printer', tr('Imprimer / PDF'), () => run(async () => printRows(tr(title), await data())), 'sm'),
  ];
  function localPages(headings, rows, render, empty, size = 25) {
    const node = h('div');
    let offset = 0;
    const draw = () => node.replaceChildren(rows.length ? ui.table(headings, rows.slice(offset, offset + size).map(render)) : nothing(empty),
      rows.length > size ? ui.pagination({ total: rows.length, offset, size, go: (o) => { offset = o; draw(); } }) : '');
    draw();
    return node;
  }
  function serverPages(url, headings, render, empty, size = 25) {
    const box = h('div'), foot = h('div');
    let offset = 0;
    const draw = async () => {
      const rows = await api(`${url}${url.includes('?') ? '&' : '?'}limit=${size}&offset=${offset}`);
      foot.replaceChildren(ui.pagination({ total: rows.total, offset, size, go: (o) => { offset = o; run(draw); } }));
      box.replaceChildren(rows.length ? ui.table(headings, rows.map(render)) : nothing(empty));
    };
    run(draw);
    return h('div', {}, box, foot);
  }
  const drawer = (title, ...nodes) => ui.form({ title, drawer: true, nodes });
  const save = async (url, method, body) => { await api(url, { method, body }); toast(tr('Enregistré')); };

  /* ---------- documents ---------- */
  function documentForm(entity, id, after) {
    const label = input('text', '', { maxlength: 80 }), expires = input('date', ''), file = h('input', { type: 'file', accept: 'application/pdf,image/png,image/jpeg' });
    ui.form({ title: tr('Ajouter un document'), nodes: [field('Libellé', label), field('Expire le', expires), field('Fichier', file)], onSave: async () => {
      const f = file.files[0];
      if (!f) throw new Error(tr('Champ requis'));
      const res = await fetch(`/api/transport/documents/${entity}/${id}?${query({ name: f.name, label: label.value, expires_on: expires.value })}`, { method: 'POST', headers: { 'Content-Type': f.type || 'application/octet-stream' }, body: f });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `Erreur ${res.status}`);
      toast(tr('Enregistré'));
      await after?.();
    } });
  }
  const documentList = (docs) => (docs.length ? ui.table(heads('Libellé', 'Expire le', 'Fichier'), docs.map((d) => h('tr', {}, cell(d.label), cell(fdate(d.expires_on)),
    h('td', {}, h('a', { class: 'ui-link', href: `/api/transport/files/${d.id}`, download: d.name }, d.name))))) : nothing('Aucun document', 'FileText'));
  const tripTable = (filter) => serverPages(`/transport/trips?${query(filter)}`, heads('Date', 'Ligne', 'Sens', 'Véhicule', 'Chauffeur', 'Élèves', 'Incidents', 'Statut'),
    (t) => h('tr', {}, cell(fdate(t.date)), cell(t.route), cell(tr(DIRECTION[t.direction])), cell(t.plate), cell(t.driver), cell(`${t.dropped}/${t.riders}`), cell(t.incidents),
      h('td', {}, pill(tr(t.status === 'en_cours' ? 'En cours' : 'Terminé'), t.status === 'en_cours' ? 'warn' : 'ok'))), 'Aucun trajet', 10);

  /* ================= familles ================= */
  if (!can('admin', 'directeur', 'secretaire', 'comptable')) {
    const box = h('div');
    root.append(ui.head(tr('Transport scolaire'), tr(can('eleve') ? 'Mon transport' : 'Mes enfants'), ui.button('RefreshCw', tr('Actualiser'), () => run(draw))), box);
    const draw = async () => {
      const [data, positions] = await Promise.all([api('/transport/family'), api('/transport/positions')]);
      const day = localToday();
      box.replaceChildren(...(data.subs.length ? data.subs.map((s) => {
        const trips = data.trips.filter((t) => t.student_id === s.student_id);
        const live = trips.filter((t) => t.trip_status === 'en_cours').map((t) => positions.find((p) => p.trip_id === t.trip_id)).filter(Boolean);
        return ui.panel(ui.bar(`${fullName(s)} · ${s.route}`, state(SUB, s.status)),
          h('div', { class: 'st-pad' },
            h('p', {}, `${tr('Arrêt')} : ${s.stop || '—'} · ${tr(FORMULA[s.formula])} · ${tr('Aller')} ${s.pickup_time || s.start_time || '—'} · ${tr('Retour')} ${s.dropoff_time || s.retour_start || '—'}`),
            ...live.map((p) => h('p', {}, `${tr('Dernière actualisation')} : ${when(p.at)} · `, h('a', { class: 'ui-link', href: mapUrl(p.lat, p.lng), target: '_blank', rel: 'noopener' }, tr('Voir sur la carte')))),
            ...trips.filter((t) => t.date === day).map((t) => h('p', {}, `${tr(DIRECTION[t.direction])} : `, state(RIDER, t.status)))),
          localPages(heads('Date', 'Sens', 'Statut', 'Montée', 'Descente'), trips, (t) => h('tr', {}, cell(fdate(t.date)), cell(tr(DIRECTION[t.direction])), h('td', {}, state(RIDER, t.status)), cell(when(t.boarded_at)), cell(when(t.dropped_at))), 'Aucun trajet', 10));
      }) : [ui.panel(nothing('Aucune inscription au transport'))]));
    };
    await draw();
    return;
  }

  const host = h('div');
  let body = h('div');
  const head = ui.head(tr('Transport scolaire'), '');
  const actions = head.lastChild;
  let reload = async () => {};
  const done = async () => { toast(tr('Enregistré')); await reload(); };

  /* ================= vue d'ensemble ================= */
  const alertTable = (alerts) => localPages(heads('Type', 'Élément', 'Date', 'Statut'), alerts, (a) => h('tr', {}, cell(tr(ALERT[a.type])), cell(a.label), cell(fdate(a.date)),
    h('td', {}, a.expired ? pill(tr('Expiré'), 'bad') : pill(tr('Sous 30 jours'), 'warn'))), 'Aucune alerte', 15);
  async function overviewTab() {
    const target = body;
    const s = await api('/transport/summary');
    if (target !== body) return;
    target.replaceChildren(
      ui.metrics(ui.metric('Bus', tr('Véhicules'), String(s.vehicles)), ui.metric('UserCheck', tr('Chauffeurs'), String(s.drivers)), ui.metric('ArrowRightLeft', tr('Lignes actives'), String(s.routes))),
      ui.metrics(ui.metric('Users', tr('Élèves transportés'), String(s.students)), ui.metric('Check', tr('Places disponibles'), String(s.free)), ui.metric('Activity', tr('Taux d’occupation'), s.occupancy == null ? '—' : `${s.occupancy} %`),
        ui.metric('Clock3', tr('Trajets en cours'), String(s.live)), ui.metric('ShieldCheck', tr('Trajets terminés aujourd’hui'), String(s.done))),
      ui.panel(ui.bar(tr('Alertes administratives et techniques')),
        ...s.unavailable.map((v) => h('div', { class: 'st-note' }, `${v.plate} : ${tr(v.status === 'maintenance' ? 'En maintenance' : 'Hors service')}`)), alertTable(s.alerts)));
    reload = overviewTab;
  }

  /* ================= lignes et arrêts ================= */
  const lists = () => Promise.all([api('/vehicles?limit=5000'), api('/drivers?limit=5000')]);
  const vehicleOptions = (vehicles) => [['', '—'], ...vehicles.filter((v) => v.active !== 0 && v.status !== 'hors_service').map((v) => [v.id, `${v.plate} (${v.seats})`])];
  const personOptions = (people, kind) => [['', '—'], ...people.filter((p) => p.active !== 0 && p.kind === kind).map((p) => [p.id, fullName(p)])];

  async function routeForm(route) {
    const [vehicles, people] = await lists();
    const name = input('text', route?.name), way = select(entries(DIRECTION), route?.direction || 'both');
    const vehicle = select(vehicleOptions(vehicles), route?.vehicle_id ?? ''), driver = select(personOptions(people, 'chauffeur'), route?.driver_id ?? ''), attendant = select(personOptions(people, 'accompagnateur'), route?.attendant_id ?? '');
    const fee = input('number', route?.monthly_fee, { step: '0.01', min: '0' });
    const chosen = String(route?.days || '1,2,3,4,5').split(',');
    const boxes = DAYS.map((d, i) => { const b = h('input', { type: 'checkbox', value: i + 1 }); b.checked = chosen.includes(String(i + 1)); return b; });
    const times = Object.fromEntries(['start_time', 'aller_end', 'retour_start', 'retour_end'].map((k) => [k, input('time', route?.[k])]));
    ui.form({ title: route ? `${tr('Modifier')} · ${route.name}` : tr('Nouvelle ligne'), drawer: true, nodes: [
      field('Nom', name),
      h('div', { class: 'st-grid' }, field('Sens', way), field('Tarif mensuel', fee), field('Véhicule', vehicle), field('Chauffeur', driver), field('Accompagnateur', attendant)),
      h('fieldset', {}, h('legend', {}, tr('Jours de circulation')), ...boxes.map((b, i) => h('label', { class: 'tt2-check' }, b, tr(DAYS[i])))),
      h('div', { class: 'st-grid' }, field('Départ aller', times.start_time), field('Arrivée aller', times.aller_end), field('Départ retour', times.retour_start), field('Arrivée retour', times.retour_end)),
      h('p', { class: 'st-muted' }, tr('Sans heure d’arrivée, un créneau de 60 minutes est réservé.')),
    ], onSave: async () => {
      const days = boxes.filter((b) => b.checked).map((b) => b.value).join(',');
      if (!days) throw new Error(`${tr('Champ requis')} : ${tr('Jours de circulation')}`);
      await api(route ? `/routes/${route.id}` : '/routes', { method: route ? 'PUT' : 'POST', body: { name: name.value, direction: way.value, monthly_fee: fee.value, vehicle_id: vehicle.value, driver_id: driver.value, attendant_id: attendant.value, days,
        ...Object.fromEntries(Object.entries(times).map(([k, el]) => [k, el.value])) } });
      await done();
    } });
  }
  async function assignForm(route) {
    const [vehicles, people] = await lists();
    const vehicle = select(vehicleOptions(vehicles), route.vehicle_id ?? ''), driver = select(personOptions(people, 'chauffeur'), route.driver_id ?? ''), attendant = select(personOptions(people, 'accompagnateur'), route.attendant_id ?? '');
    ui.form({ title: `${tr('Affecter un véhicule ou chauffeur')} · ${route.name}`, nodes: [field('Véhicule', vehicle), field('Chauffeur', driver), field('Accompagnateur', attendant)], onSave: async () => {
      await api(`/routes/${route.id}`, { method: 'PUT', body: { vehicle_id: vehicle.value, driver_id: driver.value, attendant_id: attendant.value } });
      await done();
    } });
  }
  async function stopsDrawer(routeId) {
    const box = h('div');
    let route;
    const stopForm = (stop) => {
      const name = input('text', stop?.name), pickup = input('time', stop?.pickup_time), dropoff = input('time', stop?.dropoff_time);
      const lat = input('number', stop?.lat, { step: 'any' }), lng = input('number', stop?.lng, { step: 'any' });
      ui.form({ title: tr(stop ? 'Modifier' : 'Ajouter un arrêt'), nodes: [field('Nom', name), field('Heure aller', pickup), field('Heure retour', dropoff), field('Latitude', lat), field('Longitude', lng)], onSave: async () => {
        const data = { name: name.value, pickup_time: pickup.value, dropoff_time: dropoff.value, lat: lat.value, lng: lng.value };
        await save(stop ? `/route_stops/${stop.id}` : '/route_stops', stop ? 'PUT' : 'POST', stop ? data : { ...data, route_id: route.id, position: Math.max(0, ...route.stops.map((s) => s.position)) + 1 });
        await draw();
        await reload();
      } });
    };
    const move = async (index, step) => {
      const ids = route.stops.map((s) => s.id);
      [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
      await api(`/transport/routes/${route.id}/stops/order`, { method: 'POST', body: { ids } });
      await draw();
    };
    const draw = async () => {
      const [routes, subs] = await Promise.all([api('/transport/overview?all=1'), api(`/transport/subs?route_id=${routeId}`)]);
      route = routes.find((r) => r.id === routeId);
      box.replaceChildren(
        canWrite ? ui.button('Plus', tr('Ajouter un arrêt'), () => stopForm(), 'sm') : '',
        route.stops.length ? ui.table(heads('Arrêt', 'Heure aller', 'Heure retour', 'Élèves', 'Carte', ''), route.stops.map((s, i) => h('tr', {},
          cell(`${i + 1}. ${s.name}`), cell(s.pickup_time), cell(s.dropoff_time), cell(subs.filter((x) => x.stop_id === s.id && x.status === 'actif').length),
          h('td', {}, s.lat != null && s.lng != null ? h('a', { class: 'ui-link', href: mapUrl(s.lat, s.lng), target: '_blank', rel: 'noopener' }, `${s.lat}, ${s.lng}`) : '—'),
          rowMenu(s.name, canWrite ? [
            { icon: 'Pencil', label: tr('Modifier'), run: () => stopForm(s) },
            i > 0 && { icon: 'ChevronUp', label: tr('Monter'), run: () => move(i, -1) },
            i < route.stops.length - 1 && { icon: 'ChevronDown', label: tr('Descendre'), run: () => move(i, 1) },
            { icon: 'UserPlus', label: tr('Affecter un élève'), run: () => subForm(null, { route_id: route.id, stop_id: s.id, after: draw }) },
            { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: async () => { if (!await ui.ask(tr('Supprimer cet arrêt ?'), { danger: true })) return; await api(`/route_stops/${s.id}`, { method: 'DELETE' }); await draw(); await reload(); } },
          ] : [])))) : nothing('Aucun arrêt'),
        h('p', { class: 'st-muted' }, tr('Aucun fournisseur cartographique configuré : chaque arrêt géolocalisé s’ouvre dans OpenStreetMap.')));
    };
    await draw();
    drawer(`${tr('Gérer les arrêts')} · ${route.name}`, box);
  }
  async function passengers(route) {
    const subs = (await api(`/transport/subs?route_id=${route.id}&status=actif`)).sort((a, b) => (route.stops.findIndex((s) => s.id === a.stop_id) - route.stops.findIndex((s) => s.id === b.stop_id)) || a.last_name.localeCompare(b.last_name));
    return [heads('Arrêt', 'Heure aller', 'Heure retour', 'Élève', 'Classe', 'Formule'), ...subs.map((s) => [s.stop || tr('Sans arrêt'), s.pickup_time || '', s.dropoff_time || '', fullName(s), s.class_name || '', tr(FORMULA[s.formula])])];
  }
  async function studentsDrawer(route) {
    const [head_, ...rows] = await passengers(route);
    drawer(`${tr('Consulter les élèves')} · ${route.name}`,
      canWrite && !route.archived_at ? ui.button('UserPlus', tr('Affecter un élève'), () => run(() => subForm(null, { route_id: route.id, after: reload })), 'sm') : '',
      localPages(head_, rows, (r) => h('tr', {}, ...r.map(cell)), 'Aucun élève'));
  }
  async function routeFile(route) {
    drawer(`${tr('Consulter le dossier')} · ${route.name}`,
      h('p', {}, `${tr(DIRECTION[route.direction])} · ${money(route.monthly_fee)} · ${route.days.split(',').map((d) => tr(DAYS[d - 1])).join(' ')}`),
      h('p', {}, `${tr('Véhicule')} ${route.plate || '—'} · ${tr('Chauffeur')} ${route.driver || '—'} · ${tr('Accompagnateur')} ${route.attendant || '—'}`),
      section('Arrêts', route.stops.length ? h('ol', {}, ...route.stops.map((s) => h('li', {}, `${s.name} ${s.pickup_time || ''} `,
        s.lat != null && s.lng != null ? h('a', { class: 'ui-link', href: mapUrl(s.lat, s.lng), target: '_blank', rel: 'noopener' }, tr('Voir sur la carte')) : ''))) : nothing('Aucun arrêt')),
      section('Historique des trajets', tripTable({ route_id: route.id })));
  }
  const routeFilter = { q: '', all: false };
  async function linesTab() {
    const target = body;
    const routes = await api(`/transport/overview${routeFilter.all ? '?all=1' : ''}`);
    if (target !== body) return;
    const box = h('div');
    const draw = () => {
      const needle = norm(routeFilter.q);
      box.replaceChildren(localPages(heads('Ligne', 'Véhicule', 'Chauffeur', 'Accompagnateur', 'Horaires', 'Effectif / capacité', ['Tarif mensuel', 'right'], 'Statut', ''),
        routes.filter((r) => norm(`${r.name} ${r.plate || ''} ${r.driver || ''}`).includes(needle)), (r) => h('tr', {},
          cell(r.name), cell(r.plate), cell(r.driver), cell(r.attendant),
          cell([r.direction !== 'retour' && `${tr('Aller')} ${r.start_time || '—'}`, r.direction !== 'aller' && `${tr('Retour')} ${r.retour_start || '—'}`].filter(Boolean).join(' · ')),
          h('td', {}, pill(`${r.riders}/${r.seats || '—'}`, r.seats && r.riders >= r.seats ? 'bad' : 'ok')), right(money(r.monthly_fee)),
          h('td', {}, r.archived_at ? pill(tr('Archivée'), 'mut') : r.live_trip ? pill(tr('En trajet'), 'warn') : pill(tr('Active'), 'ok')),
          rowMenu(r.name, [
            { icon: 'Eye', label: tr('Consulter le dossier'), run: () => routeFile(r) },
            canWrite && { icon: 'Pencil', label: tr('Modifier'), run: () => routeForm(r) },
            canWrite && !r.archived_at && { icon: 'UserCheck', label: tr('Affecter un véhicule ou chauffeur'), run: () => assignForm(r) },
            { icon: 'ArrowRightLeft', label: tr('Gérer les arrêts'), run: () => stopsDrawer(r.id) },
            { icon: 'Users', label: tr('Consulter les élèves'), run: () => studentsDrawer(r) },
            { icon: 'Printer', label: tr('Imprimer la liste des passagers'), run: async () => printRows(`${r.name} · ${r.plate || ''} · ${r.driver || ''}`, await passengers(r)) },
            canWrite && { icon: 'Copy', label: tr('Dupliquer la ligne'), run: async () => { await api(`/transport/routes/${r.id}/duplicate`, { method: 'POST' }); await done(); } },
            canWrite && { icon: r.archived_at ? 'ArchiveRestore' : 'Archive', label: tr(r.archived_at ? 'Restaurer' : 'Archiver'), danger: !r.archived_at, run: async () => { await api(`/transport/routes/${r.id}/archive`, { method: 'POST', body: { archived: !r.archived_at } }); await done(); } },
          ])), 'Aucune ligne'));
    };
    const search = input('search', routeFilter.q, { placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    search.addEventListener('input', debounce(() => { routeFilter.q = search.value; draw(); }));
    const all = h('input', { type: 'checkbox' });
    all.checked = routeFilter.all;
    all.addEventListener('change', () => { routeFilter.all = all.checked; run(linesTab); });
    actions.replaceChildren(...(canWrite ? [ui.button('Plus', tr('Nouvelle ligne'), () => run(() => routeForm()), 'primary')] : []));
    draw();
    target.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, ui.search(search), h('label', { class: 'tt2-check' }, all, tr('Afficher les archivées'))), box));
    reload = linesTab;
  }

  /* ================= véhicules ================= */
  const vehicleState = (v) => (v.active === 0 ? pill(tr('Désactivé'), 'mut') : v.live ? pill(tr('En service'), 'warn')
    : v.status === 'maintenance' ? pill(tr('En maintenance'), 'warn') : v.status === 'hors_service' ? pill(tr('Hors service'), 'bad') : pill(tr('Disponible'), 'ok'));
  function vehicleForm(v) {
    const f = {
      plate: input('text', v?.plate), brand: input('text', v?.brand), model: input('text', v?.model),
      kind: select([['bus', tr('Bus')], ['minibus', tr('Minibus')], ['van', tr('Van')]], v?.kind || 'bus'),
      seats: input('number', v?.seats, { min: '1' }), mileage: input('number', v?.mileage, { min: '0' }),
      status: select([['disponible', tr('Disponible')], ['maintenance', tr('En maintenance')], ['hors_service', tr('Hors service')]], v?.status || 'disponible'),
      insurance_until: input('date', v?.insurance_until), inspection_until: input('date', v?.inspection_until),
    };
    const labels = { plate: 'Immatriculation', brand: 'Marque', model: 'Modèle', kind: 'Type', seats: 'Capacité', mileage: 'Kilométrage', status: 'Statut', insurance_until: 'Fin d’assurance', inspection_until: 'Prochaine visite technique' };
    ui.form({ title: tr(v ? 'Modifier' : 'Nouveau véhicule'), drawer: true, nodes: [h('div', { class: 'st-grid' }, ...Object.entries(f).map(([k, el]) => field(labels[k], el)))], onSave: async () => {
      await api(v ? `/vehicles/${v.id}` : '/vehicles', { method: v ? 'PUT' : 'POST', body: Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value])) });
      await done();
    } });
  }
  function maintenanceForm(vehicleId, item, after) {
    const kind = select(entries(COST), item?.kind || 'entretien'), label = input('text', item?.label), planned = input('date', item?.planned_on), doneOn = input('date', item?.done_on);
    const cost = input('number', item?.cost || '', { step: '0.01', min: '0' }), mileage = input('number', item?.mileage, { min: '0' });
    ui.form({ title: tr('Entretien ou dépense'), nodes: [field('Type', kind), field('Libellé', label), field('Prévu le', planned), field('Réalisé le', doneOn), field('Coût', cost), field('Kilométrage', mileage)], onSave: async () => {
      await save(item ? `/transport/maintenance/${item.id}` : '/transport/maintenance', item ? 'PUT' : 'POST', { vehicle_id: vehicleId, kind: kind.value, label: label.value, planned_on: planned.value, done_on: doneOn.value, cost: cost.value, mileage: mileage.value });
      await (after || reload)();
    } });
  }
  const maintenanceTable = (url, withPlate, after) => serverPages(url, heads(...(withPlate ? ['Véhicule'] : []), 'Type', 'Libellé', 'Prévu le', 'Réalisé le', ['Coût', 'right'], ''),
    (m) => h('tr', {}, ...(withPlate ? [cell(m.plate)] : []), cell(tr(COST[m.kind])), cell(m.label), cell(fdate(m.planned_on)), cell(fdate(m.done_on)), right(money(m.cost)),
      rowMenu(m.label, canWrite ? [{ icon: 'Pencil', label: tr('Modifier'), run: () => maintenanceForm(m.vehicle_id, m, after) }] : [])), 'Aucun entretien', 10);
  async function vehicleFile(v) {
    const docs = await api(`/transport/documents/vehicle/${v.id}`);
    let close = () => {};
    const again = async () => { close(); await reload(); await vehicleFile(v); };
    close = drawer(`${tr('Consulter le dossier')} · ${v.plate}`,
      h('p', {}, `${v.brand || ''} ${v.model || ''} · ${tr('Capacité')} ${v.seats} · ${tr('Kilométrage')} ${v.mileage ?? '—'} · `, vehicleState(v)),
      h('p', {}, `${tr('Fin d’assurance')} : ${fdate(v.insurance_until) || '—'} · ${tr('Prochaine visite technique')} : ${fdate(v.inspection_until) || '—'}`),
      section('Documents', canWrite ? ui.button('Upload', tr('Ajouter un document'), () => documentForm('vehicle', v.id, again), 'sm') : '', documentList(docs)),
      section('Historique des entretiens et dépenses', canWrite ? ui.button('Plus', tr('Entretien ou dépense'), () => maintenanceForm(v.id, null, again), 'sm') : '', maintenanceTable(`/transport/maintenance?vehicle_id=${v.id}`, false, again)),
      section('Historique des trajets', tripTable({ vehicle_id: v.id })));
  }
  async function gpsToken(v) {
    if (!await ui.ask(tr('Générer un nouveau jeton ? L’ancien cessera de fonctionner.'), { title: tr('Jeton GPS'), confirmLabel: tr('Générer') })) return;
    const t = await api(`/vehicles/${v.id}/gps-token`, { method: 'POST' });
    ui.form({ title: `${tr('Jeton GPS')} · ${v.plate}`, nodes: [h('p', {}, tr('Copiez ce jeton maintenant, il ne sera plus affiché.')), h('input', { value: t.token, readonly: true }), h('p', { class: 'st-muted' }, `POST ${t.endpoint} · ${t.header} · ${t.body}`)] });
  }
  async function vehiclesTab() {
    const target = body;
    const vehicles = await api('/vehicles?limit=5000');
    if (target !== body) return;
    actions.replaceChildren(...(canWrite ? [ui.button('Plus', tr('Nouveau véhicule'), () => vehicleForm(), 'primary')] : []));
    target.replaceChildren(ui.panel(localPages(heads('Immatriculation', 'Marque', 'Modèle', ['Capacité', 'right'], ['Kilométrage', 'right'], 'Statut', ''), vehicles, (v) => h('tr', {},
      cell(v.plate), cell(v.brand), cell(v.model), right(v.seats), right(v.mileage ?? '—'), h('td', {}, vehicleState(v)),
      rowMenu(v.plate, [
        { icon: 'Eye', label: tr('Consulter le dossier'), run: () => vehicleFile(v) },
        canWrite && { icon: 'Pencil', label: tr('Modifier'), run: () => vehicleForm(v) },
        canWrite && { icon: 'Settings2', label: tr('Entretien ou dépense'), run: () => maintenanceForm(v.id) },
        canWrite && { icon: 'Upload', label: tr('Ajouter un document'), run: () => documentForm('vehicle', v.id) },
        canWrite && { icon: 'KeyRound', label: tr('Jeton GPS'), run: () => gpsToken(v) },
        canWrite && { icon: v.active === 0 ? 'Check' : 'Ban', label: tr(v.active === 0 ? 'Activer' : 'Désactiver'), run: async () => { await api(`/vehicles/${v.id}`, { method: 'PUT', body: { active: v.active === 0 } }); await done(); } },
        canWrite && { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: async () => { if (!await ui.ask(tr('Supprimer définitivement ?'), { danger: true })) return; await api(`/vehicles/${v.id}`, { method: 'DELETE' }); await done(); } },
      ])), 'Aucun véhicule')));
    reload = vehiclesTab;
  }

  /* ================= chauffeurs et accompagnateurs ================= */
  async function personForm(p) {
    const staff = direction ? await api('/transport/staff-options') : [];
    const kind = select(entries(PEOPLE), p?.kind || 'chauffeur');
    const link = select([['', tr('Aucun (saisie libre)')], ...staff.map((s) => [s.id, `${fullName(s)}${s.position ? ` — ${s.position}` : ''}`])], p?.staff_id ?? '');
    const f = { first_name: input('text', p?.first_name), last_name: input('text', p?.last_name), phone: input('tel', p?.phone), license_no: input('text', p?.license_no), license_category: input('text', p?.license_category), license_until: input('date', p?.license_until) };
    const labels = { first_name: 'Prénom', last_name: 'Nom', phone: 'Téléphone', license_no: 'N° de permis', license_category: 'Catégorie', license_until: 'Expiration' };
    const sync = () => {
      const s = staff.find((x) => String(x.id) === link.value);
      if (s) { f.first_name.value = s.first_name; f.last_name.value = s.last_name; if (s.phone) f.phone.value = s.phone; }
      f.first_name.readOnly = f.last_name.readOnly = !!s || !!(p?.staff_id && !direction);
    };
    link.addEventListener('change', sync);
    sync();
    ui.form({ title: tr(p ? 'Modifier' : 'Nouvelle personne'), drawer: true, nodes: [field('Rôle', kind), direction ? field('Dossier Personnel', link) : '', h('div', { class: 'st-grid' }, ...Object.entries(f).map(([k, el]) => field(labels[k], el)))], onSave: async () => {
      const data = { kind: kind.value, ...Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value])), ...(direction ? { staff_id: link.value } : {}) };
      await api(p ? `/drivers/${p.id}` : '/drivers', { method: p ? 'PUT' : 'POST', body: data });
      await done();
    } });
  }
  function unavailabilityForm(p, people) {
    const from = input('date', localToday()), to = input('date', localToday()), reason = input('text', '', { maxlength: 200 });
    const replacement = select([['', tr('Aucun')], ...people.filter((x) => x.id !== p.id && x.kind === p.kind && x.active !== 0).map((x) => [x.id, fullName(x)])], '');
    ui.form({ title: `${tr('Indisponibilité ou remplacement')} · ${fullName(p)}`, nodes: [field('Du', from), field('Au', to), field('Motif', reason), field('Remplaçant', replacement)], onSave: async () => {
      await api('/transport/unavailability', { method: 'POST', body: { driver_id: p.id, date_from: from.value, date_to: to.value, reason: reason.value, replacement_id: replacement.value } });
      await done();
    } });
  }
  async function personFile(p, routes) {
    const docs = await api(`/transport/documents/driver/${p.id}`);
    let close = () => {};
    const again = async () => { close(); await personFile(p, routes); };
    close = drawer(`${tr('Consulter le dossier')} · ${fullName(p)}`,
      h('p', {}, `${tr(PEOPLE[p.kind])} · ${p.phone || '—'}`),
      h('p', {}, `${tr('N° de permis')} ${p.license_no || '—'} · ${tr('Catégorie')} ${p.license_category || '—'} · ${tr('Expiration')} ${fdate(p.license_until) || '—'}`),
      section('Affectations', h('p', {}, routes.filter((r) => r.driver_id === p.id || r.attendant_id === p.id).map((r) => `${r.name} (${r.plate || '—'})`).join(' · ') || '—')),
      section('Documents', canWrite ? ui.button('Upload', tr('Ajouter un document'), () => documentForm('driver', p.id, again), 'sm') : '', documentList(docs)),
      section('Historique des trajets', tripTable({ driver_id: p.id })));
  }
  async function peopleTab() {
    const target = body;
    const [people, routes, away] = await Promise.all([api('/drivers?limit=5000'), api('/transport/overview'), api('/transport/unavailability')]);
    if (target !== body) return;
    const today = localToday();
    const linesOf = (p) => routes.filter((r) => r.driver_id === p.id || r.attendant_id === p.id);
    actions.replaceChildren(...(canWrite ? [ui.button('Plus', tr('Nouvelle personne'), () => run(() => personForm()), 'primary')] : []));
    const assigned = people.filter((p) => linesOf(p).length);
    target.replaceChildren(
      ui.panel(localPages(heads('Nom', 'Rôle', 'Téléphone', 'N° de permis', 'Catégorie', 'Expiration', 'Affectations', 'Disponibilité', ''), people, (p) => {
        const off = away.find((u) => u.driver_id === p.id && u.date_from <= today && u.date_to >= today);
        return h('tr', {}, cell(fullName(p)), cell(tr(PEOPLE[p.kind])), cell(p.phone), cell(p.license_no), cell(p.license_category),
          h('td', {}, p.license_until && p.license_until < today ? pill(fdate(p.license_until), 'bad') : fdate(p.license_until) || '—'),
          cell(linesOf(p).map((r) => `${r.name}${r.plate ? ` (${r.plate})` : ''}`).join(', ')),
          h('td', {}, p.active === 0 ? pill(tr('Désactivé'), 'mut') : off ? pill(tr('Indisponible'), 'warn') : pill(tr('Disponible'), 'ok')),
          rowMenu(fullName(p), [
            { icon: 'Eye', label: tr('Consulter le dossier'), run: () => personFile(p, routes) },
            canWrite && { icon: 'Pencil', label: tr('Modifier'), run: () => personForm(p) },
            canWrite && { icon: 'CalendarRange', label: tr('Indisponibilité ou remplacement'), run: () => unavailabilityForm(p, people) },
            canWrite && { icon: 'Upload', label: tr('Ajouter un document'), run: () => documentForm('driver', p.id) },
            canWrite && { icon: p.active === 0 ? 'Check' : 'Ban', label: tr(p.active === 0 ? 'Activer' : 'Désactiver'), run: async () => { await api(`/drivers/${p.id}`, { method: 'PUT', body: { active: p.active === 0 } }); await done(); } },
            canWrite && { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: async () => { if (!await ui.ask(tr('Supprimer définitivement ?'), { danger: true })) return; await api(`/drivers/${p.id}`, { method: 'DELETE' }); await done(); } },
          ]));
      }, 'Aucun dossier')),
      ui.panel(ui.bar(tr('Planning hebdomadaire')), assigned.length ? ui.table(heads('Personne', ...DAYS), assigned.map((p) => h('tr', {}, cell(fullName(p)),
        ...DAYS.map((_, i) => cell(linesOf(p).filter((r) => r.days.split(',').includes(String(i + 1))).map((r) => `${r.name} ${[r.start_time, r.retour_start].filter(Boolean).join('/')}`).join(', ')))))) : nothing('Aucune donnée')),
      ui.panel(ui.bar(tr('Indisponibilités et remplacements')), localPages(heads('Personne', 'Du', 'Au', 'Motif', 'Remplaçant', ''), away, (u) => h('tr', {},
        cell(u.driver), cell(fdate(u.date_from)), cell(fdate(u.date_to)), cell(u.reason), cell(u.replacement),
        rowMenu(u.driver, canWrite && u.date_from > today ? [{ icon: 'Trash2', label: tr('Supprimer'), danger: true, run: async () => { await api(`/transport/unavailability/${u.id}`, { method: 'DELETE' }); await done(); } }] : [])), 'Aucune indisponibilité', 10)));
    reload = peopleTab;
  }

  /* ================= inscriptions ================= */
  async function subForm(sub, preset = {}) {
    const [routes, students] = await Promise.all([api('/transport/overview'), sub ? [] : loaders.students()]);
    const student = select([['', '—'], ...students.map((s) => [s.value, s.label])], '');
    const route = select([['', '—'], ...routes.map((r) => [r.id, `${r.name} (${r.riders}/${r.seats || '—'})`])], sub?.route_id ?? preset.route_id ?? '');
    const stop = h('select'), formula = h('select');
    const status = select(entries(SUB), sub?.status || 'actif');
    const start = input('date', sub ? sub.start_date : localToday()), end = input('date', sub?.status === 'resilie' ? '' : sub?.end_date);
    const fee = input('number', sub?.fee, { step: '0.01', min: '0' }), discount = input('number', sub?.discount || '', { step: '0.01', min: '0' }), note = input('text', sub?.discount_note, { maxlength: 120 });
    const sync = () => {
      const r = routes.find((x) => String(x.id) === route.value);
      stop.replaceChildren(h('option', { value: '' }, '—'), ...(r?.stops || []).map((s) => h('option', { value: s.id }, s.name)));
      stop.value = String((r && sub?.route_id === r.id ? sub.stop_id : preset.stop_id) ?? '');
      if (stop.selectedIndex < 0) stop.value = '';
      const allowed = !r || r.direction === 'both' ? Object.keys(FORMULA) : [r.direction];
      formula.replaceChildren(...allowed.map((k) => h('option', { value: k }, tr(FORMULA[k]))));
      formula.value = allowed.includes(sub?.formula) ? sub.formula : allowed.at(-1);
    };
    route.addEventListener('change', sync);
    sync();
    ui.form({ title: sub ? `${tr('Modifier ou changer de ligne')} · ${fullName(sub)}` : tr('Nouvelle inscription'), drawer: true, nodes: [
      sub ? '' : field('Élève', student),
      h('div', { class: 'st-grid' }, field('Ligne', route), field('Arrêt', stop), field('Formule', formula), field('Statut', status), field('Date de début', start), field('Date de fin', end)),
      direction ? h('div', { class: 'st-grid' }, field('Tarif personnalisé (vide = tarif de la ligne)', fee), field('Remise mensuelle (MAD)', discount), field('Motif de la remise', note)) : '',
    ], onSave: async () => {
      const sid = sub?.student_id ?? Number(student.value);
      if (!sid || !route.value) throw new Error(tr('Champ requis'));
      await api('/transport/subs', { method: 'POST', body: { student_id: sid, route_id: Number(route.value), stop_id: stop.value, formula: formula.value, status: status.value, start_date: start.value, end_date: end.value,
        ...(direction ? { fee: fee.value, discount: discount.value, discount_note: note.value } : {}) } });
      toast(tr('Enregistré'));
      await (preset.after || reload)();
    } });
  }
  function billingForm() {
    const month = input('month', localToday().slice(0, 7)), due = input('date', localToday()), box = h('div');
    const preview = () => run(async () => {
      const r = await api('/transport/billing', { method: 'POST', body: { month: month.value, preview: true } });
      box.replaceChildren(h('p', {}, h('b', {}, `${r.count} ${tr('factures à créer')} · ${money(r.total)}`), ` · ${r.skipped} ${tr('ignorées (déjà facturées ou montant nul)')}`),
        localPages(heads('Élève', 'Ligne', ['Montant', 'right'], ['Remise', 'right']), r.lines, (x) => h('tr', {}, cell(x.student), cell(x.route), right(money(x.amount)), right(money(x.discount))), 'Aucune donnée', 10));
    });
    month.addEventListener('change', () => box.replaceChildren());
    ui.form({ title: tr('Facturer le mois'), drawer: true, saveLabel: tr('Créer les factures'), nodes: [
      h('p', { class: 'st-muted' }, tr('Les factures sont créées dans Finances ; aucun mois déjà facturé n’est refacturé.')), field('Mois', month), field('Échéance', due), ui.button('Eye', tr('Aperçu'), preview, 'sm'), box,
    ], onSave: async () => {
      const r = await api('/transport/billing', { method: 'POST', body: { month: month.value, due_date: due.value } });
      toast(`${r.created} ${tr('factures créées')}${r.errors.length ? ` · ${r.errors[0]}` : ''}`, r.errors.length > 0);
    } });
  }
  async function subHistory(s) {
    const rows = await api(`/transport/subs/history/${s.student_id}`);
    drawer(`${tr('Historique')} · ${fullName(s)}`, localPages(heads('Date', 'Utilisateur', 'Action', 'Détail'), rows, (r) => h('tr', {}, cell(when(r.at)), cell(r.user_name), cell(r.action), cell(r.detail)), 'Aucune donnée'));
  }
  const subFilter = { q: '', route: '', status: '' };
  async function subsTab() {
    const target = body;
    const [subs, routes] = await Promise.all([api('/transport/subs'), api('/transport/overview?all=1')]);
    if (target !== body) return;
    const net = (s) => Math.max(0, (s.fee ?? s.monthly_fee) - (s.discount || 0));
    const filtered = () => subs.filter((s) => (!subFilter.route || String(s.route_id) === subFilter.route) && (!subFilter.status || s.status === subFilter.status) && norm(`${fullName(s)} ${s.class_name || ''}`).includes(norm(subFilter.q)));
    const box = h('div');
    const setStatus = async (s, status) => { await api('/transport/subs', { method: 'POST', body: { student_id: s.student_id, route_id: s.route_id, status } }); await done(); };
    const draw = () => box.replaceChildren(localPages(heads('Élève', 'Classe', 'Ligne', 'Arrêt', 'Formule', ['Tarif net', 'right'], 'Période', 'Statut', ''), filtered(), (s) => h('tr', {},
      cell(fullName(s)), cell(s.class_name), cell(s.route), cell(s.stop), cell(tr(FORMULA[s.formula])), right(money(net(s))), cell(`${fdate(s.start_date) || '…'} → ${fdate(s.end_date) || '…'}`), h('td', {}, state(SUB, s.status)),
      rowMenu(fullName(s), [
        canWrite && { icon: 'Pencil', label: tr('Modifier ou changer de ligne'), run: () => subForm(s) },
        canWrite && s.status === 'actif' && { icon: 'Clock3', label: tr('Suspendre'), run: () => setStatus(s, 'suspendu') },
        canWrite && s.status === 'suspendu' && { icon: 'Check', label: tr('Réactiver'), run: () => setStatus(s, 'actif') },
        { icon: 'ScrollText', label: tr('Historique'), run: () => subHistory(s) },
        canWrite && s.status !== 'resilie' && { icon: 'Ban', label: tr('Résilier'), danger: true, run: async () => { if (!await ui.ask(tr('Résilier cette inscription ?'), { danger: true })) return; await api(`/transport/subs/${s.id}`, { method: 'DELETE' }); await done(); } },
      ])), 'Aucune inscription'));
    const bind = (el, key, event = 'change') => { el.addEventListener(event, debounce(() => { subFilter[key] = el.value; draw(); })); return el; };
    const data = async () => [heads('Élève', 'Classe', 'Ligne', 'Arrêt', 'Formule', 'Tarif net', 'Date de début', 'Date de fin', 'Statut'),
      ...filtered().map((s) => [fullName(s), s.class_name || '', s.route, s.stop || '', tr(FORMULA[s.formula]), net(s), s.start_date || '', s.end_date || '', tr(SUB[s.status][0])])];
    actions.replaceChildren(...(canWrite ? [ui.button('Plus', tr('Nouvelle inscription'), () => run(() => subForm()), 'primary')] : []), ...(canBill ? [ui.button('Banknote', tr('Facturer le mois'), billingForm)] : []));
    draw();
    target.replaceChildren(ui.panel(h('div', { class: 'st-filters' },
      ui.search(bind(input('search', subFilter.q, { placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') }), 'q', 'input')),
      bind(select([['', tr('Toutes les lignes')], ...routes.map((r) => [r.id, r.name])], subFilter.route, { 'aria-label': tr('Ligne') }), 'route'),
      bind(select([['', tr('Tous les statuts')], ...entries(SUB)], subFilter.status, { 'aria-label': tr('Statut') }), 'status'),
      h('span', { class: 'st-spacer' }), ...exportButtons('inscriptions-transport', 'Inscriptions', data)), box));
    reload = subsTab;
  }

  /* ================= trajets et GPS ================= */
  function startGps(tripId, show) {
    if (!window.isSecureContext || !navigator.geolocation) return toast(tr('La géolocalisation exige un navigateur compatible et une connexion HTTPS.'), true);
    stopGps();
    gps.trip = tripId;
    gps.status = tr('Recherche de la position…');
    gps.watch = navigator.geolocation.watchPosition(async ({ coords }) => {
      if (Date.now() - gps.sent < 10000) return;
      gps.sent = Date.now();
      try {
        await api(`/transport/trips/${tripId}/position`, { method: 'POST', body: { lat: coords.latitude, lng: coords.longitude, speed: coords.speed == null ? null : Math.round(coords.speed * 3.6) } });
        gps.status = `${tr('Position envoyée à')} ${new Date().toLocaleTimeString('fr-MA')}`;
      } catch (e) {
        gps.status = e.message;
        if (e.status === 409) stopGps();
      }
      show();
    }, (e) => { gps.status = e.message; show(); }, { enableHighAccuracy: true, maximumAge: 5000 });
    show();
  }
  function incidentForm(trip, kind) {
    const type = select([['incident', tr('Incident')], ['panne', tr('Panne')]], 'incident');
    const text = h('textarea', { rows: 3, maxlength: 500 }), delay = input('number', '', { min: '1' });
    const late = kind === 'retard';
    ui.form({ title: tr(late ? 'Signaler un retard' : 'Signaler un incident ou une panne'), nodes: [late ? field('Durée du retard (minutes)', delay) : field('Type', type), field('Description', text), late ? h('p', { class: 'st-muted' }, tr('Les parents concernés seront notifiés.')) : ''], onSave: async () => {
      await api(`/transport/trips/${trip.id}/incidents`, { method: 'POST', body: { kind: late ? 'retard' : type.value, description: text.value, delay_min: delay.value } });
      await done();
    } });
  }
  async function tripScreen() {
    const target = body;
    const d = await api(`/transport/trips/${view.trip}`);
    if (target !== body) return;
    const t = d.trip, live = t.status === 'en_cours';
    const share = h('span', { class: 'st-muted', role: 'status' });
    const showGps = () => { share.textContent = gps.trip === t.id ? gps.status : ''; };
    showGps();
    const mark = (r, status) => run(async () => { await api(`/transport/trips/${t.id}/riders/${r.student_id}`, { method: 'POST', body: { status } }); await tripScreen(); });
    const big = (icon, label, fn, cls = '') => { const b = ui.button(icon, tr(label), fn, cls); b.style.minHeight = '44px'; return b; };
    const riderButtons = (r) => (!live || !canWrite ? [] : r.status === 'attendu' ? [big('Check', 'Monté', () => mark(r, 'a_bord'), 'primary'), big('X', 'Absent', () => mark(r, 'absent'))]
      : r.status === 'a_bord' ? [big('LogOut', 'Déposé', () => mark(r, 'depose'), 'primary'), big('Undo2', 'Annuler', () => mark(r, 'attendu'))]
        : [big('Undo2', 'Annuler', () => mark(r, r.status === 'depose' ? 'a_bord' : 'attendu'))]);
    const groups = new Map();
    for (const r of d.riders) groups.set(r.stop_name || tr('Sans arrêt'), [...(groups.get(r.stop_name || tr('Sans arrêt')) || []), r]);
    const row = { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' };
    actions.replaceChildren(ui.button('ChevronLeft', tr('Retour aux trajets'), () => { view.trip = null; run(tripsTab); }));
    target.replaceChildren(
      ui.panel(ui.bar(`${t.route} · ${tr(DIRECTION[t.direction])} · ${t.plate}`, pill(tr(live ? 'En cours' : 'Terminé'), live ? 'warn' : 'ok')),
        h('div', { class: 'st-pad' },
          h('p', {}, `${t.driver}${t.attendant ? ` · ${t.attendant}` : ''} · ${when(t.started_at)}${t.ended_at ? ` → ${when(t.ended_at)}` : ''}`),
          h('p', {}, d.position ? `${tr('Dernière actualisation')} : ${when(d.position.at)} · ` : tr('Aucune position reçue'),
            d.position ? h('a', { class: 'ui-link', href: mapUrl(d.position.lat, d.position.lng), target: '_blank', rel: 'noopener' }, tr('Voir sur la carte')) : ''),
          live && canWrite ? h('div', row,
            gps.trip === t.id ? big('Ban', 'Arrêter le partage', () => { stopGps(); run(tripScreen); }) : big('ArrowUpRight', 'Partager ma position', () => startGps(t.id, showGps)),
            big('Clock3', 'Signaler un retard', () => incidentForm(t, 'retard')),
            big('CircleAlert', 'Signaler un incident ou une panne', () => incidentForm(t)),
            big('ShieldCheck', 'Terminer le trajet', () => run(async () => {
              if (!await ui.ask(tr('Terminer ce trajet ? Les élèves encore attendus seront notés absents.'))) return;
              await api(`/transport/trips/${t.id}/finish`, { method: 'POST' });
              stopGps();
              await tripScreen();
            }), 'primary')) : '',
          share)),
      ...(d.riders.length ? [...groups].map(([stop, riders]) => ui.panel(ui.bar(stop), h('div', { class: 'st-pad' }, ...riders.map((r) => h('div', { style: `${row.style};justify-content:space-between;padding:6px 0` },
        h('span', {}, h('b', {}, r.student), ' ', state(RIDER, r.status)), h('span', row, ...riderButtons(r))))))) : [ui.panel(nothing('Aucun élève'))]),
      d.incidents.length ? ui.panel(ui.bar(tr('Incidents')), ui.table(heads('Date', 'Type', 'Description'), d.incidents.map((i) => h('tr', {}, cell(when(i.created_at)), cell(`${tr(INCIDENT[i.kind])}${i.delay_min ? ` ${i.delay_min} min` : ''}`), cell(i.description))))) : '');
    reload = tripScreen;
  }
  async function tripsTab() {
    if (view.trip) return tripScreen();
    const target = body;
    const [today, positions] = await Promise.all([api('/transport/today'), api('/transport/positions')]);
    if (target !== body) return;
    const openTrip = (id) => { view.trip = id; run(tripScreen); };
    actions.replaceChildren(ui.button('RefreshCw', tr('Actualiser'), () => run(tripsTab)));
    target.replaceChildren(
      ui.panel(ui.bar(tr('Trajets du jour')), today.length ? ui.table(heads('Ligne', 'Sens', 'Horaires', 'Véhicule', 'Chauffeur', 'Statut', ''), today.map((x) => h('tr', {},
        cell(x.route), cell(tr(DIRECTION[x.direction])), cell(x.time), cell(x.plate), cell(x.driver),
        h('td', {}, x.trip ? pill(tr(x.trip.status === 'en_cours' ? 'En cours' : 'Terminé'), x.trip.status === 'en_cours' ? 'warn' : 'ok')
          : x.blockers.length ? h('span', {}, pill(tr('Départ bloqué'), 'bad'), h('div', { class: 'st-muted' }, x.blockers.map(tr).join(' · '))) : pill(tr('À faire'), 'mut')),
        h('td', { class: 'right' }, x.trip ? ui.button('Eye', tr('Ouvrir'), () => openTrip(x.trip.id), 'sm')
          : canWrite && !x.blockers.length ? ui.button('Check', tr('Démarrer le trajet'), () => run(async () => openTrip((await api('/transport/trips', { method: 'POST', body: { route_id: x.route_id, direction: x.direction } })).id)), 'sm primary') : '')))) : nothing('Aucun trajet prévu aujourd’hui')),
      ui.panel(ui.bar(tr('Positions en direct')), positions.length ? ui.table(heads('Véhicule', 'Ligne', 'Vitesse', 'Dernière actualisation', 'Carte'), positions.map((p) => h('tr', {},
        cell(p.plate), cell(p.route), cell(p.speed != null ? `${p.speed} km/h` : '—'), cell(when(p.at)), h('td', {}, h('a', { class: 'ui-link', href: mapUrl(p.lat, p.lng), target: '_blank', rel: 'noopener' }, tr('Voir sur la carte')))))) : nothing('Aucune position pour un trajet en cours')),
      ui.panel(ui.bar(tr('Historique des trajets')), tripTable({})),
      ui.panel(ui.bar(tr('Incidents')), serverPages('/transport/incidents', heads('Date', 'Ligne', 'Véhicule', 'Type', 'Description'),
        (i) => h('tr', {}, cell(when(i.created_at)), cell(i.route), cell(i.plate), cell(`${tr(INCIDENT[i.kind])}${i.delay_min ? ` ${i.delay_min} min` : ''}`), cell(i.description)), 'Aucun incident', 10)));
    reload = tripsTab;
  }

  /* ================= échéances et rapports ================= */
  const period = { from: '', to: '' };
  async function reportsTab() {
    const target = body;
    const range = query(period);
    const [alerts, r] = await Promise.all([api('/transport/alerts'), api(`/transport/reports?${range}`)]);
    if (target !== body) return;
    const dates = ['from', 'to'].map((k) => {
      const el = input('date', period[k], { 'aria-label': tr(k === 'from' ? 'Du' : 'Au'), title: tr(k === 'from' ? 'Du' : 'Au') });
      el.addEventListener('change', () => { period[k] = el.value; run(reportsTab); });
      return el;
    });
    const alertRows = async () => [heads('Type', 'Élément', 'Date', 'Statut'), ...alerts.map((a) => [tr(ALERT[a.type]), a.label, a.date, tr(a.expired ? 'Expiré' : 'Sous 30 jours')])];
    const occupancyRows = async () => [heads('Ligne', 'Aller', 'Retour', 'Places', 'Taux'), ...r.occupancy.map((x) => [x.route, x.aller, x.retour, x.seats ?? '', x.rate == null ? '' : `${x.rate} %`])];
    const financeRows = async () => [heads('Libellé', 'Montant'), ...(r.billed == null ? [] : [[tr('Revenus facturés'), r.billed], [tr('Revenus encaissés'), r.paid]]), ...r.costs.map((c) => [tr(COST[c.kind]), c.cost]), [tr('Dépenses'), r.expenses]];
    const presenceRows = async () => [heads('Date', 'Sens', 'Ligne', 'Élève', 'Arrêt', 'Statut', 'Montée', 'Descente'),
      ...(await api(`/transport/presence?${range}&limit=10000`)).map((x) => [x.date, tr(DIRECTION[x.direction]), x.route, x.student, x.stop_name || '', tr(RIDER[x.status][0]), x.boarded_at ? when(x.boarded_at) : '', x.dropped_at ? when(x.dropped_at) : ''])];
    actions.replaceChildren();
    target.replaceChildren(
      ui.panel(h('div', { class: 'st-filters' }, ...dates)),
      ui.metrics(...(r.billed == null ? [] : [ui.metric('Banknote', tr('Revenus facturés'), money(r.billed)), ui.metric('Wallet', tr('Revenus encaissés'), money(r.paid))]), ui.metric('FileText', tr('Dépenses'), money(r.expenses))),
      ui.panel(ui.bar(tr('Alertes administratives et techniques'), ...exportButtons('echeances-transport', 'Alertes administratives et techniques', alertRows)), alertTable(alerts)),
      ui.panel(ui.bar(tr('Entretiens programmés')), maintenanceTable('/transport/maintenance?planned=1', true)),
      ui.panel(ui.bar(tr('Dépenses'), ...exportButtons('finances-transport', 'Dépenses', financeRows)), localPages(heads('Type', ['Montant', 'right']), r.costs, (c) => h('tr', {}, cell(tr(COST[c.kind])), right(money(c.cost))), 'Aucune donnée')),
      ui.panel(ui.bar(tr('Occupation par ligne'), ...exportButtons('occupation-transport', 'Occupation par ligne', occupancyRows)), localPages(heads('Ligne', 'Aller', 'Retour', 'Places', 'Taux'), r.occupancy, (x) => h('tr', {},
        cell(x.route), cell(x.aller), cell(x.retour), cell(x.seats), h('td', {}, x.rate == null ? '—' : h('span', {}, h('progress', { max: 100, value: x.rate }), ` ${x.rate} %`))), 'Aucune ligne')),
      ui.panel(ui.bar(tr('Historique des présences'), ...exportButtons('presences-transport', 'Historique des présences', presenceRows)),
        serverPages(`/transport/presence?${range}`, heads('Date', 'Sens', 'Ligne', 'Élève', 'Arrêt', 'Statut', 'Montée', 'Descente'),
          (x) => h('tr', {}, cell(fdate(x.date)), cell(tr(DIRECTION[x.direction])), cell(x.route), cell(x.student), cell(x.stop_name), h('td', {}, state(RIDER, x.status)), cell(when(x.boarded_at)), cell(when(x.dropped_at))), 'Aucune donnée')));
    reload = reportsTab;
  }

  /* ================= navigation ================= */
  const TABS = {
    overview: ['Vue d’ensemble', overviewTab], lines: ['Lignes et arrêts', linesTab], vehicles: ['Véhicules', vehiclesTab], people: ['Chauffeurs et accompagnateurs', peopleTab],
    subs: ['Inscriptions', subsTab], trips: ['Trajets et suivi GPS', tripsTab], reports: ['Échéances et rapports', reportsTab],
  };
  async function open(name) {
    view.tab = name;
    actions.replaceChildren();
    body = h('div', {}, ui.loading());
    host.replaceChildren(body);
    const target = body;
    try { await TABS[name][1](); } catch (e) { target.replaceChildren(ui.failure(e.message, () => open(name))); }
  }
  const tabs = ui.tabs(Object.entries(TABS).map(([k, [label]]) => [k, tr(label)]), view.tab, (name) => { view.trip = null; open(name); });
  root.append(head, tabs, host);
  await open(view.tab);
}
