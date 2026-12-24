import test from 'node:test';
import assert from 'node:assert/strict';
import { PullRules, HORTA_SPOTS, plantCount } from '../src/pve/hortas.js';

const run = (f, sec = 20) => { const R = new PullRules(); let i = 0; while (!['saiu', 'largou'].includes(R.phase) && i < sec * 60) { R.step(1 / 60, f(R, i)); i++; } return [R.phase, i / 60, R]; };

test('segurar andando para trás afrouxa a raiz; apertar rápido arranca', () => {
  const [phase, t] = run((R, i) => (R.phase === 'puxar' ? { hold: true, back: 1 } : { tap: i % 10 === 0 }));
  assert.equal(phase, 'saiu');
  assert.ok(t > 2 && t < 4.5, `${t} s`);
});

test('só segurar não basta, soltar larga a planta e devagar demais não arranca', () => {
  const [p1, , R1] = run(() => ({ hold: true, back: 0 }));
  assert.equal(p1, 'puxar'); assert.equal(R1.k, 0);
  assert.equal(run(() => ({}))[0], 'largou');
  assert.notEqual(run((R, i) => (R.phase === 'puxar' ? { hold: true, back: 1 } : { tap: i % 110 === 0 }))[0], 'saiu');
});

test('toda dificuldade passa pelas três hortas', () => {
  for (const d of ['easy', 'normal', 'hard', 'superhard', 'annihilation']) {
    const n = plantCount(d);
    assert.ok(n <= HORTA_SPOTS.length);
    assert.equal(new Set(HORTA_SPOTS.slice(0, n).map((q) => q.kind)).size, 3);
  }
});
