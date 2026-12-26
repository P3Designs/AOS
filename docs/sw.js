// Abre logo da cópia guardada. Uma versão nova instala-se por trás e a app muda sozinha assim que não incomoda.
const CACHE = 'muster-47';
const BASE = ['./', 'index.html', 'estilo.css', 'dados.json', 'js/app.js', 'js/regras.js', 'js/textos.js', 'js/batalha.js', 'js/efeitos.js', 'js/dano.js', 'js/matchup.js', 'js/planos.js', 'js/jogadas.js', 'js/sugestoes.js', 'js/importar.js', 'js/historico.js', 'js/tacticas.js', 'js/jogadores.js', 'sugestoes.json', 'jogadores.json', 'js/ui.js', 'js/emblemas.js', 'js/nomes.js', 'js/biblioteca.js', 'js/sync.js', 'js/plano.js', 'js/equipa.js', 'manifest.webmanifest', 'icones/192.png', 'icones/180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('muster-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'mudar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  // as listas sugeridas mudam todas as semanas: primeiro a rede, depois a cópia guardada
  const semanal = u.pathname.match(/\/((?:sugestoes|jogadores)\.json)$/)?.[1];
  if (semanal) return e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k => k.put(semanal, c))); } return r; }).catch(() => caches.match(semanal)));
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
