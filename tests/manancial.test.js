import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { FARM } from '../src/pve/santoBercoFarmLayout.js';
import { SANTO_BERCO_CAMPO_SURFACES as S, SANTO_BERCO_CAMPO_NOITE as N, campoHeight } from '../src/arena/santoBercoCampo.js';
import { CELLS, RECTS, STAGES, PACKS, TENT, HALL, PAST, SANTO, HEART, BAG, CAVERNA, pathField } from '../src/pve/caverna.js';

const X = FARM.chase;
const solid = S.filter((s) => (s.top ?? 1) - (s.bottom ?? 0) > 0.5 && (s.bottom ?? 0) < 1.8);
// a distância até a construção mais perto (com o giro dela: o Hotel é girado e a primeira rota passava por dentro)
function gap(x, z) {
  let d = Infinity;
  for (const s of solid) {
    const c = Math.cos(s.rot || 0), n = Math.sin(s.rot || 0), dx = x - s.cx, dz = z - s.cz;
    d = Math.min(d, Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - s.hw), Math.max(0, Math.abs(dx * n + dz * c) - s.hd)));
  }
  for (const c of N.colliders || []) d = Math.min(d, Math.hypot(x - c.x, z - c.z) - c.r);
  return d;
}

test('Manancial: o caminho da fuga está livre do celeiro à árvore oca', () => {
  for (let i = 1; i < X.route.length; i++) {
    const [a, b] = X.route[i - 1], [c, d] = X.route[i], L = Math.hypot(c - a, d - b);
    for (let k = 0; k <= L; k += 0.25) {
      const x = a + ((c - a) * k) / L, z = b + ((d - b) * k) / L;
      assert.ok(gap(x, z) > 1.8, `trecho ${i}: ${gap(x, z).toFixed(2)} m em ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(campoHeight(x, z) < 0.6, 'chão quase plano');
      if (i > 1) assert.ok(Math.hypot(x - FARM.cow.x, z - FARM.cow.z) > FARM.cow.radius + 0.5, 'não passa por cima da Jennifer');
    }
  }
});

test('Manancial: a árvore, a boca do oco e o lugar da luta cabem no Bosque', () => {
  assert.ok(gap(X.tree.x, X.tree.z) > X.tree.r + 0.8);
  assert.ok(gap(...X.stand) > 2);
  assert.ok(Math.hypot(X.den[0] - X.tree.x, X.den[1] - X.tree.z) < X.tree.r, 'ele se esconde dentro do oco');
  assert.ok(Math.hypot(X.stand[0] - X.tree.x, X.stand[1] - X.tree.z) > X.tree.r + 0.6, 'a luta começa fora dela');
  const [x, z] = X.route.at(-1);
  assert.ok(Math.hypot(x - X.den[0], z - X.den[1]) < 6);
});

test('Manancial: dá para seguir, não para alcançar, e as emboscadas caem em chão livre', () => {
  assert.ok(X.speed.far < X.speed.run && X.speed.run < 7.5 && X.speed.close > 7.5);
  assert.ok(X.resume < X.wait && X.close < X.far && X.far < X.wait);
  for (const a of X.ambush) { assert.ok(X.route[a.leg]); assert.ok(gap(...a.at) > 1); }
  assert.ok(X.wound < 0.5);
});

test('Caverna Central: os corredores se ligam, das celas ao coração', () => {
  assert.equal(CELLS.length, 6);
  assert.deepEqual([STAGES[0], STAGES.at(-1)], ['celas', 'fim']);
  assert.equal(TENT.length, 4);
  for (const d of ['easy', 'normal', 'hard', 'superhard', 'annihilation']) assert.equal(PACKS[d].length, PACKS.normal.length);
  // com a raiz no lugar dá para chegar à mochila e às celas, mas não ao coração
  const shut = pathField([...RECTS, HALL], CAVERNA.start);
  assert.ok(Number.isFinite(shut.length(BAG.x, BAG.z)), 'a mochila é alcançável');
  for (const c of CELLS) assert.ok(Number.isFinite(shut.length(c.s * 1.8, c.z)), `cela ${c.id}`);
  assert.equal(shut.length(HEART.x, HEART.z), Infinity, 'a raiz fecha o caminho');
  // sem ela, o coração e os quatro tentáculos se ligam à saída
  const open = pathField([...RECTS, HALL, PAST, ...SANTO, [-2.5, 2.5, -21, -17]], CAVERNA.start);
  for (const [x, z] of [[HEART.x, HEART.z + 5], ...TENT]) assert.ok(Number.isFinite(open.length(x, z)), `${x}, ${z}`);
});

test('Santo Berço: todo texto dos dois atos existe nos 13 idiomas', async () => {
  const pt = (await import('../src/i18n/locales/pt-BR.js')).default;
  const known = new Set(Object.values(pt));
  for (const f of ['manancial', 'caverna', 'cavernaFights', 'cavernaGolpes']) {
    const src = readFileSync(new URL(`../src/pve/${f}.js`, import.meta.url), 'utf8').replace(/(^|[\s;,{])\/\/ .*$/gm, '$1');
    for (const m of src.matchAll(/(?:text: |tb\(|callout\(|hint\()'((?:[^'\\]|\\.)*)'/g)) assert.ok(known.has(m[1].replace(/\\'/g, "'")), `${f}: "${m[1]}" sem chave`);
  }
  const keys = Object.keys(pt).filter((k) => /^sb3\.g|santo_berco_(caverna|cela)/.test(k));
  assert.ok(keys.length > 130);
  for (const l of readdirSync(new URL('../src/i18n/locales/', import.meta.url))) {
    const L = (await import(`../src/i18n/locales/${l}`)).default;
    for (const k of keys) assert.ok(L[k], `${l}: falta ${k}`);
  }
});
