import * as THREE from 'three';
import { Timeline, yawTo, distXZ } from '../core/util.js';
import { applyHit } from './damage.js';
import { arpao, gaiola } from '../models/transtornadosProps.js';

// OS TRANSTORNADOS (Hexatombe): o que não cabia nos golpes prontos.
//  - PASSARINHO NA GAIOLA (Giovanni; PROPOSTA em cima da gaiola que ele usa na cabeça): marca o chão embaixo do alvo e a
//    gaiola dourada cai: quem não saiu do círculo fica preso.
//  - o ARPÃO e a REDE do Tarrafa no ar (projectiles.js → VISUALS).
export function gaiolaCai(world, at, { hold = 1.4, r = 0.85, h = 2.5 } = {}) {
  const g = gaiola(r, h);
  g.position.set(at.x, 6, at.z);
  world.scene.add(g);
  let t = 0;
  let caiu = false;
  const stop = () => { g.removeFromParent(); g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); };
  const step = (dt) => {
    t += dt;
    const k = Math.min(1, t / 0.16);
    g.position.y = (at.y ?? 0) + 6 * (1 - k * k);
    if (k === 1 && !caiu) {
      caiu = true;
      world.audio.play('chainPull', { volume: 0.7, pitch: 0.7 });
      world.audio.play('land', { volume: 0.9, pitch: 0.8 });
      world.fx.burst(new THREE.Vector3(at.x, 0.2, at.z), { count: 22, color: 0x8a7a66, kind: 'smoke', speed: 3, up: 0.6, life: 0.5, size: 0.7, grow: 1 });
    }
    if (t > hold) { const q = (t - hold) / 0.35; g.scale.set(1, Math.max(0.01, 1 - q), 1); g.rotation.y += dt * 5; return q >= 1; }
    return false;
  };
  return { obj: g, step, stop };
}

export const TRANSTORNADOS_TYPES = {
  gaiolaDourada: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('ALVO LONGE DEMAIS'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('point', { restart: true, duration: a.delay + 0.25 });
      world.audio.play('chainThrow', { volume: 0.6, pitch: 0.8 });
      const at = new THREE.Vector3(opp.pos.x, 0, opp.pos.z);
      const mark = at.clone().setY(0.06);
      world.fx.ring(mark, { color: a.color, radius: a.radius, life: a.delay, inner: 0.86 });
      tl.add(a.delay * 0.5, () => world.fx.ring(mark, { color: a.color, radius: a.radius * 0.8, life: a.delay * 0.5, inner: 0.8 }));
      tl.add(a.delay, () => {
        const c = gaiolaCai(world, at, { hold: a.hold + 0.1, r: a.radius });
        world.addTicker({ update: (dt) => c.step(dt), dispose: () => c.stop() });
      });
      tl.add(a.delay + 0.15, () => {
        if (opp.state === 'ko' || opp.isInvulnerable() || opp.pos.y > 1.4 || Math.hypot(opp.pos.x - at.x, opp.pos.z - at.z) > a.radius + opp.radius * 0.5) return;
        const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: 0, hitstun: 0.3, reaction: false, color: a.color, sound: 'chainPull', element: a.element });
        if (typeof res === 'number' && opp.state !== 'ko') { opp.stun(a.hold, 'stagger', { bind: true }); opp.vel.set(0, 0, 0); opp.pos.x = at.x; opp.pos.z = at.z; opp.notify(a.label, true); }
      });
      tl.end(a.delay + 0.3);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};

// a tarrafa aberta no ar: os fios em leque, a borda com os chumbos
export function redeAberta(r = 0.75) {
  const g = new THREE.Group();
  const P = [];
  const at = (i, k) => { const a = i / 14 * Math.PI * 2; const q = k / 5; return [Math.cos(a) * r * q, Math.sin(a) * r * q, -0.35 * q * q]; };
  for (let i = 0; i < 14; i++) for (let k = 0; k < 5; k++) P.push(...at(i, k), ...at(i, k + 1), ...at(i, k + 1), ...at((i + 1) % 14, k + 1), ...at(i, k + 1), ...at((i + 1) % 14, k));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xcdbb94 })));
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.5 });
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mat); b.position.set(...at(i, 5)); g.add(b); }
  return g;
}

export const TRANSTORNADOS_VISUALS = {
  arpao() {
    const g = new THREE.Group();
    const h = arpao();
    h.rotation.x = -Math.PI / 2; // a ponta (−Y) vira para a frente (+z)
    h.position.z = -0.9;
    g.add(h);
    return g;
  },
  rede() {
    const g = new THREE.Group();
    const n = redeAberta();
    g.add(n);
    g.userData.spin = n;
    return g;
  },
};
