import * as THREE from 'three';
import { toon, part } from './rig.js';
import { glock17, karambit, katana, magnum, scabbard, shotgun } from './weapons.js';
import { spear } from './ordoWeapons.js';
import { survivalKnife } from './lizVersoesProps.js';
import { SPEAR_REST } from '../config/shared.js';

// AS ARMAS DE O SEGREDO NA FLORESTA (wiki › Arsenal de cada um). Eixo na mão: −Y = para onde aponta.
//   MARIANA (Equipe Kelvin): a lança comprida das costas, a faca de sobrevivência e as duas pistolas (HQ).
//   ARTHUR: a Magnum .44 que o Brúlio deu, as shurikens e o martelo quadrado de galho em espiral (Santo Berço).
//   JOUI: as soqueiras, a espingarda do Rodolfo e a katana de cabo preto. CESAR: a Desert Eagle, a karambit vermelha e a funda.
const FIST = -0.06;
const GRIP = -1.35;

const add = (rig, socket, name, obj, { y = FIST, x = GRIP, z = 0, visible = false } = {}) => {
  obj.position.set(0, y, z);
  obj.rotation.x = x;
  obj.visible = visible;
  rig.sockets[socket].add(obj);
  rig.props[name] = obj;
  return obj;
};
const cyl = (r0, r1, h, color, seg = 8) => part(new THREE.CylinderGeometry(r0, r1, h, seg), color);

export function lancaKelvin() {
  const g = spear(0x5a8cff);
  if (g.userData.tip) g.remove(g.userData.tip); // a dela é de aço, sem brilho nenhum
  for (const y of [0.02, -0.02, -0.06, -0.1]) {
    const f = part(new THREE.TorusGeometry(0.0175, 0.005, 5, 12), 0x26221f, { outline: false });
    f.rotation.x = Math.PI / 2;
    f.position.y = y;
    g.add(f);
  }
  return g;
}

export function addMarianaProps(rig) {
  const sp = lancaKelvin();
  add(rig, 'handR', 'spear', sp, { visible: true });
  rig.gripProp = { obj: sp, base: sp.rotation.x, rest: SPEAR_REST }; // os golpes de lança giram a pegada (Animator.updateGrip)
  const back = lancaKelvin(); // guardada nas costas enquanto ela atira
  back.rotation.z = 2.55;
  back.position.set(0.2, 0.3, -0.11);
  back.visible = false;
  rig.sockets.back.add(back);
  rig.props.spearBack = back;
  const gun = add(rig, 'handR', 'gunR', glock17(), { y: -0.02 });
  rig.muzzle = gun.userData.muzzle;
  add(rig, 'handL', 'gunL', glock17(), { y: -0.02 });
  add(rig, 'handR', 'knife', survivalKnife());
}

// a estrela de quatro pontas; a do voo é a mesma (combat/florestaPowers.js)
export function shuriken(r = 0.075) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, k = i % 2 ? r * 0.32 : r;
    if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k); else s.moveTo(k, 0);
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, r * 0.14, 0, Math.PI * 2);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 1 });
  geo.translate(0, 0, -0.003);
  const g = new THREE.Group();
  g.add(part(geo, 0x8d929a));
  return g;
}

// o MARTELO de Santo Berço: a cabeça quadrada de madeira escura presa por um galho que sobe em espiral
export function marteloEspiral() {
  const g = new THREE.Group();
  const wood = toon(0x5a4330);
  const pale = toon(0x8a6e4e);
  const shaft = part(new THREE.CylinderGeometry(0.019, 0.024, 0.86, 9), 0, { mat: wood });
  shaft.position.y = -0.25;
  g.add(shaft);
  const pts = [];
  for (let i = 0; i <= 70; i++) { const t = i / 70, a = t * Math.PI * 9; pts.push(new THREE.Vector3(Math.cos(a) * (0.03 - t * 0.003), 0.1 - t * 0.72, Math.sin(a) * (0.03 - t * 0.003))); }
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 0.0075, 5, false), 0, { mat: pale, outline: false }));
  const head = part(new THREE.BoxGeometry(0.15, 0.16, 0.3), 0, { mat: wood });
  head.position.y = -0.72;
  g.add(head);
  for (const z of [-0.128, 0.128]) {
    const band = part(new THREE.BoxGeometry(0.162, 0.172, 0.034), 0x3d3f45);
    band.position.set(0, -0.72, z);
    g.add(band);
  }
  const swirl = []; // a ponta do galho enrolada em cima da cabeça
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 4; swirl.push(new THREE.Vector3(0.081, -0.72 + Math.cos(a) * 0.055 * (1 - t), Math.sin(a) * 0.055 * (1 - t))); }
  for (const s of [-1, 1]) {
    const m = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swirl.map((p) => p.clone().setX(p.x * s))), 80, 0.006, 5, false), 0, { mat: pale, outline: false });
    g.add(m);
  }
  return g;
}

export function addArthurFlorestaProps(rig) {
  const m = add(rig, 'handR', 'magnum', magnum(), { y: -0.02, x: -0.1 });
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.045, 0.28);
  m.children[0].parent.add(muzzle);
  rig.muzzle = muzzle;
  m.rotation.x = GRIP + Math.PI / 2 - 0.1; // o cano dela sai em +Z
  add(rig, 'handR', 'martelo', marteloEspiral());
  add(rig, 'handR', 'shuriken', shuriken(), { y: -0.1 });
}

