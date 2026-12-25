import * as THREE from 'three';
import { part, toon, glowMat } from './rig.js';
import { SPEAR_REST } from '../config/shared.js';
import { spear } from './ordoWeapons.js';
import { woodAxe, maedbHatchet } from './weapons.js';
import { MATERIAL_TEXTURES } from './textures.js';
import { cloneMat } from './glbRig.js';

// AS PEÇAS EM CÓDIGO DA VIGÍLIA (Treb Ciach, 890; lore/A-VIGILIA.md). O corpo, o manto, o cabelo e a fantasia vêm do
// Blender (tools/blender/char_bran.py); aqui as armas: a lança "JUSTIÇA" (cabo de madeira, ponta de metal), o BROQUEL
// com umbo e as AZAGAIAS na bainha do cinto. Mesma empunhadura de models/ordoProps.js (o cabo atravessa o punho).
const GRIP_HEAVY = -1.15;
const FIST = -0.06;
// a PEGADA DE FACA do resto do elenco (models/props.js GRIP): com 0 a lâmina saía do punho para trás, como um bastão
// (dono, 2026-11-28: "a faca da zuri está segurada errada, erro antigo" — a adaga do Gwayne tinha o mesmo erro)
const KNIFE_GRIP = -1.35;
const WOOD = 0x6a4a30;
const IRON = 0x8a8a88;
const LEATHER = 0x4a3020;

function inFist(obj, tilt) {
  obj.rotation.x = tilt;
  obj.position.y += FIST;
  return obj;
}

// o BROQUEL (cânone): escudo redondo e pequeno de madeira, aro e UMBO de ferro no meio. Mesma convenção do escudo do
// Cornelius: o disco no plano YZ, a face para fora em +X, a alça na origem
export function broquel() {
  const g = new THREE.Group();
  const wood = part(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 22), WOOD);
  wood.rotation.z = Math.PI / 2;
  g.add(wood);
  // as tábuas: riscos escuros verticais na face
  for (const z of [-0.09, 0, 0.09]) {
    const line = part(new THREE.BoxGeometry(0.004, 0.4 - Math.abs(z) * 1.6, 0.006), 0x3a2818);
    line.position.set(0.016, 0, z + 0.045);
    g.add(line);
  }
  const rim = part(new THREE.TorusGeometry(0.22, 0.014, 6, 28), IRON);
  rim.rotation.y = Math.PI / 2;
  g.add(rim);
  const boss = part(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x9a9a98);
  boss.rotation.z = -Math.PI / 2;
  boss.position.x = 0.015;
  g.add(boss);
  const ring = part(new THREE.TorusGeometry(0.075, 0.01, 5, 18), 0x5a5a58);
  ring.rotation.y = Math.PI / 2;
  ring.position.x = 0.016;
  g.add(ring);
  g.position.set(0.05, 0.06, 0);
  const out = new THREE.Group();
  out.add(g);
  return out;
}

// ================================================================ AS ARMAS DA VIGÍLIA (o arsenal sob a Árvore Anciã)
// Cânone (wiki, A Vigília ep. 3): no Samhain eles lutam com as armas do arsenal — "Mael rasgando-os com uma das LÂMINAS
// DA VIGÍLIA, Bran perfurando vários com a LANÇA DA VIGÍLIA e Eileen se protegendo com o ESCUDO". Pedido do dono
// (2026-11-28): nas formas transformadas, o Bran usa a lança da Vigília, o Gwayne as flechas da Vigília e o Mael a
// espada e o escudo da Vigília. PROPOSTA: a forma de cada peça (aço claro, bronze, o sol da Chama de Proteção gravado).
const VSTEEL = 0xd8dce0;
const BRONZE = 0xb08a3a;
const DARKWOOD = 0x3a2a1e;
const SUNGLOW = 0xffd86a;

// o SOL DA CHAMA (PROPOSTA de emblema): o disco e os raios, de bronze, no plano YZ com a face em +X
function sunEmblem(r) {
  const g = new THREE.Group();
  const disc = part(new THREE.CylinderGeometry(r * 0.38, r * 0.38, 0.012, 16), BRONZE);
  disc.rotation.z = Math.PI / 2;
  g.add(disc);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const ray = part(new THREE.ConeGeometry(r * 0.1, r * 0.5, 4), BRONZE);
    ray.position.set(0, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    ray.rotation.x = a;
    g.add(ray);
  }
  return g;
}

// a LANÇA DA VIGÍLIA: mais longa que a Justiça, a haste escura com anéis de bronze, a ponta larga de folha em aço
// claro com a nervura e as abas de bronze, a fita vermelha. Mesma convenção da spear(): o cabo na origem, a ponta em −Y
export function vigiliaSpear() {
  const g = new THREE.Group();
  const shaft = part(new THREE.CylinderGeometry(0.016, 0.018, 2.05, 8), DARKWOOD);
  shaft.position.y = -0.6;
  g.add(shaft);
  for (const y of [0.25, -0.2, -0.95, -1.5]) {
    const band = part(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 8), BRONZE);
    band.position.y = y;
    g.add(band);
  }
  const s = new THREE.Shape();
  s.moveTo(-0.014, 0);
  s.quadraticCurveTo(-0.075, -0.12, 0, -0.36);
  s.quadraticCurveTo(0.075, -0.12, 0.014, 0);
  s.lineTo(-0.014, 0);
  const head = part(new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false }), 0, { mat: toon(VSTEEL) });
  head.position.set(0, -1.62, -0.005);
  g.add(head);
  const rib = part(new THREE.BoxGeometry(0.008, 0.3, 0.016), BRONZE);
  rib.position.y = -1.78;
  g.add(rib);
  const lugs = part(new THREE.BoxGeometry(0.13, 0.025, 0.02), BRONZE);
  lugs.position.y = -1.6;
  g.add(lugs);
  const ribbon = part(new THREE.BoxGeometry(0.006, 0.26, 0.05), 0x9a1a1a);
  ribbon.position.set(0.02, -1.48, 0.02);
  ribbon.rotation.z = 0.25;
  g.add(ribbon);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), glowMat(SUNGLOW, 0.3));
  glow.position.y = -1.9;
  g.add(glow);
  g.userData.tip = glow;
  return g;
}

