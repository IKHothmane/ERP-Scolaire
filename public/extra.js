/* Modules complémentaires : transport, discipline, e-learning, messagerie, visio, comptabilité, documents, import, sauvegardes */
export default function register(L, PAGES, NAV) {
  const { h, api, modal, buildForm, listPage, F, money, fdate, todayIso, pill, toast, can, loaders, opt, ME } = L;
  const me = () => ME();

  const tabs = (root, defs) => {
    const body = h('div');
    const bar = h('div', { class: 'bar' });
    const btns = defs.map(([label, fn]) => h('button', { class: 'sec', onclick: () => open(label) }, label));
    btns.forEach((b) => bar.append(b));
    const open = async (label) => {
      btns.forEach((b) => b.classList.toggle('tabon', b.textContent === label));
      body.replaceChildren();
      try { await defs.find((d) => d[0] === label)[1](body); } catch (e) { body.append(h('div', { class: 'err' }, e.message)); }
    };
    root.append(bar, body);
    return open(defs[0][0]);
  };
  const table = (heads, rows) => h('div', { class: 'tw' }, h('table', {}, h('thead', {}, h('tr', {}, ...heads.map((x) => h('th', {}, x)))), h('tbody', {}, ...rows)));
  const sub = (fn) => async (body) => { const w = h('div'); body.append(w); await fn(w); };
  const openPdf = (url) => window.open(url, '_blank', 'noopener');

  /* ---------------- Transport ---------------- */
  PAGES.transport = async (root) => {
    root.append(h('h1', { class: 't' }, 'Transport scolaire'));
    const staff = can('admin', 'directeur', 'secretaire');
    const defs = [
      ['Lignes', async (b) => {
        const routes = await api('/transport/overview');
        if (staff) b.append(h('div', { class: 'bar' }, h('button', { onclick: async () => {
          const f = await buildForm([F.text('name', 'Nom de la ligne', true), F.sel('vehicle_id', 'Véhicule', async () => opt(await api('/vehicles'), 'plate')), F.sel('driver_id', 'Chauffeur', async () => opt(await api('/drivers'), (r) => `${r.last_name} ${r.first_name}`)), F.text('start_time', 'Départ (HH:MM)'), F.num('monthly_fee', 'Tarif mensuel (MAD)', true)], { monthly_fee: 450, start_time: '07:15' });
          modal('Nouvelle ligne', f.nodes, async () => { await api('/routes', { method: 'POST', body: { ...f.values(), direction: 'both' } }); open('Lignes'); });
        } }, '+ Ligne')));
        for (const r of routes) b.append(h('div', { class: 'card' }, h('h3', {}, `${r.name} `, pill(`${r.riders}/${r.seats || '?'} places`, r.seats && r.riders >= r.seats ? 'bad' : 'ok')),
          h('p', { class: 'muted' }, `Véhicule ${r.plate || '—'} · Chauffeur ${r.driver || '—'} · Départ ${r.start_time || '—'} · ${money(r.monthly_fee)} / mois`),
          h('p', {}, r.stops.length ? r.stops.map((s) => `${s.pickup_time || ''} ${s.name}`).join('  →  ') : 'Aucun arrêt'),
          staff ? h('button', { class: 'sec sm', onclick: async () => {
            const f = await buildForm([F.text('name', 'Arrêt', true), F.text('pickup_time', 'Heure (HH:MM)'), F.num('position', 'Ordre', true), F.num('lat', 'Latitude'), F.num('lng', 'Longitude')], { position: r.stops.length + 1 });
            modal(`Arrêt — ${r.name}`, f.nodes, async () => { await api('/route_stops', { method: 'POST', body: { ...f.values(), route_id: r.id } }); open('Lignes'); });
          } }, '+ Arrêt') : ''));
      }],
      ['Abonnements', async (b) => {
        const rows = await api('/transport/subs');
        if (staff) b.append(h('div', { class: 'bar' }, h('button', { onclick: async () => {
          const routes = await api('/transport/overview');
          const f = await buildForm([F.sel('student_id', 'Élève', loaders.students, true), F.sel('route_id', 'Ligne', async () => opt(routes, 'name'), true), F.sel('stop_id', 'Arrêt', async () => routes.flatMap((r) => r.stops.map((s) => ({ value: s.id, label: `${r.name} — ${s.name}` }))))]);
          modal('Nouvel abonnement', f.nodes, async () => { const v = f.values(); await api('/transport/subs', { method: 'POST', body: { student_id: Number(v.student_id), route_id: Number(v.route_id), stop_id: v.stop_id ? Number(v.stop_id) : null } }); open('Abonnements'); });
        } }, '+ Abonner un élève')));
        b.append(table(['Élève', 'Ligne', 'Arrêt', 'Heure', ''], rows.map((s) => h('tr', {}, h('td', {}, `${s.last_name} ${s.first_name}`), h('td', {}, s.route), h('td', {}, s.stop || '—'), h('td', {}, s.pickup_time || ''),
          h('td', { class: 'right' }, staff ? h('button', { class: 'bad sm', onclick: async () => { await api(`/transport/subs/${s.id}`, { method: 'DELETE' }); open('Abonnements'); } }, 'Retirer') : '')))));
      }],
      ['Suivi GPS', async (b) => {
        const pos = await api('/transport/positions');
        b.append(h('p', { class: 'muted' }, 'Dernière position reçue de chaque véhicule (le boîtier ou le téléphone du chauffeur envoie sa position à l\'API). Les positions de démonstration sont simulées.'));
        b.append(table(['Véhicule', 'Latitude', 'Longitude', 'Vitesse', 'Dernière réception', ''], pos.map((p) => h('tr', {}, h('td', {}, p.plate), h('td', {}, p.lat.toFixed(5)), h('td', {}, p.lng.toFixed(5)), h('td', {}, p.speed != null ? `${p.speed} km/h` : '—'), h('td', {}, p.at),
          h('td', {}, h('a', { href: `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}`, target: '_blank', rel: 'noopener' }, 'Voir sur la carte'))))));
        if (!pos.length) b.append(h('p', { class: 'muted' }, 'Aucune position disponible.'));
      }],
    ];
    if (me().role !== 'parent' && me().role !== 'eleve') {
      defs.splice(1, 0, ['Véhicules', sub(async (w) => { await listPage({ title: 'Véhicules', endpoint: 'vehicles', search: true, write: ['admin', 'directeur', 'secretaire'],
        cols: [{ k: 'plate', label: 'Immatriculation' }, { k: 'brand', label: 'Marque' }, { k: 'seats', label: 'Places' }, { k: 'insurance_until', label: 'Assurance', fmt: fdate }, { k: 'inspection_until', label: 'Visite technique', fmt: fdate }],
        fields: [F.text('plate', 'Immatriculation', true), F.text('brand', 'Marque'), F.enum('kind', 'Type', [['bus', 'Bus'], ['minibus', 'Minibus'], ['van', 'Van']]), F.num('seats', 'Places', true), F.date('insurance_until', 'Fin d\'assurance'), F.date('inspection_until', 'Prochaine visite technique')],
        actions: can('admin', 'directeur', 'secretaire') ? [{ label: 'Jeton GPS', run: async (r) => { if (!confirm('Générer un nouveau jeton ? L\'ancien cessera de fonctionner.')) return; const t = await api(`/vehicles/${r.id}/gps-token`, { method: 'POST' });
          modal(`Jeton GPS — ${r.plate}`, [h('p', {}, 'Copiez ce jeton maintenant, il ne sera plus affiché.'), h('input', { value: t.token, readonly: true }), h('p', { class: 'muted' }, `POST ${t.endpoint} avec l'en-tête ${t.header} et le corps ${t.body}`)]); } }] : [] })(w); })]);
      defs.splice(2, 0, ['Chauffeurs', sub(async (w) => { await listPage({ title: 'Chauffeurs', endpoint: 'drivers', search: true, write: ['admin', 'directeur', 'secretaire'],
        cols: [{ k: 'last_name', label: 'Nom' }, { k: 'first_name', label: 'Prénom' }, { k: 'phone', label: 'Téléphone' }, { k: 'license_no', label: 'Permis' }, { k: 'license_until', label: 'Validité', fmt: fdate }],
        fields: [F.text('first_name', 'Prénom', true), F.text('last_name', 'Nom', true), F.text('phone', 'Téléphone'), F.text('license_no', 'N° de permis'), F.date('license_until', 'Validité du permis')] })(w); })]);
      defs.push(['Échéances', async (b) => { const al = await api('/transport/alerts'); b.append(al.length ? table(['Élément', 'Date', ''], al.map((a) => h('tr', {}, h('td', {}, a.what), h('td', {}, fdate(a.date)), h('td', {}, a.expired ? pill('Expiré', 'bad') : pill('Sous 30 jours', 'warn'))))) : h('p', { class: 'muted' }, 'Aucune échéance proche.')); }]);
    }
    await tabs(root, defs);
    function open(l) { root.querySelectorAll('.bar button.sec').forEach((x) => { if (x.textContent === l) x.click(); }); }
  };

  /* ---------------- Discipline ---------------- */
  const KINDS = [['retard_repete', 'Retards répétés'], ['comportement', 'Comportement'], ['violence', 'Violence'], ['triche', 'Triche'], ['degradation', 'Dégradation'], ['absence_injustifiee', 'Absences injustifiées'], ['telephone', 'Téléphone'], ['autre', 'Autre']];
  PAGES.discipline = async (root) => {
    root.append(h('h1', { class: 't' }, 'Discipline'));
    const box = h('div', { class: 'tw' });
    const canW = can('admin', 'directeur', 'secretaire', 'enseignant');
    const SEV = { 1: ['Légère', 'warn'], 2: ['Moyenne', 'warn'], 3: ['Grave', 'bad'] };
    async function draw() {
      const rows = await api('/incidents');
      box.replaceChildren(table(['Date', 'Élève', 'Classe', 'Type', 'Gravité', 'Description', 'Sanction', 'Statut', ''], rows.map((i) => h('tr', {}, h('td', {}, fdate(i.date)), h('td', {}, `${i.last_name} ${i.first_name}`), h('td', {}, i.class_name || ''),
        h('td', {}, (KINDS.find((k) => k[0] === i.kind) || [0, i.kind])[1]), h('td', {}, pill(...SEV[i.severity])), h('td', {}, i.description || ''), h('td', {}, i.sanction || ''), h('td', {}, pill(i.status === 'traite' ? 'Traité' : 'Ouvert', i.status === 'traite' ? 'ok' : 'warn')),
        h('td', { class: 'right nowrap' }, can('admin', 'directeur', 'secretaire') ? [h('button', { class: 'sec sm', onclick: async () => { await api(`/incidents/${i.id}`, { method: 'PUT', body: { status: i.status === 'traite' ? 'ouvert' : 'traite', parent_notified: true } }); draw(); } }, i.status === 'traite' ? 'Rouvrir' : 'Clore')] : '')))));
    }
    if (canW) root.append(h('div', { class: 'bar' }, h('button', { onclick: async () => {
      const f = await buildForm([F.sel('student_id', 'Élève', loaders.students, true), F.enum('kind', 'Type', KINDS, true), F.enum('severity', 'Gravité', [[1, 'Légère'], [2, 'Moyenne'], [3, 'Grave']], true), F.date('date', 'Date'), F.text('description', 'Description', false, true), F.text('sanction', 'Sanction', false, true)], { severity: 1, date: todayIso() });
      modal('Signaler un incident', f.nodes, async () => { const v = f.values(); await api('/incidents', { method: 'POST', body: { ...v, student_id: Number(v.student_id), severity: Number(v.severity) } }); draw(); });
    } }, '+ Incident')));
    root.append(box); await draw();
  };

  /* ---------------- E-learning ---------------- */
  PAGES.elearning = async (root, arg) => {
    if (arg) return courseView(root, Number(arg));
    root.append(h('h1', { class: 't' }, 'E-learning'));
    const rows = await api('/courses');
    if (can('admin', 'directeur', 'enseignant')) root.append(h('div', { class: 'bar' }, h('button', { onclick: async () => {
      const f = await buildForm([F.sel('class_id', 'Classe', loaders.classes, true), F.sel('subject_id', 'Matière', loaders.subjects, true), F.text('title', 'Titre', true), F.text('description', 'Description', false, true)]);
      modal('Nouveau cours', f.nodes, async () => { const v = f.values(); const r = await api('/courses', { method: 'POST', body: { ...v, class_id: Number(v.class_id), subject_id: Number(v.subject_id) } }); location.hash = `#elearning/${r.id}`; });
    } }, '+ Cours')));
    root.append(rows.length ? h('div', { class: 'cards' }, ...rows.map((c) => h('a', { class: 'kpi', href: `#elearning/${c.id}`, style: 'text-decoration:none;color:inherit' }, h('b', { style: 'font-size:16px' }, c.title), h('span', {}, `${c.class_name} · ${c.teacher || ''}`), h('br'), h('span', {}, `${c.lessons} leçon(s) · ${c.quizzes} quiz · ${c.homework} devoir(s)`)))) : h('p', { class: 'muted' }, 'Aucun cours.'));
  };
  async function courseView(root, id) {
    const c = await api(`/courses/${id}`);
    const reload = () => { root.replaceChildren(); courseView(root, id); };
    const isStudent = me().role === 'eleve';
    root.append(h('p', {}, h('a', { href: '#elearning' }, '← Tous les cours')), h('h1', { class: 't' }, c.title), h('p', { class: 'muted' }, `${c.class_name} · ${c.subject}`), c.description ? h('p', {}, c.description) : '');
    const edit = c.can_edit;
    root.append(h('div', { class: 'card' }, h('h3', {}, 'Leçons'), ...(c.lessons.length ? c.lessons.map((l) => h('div', {}, h('h4', {}, l.title, edit ? [' ', h('button', { class: 'bad sm', onclick: async () => { await api(`/lessons/${l.id}`, { method: 'DELETE' }); reload(); } }, '✕')] : ''),
      h('p', { style: 'white-space:pre-wrap' }, l.content || ''), l.video_url ? h('p', {}, h('a', { href: l.video_url, target: '_blank', rel: 'noopener noreferrer' }, 'Voir la vidéo')) : '')) : [h('p', { class: 'muted' }, 'Aucune leçon.')]),
      edit ? h('button', { class: 'sec', onclick: async () => { const f = await buildForm([F.text('title', 'Titre', true), { k: 'content', label: 'Contenu', type: 'textarea', full: true }, F.text('video_url', 'Lien vidéo (https://…)', false, true)]);
        modal('Nouvelle leçon', f.nodes, async () => { await api(`/courses/${id}/lessons`, { method: 'POST', body: f.values() }); reload(); }); } }, '+ Leçon') : ''));

    root.append(h('div', { class: 'card' }, h('h3', {}, 'Quiz'), ...(c.quizzes.length ? c.quizzes.map((q) => h('p', {}, h('b', {}, q.title), ` — ${q.questions} question(s), seuil ${q.pass_percent}% `,
      q.best_percent != null ? pill(`Meilleur : ${q.best_percent}%`, q.best_percent >= q.pass_percent ? 'ok' : 'warn') : '', ' ',
      isStudent ? h('button', { class: 'sm', onclick: () => takeQuiz(q.id) }, 'Passer le quiz') : '',
      edit ? h('button', { class: 'sec sm', onclick: async () => { const r = await api(`/quizzes/${q.id}/results`); modal(`Résultats — ${q.title}`, [table(['Élève', 'Meilleur %', 'Essais'], r.map((x) => h('tr', {}, h('td', {}, `${x.last_name} ${x.first_name}`), h('td', {}, Math.round(x.best)), h('td', {}, x.attempts))))]); } }, 'Résultats') : '')) : [h('p', { class: 'muted' }, 'Aucun quiz.')]),
      edit ? h('button', { class: 'sec', onclick: () => newQuiz() }, '+ Quiz') : ''));

    root.append(h('div', { class: 'card' }, h('h3', {}, 'Devoirs'), ...(c.homework.length ? c.homework.map((hw) => h('div', {}, h('p', {}, h('b', {}, hw.title), ` — à rendre le ${fdate(hw.due_date)} `, edit ? h('button', { class: 'sec sm', onclick: () => grade(hw) }, `Copies (${hw.submissions})`) : ''), h('p', { class: 'muted' }, hw.instructions || ''),
      isStudent ? h('button', { class: 'sm', onclick: () => submit(hw) }, hw.mine?.length ? 'Modifier ma réponse' : 'Rendre mon devoir') : '', hw.mine?.[0]?.grade != null ? pill(`Note : ${hw.mine[0].grade}/20`, 'ok') : '')) : [h('p', { class: 'muted' }, 'Aucun devoir.')]),
      edit ? h('button', { class: 'sec', onclick: async () => { const f = await buildForm([F.text('title', 'Titre', true), { k: 'instructions', label: 'Consignes', type: 'textarea', full: true }, F.date('due_date', 'À rendre avant le')]);
        modal('Nouveau devoir', f.nodes, async () => { await api(`/courses/${id}/homework`, { method: 'POST', body: f.values() }); reload(); }); } }, '+ Devoir') : ''));

    async function takeQuiz(qid) {
      const q = await api(`/quizzes/${qid}`); const picked = {};
      const nodes = q.questions.map((x) => h('div', { class: 'card' }, h('b', {}, `${x.position}. ${x.text}`), ...x.options.map((o, i) => h('label', { style: 'display:block;color:inherit;font-size:14px' }, h('input', { type: 'radio', name: `q${x.id}`, style: 'width:auto;margin-inline-end:8px', onchange: () => { picked[x.id] = i; } }), o))));
      modal(q.title, nodes, async () => { const r = await api(`/quizzes/${qid}/attempt`, { method: 'POST', body: { answers: picked } }); alert(`Score : ${r.score}/${r.max} (${r.percent}%) — ${r.passed ? 'Réussi' : 'À retravailler'}`); reload(); }, 'Valider');
    }
    async function newQuiz() {
      const qs = [{ text: '', options: ['', '', '', ''], correct: 0 }]; const box = h('div');
      const draw = () => box.replaceChildren(...qs.map((q, qi) => h('div', { class: 'card' }, h('input', { placeholder: `Question ${qi + 1}`, value: q.text, oninput: (e) => { q.text = e.target.value; } }),
        ...q.options.map((o, oi) => h('div', { class: 'bar' }, h('input', { type: 'radio', name: `c${qi}`, style: 'width:auto', checked: q.correct === oi ? true : null, onchange: () => { q.correct = oi; } }), h('input', { class: 'grow', placeholder: `Réponse ${oi + 1}`, value: o, oninput: (e) => { q.options[oi] = e.target.value; } }))))));
      draw(); const title = h('input', { placeholder: 'Titre du quiz' });
      modal('Nouveau quiz', [title, h('p', { class: 'muted' }, 'Cochez la bonne réponse.'), box, h('button', { class: 'sec', onclick: () => { qs.push({ text: '', options: ['', '', '', ''], correct: 0 }); draw(); } }, '+ Question')],
        async () => { await api(`/courses/${id}/quizzes`, { method: 'POST', body: { title: title.value, pass_percent: 50, questions: qs.map((q) => ({ ...q, options: q.options.filter(Boolean) })).filter((q) => q.text) } }); reload(); });
    }
    async function submit(hw) {
      const ta = h('textarea', { rows: 8, value: hw.mine?.[0]?.content || '' });
      modal(hw.title, [h('p', {}, hw.instructions || ''), ta], async () => { await api(`/homework/${hw.id}/submit`, { method: 'POST', body: { content: ta.value } }); reload(); }, 'Envoyer');
    }
    async function grade(hw) {
      const rows = await api(`/homework/${hw.id}/submissions`);
      const nodes = rows.map((r) => { const g = h('input', { type: 'number', min: 0, max: 20, step: '0.25', value: r.grade ?? '', style: 'width:90px', disabled: !r.id }); const fb = h('input', { value: r.feedback || '', placeholder: 'Commentaire', disabled: !r.id });
        return h('div', { class: 'card' }, h('b', {}, `${r.last_name} ${r.first_name} `), r.id ? pill(`Rendu le ${fdate(r.submitted_on)}`, 'ok') : pill('Non rendu', 'bad'), h('p', { style: 'white-space:pre-wrap' }, r.content || ''), r.id ? h('div', { class: 'bar' }, g, fb, h('button', { class: 'sec sm', onclick: async () => { await api(`/submissions/${r.id}/grade`, { method: 'PUT', body: { grade: g.value, feedback: fb.value } }); toast('Noté'); } }, 'Noter')) : ''); });
      modal(`Copies — ${hw.title}`, nodes);
    }
  }

  /* ---------------- Messagerie ---------------- */
  PAGES.messaging = async (root) => {
    root.append(h('h1', { class: 't' }, 'Messagerie SMS / WhatsApp'));
    const cfg = await api('/messaging/config');
    root.append(h('div', { class: cfg.live ? 'ok-msg' : 'card' }, h('b', {}, `Mode : ${cfg.provider}`), h('br'), cfg.note));
    const channel = h('select', {}, h('option', { value: 'whatsapp' }, 'WhatsApp'), h('option', { value: 'sms' }, 'SMS'));
    const tpl = h('select', {}, h('option', { value: '' }, 'Message libre'), h('option', { value: 'reunion' }, 'Invitation réunion'), h('option', { value: 'absence' }, 'Absence'), h('option', { value: 'impaye' }, 'Impayé'));
    const cls = h('select', {}, h('option', { value: '' }, 'Tous les parents'), ...(await loaders.classes()).map((o) => h('option', { value: o.value }, o.label)));
    const body = h('textarea', { rows: 3, placeholder: 'Message libre ({parent}, {eleve}, {date}, {ecole})' });
    const hist = h('div', { class: 'tw' });
    const run = async (path, payload) => { try { const r = await api(path, { method: 'POST', body: payload }); toast(`File d'attente : ${r.queued || 0} · envoyés : ${r.sent || 0} · échecs : ${r.failed || 0}`); await draw(); } catch (e) { toast(e.message, true); } };
    root.append(h('div', { class: 'card' }, h('div', { class: 'bar' }, channel, tpl, cls), body,
      h('div', { class: 'bar', style: 'margin-top:10px' }, h('button', { onclick: () => run('/messages/send', { channel: channel.value, template: tpl.value, body: body.value, class_id: cls.value || null }) }, 'Envoyer'),
        h('button', { class: 'sec', onclick: () => run('/messages/absences-today', { channel: channel.value }) }, 'Prévenir les parents des absents du jour'), h('button', { class: 'sec', onclick: () => run('/messages/overdue', { channel: channel.value }) }, 'Relancer les impayés échus'))));
    async function draw() {
      const rows = await api('/messages');
      hist.replaceChildren(table(['Date', 'Canal', 'Destinataire', 'Téléphone', 'Message', 'Statut', ''], rows.map((m) => h('tr', {}, h('td', {}, m.created_at), h('td', {}, m.channel), h('td', {}, m.parent || ''), h('td', {}, m.phone), h('td', {}, m.body.slice(0, 80)),
        h('td', {}, pill(m.status === 'sent' ? 'Envoyé' : m.status === 'queued' ? 'En attente' : 'Échec', m.status === 'sent' ? 'ok' : m.status === 'queued' ? 'warn' : 'bad'), m.error ? h('div', { class: 'muted' }, m.error) : ''),
        h('td', { class: 'right nowrap' }, m.link ? h('a', { href: m.link, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir WhatsApp') : '', ' ', m.status === 'queued' ? h('button', { class: 'sec sm', onclick: async () => { await api(`/messages/${m.id}/mark-sent`, { method: 'POST' }); draw(); } }, 'Marquer envoyé') : '')))));
    }
    root.append(hist); await draw();
  };

  /* ---------------- Visioconférence ---------------- */
  PAGES.meetings = async (root) => {
    root.append(h('h1', { class: 't' }, 'Visioconférence'));
    const canW = can('admin', 'directeur', 'secretaire', 'enseignant');
    const box = h('div');
    const KIND = { cours: 'Cours', reunion_parents: 'Réunion parents', conseil: 'Conseil de classe', autre: 'Autre' };
    async function draw() {
      const rows = await api('/meetings?upcoming=1');
      box.replaceChildren(rows.length ? table(['Date', 'Titre', 'Type', 'Classe', 'Durée', 'Service', ''], rows.map((m) => h('tr', {}, h('td', {}, m.starts_at.replace('T', ' ')), h('td', {}, m.title), h('td', {}, KIND[m.kind]), h('td', {}, m.class_name || 'Tous'), h('td', {}, `${m.duration_min} min`), h('td', {}, m.provider),
        h('td', { class: 'right nowrap' }, h('a', { class: 'btn sm', href: m.url, target: '_blank', rel: 'noopener noreferrer', style: 'padding:4px 10px;font-size:12.5px;text-decoration:none' }, 'Rejoindre'), ' ', canW ? h('button', { class: 'bad sm', onclick: async () => { try { await api(`/meetings/${m.id}`, { method: 'DELETE' }); draw(); } catch (e) { toast(e.message, true); } } }, '✕') : '')))) : h('p', { class: 'muted' }, 'Aucune réunion à venir.'));
    }
    if (canW) root.append(h('div', { class: 'bar' }, h('button', { onclick: async () => {
      const f = await buildForm([F.text('title', 'Titre', true), F.enum('kind', 'Type', Object.entries(KIND), true), F.enum('provider', 'Service', [['jitsi', 'Jitsi Meet (lien généré)'], ['zoom', 'Zoom'], ['meet', 'Google Meet'], ['teams', 'Microsoft Teams'], ['autre', 'Autre']], true),
        F.text('url', 'Lien (laisser vide pour Jitsi)', false, true), { k: 'starts_at', label: 'Date et heure', type: 'datetime-local', req: true }, F.num('duration_min', 'Durée (min)'), F.sel('class_id', 'Classe (facultatif)', loaders.classes)], { kind: 'cours', provider: 'jitsi', duration_min: 45 });
      modal('Planifier une visioconférence', f.nodes, async () => { const v = f.values(); await api('/meetings', { method: 'POST', body: { ...v, class_id: v.class_id ? Number(v.class_id) : null, duration_min: Number(v.duration_min) || 45 } }); draw(); });
    } }, '+ Planifier')), h('p', { class: 'muted' }, 'Jitsi Meet est gratuit et sans compte. Pour Zoom, Meet ou Teams, collez le lien de la réunion créée sur ce service.'));
    root.append(box); await draw();
  };

  /* ---------------- Comptabilité ---------------- */
  PAGES.accounting = async (root) => {
    root.append(h('h1', { class: 't' }, 'Comptabilité générale'), h('p', { class: 'muted' }, 'Plan comptable simplifié inspiré du CGNC : à faire valider par un expert-comptable. Les factures et paiements génèrent leurs écritures automatiquement.'));
    const period = () => { const f = h('input', { type: 'date' }), t = h('input', { type: 'date' }); return { f, t, q: () => { const p = new URLSearchParams(); if (f.value) p.set('from', f.value); if (t.value) p.set('to', t.value); return p.toString(); }, bar: h('div', { class: 'bar' }, h('span', { class: 'muted' }, 'Du'), f, h('span', { class: 'muted' }, 'au'), t) }; };
    const lockBar = h('div', { class: 'bar' });
    const loadLock = async () => { const l = await api('/accounting/lock'); const d = h('input', { type: 'date', value: l.date || '' });
      lockBar.replaceChildren(h('span', { class: 'muted' }, l.date ? `Période verrouillée jusqu'au ${fdate(l.date)} inclus (aucune écriture ni annulation avant cette date).` : 'Aucun verrou : toutes les périodes sont modifiables.'), d,
        h('button', { class: 'sec', onclick: async () => { try { await api('/accounting/lock', { method: 'PUT', body: { date: d.value || null } }); toast('Verrou mis à jour'); loadLock(); } catch (e) { toast(e.message, true); } } }, 'Verrouiller jusqu\'à cette date')); };
    root.append(lockBar); await loadLock();
    await tabs(root, [
      ['Balance', async (b) => { const p = period(); const out = h('div'); const go = async () => { const r = await api(`/accounting/trial-balance?${p.q()}`);
        out.replaceChildren(table(['Compte', 'Intitulé', 'Débit', 'Crédit', 'Solde débiteur', 'Solde créditeur'], [...r.rows.map((x) => h('tr', {}, h('td', {}, x.code), h('td', {}, x.name), h('td', { class: 'right' }, money(x.debit)), h('td', { class: 'right' }, money(x.credit)), h('td', { class: 'right' }, x.balance_debit ? money(x.balance_debit) : ''), h('td', { class: 'right' }, x.balance_credit ? money(x.balance_credit) : ''))),
          h('tr', {}, h('td', {}), h('td', {}, h('b', {}, 'TOTAUX')), ...['debit', 'credit', 'balance_debit', 'balance_credit'].map((k) => h('td', { class: 'right' }, h('b', {}, money(r.totals[k])))))])); };
        p.f.onchange = p.t.onchange = go; b.append(p.bar, out); await go(); }],
      ['Résultat (CPC)', async (b) => { const p = period(); const out = h('div'); const go = async () => { const r = await api(`/accounting/income-statement?${p.q()}`);
        const sec = (title, rows, total) => h('div', { class: 'card' }, h('h3', {}, title), table(['Compte', 'Intitulé', 'Montant'], [...rows.map((x) => h('tr', {}, h('td', {}, x.code), h('td', {}, x.name), h('td', { class: 'right' }, money(x.amount)))), h('tr', {}, h('td'), h('td', {}, h('b', {}, 'Total')), h('td', { class: 'right' }, h('b', {}, money(total))))]));
        out.replaceChildren(sec('Produits', r.produits, r.total_produits), sec('Charges', r.charges, r.total_charges), h('div', { class: 'kpi' }, h('b', {}, money(r.resultat)), h('span', {}, r.resultat >= 0 ? 'Résultat : bénéfice' : 'Résultat : perte'))); };
        p.f.onchange = p.t.onchange = go; b.append(p.bar, out); await go(); }],
      ['Journal', async (b) => { const j = h('select', {}, h('option', { value: '' }, 'Tous les journaux'), ...(await api('/accounting/journals')).map((x) => h('option', { value: x.code }, `${x.code} — ${x.name}`))); const out = h('div');
        const go = async () => { const rows = await api(`/accounting/entries${j.value ? `?journal=${j.value}` : ''}`); out.replaceChildren(table(['Date', 'Journal', 'Libellé', 'Pièce', 'Montant', ''], rows.map((e) => h('tr', {}, h('td', {}, fdate(e.date)), h('td', {}, e.journal), h('td', {}, e.label), h('td', {}, e.ref || ''), h('td', { class: 'right' }, money(e.total)),
          h('td', { class: 'right nowrap' }, h('button', { class: 'sec sm', onclick: async () => { const d = await api(`/accounting/entries/${e.id}`); modal(d.label, [table(['Compte', 'Intitulé', 'Débit', 'Crédit'], d.lines.map((l) => h('tr', {}, h('td', {}, l.code), h('td', {}, l.name), h('td', { class: 'right' }, l.debit ? money(l.debit) : ''), h('td', { class: 'right' }, l.credit ? money(l.credit) : ''))))]); } }, 'Détail'), ' ',
            !e.source_type ? h('button', { class: 'bad sm', onclick: async () => { await api(`/accounting/entries/${e.id}`, { method: 'DELETE' }); go(); } }, '✕') : '')))));  };
        j.onchange = go;
        const manual = h('button', { onclick: async () => { const accs = await api('/accounts'); const lines = [{}, {}]; const box = h('div'); const date = h('input', { type: 'date', value: todayIso() }); const label = h('input', { placeholder: 'Libellé' });
          const draw = () => box.replaceChildren(...lines.map((l) => { const s = h('select', { onchange: (e) => { l.account_id = e.target.value; } }, h('option', { value: '' }, '— compte —'), ...accs.map((a) => h('option', { value: a.id }, `${a.code} ${a.name}`)));
            return h('div', { class: 'bar' }, s, h('input', { type: 'number', step: '0.01', placeholder: 'Débit', oninput: (e) => { l.debit = e.target.value; } }), h('input', { type: 'number', step: '0.01', placeholder: 'Crédit', oninput: (e) => { l.credit = e.target.value; } })); }));
          draw(); modal('Écriture manuelle (OD)', [date, label, box, h('button', { class: 'sec', onclick: () => { lines.push({}); draw(); } }, '+ Ligne')], async () => { await api('/accounting/entries', { method: 'POST', body: { journal: 'OD', date: date.value, label: label.value, lines } }); go(); }); } }, '+ Écriture manuelle');
        b.append(h('div', { class: 'bar' }, j, manual), out); await go(); }],
      ['Dépenses', async (b) => { const out = h('div'); const go = async () => { const rows = await api('/expenses'); out.replaceChildren(table(['Date', 'Libellé', 'Compte', 'Tiers', 'Mode', 'Montant', ''], rows.map((x) => h('tr', {}, h('td', {}, fdate(x.date)), h('td', {}, x.label), h('td', {}, `${x.code} ${x.account}`), h('td', {}, x.payee || ''), h('td', {}, x.method), h('td', { class: 'right' }, money(x.amount)), h('td', {}, h('button', { class: 'bad sm', onclick: async () => { await api(`/expenses/${x.id}`, { method: 'DELETE' }); go(); } }, '✕')))))); };
        b.append(h('div', { class: 'bar' }, h('button', { onclick: async () => { const f = await buildForm([F.text('label', 'Libellé', true), F.sel('account_id', 'Compte de charges', async () => (await api('/accounts')).filter((a) => a.class === 6).map((a) => ({ value: a.id, label: `${a.code} ${a.name}` })), true), F.num('amount', 'Montant (MAD)', true), F.date('date', 'Date'), F.enum('method', 'Mode', [['especes', 'Espèces'], ['cheque', 'Chèque'], ['virement', 'Virement'], ['carte', 'Carte']], true), F.text('payee', 'Fournisseur')], { date: todayIso(), method: 'especes' });
          modal('Nouvelle dépense', f.nodes, async () => { const v = f.values(); await api('/expenses', { method: 'POST', body: { ...v, account_id: Number(v.account_id) } }); go(); }); } }, '+ Dépense')), out); await go(); }],
      ['Plan comptable', sub(async (w) => { await listPage({ title: 'Plan comptable', endpoint: 'accounts', search: true, write: ['admin', 'directeur', 'comptable'], cols: [{ k: 'code', label: 'Code' }, { k: 'name', label: 'Intitulé' }, { k: 'class', label: 'Classe' }], fields: [F.text('code', 'Code', true), F.text('name', 'Intitulé', true), F.num('class', 'Classe (1-7)', true)] })(w); })],
    ]);
  };

  /* ---------------- Documents & signatures ---------------- */
  PAGES.documents = async (root) => {
    root.append(h('h1', { class: 't' }, 'Documents et signatures'));
    const students = await api('/students');
    const sel = h('select', {}, ...students.map((s) => h('option', { value: s.id }, `${s.last_name} ${s.first_name}`)));
    const sem = h('select', {}, h('option', { value: 1 }, 'Semestre 1'), h('option', { value: 2 }, 'Semestre 2'), h('option', { value: 0 }, 'Annuel'));
    root.append(h('div', { class: 'card' }, h('h3', {}, 'Générer un document PDF'), h('div', { class: 'bar' }, sel, h('button', { onclick: () => openPdf(`/api/pdf/attestation/${sel.value}`) }, 'Attestation de scolarité'), sem, h('button', { class: 'sec', onclick: () => openPdf(`/api/pdf/bulletin/${sel.value}?semester=${sem.value}`) }, 'Bulletin PDF')),
      h('p', { class: 'muted' }, 'Chaque PDF reçoit un numéro de vérification. Toute personne peut le contrôler sur ', h('a', { href: '/verify.html', target: '_blank' }, '/verify.html'), '.')));
    if (can('admin', 'directeur')) {
      const s = await api('/signature');
      const canvas = h('canvas', { width: 420, height: 140, style: 'border:1px dashed #999;border-radius:8px;background:#fff;touch-action:none;max-width:100%' });
      const ctx = canvas.getContext('2d'); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; let drawing = false;
      const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)]; };
      canvas.addEventListener('pointerdown', (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); });
      canvas.addEventListener('pointermove', (e) => { if (drawing) { ctx.lineTo(...pos(e)); ctx.stroke(); } });
      ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => { drawing = false; }));
      root.append(h('div', { class: 'card' }, h('h3', {}, 'Ma signature (apposée sur les PDF)'), s.exists ? h('div', {}, h('img', { src: s.image, alt: 'Signature enregistrée', style: 'max-height:80px;border:1px solid #ddd;border-radius:6px;background:#fff' }), h('p', { class: 'muted' }, `Enregistrée le ${s.updated_at}`)) : h('p', { class: 'muted' }, 'Aucune signature enregistrée.'),
        canvas, h('div', { class: 'bar', style: 'margin-top:8px' }, h('button', { class: 'sec', onclick: () => ctx.clearRect(0, 0, canvas.width, canvas.height) }, 'Effacer'),
          h('button', { onclick: async () => { try { await api('/signature', { method: 'PUT', body: { image: canvas.toDataURL('image/png') } }); toast('Signature enregistrée'); location.reload(); } catch (e) { toast(e.message, true); } } }, 'Enregistrer'),
          s.exists ? h('button', { class: 'bad', onclick: async () => { await api('/signature', { method: 'DELETE' }); location.reload(); } }, 'Supprimer') : ''),
        h('p', { class: 'muted' }, 'Cachet numérique simple : il n\'a pas la valeur d\'une signature électronique qualifiée.')));
    }
    if (can('admin', 'directeur', 'secretaire')) {
      const docs = await api('/documents');
      root.append(h('div', { class: 'card' }, h('h3', {}, 'Documents émis'), table(['Date', 'Type', 'Élève', 'Numéro', 'Signé'], docs.map((d) => h('tr', {}, h('td', {}, fdate(d.issued_on)), h('td', {}, d.label || d.type), h('td', {}, d.last_name ? `${d.last_name} ${d.first_name}` : ''), h('td', {}, d.code), h('td', {}, d.signed ? pill('Oui', 'ok') : pill('Non', 'mut')))))));
    }
  };

  /* ---------------- Import Massar / CSV ---------------- */
  PAGES.import = async (root) => {
    root.append(h('h1', { class: 't' }, 'Import des élèves (Massar / CSV)'),
      h('p', { class: 'muted' }, 'Exportez la liste depuis Massar ou Excel, enregistrez-la au format CSV (séparateur ; ou ,), puis chargez-la ici. Colonnes reconnues : Code Massar, Nom, Prénom, Sexe, Date de naissance, Lieu de naissance, Classe, Nom tuteur, Téléphone. La classe doit déjà exister.'));
    const file = h('input', { type: 'file', accept: '.csv,.txt' });
    const enc = h('select', {}, h('option', { value: 'utf-8' }, 'UTF-8'), h('option', { value: 'windows-1252' }, 'Windows-1252 (Excel français)'));
    const out = h('div'); let csv = '';
    const go = async (commit) => { try {
      if (!csv) throw new Error('Choisissez un fichier');
      const r = await api('/import/students', { method: 'POST', body: { csv, commit } });
      out.replaceChildren(h('div', { class: r.summary.error ? 'err' : 'ok-msg' }, `${r.committed ? 'Import terminé' : 'Aperçu'} — à créer : ${r.summary.create}, à mettre à jour : ${r.summary.update}, erreurs : ${r.summary.error}`),
        table(['Ligne', 'Élève', 'Massar', 'Action', 'Erreurs'], r.rows.map((x) => h('tr', {}, h('td', {}, x.line), h('td', {}, x.name), h('td', {}, x.massar || ''), h('td', {}, pill(x.action, x.action === 'error' ? 'bad' : x.action === 'update' ? 'warn' : 'ok')), h('td', {}, x.errors.join(' ; '))))));
      if (!r.committed && !r.summary.error) out.append(h('div', { class: 'bar', style: 'margin-top:12px' }, h('button', { onclick: () => go(true) }, 'Importer maintenant')));
    } catch (e) { out.replaceChildren(h('div', { class: 'err' }, e.message)); } };
    const read = () => { const f = file.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { csv = rd.result; go(false); }; rd.readAsText(f, enc.value); };
    file.addEventListener('change', read); enc.addEventListener('change', read);
    root.append(h('div', { class: 'bar' }, file, enc), out);
  };

  /* ---------------- Licence ---------------- */
  PAGES.license = async (root) => {
    root.append(h('h1', { class: 't' }, 'Licence'));
    const box = h('div', { class: 'card' });
    const ST = { off: 'Mode non restreint (développement)', trial: "Période d'évaluation", licensed: 'Licence permanente active', unlicensed: 'Évaluation terminée — lecture seule' };
    const go = async () => {
      const l = await api('/license');
      const ta = h('textarea', { rows: 4, placeholder: "Collez ici la licence reçue de l'éditeur (ERPL1.…)", style: 'width:100%' });
      box.replaceChildren(
        h('p', {}, pill(ST[l.status] || l.status, l.status === 'licensed' || l.status === 'off' ? 'ok' : 'bad'), l.days_left != null && l.status === 'trial' ? ` ${l.days_left} jour(s) restant(s)` : ''),
        l.license ? h('p', {}, `Client : ${l.license.customer} · N° ${l.license.license_id} · édition ${l.license.edition} · ${l.license.max_students ? l.license.max_students + ' élèves max.' : 'élèves illimités'}${l.license.support_until ? " · support jusqu'au " + fdate(l.license.support_until) : ''}`) : '',
        h('p', { class: 'muted' }, "Licence permanente : aucun abonnement, aucune vérification en ligne. Sans licence, après l'évaluation, le logiciel passe en lecture seule : vos données restent consultables et sauvegardables."),
        ta, h('button', { onclick: async () => { try { await api('/license', { method: 'PUT', body: { license: ta.value } }); toast('Licence enregistrée'); go(); } catch (e) { toast(e.message, true); } } }, 'Activer la licence'));
    };
    root.append(box); await go();
  };

  /* ---------------- Sauvegardes ---------------- */
  PAGES.backups = async (root) => {
    root.append(h('h1', { class: 't' }, 'Sauvegardes'), h('p', { class: 'muted' }, 'Sauvegarde automatique quotidienne ; les copies « avant migration » et « manuelles » ont leur propre durée de conservation. Une copie sur un AUTRE disque (clé USB, NAS, dossier synchronisé) est indispensable : un seul disque en panne détruirait la base et ses sauvegardes.'));
    const status = h('div'), box = h('div');
    const KIND = { auto: 'automatique', manuel: 'manuelle', 'avant-migration': 'avant mise à jour' };
    const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} Mo`;
    const restore = (b) => {
      const pw = h('input', { type: 'password', autocomplete: 'current-password' }), cf = h('input', { placeholder: 'RESTAURER' });
      modal(`Restaurer ${b.name}`, [h('div', { class: 'err' }, 'Les données actuelles seront REMPLACÉES par cette sauvegarde (une copie de l\'état actuel est conservée automatiquement). Le service redémarre.'),
        h('label', {}, 'Votre mot de passe'), pw, h('label', {}, 'Tapez RESTAURER pour confirmer'), cf], async () => {
        await api(`/backups/${encodeURIComponent(b.name)}/restore`, { method: 'POST', body: { password: pw.value, confirm: cf.value } });
        toast('Restauration programmée : redémarrage du service…');
        setTimeout(() => location.reload(), 6000);
      }, 'Restaurer');
    };
    const go = async () => {
      const [st, rows] = await Promise.all([api('/backups/status'), api('/backups')]);
      const dir = h('input', { value: st.copy_dir || '', placeholder: 'Ex. D:\\Sauvegardes-ERP ou lecteur réseau', style: 'min-width:320px' });
      status.replaceChildren(
        ...(st.warnings || []).map((w) => h('div', { class: 'err' }, w)),
        h('div', { class: 'bar' }, h('span', { class: 'muted' }, 'Copie hors de ce disque :'), dir,
          h('button', { class: 'sec', onclick: async () => { try { await api('/backups/settings', { method: 'PUT', body: { copy_dir: dir.value } }); toast('Dossier enregistré'); go(); } catch (e) { toast(e.message, true); } } }, 'Enregistrer')));
      box.replaceChildren(table(['Fichier', 'Type', 'Date', 'Taille', ''], rows.map((b) => h('tr', {}, h('td', {}, b.name), h('td', {}, KIND[b.kind] || b.kind || ''), h('td', {}, b.at.replace('T', ' ').slice(0, 16)), h('td', {}, mb(b.size)),
        h('td', { class: 'right nowrap' }, h('a', { href: `/api/backups/${encodeURIComponent(b.name)}` }, 'Télécharger'), ' ', h('button', { class: 'bad sm', onclick: () => restore(b) }, 'Restaurer'))))), rows.length ? '' : h('p', { class: 'muted' }, 'Aucune sauvegarde.'));
    };
    root.append(status, h('div', { class: 'bar' }, h('button', { onclick: async () => { try { await api('/backups', { method: 'POST' }); toast('Sauvegarde créée'); go(); } catch (e) { toast(e.message, true); } } }, 'Sauvegarder maintenant')), box); await go();
  };

  /* ---------------- navigation ---------------- */
  const ALL = ['*'];
  NAV.push(
    ['transport', 'Transport', ['admin', 'directeur', 'secretaire', 'comptable', 'parent', 'eleve']], ['discipline', 'Discipline', ['admin', 'directeur', 'secretaire', 'enseignant', 'parent', 'eleve']],
    ['elearning', 'E-learning', ALL], ['meetings', 'Visioconférence', ALL], ['messaging', 'Messagerie', ['admin', 'directeur', 'secretaire', 'comptable']],
    ['accounting', 'Comptabilité', ['admin', 'directeur', 'comptable']], ['documents', 'Documents', ['admin', 'directeur', 'secretaire', 'parent']],
    ['import', 'Import Massar', ['admin', 'directeur', 'secretaire']], ['backups', 'Sauvegardes', ['admin']], ['license', 'Licence', ['admin']]);
}
