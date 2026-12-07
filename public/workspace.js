import icons from './vendor/lucide.js';

const groups = [
  ['Scolarité', 'admissions students parents teachers staff classes subjects timetable attendance grades bulletins'],
  ['Gestion', 'finance accounting library transport discipline documents import'],
  ['Communication', 'announcements messaging elearning meetings'],
  ['Administration', 'school users audit backups license'],
];
const glyphs = {
  dashboard: 'LayoutDashboard', students: 'GraduationCap', parents: 'ContactRound', teachers: 'Users',
  staff: 'BriefcaseBusiness', classes: 'School', subjects: 'BookOpen', timetable: 'CalendarDays',
  attendance: 'ClipboardCheck', grades: 'NotebookPen', bulletins: 'FileText', finance: 'Wallet',
  accounting: 'Calculator', library: 'LibraryBig', transport: 'Bus', discipline: 'ShieldCheck',
  documents: 'FolderOpen', import: 'Upload', announcements: 'Megaphone', messaging: 'Mail',
  admissions: 'NotebookPen', elearning: 'BookOpen', meetings: 'Video', school: 'Settings', users: 'UsersRound',
  audit: 'ScrollText', backups: 'Database', license: 'KeyRound',
};

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [key, value] of Object.entries({
    width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  })) svg.setAttribute(key, value);
  for (const [tag, attrs] of icons[name]) {
    const child = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) child.setAttribute(key, value);
    svg.append(child);
  }
  return svg;
}

export function preferences(user, key, fallback) {
  try { return JSON.parse(localStorage.getItem('erp:' + user.id + ':' + key)) ?? fallback; }
  catch { return fallback; }
}

export function savePreference(user, key, value) {
  localStorage.setItem('erp:' + user.id + ':' + key, JSON.stringify(value));
}

export function dialog(h, title, children, trigger) {
  const box = h('dialog', { class: 'erp-dialog', 'aria-label': title },
    h('header', {}, h('h2', {}, title), h('button', {
      class: 'icon-button', 'aria-label': 'Close / Fermer / إغلاق', onclick: () => box.close(),
    }, icon('X'))), h('div', { class: 'dialog-body' }, children));
  box.addEventListener('close', () => { box.remove(); trigger?.focus(); });
  box.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      box.close();
    }
  });
  document.body.append(box);
  box.showModal();
  return box;
}