// a LÂMINA DA VIGÍLIA (a espada do Mael): lâmina reta de aço claro, guarda de bronze em cruz, o cabo de couro e o
// pomo com o sol. Sai da mão pelo −Y, como a machadinha
export function vigiliaBlade() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.017, 0.019, 0.17, 7), LEATHER);
  grip.position.y = 0.01;
  g.add(grip);
  const pommel = part(new THREE.SphereGeometry(0.03, 8, 6), BRONZE);
  pommel.position.y = 0.11;
  g.add(pommel);
  const guard = part(new THREE.BoxGeometry(0.03, 0.03, 0.2), BRONZE);
  guard.position.y = -0.085;
  g.add(guard);
  const blade = part(new THREE.BoxGeometry(0.012, 0.66, 0.055), 0, { mat: toon(VSTEEL) });
  blade.position.y = -0.43;
  g.add(blade);
  const fuller = part(new THREE.BoxGeometry(0.014, 0.5, 0.012), 0x9aa0a8);
  fuller.position.y = -0.38;
  g.add(fuller);
  const tip = part(new THREE.ConeGeometry(0.039, 0.1, 4), 0, { mat: toon(VSTEEL) });
  tip.rotation.x = Math.PI;
  tip.scale.x = 0.3;
  tip.position.y = -0.81;
  g.add(tip);
  return g;
}

// o ESCUDO DA VIGÍLIA: redondo e maior que o broquel, tábuas escuras, aro de bronze e o SOL DA CHAMA na face.
// Mesma convenção do broquel (o disco no plano YZ, a face em +X, a alça na origem)
export function vigiliaShield() {
  const g = new THREE.Group();
  const wood = part(new THREE.CylinderGeometry(0.3, 0.3, 0.035, 26), 0x4a3424);
  wood.rotation.z = Math.PI / 2;
  g.add(wood);
  const rim = part(new THREE.TorusGeometry(0.3, 0.018, 6, 32), BRONZE);
  rim.rotation.y = Math.PI / 2;
  g.add(rim);
  const sun = sunEmblem(0.22);
  sun.position.x = 0.02;
  g.add(sun);
  const boss = part(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), VSTEEL);
  boss.rotation.z = -Math.PI / 2;
  boss.position.x = 0.024;
  g.add(boss);
  g.position.set(0.05, 0.06, 0);
  const out = new THREE.Group();
  out.add(g);
  return out;
}

// uma AZAGAIA: lança curta de arremesso (cabo fino, ponta de ferro em folha)
function azagaia() {
  const g = new THREE.Group();
  const shaft = part(new THREE.CylinderGeometry(0.009, 0.01, 0.78, 6), WOOD);
  g.add(shaft);
  const tip = part(new THREE.ConeGeometry(0.022, 0.12, 4), IRON, { mat: toon(0xc8c4c0) });
  tip.position.y = 0.45;
  g.add(tip);
  return g;
}

// BRAN: a "Justiça" na direita (segurada no terço de trás), o broquel no braço esquerdo, as azagaias na bainha do lado
// direito do quadril. A fantasia (máscara de corvo e penas) fica guardada: só a forma O Inquebrável liga
export function addBranProps(rig, { vigilia = false } = {}) {
  const sp = vigilia ? vigiliaSpear() : spear(0x9aa4b4); // O Inquebrável luta com a LANÇA DA VIGÍLIA (cânone, ep. 3)
  inFist(sp, GRIP_HEAVY);
  rig.sockets.handR.add(sp);
  rig.props.spear = sp;
  rig.gripProp = { obj: sp, base: sp.rotation.x, rest: SPEAR_REST }; // os golpes de lança giram a pegada (Animator.updateGrip)
  // o broquel segurado pela alça do meio: o punho atrás do umbo, a face para a frente na guarda de lança (idle_spear).
  // Rotação e posição achadas na pose da guarda (a face do broquel virada para a frente do corpo)
  const sh = broquel();
  sh.rotation.set(1.467, -1.121, 0);
  sh.position.set(0.03, -0.065, -0.013);
  rig.sockets.handL.add(sh);
  rig.props.shield = sh;
  // a bainha com três azagaias, de pé atrás do quadril direito, as pontas para cima
  const quiver = new THREE.Group();
  const sheath = part(new THREE.CylinderGeometry(0.045, 0.035, 0.42, 8), LEATHER);
  quiver.add(sheath);
  for (let k = 0; k < 3; k++) {
    const a = azagaia();
    a.position.set((k - 1) * 0.025, 0.2, (k % 2) * 0.02);
    a.rotation.z = (k - 1) * 0.06;
    quiver.add(a);
  }
  quiver.position.set(-0.24, -0.05, -0.12);
  quiver.rotation.set(-0.25, 0, 0.12);
  rig.attach('hips', quiver);
  rig.props.azagaias = quiver;
  for (const p of ['crowMask', 'feathers']) if (rig.props[p]) rig.showProp(p, false);
}

// O INQUEBRÁVEL: o mesmo Bran com a fantasia de corvo do Samhain — a máscara e as penas ligadas; o cabelo, a barba, a
// gola de pelo e as franjas somem por baixo
export function addBranInquebravelProps(rig) {
  addBranProps(rig, { vigilia: true });
  for (const p of ['crowMask', 'feathers']) if (rig.props[p]) rig.showProp(p, true);
  for (const p of ['hair', 'fur']) if (rig.props[p]) rig.showProp(p, false);
}

// a MACHADINHA do Mael (cânone: no cinto): cabo curto de madeira, cabeça de ferro com o fio claro. Como as outras armas
// do jogo, sai da mão pelo −Y (a cabeça na ponta, longe do punho)
function machadinha() {
  const g = new THREE.Group();
  const haft = part(new THREE.CylinderGeometry(0.016, 0.019, 0.46, 7), WOOD);
  haft.position.y = -0.16;
  g.add(haft);
  const head = part(new THREE.BoxGeometry(0.034, 0.11, 0.16), IRON);
  head.position.set(0, -0.34, 0.07);
  g.add(head);
  const edge = part(new THREE.BoxGeometry(0.014, 0.16, 0.03), 0xd8d4d0, { mat: toon(0xd8d4d0) });
  edge.position.set(0, -0.34, 0.16);
  g.add(edge);
  const wrap = part(new THREE.CylinderGeometry(0.021, 0.021, 0.1, 7), LEATHER);
  wrap.position.y = -0.02;
  g.add(wrap);
  return g;
}

