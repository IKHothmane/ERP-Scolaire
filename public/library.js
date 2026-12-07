import { exportWorkbook } from './workbook.js';

const apiBase = '/library';
const typeLabel = { student: 'Élève', teacher: 'Enseignant', staff: 'Personnel' };
const stateLabel = {
  available: 'Disponible', loaned: 'Emprunté', reserved: 'Réservé', damaged: 'Endommagé', lost: 'Perdu', archived: 'Archivé',
  open: 'En cours', overdue: 'En retard', returned: 'Rendu', waiting: 'En attente', ready: 'Disponible',
  fulfilled: 'Honorée', expired: 'Expirée', cancelled: 'Annulée',
};
const langLabel = { fr: 'Français', ar: 'Arabe', en: 'Anglais', es: 'Espagnol', other: 'Autre' };
const AR = {
  'Vue d’ensemble':'نظرة عامة','Catalogue':'الفهرس','Prêts et retours':'الإعارات والإرجاع','Réservations et retards':'الحجوزات والتأخيرات',
  'Paramètres et rapports':'الإعدادات والتقارير','Livres':'الكتب','Exemplaires':'النسخ','Disponibles':'متاحة','Prêts en cours':'الإعارات الجارية',
  'Retards':'التأخيرات','Réservations':'الحجوزات','Titres les plus empruntés':'الكتب الأكثر إعارة','Emprunts':'الإعارات',
  'Aucune donnée':'لا توجد بيانات','Aucun résultat':'لا توجد نتائج','Titre':'العنوان','Auteur':'المؤلف','Catégorie':'الفئة','Langue':'اللغة',
  'Statut':'الحالة','Tous':'الكل','Actifs':'نشطة','Archivés':'مؤرشفة','Ajouter un livre':'إضافة كتاب','Importer':'استيراد','Exporter':'تصدير',
  'Éditeur':'الناشر','Année de publication':'سنة النشر','Couverture':'الغلاف','Emplacement':'مكان الحفظ','Nouveau prêt':'إعارة جديدة',
  'Enregistrer un retour':'تسجيل إرجاع','Emprunteur':'المستعير','Chercher par nom, Massar ou matricule':'البحث بالاسم أو مسار أو الرقم الإداري',
  'Livre':'الكتاب','Scanner ou saisir le code-barres':'مسح الرمز الشريطي أو إدخاله','Date du prêt':'تاريخ الإعارة','Date limite':'تاريخ الاستحقاق',
  'Date du retour':'تاريخ الإرجاع','État au retour':'حالة النسخة عند الإرجاع','Note de retour':'ملاحظة الإرجاع','État':'الحالة',
  'Pénalité':'الغرامة','Imprimer le reçu':'طباعة الوصل','Reçu de prêt':'وصل إعارة','Prolonger':'تمديد','Prolonger le prêt':'تمديد الإعارة',
  'Déclarer perdu':'التصريح بالفقدان','Réserver':'حجز','Nouvelle réservation':'حجز جديد','File de réservation':'طابور الحجز',
  'Position':'الترتيب','Disponible jusqu’au':'متاح إلى غاية','Annuler la réservation':'إلغاء الحجز','Prêter':'إعارة',
  'Disponible':'متاح','Indisponible':'غير متاح','Emprunté':'معار','Réservé':'محجوز','Endommagé':'تالف','Perdu':'مفقود','Archivé':'مؤرشف','En cours':'جارٍ',
  'En retard':'متأخر','Rendu':'مُرجع','En attente':'قيد الانتظار','Honorée':'منفذة','Expirée':'منتهية','Annulée':'ملغاة',
  'Informations':'المعلومات','Historique':'السجل','Prêts':'الإعارات','Dossier livre':'ملف الكتاب','Consulter':'عرض','Ajouter un exemplaire':'إضافة نسخة',
  'Imprimer les étiquettes':'طباعة الملصقات','Code-barres':'الرمز الشريطي','Modifier l’état':'تعديل الحالة','Archivage':'الأرشفة',
  'Les prêts et réservations actifs doivent être clôturés avant l’archivage.':'يجب إغلاق الإعارات والحجوزات النشطة قبل الأرشفة.',
  'Catégories':'الفئات','Ajouter une catégorie':'إضافة فئة','Renommer':'إعادة التسمية','Nom de la catégorie':'اسم الفئة','Rapport mensuel':'تقرير شهري',
  'Inventaire':'الجرد','Mois':'الشهر','Règles de prêt':'قواعد الإعارة','Durée maximale (jours)':'المدة القصوى (أيام)',
  'Maximum emprunté':'الحد الأقصى للنسخ','Délai de retrait (jours)':'مهلة الاستلام (أيام)','Relance tous les (jours)':'التذكير كل (أيام)',
  'Retard (MAD par jour)':'التأخير (درهم لليوم)','Perte (MAD)':'الفقدان (درهم)','Canaux de notification':'قنوات الإشعار',
  'Imprimer / PDF':'طباعة / PDF','Aucun prêt actif':'لا توجد إعارة نشطة','Clôturés et en cours':'المغلقة والجارية',
  'Historique de l’emprunteur':'سجل المستعير','Modèle CSV':'نموذج CSV','Aperçu de l’import':'معاينة الاستيراد',
  'Choisir un fichier CSV':'اختيار ملف CSV','Ligne':'السطر','Résultat':'النتيجة','Prêt à importer':'جاهز للاستيراد',
  'Enregistré':'تم الحفظ','Français':'الفرنسية','Arabe':'العربية','Anglais':'الإنجليزية','Espagnol':'الإسبانية','Autre':'أخرى',
  'Exemplaire (optionnel)':'النسخة (اختياري)','Retirer la couverture':'إزالة الغلاف','Prêts en retard':'الإعارات المتأخرة',
  'Bibliothèque et suivi des exemplaires physiques.':'المكتبة وتتبع النسخ المادية.',
  'Imprimer toutes les étiquettes':'طباعة جميع الملصقات','Restaurer l’exemplaire':'استعادة النسخة',
};

