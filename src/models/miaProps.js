import * as THREE from 'three';
import { part, toon, glowMat } from './rig.js';

// AS PEÇAS EM CÓDIGO DA MIA (Enigma do Medo; wiki "Mia", "Arsenal"). O corpo, a blusa e o cabelo vêm do Blender
// (tools/blender/char_mia.py); aqui os três itens do cânone:
//  - a ESPADA SOMBRIA (a lâmina preta de uma mão "completamente feita de sombras", que foi do Calisto), na mão direita;
//  - a LANTERNA DE LUZ PARANORMAL (o Cristal Paranormal dentro, a luz ESVERDEADA), no cinto à esquerda;
//  - o RÁDIO DO DÉJÀ VU (o rádio rachado com o brilho AZULADO nas rachaduras), no cinto atrás.
// Mesma empunhadura de models/ordoProps.js (o cabo atravessa o punho fechado; a lâmina vai para −Y).
const GRIP = -1.35;
const FIST = -0.06;
export const LANTERN_GREEN = 0x6aff9a;
export const RADIO_BLUE = 0x5ab4ff;
export const SHADOW = 0x1a0e2a;

function inFist(obj, tilt = GRIP) {
  obj.rotation.x = tilt;
  obj.position.y += FIST;
  return obj;
}

// a ESPADA SOMBRIA: cabo e lâmina pretos, sem guarda de metal; a borda fumega num roxo-escuro (sombra, não luz)
export function shadowSword() {
  const g = new THREE.Group();
  const black = toon(0x08060c);
  const hilt = part(new THREE.CylinderGeometry(0.016, 0.018, 0.15, 6), 0, { mat: black });
  hilt.position.y = 0.06;
  g.add(hilt);
  const guard = part(new THREE.BoxGeometry(0.03, 0.02, 0.11), 0, { mat: black });
  guard.position.y = -0.02;
  g.add(guard);
  const s = new THREE.Shape();
  s.moveTo(-0.022, 0);
  s.lineTo(-0.02, -0.5);
  s.lineTo(0, -0.6);
  s.lineTo(0.02, -0.5);
  s.lineTo(0.022, 0);
  s.lineTo(-0.022, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
  geo.translate(0, 0, -0.004);
  geo.rotateY(Math.PI / 2);
  const blade = part(geo, 0, { mat: black });
  blade.position.y = -0.03;
  g.add(blade);
  // a sombra que escorre da lâmina: três véus roxo-escuros (somam por cima do preto, sem clarear demais)
  const wisps = [];
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), glowMat(0x3a1a5a, 0.35));
    w.scale.set(0.6, 6, 0.6);
    w.position.set(0, -0.32 + i * 0.02, 0);
    w.userData.ph = i * 2.1;
    g.add(w);
    wisps.push(w);
  }
  g.userData.wisps = wisps;
  return g;
}

// a LANTERNA DE LUZ PARANORMAL: o corpo de lanterna de mão, o vidro com o CRISTAL verde aceso dentro
export function paranormalLantern() {
  const g = new THREE.Group();
  const body = part(new THREE.CylinderGeometry(0.022, 0.02, 0.16, 10), 0x2a2c30);
  g.add(body);
  const head = part(new THREE.CylinderGeometry(0.036, 0.026, 0.05, 12), 0x3a3c40);
  head.position.y = -0.1;
  g.add(head);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), glowMat(LANTERN_GREEN, 0.95));
  lens.rotation.x = Math.PI / 2;
  lens.position.y = -0.127;
  g.add(lens);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), glowMat(0xc8ffd8, 0.95));
  crystal.scale.set(0.8, 1.4, 0.8);
  crystal.position.y = -0.11;
  g.add(crystal);
  g.userData.lens = lens;
  return g;
}

// o RÁDIO DO DÉJÀ VU: o rádio de comunicação (a antena curta) com as RACHADURAS acesas em azul
export function dejaVuRadio() {
  const g = new THREE.Group();
  const box = part(new THREE.BoxGeometry(0.06, 0.11, 0.03), 0x1e2024);
  g.add(box);
  const ant = part(new THREE.CylinderGeometry(0.005, 0.006, 0.07, 5), 0x111214);
  ant.position.set(0.018, 0.09, 0);
  g.add(ant);
  const grill = part(new THREE.BoxGeometry(0.04, 0.03, 0.004), 0x34363c);
  grill.position.set(0, 0.025, 0.016);
  g.add(grill);
  // as rachaduras azuis: segmentos finos acesos, quebrados em zigue-zague pela frente
  const crack = [[-0.024, -0.04], [-0.006, -0.018], [-0.014, 0.0], [0.008, 0.012], [0.02, 0.04]];
  for (let i = 0; i < crack.length - 1; i++) {
    const [x0, y0] = crack[i];
    const [x1, y1] = crack[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.0035, len, 0.003), glowMat(RADIO_BLUE, 0.95));
    seg.position.set((x0 + x1) / 2, (y0 + y1) / 2 - 0.02, 0.0165);
    seg.rotation.z = Math.atan2(-(x1 - x0), y1 - y0);
    g.add(seg);
  }
  return g;
}

export function addMiaProps(rig) {
  const sword = inFist(shadowSword());
  rig.sockets.handR.add(sword);
  rig.props.shadowSword = sword;
  const lantern = paranormalLantern();
  lantern.rotation.set(0.2, 0, 0.25);
  lantern.position.set(0.11, -0.02, -0.05);
  rig.sockets.hip.add(lantern);
  rig.props.lanternBelt = lantern;
  const radio = dejaVuRadio();
  radio.rotation.set(0, Math.PI, 0.1);
  radio.position.set(-0.08, 0.0, -0.11);
  rig.sockets.hip.add(radio);
  rig.props.radio = radio;
}
