import * as THREE from 'three';
import { sigilMap } from './vigiliaFx.js';

// A MARCA DE LÁPIDE DO PERÍMETRO (Enigma do Medo; wiki "Mia" e "Jaser", ritual Imersão: "visualiza uma memória específica
// guardada por uma Marca de lápide"). A forma da pedra é PROPOSTA: laje gasta de topo redondo, a marca acesa na face.
export function buildLapide(color = 0x6aff9a) {
  const root = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.42, 0); shape.lineTo(0.42, 0); shape.lineTo(0.4, 0.85);
  shape.absarc(0, 0.85, 0.4, 0, Math.PI, false);
  shape.lineTo(-0.42, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 12 });
  geo.translate(0, 0, -0.08);
  const stone = new THREE.MeshStandardMaterial({ color: 0x8b9490, roughness: 0.95, emissive: color, emissiveIntensity: 0.07 });
  const slab = new THREE.Mesh(geo, stone);
  slab.castShadow = true;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.5), stone);
  foot.position.y = 0.05;
  const mark = new THREE.MeshBasicMaterial({ map: sigilMap(), color, transparent: true, depthWrite: false, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), mark);
  face.position.set(0, 0.78, 0.125);
  root.add(slab, foot, face);
  return {
    root,
    // k 0→1: sobe do chão
    rise(k) { root.position.y = -1.35 * (1 - k); },
    glow(k) { mark.opacity = k; },
    dispose() { root.removeFromParent(); geo.dispose(); foot.geometry.dispose(); face.geometry.dispose(); stone.dispose(); mark.dispose(); },
  };
}

// deixa um modelo com cara de LEMBRANÇA (translúcido e tingido); devolve { set(opacidade), dispose() }
export function asMemory(root, color = 0x6aff9a, opacity = 0.62) {
  const mats = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    const m = o.material.clone();
    m.transparent = true;
    m.depthWrite = !o.userData.isOutline;
    if (!o.userData.isOutline) {
      if (m.color) m.color.lerp(new THREE.Color(color), 0.55);
      if (m.emissive) { m.emissive.set(color); m.emissiveIntensity = 0.16; }
    }
    o.material = m;
    o.castShadow = false;
    mats.push([m, o.userData.isOutline ? 0.25 : opacity]);
  });
  const set = (k) => { for (const [m, base] of mats) m.opacity = base * k; };
  set(1);
  return { set, dispose() { for (const [m] of mats) m.dispose(); } };
}
