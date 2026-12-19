// Abre logo da cópia guardada. Uma versão nova instala-se por trás e a app pergunta se queres mudar.
const CACHE = 'muster-9';
const BASE = ['./', 'index.html', 'estilo.css', 'dados.json', 'js/app.js', 'js/regras.js', 'js/textos.js', 'js/batalha.js', 'js/dano.js', 'js/matchup.js', 'js/planos.js', 'js/jogadas.js', 'js/ui.js', 'manifest.webmanifest', 'icones/192.png', 'icones/180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('muster-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'mudar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
