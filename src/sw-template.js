// SERVICE WORKER do app instalável (PWA) — este arquivo é um MODELO: o build (vite.config.js, pwaPlugin) troca
// __VERSION__ e __SHELL__ e grava o resultado como sw.js na raiz do site.
//  - Instalação: guarda a "casca" do jogo (index.html, scripts e estilos do build, manifesto e ícones): abre sem internet.
//  - Modelos, cenários, sons e imagens: guardados na primeira vez que o jogo usa (não baixa os ~57 MB de uma vez no
//    celular); depois vêm do aparelho. Os scripts do build mudam de nome a cada versão, mas os de public/ (modelos .glb,
//    sons, imagens) NÃO — por isso o cache deles também leva a versão: versão nova apaga o antigo e baixa de novo o que
//    for usado (na v3.41.0 o Arthur e o Joui novos não apareciam para quem já tinha o jogo guardado).
//  - A página (index.html) e o aprendizado da CPU vêm primeiro da rede (versão nova chega na hora); sem rede, do aparelho.
//  - Versão nova: o sw.js muda, instala a casca nova e apaga o que era da versão anterior.
//  - ARQUIVOS POR CONTEÚDO (v5.7.0): antes o cache dos modelos/sons levava a VERSÃO, então cada versão nova apagava
//    os ~62 MB e o jogo baixava tudo de novo, mesmo o que não mudou. Agora o build manda a impressão (hash) de cada
//    arquivo de public/ (HASHES); o cache guarda o arquivo com a impressão no endereço e, numa versão nova, só apaga
//    os que mudaram (o Arthur novo da v3.41.0 continua chegando; o resto fica no aparelho).
const VERSION = '__VERSION__';
const SHELL = __SHELL__;
const HASHES = __HASHES__;
const CACHE = `arena-${VERSION}`;
const RUNTIME = 'arena-arquivos'; // sem versão: as entradas levam a impressão do arquivo (?h=)
const OLD = `arena-antigos-${VERSION}`; // arquivo sem impressão (não estava em public/ no build): por versão, como antes
const BASE = new URL(self.registration.scope).pathname;
const relPath = (path) => (path.startsWith(BASE) ? path.slice(BASE.length) : path.replace(/^\//, ''));
const FONTS = 'arena-fontes';

// O CONTEÚDO bate com a impressão? (dono, 2026-12-24: a Dara antiga aparecia depois de refeita.) Logo depois de um lançamento
// o servidor ainda podia entregar o arquivo antigo, que ficava guardado com a impressão NOVA para sempre. Confere ao baixar e
// ao abrir do aparelho, e assim quem já tem um arquivo errado se conserta sozinho. Mesma conta do vite.config.js (publicHashes).
const checked = async (res, h) => {
  const buf = await res.arrayBuffer();
  const d = new Uint8Array(await crypto.subtle.digest('SHA-1', buf));
  const hex = Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
  return hex === h ? new Response(buf, { status: 200, headers: res.headers }) : null;
};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('arena-') && k !== CACHE && k !== RUNTIME && k !== OLD && k !== FONTS) await caches.delete(k);
    // apaga só os arquivos que mudaram (ou saíram do jogo)
    const rt = await caches.open(RUNTIME);
    for (const req of await rt.keys()) {
      const u = new URL(req.url);
      if (HASHES[relPath(u.pathname)] !== u.searchParams.get('h')) await rt.delete(req);
    }
    await self.clients.claim();
  })());
});

const networkFirst = async (req, key = CACHE) => {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(key)).put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    if (req.mode === 'navigate') { const home = await caches.match('./index.html'); if (home) return home; }
    throw err;
  }
};

const cacheFirst = async (req, key) => {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') (await caches.open(key)).put(req, res.clone());
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // fontes do Google: guardadas no aparelho
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') { e.respondWith(cacheFirst(req, FONTS)); return; }
  if (url.origin !== self.location.origin) return; // corretor das salas online, GitHub etc.: direto na rede
  const path = url.pathname;
  if (req.mode === 'navigate' || path.endsWith('/ai/learned.json') || path.endsWith('.webmanifest')) { e.respondWith(networkFirst(req)); return; }
  if (/\/assets\//.test(path)) { e.respondWith(cacheFirst(req, CACHE)); return; }
  const h = HASHES[relPath(path)];
  if (!h) { e.respondWith(cacheFirst(req, OLD)); return; }
  // a chave ignora o ?r= das novas tentativas: o arquivo é o mesmo
  const key = new Request(`${url.origin}${path}?h=${h}`);
  e.respondWith((async () => {
    const rt = await caches.open(RUNTIME);
    const hit = await rt.match(key);
    if (hit) {
      const ok = await checked(hit, h);
      if (ok) return ok;
      await rt.delete(key);
    }
    const res = await fetch(req);
    if (res.status !== 200) return res; // trecho de áudio (206) ou erro: não guarda
    const good = await checked(res.clone(), h);
    if (good) { await rt.put(key, good.clone()); return good; }
    // o servidor ainda entregou o arquivo da versão anterior: pede de novo sem nenhum cache no caminho
    const again = await fetch(key, { cache: 'reload' }).catch(() => null);
    const fresh = again && again.status === 200 && await checked(again, h);
    if (fresh) { await rt.put(key, fresh.clone()); return fresh; }
    return res; // sem o certo por enquanto: usa este, mas NÃO guarda
  })());
});
