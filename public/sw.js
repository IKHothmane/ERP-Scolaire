/* Service worker : met en cache uniquement la coque de l'application (jamais /api, jamais de données). */
const CACHE = 'erp-shell-v29';
const SHELL = ['/', '/app.js', '/extra.js', '/elearning.js', '/elearning.css', '/meetings.js', '/meetings.css', '/import.js', '/demo.js', '/admissions.js', '/users.js', '/establishment.js', '/establishment.css', '/style.css', '/workspace.css', '/students.css', '/ui.css', '/ui.js', '/csv.js', '/workspace.js', '/dashboard.js', '/workbook.js', '/document-center.js', '/documents.css', '/attendance.js', '/grades.js', '/finance.js', '/accounting.js', '/transport.js', '/documents.js', '/messaging.js', '/messaging.css',
  '/bulletins.js', '/bulletins.css', '/library.js', '/library.css', '/discipline.js', '/discipline.css', '/vendor/qrcodegen.js', '/manifest.json', '/icon-192.png', '/vendor/lucide.js', '/vendor/chart.js', '/vendor/fflate.js',
  '/vendor/inter-latin-wght-normal.woff2',
  ...[400, 500, 600, 700].map((weight) => '/vendor/ibm-plex-sans-arabic-arabic-' + weight + '-normal.woff2')];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // réseau d'abord, cache en secours (hors ligne) : on voit toujours la dernière version quand le serveur répond
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && SHELL.includes(u.pathname)) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('/'))));
});
