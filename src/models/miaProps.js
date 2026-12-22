import * as THREE from 'three';
import { part, toon, glowMat } from './rig.js';
import { LANTERN_GREEN, RADIO_BLUE } from '../config/shared.js';
export { LANTERN_GREEN, RADIO_BLUE };

// AS PEÇAS EM CÓDIGO DA MIA (Enigma do Medo; wiki "Mia", "Arsenal"). O corpo, a blusa e o cabelo vêm do Blender
// (tools/blender/char_mia.py); aqui os três itens do cânone:
//  - a ESPADA SOMBRIA (a lâmina preta de uma mão "completamente feita de sombras", que foi do Calisto), na mão direita;
//  - a LANTERNA DE LUZ PARANORMAL (o Cristal Paranormal dentro, a luz ESVERDEADA), no cinto à esquerda;
//  - o RÁDIO DO DÉJÀ VU (o rádio rachado com o brilho AZULADO nas rachaduras), no cinto atrás;
//  - (v6.0.0, remodel pelo cânone) a PISTOLA (o □) e o PÉ DE CABRA VERMELHO (o golpe para baixo), do "Arsenal" da wiki,
//    que só aparecem na mão enquanto são usados; e o INTERVENTUS (a espada) agora SE FORMA DAS SOMBRAS quando ela ataca e
//    se desfaz quando ela para ("uma lâmina preta ... que aparece e desaparece em pleno ar").
// Mesma empunhadura de models/ordoProps.js (o cabo atravessa o punho fechado; a lâmina vai para −Y).
const GRIP = -1.35;
const FIST = -0.06;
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

// a PISTOLA (arsenal da Mia: "arma de fogo padrão"): o ferrolho, o cano e a coronha, pretos (eixo -Y = cano, +Z = cima)
export function miaPistol() {
  const g = new THREE.Group();
  const grip = part(new THREE.BoxGeometry(0.03, 0.045, 0.1), 0x1a1a1e);
  grip.position.set(0, 0.004, -0.02);
  grip.rotation.x = -0.25;
  g.add(grip);
  const slide = part(new THREE.BoxGeometry(0.032, 0.17, 0.04), 0x24252a);
  slide.position.set(0, -0.055, 0.06);
  g.add(slide);
  const barrel = part(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 6), 0x0c0c0e);
  barrel.position.set(0, -0.145, 0.062);
  g.add(barrel);
  const guard = part(new THREE.TorusGeometry(0.02, 0.004, 4, 8, Math.PI), 0x1a1a1e);
  guard.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  guard.position.set(0, -0.03, 0.02);
  g.add(guard);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.155, 0.062);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  g.rotation.x = -0.1;
  g.position.y = -0.03;
  return g;
}

// o PÉ DE CABRA VERMELHO ("um pé de cabra, vermelho e simples"): a barra com o gancho e a ponta achatada
export function miaCrowbar() {
  const g = new THREE.Group();
  const red = 0xb82a20;
  // (v6.1.0) a barra era um cilindro de 2 cm: na câmera do jogo virava um FIO de 1 pixel ligando a mão ao tronco
  // (o "fio do cotovelo ao tronco" da revisão). Agora é grossa como um pé de cabra de verdade, com gancho e ponta legíveis.
  // (v6.4.1, dono: "o pé de cabra dela está ao contrário") a barra virada: o gancho na outra ponta
  const bar = part(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), red);
  bar.position.y = 0.17;
  g.add(bar);
  const hook = part(new THREE.TorusGeometry(0.055, 0.02, 6, 12, Math.PI * 0.9), red);
  hook.position.set(0.055, 0.45, 0);
  g.add(hook);
  const tip = part(new THREE.BoxGeometry(0.05, 0.07, 0.014), 0x8a8c90);
  tip.position.set(0.0, -0.13, 0);
  tip.rotation.z = -0.35;
  g.add(tip);
  return g;
}

// o INTERVENTUS SE FORMA E SE DESFAZ: cresce das sombras (escala + fumaça roxa) quando ela entra num golpe e some
// depois de ~1,4 s parada. O Pé de Cabra entra no lugar dele só no golpe que pede (strike.prop === 'crowbar').
const ARMED = new Set(['attack', 'special', 'ability', 'block', 'charging', 'dashing']);
const _hand = new THREE.Vector3();
const handBusy = (rig) => !!(
  (rig.props.pistol && rig.props.pistol.visible)
  || (rig.props.lanternHand && rig.props.lanternHand.visible)
);