// MAEL: a machadinha na direita (a lâmina para a frente). A fantasia (máscara de casca, gola de folhas e capa) fica
// guardada: só a forma Herói da Vigília liga
export function addMaelProps(rig) {
  const h = machadinha();
  inFist(h, 0);
  // orientação achada a partir do punho na guarda (idle_fist): o cabo sobe na vertical, um pouco para a frente, e o FIO
  // aponta para o adversário (dono, 2026-11-27: "o machado do mael ainda esta com a lamina virada para trás" — com o
  // inFist(-1.3) o cabo deitava para trás rumo à cabeça e o fio olhava para o rosto dele)
  h.rotation.set(2.92, 0.142, -3.013);
  rig.sockets.handR.add(h);
  rig.props.hatchet = h;
  for (const p of ['woodMask', 'leafCollar', 'heroCloak']) if (rig.props[p]) rig.showProp(p, false);
}

// HERÓI DA VIGÍLIA: o mesmo Mael com a fantasia do Samhain ligada; o cabelo (e a coroa de galhos) some sob a máscara
export function addMaelHeroiProps(rig) {
  addMaelProps(rig);
  // A LÂMINA E O ESCUDO DA VIGÍLIA (cânone, ep. 3: "Mael rasgando-os com uma das lâminas da Vigília"; o escudo, pedido do
  // dono 2026-11-28): a espada no lugar da machadinha (a mesma pegada) e o escudo no braço esquerdo, como o broquel do Bran
  const h = rig.props.hatchet;
  const b = vigiliaBlade();
  b.rotation.copy(h.rotation);
  b.position.copy(h.position);
  h.parent.add(b);
  h.parent.remove(h);
  rig.props.hatchet = b;
  rig.props.blade = b;
  const sh = vigiliaShield();
  // a face para a frente do corpo na guarda de punho do Mael (idle_fist; calculada na pose, como a do broquel)
  sh.rotation.set(0.311, -1.259, -2.378);
  sh.position.set(0.03, -0.065, -0.013);
  rig.sockets.handL.add(sh);
  rig.props.shield = sh;
  for (const p of ['woodMask', 'leafCollar', 'heroCloak']) if (rig.props[p]) rig.showProp(p, true);
  if (rig.props.hair) rig.showProp('hair', false);
}

// o ARCO DA GWYNETH (cânone: era da irmã gêmea): RECURVO largo de madeira, o couro avermelhado costurado nos braços e o
// pano AZUL na empunhadura. Mesma convenção do arco da Amalia: a empunhadura na origem, os braços ao longo de ±Z,
// curvando para +Y e as pontas voltando para −Y (o recurvo); a corda de ponta a ponta
export function gwayneBow() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 8), 0x4a6aa0); // o pano azulado
  grip.rotation.x = Math.PI / 2;
  g.add(grip);
  const tips = [];
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      // sobe para trás até 80% do braço e as pontas viram para a frente (o recurvo)
      const y = 0.16 * k * k - (k > 0.78 ? (k - 0.78) * (k - 0.78) * 2.6 : 0) + 0.02;
      pts.push(new THREE.Vector3(0, y, s * (0.07 + 0.52 * k)));
    }
    const limb = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.017, 6), 0x6a4426);
    limb.scale.x = 0.7;
    g.add(limb);
    // o couro avermelhado costurado logo depois da empunhadura
    const wrap = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, 4)), 8, 0.021, 6), 0x8a2e22);
    wrap.scale.x = 0.75;
    g.add(wrap);
    tips.push(pts[10]);
  }
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, Math.abs(tips[0].z - tips[1].z), 4), new THREE.MeshBasicMaterial({ color: 0xd8d0c0 }));
  str.rotation.x = Math.PI / 2;
  str.position.set(0, tips[0].y, 0);
  g.add(str);
  return g;
}

// a ADAGA do Gwayne (cânone: no cinto): lâmina curta de ferro, guarda reta e o cabo de couro. Sai da mão pelo −Y
function adaga() {
  const g = new THREE.Group();
  const hilt = part(new THREE.CylinderGeometry(0.014, 0.016, 0.1, 6), LEATHER);
  hilt.position.y = 0.02;
  g.add(hilt);
  const guard = part(new THREE.BoxGeometry(0.02, 0.016, 0.08), IRON);
  guard.position.y = -0.04;
  g.add(guard);
  const blade = part(new THREE.BoxGeometry(0.008, 0.2, 0.034), 0xd0ccc8, { mat: toon(0xd0ccc8) });
  blade.position.y = -0.14;
  g.add(blade);
  const tip = part(new THREE.ConeGeometry(0.02, 0.05, 4), 0xd0ccc8, { mat: toon(0xd0ccc8) });
  tip.rotation.x = Math.PI;
  tip.scale.x = 0.4;
  tip.position.y = -0.265;
  g.add(tip);
  return g;
}

// GWAYNE: o arco da Gwyneth na esquerda e a adaga na direita, a lâmina para baixo (pegada de punhal). A fantasia
// (crânio, pele e poncho) fica guardada: só a forma O Morto que Caminha liga
export function addGwayneProps(rig) {
  const bow = gwayneBow();
  rig.sockets.handL.add(bow);
  rig.props.bow = bow;
  const d = adaga();
  inFist(d, KNIFE_GRIP);
  rig.sockets.handR.add(d);
  rig.props.dagger = d;
  for (const p of ['skullMask', 'pelt', 'poncho']) if (rig.props[p]) rig.showProp(p, false);
}

