// o LODO DO SANTO escorrendo pelo corpo do Ferreiro enquanto ele se cura (dono, 2026-12-24): fios grossos e pretos descem dos
// ombros ao chão, com uma poça e um anel roxo embaixo. Usado no chefe (pve/cavernaFights.js) e no lutador (abilities.js).
// É um ticker do mundo: acaba pelo tempo, por `stop()` (o lodo se solta e espirra) ou quando `on()` deixa de valer.
import * as THREE from 'three';

const TOP = 1.95;
export function mudCoat(world, at, time, on = () => true) {
  const root = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.075, 8, 6);
  const mat = new THREE.MeshStandardMaterial({ color: 0x0b0a10, emissive: 0x160b26, emissiveIntensity: 0.4, roughness: 0.22 });
  const drops = Array.from({ length: 54 }, (_, i) => {
    const m = new THREE.Mesh(geo, mat);
    root.add(m);
    return { m, a: i * 2.39996, k: (i * 0.7548) % 1, sp: 0.3 + ((i * 7) % 5) * 0.07, s: 0.65 + ((i * 3) % 4) * 0.22 };
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24).rotateX(-Math.PI / 2), mat);
  pool.position.y = 0.025;
  root.add(pool);
  world.scene.add(root);
  let t = 0;
  let ring = 0;
  let off = false;
  let end = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      if (!end && (off || t > time || !on())) end = t;
      const out = end ? Math.min(1, (t - end) / 0.4) : 0;
      root.position.copy(at());
      const grow = Math.min(1, t * 4) * (1 - out);
      pool.scale.setScalar(Math.max(0.001, Math.min(1, t / (time * 0.6)) * (1 - out)));
      for (const d of drops) {
        d.k = (d.k + dt * d.sp * (1 + out * 4)) % 1;
        const y = TOP * (1 - d.k);
        const r = 0.16 + 0.2 * Math.min(1, (TOP - y) / 0.35) + (off ? out * 0.9 : 0); // da cabeça para os ombros, e reto até o chão
        d.m.position.set(Math.cos(d.a) * r, y, Math.sin(d.a) * r);
        d.m.scale.set(d.s, d.s * 2.6, d.s).multiplyScalar(grow);
      }
      ring -= dt;
      if (!end && ring <= 0) {
        ring = 0.8;
        world.fx.ring(at().clone().setY(at().y + 0.06), { color: 0x8a5cff, radius: 1.6, life: 0.8, opacity: 0.55 });
      }
      return out >= 1;
    },
    dispose() { world.scene.remove(root); geo.dispose(); pool.geometry.dispose(); mat.dispose(); },
  });
  return { stop() { off = true; } };
}
