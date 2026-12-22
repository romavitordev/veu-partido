import * as THREE from 'three';
import { toon, part } from './rig.js';
import { miaPistol } from './miaProps.js';

// AS ARMAS DA LIZ em Santo Berço (wiki "Elizabeth Webber" › Arsenal; a arte das Foices da graphic novel Pt.2): duas foices
// de lâmina larga em meia-lua que quase se fecha, a espiral gravada no fio e o cabo esverdeado enrolado; a Desert Eagle de
// aço e o SINALIZADOR laranja com "E.W." no cabo. Eixo das armas em mãos: −Y = para onde aponta.
const FIST = -0.06;
const GRIP = -1.35;

export function lizSickle() {
  const g = new THREE.Group();
  const wood = 0x3f5a48;
  // o cabo, levemente curvo, com a tira de couro
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.15, -0.035), new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0, -0.06, 0.006), new THREE.Vector3(0, -0.15, -0.012)]);
  g.add(part(new THREE.TubeGeometry(curve, 12, 0.017, 7), wood));
  for (let i = 0; i < 5; i++) {
    const p = curve.getPoint(0.2 + i * 0.13);
    const r = part(new THREE.TorusGeometry(0.018, 0.005, 5, 10), 0x2c2018);
    r.position.copy(p);
    r.rotation.set(Math.PI / 2 + 0.25, 0, 0);
    g.add(r);
  }
  const pommel = part(new THREE.SphereGeometry(0.024, 8, 6), 0x5c6066);
  pommel.position.set(0, 0.155, -0.037);
  g.add(pommel);
  const neck = part(new THREE.CylinderGeometry(0.025, 0.021, 0.055, 7), 0x5c6066);
  neck.position.set(0, -0.16, -0.012);
  g.add(neck);
  // a LÂMINA: meia-lua (arco de fora × arco de dentro), larga no meio, a ponta voltando para a frente e para dentro
  const N = 30, R = 0.2, A0 = Math.PI * 1.02, A1 = -Math.PI * 0.32; // A0 = a ponta, A1 = o lado do cabo
  const wide = (t) => (t < 0.6 ? 0.001 + 0.068 * Math.sin((t / 0.6) * (Math.PI / 2)) : 0.069 - 0.037 * ((t - 0.6) / 0.4));
  const arc = (r) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = A0 + (A1 - A0) * t; return [Math.cos(a) * r(t), Math.sin(a) * r(t)]; });
  const outer = arc(() => R);
  const inner = arc((t) => R - wide(t)).reverse();
  const shape = new THREE.Shape();
  [...outer, ...inner].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 1 });
  geo.translate(0, 0, -0.004);
  const blade = part(geo, 0xb9c0c6);
  // o plano da lâmina vira YZ: +x do desenho = +Z (frente), +y do desenho = −Y (a ponta da arma)
  const holder = new THREE.Group();
  holder.add(blade);
  // a espiral gravada, dos dois lados
  for (const s of [1, -1]) {
    const sp = Array.from({ length: 30 }, (_, i) => { const t = i / 29; const a = t * Math.PI * 4.4; const r = 0.004 + t * 0.021; return new THREE.Vector3(0.076 + Math.cos(a) * r, 0.149 + Math.sin(a) * r, s * 0.0095); });
    holder.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 40, 0.0026, 4), 0x39424a, { outline: false }));
  }
  holder.rotation.set(Math.PI, -Math.PI / 2, 0);
  holder.position.set(0, -0.19, 0.155);
  g.add(holder);
  return g;
}

export function flareGun() {
  const g = new THREE.Group();
  const orange = 0xe0641e;
  const barrel = part(new THREE.CylinderGeometry(0.026, 0.026, 0.17, 10), orange);
  barrel.position.set(0, -0.07, 0.055);
  g.add(barrel);
  const mouth = part(new THREE.CylinderGeometry(0.031, 0.031, 0.022, 10), 0x22242a);
  mouth.position.set(0, -0.156, 0.055);
  g.add(mouth);
  const frame = part(new THREE.BoxGeometry(0.028, 0.09, 0.034), 0x22242a);
  frame.position.set(0, -0.012, 0.03);
  g.add(frame);
  const grip = part(new THREE.BoxGeometry(0.032, 0.046, 0.105), 0x2a2c32);
  grip.position.set(0, 0.012, -0.022);
  grip.rotation.x = -0.25;
  g.add(grip);
  // o "E.W." cravado: duas marcas claras no cabo
  for (const s of [1, -1]) {
    for (const z of [-0.008, -0.034]) {
      const m = part(new THREE.BoxGeometry(0.002, 0.018, 0.014), 0xd8d2c0, { outline: false });
      m.position.set(s * 0.0172, 0.012, z);
      g.add(m);
    }
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.17, 0.055);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  g.rotation.x = -0.1;
  g.position.y = -0.03;
  g.visible = false;
  return g;
}

export function addLizProps(rig) {
  for (const s of ['R', 'L']) {
    const f = lizSickle();
    f.rotation.set(GRIP, Math.PI, 0); // o giro em Y vira o fio para fora: a ponta apontava para ela mesma (dono, 2026-12-22)
    f.position.y = FIST;
    rig.sockets['hand' + s].add(f);
    rig.props['foice' + s] = f;
  }
  const p = miaPistol();
  p.scale.setScalar(1.25);
  p.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material?.color) o.material = toon(0x8c8f96); });
  p.visible = false;
  rig.sockets.handR.add(p);
  rig.props.pistol = p;
  const fg = flareGun();
  rig.sockets.handR.add(fg);
  rig.props.flareGun = fg;
}
