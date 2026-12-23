import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';
import { toon, part } from './rig.js';

// O DIN, o cão de caça da MAEDB (A Vigília; wiki "Din"): um BORDER COLLIE ("Irish collie" no cânone), a pelagem
// MARROM BEM ESCURA com as faixas BRANCAS da raça (a lista no focinho, o colar, o peito, as meias e a ponta da cauda),
// olhos castanhos e as orelhas meio caídas na ponta. Depois da morte da Maedb foi adotado pela Eileen e pela Zuri.
// Montado em código como o Gambá da Artemis (models/gamba.js) e com a mesma interface, para o combat/companion.js:
// frente +Z, patas em y = 0. Retorna { root, head, update(dt, { gait, crouch, open }), dispose }:
//   gait   — 0 parado … 1 correndo (as patas alternam, a cauda balança)
//   crouch — 0 de pé … 1 agachado (a postura baixa do collie pastoreando)
//   open   — boca aberta (0…1), para a mordida
export function buildDin() {
  const root = new THREE.Group();
  const brown = toon(0x2e2018);
  const brownLt = toon(0x4a3426);
  const white = toon(0xeee8dc);
  const dark = toon(0x0c0806);
  const pink = toon(0xb86a6a);
  const body = new THREE.Group();
  body.position.y = 0.4;
  root.add(body);
  const torso = part(new THREE.SphereGeometry(0.15, 14, 10), 0, { mat: brown });
  torso.scale.set(0.82, 0.86, 1.7);
  body.add(torso);
  // o peito e o colar brancos (a faixa da raça, que dá a volta no pescoço)
  const chest = part(new THREE.SphereGeometry(0.11, 12, 9), 0, { mat: white });
  chest.scale.set(1, 1.05, 0.85);
  chest.position.set(0, -0.01, 0.2);
  body.add(chest);
  const collar = part(new THREE.TorusGeometry(0.085, 0.045, 8, 16), 0, { mat: white });
  collar.rotation.x = Math.PI / 2 - 0.5;
  collar.position.set(0, 0.07, 0.24);
  body.add(collar);
  // o pelo comprido da barriga e da traseira (as "calças" do collie)
  const belly = part(new THREE.SphereGeometry(0.1, 10, 8), 0, { mat: brownLt });
  belly.scale.set(0.95, 0.6, 1.9);
  belly.position.set(0, -0.08, -0.02);
  body.add(belly);
  // o pescoço e a cabeça
  const neck = new THREE.Group();
  neck.position.set(0, 0.09, 0.25);
  body.add(neck);
  const neckM = part(new THREE.CylinderGeometry(0.06, 0.08, 0.14, 10), 0, { mat: brown });
  neckM.rotation.x = -0.7;
  neckM.position.set(0, 0.04, 0.03);
  neck.add(neckM);
  const head = new THREE.Group();
  head.position.set(0, 0.1, 0.09);
  neck.add(head);
  const skull = part(new THREE.SphereGeometry(0.075, 12, 9), 0, { mat: brown });
  skull.scale.set(1, 0.92, 1.12);
  head.add(skull);
  // a LISTA branca no meio da testa até o focinho
  const blaze = part(new THREE.SphereGeometry(0.03, 8, 6), 0, { mat: white, outline: false });
  blaze.scale.set(0.6, 0.5, 1.8);
  blaze.position.set(0, 0.05, 0.05);
  head.add(blaze);
  const snout = part(new THREE.CylinderGeometry(0.03, 0.045, 0.11, 10), 0, { mat: white });
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.018, 0.1);
  head.add(snout);
  const nose = part(new THREE.SphereGeometry(0.017, 8, 6), 0, { mat: dark, outline: false });
  nose.position.set(0, -0.005, 0.158);
  head.add(nose);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.045, 0.06);
  head.add(jaw);
  const jawM = part(new THREE.BoxGeometry(0.05, 0.018, 0.09), 0, { mat: white, outline: false });
  jawM.position.z = 0.04;
  jaw.add(jawM);
  const tongue = part(new THREE.BoxGeometry(0.03, 0.006, 0.05), 0, { mat: pink, outline: false });
  tongue.position.set(0, 0.012, 0.045);
  jaw.add(tongue);
  for (const s of [-1, 1]) {
    const eye = part(new THREE.SphereGeometry(0.011, 6, 5), 0, { mat: toon(0x3a2010), outline: false });
    eye.position.set(s * 0.036, 0.022, 0.06);
    head.add(eye);
    // as orelhas meio erguidas, com a ponta caída para a frente
    const ear = new THREE.Group();
    ear.position.set(s * 0.045, 0.06, -0.01);
    ear.rotation.set(-0.15, 0, s * -0.35);
    head.add(ear);
    const earM = part(new THREE.ConeGeometry(0.028, 0.07, 6), 0, { mat: brown });
    earM.scale.set(1, 1, 0.4);
    earM.position.y = 0.03;
    ear.add(earM);
    const tip = part(new THREE.ConeGeometry(0.018, 0.035, 6), 0, { mat: brown, outline: false });
    tip.scale.set(1, 1, 0.4);
    tip.position.set(0, 0.065, 0.012);
    tip.rotation.x = 1.1;
    ear.add(tip);
  }
  // as patas: marrom em cima, as MEIAS brancas embaixo
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = new THREE.Group();
    hip.position.set(x * 0.075, -0.06, z * 0.16);
    body.add(hip);
    const upper = part(new THREE.CylinderGeometry(0.034, 0.026, 0.18, 8), 0, { mat: brown });
    upper.position.y = -0.09;
    hip.add(upper);
    const sock = part(new THREE.CylinderGeometry(0.024, 0.022, 0.14, 8), 0, { mat: white });
    sock.position.y = -0.24;
    hip.add(sock);
    const paw = part(new THREE.SphereGeometry(0.03, 8, 6), 0, { mat: white, outline: false });
    paw.scale.set(1, 0.55, 1.35);
    paw.position.set(0, -0.32, 0.012);
    hip.add(paw);
    legs.push({ hip, phase: (x > 0) === (z > 0) ? 0 : Math.PI });
  }
  // a cauda peluda e baixa, com a ponta branca
  const tail = [];
  let parent = body;
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const j = new THREE.Group();
    j.position.set(0, i === 0 ? 0.04 : 0, i === 0 ? -0.24 : -0.06);
    parent.add(j);
    const r = 0.035 - i * 0.003;
    const seg = part(new THREE.SphereGeometry(r, 8, 6), 0, { mat: i === segs - 1 ? white : brown, outline: i < segs - 1 });
    seg.scale.set(1, 1, 1.8);
    seg.position.z = -0.03;
    j.add(seg);
    tail.push(j);
    parent = j;
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  let clock = localRandom() * 10;
  return {
    root,
    head,
    update(dt, { gait = 0, crouch = 0, open = 0 } = {}) {
      clock += dt * (4 + gait * 11);
      for (const l of legs) l.hip.rotation.x = Math.sin(clock + l.phase) * 0.75 * gait;
      body.position.y = 0.4 - crouch * 0.1 + Math.abs(Math.sin(clock)) * 0.025 * gait;
      body.rotation.x = -crouch * 0.08;
      for (const l of legs) l.hip.position.y = -0.06 + crouch * 0.1 * (l.hip.position.z > 0 ? 1 : 0.6);
      neck.rotation.x = crouch * 0.5; // o collie pastoreando: cabeça baixa, olhar fixo
      head.rotation.x = Math.sin(clock * 0.37) * 0.06 * (1 - gait) - open * 0.15;
      head.rotation.y = Math.sin(clock * 0.21) * 0.3 * (1 - gait) * (1 - crouch);
      jaw.rotation.x = 0.12 + open * 0.6;
      for (let i = 0; i < tail.length; i++) {
        tail[i].rotation.y = Math.sin(clock * 0.9 - i * 0.6) * (0.15 + gait * 0.2);
        tail[i].rotation.x = (i === 0 ? 0.7 : -0.12) - crouch * 0.15;
      }
    },
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}
