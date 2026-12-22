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

test('forja no coop: cada botão é de um jogador, nunca 3 seguidos do mesmo, e os dois aparecem', async () => {
  const { ForgeRules } = await import('../src/pve/forja.js');
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const R = new ForgeRules(rand, 2);
  const seen = [R.who];
  for (let i = 0; i < 40; i++) { R.next(); seen.push(R.who); }
  assert.ok(seen.includes(0) && seen.includes(1));
  for (let i = 2; i < seen.length; i++) assert.ok(!(seen[i] === seen[i - 1] && seen[i] === seen[i - 2]), 'três seguidos do mesmo');
  const solo = new ForgeRules(rand);
  for (let i = 0; i < 10; i++) { solo.next(); assert.equal(solo.who, 0); }
});
