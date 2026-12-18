import test from 'node:test';
import assert from 'node:assert/strict';
import { caveWaves, CAVE_WAVES, PACKS, FLOOR_CRYSTALS } from '../src/pve/minas.js';

const total = (d, n = 1) => Object.keys(PACKS).flatMap((z) => caveWaves(z, d, n)).reduce((s, w) => s + w.foes.length, 0);

test('Minas: cada dificuldade traz mais criaturas que a de baixo, e o coop mais que sozinho', () => {
  const list = ['easy', 'normal', 'hard', 'superhard', 'annihilation'].map((d) => total(d));
  for (let i = 1; i < list.length; i++) assert.ok(list[i] > list[i - 1], list.join(' '));
  assert.ok(total('normal', 2) > total('normal'));
});

test('Minas: a última onda da vermelha é a Labra e a da azul o Succ; nunca mais de 9 de uma vez', () => {
  for (const d of Object.keys(CAVE_WAVES)) for (const z of Object.keys(PACKS)) for (const n of [1, 2]) {
    const W = caveWaves(z, d, n);
    assert.equal(W.length, CAVE_WAVES[d].waves);
    assert.ok(W.every((w) => w.foes.length > 0 && w.foes.length <= 9));
    if (PACKS[z].end) assert.equal(W.at(-1).foes[0][0], z === 'azul' ? 'succ' : 'labra');
    for (const w of W) assert.equal(new Set(w.foes.map((f) => `${f[1]},${f[2]}`)).size, w.foes.length, 'dois no mesmo ponto');
  }
});

test('Minas: nenhuma criatura nasce dentro de um cristal grande', () => {
  for (const [z, P] of Object.entries(PACKS)) for (const [x, y] of P.at) for (const [cx, cy, s] of FLOOR_CRYSTALS[z]) {
    assert.ok(Math.hypot(x - cx, y - cy) > s + 0.8, `${z} ${x},${y} no cristal ${cx},${cy}`);
  }
});
