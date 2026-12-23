// folha dos baús e frascos (pve/lootModels.js): (await import('/src/dev/lootSheet.js')).sheet(['fazenda', …])
import * as THREE from 'three';
import { chestModel, pickupModel } from '../pve/lootModels.js';

export function sheet(skins = ['fazenda', 'minas', 'bunker', 'labirinto', 'caverna', 'mansao']) {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setSize(innerWidth, innerHeight);
  R.domElement.style.cssText = 'position:fixed;inset:0;z-index:99999';
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 50);
  S.background = new THREE.Color(0x3a3a40);
  S.add(new THREE.HemisphereLight(0xffffff, 0x40404a, 1.6));
  const L = new THREE.DirectionalLight(0xffffff, 2.2);
  L.position.set(2, 4, 5);
  S.add(L);
  skins.forEach((k, i) => {
    const x = (i % 3) * 2.1 - 2.1, y = i < 3 ? 1.25 : -1.15;
    const c = chestModel(k).group;
    c.position.set(x - 0.3, y - 0.3, 0);
    c.rotation.y = 0.35;
    const p = pickupModel('heal', k);
    p.position.set(x + 0.62, y, 0.5);
    p.scale.setScalar(1.7);
    S.add(c, p);
  });
  C.position.set(0, 1.6, 8.6);
  C.lookAt(0, 0.1, 0);
  R.render(S, C);
  document.body.appendChild(R.domElement);
}
