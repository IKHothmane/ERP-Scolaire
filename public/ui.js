/* Composants communs de l'interface (en-têtes, tableaux, menus « ··· », dialogues, pagination, états).
   Les pages de référence (Élèves, Parents, Enseignants, Personnel) et toutes les autres pages
   utilisent les mêmes classes CSS (students.css / ui.css). */
import { icon, dialog } from './workspace.js';
import { parseCsv, toCsv, download, norm } from './csv.js';

export function createUI({ h, t, lang, onError }) {
  const rtl = () => lang() === 'ar';

  /* ---------- éléments simples ---------- */
  const button = (name, label, onclick, cls = '') => h('button', { class: 'ui-button ' + cls, type: 'button', onclick }, name ? icon(name) : '', h('span', {}, label));
  const iconButton = (name, label, onclick) => h('button', { class: 'icon-button', type: 'button', 'aria-label': label, title: label, onclick }, icon(name));
  const alertBox = (message, extra) => h('div', { class: 'st-alert', role: 'alert' }, icon('CircleAlert'), h('div', { class: 'st-alert-text' }, message, extra || ''));

  /** En-tête de page : titre, sous-titre (node.subtitle) et actions principales. */
  function head(title, subtitle, ...actions) {
    const sub = h('p', {}, subtitle || '');
    const node = h('div', { class: 'st-head' }, h('div', {}, h('h1', {}, title), sub), h('div', { class: 'st-actions' }, ...actions));
    node.subtitle = sub;
    return node;
  }
  const empty = (title, text, name = 'Search', action) => h('div', { class: 'st-empty' }, icon(name), h('b', {}, title), text || '', action || '');
  const loading = () => h('div', { class: 'st-empty', role: 'status' }, t('Chargement…'));
  const failure = (message, retry) => h('div', { class: 'st-pad' }, alertBox(message, retry ? h('div', {}, button('', t('Réessayer'), retry, 'sm')) : ''));
  const panel = (...kids) => h('div', { class: 'st-panel' }, ...kids);
  /** Barre de titre d'un bloc (titre à gauche, actions à droite). */
  const bar = (title, ...actions) => h('div', { class: 'st-filters' }, title ? h('b', { class: 'st-title' }, title) : '', h('span', { class: 'st-spacer' }), ...actions);
  const search = (input) => h('div', { class: 'st-search' }, icon('Search'), input);
  /** Tableau compact : heads = libellés (ou [libellé, classe]), rows = <tr>. */
  const table = (heads, rows) => h('div', { class: 'st-table-wrap' }, h('table', { class: 'st-table' },
    h('thead', {}, h('tr', {}, ...heads.map((x) => (Array.isArray(x) ? h('th', { class: x[1] }, x[0]) : h('th', {}, x))))), h('tbody', {}, ...rows)));

  /* ---------- menus flottants « ··· » ---------- */
  let popover = null;
  function closePopover(restore) {
    if (!popover) return;
    const { node, anchor, off } = popover;
    popover = null;
    off();
    node.remove();
    if (restore) anchor.focus();
  }
  function openPopover(anchor, node) {
    closePopover();
    (anchor.closest('dialog') || document.body).append(node);
    const box = anchor.getBoundingClientRect();
    const width = node.offsetWidth, height = node.offsetHeight;
    let top = box.bottom + 4;
    if (top + height > innerHeight - 8) top = Math.max(8, box.top - height - 4);
    let left = rtl() ? box.left : box.right - width;
    left = Math.min(Math.max(8, left), Math.max(8, innerWidth - width - 8));
    node.style.top = top + 'px';
    node.style.left = left + 'px';
    const onDown = (event) => { if (!node.contains(event.target) && !anchor.contains(event.target)) closePopover(); };
    const onKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePopover(true); return; }
      if (event.key === 'Tab') { closePopover(); return; }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = [...node.querySelectorAll('button:not([disabled])')];
      if (!items.length) return;
      event.preventDefault();
      const at = items.indexOf(document.activeElement);
      items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    };
    const onAway = () => closePopover();
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', onAway);
    addEventListener('scroll', onAway, true);
    popover = { node, anchor, off: () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onAway);
      removeEventListener('scroll', onAway, true);
    } };
    node.querySelector('button:not([disabled])')?.focus();
  }
  /** items : { icon, label, run, danger?, disabled?, title? } ou '-' (séparateur). */
  function menu(anchor, items) {
    const node = h('div', { class: 'st-menu', role: 'menu' }, ...items.filter(Boolean).map((item) => (item === '-' ? h('hr') : h('button', {
      type: 'button', role: 'menuitem', class: item.danger ? 'danger' : '', disabled: item.disabled, title: item.title,
      onclick: () => { closePopover(); Promise.resolve().then(item.run).catch((error) => onError?.(error)); },
    }, icon(item.icon), item.label))));
    openPopover(anchor, node);
  }
  /** Bouton « ··· » ; items peut être une fonction (calculée à l'ouverture). */
  function more(label, items) {
    const b = h('button', { class: 'icon-button', type: 'button', 'aria-haspopup': 'menu', 'aria-label': label, title: t('Plus d’actions') }, icon('Ellipsis'));
    b.addEventListener('click', () => menu(b, typeof items === 'function' ? items() : items));
    return b;
  }

  /* ---------- dialogues ---------- */
  /** Confirmation : résout true/false. */
  function ask(message, { title, confirmLabel, danger, trigger } = {}) {
    return new Promise((resolve) => {
      let ok = false;
      const yes = h('button', { class: 'ui-button ' + (danger ? 'danger' : 'primary'), type: 'button', onclick: () => { ok = true; box.close(); } }, h('span', {}, confirmLabel || t('Confirmer')));
      const no = button('', t('Annuler'), () => box.close());
      const box = dialog(h, title || t('Confirmation'), h('div', { class: 'st-confirm' }, h('p', {}, message), h('div', { class: 'foot' }, no, yes)), trigger);
      box.addEventListener('close', () => resolve(ok));
      yes.focus();
    });
  }
  /** Saisie d'un texte obligatoire : résout la valeur ou null. */
  function askText(label, { title, confirmLabel, danger } = {}) {
    return new Promise((resolve) => {
      let value = null;
      const input = h('input', { type: 'text', autocomplete: 'off', 'aria-label': label });
      const fb = h('div');
      const go = () => { if (!input.value.trim()) { fb.replaceChildren(alertBox(t('Champ requis'))); input.focus(); return; } value = input.value.trim(); box.close(); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      const yes = h('button', { class: 'ui-button ' + (danger ? 'danger' : 'primary'), type: 'button', onclick: go }, h('span', {}, confirmLabel || t('Confirmer')));
      const box = dialog(h, title || label, h('div', { class: 'st-confirm' }, h('p', {}, label), input, fb, h('div', { class: 'foot' }, button('', t('Annuler'), () => box.close()), yes)));
      box.addEventListener('close', () => resolve(value));
      input.focus();
    });
  }
  /** Formulaire en panneau latéral (drawer) ou boîte centrée. onSave() lève une erreur → bandeau d'erreur. */
  function form({ title, nodes, onSave, saveLabel, drawer, trigger }) {
    const feedback = h('div');
    const save = onSave ? h('button', { class: 'ui-button primary', type: 'button' }, h('span', {}, saveLabel || t('Enregistrer'))) : null;
    const body = h('div', { class: 'st-form' }, feedback, h('div', { class: 'st-form-body' }, [].concat(nodes)),
      h('div', { class: 'st-form-foot' }, button('', onSave ? t('Annuler') : t('Fermer'), () => box.close()), save || ''));
    const box = dialog(h, title, body, trigger);
    box.classList.add(drawer ? 'st-drawer' : 'st-dlg');
    save?.addEventListener('click', async () => {
      feedback.replaceChildren();
      save.disabled = true;
      try { await onSave(); box.close(); } catch (error) { save.disabled = false; feedback.replaceChildren(alertBox(error.message)); }
    });
    body.querySelector('input:not([readonly]),select,textarea')?.focus();
    return () => box.close();
  }

  /* ---------- pagination (décalage serveur) ---------- */
  function pagination({ total, offset, size, go }) {
    if (!total) return h('div');
    const pages = Math.ceil(total / size), cur = Math.floor(offset / size) + 1;
    const to = Math.min(total, offset + size);
    const nav = h('div', { class: 'st-pager' }, h('button', { class: 'icon-button', type: 'button', 'aria-label': t('Précédent'), disabled: cur <= 1, onclick: () => go((cur - 2) * size) }, icon('ChevronLeft')));
    const numbers = [...new Set([1, cur - 1, cur, cur + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
    numbers.forEach((n, i) => {
      if (i && n - numbers[i - 1] > 1) nav.append(h('span', { 'aria-hidden': 'true' }, '…'));
      nav.append(h('button', { class: 'page', type: 'button', 'aria-current': n === cur ? 'page' : null, onclick: () => go((n - 1) * size) }, String(n)));
    });
    nav.append(h('button', { class: 'icon-button', type: 'button', 'aria-label': t('Suivant'), disabled: cur >= pages, onclick: () => go(cur * size) }, icon('ChevronRight')));
    return h('div', { class: 'st-foot' }, h('span', {}, `${offset + 1}–${to} ${t('sur')} ${total}`), pages > 1 ? nav : '');
  }

  /* ---------- indicateurs, onglets, fichiers, impression ---------- */
  const metric = (name, label, value, note) => h('div', { class: 'metric' }, h('div', { class: 'metric-label' }, icon(name), label), h('strong', {}, value), note ? h('small', { class: 'st-muted' }, note) : '');
  const metrics = (...items) => h('div', { class: 'dashboard-metrics st-metrics' }, ...items);
  /** defs : [[clé, libellé]] ; onSelect(clé) est appelé au clic (flèches gauche/droite incluses). */
  function tabs(defs, current, onSelect) {
    const node = h('div', { class: 'st-tabs', role: 'tablist' });
    const draw = (key) => node.replaceChildren(...defs.map(([k, label]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === key), tabindex: k === key ? 0 : -1, onclick: () => { draw(k); onSelect(k); } }, label)));
    node.addEventListener('keydown', (event) => {
      const at = defs.findIndex(([k]) => node.querySelector('[aria-selected=true]')?.textContent === defs.find(([x]) => x === k)[1]);
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || at < 0) return;
      const step = (event.key === 'ArrowRight' ? 1 : -1) * (rtl() ? -1 : 1);
      const next = defs[(at + step + defs.length) % defs.length][0];
      draw(next); onSelect(next); node.querySelector('[aria-selected=true]').focus();
    });
    draw(current);
    return node;
  }
  /** Imprime (ou enregistre en PDF) un bloc : seul ce bloc est imprimé. */
  function printSheet(node) {
    const sheet = h('div', { class: 'st-print-root' }, h('div', { class: 'st-sheet' }, node));
    document.body.append(sheet);
    document.body.classList.add('st-printing');
    const cleanup = () => { sheet.remove(); document.body.classList.remove('st-printing'); removeEventListener('afterprint', cleanup); };
    addEventListener('afterprint', cleanup);
    window.print();
  }

  return { icon, button, iconButton, alertBox, head, empty, loading, failure, panel, bar, search, table, menu, more, ask, askText, form, pagination, metric, metrics, tabs, parseCsv, toCsv, download, printSheet, norm };
}
