import * as THREE from 'three';
import { gancho } from '../models/aaronProps.js';

// O CABO DE AÇO do gancho do Aaron: uma linha fina e escura entre dois pontos que se movem, com o gancho na ponta de cima (`garra`).
// Cilindro de verdade, não linha de 1 px: aparece no chão claro e no escuro.
const UP = new THREE.Vector3(0, 1, 0);
export function cabo(world, de, ate, { r = 0.013, color = 0x23262a, garra = true } = {}) {
  const g = new THREE.Group();
  const fio = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6, 1), new THREE.MeshBasicMaterial({ color }));
  fio.frustumCulled = false;
  g.add(fio);
  const h = garra ? gancho() : null;
  if (h) { h.scale.setScalar(1.6); g.add(h); }
  world.scene.add(g);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  let k = 0;
  const c = {
    obj: g,
    sai(v) { k = v; }, // 0 = na mão, 1 = esticado até o alvo
    update() {
      a.copy(de()); b.copy(ate()).sub(a).multiplyScalar(k).add(a);
      d.subVectors(b, a);
      const len = Math.max(0.01, d.length());
      fio.position.copy(a).addScaledVector(d, 0.5);
      fio.scale.y = len;
      fio.quaternion.setFromUnitVectors(UP, d.divideScalar(len));
      if (h) { h.position.copy(b); h.quaternion.copy(fio.quaternion); }
    },
    stop() { g.removeFromParent(); g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) m.dispose(); } }); },
  };
  c.update();
  return c;
}
