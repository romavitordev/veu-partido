import * as THREE from 'three';
import { toon, part, glowMat } from './rig.js';
import { miaPistol } from './miaProps.js';
import { flareGun } from './lizProps.js';
import { m4, glock17 } from './weapons.js';

// AS ARMAS DAS OUTRAS DUAS LIZ (wiki "Elizabeth Webber" › Arsenal). Eixo na mão: −Y = para onde aponta.
//   INICIAÇÃO: a faca de cozinha do refeitório da Escola Nostradamus, a pistola padrão, o M16A1 com detalhes verdes na
//   coronha e a câmera do pescoço (na mão só para fotografar).
//   DESCONJURAÇÃO: a faca de sobrevivência, a Glock G17 com a lanterna embaixo do cano, a Faca Sanguinária que o Joui passou
//   para ela e o sinalizador "E.W.", que ela carregou até o fim.
const FIST = -0.06;
const GRIP = -1.35;
const fist = (o) => { o.rotation.x = GRIP; o.position.y = FIST; return o; };

// lâmina chata: o contorno em (z, −y), com a espessura em X
function blade(points, thick, color) {
  const s = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 1 });
  geo.translate(0, 0, -thick / 2);
  geo.rotateY(-Math.PI / 2);
  return part(geo, color);
}

export function kitchenKnife() {
  const g = new THREE.Group();
  const handle = part(new THREE.BoxGeometry(0.022, 0.125, 0.032), 0x1b1a1c);
  handle.position.y = 0.02;
  g.add(handle);
  for (const y of [0.06, 0.02, -0.02]) { // os três rebites
    const r = part(new THREE.CylinderGeometry(0.005, 0.005, 0.026, 8), 0xc8ccd0, { outline: false });
    r.rotation.z = Math.PI / 2;
    r.position.y = y;
    g.add(r);
  }
  // a faca de chef: dorso reto, o fio em barriga até a ponta
  g.add(blade([[-0.014, -0.045], [0.044, -0.05], [0.043, -0.13], [0.03, -0.2], [-0.008, -0.262], [-0.014, -0.25]], 0.004, 0xd6dbe0));
  return g;
}

export function survivalKnife() {
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.017, 0.016, 0.12, 8), 0x23261f);
  handle.position.y = 0.02;
  g.add(handle);
  for (let i = 0; i < 5; i++) {
    const r = part(new THREE.TorusGeometry(0.0172, 0.003, 4, 10), 0x14150f, { outline: false });
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.062 - i * 0.021;
    g.add(r);
  }
  const guard = part(new THREE.BoxGeometry(0.02, 0.012, 0.075), 0x3a3d40);
  guard.position.y = -0.046;
  g.add(guard);
  // dorso serrilhado e a ponta rebaixada
  const back = [];
  for (let i = 0; i < 6; i++) back.push([-0.016, -0.075 - i * 0.014], [-0.009, -0.082 - i * 0.014]);
  g.add(blade([[0.02, -0.05], [0.021, -0.17], [0.004, -0.232], [-0.006, -0.19], ...back.reverse(), [-0.016, -0.05]], 0.005, 0x9aa0a4));
  return g;
}

// a Faca Sanguinária: pequena, escura, com o fio vermelho aceso
export function facaSanguinaria() {
  const g = new THREE.Group();
  const handle = part(new THREE.CylinderGeometry(0.013, 0.015, 0.095, 7), 0x2a0f10);
  handle.position.y = 0.015;
  g.add(handle);
  g.add(blade([[-0.012, -0.035], [0.017, -0.035], [0.022, -0.09], [0.004, -0.17], [-0.008, -0.11]], 0.005, 0x4a1216));
  const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.037, 0.018), new THREE.Vector3(0, -0.09, 0.023), new THREE.Vector3(0, -0.168, 0.005)]), 12, 0.0025, 4), glowMat(0xff2a34, 0.9));
  g.add(edge);
  return g;
}

export function m16a1() {
  const g = m4();
  const green = 0x3f5a34;
  const stock = part(new THREE.BoxGeometry(0.054, 0.2, 0.076), green); // os detalhes verdes na coronha
  stock.position.set(0, 0.185, -0.012);
  g.add(stock);
  const guard = part(new THREE.CylinderGeometry(0.036, 0.032, 0.23, 8), 0x23262a); // o guarda-mão redondo do A1
  guard.position.set(0, -0.36, 0.005);
  g.add(guard);
  const handle = part(new THREE.BoxGeometry(0.022, 0.17, 0.022), 0x1d1f22); // a alça de transporte
  handle.position.set(0, -0.09, 0.105);
  g.add(handle);
  const front = part(new THREE.BoxGeometry(0.012, 0.03, 0.07), 0x1d1f22);
  front.position.set(0, -0.5, 0.04);
  g.add(front);
  return g;
}