// O MORTO QUE CAMINHA: o mesmo Gwayne com a fantasia do Samhain — o crânio de lobo, a pele cinza e o poncho
// esfarrapado; o cabelo, a trança e a gola do capuz somem por baixo
export function addGwayneMortoProps(rig) {
  addGwayneProps(rig);
  for (const p of ['skullMask', 'pelt', 'poncho']) if (rig.props[p]) rig.showProp(p, true);
  for (const p of ['hair', 'hoodCowl']) if (rig.props[p]) rig.showProp(p, false);
}

// a FACA da Zuri (cânone: a arma dela é uma faca): a lâmina curta de ferro e o cabo de madeira; na forma Guerreira da
// Vigília, a FACA DA VIGÍLIA (aço claro, guarda e pomo de bronze). Sai da mão pelo −Y, como a adaga do Gwayne
function zuriKnife(vigilia = false) {
  const g = new THREE.Group();
  const hilt = part(new THREE.CylinderGeometry(0.014, 0.016, 0.1, 6), vigilia ? LEATHER : WOOD);
  hilt.position.y = 0.02;
  g.add(hilt);
  if (vigilia) {
    const pommel = part(new THREE.SphereGeometry(0.02, 8, 6), BRONZE);
    pommel.position.y = 0.075;
    g.add(pommel);
    const guard = part(new THREE.BoxGeometry(0.022, 0.018, 0.09), BRONZE);
    guard.position.y = -0.04;
    g.add(guard);
  }
  const col = vigilia ? VSTEEL : 0xb8b4ae;
  const blade = part(new THREE.BoxGeometry(0.008, vigilia ? 0.24 : 0.17, 0.032), col, { mat: toon(col) });
  blade.position.y = vigilia ? -0.16 : -0.12;
  g.add(blade);
  const tip = part(new THREE.ConeGeometry(0.018, 0.05, 4), col, { mat: toon(col) });
  tip.rotation.x = Math.PI;
  tip.scale.x = 0.4;
  tip.position.y = vigilia ? -0.305 : -0.23;
  g.add(tip);
  return g;
}

// ZURI: a faca na direita, a lâmina para baixo. A fantasia (o crânio de cervo, o capuz com o cachecol e a capa
// esfarrapada) fica guardada: só a forma Guerreira da Vigília liga
// (dono, 2026-11-28: "na forma transformada eileen e zuri usam a espada da vigília"): a Lâmina da Vigília na direita,
// no lugar da arma de todo dia — o cabo atravessa o punho e a lâmina sobe para a frente, como a do Mael Herói
export const SWORD_ROT = [2.92, 0.142, -3.013];
function swapForSword(rig, key) {
  const old = rig.props[key];
  const b = vigiliaBlade();
  b.rotation.set(...SWORD_ROT);
  b.position.y = FIST;
  old.parent.add(b);
  old.parent.remove(old);
  rig.props[key] = b;
  rig.props.blade = b;
}
export function addZuriProps(rig, { vigilia = false } = {}) {
  const k = zuriKnife(vigilia);
  inFist(k, KNIFE_GRIP);
  rig.sockets.handR.add(k);
  rig.props.knife = k;
  for (const p of ['deerMask', 'cowl', 'robe']) if (rig.props[p]) rig.showProp(p, false);
}

// GUERREIRA DA VIGÍLIA: a fantasia do Samhain — o crânio de cervo com a galhada, o capuz e a capa; as tranças e o manto
// somem por baixo; a faca vira a Espada da Vigília
export function addZuriGuerreiraProps(rig) {
  addZuriProps(rig, { vigilia: true });
  swapForSword(rig, 'knife');
  for (const p of ['deerMask', 'cowl', 'robe']) if (rig.props[p]) rig.showProp(p, true);
  for (const p of ['hair', 'mantle']) if (rig.props[p]) rig.showProp(p, false);
}

// a FOICE da Eileen (a apicultora: a foice de colher do campo): cabo curto de madeira e a lâmina curva de latão; na
// fantasia, a lâmina de aço claro da Vigília. Mesma convenção da machadinha do Mael (o cabo pelo −Y, o fio em +Z)
function sickle(vigilia = false) {
  const g = new THREE.Group();
  const HAFT = 0.2;
  const haft = part(new THREE.CylinderGeometry(0.017, 0.02, HAFT, 7), vigilia ? DARKWOOD : WOOD);
  haft.position.y = -HAFT / 2 + 0.03;
  g.add(haft);
  const ferrule = part(new THREE.CylinderGeometry(0.023, 0.023, 0.035, 8), vigilia ? BRONZE : IRON);
  ferrule.position.y = -HAFT + 0.03;
  g.add(ferrule);
  // a LÂMINA: sai do fim do cabo, desce, curva para a frente (+Z) e volta em C com a ponta para o lado da mão; o fio é a
  // parte de DENTRO do C. Desenhada no plano (z, y) e extrudada fina
  const col = vigilia ? VSTEEL : 0xc8a050;
  const y0 = -HAFT + 0.02;
  const R0 = 0.17;
  const C = { z: R0, y: y0 };
  const N = 22;
  const END = 3.45;
  const outer = [];
  const inner = [];
  for (let i = 0; i <= N; i++) {
    const f = (i / N) * END;
    const w = 0.055 * (1 - i / N) ** 0.8 + 0.002; // larga perto do cabo, afinando até a ponta
    const dz = -Math.cos(f);
    const dy = -Math.sin(f);
    outer.push([C.z + dz * R0, C.y + dy * R0]);
    inner.push([C.z + dz * (R0 - w), C.y + dy * (R0 - w)]);
  }
  const sh = new THREE.Shape();
  sh.moveTo(outer[0][0], outer[0][1]);
  for (const [z, y] of outer.slice(1)) sh.lineTo(z, y);
  for (const [z, y] of inner.reverse()) sh.lineTo(z, y);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false });
  geo.translate(0, 0, -0.004);
  geo.rotateY(-Math.PI / 2); // o x do desenho vira o z da arma
  const blade = new THREE.Mesh(geo, toon(col));
  blade.castShadow = true;
  g.add(blade);
  // o fio claro na parte de dentro
  const edgePts = inner.map(([z, y]) => new THREE.Vector3(0, y, z));
  const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts), 24, 0.004, 4), toon(0xf0ece4));
  g.add(edge);
  return g;
}