export function soqueira() {
  const g = new THREE.Group();
  const steel = toon(0x8d9098, { emissive: 0x08080a });
  for (let i = 0; i < 4; i++) {
    const r = part(new THREE.TorusGeometry(0.0155, 0.006, 6, 12), 0, { mat: steel, outline: false });
    r.position.set((i - 1.5) * 0.026, 0, 0);
    r.rotation.x = Math.PI / 2;
    g.add(r);
    const stud = part(new THREE.ConeGeometry(0.0095, 0.022, 6), 0, { mat: steel });
    stud.rotation.x = Math.PI;
    stud.position.set((i - 1.5) * 0.026, -0.022, 0);
    g.add(stud);
  }
  const bar = part(new THREE.BoxGeometry(0.1, 0.014, 0.016), 0, { mat: steel });
  bar.position.y = -0.008;
  g.add(bar);
  return g;
}

export function addJouiFlorestaProps(rig) {
  for (const s of ['R', 'L']) add(rig, 'hand' + s, 'soqueira' + s, soqueira(), { y: -0.095, x: 0, visible: true });
  const k = katana();
  // a dele: o trançado preto no lugar do vermelho da katana de agora
  const troca = { 0xa0141c: 0x1a1a1d, 0x9a1018: 0x1a1a1d, 0xe6e0d2: 0x34343a };
  k.traverse((o) => { const c = o.isMesh && o.material.color && troca[o.material.color.getHex()]; if (c) { o.material = o.material.clone(); o.material.color.setHex(c); } });
  add(rig, 'handR', 'katana', k);
  const sheath = scabbard();
  sheath.rotation.set(0.9, 0, 0.35);
  rig.sockets.hip.add(sheath);
  rig.props.scabbard = sheath;
  const gun = shotgun();
  gun.children.filter((o) => o.isMesh && o.geometry.type === 'PlaneGeometry').forEach((o) => { o.visible = false; }); // a do Rodolfo não tem adesivo
  add(rig, 'handR', 'shotgun', gun, { y: -0.03, x: -0.1 });
  rig.muzzle = gun.userData.muzzle;
  const back = shotgun();
  back.children.filter((o) => o.isMesh && o.geometry.type === 'PlaneGeometry').forEach((o) => { o.visible = false; });
  back.rotation.z = 2.5;
  back.position.set(0, 0.02, -0.1);
  rig.sockets.back.add(back);
  rig.props.shotgunBack = back;
}

export function desertEagle() {
  const g = new THREE.Group();
  const steel = toon(0x6c6f77, { emissive: 0x08080a });
  const slide = part(new THREE.BoxGeometry(0.036, 0.25, 0.044), 0, { mat: steel });
  slide.position.set(0, -0.09, 0.034);
  g.add(slide);
  const rib = part(new THREE.BoxGeometry(0.018, 0.16, 0.012), 0, { mat: steel, outline: false });
  rib.position.set(0, -0.12, 0.06);
  g.add(rib);
  const frame = part(new THREE.BoxGeometry(0.032, 0.17, 0.026), 0x3c3e44);
  frame.position.set(0, -0.06, 0.004);
  g.add(frame);
  const grip = part(new THREE.BoxGeometry(0.034, 0.056, 0.115), 0x1d1b1a);
  grip.position.set(0, 0.006, -0.046);
  grip.rotation.x = -0.2;
  g.add(grip);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.23, 0.034);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

// a FUNDA de metal: a forquilha, as borrachas e o couro (userData.pedra: a pedra; o cristal vermelho troca a cor)
export function funda() {
  const g = new THREE.Group();
  const steel = toon(0x7c8088);
  const grip = cyl(0.016, 0.018, 0.13, 0x24211f);
  grip.position.y = 0.0;
  g.add(grip);
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([[0, 0.06], [s * 0.035, 0.085], [s * 0.052, 0.12], [s * 0.05, 0.165]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    g.add(part(new THREE.TubeGeometry(c, 14, 0.008, 6, false), 0, { mat: steel }));
    const b = new THREE.CatmullRomCurve3([[s * 0.05, 0.16, 0], [s * 0.035, 0.15, -0.06], [s * 0.012, 0.145, -0.12]].map((p) => new THREE.Vector3(...p)));
    g.add(part(new THREE.TubeGeometry(b, 10, 0.004, 5, false), 0x7a4a32, { outline: false }));
  }
  const pouch = part(new THREE.BoxGeometry(0.034, 0.026, 0.008), 0x4a3224);
  pouch.position.set(0, 0.145, -0.122);
  g.add(pouch);
  const stone = part(new THREE.DodecahedronGeometry(0.016, 0), 0x8f8a82);
  stone.position.set(0, 0.145, -0.11);
  g.add(stone);
  g.userData.pedra = stone;
  return g;
}

export function addCesarFlorestaProps(rig) {
  const kar = karambit();
  kar.rotation.set(GRIP, Math.PI, 0.5);
  kar.position.y += FIST;
  rig.sockets.handL.add(kar);
  rig.props.karambit = kar;
  const gun = add(rig, 'handR', 'deagle', desertEagle(), { y: -0.02, visible: true });
  rig.muzzle = gun.userData.muzzle;
  add(rig, 'handL', 'funda', funda(), { y: -0.05, x: 0.2 });
  const cel = new THREE.Group();
  cel.add(part(new THREE.BoxGeometry(0.075, 0.15, 0.012), 0x16181c));
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: 0xbfe6f2 }));
  tela.position.z = -0.0075;
  tela.rotation.y = Math.PI;
  cel.add(tela);
  add(rig, 'handL', 'celular', cel, { y: -0.03, x: 0 });
}
