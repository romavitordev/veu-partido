// v7.1.0 saiu com o Porteiro mudo: o Dungeon.interact só conversa com quem tem isTalker
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MinasAct } from '../src/pve/minas.js';

test('Minas: depois do Minerador, o Porteiro aceita o botão de conversar', () => {
  const act = Object.create(MinasAct.prototype);
  Object.assign(act, {
    guide: { pos: new THREE.Vector3(66, 0, -360) },
    A: { crystals: [], blocksPoint: () => false },
    d: { disposed: false, player: { pos: new THREE.Vector3(66, 0, -358) }, bark() {}, waveObjective() {} },
    showPorteiro() {}, say() {}, callout() {}, tasks: null,
  });
  act.porteiroComes();
  assert.equal(act.porteiroT?.isTalker, true);
  assert.equal(act.porteiroT.host, act);
});