// EILEEN: a foice na direita (o fio para a frente, como a machadinha do Mael); a do cinto some. A fantasia (o saco
// costurado, os galhos e o capuz preto) fica guardada
export function addEileenProps(rig, { vigilia = false } = {}) {
  // a lua virada para o lado de fora (o adversário), não para o rosto dela
  const blade = sickle(vigilia);
  blade.rotation.y = Math.PI;
  const s = new THREE.Group();
  s.add(blade);
  // (dono, 2026-11-28: "posição da foice deve ser ajustada"): o cabo sai do punho para a frente, como as facas do elenco,
  // e a lua da lâmina curva para cima e volta na direção dela, o fio de dentro olhando para o adversário
  inFist(s, KNIFE_GRIP);
  rig.sockets.handR.add(s);
  rig.props.sickle = s;
  if (rig.props.sickleBelt) rig.showProp('sickleBelt', false);
  for (const p of ['sackMask', 'twigs', 'blackHood']) if (rig.props[p]) rig.showProp(p, false);
}

// EILEEN — A SOBREVIVENTE (a fantasia; nome do dono, 2026-11-28): o saco costurado com os galhos e o capuz preto;
// o capuz amarelo e a franja somem. Cânone (ep. 3): "Eileen se protegendo com o ESCUDO" — o Escudo da Vigília no braço
// esquerdo, na mesma pegada do Mael Herói, e a foice de aço da Vigília
export function addEileenFantasiaProps(rig) {
  addEileenProps(rig, { vigilia: true });
  swapForSword(rig, 'sickle');
  const sh = vigiliaShield();
  sh.rotation.set(0.311, -1.259, -2.378);
  sh.position.set(0.03, -0.065, -0.013);
  sh.scale.setScalar(0.85);
  rig.sockets.handL.add(sh);
  rig.props.shield = sh;
  for (const p of ['sackMask', 'twigs', 'blackHood']) if (rig.props[p]) rig.showProp(p, true);
  for (const p of ['hood', 'crown']) if (rig.props[p]) rig.showProp(p, false);
}

// MAEDB (A Vigília, a lenhadora; lore/A-VIGILIA.md): o MACHADO DE LENHADORA na direita (PROPOSTA; mesma pegada do
// machado do Aguiar) e a MACHADINHA presa no cinto, na frente do lado esquerdo (cânone: a arte da wiki). Quando ela
// arremessa a machadinha (□), a do cinto some até voltar.
export function addMaedbProps(rig) {
  const axe = woodAxe();
  inFist(axe, GRIP_HEAVY);
  rig.sockets.handR.add(axe);
  rig.props.axe = axe;
  const h = maedbHatchet();
  h.rotation.set(0.25, 0.4, 0.15);
  h.position.set(0.09, 0.02, 0.1);
  rig.sockets.hip.add(h);
  rig.props.hatchetBelt = h;
}

// A ASSOMBRAÇÃO DE MAEDB (a Transformação; a arte da wiki "Assombração de Maedb"): a mesma Maedb, mas o corpo inteiro
// vira o ESPÍRITO AZUL-CLARO translúcido das Assombrações do Samhain — a túnica de retalhos ainda aparece por baixo do
// azul — e as mãos e o cabelo soltam chamas frias. As armas também viram espírito.
const GHOST = new THREE.Color(0x9ad8ff);
const ghostMats = new WeakMap();
function ghostly(mat) {
  if (ghostMats.has(mat)) return ghostMats.get(mat);
  const m = mat.clone();
  // a textura colorida (a camisa de retalhos) vira um fantasma liso; o rosto mantém os olhos
  if (m.map && !/face/i.test(mat.name || '')) m.map = null;
  if (m.color) m.color.lerp(GHOST, 0.8);
  if ('emissive' in m) { m.emissive = new THREE.Color(0x1e5a8a); m.emissiveIntensity = 0.55; }
  m.transparent = true;
  m.opacity = 0.78;
  ghostMats.set(mat, m);
  return m;
}
// o corpo inteiro vira espírito (as malhas do .glb e as armas em código) e as chamas frias nas mãos e na cabeça
function ghostify(rig) {
  rig.root.traverse((o) => {
    if (!o.isMesh || !o.material || o.userData.isOutline) return;
    o.material = Array.isArray(o.material) ? o.material.map(ghostly) : ghostly(o.material);
  });
  // as chamas frias das mãos e da cabeça (os cabelos se desfazendo), presas nos soquetes
  for (const [sock, n, r] of [['handL', 4, 0.07], ['handR', 4, 0.07], ['head', 6, 0.13]]) {
    if (!rig.sockets[sock]) continue;
    const fl = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = part(new THREE.ConeGeometry(0.03, sock === 'head' ? 0.2 : 0.14, 5), 0, { mat: glowMat(0xbfe8ff, 0.55), outline: false, castShadow: false });
      c.position.set(Math.cos(a) * r, sock === 'head' ? 0.24 : 0.02, Math.sin(a) * r - (sock === 'head' ? 0.04 : 0));
      c.rotation.z = Math.cos(a) * 0.3;
      c.rotation.x = -Math.sin(a) * 0.3;
      fl.add(c);
    }
    rig.sockets[sock].add(fl);
  }
}
// v6.1.0: o Cathal e o Tadg também viram Assombração (forms/vigilia_ghosts.js) — a arma de cada um vira espírito junto
export function addCathalAssombracaoProps(rig) {
  addCathalProps(rig);
  ghostify(rig);
}
export function addTadgAssombracaoProps(rig) {
  addTadgProps(rig);
  ghostify(rig);
}
export function addMaedbAssombracaoProps(rig) {
  addMaedbProps(rig);
  ghostify(rig);
}

