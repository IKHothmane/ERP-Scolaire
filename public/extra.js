import { renderDocumentCenter } from './document-center.js';
import { renderDiscipline } from './discipline.js';
/* Modules complémentaires : transport, discipline, e-learning, messagerie, visio, comptabilité, documents, import, sauvegardes */
export default function register(L, PAGES, NAV) {
  const { h, api, modal, buildForm, listPage, F, money, fdate, todayIso, pill, toast, can, loaders, opt, ME, ui } = L;
  const me = () => ME();

  const tabs = (root, defs) => {
    const body = h('div');
    const bar = h('div', { class: 'st-tabs', role: 'tablist' });
    const btns = defs.map(([label, fn]) => h('button', { role: 'tab', type: 'button', onclick: () => open(label) }, label));
    btns.forEach((b) => bar.append(b));
    const open = async (label) => {
      btns.forEach((b) => { b.classList.toggle('tabon', b.textContent === label); b.setAttribute('aria-selected', String(b.textContent === label)); });
      body.replaceChildren();
      try { await defs.find((d) => d[0] === label)[1](body); } catch (e) { body.append(h('div', { class: 'err' }, e.message)); }
    };
    root.append(ui.panel(bar), body);
    return open(defs[0][0]);
  };
  const table = (heads, rows) => ui.panel(ui.table(heads, rows));
  const sub = (fn) => async (body) => { const w = h('div'); body.append(w); await fn(w); };
  const openPdf = (url) => window.open(url, '_blank', 'noopener');

  /* ---------------- Transport ---------------- */
  PAGES.transport = async (root) => {
    const { renderTransport } = await import('/transport.js');
    await renderTransport(root, { h, api, can, fdate, pill, toast, money, lang: L.lang, ui, loaders });
  };

  PAGES.discipline = (root, arg) => renderDiscipline(root, arg, { h, api, ui, t: L.t || ((s) => s), lang: L.lang, user: ME(), toast, fdate, pill });

  /* ---------------- E-learning ---------------- */
  PAGES.elearning = async (root, arg) => {
    const { renderElearning } = await import('/elearning.js');
    await renderElearning(root, arg, { h, api, can, user: me, fdate, pill, toast, ui, loaders, lang: L.lang });
  };

  /* ---------------- Messagerie ---------------- */
  PAGES.messaging = async (root) => {
    const { renderMessaging } = await import('/messaging.js');
    await renderMessaging(root, { h, api, can, pill, toast, lang: L.lang, ui });
  };

  /* ---------------- Admissions ---------------- */
  PAGES.admissions = async (root) => {
    const { renderAdmissions } = await import('/admissions.js');
    await renderAdmissions(root, { h, api, can, pill, toast, ui, lang: L.lang });
  };

  /* ---------------- Visioconférence ---------------- */
  PAGES.meetings = async (root, arg) => {
    const { renderMeetings } = await import('/meetings.js');
    await renderMeetings(root, arg, { h, api, can, fdate, pill, toast, ui, lang: L.lang });
  };

  /* ---------------- Comptabilité ---------------- */
  PAGES.accounting = async (root) => {
    const { renderAccounting } = await import('/accounting.js');
    await renderAccounting(root, { h, api, can, fdate, pill, toast, money, lang: L.lang, ui });
  };

  PAGES.documents = (root) => renderDocumentCenter(root, { h, ui, api, t: L.t || ((s) => s), lang: L.lang, user: ME(), toast, fdate, pill });

  /* ---------------- Import Massar / CSV ---------------- */
  PAGES.import = async (root) => {
    const { renderImport } = await import('/import.js');
    await renderImport(root, { h, api, ui, pill, toast, lang: L.lang });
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
        h('td', { class: 'right nowrap' }, h('a', { href: `/api/backups/${encodeURIComponent(b.name)}` }, 'Télécharger'), ' ', h('button', { class: 'bad sm', onclick: () => restore(b) }, 'Restaurer'))))), rows.length ? '' : ui.empty('Aucune sauvegarde'));
    };
    root.append(status, h('div', { class: 'bar' }, h('button', { onclick: async () => { try { await api('/backups', { method: 'POST' }); toast('Sauvegarde créée'); go(); } catch (e) { toast(e.message, true); } } }, 'Sauvegarder maintenant')), box); await go();
  };

  /* ---------------- navigation ---------------- */
  const ALL = ['*'];
  NAV.push(
    ['admissions', 'Admissions', ['admin', 'directeur', 'secretaire']],
    ['transport', 'Transport', ['admin', 'directeur', 'secretaire', 'comptable', 'parent', 'eleve']], ['discipline', 'Discipline', ['admin', 'directeur', 'secretaire', 'enseignant', 'parent', 'eleve']],
    ['elearning', 'E-learning', ALL], ['meetings', 'Visioconférence', ALL], ['messaging', 'Messagerie', ['admin', 'directeur', 'secretaire', 'comptable']],
    ['accounting', 'Comptabilité', ['admin', 'directeur', 'comptable']], ['documents', 'Documents', ['admin', 'directeur', 'secretaire', 'comptable', 'parent', 'eleve']],
    ['import', 'Import Massar', ['admin', 'directeur', 'secretaire']], ['backups', 'Sauvegardes', ['admin']], ['license', 'Licence', ['admin']]);
}
