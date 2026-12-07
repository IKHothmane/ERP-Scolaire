/* E-learning : tableau de bord, dossier de cours et espace élève. */
import { exportWorkbook } from './workbook.js';

const AR = {
  'E-learning': 'التعلم الإلكتروني', 'Cours, leçons, devoirs et quiz': 'الدروس والواجبات والاختبارات', 'Nouveau cours': 'درس جديد',
  'Cours publiés': 'الدروس المنشورة', 'Leçons': 'الحصص', 'Devoirs à corriger': 'واجبات للتصحيح', 'Quiz': 'اختبارات',
  'Rechercher': 'بحث', 'Toutes les classes': 'كل الأقسام', 'Toutes les matières': 'كل المواد', 'Tous les enseignants': 'كل الأساتذة', 'Tous les statuts': 'كل الحالات',
  'Grille': 'شبكة', 'Liste': 'قائمة', 'Aucun cours': 'لا توجد دروس', 'Titre': 'العنوان', 'Description': 'الوصف', 'Matière': 'المادة', 'Classe': 'القسم', 'Enseignant': 'الأستاذ',
  'Année scolaire': 'السنة الدراسية', 'Image de couverture (facultative)': 'صورة الغلاف (اختيارية)', 'Statut': 'الحالة', 'Brouillon': 'مسودة', 'Publié': 'منشور', 'Archivé': 'مؤرشف',
  'Ouvrir': 'فتح', 'Modifier': 'تعديل', 'Dupliquer': 'نسخ', 'Publier': 'نشر', 'Dépublier': 'إلغاء النشر', 'Archiver': 'أرشفة', 'Restaurer': 'استعادة', 'Plus d’actions': 'إجراءات أخرى',
  'Retour': 'رجوع', 'Vue d’ensemble': 'نظرة عامة', 'Devoirs': 'الواجبات', 'Participants': 'المشاركون', 'Résultats': 'النتائج', 'Progression': 'التقدم', 'Élèves inscrits': 'التلاميذ المسجلون',
  'Ajouter une leçon': 'إضافة حصة', 'Chapitre': 'الفصل', 'Contenu': 'المحتوى', 'Lien vidéo (https://…)': 'رابط الفيديو', 'Voir la vidéo': 'مشاهدة الفيديو', 'Aucune leçon': 'لا توجد حصص',
  'Joindre un fichier': 'إرفاق ملف', 'Fichier (PDF, image, Office, ZIP — 4 Mo)': 'ملف (4 ميغا كحد أقصى)', 'Marquer comme lue': 'تعليم كمقروءة', 'Lue': 'مقروءة', 'Supprimer': 'حذف',
  'Nouveau devoir': 'واجب جديد', 'Consignes': 'التعليمات', 'Échéance': 'الأجل', 'Autoriser les remises en retard': 'السماح بالتسليم المتأخر', 'Publié aux élèves': 'منشور للتلاميذ',
  'Aucun devoir': 'لا توجد واجبات', 'Travaux remis': 'الأعمال المسلمة', 'À faire': 'للإنجاز', 'Remis': 'مسلم', 'En retard': 'متأخر', 'Corrigé': 'مصحح', 'Non remis': 'غير مسلم',
  'Déposer mon travail': 'تسليم عملي', 'Ma réponse': 'إجابتي', 'Note /20': 'النقطة /20', 'Appréciation': 'الملاحظة', 'Corriger': 'تصحيح', 'Élève': 'التلميذ',
  'Envoyer vers Notes': 'إرسال إلى النقط', 'Semestre': 'الدورة', 'Notes envoyées (brouillon dans Notes)': 'تم إرسال النقط (مسودة)',
  'Nouveau quiz': 'اختبار جديد', 'Durée (minutes)': 'المدة (دقائق)', 'Seuil de réussite (%)': 'عتبة النجاح', 'Question': 'سؤال', 'Type': 'النوع', 'QCM': 'اختيار متعدد', 'Vrai / Faux': 'صحيح / خطأ',
  'Question ouverte': 'سؤال مفتوح', 'Points': 'النقط', 'Réponses (une par ligne)': 'الأجوبة (سطر لكل جواب)', 'N° de la bonne réponse': 'رقم الجواب الصحيح', 'Bonne réponse': 'الجواب الصحيح', 'Vrai': 'صحيح', 'Faux': 'خطأ',
  'Ajouter une question': 'إضافة سؤال', 'Aucun quiz': 'لا توجد اختبارات', 'Passer le quiz': 'اجتياز الاختبار', 'Valider': 'تأكيد', 'Temps restant': 'الوقت المتبقي',
  'En attente de correction': 'في انتظار التصحيح', 'Score': 'النتيجة', 'Meilleur': 'أحسن', 'Copies à corriger': 'أوراق للتصحيح', 'Aucune copie à corriger': 'لا توجد أوراق للتصحيح',
  'Moyenne /20': 'المعدل /20', 'Exporter': 'تصدير', 'Aucun élève': 'لا يوجد تلاميذ', 'Enregistré': 'تم الحفظ', 'Champ requis': 'حقل مطلوب',
};
const STATUS = { brouillon: ['Brouillon', 'warn'], publie: ['Publié', 'ok'], archive: ['Archivé', ''] };
const ACCEPT = '.pdf,.png,.jpg,.jpeg,.docx,.pptx,.xlsx,.zip';

