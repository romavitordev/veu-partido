import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../src/characters/index.js';
import { COMBO_CHALLENGES } from '../src/config/comboChallenges.js';
import { ComboTracker, challengesOf } from '../src/game/comboChallenge.js';

// lutador de mentira: só o que o tracker observa
function luta(steps) {
  const f = {
    cooldowns: {}, state: 'idle', upStrike: () => ({ name: 'Sobe' }), downStrike: () => ({ name: 'Desce' }),
    startStrike() {}, tryRanged() { f.state = 'ranged'; }, trySpecial() { f.state = 'special'; }, useAbility(a) { f.cooldowns[a.id] = 5; },
  };
  const v = { comboHits: 0, comboDamage: 0 }, world = {}, eventos = [];
  const T = new ComboTracker({ fighters: [f, v], world }, (e) => eventos.push(e));
  T.set(steps);
  const acerta = (o = {}) => { v.comboHits++; v.comboDamage += 10; world.onHit(f, v, 10, o); };
  const golpe = (o = { index: 0 }, s = { name: 'Soco' }) => { f.startStrike(s, o); acerta({ strike: s }); };
  const cai = () => { v.comboHits = 0; v.comboDamage = 0; T.update(); };
  return { f, v, T, world, eventos, acerta, golpe, cai };
}

test('a sequência inteira sem o combo cair completa o desafio', () => {
  const L = luta(['s', 's', 'u', 'a:tiro', 'x']);
  L.golpe(); L.golpe({ index: 1 }); L.golpe({ branch: true }, { name: 'Sobe' });
  L.f.useAbility({ id: 'tiro' }); L.acerta({ kind: 'ability', ability: 'tiro' });
  assert.equal(L.T.done, false);
  L.f.trySpecial(); L.acerta({ kind: 'special' });
  assert.ok(L.T.done);
  assert.deepEqual(L.eventos, ['step', 'step', 'step', 'step', 'done']);
  assert.equal(L.T.hits, 5); assert.equal(L.T.damage, 50);
});

test('golpe que acerta duas vezes vale um passo; sangramento e golpe defendido não valem nenhum', () => {
  const L = luta(['s', 's', 's']);
  L.golpe(); L.acerta({ strike: { name: 'Soco' } });
  assert.equal(L.T.i, 1);
  L.world.onHit(L.f, L.v, 5, { kind: 'bleed' }); // não muda a conta de acertos
  L.f.startStrike({ name: 'Soco' }, { index: 1 }); L.world.onHit(L.f, L.v, 0, { blocked: true });
  assert.equal(L.T.i, 1);
});

test('o combo caiu: volta ao começo e dá para tentar de novo', () => {
  const L = luta(['s', 's']);
  L.golpe(); L.cai();
  assert.deepEqual(L.eventos, ['step', 'drop']);
  L.golpe(); L.golpe({ index: 1 });
  assert.ok(L.T.done);
});

test('golpe fora da ordem só libera outra tentativa depois que o combo cai', () => {
  const L = luta(['s', 'u']);
  L.golpe(); L.golpe({ branch: true }, { name: 'Desce' });
  assert.deepEqual(L.eventos, ['step', 'wrong']);
  L.golpe(); L.golpe({ branch: true }, { name: 'Sobe' });
  assert.equal(L.T.done, false);
  L.cai(); L.golpe(); L.golpe({ branch: true }, { name: 'Sobe' });
  assert.ok(L.T.done);
});

test('cada desafio gravado usa só golpes que o personagem tem (mudou um kit? npm run desafios -- <id>)', () => {
  for (const c of ROSTER) {
    const list = challengesOf(c.id);
    if (c.id === 'deus_morte') { assert.equal(list.length, 0); continue; } // nenhum golpe dele emenda no outro
    assert.ok(list.length >= 1, `${c.id} sem desafio: npm run desafios -- ${c.id}`);
    for (const tok of list.flat()) {
      const ok = tok.startsWith('a:') ? c.abilities.some((a) => 'a:' + a.id === tok) : tok === 'r' ? !!c.ranged : tok === 'x' ? !!c.special : 'sudn'.includes(tok);
      assert.ok(ok, `${c.id}: ${tok}`);
    }
  }
  for (const id of Object.keys(COMBO_CHALLENGES)) assert.ok(ROSTER.some((c) => c.id === id), id);
});
