// Rede primeiro, com cópia guardada para quando não há internet.
const CACHE = 'muster-1';
const BASE = ['./', 'index.html', 'estilo.css', 'dados.json', 'js/app.js', 'js/regras.js', 'manifest.webmanifest', 'icones/192.png', 'icones/180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('muster-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), velha = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!velha) return rede;
    rede.catch(() => {});
    const tarde = new Promise(r => setTimeout(() => r(velha), 2500));   // rede fraca: não fica à espera
    return Promise.race([rede.catch(() => velha), tarde]);
  })());
});