// a ESPADA PEQUENA do Fergus (cânone, arte "Espada e Bainha"): lâmina curta e larga de ferro, a guarda reta, o cabo de
// couro e o pomo redondo. Mesma convenção da Lâmina da Vigília (o cabo na origem, a lâmina pelo −Y)
export function fergusSword() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.016, 0.018, 0.13, 7), LEATHER);
  grip.position.y = 0.01;
  g.add(grip);
  const pommel = part(new THREE.SphereGeometry(0.026, 8, 6), IRON);
  pommel.position.y = 0.09;
  g.add(pommel);
  const guard = part(new THREE.BoxGeometry(0.026, 0.026, 0.15), IRON);
  guard.position.y = -0.065;
  g.add(guard);
  const blade = part(new THREE.BoxGeometry(0.011, 0.44, 0.05), 0, { mat: toon(0xc8ccd0) });
  blade.position.y = -0.3;
  g.add(blade);
  const fuller = part(new THREE.BoxGeometry(0.013, 0.32, 0.01), 0x8a9098);
  fuller.position.y = -0.27;
  g.add(fuller);
  const tip = part(new THREE.ConeGeometry(0.036, 0.08, 4), 0, { mat: toon(0xc8ccd0) });
  tip.rotation.x = Math.PI;
  tip.scale.x = 0.3;
  tip.position.y = -0.56;
  g.add(tip);
  return g;
}

// o ESCUDO PEQUENO do Fergus (cânone, arte "Escudo"): a face de METAL, a BORDA DE MADEIRA e o UMBO no meio. Mesma
// convenção do broquel (o disco no plano YZ, a face em +X, a alça na origem)
export function fergusShield() {
  const g = new THREE.Group();
  const face = part(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 24), 0, { mat: toon(0x9aa0a6) });
  face.rotation.z = Math.PI / 2;
  g.add(face);
  const rim = part(new THREE.TorusGeometry(0.2, 0.024, 6, 28), WOOD);
  rim.rotation.y = Math.PI / 2;
  g.add(rim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rivet = part(new THREE.SphereGeometry(0.01, 6, 4), IRON, { outline: false });
    rivet.position.set(0.014, Math.cos(a) * 0.16, Math.sin(a) * 0.16);
    g.add(rivet);
  }
  const boss = part(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, { mat: toon(0xc0c4c8) });
  boss.rotation.z = -Math.PI / 2;
  boss.position.x = 0.014;
  g.add(boss);
  g.position.set(0.05, 0.06, 0);
  const out = new THREE.Group();
  out.add(g);
  return out;
}

// FERGUS (A Vigília; lore/A-VIGILIA.md): a espada pequena na direita (a pegada da Lâmina da Vigília) e o escudo pequeno
// no braço esquerdo (a pegada do escudo do Mael Herói); a BAINHA de couro vazia fica pendurada na frente do cinto
export function addFergusProps(rig) {
  const sw = fergusSword();
  sw.rotation.set(...SWORD_ROT);
  sw.position.y = FIST;
  rig.sockets.handR.add(sw);
  rig.props.blade = sw;
  const sh = fergusShield();
  sh.rotation.set(0.311, -1.259, -2.378);
  sh.position.set(0.03, -0.065, -0.013);
  rig.sockets.handL.add(sh);
  rig.props.shield = sh;
  const sheath = new THREE.Group();
  const body = part(new THREE.BoxGeometry(0.03, 0.46, 0.075), 0x5a3420);
  body.position.y = -0.23;
  sheath.add(body);
  const chape = part(new THREE.ConeGeometry(0.045, 0.07, 4), IRON);
  chape.rotation.x = Math.PI;
  chape.scale.x = 0.5;
  chape.position.y = -0.48;
  sheath.add(chape);
  for (const y of [-0.05, -0.3]) {
    const band = part(new THREE.BoxGeometry(0.036, 0.025, 0.082), LEATHER);
    band.position.y = y;
    sheath.add(band);
  }
  sheath.rotation.set(0.12, 0, 0.12);
  sheath.position.set(0.05, -0.02, 0.15);
  rig.sockets.hip.add(sheath);
  rig.props.sheath = sheath;
}

// A ASSOMBRAÇÃO DE FERGUS (a arte da wiki "Assombrado"): o mesmo Fergus SEM O MANTO, todo em azul translúcido, com a
// espada e o escudo de espírito e as chamas frias
export function addFergusAssombracaoProps(rig) {
  addFergusProps(rig);
  if (rig.props.cloak) rig.showProp('cloak', false);
  ghostify(rig);
}

