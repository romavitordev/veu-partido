import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { escolherAlvo, alvoDoInvocado } from '../src/combat/alvos.js';

const dono = { x: 0, z: 0 };
const c = (id, x, z, o = {}) => ({ id, x, z, vida: 1, ...o });
// cada invocado escolhe em ordem, vendo onde os outros estão (como no jogo)
function divide(cands, n = 3) {
  const em = [];
  for (let i = 0; i < n; i++) em.push(escolherAlvo({ eu: { x: i, z: 0 }, dono, cands, aliados: [...em] }));
  return em;
}
const cinco = [c('a', 6, 0), c('b', 0, 7), c('c', -7, 0), c('d', 0, -8), c('e', 8, 3)];

test('3 invocados e 5 criaturas: 3 alvos diferentes', () => {
  assert.equal(new Set(divide(cinco)).size, 3);
});

test('chefe sozinho: todos nele', () => {
  assert.deepEqual(divide([c('chefe', 8, 0, { chefe: true })]), ['chefe', 'chefe', 'chefe']);
});

test('chefe e criaturas: a maioria nas criaturas e um no chefe', () => {
  const em = divide([c('chefe', 9, 0, { chefe: true }), ...cinco]);
  assert.equal(em.filter((a) => a === 'chefe').length, 1);
});

test('dono cercado: ajuda quem está em volta dele', () => {
  const em = divide([c('chefe', 12, 0, { chefe: true }), c('x', 2, 0), c('y', -2, 0), c('z', 0, 2)]);
  assert.ok(!em.includes('chefe'));
});

test('empate: a mesma escolha sempre (a primeira da lista)', () => {
  const iguais = [c('p', 5, 0), c('q', -5, 0)];
  for (let i = 0; i < 20; i++) assert.equal(escolherAlvo({ eu: dono, dono, cands: iguais }), 'p');
});

test('trava: não troca à toa; longe do dono, volta', () => {
  assert.equal(escolherAlvo({ eu: dono, dono, cands: cinco, atual: 'd', preso: true }), 'd');
  assert.equal(escolherAlvo({ eu: { x: 30, z: 0 }, dono, cands: cinco }), null);
  assert.equal(escolherAlvo({ eu: dono, dono, cands: [c('longe', 25, 0)] }), null);
});

test('no mundo: alvo morto troca no mesmo passo; no 1 contra 1 nada muda', () => {
  const V = (x, z) => new THREE.Vector3(x, 0, z);
  const heroi = { pos: V(0, 0), state: 'idle' };
  const chefe = { pos: V(4, 0), lurking: true, visible: true, isInvulnerable: () => false };
  heroi.opponent = chefe;
  const world = { fighters: [heroi, chefe], npcs: [], specialStandIn: () => {} };
  const bicho = (x) => ({ pos: V(x, 0), owner: chefe, alive: true, hp: 10, maxHp: 10, radius: 0.5, height: 2, hitBy(q, d) { this.hp -= d; } });
  const eu = { world, owner: heroi, pos: V(1, 0), alive: true };
  const um = bicho(3), dois = bicho(6);
  world.npcs.push(um, dois, eu);
  const t = alvoDoInvocado(eu, 1 / 60);
  assert.equal(t.npc, um);
  t.hurt(4, eu);
  assert.equal(um.hp, 6);
  um.alive = false;
  assert.equal(alvoDoInvocado(eu, 1 / 60).npc, dois);
  delete world.specialStandIn;
  assert.equal(alvoDoInvocado(eu, 1 / 60), chefe);
});
