import * as THREE from 'three';
import { toon, part } from './rig.js';

// O LUPI, o cão da MIA (Enigma do Medo; wiki "Lupi"): porte médio, HUSKY SIBERIANO cruzado com vira-lata, a pelagem
// BRANCA E MARROM, as ORELHAS PONTUDAS em pé e os olhos castanhos. Medroso diante do paranormal, mas late para os
// monstros para proteger a Mia. PROPOSTA a distribuição das cores (o "manto" marrom nas costas e na testa, como nos
// huskies; peito, focinho, barriga e patas brancos) e a cauda enrolada para cima.
// Montado em código como o Din (models/din.js), com a mesma interface para o combat/companion.js: frente +Z, patas em
// y = 0. update(dt, { gait, crouch, open }): crouch abaixa o corpo e DEITA AS ORELHAS para trás (o Lupi com medo).
export function buildLupi() {
  const root = new THREE.Group();
  const brown = toon(0x7a4a2a);
  const brownDk = toon(0x5a341c);
  const white = toon(0xf2eee6);
  const dark = toon(0x120c0a);
  const pink = toon(0xc07070);
  const body = new THREE.Group();
  body.position.y = 0.42;
  root.add(body);
  // o corpo branco por baixo, o manto marrom nas costas
  const torso = part(new THREE.SphereGeometry(0.15, 14, 10), 0, { mat: white });
  torso.scale.set(0.82, 0.86, 1.7);
  body.add(torso);
  const saddle = part(new THREE.SphereGeometry(0.152, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.46), 0, { mat: brown, outline: false });
  saddle.scale.set(0.86, 0.9, 1.72);
  saddle.position.y = 0.012;
  body.add(saddle);
  const chest = part(new THREE.SphereGeometry(0.11, 12, 9), 0, { mat: white });
  chest.scale.set(1, 1.05, 0.85);
  chest.position.set(0, -0.01, 0.2);
  body.add(chest);
  // o colar de pelo grosso (o husky tem a juba do pescoço), marrom em cima
  const ruff = part(new THREE.TorusGeometry(0.085, 0.048, 8, 16), 0, { mat: brownDk });
  ruff.rotation.x = Math.PI / 2 - 0.5;
  ruff.position.set(0, 0.07, 0.24);
  body.add(ruff);
  // o pescoço e a cabeça
  const neck = new THREE.Group();
  neck.position.set(0, 0.09, 0.25);
  body.add(neck);
  const neckM = part(new THREE.CylinderGeometry(0.062, 0.082, 0.14, 10), 0, { mat: white });
  neckM.rotation.x = -0.7;
  neckM.position.set(0, 0.04, 0.03);
  neck.add(neckM);
  const head = new THREE.Group();
  head.position.set(0, 0.1, 0.09);
  neck.add(head);
  const skull = part(new THREE.SphereGeometry(0.078, 12, 9), 0, { mat: white });
  skull.scale.set(1, 0.92, 1.1);
  head.add(skull);
  // a "capa" marrom da testa (a máscara do husky), o branco em volta dos olhos e no focinho
  const cap = part(new THREE.SphereGeometry(0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.38), 0, { mat: brown, outline: false });
  cap.scale.set(1.02, 0.95, 1.1);
  cap.position.set(0, 0.006, -0.008);
  head.add(cap);
  const snout = part(new THREE.CylinderGeometry(0.032, 0.046, 0.11, 10), 0, { mat: white });
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.018, 0.1);
  head.add(snout);
  // a faixa marrom no alto do focinho
  const bridge = part(new THREE.BoxGeometry(0.03, 0.012, 0.07), 0, { mat: brown, outline: false });
  bridge.position.set(0, 0.012, 0.09);
  bridge.rotation.x = 0.12;
  head.add(bridge);
  const nose = part(new THREE.SphereGeometry(0.018, 8, 6), 0, { mat: dark, outline: false });
  nose.position.set(0, -0.004, 0.158);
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
  const ears = [];
  for (const s of [-1, 1]) {
    const eye = part(new THREE.SphereGeometry(0.012, 6, 5), 0, { mat: toon(0x4a2a14), outline: false });
    eye.position.set(s * 0.036, 0.022, 0.062);
    head.add(eye);
    // as ORELHAS PONTUDAS em pé (marrom por fora, a ponta escura)
    const ear = new THREE.Group();
    ear.position.set(s * 0.042, 0.062, -0.012);
    ear.rotation.set(-0.1, 0, s * -0.22);
    head.add(ear);
    const earM = part(new THREE.ConeGeometry(0.032, 0.085, 6), 0, { mat: brown });
    earM.scale.set(1, 1, 0.45);
    earM.position.y = 0.038;
    ear.add(earM);
    const inner = part(new THREE.ConeGeometry(0.018, 0.055, 6), 0, { mat: white, outline: false });
    inner.scale.set(1, 1, 0.3);
    inner.position.set(0, 0.032, 0.008);
    ear.add(inner);
    ears.push({ ear, s });
  }
  // as patas brancas
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = new THREE.Group();
    hip.position.set(x * 0.075, -0.06, z * 0.16);
    body.add(hip);
    const upper = part(new THREE.CylinderGeometry(0.036, 0.027, 0.18, 8), 0, { mat: z < 0 ? brown : white });
    upper.position.y = -0.09;
    hip.add(upper);
    const low = part(new THREE.CylinderGeometry(0.025, 0.023, 0.15, 8), 0, { mat: white });
    low.position.y = -0.25;
    hip.add(low);
    const paw = part(new THREE.SphereGeometry(0.031, 8, 6), 0, { mat: white, outline: false });
    paw.scale.set(1, 0.55, 1.35);
    paw.position.set(0, -0.34, 0.012);
    hip.add(paw);
    legs.push({ hip, phase: (x > 0) === (z > 0) ? 0 : Math.PI });
  }
  // a cauda peluda ENROLADA para cima (a do husky), marrom por cima e branca por baixo na ponta
  const tail = [];
  let parent = body;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const j = new THREE.Group();
    j.position.set(0, i === 0 ? 0.08 : 0, i === 0 ? -0.23 : -0.055);
    parent.add(j);
    const r = 0.04 - i * 0.004;
    const seg = part(new THREE.SphereGeometry(r, 8, 6), 0, { mat: i >= segs - 2 ? white : brown, outline: i < segs - 1 });
    seg.scale.set(1, 1, 1.7);
    seg.position.z = -0.028;
    j.add(seg);
    tail.push(j);
    parent = j;
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  let clock = Math.random() * 10;
  return {
    root,
    head,
    update(dt, { gait = 0, crouch = 0, open = 0 } = {}) {
      clock += dt * (4 + gait * 11);
      for (const l of legs) l.hip.rotation.x = Math.sin(clock + l.phase) * 0.75 * gait;
      body.position.y = 0.42 - crouch * 0.12 + Math.abs(Math.sin(clock)) * 0.025 * gait;
      body.rotation.x = -crouch * 0.06;
      for (const l of legs) l.hip.position.y = -0.06 + crouch * 0.12 * (l.hip.position.z > 0 ? 1 : 0.6);
      neck.rotation.x = crouch * 0.35;
      head.rotation.x = Math.sin(clock * 0.37) * 0.06 * (1 - gait) - open * 0.15;
      head.rotation.y = Math.sin(clock * 0.23) * 0.3 * (1 - gait) * (1 - crouch);
      jaw.rotation.x = 0.12 + open * 0.6;
      // com medo (agachado) as orelhas DEITAM para trás
      for (const { ear, s } of ears) ear.rotation.set(-0.1 - crouch * 1.1, 0, s * (-0.22 - crouch * 0.4));
      // a cauda enrolada sobre as costas balança; com medo ela desce entre as patas
      for (let i = 0; i < tail.length; i++) {
        tail[i].rotation.y = Math.sin(clock * 1.1 - i * 0.6) * (0.12 + gait * 0.18) * (1 - crouch);
        tail[i].rotation.x = crouch > 0.5 ? (i === 0 ? 0.9 : 0.1) : (i === 0 ? -0.9 : -0.42);
      }
    },
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}