function swordTicker(rig) {
  const sw = rig.props.shadowSword;
  const bar = rig.props.crowbar;
  let k = 0;
  let idle = 9;
  return (dt, f) => {
    const busy = handBusy(rig) || f.state === 'ranged';
    const strike = f.state === 'attack' && f.combo && f.combo.strike;
    const crow = !busy && !!(strike && strike.prop === 'crowbar');
    if (bar && bar.visible !== crow && f.state !== 'special') rig.showProp('crowbar', crow);
    idle = ARMED.has(f.state) && !crow && !busy ? 0 : idle + dt;
    const want = idle < 1.4 && !busy ? 1 : 0;
    const was = k;
    k += (want - k) * Math.min(1, dt * (want ? 14 : 3.5));
    if (want && was < 0.08 && k >= 0.08 && f.world && f.world.fx) {
      // o estalo de sombra quando a lâmina aparece na mão
      sw.getWorldPosition(_hand);
      f.world.fx.burst(_hand, { count: 10, color: 0x3a1a5a, speed: 1.6, life: 0.4, size: 0.12, up: 0.4 });
    }
    sw.scale.setScalar(Math.max(0.001, k));
    if (!busy && !crow) sw.visible = k > 0.02;
    else sw.visible = false;
  };
}

// O PÉ DE CABRA (cânone, Enigma do Medo: "uma arma que ela sentia que usaria pela investigação inteira") é a arma da
// Mia de sempre: fica na mão o tempo todo (some só enquanto a pistola ou a lanterna estão na mão). O Interventus só vem no Outro Final.
function crowbarTicker(rig) {
  return (dt, f) => {
    const want = f.state !== 'ranged' && !handBusy(rig);
    if (rig.props.crowbar.visible !== want) rig.showProp('crowbar', want);
  };
}

// form: a Mia depois do OUTRO FINAL (forms/mia_outro_final.js) — o Interventus aparecendo e sumindo no ar e as duas
// mechas brancas (cânone: aparecem depois do Outro Final). A Mia de sempre esconde as mechas.
export function addMiaProps(rig, { outro = false } = {}) {
  const sword = inFist(shadowSword());
  rig.sockets.handR.add(sword);
  rig.props.shadowSword = sword;
  const pistol = miaPistol();
  pistol.visible = false;
  rig.sockets.handR.add(pistol);
  rig.props.pistol = pistol;
  rig.muzzle = pistol.userData.muzzle;
  // (dono, 2026-12-13: "pé de cabra em posição errada") com a pegada das outras armas a barra saía para TRÁS da mão,
  // atravessando as costas; meia volta a mais e ela aponta para a frente, como quem empunha um porrete
  const crowbar = inFist(miaCrowbar(), GRIP + Math.PI);
  crowbar.visible = !outro; // a Mia de sempre já nasce com ele na mão (o retrato e a seleção mostram)
  rig.sockets.handR.add(crowbar);
  rig.props.crowbar = crowbar;
  const lanternHand = paranormalLantern();
  lanternHand.position.set(0, -0.02, 0.02);
  lanternHand.visible = false;
  rig.sockets.handR.add(lanternHand);
  rig.props.lanternHand = lanternHand;
  if (outro) (rig.tickers || (rig.tickers = [])).push(swordTicker(rig));
  else {
    sword.visible = false;
    (rig.tickers || (rig.tickers = [])).push(crowbarTicker(rig));
  }
  if (rig.props.streaks) rig.showProp('streaks', outro);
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

export const addMiaOutroProps = (rig) => addMiaProps(rig, { outro: true });

// CALISTO DE ENIGMA DO MEDO (characters/calisto_enigma.js): o INTERVENTUS era dele (wiki: "uma espada formada de
// sombras, que aparece e desaparece em pleno ar") — a mesma lâmina que se forma e se desfaz, e a pistola (arma de fogo
// padrão, cânone) que só aparece no □. O Calisto de SDOL não tem arma (characters/calisto.js).
export function addCalistoEnigmaProps(rig) {
  const sword = inFist(shadowSword());
  rig.sockets.handR.add(sword);
  rig.props.shadowSword = sword;
  const pistol = miaPistol();
  pistol.visible = false;
  rig.sockets.handR.add(pistol);
  rig.props.pistol = pistol;
  rig.muzzle = pistol.userData.muzzle;
  (rig.tickers || (rig.tickers = [])).push(swordTicker(rig));
}
