/* Bandeau « Version de démonstration » : changement d'espace et réinitialisation. */
const SPACES = { admin: ['Administrateur', 'مدير النظام'], directeur: ['Directeur', 'المدير'], secretaire: ['Secrétaire', 'الكاتب'], comptable: ['Comptable', 'المحاسب'], caissier: ['Caissier', 'أمين الصندوق'], surveillant: ['Surveillant général', 'الحارس العام'], bibliothecaire: ['Bibliothécaire', 'قيم المكتبة'], resp_transport: ['Responsable transport', 'مسؤول النقل'], enseignant: ['Enseignant', 'الأستاذ'], parent: ['Parent', 'ولي الأمر'], eleve: ['Élève', 'التلميذ'] };

export async function startDemo(h) {
  const info = await fetch('/api/demo/info?manual=1').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!info?.demo) return;
  const ar = () => document.documentElement.lang === 'ar';
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.error || `Erreur ${r.status}`);
  };
  const select = h('select', { 'aria-label': 'Espace' }, h('option', { value: '' }, 'Changer d’espace — تغيير الفضاء'),
    ...info.spaces.map((s) => h('option', { value: s.id }, `${SPACES[s.space][ar() ? 1 : 0]} · ${s.name}`)));
  select.addEventListener('change', async () => {
    if (!select.value) return;
    try { await post('/api/demo/login', { id: Number(select.value) }); location.hash = ''; location.reload(); } catch (e) { alert(e.message); }
  });
  const reset = h('button', { type: 'button', class: 'ui-button', onclick: async () => {
    const confirm = prompt('Toutes les saisies de la démonstration seront effacées. Tapez REINITIALISER');
    if (!confirm) return;
    try {
      await post('/api/demo/reset', { confirm });
      document.body.replaceChildren(h('p', { style: 'padding:24px' }, 'Réinitialisation en cours… la page se rechargera.'));
      setTimeout(() => location.reload(), 20000);
    } catch (e) { alert(e.message); }
  } }, 'Réinitialiser');
  document.body.append(h('div', { class: 'demo-bar' }, h('strong', {}, 'Version de démonstration · نسخة تجريبية'), select, reset));
}