export async function renderElearning(root, arg, ctx) {
  const { h, api, can, user, fdate, pill, toast, ui, loaders } = ctx;
  const lang = ctx.lang || (() => document.documentElement.lang || 'fr');
  const tr = (s) => (lang() === 'ar' && AR[s]) || s;
  const student = user().role === 'eleve';
  const family = ['eleve', 'parent'].includes(user().role);
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, true); } };
  const send = (url, body, method = 'POST') => api(url, { method, body });

  let uid = 0;
  const field = (label, control) => { control.id = `el${++uid}`; return h('div', {}, h('label', { for: control.id }, tr(label)), control); };
  const input = (type, value, attrs = {}) => h('input', { type, ...attrs, value: value ?? '' });
  const area = (value, rows = 4) => { const a = h('textarea', { rows }); a.value = value ?? ''; return a; };
  const select = (list, value, attrs = {}) => { const s = h('select', attrs, ...list.map(([v, l]) => h('option', { value: v }, l))); s.value = String(value ?? list[0]?.[0] ?? ''); return s; };
  const check = (label, on) => { const box = h('input', { type: 'checkbox' }); box.checked = !!on; return [h('label', { class: 'tt2-check' }, box, ' ', tr(label)), box]; };
  const bar = (p) => h('div', { class: 'el-progress' }, h('progress', { max: 100, value: p, 'aria-label': tr('Progression') }), h('small', {}, `${p}%`));
  const badge = (s) => pill(tr(STATUS[s][0]), STATUS[s][1]);
  const fileLink = (f) => h('a', { class: 'ui-link el-file', href: `/api/course-files/${f.id}`, download: f.name }, f.name);
  const upload = async (courseId, kind, ref, file) => {
    const res = await fetch(`/api/courses/${courseId}/files/${kind}/${ref}?name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `Erreur ${res.status}`);
  };
  const attach = (courseId, kind, ref, after) => {
    const file = h('input', { type: 'file', accept: ACCEPT });
    ui.form({ title: tr('Joindre un fichier'), nodes: [field('Fichier (PDF, image, Office, ZIP — 4 Mo)', file)], onSave: async () => {
      if (!file.files[0]) throw new Error(tr('Champ requis'));
      await upload(courseId, kind, ref, file.files[0]);
      await after();
    } });
  };

  /* ---------- création / modification ---------- */
  async function courseForm(c, after) {
    const [classes, subjects, teachers, years] = await Promise.all([loaders.classes(), loaders.subjects(), can('admin', 'directeur') ? loaders.teachers() : [], loaders.years().catch(() => [])]);
    const pairs = (list) => list.map((x) => (Array.isArray(x) ? x : [x.value ?? x.v ?? x.id, x.label ?? x.l ?? x.name ?? `${x.first_name} ${x.last_name}`]));
    const title = input('text', c?.title, { maxlength: 200 }), desc = area(c?.description);
    const cls = select(pairs(classes), c?.class_id), sub = select(pairs(subjects), c?.subject_id);
    const teacher = teachers.length ? select([['', '—'], ...pairs(teachers)], c?.teacher_id ?? '') : null;
    const year = select([['', '—'], ...pairs(years)], c?.year_id ?? '');
    const status = c ? null : select(Object.entries(STATUS).slice(0, 2).map(([k, v]) => [k, tr(v[0])]), 'brouillon');
    const cover = h('input', { type: 'file', accept: '.png,.jpg,.jpeg' });
    let savedId = c?.id;
    ui.form({ title: tr(c ? 'Modifier' : 'Nouveau cours'), drawer: true,
      nodes: [field('Titre', title), field('Description', desc), field('Classe', cls), field('Matière', sub), teacher ? field('Enseignant', teacher) : '', field('Année scolaire', year), status ? field('Statut', status) : '', field('Image de couverture (facultative)', cover)],
      onSave: async () => {
        const body = { title: title.value.trim(), description: desc.value, class_id: Number(cls.value), subject_id: Number(sub.value), year_id: year.value || null };
        if (teacher) body.teacher_id = teacher.value || null;
        if (savedId) await send(`/courses/${savedId}`, body, 'PUT');
        else savedId = (await send('/courses', { ...body, status: status.value })).id;
        if (cover.files[0]) await upload(savedId, 'cover', savedId, cover.files[0]);
        toast(tr('Enregistré'));
        await after(savedId);
      } });
  }

  const courseMenu = (c, after) => {
    const setStatus = (status) => run(async () => { await send(`/courses/${c.id}/status`, { status }); await after(); });
    return ui.more(`${tr('Plus d’actions')} · ${c.title}`, [
      { icon: 'Eye', label: tr('Ouvrir'), run: () => { location.hash = `#elearning/${c.id}`; } },
      c.can_edit && c.status !== 'archive' && { icon: 'Pencil', label: tr('Modifier'), run: () => run(() => courseForm(c, after)) },
      c.can_edit && { icon: 'Copy', label: tr('Dupliquer'), run: () => run(async () => { const r = await send(`/courses/${c.id}/duplicate`, {}); location.hash = `#elearning/${r.id}`; }) },
      c.can_edit && c.status === 'brouillon' && { icon: 'Check', label: tr('Publier'), run: () => setStatus('publie') },
      c.can_edit && c.status === 'publie' && { icon: 'Undo2', label: tr('Dépublier'), run: () => setStatus('brouillon') },
      c.can_edit && c.status !== 'archive' && { icon: 'Archive', label: tr('Archiver'), run: () => setStatus('archive') },
      c.can_edit && c.status === 'archive' && { icon: 'ArchiveRestore', label: tr('Restaurer'), run: () => setStatus('brouillon') },
    ].filter(Boolean));
  };

  /* ---------- tableau de bord ---------- */
  async function dashboard() {
    const page = h('div');
    root.replaceChildren(page);
    let view = localStorage.getItem('elearningView') || 'grid';
    const filters = { q: '', class_name: '', subject: '', teacher: '', status: '' };
    const kpis = h('div'), results = h('div'), tools = h('div', { class: 'st-filters' });
    let rows = [];
    const draw = () => {
      const q = ui.norm(filters.q);
      const list = rows.filter((c) => (!q || ui.norm(`${c.title} ${c.subject} ${c.class_name} ${c.teacher || ''}`).includes(q))
        && ['class_name', 'subject', 'teacher', 'status'].every((k) => !filters[k] || c[k] === filters[k]));
      if (!list.length) return results.replaceChildren(ui.empty(tr('Aucun cours'), '', 'BookOpen'));
      const link = (c) => h('a', { class: 'el-title', href: `#elearning/${c.id}` }, c.title);
      const counts = (c) => `${c.lessons} ${tr('Leçons')} · ${c.homework} ${tr('Devoirs')} · ${c.quizzes} ${tr('Quiz')}`;
      if (view === 'list') {
        return results.replaceChildren(ui.panel(ui.table([tr('Titre'), tr('Classe'), tr('Matière'), tr('Enseignant'), tr('Statut'), tr('Contenu'), ''],
          list.map((c) => h('tr', {}, h('td', {}, link(c)), h('td', {}, c.class_name), h('td', {}, c.subject), h('td', {}, c.teacher || '—'), h('td', {}, badge(c.status)),
            h('td', {}, counts(c), c.progress != null ? bar(c.progress) : ''), h('td', {}, courseMenu(c, load)))))));
      }
      results.replaceChildren(h('div', { class: 'el-grid' }, ...list.map((c) => h('article', { class: 'el-card' },
        h('a', { class: 'el-cover', href: `#elearning/${c.id}`, tabindex: -1, 'aria-hidden': 'true' }, c.cover_id ? h('img', { src: `/api/course-files/${c.cover_id}`, alt: '', loading: 'lazy' }) : ui.icon('BookOpen')),
        h('div', { class: 'el-body' }, h('div', { class: 'el-row' }, link(c), courseMenu(c, load)),
          h('div', { class: 'st-muted' }, `${c.class_name} · ${c.subject}`), h('div', { class: 'st-muted' }, c.teacher || '—'),
          h('small', { class: 'st-muted' }, counts(c)), c.progress != null ? bar(c.progress) : '',
          h('div', { class: 'el-row' }, badge(c.status), c.to_grade ? pill(`${c.to_grade} ${tr('Devoirs à corriger')}`, 'warn') : ''))))));
    };
    const load = async () => {
      rows = await api('/courses');
      const sum = (k) => rows.reduce((n, c) => n + (c[k] || 0), 0);
      kpis.replaceChildren(ui.metrics(ui.metric('BookOpen', tr('Cours publiés'), rows.filter((c) => c.status === 'publie').length), ui.metric('FileText', tr('Leçons'), sum('lessons')),
        family ? '' : ui.metric('ClipboardCheck', tr('Devoirs à corriger'), sum('to_grade')), ui.metric('ListTodo', tr('Quiz'), sum('quizzes'))));
      const choose = (key, all) => {
        const values = [...new Set(rows.map((c) => c[key]).filter(Boolean))].sort();
        const s = select([['', tr(all)], ...values.map((v) => [v, key === 'status' ? tr(STATUS[v][0]) : v])], filters[key], { 'aria-label': tr(all) });
        s.addEventListener('change', () => { filters[key] = s.value; draw(); });
        return s;
      };
      const q = input('search', filters.q, { placeholder: tr('Rechercher'), 'aria-label': tr('Rechercher') });
      q.addEventListener('input', () => { filters.q = q.value; draw(); });
      const toggle = (key, label) => ui.button(key === 'grid' ? 'LayoutDashboard' : 'ListTodo', tr(label), () => { view = key; localStorage.setItem('elearningView', key); draw(); });
      tools.replaceChildren(ui.search(q), choose('class_name', 'Toutes les classes'), choose('subject', 'Toutes les matières'), choose('teacher', 'Tous les enseignants'),
        family ? '' : choose('status', 'Tous les statuts'), h('span', { class: 'st-spacer' }), toggle('grid', 'Grille'), toggle('list', 'Liste'));
      draw();
    };
    page.append(ui.head(tr('E-learning'), tr('Cours, leçons, devoirs et quiz'), can('admin', 'directeur', 'enseignant') ? ui.button('Plus', tr('Nouveau cours'), () => run(() => courseForm(null, async (id) => { location.hash = `#elearning/${id}`; })), 'primary') : ''), kpis, tools, results);
    await load();
  }

  /* ---------- dossier du cours ---------- */
  async function folder(id) {
    let c = await api(`/courses/${id}`);
    let tab = sessionStorage.getItem(`el-tab-${id}`) || 'overview';
    const page = h('div'), body = h('div');
    root.replaceChildren(page);
    const reload = async () => { c = await api(`/courses/${id}`); shell(); };
    const editing = () => c.can_edit && c.status !== 'archive';
    const none = (label, icon) => ui.empty(tr(label), '', icon);
    const item = (title, meta, actions, ...content) => h('section', { class: 'el-item' }, h('div', { class: 'el-row' }, h('div', {}, h('h3', {}, title), meta ? h('div', { class: 'st-muted' }, meta) : ''), h('div', { class: 'el-actions' }, ...actions)), ...content);
    const files = (list) => (list?.length ? h('div', { class: 'el-files' }, ...list.map(fileLink)) : '');

    const syncNotes = (kind, itemId) => {
      const sem = select([['1', '1'], ['2', '2']], '1');
      ui.form({ title: tr('Envoyer vers Notes'), nodes: [field('Semestre', sem)], onSave: async () => {
        await send(`/${kind}/${itemId}/sync`, { semester: Number(sem.value) });
        toast(tr('Notes envoyées (brouillon dans Notes)'));
      } });
    };

    function overview() {
      const info = [['Classe', c.class_name], ['Matière', c.subject], ['Enseignant', c.teacher || '—'], ['Année scolaire', c.year || '—'], ['Élèves inscrits', c.students]];
      return [c.cover_id ? h('img', { class: 'el-banner', src: `/api/course-files/${c.cover_id}`, alt: '' }) : '',
        ui.metrics(ui.metric('FileText', tr('Leçons'), c.lessons.length), ui.metric('NotebookPen', tr('Devoirs'), c.homework.length), ui.metric('ListTodo', tr('Quiz'), c.quizzes.length), ui.metric('Users', tr('Élèves inscrits'), c.students)),
        h('section', { class: 'el-item' }, c.description ? h('p', { class: 'el-text' }, c.description) : '',
          h('dl', { class: 'el-info' }, ...info.flatMap(([k, v]) => [h('dt', {}, tr(k)), h('dd', {}, String(v))])),
          c.progress != null ? [h('div', { class: 'st-muted' }, tr('Progression')), bar(c.progress)] : '')];
    }

    const lessonForm = (l) => {
      const chapter = input('text', l?.chapter, { maxlength: 120 }), title = input('text', l?.title), content = area(l?.content, 8), video = input('url', l?.video_url);
      ui.form({ title: tr(l ? 'Modifier' : 'Ajouter une leçon'), drawer: true, nodes: [field('Chapitre', chapter), field('Titre', title), field('Contenu', content), field('Lien vidéo (https://…)', video)], onSave: async () => {
        await send(l ? `/lessons/${l.id}` : `/courses/${id}/lessons`, { chapter: chapter.value, title: title.value.trim(), content: content.value, video_url: video.value.trim() }, l ? 'PUT' : 'POST');
        await reload();
      } });
    };
    function lessons() {
      const out = [editing() ? h('div', { class: 'el-actions' }, ui.button('Plus', tr('Ajouter une leçon'), () => lessonForm(), 'primary')) : ''];
      if (!c.lessons.length) return [...out, none('Aucune leçon', 'BookOpen')];
      const chapters = Map.groupBy(c.lessons, (l) => l.chapter || '');
      for (const [chapter, list] of chapters) {
        if (chapter) out.push(h('h2', { class: 'el-chapter' }, chapter));
        for (const l of list) out.push(item(l.title, '', [
          student ? (l.viewed ? pill(tr('Lue'), 'ok') : ui.button('Check', tr('Marquer comme lue'), () => run(async () => { await send(`/lessons/${l.id}/view`, {}); await reload(); }))) : '',
          editing() ? ui.more(tr('Plus d’actions'), [
            { icon: 'Pencil', label: tr('Modifier'), run: () => lessonForm(l) },
            { icon: 'Upload', label: tr('Joindre un fichier'), run: () => attach(id, 'lesson', l.id, reload) },
            { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: () => run(async () => { if (await ui.ask(`${tr('Supprimer')} « ${l.title} » ?`, { danger: true })) { await send(`/lessons/${l.id}`, undefined, 'DELETE'); await reload(); } }) },
          ]) : '',
        ], l.content ? h('p', { class: 'el-text' }, l.content) : '', l.video_url ? h('p', {}, h('a', { class: 'ui-link', href: l.video_url, target: '_blank', rel: 'noopener noreferrer' }, tr('Voir la vidéo'))) : '', files(l.files)));
      }
      return out;
    }

    const homeworkForm = (hw) => {
      const title = input('text', hw?.title), text = area(hw?.instructions, 6), due = input('date', hw?.due_date);
      const [lateNode, late] = check('Autoriser les remises en retard', hw?.allow_late);
      const [pubNode, pub] = check('Publié aux élèves', hw ? hw.published : true);
      const file = h('input', { type: 'file', accept: ACCEPT });
      let savedId = hw?.id;
      ui.form({ title: tr(hw ? 'Modifier' : 'Nouveau devoir'), drawer: true, nodes: [field('Titre', title), field('Consignes', text), field('Échéance', due), lateNode, pubNode, field('Fichier (PDF, image, Office, ZIP — 4 Mo)', file)], onSave: async () => {
        const data = { title: title.value.trim(), instructions: text.value, due_date: due.value || null, allow_late: late.checked, published: pub.checked };
        if (savedId) await send(`/homework/${savedId}`, data, 'PUT');
        else savedId = (await send(`/courses/${id}/homework`, data)).id;
        if (file.files[0]) await upload(id, 'homework', savedId, file.files[0]);
        await reload();
      } });
    };
    const homeworkState = (hw, s) => {
      if (s?.grade != null) return ['Corrigé', 'ok'];
      if (s?.submitted_on) return hw.due_date && s.submitted_on > hw.due_date ? ['En retard', 'warn'] : ['Remis', ''];
      return hw.due_date && hw.due_date < new Date().toLocaleDateString('sv') ? ['En retard', 'bad'] : ['À faire', ''];
    };
    const submitForm = (hw) => {
      const text = area(hw.mine?.[0]?.content, 8), file = h('input', { type: 'file', accept: ACCEPT });
      ui.form({ title: tr('Déposer mon travail'), drawer: true, nodes: [field('Ma réponse', text), field('Fichier (PDF, image, Office, ZIP — 4 Mo)', file)], onSave: async () => {
        const f = file.files[0];
        await send(`/homework/${hw.id}/submit`, { content: text.value, with_file: !!f || !!hw.mine?.[0]?.files?.length });
        if (f) await upload(id, 'submission', hw.id, f);
        await reload();
      } });
    };
    const submissions = (hw) => run(async () => {
      const list = await api(`/homework/${hw.id}/submissions`);
      const correct = (s) => {
        const grade = input('number', s.grade, { min: 0, max: 20, step: 0.25 }), note = area(s.feedback, 3);
        ui.form({ title: `${s.last_name} ${s.first_name}`, nodes: [s.content ? h('p', { class: 'el-text' }, s.content) : '', files(s.files), field('Note /20', grade), field('Appréciation', note)], onSave: async () => {
          await send(`/submissions/${s.id}/grade`, { grade: grade.value, feedback: note.value }, 'PUT');
          s.grade = grade.value === '' ? null : Number(grade.value); s.feedback = note.value;
          draw();
          await reload();
        } });
      };
      const host = h('div');
      const draw = () => host.replaceChildren(ui.table([tr('Élève'), tr('Statut'), tr('Note /20'), ''], list.map((s) => {
        const [label, tone] = homeworkState(hw, s);
        return h('tr', {}, h('td', {}, `${s.last_name} ${s.first_name}`), h('td', {}, pill(tr(label), tone), files(s.files)), h('td', {}, s.grade ?? '—'), h('td', {}, s.id ? ui.button('Pencil', tr('Corriger'), () => correct(s)) : ''));
      })));
      draw();
      ui.form({ title: `${tr('Travaux remis')} · ${hw.title}`, drawer: true, nodes: [host] });
    });
    function homework() {
      const out = [editing() ? h('div', { class: 'el-actions' }, ui.button('Plus', tr('Nouveau devoir'), () => homeworkForm(), 'primary')) : ''];
      if (!c.homework.length) return [...out, none('Aucun devoir', 'NotebookPen')];
      for (const hw of c.homework) {
        const mine = hw.mine?.[0];
        const [label, tone] = homeworkState(hw, mine);
        const open = student && c.status === 'publie' && mine?.grade == null && (hw.allow_late || !hw.due_date || label !== 'En retard' || (mine && hw.due_date >= new Date().toLocaleDateString('sv')));
        out.push(item(hw.title, `${tr('Échéance')} : ${hw.due_date ? fdate(hw.due_date) : '—'}`, [
          family ? pill(tr(label), tone) : '', c.can_edit && !hw.published ? badge('brouillon') : '',
          c.can_edit ? ui.button('FolderOpen', `${tr('Travaux remis')} (${hw.submissions})`, () => submissions(hw)) : '',
          open ? ui.button('Upload', tr('Déposer mon travail'), () => submitForm(hw), 'primary') : '',
          editing() ? ui.more(tr('Plus d’actions'), [
            { icon: 'Pencil', label: tr('Modifier'), run: () => homeworkForm(hw) },
            { icon: hw.published ? 'Undo2' : 'Check', label: tr(hw.published ? 'Dépublier' : 'Publier'), run: () => run(async () => { await send(`/homework/${hw.id}`, { published: !hw.published }, 'PUT'); await reload(); }) },
            { icon: 'Upload', label: tr('Joindre un fichier'), run: () => attach(id, 'homework', hw.id, reload) },
            { icon: 'ClipboardCheck', label: tr('Envoyer vers Notes'), run: () => syncNotes('homework', hw.id) },
          ]) : '',
        ], hw.instructions ? h('p', { class: 'el-text' }, hw.instructions) : '', files(hw.files),
        ...(hw.mine || []).map((m) => h('div', { class: 'el-mine' }, files(m.files), m.grade != null ? h('strong', {}, `${m.grade}/20`) : '', m.feedback ? h('p', {}, m.feedback) : ''))));
      }
      return out;
    }

    const quizForm = () => {
      const title = input('text'), duration = input('number', '', { min: 1, max: 600 }), pass = input('number', 50, { min: 0, max: 100 });
      const list = h('div'), questions = [];
      const add = () => {
        const type = select([['qcm', tr('QCM')], ['vf', tr('Vrai / Faux')], ['ouverte', tr('Question ouverte')]], 'qcm');
        const text = input('text'), points = input('number', 1, { min: 0.25, step: 0.25 }), options = area('', 3), right = input('number', 1, { min: 1 });
        const truth = select([['0', tr('Vrai')], ['1', tr('Faux')]], '0');
        const qcm = h('div', {}, field('Réponses (une par ligne)', options), field('N° de la bonne réponse', right)), vf = h('div', {}, field('Bonne réponse', truth));
        const toggle = () => { qcm.hidden = type.value !== 'qcm'; vf.hidden = type.value !== 'vf'; };
        type.addEventListener('change', toggle);
        toggle();
        list.append(h('fieldset', { class: 'el-question' }, h('legend', {}, `${tr('Question')} ${questions.length + 1}`), field('Type', type), field('Question', text), field('Points', points), qcm, vf));
        questions.push(() => ({
          type: type.value, text: text.value.trim(), points: Number(points.value),
          options: type.value === 'vf' ? [tr('Vrai'), tr('Faux')] : options.value.split('\n').map((o) => o.trim()).filter(Boolean),
          correct: type.value === 'vf' ? Number(truth.value) : Number(right.value) - 1,
        }));
      };
      add();
      ui.form({ title: tr('Nouveau quiz'), drawer: true, nodes: [field('Titre', title), field('Durée (minutes)', duration), field('Seuil de réussite (%)', pass), list, ui.button('Plus', tr('Ajouter une question'), add)], onSave: async () => {
        await send(`/courses/${id}/quizzes`, { title: title.value.trim(), duration_min: duration.value || null, pass_percent: Number(pass.value), questions: questions.map((q) => q()) });
        await reload();
      } });
    };
    const takeQuiz = (quiz) => run(async () => {
      const q = await api(`/quizzes/${quiz.id}`);
      const readers = {};
      const nodes = q.questions.map((x, i) => {
        const set = h('fieldset', { class: 'el-question' }, h('legend', {}, `${i + 1}. ${x.text} (${x.points})`));
        if (x.type === 'ouverte') { const a = area('', 4); a.setAttribute('aria-label', x.text); set.append(a); readers[x.id] = () => a.value; }
        else {
          const boxes = x.options.map((o, n) => { const r = h('input', { type: 'radio', name: `q${x.id}`, value: n }); set.append(h('label', { class: 'tt2-check' }, r, ' ', o)); return r; });
          readers[x.id] = () => boxes.find((b) => b.checked)?.value ?? null;
        }
        return set;
      });
      const clock = h('p', { class: 'st-note', role: 'timer' });
      let left = q.remaining, timer;
      if (left != null) {
        const tick = () => { clock.textContent = `${tr('Temps restant')} : ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (!clock.isConnected || left <= 0) clearInterval(timer); left--; };
        timer = setInterval(tick, 1000);
        queueMicrotask(tick);
      }
      ui.form({ title: q.title, drawer: true, saveLabel: tr('Valider'), nodes: [left != null ? clock : '', ...nodes], onSave: async () => {
        const r = await send(`/quizzes/${quiz.id}/attempt`, { answers: Object.fromEntries(Object.entries(readers).map(([k, read]) => [k, read()])) });
        clearInterval(timer);
        toast(r.pending ? tr('En attente de correction') : `${tr('Score')} : ${r.score}/${r.max} (${r.percent}%)`);
        await reload();
      } });
    });
    const gradeOpen = (quiz) => run(async () => {
      const list = await api(`/quizzes/${quiz.id}/pending`);
      if (!list.length) return toast(tr('Aucune copie à corriger'));
      const copy = list[0];
      const inputs = {};
      ui.form({ title: `${copy.last_name} ${copy.first_name}`, drawer: true, nodes: copy.answers.map((a) => {
        inputs[a.id] = input('number', '', { min: 0, max: a.points, step: 0.25 });
        return h('fieldset', { class: 'el-question' }, h('legend', {}, a.text), h('p', { class: 'el-text' }, a.answer || '—'), field('Points', inputs[a.id]), h('small', { class: 'st-muted' }, `/ ${a.points}`));
      }), onSave: async () => {
        await send(`/attempts/${copy.id}/grade`, { points: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, v.value])) }, 'PUT');
        await reload();
        if (list.length > 1) gradeOpen(quiz);
      } });
    });
    function quizzes() {
      const out = [editing() ? h('div', { class: 'el-actions' }, ui.button('Plus', tr('Nouveau quiz'), quizForm, 'primary')) : ''];
      if (!c.quizzes.length) return [...out, none('Aucun quiz', 'ListTodo')];
      for (const q of c.quizzes) {
        const meta = [`${q.questions} ${tr('Question')}`, `${q.points} ${tr('Points')}`, q.duration_min ? `${q.duration_min} min` : ''].filter(Boolean).join(' · ');
        out.push(item(q.title, meta, [
          q.best_percent != null && family ? pill(`${tr('Meilleur')} : ${q.best_percent}%`, q.best_percent >= q.pass_percent ? 'ok' : 'warn') : '',
          family && q.pending ? pill(tr('En attente de correction'), 'warn') : '', c.can_edit && !q.published ? badge('brouillon') : '',
          student && c.status === 'publie' ? ui.button('NotebookPen', tr('Passer le quiz'), () => takeQuiz(q), 'primary') : '',
          c.can_edit && q.pending ? ui.button('Pencil', `${tr('Copies à corriger')} (${q.pending})`, () => gradeOpen(q)) : '',
          editing() ? ui.more(tr('Plus d’actions'), [
            { icon: q.published ? 'Undo2' : 'Check', label: tr(q.published ? 'Dépublier' : 'Publier'), run: () => run(async () => { await send(`/quizzes/${q.id}/publish`, { published: !q.published }); await reload(); }) },
            { icon: 'ClipboardCheck', label: tr('Envoyer vers Notes'), run: () => syncNotes('quizzes', q.id) },
            !q.attempts && { icon: 'Trash2', label: tr('Supprimer'), danger: true, run: () => run(async () => { if (await ui.ask(`${tr('Supprimer')} « ${q.title} » ?`, { danger: true })) { await send(`/quizzes/${q.id}`, undefined, 'DELETE'); await reload(); } }) },
          ].filter(Boolean)) : '',
        ]));
      }
      return out;
    }

    async function people(withNotes) {
      const r = await api(`/courses/${id}/results`);
      if (!r.students.length) return [none('Aucun élève', 'Users')];
      const name = (s) => `${s.last_name} ${s.first_name}`;
      if (!withNotes) return [ui.panel(ui.table([tr('Élève'), tr('Progression')], r.students.map((s) => h('tr', {}, h('td', {}, name(s)), h('td', {}, bar(s.progress))))))];
      const heads = [tr('Élève'), ...r.homework.map((x) => x.title), ...r.quizzes.map((x) => x.title), tr('Moyenne /20')];
      const rows = r.students.map((s) => [name(s), ...s.homework, ...s.quizzes, s.average].map((v) => v ?? '—'));
      return [h('div', { class: 'el-actions' }, ui.button('FileSpreadsheet', tr('Exporter'), () => run(() => exportWorkbook([heads, ...rows], tr('Résultats'), lang() === 'ar', `resultats-cours-${id}.xlsx`)))),
        ui.panel(ui.table(heads, rows.map((row) => h('tr', {}, ...row.map((v) => h('td', {}, String(v)))))))];
    }

    const TABS = [['overview', 'Vue d’ensemble'], ['lessons', 'Leçons'], ['homework', 'Devoirs'], ['quizzes', 'Quiz'],
      ...(family ? [] : [['people', 'Participants']]), ['results', 'Résultats']];
    let token = 0;
    const show = async () => {
      const mine = ++token;
      const views = { overview, lessons, homework, quizzes, people: () => people(false), results: () => people(true) };
      try {
        const nodes = await views[tab]();
        if (mine === token) body.replaceChildren(h('div', {}, ...nodes));
      } catch (e) { if (mine === token) body.replaceChildren(ui.failure(e.message, show)); }
    };
    function shell() {
      if (!TABS.some(([k]) => k === tab)) tab = 'overview';
      page.replaceChildren(h('a', { class: 'ui-link', href: '#elearning' }, tr('Retour')),
        ui.head(c.title, `${c.class_name} · ${c.subject}`, badge(c.status), courseMenu(c, reload)),
        ui.tabs(TABS.map(([k, l]) => [k, tr(l)]), tab, (k) => { tab = k; sessionStorage.setItem(`el-tab-${id}`, k); show(); }), body);
      show();
    }
    shell();
  }

  try {
    if (arg) await folder(Number(arg));
    else await dashboard();
  } catch (e) { root.replaceChildren(ui.failure(e.message, () => renderElearning(root, arg, ctx))); }
}
