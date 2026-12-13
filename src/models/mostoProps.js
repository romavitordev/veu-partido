import * as THREE from 'three';
import { part, toon } from './rig.js';
import { SWORD_ROT } from './vigiliaProps.js';

// MOSTO (Transtornados, Hexatombe): o CUTELO da arte "Arte Cutelo de Mosto em Hexatombe" — lâmina larga de aço escuro,
// manchada de sangue, o fio com DENTES lascados, o furo no canto de cima e o cabo de madeira marrom com rebites.
// O saco de pão e os arames estão no modelo (tools/blender/char_mosto.py → prop_bag).
const FIST = -0.06;
const WOOD = 0x5a3220;
const IRON = 0x8a8a8c;
const BLOOD = 0x8a1014;

export function mostoCleaver() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.02, 0.023, 0.17, 7), WOOD);
  grip.position.y = 0.03;
  g.add(grip);
  for (const y of [-0.01, 0.06]) {
    const rivet = part(new THREE.SphereGeometry(0.009, 6, 4), IRON, { outline: false });
    rivet.position.set(0.022, y, 0);
    g.add(rivet);
  }
  // a lâmina: retângulo largo de aço escuro (a lâmina sai para a frente da mão: +z é o fio)
  const blade = part(new THREE.BoxGeometry(0.014, 0.4, 0.17), 0, { mat: toon(0x6c6e72) });
  blade.position.set(0, -0.26, 0.05);
  g.add(blade);
  // o fio mais claro, com os DENTES lascados (a arte: três mordidas no gume)
  const edge = part(new THREE.BoxGeometry(0.016, 0.4, 0.02), 0, { mat: toon(0xb8bcc0) });
  edge.position.set(0, -0.26, 0.135);
  g.add(edge);
  for (const y of [-0.16, -0.27, -0.4]) {
    const nick = part(new THREE.BoxGeometry(0.02, 0.022, 0.026), 0x3a3c40, { outline: false });
    nick.position.set(0, y, 0.142);
    g.add(nick);
  }
  // o furo no canto de cima, perto do cabo
  const hole = part(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 10), 0x1a1a1a, { outline: false });
  hole.rotation.z = Math.PI / 2;
  hole.position.set(0, -0.1, -0.01);
  g.add(hole);
  // o sangue: a mancha grande na base e os escorridos pela lâmina (dos dois lados)
  for (const sx of [-1, 1]) {
    const smear = part(new THREE.BoxGeometry(0.002, 0.1, 0.12), 0, { mat: toon(BLOOD), outline: false });
    smear.position.set(sx * 0.0085, -0.41, 0.06);
    g.add(smear);
    for (const [y, z, h] of [[-0.3, 0.02, 0.12], [-0.24, 0.08, 0.08], [-0.33, 0.11, 0.1]]) {
      const drip = part(new THREE.BoxGeometry(0.002, h, 0.012), 0, { mat: toon(BLOOD), outline: false });
      drip.position.set(sx * 0.0085, y, z);
      g.add(drip);
    }
  }
  return g;
}

export function addMostoProps(rig) {
  const cl = mostoCleaver();
  cl.rotation.set(...SWORD_ROT);
  cl.position.y = FIST;
  rig.sockets.handR.add(cl);
  rig.props.blade = cl;
  // os espetos do cabelo e os arames do olho ficam escondidos debaixo do saco de pão (aparecem na Transformação)
  if (rig.props.unmasked) rig.showProp('unmasked', false);
}

// MOSTO SEM MÁSCARA: o mesmo modelo sem o saco de pão (o rosto desfigurado já está por baixo)
export function addMostoSemMascaraProps(rig) {
  addMostoProps(rig);
  if (rig.props.bag) rig.showProp('bag', false);
  if (rig.props.unmasked) rig.showProp('unmasked', true);
}
