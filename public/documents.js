/* Documents et signatures : documents émis, génération, modèles, signature de la direction, vérification. */
const AR = {
  'Documents et signatures': 'الوثائق والتوقيعات', 'Documents émis': 'الوثائق الصادرة', 'Générer un document': 'إنشاء وثيقة', 'Modèles': 'النماذج', 'Signatures': 'التوقيعات', 'Vérification': 'التحقق',
  'Rechercher': 'بحث', 'Tous les types': 'كل الأنواع', 'Tous les statuts': 'كل الوضعيات', 'Valide': 'صالحة', 'Révoqué': 'ملغاة', 'Date': 'التاريخ', 'Type': 'النوع', 'Élève': 'التلميذ', 'Numéro': 'الرقم', 'Signé': 'موقعة', 'Statut': 'الوضعية', 'Oui': 'نعم', 'Non': 'لا', 'Aucun document': 'لا توجد وثائق',
  'Consulter': 'عرض', 'Télécharger': 'تحميل', 'Imprimer': 'طباعة', 'Révoquer': 'إلغاء الوثيقة', 'Motif de la révocation': 'سبب الإلغاء', 'Document révoqué': 'تم إلغاء الوثيقة', 'Plus d’actions': 'المزيد',
  'Attestation de scolarité': 'شهادة مدرسية', 'Bulletin': 'بيان النقط', 'Reçu de paiement': 'وصل الأداء', 'Facture': 'فاتورة', 'Avoir': 'إشعار دائن', 'Semestre': 'الأسدس', 'Semestre 1': 'الأسدس 1', 'Semestre 2': 'الأسدس 2', 'Annuel': 'السنوي', 'Générer': 'إنشاء', 'Champ requis': 'حقل مطلوب',
  'Élèves inscrits uniquement': 'للتلاميذ المسجلين فقط', 'Depuis cette page': 'من هذه الصفحة', 'Depuis le module Finances': 'من وحدة المالية', 'Origine': 'المصدر',
  'Ma signature (apposée sur les PDF)': 'توقيعي (يظهر على الملفات)', 'Aucune signature enregistrée': 'لا يوجد توقيع', 'Enregistrée le': 'حفظ في', 'Effacer': 'مسح', 'Enregistrer': 'حفظ', 'Supprimer': 'حذف', 'Signature enregistrée': 'تم حفظ التوقيع',
  'Cachet numérique simple : il n’a pas la valeur d’une signature électronique qualifiée.': 'ختم رقمي بسيط، وليس توقيعا إلكترونيا مؤهلا.',
  'Code du document': 'رمز الوثيقة', 'Vérifier': 'تحقق', 'Document authentique': 'وثيقة صحيحة', 'Document inconnu': 'وثيقة غير معروفة', 'Ouvrir la page publique de vérification': 'فتح صفحة التحقق العمومية',
};
const TYPES = { attestation: 'Attestation de scolarité', recu: 'Reçu de paiement', facture: 'Facture', avoir: 'Avoir' };
let current = null;

