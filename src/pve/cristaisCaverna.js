// OS CRISTAIS PRETOS da Caverna Central: os mesmos prismas das Minas (pve/minas.js), em tufos encostados na rocha.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export function blackCrystals(list) {
  const parts = [];
  list.forEach(([x, z, size], i) => {
    for (let c = 0; c < 7; c++) {
      const k = i * 31 + c * 7.3, a = rnd(k) * 6.28, d = c ? (0.25 + rnd(k + 1) * 0.35) * size : 0;
      const h = (c ? 0.7 + rnd(k + 2) * 0.9 : 2.1) * size, r = (c ? 0.13 + rnd(k + 3) * 0.12 : 0.3) * size;
      const body = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0);
      const tip = new THREE.ConeGeometry(1, 0.7, 6).translate(0, 1.35, 0);
      const g = mergeGeometries([body.toNonIndexed(), tip.toNonIndexed()]);
      const lean = c ? 0.22 + rnd(k + 4) * 0.35 : 0.08;
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * d, -0.08, z + Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * lean, 0, -Math.cos(a) * lean)), new THREE.Vector3(r, h, r)));
      parts.push(g);
    }
  });
  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x15121d, emissive: 0x3a1a66, emissiveIntensity: 0.7, roughness: 0.14, metalness: 0.55, flatShading: true }));
  m.name = 'caverna_cristais_pretos';
  m.castShadow = true;
  return m;
}
