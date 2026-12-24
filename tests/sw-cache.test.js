// o cache do app nunca fica com arquivo de outra versão (a Dara antiga presa, 2026-12-24): roda o sw de verdade com um servidor falso
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const sha = (t) => createHash('sha1').update(t).digest('hex').slice(0, 12);
const URL_ = 'https://x.test/jogo/models/dara.glb';

function boot(serve) {
  const on = {}, store = new Map();
  const cache = {
    match: async (r) => store.get(r.url)?.clone(), put: async (r, v) => { store.set(r.url, v); },
    delete: async (r) => store.delete(r.url), keys: async () => [...store.keys()].map((u) => new Request(u)), addAll: async () => {},
  };
  const src = readFileSync(new URL('../src/sw-template.js', import.meta.url), 'utf8')
    .replace('= __SHELL__', '= []').replace('= __HASHES__', `= ${JSON.stringify({ 'models/dara.glb': sha('nova') })}`);
  const self = { registration: { scope: 'https://x.test/jogo/' }, location: { origin: 'https://x.test' }, addEventListener: (n, f) => { on[n] = f; } };
  const calls = [];
  vm.runInNewContext(src, {
    self, URL, Request, Response, Uint8Array, crypto, caches: { open: async () => cache, match: cache.match, keys: async () => [] },
    fetch: async (r, o) => { calls.push(o?.cache || 'normal'); return new Response(serve(o)); },
  });
  const get = async () => { let p; on.fetch({ request: new Request(URL_), respondWith: (x) => { p = x; } }); return (await p).text(); };
  return { get, store, calls, key: `${URL_}?h=${sha('nova')}` };
}

test('arquivo velho guardado com a impressão nova é trocado', async () => {
  const s = boot(() => 'nova');
  s.store.set(s.key, new Response('velha'));
  assert.equal(await s.get(), 'nova');
  assert.equal(await s.store.get(s.key).clone().text(), 'nova');
  await s.get();
  assert.equal(s.calls.length, 1, 'na segunda vez vem do aparelho');
});
test('servidor atrasado: pede de novo sem cache', async () => {
  const s = boot((o) => (o?.cache === 'reload' ? 'nova' : 'velha'));
  assert.equal(await s.get(), 'nova');
});
test('servidor só tem o velho: usa, mas não guarda', async () => {
  const s = boot(() => 'velha');
  assert.equal(await s.get(), 'velha');
  assert.equal(s.store.size, 0);
});