// o CAJADO DO MARBAN (cânone; a arte da wiki, de frente): um galho TORTO e nodoso da altura do peito, o CASTÃO de nó em
// cima (a mão dele descansa por cima), o PANO BRANCO enrolado logo abaixo e a AMETISTA bruta PENDURADA num cordão.
// Segurado como bengala (idle_nubi, como a do Damir): o castão na origem, o pé pelo −Y até o chão
const STAFF_WOOD = 0x8a5a32;
const STAFF_DARK = 0x5a3a20;
export function marbanStaff({ dead = false } = {}) {
  const g = new THREE.Group();
  const wood = toon(dead ? 0x3a383c : STAFF_WOOD);
  const dark = toon(dead ? 0x242228 : STAFF_DARK);
  // a haste torcida: segmentos curtos que serpenteiam (o galho torto da arte) e afinam até o pé
  const N = 18, y0 = 0.05, y1 = -0.92;
  let prev = new THREE.Vector3(0, y0, 0);
  const pts = [prev.clone()];
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const p = new THREE.Vector3(Math.sin(t * 7.5 + 0.6) * 0.022 * (0.4 + t), y0 + (y1 - y0) * t, Math.cos(t * 5.3) * 0.016 * (0.4 + t));
    const d = p.clone().sub(prev);
    const r = 0.021 - t * 0.006 + Math.sin(t * 31) * 0.0018;
    const seg = part(new THREE.CylinderGeometry(r, r * 1.05, d.length() + 0.012, 7), 0, { mat: i % 4 ? wood : dark });
    seg.position.copy(prev).add(p).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    g.add(seg);
    if (i === 6 || i === 11 || i === 15) { // os nós da madeira
      const k = part(new THREE.SphereGeometry(r * 1.5, 7, 5), 0, { mat: dark });
      k.position.copy(p);
      k.scale.set(1.1, 0.65, 0.9);
      g.add(k);
    }
    prev = p;
    pts.push(p.clone());
  }
  // o CASTÃO: o nó grosso e torto do galho, por cima da mão
  const knob = part(new THREE.SphereGeometry(0.036, 9, 7), 0, { mat: wood });
  knob.position.set(0.006, 0.085, 0.004);
  knob.scale.set(1, 1.25, 0.95);
  g.add(knob);
  const knob2 = part(new THREE.SphereGeometry(0.022, 7, 5), 0, { mat: dark });
  knob2.position.set(-0.02, 0.11, 0.01);
  g.add(knob2);
  // o PANO BRANCO enrolado logo abaixo da mão, e o cordão com a AMETISTA bruta pendurada do lado
  for (let k = 0; k < 4; k++) {
    const wrap = part(new THREE.TorusGeometry(0.024, 0.006, 5, 12), dead ? 0x5a585e : 0xd8d0c0);
    wrap.rotation.set(Math.PI / 2 + (k % 2 ? 0.25 : -0.25), 0, 0);
    wrap.position.copy(pts[3]).add(new THREE.Vector3(0, -0.02 * k, 0));
    g.add(wrap);
  }
  const knot = pts[3].clone().add(new THREE.Vector3(0.02, -0.03, -0.012));
  const cord = part(new THREE.CylinderGeometry(0.0025, 0.0025, 0.08, 4), 0xc8b890);
  cord.position.copy(knot).add(new THREE.Vector3(0.006, -0.04, 0));
  g.add(cord);
  const gem = new THREE.Group();
  for (const [x, y, z, s] of [[0, 0, 0, 1], [0.012, 0.012, 0.006, 0.6], [-0.01, -0.01, 0.004, 0.55]]) {
    const c = part(new THREE.OctahedronGeometry(0.022 * s, 0), 0, { mat: dead ? toon(0x3a3640) : glowMat(0x9a4ae0, 0.3) });
    c.position.set(x, y, z);
    c.scale.set(0.8, 1.3, 0.8);
    c.rotation.set(x * 30, y * 40, 0.3);
    gem.add(c);
  }
  gem.position.copy(knot).add(new THREE.Vector3(0.006, -0.1, 0));
  g.add(gem);
  g.userData.gem = gem;
  return g;
}

export function addMarbanProps(rig, opts) {
  const st = marbanStaff(opts);
  inFist(st, 0); // como a bengala do Damir: o pé no chão na guarda
  rig.sockets.handR.add(st);
  rig.props.staff = st;
}

// MARBAN — TUATHA DÉ DANANN (a forma real; cânone, A Vigília ep. 2): o cadáver de ~2,30 m — tudo nele virou PRETO E
// CINZA (as roupas, os cristais, as folhas), o CABELO e a BARBA ficaram BRANCOS, a pele cinza, os olhos todos pretos com
// a "tatuagem" preta (face_marban_tuatha) e os DEDOS alongados. O mesmo modelo, com os materiais trocados em código
const tuathaMats = new WeakMap();
const ASHEN = new THREE.Color(0x3a383e);
let tuathaFaceTex = null;
function tuathaMat(mat) {
  if (tuathaMats.has(mat)) return tuathaMats.get(mat);
  const n = mat.name || '';
  const m = cloneMat(mat);
  if (n.endsWith('face_marban')) {
    if (!tuathaFaceTex) { tuathaFaceTex = MATERIAL_TEXTURES.face_marban_tuatha(); tuathaFaceTex.flipY = false; tuathaFaceTex.needsUpdate = true; }
    m.map = tuathaFaceTex;
    m.userData.sharedMap = true;
  } else if (m.color) {
    if (/hair_marban|beard/.test(n)) m.color.set(0xe4e2de); // o cabelo e a barba brancos
    else if (/skin_marban/.test(n)) m.color.set(0x8a8690); // a pele cinza
    else if (/crowneye_marban_iris/.test(n)) m.color.set(0x0a0a0c);
    else {
      // o resto (o manto, as faixas, as folhas, a coroa): desbota em preto e cinza, mantendo só o claro e o escuro
      const l = m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11;
      m.color.setRGB(l, l, l * 1.06).lerp(ASHEN, 0.35);
      if (m.map && !/face/.test(n)) m.map = null;
    }
  }
  tuathaMats.set(mat, m);
  return m;
}
export function addMarbanTuathaProps(rig) {
  addMarbanProps(rig, { dead: true });
  // ~2,30 m, esguio e alongado (cânone): mais alto do que largo; o stats.size da forma acompanha (hitbox e câmera)
  rig.root.scale.set(1.1, 1.22, 1.1);
  rig.root.traverse((o) => {
    if (!o.isMesh || !o.material || o.userData.isOutline) return;
    if (o.material.name && /marban/.test(o.material.name)) o.material = tuathaMat(o.material);
  });
  // os dedos com o dobro do tamanho, finos e meio dobrados, nas duas mãos (a direita por cima do castão)
  for (const [sock, flip] of [['handL', 1], ['handR', -1]]) {
    if (!rig.sockets[sock]) continue;
    const fingers = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const f = part(new THREE.CylinderGeometry(0.007, 0.01, 0.17, 5), 0x8a8690);
      f.position.set((-0.03 + i * 0.02) * flip, -0.12, 0.018);
      f.rotation.x = 0.4 + i * 0.05;
      f.rotation.z = (i - 1.5) * 0.06 * flip;
      fingers.add(f);
      const nail = part(new THREE.ConeGeometry(0.008, 0.03, 4), 0x1a181e);
      nail.position.set(f.position.x, -0.2, 0.05 + i * 0.002);
      nail.rotation.x = Math.PI + 0.4;
      fingers.add(nail);
    }
    rig.sockets[sock].add(fingers);
    rig.props['longFingers' + sock] = fingers;
  }
}

// ================================================================ AED · CATHAL · TADG (A Vigília): os três soldados do
// Exército Real. O uniforme (o manto amarelo e azul, a cota de malha, o gambesão, o elmo) e a ALJAVA do Aed são o .glb;
// as armas na mão são estas (PROPOSTA, menos a bainha do Tadg, que é cânone)

