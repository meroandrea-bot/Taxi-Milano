const C = 'milano-taxi-v2';
const STATIC_HOSTS = ['cdn.tailwindcss.com','cdnjs.cloudflare.com','cdn.jsdelivr.net','www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];
const DATA_HOSTS = ['raw.githubusercontent.com'];
const store = (k, res) => { if (res && (res.status === 200 || res.type === 'opaque')) { const c = res.clone(); caches.open(C).then(x => x.put(k, c)); } return res; };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())
));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  const isData = DATA_HOSTS.includes(u.hostname);
  if (!same && !isData && !STATIC_HOSTS.includes(u.hostname)) return;

  // Pagina e dati: prima la rete (aggiornamenti subito), copia salvata solo se offline.
  // La chiave ignora il "?tempo" che l'app aggiunge per evitare la cache del browser.
  if (r.mode === 'navigate' || isData || (same && /\.(json|xlsx|docx)$/i.test(u.pathname))) {
    const key = u.origin + u.pathname;
    e.respondWith(
      fetch(r).then(res => store(key, res)).catch(() =>
        caches.match(key).then(m => m || (r.mode === 'navigate'
          ? caches.match(self.registration.scope).then(x => x || caches.match(new URL('index.html', self.registration.scope).href))
          : undefined))
      )
    );
    return;
  }

  // Librerie, font, immagini: copia salvata se c'è, altrimenti rete.
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => store(r, res))));
});