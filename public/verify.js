const $ = (id) => document.getElementById(id);
const show = (cls, lines) => {
  const d = document.createElement('div'); d.className = cls;
  lines.forEach((l, i) => { if (i) d.append(document.createElement('br')); d.append(document.createTextNode(l)); });
  $('out').replaceChildren(d);
};
async function check() {
  const code = $('code').value.trim();
  if (!code) return;
  try {
    const r = await fetch('/api/verify/' + encodeURIComponent(code));
    const d = await r.json();
    if (!r.ok) return show('err', [d.error || 'Erreur']);
    if (!d.valid) return show('err', ['Aucun document ne correspond à ce numéro.']);
    show('ok-msg', ['Document authentique', `${d.label || d.type} — émis le ${d.issued_on}`, d.school, d.student ? `Élève : ${d.student}` : '', d.signed_with_director_signature ? 'Signature de la direction apposée' : ''].filter(Boolean));
  } catch { show('err', ['Service indisponible']); }
}
$('go').addEventListener('click', check);
$('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
