import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';
import { toon, part } from './rig.js';

// O LUPI, o cão da MIA (Enigma do Medo; wiki "Lupi"): porte médio, HUSKY SIBERIANO cruzado com vira-lata, a pelagem
// BRANCA E MARROM, as ORELHAS PONTUDAS em pé e os olhos castanhos. Medroso diante do paranormal, mas late para os
// monstros para proteger a Mia.
// v6.8 (pedido do dono, 2026-12-12: "melhore o Lupi") — refeito pelas artes oficiais da galeria da wiki (o retrato de
// diálogo, a arte conceitual correndo, a capa e a arte da fogueira): MARROM-CHOCOLATE (não alaranjado) na cabeça, nas
// costas, nas coxas e na cauda; BRANCO-CREME no focinho, bochechas, peito, barriga e patas; as duas "SOBRANCELHAS"
// claras de husky em cima dos olhos; olhos GRANDES castanhos com brilho; o PEITO FELPUDO em tufos; a CAUDA PELUDA em
// foice com a ponta branca; pernas mais grossas. PROPOSTA só o que a arte não mostra bem (a barriga e a sola das patas).
// Montado em código como o Din (models/din.js), com a mesma interface para o combat/companion.js: frente +Z, patas em
// y = 0. update(dt, { gait, crouch, open }): crouch abaixa o corpo e DEITA AS ORELHAS para trás (o Lupi com medo).
const BROWN = 0x5c3526; // o chocolate avermelhado das artes
const BROWN_DK = 0x41241a;
const CREAM = 0xf1e9dc;
const EAR_IN = 0xe6c6b6;