export async function renderDocuments(root, { h, api, can, fdate, pill, toast, lang, ui }) {
  const tr = (s) => (lang() === 'ar' && AR[s]) || s;
  const staff = can('admin', 'directeur', 'secretaire');
  const direction = can('admin', 'directeur');
  const openPdf = (url) => window.open(url, '_blank', 'noopener');
  const select = (list) => h('select', {}, ...list.map(([v, l]) => h('option', { value: v }, l)));

  async function generate(type = 'attestation') {
    const students = await api('/students?limit=5000');
    const student = select(students.map((s) => [s.id, `${s.last_name} ${s.first_name}`]));
    const kind = select([['attestation', tr('Attestation de scolarité')], ['bulletin', tr('Bulletin')]]);
    const semester = select([[1, tr('Semestre 1')], [2, tr('Semestre 2')], [0, tr('Annuel')]]);
    kind.value = type;
    const row = h('div', {}, h('label', {}, tr('Semestre')), semester);
    const sync = () => { row.hidden = kind.value !== 'bulletin'; };
    kind.addEventListener('change', sync);
    sync();
    ui.form({ title: tr('Générer un document'), drawer: true, saveLabel: tr('Générer'), nodes: [h('label', {}, tr('Type')), kind, h('label', {}, tr('Élève')), student, row], onSave: async () => {
      if (!student.value) throw new Error(tr('Champ requis'));
      openPdf(kind.value === 'bulletin' ? `/api/pdf/bulletin/${student.value}?semester=${semester.value}` : `/api/pdf/attestation/${student.value}`);
    } });
  }

  async function issued(box) {
    const docs = await api('/documents');
    const search = h('input', { type: 'search', placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
    const type = select([['', tr('Tous les types')], ...Object.entries(TYPES).map(([k, v]) => [k, tr(v)])]);
    const status = select([['', tr('Tous les statuts')], ['ok', tr('Valide')], ['revoked', tr('Révoqué')]]);
    const list = h('div');
    let offset = 0;
    const print = (d) => {
      const frame = h('iframe', { src: `/api/documents/${d.id}/file`, style: 'position:fixed;width:0;height:0;border:0' });
      frame.addEventListener('load', () => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); });
      document.body.append(frame);
    };
    const revoke = async (d) => {
      const reason = await ui.askText(tr('Motif de la révocation'), { title: tr('Révoquer'), confirmLabel: tr('Révoquer'), danger: true });
      if (!reason) return;
      await api(`/documents/${d.id}/revoke`, { method: 'POST', body: { reason } });
      toast(tr('Document révoqué'));
      d.revoked_at = new Date().toISOString();
      draw();
    };
    const draw = () => {
      const needle = search.value.trim().toLowerCase();
      const rows = docs.filter((d) => (!type.value || d.type === type.value) && (!status.value || (status.value === 'revoked') === !!d.revoked_at)
        && `${d.code} ${d.label || ''} ${d.last_name || ''} ${d.first_name || ''}`.toLowerCase().includes(needle));
      if (offset >= rows.length) offset = 0;
      list.replaceChildren(rows.length ? ui.table(['Date', 'Type', 'Élève', 'Numéro', 'Signé', 'Statut', ''].map((x) => x && tr(x)), rows.slice(offset, offset + 25).map((d) => {
        // les documents émis avant la conservation des fichiers ne peuvent pas être rouverts
        const items = [
          d.has_file && { icon: 'Eye', label: tr('Consulter'), run: () => openPdf(`/api/documents/${d.id}/file`) },
          d.has_file && { icon: 'Download', label: tr('Télécharger'), run: () => openPdf(`/api/documents/${d.id}/file?download=1`) },
          d.has_file && { icon: 'Printer', label: tr('Imprimer'), run: () => print(d) },
          direction && !d.revoked_at && { icon: 'Ban', label: tr('Révoquer'), danger: true, run: () => revoke(d) },
        ].filter(Boolean);
        return h('tr', {}, h('td', {}, fdate(d.issued_on)), h('td', {}, d.label || tr(TYPES[d.type] || d.type)), h('td', {}, d.last_name ? `${d.last_name} ${d.first_name}` : '—'), h('td', {}, d.code),
          h('td', {}, pill(tr(d.signed ? 'Oui' : 'Non'), d.signed ? 'ok' : 'mut')), h('td', {}, pill(tr(d.revoked_at ? 'Révoqué' : 'Valide'), d.revoked_at ? 'bad' : 'ok')),
          h('td', {}, h('div', { class: 'st-row-actions' }, items.length ? ui.more(`${tr('Plus d’actions')} · ${d.code}`, items) : '')));
      })) : ui.empty(tr('Aucun document'), '', 'FileText'),
      ui.pagination({ total: rows.length, offset, size: 25, go: (o) => { offset = o; draw(); } }));
    };
    search.addEventListener('input', () => { offset = 0; draw(); });
    [type, status].forEach((el) => el.addEventListener('change', () => { offset = 0; draw(); }));
    draw();
    box.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, ui.search(search), type, status), list));
  }

  function generator(box) {
    box.replaceChildren(ui.panel(h('div', { class: 'st-pad' }, ui.button('FileText', tr('Générer un document'), () => generate().catch((e) => toast(e.message, true)), 'primary'))));
  }

  function templates(box) {
    box.replaceChildren(ui.panel(ui.table([tr('Type'), tr('Origine'), ''], [
      ['attestation', 'Attestation de scolarité', 'Depuis cette page'], ['bulletin', 'Bulletin', 'Depuis cette page'],
      [null, 'Reçu de paiement', 'Depuis le module Finances'], [null, 'Facture', 'Depuis le module Finances'], [null, 'Avoir', 'Depuis le module Finances'],
    ].map(([key, label, from]) => h('tr', {}, h('td', {}, tr(label)), h('td', {}, tr(from)),
      h('td', { class: 'right' }, key ? ui.button('FileText', tr('Générer'), () => generate(key).catch((e) => toast(e.message, true)), 'sm') : ''))))));
  }

  async function signature(box) {
    const s = await api('/signature');
    const canvas = h('canvas', { width: 420, height: 140, style: 'border:1px dashed #999;border-radius:8px;background:#fff;touch-action:none;max-width:100%' });
    const pen = canvas.getContext('2d');
    Object.assign(pen, { lineWidth: 2.2, lineCap: 'round', strokeStyle: '#111' });
    let drawing = false, dirty = false;
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)]; };
    canvas.addEventListener('pointerdown', (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); pen.beginPath(); pen.moveTo(...pos(e)); });
    canvas.addEventListener('pointermove', (e) => { if (drawing) { pen.lineTo(...pos(e)); pen.stroke(); dirty = true; } });
    ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => { drawing = false; }));
    const send = async (options) => { try { await api('/signature', options); toast(tr(options.method === 'PUT' ? 'Signature enregistrée' : 'Supprimer')); await signature(box); } catch (e) { toast(e.message, true); } };
    box.replaceChildren(ui.panel(ui.bar(tr('Ma signature (apposée sur les PDF)')), h('div', { class: 'st-pad' },
      s.exists ? h('div', {}, h('img', { src: s.image, alt: tr('Signature enregistrée'), style: 'max-height:80px;background:#fff' }), h('p', { class: 'st-muted' }, `${tr('Enregistrée le')} ${s.updated_at}`)) : h('p', { class: 'st-muted' }, tr('Aucune signature enregistrée')),
      canvas,
      h('div', { class: 'st-filters' }, ui.button('Undo2', tr('Effacer'), () => { pen.clearRect(0, 0, canvas.width, canvas.height); dirty = false; }, 'sm'),
        ui.button('Check', tr('Enregistrer'), () => { if (dirty) send({ method: 'PUT', body: { image: canvas.toDataURL('image/png') } }); }, 'sm primary'),
        s.exists ? ui.button('Trash2', tr('Supprimer'), () => send({ method: 'DELETE' }), 'sm') : ''),
      h('p', { class: 'st-muted' }, tr('Cachet numérique simple : il n’a pas la valeur d’une signature électronique qualifiée.')))));
  }

  function verification(box) {
    const code = h('input', { type: 'text', placeholder: tr('Code du document'), 'aria-label': tr('Code du document') });
    const result = h('div', { class: 'st-pad', role: 'status' });
    const check = async () => {
      if (!code.value.trim()) return;
      try {
        const r = await api(`/verify/${encodeURIComponent(code.value.trim())}`);
        result.replaceChildren(pill(tr(r.valid ? 'Document authentique' : r.revoked ? 'Document révoqué' : 'Document inconnu'), r.valid ? 'ok' : 'bad'),
          r.valid ? h('p', {}, [r.label || r.type, r.student, r.issued_on && fdate(r.issued_on), r.school].filter(Boolean).join(' · ')) : '');
      } catch (e) { toast(e.message, true); }
    };
    code.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    box.replaceChildren(ui.panel(h('div', { class: 'st-filters' }, code, ui.button('ShieldCheck', tr('Vérifier'), check, 'primary')), result,
      h('div', { class: 'st-pad' }, h('a', { class: 'ui-link', href: '/verify.html', target: '_blank', rel: 'noopener' }, tr('Ouvrir la page publique de vérification')))));
  }

  const tabs = [staff && ['issued', 'Documents émis', issued], ['generate', 'Générer un document', generator], staff && ['templates', 'Modèles', templates],
    direction && ['signature', 'Signatures', signature], ['verify', 'Vérification', verification]].filter(Boolean);
  if (!tabs.some(([k]) => k === current)) current = tabs[0][0];
  const host = h('div');
  const open = async (key) => {
    current = key;
    const box = h('div', {}, ui.loading());
    host.replaceChildren(box);
    try { await tabs.find(([k]) => k === key)[2](box); } catch (e) { box.replaceChildren(ui.failure(e.message, () => open(key))); }
  };
  root.append(ui.head(tr('Documents et signatures'), '', ui.button('Plus', tr('Générer un document'), () => generate().catch((e) => toast(e.message, true)), 'primary')),
    ui.tabs(tabs.map(([k, label]) => [k, tr(label)]), current, open), host);
  await open(current);
}
