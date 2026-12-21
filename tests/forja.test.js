import test from 'node:test';
import assert from 'node:assert/strict';
import { ForgeRules, FORJA, FORJA_ACTIONS } from '../src/pve/forja.js';

const run = (press, max = 500) => {
  const R = new ForgeRules();
  let n = 0;
  while (!R.result && n++ < max) press(R, n);
  return R;
};

test('forja do Ferreiro: acertar tudo esquenta o ferro; não apertar nada apaga o fogo', () => {
  const a = run((R) => R.step(0.1, { [R.want]: true }));
  assert.equal(a.result, 'win');
  assert.equal(a.hits, FORJA.heat);
  const b = run((R) => R.step(0.1, {}));
  assert.equal(b.result, 'lose');
  assert.equal(b.misses, FORJA.cool);
});

test('forja: botão errado ou vários juntos contam erro; o tempo encurta até o mínimo', () => {
  const R = new ForgeRules();
  const wrong = FORJA_ACTIONS.find((x) => x !== R.want);
  assert.equal(R.step(0.01, { [wrong]: true }), 'miss');
  assert.equal(R.step(0.01, Object.fromEntries(FORJA_ACTIONS.map((x) => [x, true]))), 'miss');
  const S = new ForgeRules();
  for (let i = 0; i < 30 && !S.result; i++) { const prev = S.want; S.step(0.01, { [S.want]: true }); if (!S.result) assert.notEqual(S.want, prev); }
  assert.ok(S.limit >= FORJA.min);
});
