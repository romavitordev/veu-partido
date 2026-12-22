import * as THREE from 'three';
import { part, toon, glowMat } from './rig.js';
import { energyFlames } from './weapons.js';
import { JASER_GREEN } from '../config/shared.js';
export { JASER_GREEN };

// AS PEÇAS EM CÓDIGO DO JASER (Enigma do Medo; wiki "Jaser Strach"). O corpo, o sobretudo, o lenço e o cabelo vêm do
// Blender (tools/blender/char_jaser.py); aqui:
//  - a ESPADA (cânone: "a lâmina de combate usada contra o Veríssimo na Catedral, em todas as vezes"): reta, de aço
//    escurecido, o cabo enrolado em pano preto, sem enfeite;
//  - as ALGEMAS nos pulsos com os elos partidos (PROPOSTA: aos 12 anos o Abraão o acorrentou na Catedral, e ele vê as
//    correntes que prendem todos no Perímetro);
//  - O DESASSOMBRADO (a forma): sem as algemas, os ELOS QUEBRADOS girando em volta dele (as correntes do destino que o
//    Lupi ajudou a quebrar no Outro Final) e a chama verde dos olhos nos ombros, cotovelos e joelhos (PROPOSTA o visual).
// Mesma empunhadura de models/miaProps.js (o cabo atravessa o punho fechado; a lâmina vai para −Y).
const GRIP = -1.35;
const FIST = -0.06;
export const FEAR_DARK = 0x1a0a14;

function inFist(obj, tilt = GRIP) {
  obj.rotation.x = tilt;
  obj.position.y += FIST;
  return obj;
}

export function jaserSword() {
  const g = new THREE.Group();
  const cloth = toon(0x141216);
  const hilt = part(new THREE.CylinderGeometry(0.016, 0.017, 0.16, 6), 0, { mat: cloth });
  hilt.position.y = 0.06;
  g.add(hilt);
  const pom = part(new THREE.CylinderGeometry(0.02, 0.016, 0.022, 8), 0x3a383e);
  pom.position.y = 0.145;
  g.add(pom);
  const guard = part(new THREE.BoxGeometry(0.026, 0.018, 0.13), 0x3a383e);
  guard.position.y = -0.025;
  g.add(guard);
  const s = new THREE.Shape();
  s.moveTo(-0.021, 0);
  s.lineTo(-0.018, -0.6);
  s.lineTo(0, -0.68);
  s.lineTo(0.018, -0.6);
  s.lineTo(0.021, 0);
  s.lineTo(-0.021, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.007, bevelEnabled: false });
  geo.translate(0, 0, -0.0035);
  geo.rotateY(Math.PI / 2);
  const blade = part(geo, 0, { mat: toon(0x7a7c84) });
  blade.position.y = -0.034;
  g.add(blade);
  return g;
}

// um elo de corrente (anel achatado)
function link(r = 0.018, t = 0.0045, color = 0x4a484e, glow = false) {
  const geo = new THREE.TorusGeometry(r, t, 5, 10);
  const m = glow ? new THREE.Mesh(geo, glowMat(color, 0.9)) : part(geo, color, { outline: false });
  m.scale.set(1, 1.5, 1);
  return m;
}

// a algema no pulso com dois elos pendurados (o terceiro partido)
function shackle() {
  const g = new THREE.Group();
  const cuff = part(new THREE.CylinderGeometry(0.044, 0.044, 0.04, 12, 1, true), 0x3a383e);
  cuff.material.side = THREE.DoubleSide;
  g.add(cuff);
  let y = -0.005;
  for (let i = 0; i < 2; i++) {
    const l = link();
    l.position.set(0.046, y - 0.02 - i * 0.034, 0);
    l.rotation.y = i % 2 ? Math.PI / 2 : 0;
    g.add(l);
  }
  return g;
}

export function addJaserProps(rig) {
  const sword = inFist(jaserSword());
  rig.sockets.handR.add(sword);
  rig.props.jaserSword = sword;
  for (const side of ['R', 'L']) {
    const sh = shackle();
    sh.position.set(0, 0.06, 0);
    rig.sockets['hand' + side].add(sh);
    rig.props['shackle' + side] = sh;
  }
}

// O DESASSOMBRADO: a mesma espada, sem as algemas; os elos partidos orbitam o peito e a chama verde sobe do corpo
export function addDesassombradoProps(rig) {
  const sword = inFist(jaserSword());
  rig.sockets.handR.add(sword);
  rig.props.jaserSword = sword;
  const ring = new THREE.Group();
  ring.position.set(0, 0, 0);
  const links = [];
  for (let i = 0; i < 9; i++) {
    const l = link(0.03, 0.007, i % 3 ? 0x5a5860 : 0xc8ffe8, i % 3 === 0);
    l.userData.a = (i / 9) * Math.PI * 2;
    l.userData.h = (i % 3) * 0.12 - 0.1;
    ring.add(l);
    links.push(l);
  }
  rig.sockets.chest.add(ring);
  rig.props.brokenChains = ring;
  let t = 0;
  ring.userData.tick = (dt) => {
    t += dt;
    for (const l of links) {
      const a = l.userData.a + t * 0.9;
      l.position.set(Math.sin(a) * 0.42, l.userData.h + Math.sin(t * 1.7 + l.userData.a) * 0.04, Math.cos(a) * 0.32 - 0.1);
      l.rotation.set(t * 1.3 + l.userData.a, a, 0.4);
    }
  };
  (rig.tickers || (rig.tickers = [])).push(ring.userData.tick);
  const inner = new THREE.Color(JASER_GREEN).lerp(new THREE.Color(0xffffff), 0.45).getHex();
  const at = (joint, pos, o) => { const f = energyFlames(JASER_GREEN, { ...o, inner }); f.position.set(...pos); rig.attach(joint, f); };
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    at('s' + side, [0.05 * sx, 0.02, 0], { count: 4, radius: 0.09, height: 0.28, width: 0.12 });
    at('k' + side, [0, -0.26, 0], { count: 5, radius: 0.1, height: 0.32, width: 0.13 });
  }
}
