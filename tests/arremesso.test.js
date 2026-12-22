import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

// a pedra do Campo mirada num mob sem chestPos (dono, 2026-12-22: "a pedra se multiplica no ar") e o dano nos mobs
const { Projectiles: System } = await import('../src/combat/projectiles.js');

function setup() {
  const hits = [];
  const npc = { alive: true, pos: new THREE.Vector3(0, 0, 6), radius: 0.5, owner: null, hitTest(p, r) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < r + 0.5 && p.y < 2.2; }, hitBy: (o, d) => hits.push(d) };
  const noop = () => {};
  const w = { scene: new THREE.Scene(), npcs: [npc], zones: [], fighters: [], time: 0, arena: { blocksPoint: () => false }, opponentOf: () => null, inZone: () => false,
    fx: new Proxy({}, { get: () => noop }), audio: { play: noop }, cameraRig: { shake: noop } };
  return { w, npc, hits, sys: new System(w), owner: { pos: new THREE.Vector3(), buffs: [], def: {}, anim: null } };
}

test('arremesso em arco: mira num mob sem chestPos sem deixar pedra órfã, e acerta', () => {
  const { w, npc, hits, sys, owner } = setup();
  const model = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  sys.spawn(owner, { visual: 'mapProp', color: 0, speed: 16, range: 17, radius: 0.45, gravity: 16, damage: 62, lobTarget: npc, model }, new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(0, 0, 1));
  assert.equal(sys.list.length, 1);
  for (let i = 0; i < 120 && sys.list.length; i++) sys.update(1 / 60);
  assert.equal(sys.list.length, 0);
  assert.equal(w.scene.children.length, 0);
  assert.equal(hits.length, 1);
});