export function glockLanterna() {
  const g = glock17();
  const light = part(new THREE.BoxGeometry(0.026, 0.07, 0.03), 0x1a1a1e);
  light.position.set(0, -0.11, -0.022);
  g.add(light);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10), glowMat(0xfff4d0, 0.9));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.147, -0.022);
  g.add(lens);
  return g;
}

function camera() {
  const g = new THREE.Group();
  g.add(part(new THREE.BoxGeometry(0.13, 0.08, 0.05), 0x1c1c20));
  const lens = part(new THREE.CylinderGeometry(0.03, 0.033, 0.055, 14), 0x34363c);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.045;
  g.add(lens);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.024, 14), new THREE.MeshBasicMaterial({ color: 0x4a86b8 }));
  glass.position.z = 0.074;
  g.add(glass);
  const flash = part(new THREE.BoxGeometry(0.05, 0.03, 0.03), 0x1c1c20);
  flash.position.set(0.02, 0.055, 0.005);
  g.add(flash);
  const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.018), new THREE.MeshBasicMaterial({ color: 0xfff8e0 }));
  bulb.position.set(0.02, 0.055, 0.0215);
  g.add(bulb);
  g.userData.flash = bulb;
  return g;
}

// O QUE A LIZ GUARDOU DO PRIMEIRO CASO (cânone): o cantil do Daniel e os óculos do Alex. Aparecem no especial em equipe da Varredura
export function cantilDoDaniel() {
  const g = new THREE.Group();
  const corpo = part(new THREE.CylinderGeometry(0.1, 0.1, 0.055, 20), 0x4e5a38);
  corpo.rotation.x = Math.PI / 2;
  corpo.position.y = 0.1;
  g.add(corpo);
  const cinta = part(new THREE.TorusGeometry(0.1, 0.009, 6, 24), 0x2e2a20, { outline: false });
  cinta.position.y = 0.1;
  g.add(cinta);
  const gargalo = part(new THREE.CylinderGeometry(0.02, 0.026, 0.035, 10), 0x8a8e90);
  gargalo.position.y = 0.212;
  g.add(gargalo);
  const tampa = part(new THREE.CylinderGeometry(0.026, 0.026, 0.026, 10), 0x1c1b1a);
  tampa.position.y = 0.24;
  g.add(tampa);
  return g;
}

export function oculosDoAlex() {
  const g = new THREE.Group();
  const lente = new THREE.MeshToonMaterial({ color: 0xbfd6dc, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const aro = part(new THREE.TorusGeometry(0.052, 0.007, 6, 20), 0x1b1a1c);
    aro.position.set(s * 0.064, 0.06, 0);
    g.add(aro);
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), lente);
    l.position.copy(aro.position);
    g.add(l);
    const haste = part(new THREE.BoxGeometry(0.007, 0.007, 0.15), 0x1b1a1c);
    haste.position.set(s * 0.116, 0.066, -0.075);
    haste.rotation.x = -0.4; // aberta, com a ponta no chão
    haste.position.y = 0.036;
    g.add(haste);
  }
  const ponte = part(new THREE.BoxGeometry(0.028, 0.007, 0.007), 0x1b1a1c);
  ponte.position.y = 0.068;
  g.add(ponte);
  return g;
}

const add = (rig, hand, name, obj, on = false) => {
  obj.visible = on;
  rig.sockets[hand].add(obj);
  rig.props[name] = obj;
  return obj;
};

export function addLizIniciacaoProps(rig) {
  add(rig, 'handR', 'knife', fist(kitchenKnife()), true);
  const pistol = add(rig, 'handR', 'pistol', miaPistol());
  rig.muzzle = pistol.userData.muzzle;
  const rifle = m16a1();
  rifle.rotation.x = -0.1;
  rifle.position.y = -0.03;
  add(rig, 'handR', 'rifle', rifle);
  const cam = camera();
  cam.position.set(0, -0.06, 0.03);
  cam.rotation.x = -1.25;
  add(rig, 'handL', 'photoCamera', cam);
}

export function addLizDesconjuracaoProps(rig) {
  add(rig, 'handR', 'knife', fist(survivalKnife()), true);
  const g = glockLanterna();
  g.rotation.x = -0.1;
  g.position.y = -0.03;
  add(rig, 'handR', 'glock', g);
  rig.muzzle = g.userData.muzzle;
  add(rig, 'handR', 'flareGun', flareGun());
  add(rig, 'handR', 'sanguinaria', fist(facaSanguinaria()));
}
