import test from 'node:test';
import assert from 'node:assert/strict';
import { markStage } from '../src/pve/luzidio.js';
import { DuelRules, DUEL, DUEL_ACTIONS, SimboloAct } from '../src/pve/simbolo.js';
import { FARM } from '../src/pve/santoBercoFarmLayout.js';

const run = (press, max = 500) => {
  const R = new DuelRules();
  let n = 0;
  while (!R.result && n++ < max) press(R, n);
  return { R, n };
};

test('duelo com o Thiago: acertar tudo vence, não apertar nada perde', () => {
  const a = run((R) => R.step(0.1, { [R.want]: true }));
  assert.equal(a.R.result, 'win');
  assert.equal(a.n, DUEL.win / DUEL.hit);
  const b = run((R) => R.step(0.1, {}));
  assert.equal(b.R.result, 'lose');
});

test('duelo: o botão errado, ou vários de uma vez, conta como erro; o mesmo botão não vem duas vezes seguidas', () => {
  const R = new DuelRules();
  const wrong = DUEL_ACTIONS.find((x) => x !== R.want);
  assert.equal(R.step(0.01, { [wrong]: true }), 'miss');
  assert.equal(R.score, -DUEL.miss);
  assert.equal(R.step(0.01, Object.fromEntries(DUEL_ACTIONS.map((x) => [x, true]))), 'miss', 'apertar tudo não vale');
  const S = new DuelRules();
  for (let i = 0; i < 8; i++) { const w = S.want; S.step(0.01, { [w]: true }); assert.notEqual(S.want, w); }
  assert.ok(S.limit >= DUEL.min && S.limit < DUEL.time, 'o tempo encurta');
});

test('a Jennifer morta deixa as ondas mais fortes', () => {
  assert.ok(FARM.mourn.hp > 1 && FARM.mourn.dealt > 1);
  assert.equal(FARM.mourn.barks.length, 4); // três da Fazendeira e uma do Thiago
});

test('a marca: riscar, acinzentar, branco e a vista de volta, nessa ordem', () => {
  const seen = [];
  for (let s = 0; s < 12; s += 0.05) { const id = markStage(s).id; if (seen.at(-1) !== id) seen.push(id); }
  assert.deepEqual(seen, ['draw', 'gray', 'white', 'open', 'done']);
});

// v7.6.0: a voz pôs `who: 'player'` nas falas e apagou o número do jogador do cartão; o duelo quebrava ao escolher a si mesmo
test('a escolha de quem leva o Símbolo guarda o número do jogador que vai ao duelo', () => {
  const act = new SimboloAct({ coop: true, thiago: { rig: {} }, speakerOf: (who) => ({ who, name: who, color: '#fff', portrait: '' }) }, {});
  assert.deepEqual(act.options().map((o) => [o.id, o.who]), [['thiago', 0], ['p1', 0], ['p2', 1]]);
});
