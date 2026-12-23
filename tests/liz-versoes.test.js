import test from 'node:test';
import assert from 'node:assert/strict';
import liz from '../src/characters/liz.js';
import ini from '../src/characters/liz_iniciacao.js';
import des from '../src/characters/liz_desconjuracao.js';
import { collectEvidence } from '../src/combat/lizPowers.js';
import { introLines, victoryLines } from '../src/config/dialogues.js';
import { ROSTER } from '../src/characters/index.js';

test('cada Liz tem o próprio kit: nenhum golpe, poder ou especial repetido', () => {
  const names = (d) => [d.ranged.name, d.special.name, d.awakening.name, d.melee.name, ...d.abilities.map((a) => a.name)];
  const all = [liz, ini, des].flatMap(names).filter((n) => n !== 'Linguagem Corporal'); // a perícia do cânone vale para as duas
  assert.equal(new Set(all).size, all.length);
  assert.equal(new Set([liz, ini, des].map((d) => d.special.type)).size, 3);
});

test('Análise de Pistas: só jeitos diferentes de acertar contam, e três resolvem o caso', () => {
  const buffs = [];
  const f = { def: ini, vestigios: null, notify() {}, yaw: 0 };
  const v = { state: 'idle', findBuff: (t) => buffs.find((b) => b.type === t), addBuff: (b) => buffs.push(b), chestPos: () => ({}) };
  const world = { cinematic: true, audio: { play() {} }, fx: { ring() {} } };
  for (const k of ['melee', 'melee', 'melee', 'ranged']) collectEvidence(world, f, v, k);
  assert.equal(buffs.length, 0);
  collectEvidence(world, f, v, 'photo');
  assert.equal(buffs.length, 1);
  assert.ok(buffs[0].takenMult > 1);
  assert.equal(f.vestigios.size, 0);
  // com o caso resolvido ativo, não junta outro por cima
  collectEvidence(world, f, v, 'melee');
  assert.equal(f.vestigios.size, 0);
});

test('a Liz de Iniciação não fala das foices nem dos vinte e dois anos; toda versão tem fala contra todos', () => {
  for (const { id } of ROSTER) {
    for (const me of ['liz_iniciacao', 'liz_desconjuracao']) {
      if (id === me) continue;
      assert.ok(victoryLines(me, id).length && victoryLines(id, me).length, `${me} x ${id}`);
      assert.ok(introLines(me, id).length === 2);
    }
    const said = [...victoryLines('liz_iniciacao', id), ...victoryLines(id, 'liz_iniciacao')].join(' ');
    if (!/^liz/.test(id)) assert.doesNotMatch(said, /foice|vinte e dois/i, id);
  }
});
