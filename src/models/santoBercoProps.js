import * as THREE from 'three';
import { toon, part } from './rig.js';
import { knife } from './weapons.js';
import { miaPistol } from './miaProps.js';

// AS ARMAS DE SANTO BERÇO nos lutadores (2026-12-18): o Thiago, o Minerador, o Porteiro e o Succ no modo de luta.
// A espada do Thiago e a picareta do Minerador já vêm no modelo (prop_espada*, prop_picareta*), penduradas ao lado do
// corpo, como na história. Na luta a arma tem de ATRAVESSAR O PUNHO, como a do resto do elenco (models/props.js): aqui a
// MESMA geometria do modelo é copiada para uma peça presa à mão e a pendurada some.
const FIST = -0.06;
const GRIP = -1.35;
const GRIP_HEAVY = -1.15;

const meshesOf = (obj) => { const out = []; obj.traverse((o) => { if (o.isMesh && !o.userData.isOutline) out.push(o); }); return out; };

// names: as peças da arma; aimBy: a peça que diz para onde ela aponta (a lâmina, a cabeça da picareta)
function heldFromModel(rig, names, aimBy, { tilt = GRIP, flip = 0 } = {}) {
  if (names.some((n) => !rig.props[n])) return null;
  rig.root.updateMatrixWorld(true);
  const hand = rig.sockets.handR.getWorldPosition(new THREE.Vector3());
  const v = new THREE.Vector3();
  const read = (m) => { // os vértices no repouso, no mundo
    if (m.skeleton) m.skeleton.update();
    const P = m.geometry.attributes.position;
    const out = [];
    for (let i = 0; i < P.count; i++) {
      if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(P, i);
      out.push(m.localToWorld(v.clone()));
    }
    return out;
  };
  const tip = new THREE.Vector3();
  const aimPts = meshesOf(rig.props[aimBy]).flatMap(read);
  for (const p of aimPts) tip.add(p);
  tip.multiplyScalar(1 / aimPts.length);
  // a base da arma: o eixo do punho até a ponta vira −Y (como as armas em código) e o lado mais largo dela vira Z
  const down = tip.sub(hand).normalize();
  const wide = new THREE.Vector3();
  let best = 0;
  for (const p of aimPts) {
    const d = p.clone().sub(hand);
    d.addScaledVector(down, -d.dot(down));
    if (d.length() > best) { best = d.length(); wide.copy(d); }
  }
  wide.normalize();
  const Y = down.clone().negate();
  const toLocal = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, wide), Y, wide).invert();
  const g = new THREE.Group();
  for (const n of names) {
    for (const m of meshesOf(rig.props[n])) {
      const pts = read(m);
      const arr = new Float32Array(pts.length * 3);
      pts.forEach((p, i) => p.sub(hand).applyMatrix4(toLocal).toArray(arr, i * 3));
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      if (m.geometry.attributes.uv) geo.setAttribute('uv', m.geometry.attributes.uv.clone());
      if (m.geometry.index) geo.setIndex(m.geometry.index.clone());
      geo.computeVertexNormals();
      const mat = m.material.clone(); // a cópia não usa as cores por vértice do modelo
      mat.vertexColors = false;
      g.add(part(geo, 0, { mat }));
    }
    rig.showProp(n, false);
  }
  g.rotation.set(tilt, flip, 0);
  g.position.y = FIST;
  rig.sockets.handR.add(g);
  return g;
}

// uma pedra lapidada do tamanho do punho (o Cristal Verde)
function crystal(color) {
  const g = new THREE.Group();
  for (const [x, h, r] of [[0, 0.16, 0.04], [0.045, 0.1, 0.028], [-0.04, 0.11, 0.03]]) {
    const c = part(new THREE.OctahedronGeometry(r, 0), color, { mat: toon(color, { emissive: color, emissiveIntensity: 0.35 }) });
    c.scale.y = h / r / 2;
    c.position.set(x, -0.02, 0.02);
    c.rotation.z = -x * 6;
    g.add(c);
  }
  g.visible = false;
  return g;
}

// a DESERT EAGLE do Thiago (cânone: duas, .50 AE): a pistola da Mia maior e de aço escovado
function desertEagle() {
  const g = miaPistol();
  g.scale.setScalar(1.25);
  g.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material?.color) o.material = toon(0x8c8f96); });
  g.visible = false;
  return g;
}

// THIAGO: a espada longa da Ferraria no punho; o escudo de ferro e a bainha ficam nas costas (no modelo); a Desert Eagle
// só aparece na mão no tiro (□)
export function addThiagoProps(rig) {
  const sword = heldFromModel(rig, ['espadaLamina', 'espadaPunho', 'espadaOuro'], 'espadaLamina');
  if (sword) rig.props.sword = sword;
  rig.props.pistol = desertEagle();
  rig.sockets.handR.add(rig.props.pistol);
  rig.props.crystal = crystal(0x4ae07a);
  rig.sockets.handL.add(rig.props.crystal);
}

// MINERADOR: a enorme picareta nas duas mãos
export function addMineradorProps(rig) {
  const pick = heldFromModel(rig, ['picaretaCabo', 'picaretaFerro'], 'picaretaFerro', { tilt: GRIP_HEAVY });
  if (pick) rig.props.pick = pick;
}

// DOUTOR: luta com as mãos; o Cristal Verde da bolsa só aparece na esquerda quando ele se trata
export function addDoutorProps(rig) {
  rig.props.crystal = crystal(0x4ae07a);
  rig.sockets.handL.add(rig.props.crystal);
}

// PORTEIRO: a faca na direita e o Cristal Verde na esquerda (só quando usa)
export function addPorteiroProps(rig) {
  const k = knife();
  k.rotation.x = GRIP;
  k.position.y += FIST;
  rig.sockets.handR.add(k);
  rig.props.knife = k;
  rig.props.crystal = crystal(0x4ae07a);
  rig.sockets.handL.add(rig.props.crystal);
}
