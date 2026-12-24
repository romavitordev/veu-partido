// AS CASAS DA VILA AO MESMO TEMPO (dono, 2026-12-23: "Quando um player entra numa sala ou uma casa … não deve levar todos os
// players"). Os interiores (pve/vilaInteriors.js) já ficam longe do mapa da vila (z ≈ 400); em vez de TROCAR o cenário do
// mundo, eles nascem junto e a mesma arena responde pelos dois lugares: colisão, chão, raio e câmera perguntam ONDE está o
// corpo (`annexAt`). Na hora de desenhar, só aparece o lugar em que a câmera está — cada tela com o seu céu e a sua névoa.
import { INTERIORS, createInterior } from './vilaInteriors.js';
import { accelerate } from '../render/bvh.js';

const near = (R, x, z) => Math.abs(x - R.origin.x) < R.w / 2 + 3 && Math.abs(z - R.origin.z) < R.d / 2 + 3;
// em qual casa cai este ponto ('vila' = lá fora)
export function placeAt(x, z) {
  for (const id in INTERIORS) if (near(INTERIORS[id], x, z)) return id;
  return 'vila';
}

export class Casas {
  constructor(world) {
    this.w = world;
    const A = this.arena = world.arena;
    this.sky = { vila: { group: A.group, bg: world.scene.background, fog: world.scene.fog } };
    this.rooms = {};
    for (const id in INTERIORS) {
      const R = this.rooms[id] = createInterior(id);
      R.build(world.scene);
      accelerate(R.group);
      R.group.visible = false;
      this.sky[id] = { group: R.group, bg: world.scene.background, fog: world.scene.fog };
    }
    this.shown = null;
    this.show({ x: 0, z: 0 });
    this.attach(A);
  }

  attach(A) {
    const at = (x, z) => this.rooms[placeAt(x, z)] || null;
    const T = A.terrain;
    this.saved = { terrain: T, blocksPoint: A.blocksPoint, clampCamera: A.clampCamera, update: A.update };
    A.annexAt = at;
    if (T) {
      A.terrain = Object.create(T, Object.getOwnPropertyDescriptors({
        heightAt: (x, z) => (at(x, z) ? 0 : T.heightAt(x, z)),
        groundAt: (x, z, y) => (at(x, z) ? 0 : T.groundAt(x, z, y)),
        resolve: (p, r) => { if (!at(p.x, p.z)) T.resolve(p, r); },
        blocks: (p, r) => !at(p.x, p.z) && T.blocks(p, r),
        ledge: (p, dx, dz, o) => (at(p.x, p.z) ? null : T.ledge(p, dx, dz, o)),
      }));
    }
    A.blocksPoint = (p, r = 0) => { const R = at(p.x, p.z); return R ? R.blocksPoint(p, r) : this.saved.blocksPoint.call(A, p, r); };
    A.clampCamera = (p, f) => { const R = at(p.x, p.z); if (R) R.clampCamera(p); else this.saved.clampCamera?.call(A, p, f); };
    A.update = (dt, ...a) => { this.saved.update.call(A, dt, ...a); for (const id in this.rooms) this.rooms[id].update(dt); };
  }

  // o cenário em volta desta câmera (chamado antes de cada desenho)
  show(at) {
    const id = placeAt(at.x, at.z);
    if (id === this.shown) return;
    this.shown = id;
    for (const k in this.sky) this.sky[k].group.visible = k === id;
    this.w.scene.background = this.sky[id].bg;
    this.w.scene.fog = this.sky[id].fog;
  }

  takeDish(k) { this.rooms.taverna.takeDish?.(k); }

  dispose() {
    this.show({ x: 0, z: 0 });
    for (const id in this.rooms) this.rooms[id].dispose(this.w.scene);
    delete this.arena.annexAt;
    Object.assign(this.arena, this.saved);
  }
}
