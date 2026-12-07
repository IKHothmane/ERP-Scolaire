/* Formulaire public de préinscription (bilingue). */
const app = document.getElementById('app');
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
const say = (text) => app.replaceChildren(h('p', {}, text));
const info = await fetch('/api/public/admissions').then((r) => r.json()).catch(() => null);
if (!info?.open) say('Les préinscriptions en ligne sont fermées. — التسجيل القبلي مغلق.');
else {
  const FIELDS = [['first_name', 'Prénom — الاسم', 'text', true], ['last_name', 'Nom — النسب', 'text', true], ['birth_date', 'Date de naissance — تاريخ الازدياد', 'date', true],
    ['previous_school', 'Établissement précédent — المؤسسة السابقة', 'text'], ['parent_name', 'Nom du tuteur — اسم ولي الأمر', 'text', true], ['parent_phone', 'Téléphone — الهاتف', 'tel', true],
    ['parent_email', 'E-mail — البريد الإلكتروني', 'email'], ['message', 'Message — رسالة', 'text']];
  const block = { style: 'display:block;margin:8px 0' };
  const wide = 'display:block;width:100%';
  const controls = FIELDS.map(([name, label, type, required]) => h('label', block, label, h('input', { name, type, style: wide, ...(required && { required: '' }) })));
  const level = h('select', { name: 'level_id', required: '', style: wide }, ...info.levels.map((l) => h('option', { value: l.id }, `${l.name}${l.name_ar ? ` — ${l.name_ar}` : ''}`)));
  const error = h('p', { role: 'alert', style: 'color:#b42318' });
  const form = h('form', {}, h('h1', {}, info.school?.name || 'Préinscription'), info.demo ? h('p', {}, h('strong', {}, 'Version de démonstration : ne saisissez aucune donnée réelle.')) : '',
    ...controls, h('label', block, 'Niveau demandé — المستوى المطلوب', level), error, h('button', { type: 'submit' }, 'Envoyer — إرسال'));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const r = await fetch('/api/public/admissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    if (r.ok) say('Demande enregistrée. L’établissement vous contactera. — تم تسجيل طلبكم.');
    else error.textContent = (await r.json().catch(() => null))?.error || 'Erreur';
  });
  app.replaceChildren(form);
}
