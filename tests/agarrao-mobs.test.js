// O bicho que se ENROLA em alguém (cobras, Labra) solta e volta a atacar: com um campo só para "segurando" e "parado numa
// cena", ele congelava no chão para sempre depois do primeiro agarrão (dono, 2026-12-22)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { InkSnake } from '../src/combat/beasts.js';

class Cobra extends InkSnake {
  buildModel() {
    this.kind = 'cobra';
    this.dragTick = undefined; // sem o dano por segundo (precisaria de um lutador inteiro)
    const segs = Array.from({ length: 6 }, () => new THREE.Object3D());
    return { root: new THREE.Group(), joints: { segs, body: new THREE.Object3D() } };
  }
}
const noop = () => {};
function scene() {
  const world = { scene: new THREE.Scene(), npcs: [], cinematic: null, arena: { colliders: [], boxes: [], radius: 50 }, audio: { play: noop }, fx: new Proxy({}, { get: () => noop }) };
  const prey = {
    pos: new THREE.Vector3(0, 0, 5), vel: new THREE.Vector3(), radius: 0.4, state: 'idle', stateTime: 0, isPrey: false, input: null,
    setState(s) { this.state = s; this.stateTime = 0; }, isInvulnerable: () => true, chestPos: () => new THREE.Vector3(0, 1, 5), notify: noop,
  };
  const owner = { yaw: 0, pos: new THREE.Vector3(0, 0, -20), state: 'idle', notify: noop, opponent: prey };
  return { z: new Cobra(owner, world, new THREE.Vector3(0, 0, 0), { duration: Infinity }), prey };
}
const step = (z, prey, s) => { for (let t = 0; t < s; t += 1 / 60) { prey.stateTime += 1 / 60; if (prey.state === 'grabbed' && prey.stateTime > 1.2) prey.setState('idle'); z.update(1 / 60); } };

test('a cobra que se enrolou em alguém solta e volta a caçar', () => {
  const { z, prey } = scene();
  step(z, prey, 1);
  z.atk = { name: 'strike', ...z.cfg.attacks.strike, done: [], swung: [] };
  z.grab(prey);
  assert.equal(z.state, 'drag');
  step(z, prey, 2);
  assert.equal(z.held, null);
  prey.pos.set(0, 0, 20);
  const before = z.pos.clone();
  step(z, prey, 1.5);
  assert.ok(z.pos.distanceTo(before) > 2, 'continua andando atrás do alvo');
});

test('parada numa cena (frozen) ela não anda, e volta quando a cena acaba', () => {
  const { z, prey } = scene();
  step(z, prey, 1);
  prey.pos.set(0, 0, 20);
  z.frozen = true;
  const before = z.pos.clone();
  step(z, prey, 1);
  assert.equal(z.pos.distanceTo(before), 0);
  z.frozen = false;
  step(z, prey, 1);
  assert.ok(z.pos.distanceTo(before) > 2);
});