const dayAfter = (date, delta) => new Date(Date.parse(date) + delta * 86400000).toISOString().slice(0, 10);
const lastState = { available: 'ok', ready: 'ok', returned: 'ok', fulfilled: 'ok', overdue: 'bad', lost: 'bad', damaged: 'warn', reserved: 'warn', waiting: 'warn' };
const events = { 'create-book':'Ajouter un livre','update-book':'Modifier','archive-book':'Archiver','restore-book':'Restaurer',
  'add-copies':'Ajouter un exemplaire','copy-state':'Modifier l’état',checkout:'Nouveau prêt',return:'Enregistrer un retour',
  'lost-loan':'Déclarer perdu',extend:'Prolonger',reserve:'Réserver','cancel-reservation':'Annuler la réservation' };

export async function renderLibrary(root, arg, { h, api, ui, user, t, lang, toast, fdate, pill, money }) {
  const tr = (key) => lang() === 'ar' ? AR[key] || t(key) : key;
  const admin = ['admin','directeur'].includes(user.role);
  const write = admin || user.role === 'secretaire';
  const fetch = (path, params) => api(apiBase + path + (params ? '?' + new URLSearchParams(params) : ''));
  const send = (path, body, method = 'POST') => api(apiBase + path, { method, body });
  const button = (icon, label, run, cls) => ui.button(icon, tr(label), () => Promise.resolve().then(run).catch((e) => toast(e.message, true)), cls);
  const titleBar = ui.head(tr('Bibliothèque'), tr('Bibliothèque et suivi des exemplaires physiques.'));
  const stage = h('div', { class: 'library-stage' }, ui.loading());
  const personArg = /^(student|teacher|staff)-(\d+)$/.exec(arg || '');
  const catalogueState = { q: '', category: '', language: '', status: 'active', sort: 'title', dir: 'asc', offset: 0 };
  const loanState = { q: '', status: '', offset: 0, ...(personArg ? { borrower_type: personArg[1], borrower_id: personArg[2] } : {}) };
  let active = personArg ? 'loans' : 'overview';
  let opts = await fetch('/options');
  if (!root.isConnected) return;
  const tabs = [['overview','Vue d’ensemble'],['catalog','Catalogue'],['loans','Prêts et retours'],
    ['reservations','Réservations et retards'],['reports','Paramètres et rapports']];
  const df = new Intl.NumberFormat(lang() === 'ar' ? 'ar-MA' : 'fr-MA');
  root.classList.add('library-module');
  const navigation = h('div');
  root.append(titleBar, navigation, stage);
  function refreshTabs() {
    navigation.replaceChildren(ui.tabs(tabs.map(([key, value]) => [key,tr(value)]), active, (key) => { active = key; draw(); }));
  }
  refreshTabs();

  const field = (label, value) => h('label', {}, tr(label), value);
  const input = (label, attrs = {}) => h('input', { 'aria-label': tr(label), ...attrs });
  const choice = (label, values, value = '') => {
    const select = h('select', { 'aria-label': tr(label) }, ...values.map(([id, label]) => h('option', { value: String(id) }, tr(label))));
    select.value = String(value ?? '');
    return select;
  };
  const badge = (value) => pill(tr(stateLabel[value] || value), lastState[value] || 'mut');
  const dateCell = (s) => s ? fdate(String(s).slice(0, 10)) : '—';
  const toastSaved = () => toast(tr('Enregistré'));
  const form = (title, nodes, onSave, drawer = true) => ui.form({ title: tr(title), nodes, onSave, drawer });
  const grid = (...nodes) => h('div', { class: 'library-form-grid' }, ...nodes);
  const row = (...cells) => h('tr', {}, ...cells.map((cell) => h('td', {}, cell ?? '—')));
  const table = (heads, rows) => rows.length ? ui.table(heads.map((x) => typeof x === 'string' ? tr(x) : x), rows) : ui.empty(tr('Aucune donnée'), '', 'BookOpen');
  const blank = () => ui.empty(tr('Aucun résultat'), '', 'Search');
  const labelPair = (key, value) => h('div', {}, h('dt', {}, tr(key)), h('dd', {}, value || '—'));
  const details = (pairs) => h('dl', { class: 'library-info' }, ...pairs.map(([key,value]) => labelPair(key,value)));
  const confirmed = async (label, run, message = label + ' ?') => {
    if (await ui.ask(tr(message), { title: tr(label), confirmLabel: tr(label) })) await run();
  };
  async function draw(reload = false) {
    const slot = h('div', { class: 'library-stack' }, ui.loading());
    stage.replaceChildren(slot);
    try {
      if (reload || active === 'overview') opts = await fetch('/options');
      if (!slot.isConnected) return;
      slot.replaceChildren();
      await ({ overview, catalog, loans, reservations, reports }[active])(slot);
    } catch (e) { if (slot.isConnected) slot.replaceChildren(ui.failure(e.message, () => draw(true))); }
  }
  async function changed(again) {
    toastSaved();
    if (again) await again();
    await draw(true);
  }

  function overview(slot) {
    const metrics = [['books','BookOpen','Livres'],['copies','LibraryBig','Exemplaires'],['available','Check','Disponibles'],
      ['open','ArrowRightLeft','Prêts en cours'],['overdue','Clock3','Retards'],['reservations','CalendarDays','Réservations']];
    slot.append(ui.metrics(...metrics.map(([key,icon,label]) => ui.metric(icon,tr(label),df.format(opts.totals[key])))),
      ui.panel(ui.bar(tr('Titres les plus empruntés')), table(['Titre','Emprunts'], opts.top.map((r) => row(r.title, df.format(r.count))))));
  }

  function pagination(output, data, request) {
    output.append(ui.pagination({ total: data.total, offset: data.offset, size: data.size, go: request }));
  }
  function exportMenu(label, supplier, filename, reportTitle) {
    const trigger = button('Download', label, () => ui.menu(trigger, [
      { icon: 'FileDown', label: 'Excel (.xlsx)', run: async () => exportWorkbook(await supplier(), reportTitle, lang() === 'ar', filename + '.xlsx') },
      { icon: 'FileDown', label: 'CSV', run: async () => ui.download(filename + '.csv', ui.toCsv(await supplier())) },
      { icon: 'Printer', label: tr('Imprimer / PDF'), run: async () => {
        const [headers, ...rows] = await supplier();
        ui.printSheet(h('section', { class: 'library-print-report' }, h('h1', {}, reportTitle),
          table(headers, rows.map((r) => row(...r)))));
      } },
    ]));
    trigger.setAttribute('aria-haspopup','menu');
    return trigger;
  }

  async function catalog(slot) {
    const out = h('div', {}, ui.loading());
    const search = input('Rechercher', { type: 'search', placeholder: tr('Rechercher'), value: catalogueState.q });
    const picks = [
      ['category', 'Catégorie', [['','Tous'], ...opts.categories.map((c) => [c,c])]],
      ['language', 'Langue', [['','Tous'], ...opts.languages.map((l) => [l,langLabel[l] || l])]],
      ['status', 'Statut', [['active','Actifs'],['archived','Archivés'],['all','Tous']]],
    ].map(([key,label,items]) => {
      const select = choice(label,items,catalogueState[key]);
      select.addEventListener('change', () => { catalogueState[key] = select.value; update(0); });
      return field(label,select);
    });
    const keys = [['title','Titre'],['author','Auteur'],['category','Catégorie'],['language','Langue'],['isbn','ISBN'],['copies','Exemplaires'],['available','Disponibles']];
    const files = async () => [keys.map(([,label]) => tr(label)).concat(tr('Statut')), ...(await fetch('/catalog/export', catalogueState)).map((r) =>
      [...keys.map(([key]) => key === 'language' ? tr(langLabel[r.language] || r.language || '') : r[key] ?? ''), tr(r.archived_at ? 'Archivé' : 'Actifs')])];
    slot.append(ui.panel(ui.bar(tr('Catalogue'),
      write && button('Plus','Ajouter un livre',() => bookForm(), 'primary'),
      write && button('Upload','Importer',importBooks), exportMenu('Exporter',files,'catalogue',tr('Catalogue'))),
      h('div', { class: 'st-filters library-filters' }, ui.search(search), ...picks), out));
    let ticket = 0, timer;
    search.addEventListener('input', () => {
      clearTimeout(timer);
      ++ticket;
      catalogueState.q = search.value;
      timer = setTimeout(() => update(0), 200);
    });
    async function update(offset = catalogueState.offset) {
      catalogueState.offset = offset;
      const seq = ++ticket;
      out.replaceChildren(ui.loading());
      try {
        const data = await fetch('/catalog', catalogueState);
        if (seq !== ticket || !slot.isConnected) return;
        if (!data.rows.length) { out.replaceChildren(blank()); return; }
        const headers = keys.map(([key,label]) => h('button', { type: 'button', class: 'library-link',
          'aria-pressed': String(catalogueState.sort === key), onclick: () => {
            catalogueState.dir = catalogueState.sort === key && catalogueState.dir === 'asc' ? 'desc' : 'asc';
            catalogueState.sort = key;
            update(0);
          } }, tr(label), catalogueState.sort === key ? (catalogueState.dir === 'asc' ? ' ↑' : ' ↓') : ''));
        out.replaceChildren(table([...headers,'Statut',''],data.rows.map((r) => row(
          h('button', { type:'button', class:'library-link library-title', onclick: () => openBook(r.id) },r.title),
          r.author,r.category,tr(langLabel[r.language] || r.language || '—'),h('bdi',{},r.isbn || '—'),r.copies,r.available,
          r.archived_at ? badge('archived') : r.available ? badge('available') : pill(tr('Indisponible'),'mut'),
          ui.more(tr('Plus d’actions') + ' · ' + r.title, () => bookActions(r))))));
        pagination(out,data,update);
      } catch (e) { if (seq === ticket && slot.isConnected) out.replaceChildren(ui.failure(e.message,update)); }
    }
    await update();
  }

  function bookActions(b, again) {
    return [
      { icon:'Eye',label:tr('Consulter'),run:() => openBook(b.id) },
      write && !b.archived_at && { icon:'Pencil',label:tr('Modifier'),run:async () => bookForm((await fetch('/books/' + b.id)).book,again) },
      write && !b.archived_at && { icon:'Plus',label:tr('Ajouter un exemplaire'),run:() => addCopy(b,again) },
      write && !b.archived_at && { icon:'ArrowRightLeft',label:tr('Nouveau prêt'),run:() => loanForm(b,again) },
      write && !b.archived_at && { icon:'CalendarDays',label:tr('Réserver'),run:() => reserveForm(b,again) },
      { icon:'Printer',label:tr('Imprimer les étiquettes'),run:async () => labels((await fetch('/books/' + b.id)).copies.filter((r) => !r.archived_at)) },
      write && { icon:b.archived_at ? 'ArchiveRestore' : 'Archive',label:tr(b.archived_at ? 'Restaurer' : 'Archiver'),
        run:() => confirmed(b.archived_at ? 'Restaurer' : 'Archiver', async () => {
          await send('/books/' + b.id + '/archive',{ archive:!b.archived_at });
          await changed(again);
        }, b.archived_at ? 'Restaurer' : 'Les prêts et réservations actifs doivent être clôturés avant l’archivage.') },
    ];
  }

  function bookForm(book = null, again) {
    const fields = [['title','Titre'],['author','Auteur'],['isbn','ISBN'],['publisher','Éditeur'],['published_year','Année de publication'],
      ['category','Catégorie'],['language','Langue'],['location','Emplacement'], ...(!book ? [['copies','Exemplaires']] : [])];
    const controls = new Map(fields.map(([key,label]) => [key,
      key === 'category' ? choice(label,[['','—'],...opts.categories.map((c)=>[c,c])],book?.category) :
      key === 'language' ? choice(label,[['','—'],...Object.entries(langLabel),...(book?.language && !langLabel[book.language] ? [[book.language,book.language]] : [])],book?.language) :
      input(label,{ type:['copies','published_year'].includes(key) ? 'number' : 'text', min:key === 'published_year' ? 1 : 0,
        value:book?.[key] ?? (key === 'copies' ? 1 : ''), required:key === 'title' })]));
    let cover = book?.cover || null;
    const coverInput = input('Couverture',{ type:'file',accept:'image/png,image/jpeg' });
    const preview = h('div',{ class:'library-cover-preview' });
    const drawCover = () => preview.replaceChildren(...(cover ? [h('img',{ src:cover,alt:tr('Couverture') }),
      button('X','Retirer la couverture',() => { cover = null; coverInput.value = ''; drawCover(); })] : []));
    drawCover();
    let pending = Promise.resolve();
    coverInput.addEventListener('change',() => {
      const file = coverInput.files[0];
      if (!file) return;
      if (file.size > 175000 || !['image/png','image/jpeg'].includes(file.type)) {
        toast('PNG / JPG · 175 Ko maximum',true);
        coverInput.value = '';
        return;
      }
      pending = new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => { cover = reader.result; drawCover(); resolve(); };
        reader.onerror = () => { toast(reader.error.message,true); resolve(); };
        reader.readAsDataURL(file);
      });
    });
    form(book ? 'Modifier' : 'Ajouter un livre', [
      grid(...fields.map(([key,label]) => field(label,controls.get(key)))), field('Couverture',coverInput), preview,
    ], async () => {
      await pending;
      const body = Object.fromEntries([...controls].map(([key, el]) => [key,el.value]));
      body.cover = cover;
      await send('/books' + (book ? '/' + book.id : ''),body,book ? 'PUT' : 'POST');
      await changed(again);
    });
  }

  function addCopy(b, again) {
    const count = input('Exemplaires',{ type:'number',min:1,max:100,value:1 });
    form('Ajouter un exemplaire',field('Exemplaires',count),async () => {
      await send('/books/' + b.id + '/copies',{ count:Number(count.value) });
      await changed(again);
    },false);
  }

  function copyForm(c, again) {
    const status = choice('État',[['available','Disponible'],['damaged','Endommagé'],['lost','Perdu']],c.condition);
    const archived = input('Archivé',{ type:'checkbox',checked:!!c.archived_at });
    form('Modifier l’état',[field('Code-barres', input('Code-barres',{ value:c.barcode,readonly:true })),field('État',status),
      h('label',{ class:'library-check' },archived,tr('Archivé'))],async () => {
      await send('/copies/' + c.id,{ condition:status.value,archived:archived.checked },'PUT');
      await changed(again);
    },false);
  }

  async function openBook(id) {
    const holder = h('div',{ class:'library-stack' });
    form('Dossier livre',holder,null,true);
    let activeTab = 'info', record;
    const top = h('div');
    const pane = h('div',{},ui.loading());
    holder.append(top,pane);
    const sections = [['info','Informations'],['copies','Exemplaires'],['loans','Prêts'],['holds','Réservations'],...(write ? [['history','Historique']] : [])];
    const tabview = ui.tabs(sections.map(([k,v])=>[k,tr(v)]),activeTab,(key) => { activeTab = key; reveal(); });
    holder.insertBefore(tabview,pane);
    async function load() {
      try {
        record = await fetch('/books/' + id);
        if (!holder.isConnected) return;
        top.replaceChildren(ui.bar(record.book.title,ui.more(tr('Plus d’actions'),() => bookActions(record.book,load).slice(1))));
        await reveal();
      } catch (e) { pane.replaceChildren(ui.failure(e.message,load)); }
    }
    async function reveal() {
      if (!record) return;
      const place = h('div',{},ui.loading());
      pane.replaceChildren(place);
      const { book:b,copies,history } = record;
      try {
        if (activeTab === 'info') place.replaceChildren(h('div',{ class:'library-book-info' },
          b.cover && h('img',{ src:b.cover,alt:tr('Couverture') }),details([['Titre',b.title],['Auteur',b.author],['ISBN',b.isbn],
            ['Éditeur',b.publisher],['Année de publication',b.published_year],['Catégorie',b.category],
            ['Langue',tr(langLabel[b.language] || b.language || '')],['Emplacement',b.location],['Exemplaires',String(b.copies)],
            ['Statut',b.archived_at ? badge('archived') : tr('Actifs')]])));
        else if (activeTab === 'copies') place.replaceChildren(
          h('div',{ class:'st-actions' },write && !b.archived_at && button('Plus','Ajouter un exemplaire',() => addCopy(b,load)),
            copies.some((c)=>!c.archived_at) && button('Printer','Imprimer toutes les étiquettes',() => labels(copies.filter((c)=>!c.archived_at)))),
          table(['Code-barres','État','Statut',''],copies.map((c) => row(h('bdi',{},c.barcode),badge(c.condition),badge(c.status),
            ui.more(tr('Plus d’actions'),[
              { icon:'Printer',label:tr('Imprimer les étiquettes'),run:() => labels([c]) },
              write && !b.archived_at && !['loaned','reserved'].includes(c.status) && { icon:'Pencil',label:tr('Modifier l’état'),run:() => copyForm(c,load) },
              write && !b.archived_at && c.status === 'available' && { icon:'ArrowRightLeft',label:tr('Prêter'),run:() => loanForm(b,load,c.barcode) },
            ])))));
        else if (activeTab === 'loans') await loanGrid(place,{ book_id:id,offset:0 },load);
        else if (activeTab === 'holds') await holdsGrid(place,{ book_id:id,offset:0 },load);
        else place.replaceChildren(table(['Date','Actions','Utilisateur'],history.map((event) => row(dateCell(event.at),tr(events[event.action] || event.action),event.actor))));
      } catch (e) { if (place.isConnected) place.replaceChildren(ui.failure(e.message,reveal)); }
    }
    await load();
  }

  function personPicker(initial = {}) {
    const type = choice('Emprunteur',Object.entries(typeLabel),initial.borrower_type || 'student');
    const search = input('Chercher par nom, Massar ou matricule',{ type:'search',placeholder:tr('Chercher par nom, Massar ou matricule') });
    const values = choice('Emprunteur',[['','—']]);
    const error = h('small',{ class:'muted' });
    let stamp = 0,timer;
    async function fill(initialId) {
      const id = ++stamp;
      values.replaceChildren(h('option',{ value:'' },'—'));
      try {
        const people = await fetch('/borrowers',{ type:type.value,q:initialId || search.value });
        if (id !== stamp) return;
        values.replaceChildren(h('option',{ value:'' },'—'),...people.map((p) =>
          h('option',{ value:String(p.id) },[p.last_name + ' ' + p.first_name,p.massar || p.matricule].join(' · '))));
        if (initialId) values.value = String(initialId);
        error.textContent = people.length ? '' : tr('Aucun résultat');
      } catch (e) { if (id === stamp) error.textContent = e.message; }
    }
    type.addEventListener('change',() => { search.value = ''; fill(); });
    search.addEventListener('input',() => {
      clearTimeout(timer);
      ++stamp;
      values.value = '';
      timer = setTimeout(fill,180);
    });
    fill(initial.borrower_id);
    return { type, get:() => ({ borrower_type:type.value,borrower_id:values.value ? Number(values.value) : null }),
      node:h('div',{ class:'library-picker' },grid(field('Emprunteur',type),field('Chercher par nom, Massar ou matricule',search)),
        field('Emprunteur',values),error) };
  }

  function bookPicker(b, showUnavailable = false) {
    const search = input('Rechercher',{ type:'search',placeholder:tr('Rechercher'),value:b?.title || '' });
    const values = choice('Livre',[['','—'],...(b ? [[b.id,b.title]] : [])],b?.id);
    const error = h('small',{ class:'muted' });
    let stamp = 0,timer;
    async function fill() {
      const id = ++stamp;
      try {
        const set = (await fetch('/catalog',{ q:search.value,limit:50 })).rows;
        if (id !== stamp) return;
        const rows = set.filter((r) => !showUnavailable || !r.available);
        values.replaceChildren(h('option',{ value:'' },'—'),...rows.map((r) => h('option',{ value:String(r.id) },
          r.title + ' · ' + df.format(r.available) + ' ' + tr('Disponibles'))));
        error.textContent = rows.length ? '' : tr('Aucun résultat');
      } catch (e) { if (id === stamp) error.textContent = e.message; }
    }
    search.addEventListener('input',() => {
      clearTimeout(timer);
      ++stamp;
      values.value = '';
      timer = setTimeout(fill,180);
    });
    if (!b) fill();
    return { get:() => Number(values.value) || null,node:h('div',{ class:'library-picker' },field('Rechercher',search),field('Livre',values),error) };
  }

  function loanForm(b, again, barcode, reservation) {
    const borrower = personPicker(reservation || {});
    const books = bookPicker(b);
    const scan = input('Scanner ou saisir le code-barres',{ type:'text',inputmode:'numeric',pattern:'[0-9]+',value:barcode || '',dir:'ltr' });
    const loaned = input('Date du prêt',{ type:'date',value:opts.day,max:opts.day });
    const due = input('Date limite',{ type:'date',value:dayAfter(opts.day,opts.rules[borrower.type.value].days) });
    const defaultDue = () => { if (loaned.value) due.value = dayAfter(loaned.value,opts.rules[borrower.type.value].days); };
    loaned.addEventListener('change',defaultDue);
    borrower.type.addEventListener('change',defaultDue);
    const receipt = input('Imprimer le reçu',{ type:'checkbox' });
    form('Nouveau prêt',[borrower.node,books.node,field('Scanner ou saisir le code-barres',scan),grid(field('Date du prêt',loaned),field('Date limite',due)),
      h('label',{ class:'library-check' },receipt,tr('Imprimer le reçu'))],async () => {
      const result = await send('/loans',{ ...borrower.get(),book_id:books.get(),barcode:scan.value.trim() || null,loaned_on:loaned.value,due_on:due.value });
      await changed(again);
      if (receipt.checked) printReceipt(await fetch('/loans/' + result.id));
    });
  }

  function returnForm(loan, again, startingCondition = 'available') {
    const match = input('Scanner ou saisir le code-barres',{ type:'search',placeholder:tr('Scanner ou saisir le code-barres') });
    const loans = choice('Livre',[['','—']]);
    const error = h('small',{ class:'muted' });
    const selected = new Map();
    let ticket = 0,timer;
    async function fill() {
      const seq = ++ticket;
      const q = match.value.trim();
      try {
        const result = await fetch('/loans',{ status:'active',limit:100,...(/^\d+$/.test(q) ? { barcode:q } : { q }) });
        if (seq !== ticket) return;
        selected.clear();
        loans.replaceChildren(h('option',{ value:'' },'—'),...result.rows.map((r) => {
          selected.set(String(r.id),r);
          return h('option',{ value:String(r.id) },[r.title,r.borrower,r.barcode].filter(Boolean).join(' · '));
        }));
        if (result.rows.length === 1) loans.value = String(result.rows[0].id);
        error.textContent = result.rows.length ? '' : tr('Aucun prêt actif');
      } catch (e) { if (seq === ticket) error.textContent = e.message; }
    }
    match.addEventListener('input',() => {
      clearTimeout(timer);
      ++ticket;
      loans.value = '';
      selected.clear();
      timer = setTimeout(fill,180);
    });
    if (!loan) fill();
    const condition = choice('État au retour',[['available','Disponible'],['damaged','Endommagé'],['lost','Perdu']],startingCondition);
    const returned = input('Date du retour',{ type:'date',value:opts.day,max:opts.day });
    const note = h('textarea',{ maxlength:700,rows:3 });
    form('Enregistrer un retour',[
      loan ? details([['Livre',loan.title],['Emprunteur',loan.borrower],['Code-barres',loan.barcode]]) :
        h('div',{ class:'library-picker' },field('Scanner ou saisir le code-barres',match),field('Livre',loans),error),
      grid(field('État au retour',condition),field('Date du retour',returned)),field('Note de retour',note),
    ],async () => {
      const id = loan?.id || selected.get(loans.value)?.id;
      if (!id) throw new Error(tr('Aucun prêt actif'));
      const result = await send('/loans/' + id + '/return',{ condition:condition.value,returned_on:returned.value,note:note.value });
      await changed(again);
      if (result.penalty) toast(tr('Pénalité') + ' · ' + money(result.penalty));
    });
  }

  function printReceipt(l) {
    ui.printSheet(h('section',{ class:'library-receipt' },h('h1',{},tr('Reçu de prêt') + ' · #' + l.id),
      h('p',{},[opts.school.name,opts.school.phone].filter(Boolean).join(' · ')),
      details([['Livre',l.title],['Code-barres',l.barcode],['Emprunteur',l.borrower],['Date du prêt',dateCell(l.loaned_on)],
        ['Date limite',dateCell(l.due_on)],['Date du retour',dateCell(l.returned_on)],['Statut',badge(l.status)],['Pénalité',money(l.penalty)],
        ...(l.return_condition ? [['État au retour',badge(l.return_condition)]] : []), ...(l.return_note ? [['Note de retour',l.return_note]] : [])])));
  }
  function loanActions(l, again) {
    return [
      { icon:'Printer',label:tr('Imprimer le reçu'),run:() => printReceipt(l) },
      l.borrower_id && { icon:'Users',label:tr('Historique de l’emprunteur'),run:() => { location.hash = '#library/' + l.borrower_type + '-' + l.borrower_id; } },
      write && !l.returned_on && { icon:'ArrowRightLeft',label:tr('Enregistrer un retour'),run:() => returnForm(l,again) },
      write && l.status === 'open' && { icon:'CalendarDays',label:tr('Prolonger'),run:() => {
        const due = input('Date limite',{ type:'date',value:dayAfter(l.due_on,1) });
        form('Prolonger le prêt',field('Date limite',due),async () => {
          await send('/loans/' + l.id + '/extend',{ due_on:due.value }); await changed(again);
        },false);
      } },
      write && !l.returned_on && { icon:'CircleAlert',label:tr('Déclarer perdu'),run:() => returnForm(l,again,'lost') },
    ];
  }

  async function loanGrid(out, params, after) {
    let request = 0;
    async function update(offset = params.offset || 0) {
      params.offset = offset;
      const stamp = ++request;
      out.replaceChildren(ui.loading());
      try {
        const data = await fetch('/loans',params);
        if (stamp !== request || !out.isConnected) return;
        const callback = after || update;
        out.replaceChildren(table(['Livre','Emprunteur','Code-barres','Date du prêt','Date limite','Date du retour','État au retour','Statut','Pénalité',''],
          data.rows.map((l) => row(l.title,l.borrower,h('bdi',{},l.barcode || '—'),dateCell(l.loaned_on),dateCell(l.due_on),dateCell(l.returned_on),
            l.return_condition ? badge(l.return_condition) : '—',badge(l.status),
            l.penalty ? money(l.penalty) : '—',ui.more(tr('Plus d’actions'),() => loanActions(l,callback))))));
        pagination(out,data,update);
      } catch (e) { if (stamp === request) out.replaceChildren(ui.failure(e.message,update)); }
    }
    await update();
  }

  async function loans(slot) {
    const output = h('div');
    const search = input('Rechercher',{ type:'search',placeholder:tr('Rechercher'),value:loanState.q });
    const status = choice('Statut',[['','Tous'],['active','Prêts en cours'],['open','En cours'],['overdue','En retard'],
      ['returned','Rendu'],['lost','Perdu']],loanState.status);
    const redraw = () => loanGrid(output,loanState);
    let timer;
    search.addEventListener('input',() => {
      clearTimeout(timer); timer = setTimeout(() => { loanState.q = search.value; loanState.offset = 0; redraw(); },180);
    });
    status.addEventListener('change',() => { loanState.status = status.value; loanState.offset = 0; redraw(); });
    const toolbar = h('div',{ class:'st-filters library-filters' },ui.search(search),field('Statut',status));
    if (loanState.borrower_id) toolbar.append(h('span',{ class:'pill mut' },tr('Historique de l’emprunteur')),
      button('X','Tous',() => { location.hash = '#library'; }));
    if (write) toolbar.append(button('Users','Historique de l’emprunteur',() => {
      const p = personPicker();
      form('Historique de l’emprunteur',p.node,() => {
        const who = p.get();
        if (!who.borrower_id) throw new Error(tr('Aucun résultat'));
        location.hash = '#library/' + who.borrower_type + '-' + who.borrower_id;
      },false);
    }));
    slot.append(ui.panel(ui.bar(tr('Prêts et retours'),write && button('Plus','Nouveau prêt',() => loanForm(), 'primary'),
      write && button('ArrowRightLeft','Enregistrer un retour',() => returnForm())),toolbar,output));
    await redraw();
  }

  function reserveForm(b, again) {
    const borrower = personPicker();
    const books = bookPicker(b,true);
    form('Nouvelle réservation',[borrower.node,books.node],async () => {
      await send('/reservations',{ ...borrower.get(),book_id:books.get() });
      await changed(again);
    });
  }
  async function holdsGrid(out, params, after) {
    let ticket = 0;
    async function update(offset = params.offset || 0) {
      params.offset = offset;
      const stamp = ++ticket;
      out.replaceChildren(ui.loading());
      try {
        const data = await fetch('/reservations',params);
        if (stamp !== ticket || !out.isConnected) return;
        out.replaceChildren(table(['Livre','Emprunteur','Statut','Position','Disponible jusqu’au',''],
          data.rows.map((r) => row(r.title,r.borrower,badge(r.status),r.position,dateCell(r.ready_until),
            write && ['waiting','ready'].includes(r.status) ? ui.more(tr('Plus d’actions'),[
              r.status === 'ready' && { icon:'ArrowRightLeft',label:tr('Prêter'),run:() => loanForm({ id:r.book_id,title:r.title },
                after || update,String(r.copy_id).padStart(10,'0'),r) },
              { icon:'X',label:tr('Annuler la réservation'),run:() => confirmed('Annuler la réservation',async () => {
                await send('/reservations/' + r.id + '/cancel',{}); await changed(after || update);
              }) },
            ]) : null))));
        pagination(out,data,update);
      } catch (e) { if (stamp === ticket) out.replaceChildren(ui.failure(e.message,update)); }
    }
    await update();
  }

  async function reservations(slot) {
    const holds = h('div'), late = h('div');
    const params = { offset:0,status:'' };
    const filter = choice('Statut',[['','Tous'],...['waiting','ready','fulfilled','expired','cancelled'].map((s)=>[s,stateLabel[s]])]);
    filter.addEventListener('change',() => { params.status = filter.value; params.offset = 0; holdsGrid(holds,params); });
    slot.append(ui.panel(ui.bar(tr('File de réservation'),write && button('Plus','Nouvelle réservation',() => reserveForm(), 'primary')),
      h('div',{ class:'st-filters library-filters' },field('Statut',filter)),holds),
      ui.panel(ui.bar(tr('Prêts en retard')),late));
    await Promise.all([holdsGrid(holds,params,() => draw(true)),loanGrid(late,{ status:'overdue',offset:0 },() => draw(true))]);
  }

  function categoryForm(before) {
    const name = input('Nom de la catégorie',{ value:before || '',maxlength:60,required:true });
    form(before ? 'Renommer' : 'Ajouter une catégorie',field('Nom de la catégorie',name),async () => {
      await send('/categories',{ previous:before,name:name.value },before ? 'PUT' : 'POST');
      await changed();
    },false);
  }

  function reportSettings() {
    const cfg = opts.settings;
    const rules = Object.entries(cfg.rules).map(([key,r]) => [key,
      input('Durée maximale (jours)',{ type:'number',value:r.days,min:1,max:365 }),
      input('Maximum emprunté',{ type:'number',value:r.max,min:1,max:100 })]);
    const values = [['holdDays','Délai de retrait (jours)',1,30,1],['reminderEvery','Relance tous les (jours)',1,30,1],
      ['latePerDay','Retard (MAD par jour)',0,10000,0.01],['lostFee','Perte (MAD)',0,10000,0.01]]
      .map(([key,label,min,max,step])=>[key,label,input(label,{ type:'number',value:cfg[key],min,max,step })]);
    const channels = ['sms','whatsapp'].map((name)=>[name,input(name,{ type:'checkbox',checked:cfg.channels.includes(name) })]);
    return ui.panel(ui.bar(tr('Règles de prêt')),h('div',{ class:'st-pad library-stack' },
      table(['Emprunteur','Durée maximale (jours)','Maximum emprunté'],rules.map(([key,days,max])=>row(tr(typeLabel[key]),days,max))),
      grid(...values.map(([,label,el])=>field(label,el))),
      h('fieldset',{ class:'library-channels' },h('legend',{},tr('Canaux de notification')),
        ...channels.map(([key,el])=>h('label',{ class:'library-check' },el,key === 'sms' ? 'SMS' : 'WhatsApp'))),
      h('div',{ class:'st-actions' },button('Check','Enregistrer',async () => {
        await send('/settings',{
          rules:Object.fromEntries(rules.map(([key,days,max])=>[key,{ days:Number(days.value),max:Number(max.value) }])),
          channels:channels.filter(([,el])=>el.checked).map(([key])=>key),
          ...Object.fromEntries(values.map(([key,,el])=>[key,Number(el.value)])),
        },'PUT');
        await changed();
      },'primary'))));
  }

  async function reports(slot) {
    if (admin && opts.settings) slot.append(reportSettings());
    if (write) slot.append(ui.panel(ui.bar(tr('Catégories'),button('Plus','Ajouter une catégorie',() => categoryForm())),
      table(['Catégorie',''],opts.categories.map((c)=>row(c,button('Pencil','Renommer',() => categoryForm(c),'sm'))))));
    slot.append(ui.panel(ui.bar(tr('Rapport mensuel'),exportMenu('Exporter',async () => [[tr('Mois'),tr('Emprunts')],...opts.monthly.map((x)=>[x.month,x.count])],
      'bibliotheque-emprunts',tr('Rapport mensuel'))),table(['Mois','Emprunts'],opts.monthly.map((x)=>row(x.month,df.format(x.count))))));
    const zone = h('div',{},ui.loading());
    slot.append(ui.panel(ui.bar(tr('Inventaire')),zone));
    const rows = await fetch('/inventory');
    if (!slot.isConnected) return;
    const show = (offset) => {
      const format = [['title','Titre'],['barcode','Code-barres'],['condition','État'],['status','Statut']];
      zone.replaceChildren(h('div',{ class:'st-filters' },exportMenu('Exporter',async () => [format.map(([,label])=>tr(label)),
        ...rows.map((r)=>[r.title,r.barcode,tr(stateLabel[r.condition]),tr(stateLabel[r.status])])],'bibliotheque-inventaire',tr('Inventaire'))),
        table([...format.map(([,label])=>label),''],rows.slice(offset,offset+30).map((r)=>
          row(r.title,h('bdi',{},r.barcode),badge(r.condition),badge(r.status),button('Eye','Consulter',() => openBook(r.book_id),'sm')))));
      pagination(zone,{ total:rows.length,offset,size:30 },show);
    };
    show(0);
  }

  function importBooks() {
    const keys = ['title','author','isbn','publisher','published_year','category','language','location','copies'];
    const aliases = ['titre','auteur','isbn','editeur','annee','categorie','langue','emplacement','exemplaires'];
    const file = input('Choisir un fichier CSV',{ type:'file',accept:'.csv,text/csv' });
    const preview = h('div');
    let rows = [], valid = false, current = 0;
    const prepare = async () => {
      const selected = file.files[0];
      if (!selected) return;
      const token = ++current;
      valid = false;
      preview.replaceChildren(ui.loading());
      try {
        if (selected.size > 600000) throw new Error('CSV · 600 Ko maximum');
        const [header,...raw] = ui.parseCsv(await selected.text());
        if (!header) throw new Error(tr('Aucune donnée'));
        const fields = header.map((name) => keys.includes(name.trim()) ? name.trim() : keys[aliases.indexOf(ui.norm(name).trim())]);
        if (!fields.includes('title')) throw new Error('Colonne titre / title requise');
        const data = raw.map((cells) => Object.fromEntries(fields.flatMap((key,i)=>key ? [[key,cells[i]?.trim() || '']] : [])));
        const result = await send('/import',{ rows:data });
        if (token !== current) return;
        rows = data;
        valid = result.errors === 0;
        preview.replaceChildren(h('h3',{},tr('Aperçu de l’import') + ' · ' + result.rows.length),
          table(['Ligne','Titre','Résultat'],result.rows.map((r)=>row(r.line,r.title,r.error || tr('Prêt à importer')))));
      } catch (e) { if (token === current) preview.replaceChildren(ui.failure(e.message)); }
    };
    file.addEventListener('change',prepare);
    ui.form({ title:tr('Importer'),drawer:true,saveLabel:tr('Importer'),nodes:[
      button('Download','Modèle CSV',() => ui.download('catalogue-modele.csv',ui.toCsv([keys]))),field('Choisir un fichier CSV',file),preview,
    ],onSave:async () => {
      if (!valid) throw new Error(tr('Aperçu de l’import') + ' · ' + tr('Aucune donnée'));
      await send('/import',{ rows,commit:true });
      await changed();
    } });
  }

  function labels(copies) {
    if (!copies.length) throw new Error(tr('Aucune donnée'));
    ui.printSheet(h('div',{ class:'library-labels' },...copies.map((c)=>h('div',{ class:'library-barcode-label' },
      h('strong',{},c.title),barcodeSVG(c.barcode),h('bdi',{},c.barcode)))));
  }
  await draw();
}

const code39 = [0x034,0x121,0x061,0x160,0x031,0x130,0x070,0x025,0x124,0x064];
function barcodeSVG(value) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  const marks = [0x094,...[...value].map((n)=>code39[Number(n)]),0x094];
  let x = 12;
  for (const mark of marks) {
    for (let i = 8; i >= 0; i--) {
      const w = (mark >> i) & 1 ? 3 : 1;
      if (i % 2 === 0) {
        const bar = document.createElementNS(ns,'rect');
        for (const [k,v] of Object.entries({ x,y:0,width:w,height:36,fill:'#000000' })) bar.setAttribute(k,v);
        svg.append(bar);
      }
      x += w;
    }
    x += 1;
  }
  svg.setAttribute('viewBox','0 0 ' + (x + 12) + ' 36');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',value);
  return svg;
}
