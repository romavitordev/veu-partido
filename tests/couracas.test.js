// A ESCARLATA (Couraças): a ordem que o alvo cumpre, quando a CPU usa cada poder e o que a coroa deixa na cena
import test from 'node:test';
import assert from 'node:assert/strict';
import escarlata from '../src/characters/escarlata.js';
import { COURACAS_TYPES, coroaDeEspinhos, couracasCpuPrior, ordemPara } from '../src/combat/couracasPowers.js';
import { weaknessMult } from '../src/combat/forms.js';
import { teamColor } from '../src/config/teams.js';

const poder = (type) => escarlata.abilities.find((a) => a.type === type);
const alvo = (o = {}) => ({ state: 'idle', onGround: true, isGuarding: () => o.state === 'block', findBuff: () => null, ...o });
const f = { health: 1000, maxHealth: 1000 };

test('Obediência: na guarda baixa a guarda, de longe vem andando, de perto ajoelha', () => {
  const a = poder('obediencia');
  assert.equal(ordemPara(alvo({ state: 'block' }), 6, a), 'guarda');
  assert.equal(ordemPara(alvo(), a.longe + 1, a), 'vem');
  assert.equal(ordemPara(alvo(), a.longe - 1, a), 'joelhos');
  assert.ok(a.windup >= 0.6, 'a coroa precisa dar tempo de esquivar');
});

test('a CPU só usa cada poder onde ele pega', () => {
  const usa = (type, distance, opp = alvo(), threat = false) => couracasCpuPrior(poder(type), f, opp, { distance, threat });
  assert.equal(usa('saiaGaiola', 5), 0);
  assert.ok(usa('saiaGaiola', 1.5, alvo({ state: 'attack' })) > usa('saiaGaiola', 1.5));
  assert.ok(usa('obediencia', 3, alvo({ state: 'block' })) > usa('obediencia', 3));
  assert.equal(usa('obediencia', 7.5), 0);
  assert.equal(usa('transfusaoVital', 4, alvo({ findBuff: () => ({}) })), 0);
  assert.equal(usa('caminhoEspinhos', 1), 0);
  assert.ok(usa('caminhoEspinhos', 5) > 0);
});

test('todo poder próprio da ficha existe, o fogo dói mais e a equipe tem cor', () => {
  for (const t of Object.keys(COURACAS_TYPES)) assert.ok(poder(t), t);
  assert.ok(weaknessMult({ def: escarlata }, { def: {} }, { fire: true }) > 1);
  assert.match(teamColor(escarlata), /^#/);
});

test('a coroa sai da cena inteira', () => {
  const g = coroaDeEspinhos(1, { dentro: true });
  const pai = { filhos: 1, remove() { this.filhos = 0; } };
  g.parent = pai;
  g.userData.solta();
  assert.equal(pai.filhos, 0);
});