export function workspace({ h, api, t, user, nav, role, language, password, logout, refresh, app }) {
  const allowed = new Map(nav.filter(([, , roles]) => roles.includes('*') || roles.includes(user.role)));
  const labels = new Map(nav.map(([key, label]) => [key, label]));
  const active = () => {
    const key = location.hash.slice(1).split('/')[0];
    return allowed.has(key) ? key : 'dashboard';
  };
  let favorites = preferences(user, 'favorites', []).filter((key) => allowed.has(key));
  const defaultClosed = user.role === 'comptable'
    ? ['Scolarité', 'Communication', 'Administration'] : ['Gestion', 'Communication', 'Administration'];
  const closed = new Set(preferences(user, 'closed-groups', defaultClosed));
  const media = matchMedia('(max-width: 900px)');
  const links = (key) => h('a', { href: '#' + key, 'data-k': key, title: t(labels.get(key)) },
    icon(glyphs[key]), h('span', {}, t(labels.get(key))));
  const byGroup = (keys) => keys.split(' ').filter((key) => allowed.has(key));
  const group = (label, keys) => {
    const details = h('details', { open: !closed.has(label) || keys.includes(active()) },
      h('summary', {}, h('span', {}, t(label)), icon('ChevronDown')), ...keys.map(links));
    details.addEventListener('toggle', () => {
      if (details.open) closed.delete(label);
      else closed.add(label);
      savePreference(user, 'closed-groups', [...closed]);
    });
    return details;
  };
  const shortcutList = h('div', { class: 'nav-favorites' });
  const brandName = h('strong', {}, 'ERP Scolaire');
  const sidebar = h('nav', { class: 'erp-nav', id: 'erp-navigation', 'aria-label': t('Navigation') },
    h('div', { class: 'erp-brand' }, h('span', { class: 'brand-icon' }, icon('GraduationCap')),
      h('div', { class: 'brand-copy' }, brandName, h('small', {}, t('ERP Scolaire')))),
    h('div', { class: 'erp-nav-body' }, links('dashboard'), shortcutList,
      ...groups.map(([label, keys]) => [label, byGroup(keys)]).filter(([, keys]) => keys.length)
        .map(([label, keys]) => group(label, keys))),
    h('div', { class: 'nav-footer' }, icon('LockKeyhole'), h('span', {}, t(role))));
  const shell = h('div', { class: 'shell erp-shell' });
  const toggle = h('button', { class: 'icon-button', 'aria-label': t('Afficher ou réduire le menu'),
    'aria-controls': 'erp-navigation', onclick: () => {
      if (media.matches) {
        if (shell.classList.toggle('drawer-open')) sidebar.querySelector('a')?.focus();
        else toggle.focus();
      }
      else savePreference(user, 'sidebar-collapsed', shell.classList.toggle('compact'));
      syncToggle();
    } }, icon('PanelLeft'));
  function syncToggle() {
    toggle.setAttribute('aria-expanded', String(media.matches ? shell.classList.contains('drawer-open') : !shell.classList.contains('compact')));
  }
  const closeDrawer = () => {
    if (shell.classList.contains('drawer-open')) {
      shell.classList.remove('drawer-open');
      toggle.focus();
    }
    syncToggle();
  };
  sidebar.addEventListener('click', (event) => { if (event.target.closest('a')) closeDrawer(); });
  shell.classList.toggle('compact', preferences(user, 'sidebar-collapsed', false));
  syncToggle();
  const crumb = h('span', { class: 'current-crumb' });
  const star = h('button', { class: 'icon-button favorite-button', 'aria-label': t('Ajouter ou retirer des favoris'), onclick: () => {
    const key = active();
    favorites = favorites.includes(key) ? favorites.filter((item) => item !== key) : [...favorites, key];
    savePreference(user, 'favorites', favorites);
    shortcutList.replaceChildren(...(favorites.length ? [group('Favoris', favorites)] : []));
    syncRoute();
  } }, icon('Star'));
  const search = h('button', { class: 'erp-search', 'aria-label': t('Rechercher une page'), onclick: openSearch }, icon('Search'),
    h('span', {}, t('Rechercher une page')), h('kbd', { dir: 'ltr' }, 'Ctrl K'));
  function openSearch() {
    if (document.querySelector('dialog[open]')) return;
    const input = h('input', { type: 'search', placeholder: t('Rechercher une page'), 'aria-label': t('Rechercher une page'), autofocus: true });
    const results = h('div', { class: 'search-results' });
    const box = dialog(h, t('Recherche globale'), [input, results], search);
    const normalize = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    let generation = 0;
    let timer;
    const update = () => {
      const request = ++generation;
      clearTimeout(timer);
      const text = input.value.trim();
      const matches = [...allowed].filter(([key]) => normalize(t(labels.get(key)) + ' ' + labels.get(key))
        .includes(normalize(input.value.trim())));
      results.replaceChildren(...matches.map(([key]) => {
        const link = links(key);
        link.addEventListener('click', () => box.close());
        return link;
      }));
      if (!matches.length) results.append(h('p', { class: 'muted' }, t('Aucun résultat')));
      if (!allowed.has('students') || text.length < 2) return;
      timer = setTimeout(async () => {
        try {
          const students = await api('/students?' + new URLSearchParams({ q: text, limit: '5' }));
          if (request !== generation || !box.open || !students.length) return;
          if (!matches.length) results.replaceChildren();
          results.append(h('h3', {}, t('Dossiers élèves')), ...students.map((student) => {
            const link = h('a', { href: '#students/' + encodeURIComponent(student.massar || student.last_name) },
              icon('GraduationCap'), student.first_name + ' ' + student.last_name);
            link.addEventListener('click', () => box.close());
            return link;
          }));
        } catch (error) {
          if (request === generation && box.open) results.append(h('p', { class: 'err', role: 'alert' }, error.message));
        }
      }, 180);
    };
    input.addEventListener('input', update);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') results.querySelector('a')?.click();
      if (event.key === 'ArrowDown') { event.preventDefault(); results.querySelector('a')?.focus(); }
    });
    update();
  }
  const year = h('select', { class: 'erp-year', 'aria-label': t('Année scolaire'), disabled: true, onchange: () => {
    savePreference(user, 'year', year.value);
    if (active() === 'dashboard') refresh();
    else location.hash = 'dashboard';
  } }, h('option', {}, t('Année scolaire')));
  const notices = h('button', { class: 'icon-button', 'aria-label': t('Notifications'), onclick: async () => {
    const body = h('div', { class: 'feed' }, t('Chargement…'));
    dialog(h, t('Notifications'), body, notices);
    try {
      const data = await api('/dashboard?view=overview&summary=1');
      body.replaceChildren(...(data.announcements.length ? data.announcements.map((a) => h('article', {},
        h('b', {}, a.title), h('time', { datetime: a.created_on }, a.created_on), h('p', {}, a.body)))
        : [h('p', { class: 'muted' }, t('Aucune annonce'))]));
    } catch (error) { body.replaceChildren(h('p', { class: 'err', role: 'alert' }, error.message)); }
  } }, icon('Bell'));
  const account = h('details', { class: 'erp-account' }, h('summary', { 'aria-label': t('Compte utilisateur') },
    h('span', { class: 'account-initials' }, user.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()),
    h('span', { class: 'account-name' }, h('b', {}, user.name), h('small', {}, t(role))), icon('ChevronDown')),
    h('div', { class: 'account-menu' },
      ...[[t('Changer de langue'), 'Languages', language], [t('Mot de passe'), 'KeyRound', password], [t('Déconnexion'), 'LogOut', logout]]
        .map(([label, image, action]) => h('button', { onclick: () => { account.open = false; action(); } }, icon(image), label))));
  const scrim = h('button', { class: 'drawer-scrim', 'aria-label': t('Fermer le menu'), onclick: closeDrawer });
  const content = h('main', { class: 'content', id: 'erp-content' });
  shell.append(sidebar, scrim, h('div', { class: 'main' },
    h('header', { class: 'top erp-top' }, h('div', { class: 'toolbar-context' }, toggle,
      h('div', { class: 'breadcrumb', 'aria-label': t('Fil d’Ariane') }, h('a', { href: '#dashboard' }, t('Pilotage')),
        icon('ChevronRight'), crumb), star),
      h('div', { class: 'erp-toolbar' }, search, year, notices, account)), content));
  app.replaceChildren(shell);
  function syncRoute() {
    const key = active();
    closeDrawer();
    shortcutList.querySelectorAll('a').forEach((link) => link.classList.remove('on'));
    sidebar.querySelectorAll('a[data-k]').forEach((link) => {
      const selected = link.dataset.k === key;
      link.classList.toggle('on', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    crumb.textContent = t(labels.get(key));
    star.setAttribute('aria-pressed', String(favorites.includes(key)));
  }
  if (favorites.length) shortcutList.append(group('Favoris', favorites));
  const keyboard = (event) => {
    if (!shell.isConnected) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
    if (event.key === 'Escape') { closeDrawer(); account.open = false; }
    if (event.key === 'Tab' && shell.classList.contains('drawer-open') && media.matches) {
      const options = [...sidebar.querySelectorAll('a, summary')].filter((item) => item.getClientRects().length);
      if (!sidebar.contains(document.activeElement) || (event.shiftKey ? document.activeElement === options[0] : document.activeElement === options.at(-1))) {
        event.preventDefault();
        (event.shiftKey ? options.at(-1) : options[0])?.focus();
      }
    }
  };
  return {
    shell, content, allowed, syncRoute, keyboard,
    metadata: api('/dashboard?view=overview&summary=1').then((data) => {
      if (!Array.isArray(data?.years)) {
        throw new Error(t('Le serveur utilise une ancienne version du tableau de bord. Redémarrez le serveur local, puis rechargez la page.'));
      }
      if (data.school) brandName.textContent = (document.documentElement.dir === 'rtl' && data.school.name_ar) || data.school.name;
      year.replaceChildren(...data.years.map((item) => h('option', { value: String(item.id) }, item.label)));
      const saved = preferences(user, 'year', '');
      year.value = data.years.some((item) => String(item.id) === saved) ? saved : String(data.year?.id ?? '');
      year.disabled = !data.years.length;
      return year;
    }),
  };
}
