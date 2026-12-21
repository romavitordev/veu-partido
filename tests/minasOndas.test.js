import test from 'node:test';
import assert from 'node:assert/strict';
import { caveWaves, CAVE_WAVES, PACKS, FLOOR_CRYSTALS, CAVE_RAGE, enrage } from '../src/pve/minas.js';
import { LODO_BEAST } from '../src/combat/lodoBeasts.js';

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

// dono, 2026-12-18: "as criaturas da caverna devem ser mais agressivas, não se trata de quantidade e sim dificuldade"
test('Minas: a agressividade sobe a cada dificuldade e não mexe nos números dos outros', () => {
  const list = ['easy', 'normal', 'hard', 'superhard', 'annihilation'].map((d) => CAVE_RAGE[d]);
  for (let i = 1; i < list.length; i++) {
    for (const k of ['dmg', 'speed', 'chain', 'pct']) assert.ok(list[i][k] > list[i - 1][k], k);
    for (const k of ['cd', 'windup', 'every']) assert.ok(list[i][k] < list[i - 1][k], k);
  }
  const attacks = LODO_BEAST.toupeira.attacks;
  const mob = () => ({ cfg: { speed: 5, attacks }, cds: {}, endAttack() {} });
  const before = JSON.stringify(attacks);
  const a = enrage(mob(), CAVE_RAGE.normal).cfg.attacks.burrow;
  const b = enrage(mob(), CAVE_RAGE.annihilation).cfg.attacks.burrow;
  assert.ok(b.damage > a.damage && b.cd < a.cd && b.windup < a.windup);
  assert.ok(b.hits[0] > b.windup && b.hits[0] < b.windup + b.active, 'o golpe cai dentro do bote');
  assert.equal(JSON.stringify(attacks), before);
});
