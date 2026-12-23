import test from 'node:test';
import assert from 'node:assert/strict';
import { foeWeak, foeElement, WEAK } from '../src/combat/foeWeak.js';

const xande = (el) => ({ def: { element: 'conhecimento' }, findBuff: (t) => (t === 'curse' && el ? { element: el } : null) });
const near = (...els) => ({ pveMods: {}, pos: { x: 0, z: 0 }, world: { homeElement: 'morte', npcs: els.map((element, i) => ({ alive: true, pos: { x: i + 1, z: 0 }, cfg: { element } })) } });

test('fraqueza: fogo e a maldição de Energia batem mais na Morte; a de Sangue não', () => {
  assert.equal(foeWeak('morte', xande(), { kind: 'dot', fire: true }), WEAK.fire);
  assert.equal(foeWeak('morte', xande('energia'), { kind: 'melee' }), WEAK.curse);
  assert.equal(foeWeak('morte', xande('sangue'), { kind: 'melee' }), 1);
  assert.equal(foeWeak('sangue', xande(), { kind: 'dot', fire: true }), 1);
});

test('fraqueza: em Santo Berço a maldição mira a Morte, mesmo com um inimigo Físico (fora do ciclo) mais perto', () => {
  assert.equal(foeElement(near()), 'morte');
  assert.equal(foeElement(near('fisico')), 'morte');
  assert.equal(foeElement(near('fisico', 'sangue')), 'sangue');
});

test('fraqueza: os dois chefes da Caverna Central são de Morte', async () => {
  const { LODO_BEAST } = await import('../src/combat/lodoBeasts.js');
  for (const k of ['ferreiro', 'deusMorte']) assert.equal(LODO_BEAST[k].element, 'morte', k);
});