export function buildLupi() {
  const root = new THREE.Group();
  const brown = toon(BROWN);
  const brownDk = toon(BROWN_DK);
  const white = toon(CREAM);
  const dark = toon(0x120c0a);
  const pink = toon(0xc46a6a);
  const earIn = toon(EAR_IN);
  const iris = toon(0x4a2414);
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const body = new THREE.Group();
  body.position.y = 0.44;
  root.add(body);

  // o corpo: branco por baixo (barriga), o MANTO marrom cobrindo as costas e os flancos
  const torso = part(new THREE.SphereGeometry(0.155, 16, 12), 0, { mat: white });
  torso.scale.set(0.92, 0.88, 1.56);
  body.add(torso);
  const mantle = part(new THREE.SphereGeometry(0.159, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), 0, { mat: brown, outline: false });
  mantle.scale.set(0.94, 0.92, 1.58);
  mantle.position.y = 0.006;
  body.add(mantle);
  // a garupa um pouco mais alta e cheia (o husky de pé)
  const rump = part(new THREE.SphereGeometry(0.12, 12, 9), 0, { mat: brown });
  rump.scale.set(1.08, 0.95, 1.0);
  rump.position.set(0, 0.02, -0.15);
  body.add(rump);

  // o PEITO FELPUDO: o babador branco e os tufos que descem em pontas
  const bib = part(new THREE.SphereGeometry(0.122, 14, 10), 0, { mat: white });
  bib.scale.set(1, 1.08, 0.86);
  bib.position.set(0, -0.005, 0.185);
  body.add(bib);
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.32;
    const tuft = part(new THREE.ConeGeometry(0.03, 0.09, 6), 0, { mat: white, outline: false });
    tuft.position.set(Math.sin(a) * 0.07, -0.1 - Math.cos(a) * 0.012, 0.25 + Math.cos(a) * 0.02);
    tuft.rotation.set(Math.PI - 0.35, 0, a * 0.5);
    body.add(tuft);
  }
  // a juba marrom do pescoço por trás (a gola grossa do husky)
  const ruff = part(new THREE.SphereGeometry(0.105, 12, 9), 0, { mat: brownDk });
  ruff.scale.set(1.12, 0.9, 0.9);
  ruff.position.set(0, 0.085, 0.185);
  body.add(ruff);

  // o pescoço e a CABEÇA (grande, como no retrato)
  const neck = new THREE.Group();
  neck.position.set(0, 0.09, 0.235);
  body.add(neck);
  const neckM = part(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 12), 0, { mat: brown });
  neckM.rotation.x = -0.7;
  neckM.position.set(0, 0.04, 0.02);
  neck.add(neckM);
  const throat = part(new THREE.SphereGeometry(0.07, 10, 8), 0, { mat: white, outline: false });
  throat.scale.set(0.9, 1, 0.8);
  throat.position.set(0, 0.0, 0.06);
  neck.add(throat);
  const head = new THREE.Group();
  head.position.set(0, 0.11, 0.085);
  head.scale.setScalar(1.2); // a cabeça grande do retrato
  neck.add(head);
  const skull = part(new THREE.SphereGeometry(0.094, 16, 12), 0, { mat: brown });
  skull.scale.set(1.04, 0.94, 1.02);
  head.add(skull);
  // as bochechas e o queixo brancos (o rosto claro de baixo), com o tufo das bochechas para fora
  for (const s of [-1, 1]) {
    const cheek = part(new THREE.SphereGeometry(0.052, 10, 8), 0, { mat: white, outline: false });
    cheek.scale.set(1, 0.85, 1);
    cheek.position.set(s * 0.05, -0.035, 0.042);
    head.add(cheek);
    const fluff = part(new THREE.ConeGeometry(0.022, 0.06, 5), 0, { mat: white, outline: false });
    fluff.position.set(s * 0.09, -0.045, 0.02);
    fluff.rotation.set(0, 0, s * -1.9);
    head.add(fluff);
  }
  // o FOCINHO branco e a faixa marrom estreita no alto do nariz
  const snout = part(new THREE.CylinderGeometry(0.036, 0.052, 0.1, 12), 0, { mat: white });
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.026, 0.11);
  head.add(snout);
  const bridge = part(new THREE.BoxGeometry(0.026, 0.01, 0.06), 0, { mat: brown, outline: false });
  bridge.position.set(0, 0.008, 0.1);
  bridge.rotation.x = 0.2;
  head.add(bridge);
  const nose = part(new THREE.SphereGeometry(0.021, 10, 8), 0, { mat: dark, outline: false });
  nose.scale.set(1.15, 0.85, 0.9);
  nose.position.set(0, -0.012, 0.162);
  head.add(nose);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.058, 0.07);
  head.add(jaw);
  const jawM = part(new THREE.BoxGeometry(0.056, 0.02, 0.085), 0, { mat: white, outline: false });
  jawM.position.z = 0.04;
  jaw.add(jawM);
  const tongue = part(new THREE.BoxGeometry(0.032, 0.006, 0.055), 0, { mat: pink, outline: false });
  tongue.position.set(0, 0.013, 0.045);
  jaw.add(tongue);

  const ears = [];
  for (const s of [-1, 1]) {
    // os OLHOS grandes castanhos com o brilho branco (o olhar do retrato)
    const eye = part(new THREE.SphereGeometry(0.022, 10, 8), 0, { mat: iris, outline: false });
    eye.scale.set(1, 1.08, 0.7);
    eye.position.set(s * 0.04, 0.012, 0.078);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 5), shine);
    glint.position.set(s * 0.035, 0.022, 0.093);
    head.add(glint);
    // as "SOBRANCELHAS" claras de husky
    const brow = part(new THREE.SphereGeometry(0.013, 8, 6), 0, { mat: white, outline: false });
    brow.scale.set(1.3, 0.7, 0.6);
    brow.position.set(s * 0.04, 0.046, 0.074);
    head.add(brow);
    // as ORELHAS PONTUDAS em pé, grandes, marrons por fora e rosadas por dentro
    const ear = new THREE.Group();
    ear.position.set(s * 0.05, 0.07, -0.016);
    head.add(ear);
    const earM = part(new THREE.ConeGeometry(0.042, 0.115, 8), 0, { mat: brown });
    earM.scale.set(1, 1, 0.42);
    earM.position.y = 0.052;
    ear.add(earM);
    const inner = part(new THREE.ConeGeometry(0.026, 0.078, 6), 0, { mat: earIn, outline: false });
    inner.scale.set(1, 1, 0.3);
    inner.position.set(0, 0.042, 0.01);
    ear.add(inner);
    ears.push({ ear, s });
  }

  // as patas: as da frente brancas; as de trás com a COXA marrom e a canela branca. Mais grossas que antes.
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const back = z < 0;
    const hip = new THREE.Group();
    hip.position.set(x * 0.08, -0.06, z * 0.15);
    body.add(hip);
    const upper = part(new THREE.CylinderGeometry(back ? 0.058 : 0.046, 0.036, 0.18, 10), 0, { mat: back ? brown : white });
    upper.position.y = -0.09;
    hip.add(upper);
    const low = part(new THREE.CylinderGeometry(0.034, 0.03, 0.15, 10), 0, { mat: white });
    low.position.y = -0.25;
    hip.add(low);
    const paw = part(new THREE.SphereGeometry(0.038, 10, 7), 0, { mat: white, outline: false });
    paw.scale.set(1, 0.55, 1.3);
    paw.position.set(0, -0.335, 0.014);
    hip.add(paw);
    legs.push({ hip, phase: (x > 0) === (z > 0) ? 0 : Math.PI });
  }

  // a CAUDA PELUDA em foice, marrom com a PONTA BRANCA: cada gomo grosso, afinando devagar
  const tail = [];
  let parent = body;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const j = new THREE.Group();
    j.position.set(0, i === 0 ? 0.075 : 0, i === 0 ? -0.215 : -0.05);
    parent.add(j);
    const r = 0.052 - i * 0.004;
    const seg = part(new THREE.SphereGeometry(r, 10, 7), 0, { mat: i >= segs - 2 ? white : brown, outline: i < segs - 1 });
    seg.scale.set(1, 1.12, 1.55);
    seg.position.z = -0.026;
    j.add(seg);
    tail.push(j);
    parent = j;
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  let clock = localRandom() * 10; // só visual (o balanço do rabo e da cabeça), fora da lógica da luta
  return {
    root,
    head,
    update(dt, { gait = 0, crouch = 0, open = 0 } = {}) {
      clock += dt * (4 + gait * 11);
      for (const l of legs) l.hip.rotation.x = Math.sin(clock + l.phase) * 0.75 * gait;
      body.position.y = 0.44 - crouch * 0.12 + Math.abs(Math.sin(clock)) * 0.025 * gait;
      body.rotation.x = -crouch * 0.06;
      for (const l of legs) l.hip.position.y = -0.06 + crouch * 0.12 * (l.hip.position.z > 0 ? 1 : 0.6);
      neck.rotation.x = crouch * 0.35;
      head.rotation.x = Math.sin(clock * 0.37) * 0.06 * (1 - gait) - open * 0.15;
      head.rotation.y = Math.sin(clock * 0.23) * 0.3 * (1 - gait) * (1 - crouch);
      head.rotation.z = Math.sin(clock * 0.19) * 0.12 * (1 - gait) * (1 - crouch); // a cabeça de lado, curioso
      jaw.rotation.x = 0.12 + open * 0.6;
      // com medo (agachado) as orelhas DEITAM para trás; parado, uma delas mexe de vez em quando
      const twitch = Math.max(0, Math.sin(clock * 0.7)) ** 12 * 0.35 * (1 - crouch);
      for (const { ear, s } of ears) ear.rotation.set(-0.08 - crouch * 1.15 + (s > 0 ? twitch : 0), 0, s * (-0.18 - crouch * 0.4));
      // a cauda em foice sobre as costas balança; com medo ela desce entre as patas
      for (let i = 0; i < tail.length; i++) {
        tail[i].rotation.y = Math.sin(clock * 1.1 - i * 0.6) * (0.12 + gait * 0.18) * (1 - crouch);
        tail[i].rotation.x = crouch > 0.5 ? (i === 0 ? -0.9 : -0.1) : (i === 0 ? 1.0 : 0.38);
      }
    },
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}