// o ARCO CURTO do Aed (a aljava é cânone; o arco é PROPOSTA): madeira clara, a empunhadura de couro e a corda
export function aedBow() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.019, 0.019, 0.12, 8), LEATHER);
  grip.rotation.x = Math.PI / 2;
  g.add(grip);
  const tips = [];
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      pts.push(new THREE.Vector3(0, 0.13 * k * k + 0.015, s * (0.06 + 0.46 * k)));
    }
    const limb = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.016, 6), 0x9a7448);
    limb.scale.x = 0.7;
    g.add(limb);
    tips.push(pts[8]);
  }
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, Math.abs(tips[0].z - tips[1].z), 4), new THREE.MeshBasicMaterial({ color: 0xd8d0c0 }));
  str.rotation.x = Math.PI / 2;
  str.position.set(0, tips[0].y, 0);
  g.add(str);
  return g;
}
export function addAedProps(rig) {
  const bow = aedBow();
  rig.sockets.handL.add(bow);
  rig.props.bow = bow;
}

// A ASSOMBRAÇÃO DE AED (a arte da wiki "Assombrado"): sem o arco, as mãos em GARRA, o corpo azul translúcido e as chamas
// frias; as garras são três unhas compridas em cada mão
export function addAedAssombracaoProps(rig) {
  ghostify(rig);
  for (const [sock, flip] of [['handL', 1], ['handR', -1]]) {
    if (!rig.sockets[sock]) continue;
    const claws = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const c = part(new THREE.ConeGeometry(0.009, 0.12, 4), 0, { mat: glowMat(0xbfe8ff, 0.7), outline: false });
      c.position.set((-0.03 + i * 0.02) * flip, -0.12, 0.02);
      c.rotation.x = Math.PI + 0.5;
      c.rotation.z = (i - 1.5) * 0.08 * flip;
      claws.add(c);
    }
    rig.sockets[sock].add(claws);
    rig.props['claws' + sock] = claws;
  }
}

// o CUTELO DE AÇOUGUEIRO do Cathal (PROPOSTA: ele caçou e carneou o porco da costeleta): a lâmina larga e retangular, o
// furo de pendurar e o cabo de madeira com rebites. Mesma convenção da espada (o cabo na origem, a lâmina pelo −Y)
export function cathalCleaver() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 7), WOOD);
  grip.position.y = 0.02;
  g.add(grip);
  for (const y of [0.0, 0.05]) {
    const rivet = part(new THREE.SphereGeometry(0.008, 6, 4), IRON, { outline: false });
    rivet.position.set(0.019, y, 0);
    g.add(rivet);
  }
  const blade = part(new THREE.BoxGeometry(0.012, 0.3, 0.13), 0, { mat: toon(0xc0c4c8) });
  blade.position.set(0, -0.2, 0.035);
  g.add(blade);
  const edge = part(new THREE.BoxGeometry(0.014, 0.3, 0.018), 0, { mat: toon(0xe6e8ea) });
  edge.position.set(0, -0.2, 0.1);
  g.add(edge);
  const hole = part(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 10), 0x2a2a2a, { outline: false });
  hole.rotation.z = Math.PI / 2;
  hole.position.set(0, -0.31, 0.0);
  g.add(hole);
  return g;
}
export function addCathalProps(rig) {
  const cl = cathalCleaver();
  cl.rotation.set(...SWORD_ROT);
  cl.position.y = FIST;
  rig.sockets.handR.add(cl);
  rig.props.blade = cl;
}

// a ESPADA DO TADG (a bainha no boldrié é cânone): a lâmina reta e comprida de ferro, a guarda reta e o pomo de disco;
// a BAINHA de couro com a ponteira de metal fica pendurada na frente, presa ao cinto e ao boldrié (a arte)
export function tadgSword() {
  const g = new THREE.Group();
  const grip = part(new THREE.CylinderGeometry(0.016, 0.018, 0.15, 7), LEATHER);
  grip.position.y = 0.01;
  g.add(grip);
  const pommel = part(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 10), IRON);
  pommel.rotation.z = Math.PI / 2;
  pommel.position.y = 0.1;
  g.add(pommel);
  const guard = part(new THREE.BoxGeometry(0.026, 0.024, 0.18), IRON);
  guard.position.y = -0.07;
  g.add(guard);
  const blade = part(new THREE.BoxGeometry(0.011, 0.62, 0.048), 0, { mat: toon(0xc8ccd0) });
  blade.position.y = -0.39;
  g.add(blade);
  const fuller = part(new THREE.BoxGeometry(0.013, 0.48, 0.01), 0x8a9098);
  fuller.position.y = -0.34;
  g.add(fuller);
  const tip = part(new THREE.ConeGeometry(0.034, 0.08, 4), 0, { mat: toon(0xc8ccd0) });
  tip.rotation.x = Math.PI;
  tip.scale.x = 0.3;
  tip.position.y = -0.74;
  g.add(tip);
  return g;
}
export function addTadgProps(rig) {
  const sw = tadgSword();
  sw.rotation.set(...SWORD_ROT);
  sw.position.y = FIST;
  rig.sockets.handR.add(sw);
  rig.props.blade = sw;
  const sheath = new THREE.Group();
  const body = part(new THREE.BoxGeometry(0.03, 0.62, 0.07), 0x4a2c1a);
  body.position.y = -0.31;
  sheath.add(body);
  const chape = part(new THREE.ConeGeometry(0.042, 0.08, 4), IRON);
  chape.rotation.x = Math.PI;
  chape.scale.x = 0.5;
  chape.position.y = -0.64;
  sheath.add(chape);
  for (const y of [-0.04, -0.22]) {
    const band = part(new THREE.BoxGeometry(0.036, 0.025, 0.078), LEATHER);
    band.position.y = y;
    sheath.add(band);
  }
  sheath.rotation.set(0.08, 0, 0.05);
  sheath.position.set(0.02, -0.02, 0.16);
  rig.sockets.hip.add(sheath);
  rig.props.sheath = sheath;
}
