import * as THREE from 'three';
import { toon, part } from './rig.js';
import { glock17, knife, magnum, swordArnaldo } from './weapons.js';
import { SPEAR_REST } from '../config/shared.js';

// AS ARMAS DOS TRANSTORNADOS (Hexatombe) e do THIAGO DE INICIAÇÃO. Eixo na mão: −Y = para onde aponta.
//   GIOVANNI: o revólver enrolado em arame dourado; o arame também dá a volta nos punhos (PROPOSTA: é com o que ele bate).
//   CLEO: a 9 mm prateada e o pé de cabra. TARRAFA: o Arpão do Pescador e a faca curva.
//   THIAGO (Iniciação): a pistola e a espada longa do Arnaldo, com as fitas vermelhas.
const GRIP = -1.35;
const PISTOLA = { y: -0.02, x: -0.1 }; // arma de fogo: o cano segue o antebraço (a inclinação da espada deixava o cano para cima)
const GOLD = 0xd6a344;
const put = (rig, socket, name, obj, { y = -0.06, x = GRIP, visible = false } = {}) => {
  obj.position.y = y;
  obj.rotation.x = x;
  obj.visible = visible;
  rig.sockets[socket].add(obj);
  rig.props[name] = obj;
  return obj;
};

// um anel de arame com farpas (raio r), no plano XZ
export function aroFarpado(r, { th = 0.004, farpas = 6, tilt = 0.12, color = GOLD } = {}) {
  const g = new THREE.Group();
  const mat = toon(color, { emissive: 0x3a2408 });
  const t = part(new THREE.TorusGeometry(r, th, 5, 22), 0, { mat, outline: false });
  t.rotation.x = Math.PI / 2;
  g.add(t);
  for (let i = 0; i < farpas; i++) {
    const a = i / farpas * Math.PI * 2;
    const c = part(new THREE.ConeGeometry(th * 1.1, r * 0.42 + 0.01, 4), 0, { mat, outline: false });
    c.position.set(Math.cos(a) * (r + 0.008), 0, Math.sin(a) * (r + 0.008));
    c.rotation.set(0.5 * (i % 2 ? 1 : -1), -a, -Math.PI / 2, 'YXZ');
    g.add(c);
  }
  g.rotation.set(tilt, 0, tilt * 0.6);
  return g;
}

// a GAIOLA dourada: a cabeça dele em ponto grande (o poder Passarinho na Gaiola e o especial). Barras de 0 a h
export function gaiola(r = 0.85, h = 2.5, bars = 14) {
  const g = new THREE.Group();
  const mat = toon(GOLD, { emissive: 0x4a2c08 });
  const add = (geo, y = 0, rx = 0) => { const m = part(geo, 0, { mat }); m.position.y = y; m.rotation.x = rx; g.add(m); return m; };
  add(new THREE.TorusGeometry(r * 1.04, 0.035, 7, 40), 0.03, Math.PI / 2);
  add(new THREE.TorusGeometry(r * 1.04, 0.035, 7, 40), h, Math.PI / 2);
  add(new THREE.TorusGeometry(r * 1.0, 0.014, 6, 40), h * 0.52, Math.PI / 2);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(r * 1.04, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  cup.scale.y = 0.38;
  cup.position.y = h;
  g.add(cup);
  add(new THREE.ConeGeometry(0.07, 0.42, 9), h + r * 0.4 + 0.18);
  for (let i = 0; i < bars; i++) {
    const a = i / bars * Math.PI * 2;
    const b = add(new THREE.CylinderGeometry(0.021, 0.021, h, 6), h / 2);
    b.position.x = Math.cos(a) * r;
    b.position.z = Math.sin(a) * r;
    if (i % 2) continue;
    const s = add(new THREE.ConeGeometry(0.035, 0.2, 6), h + 0.03);
    s.position.x = Math.cos(a) * (r + 0.1);
    s.position.z = Math.sin(a) * (r + 0.1);
    s.rotation.set(0, -a, -Math.PI / 2 + 0.45, 'YXZ');
  }
  return g;
}

// a CERCA de arame farpado dourado (o especial em equipe): as estacas tortas e os quatro fios, de raio r. userData: estacas (o grupo
// delas, que fica quando os fios fecham) e farpas (a malha única das pontas)
export function cercaDeArame(r = 2.9, { fios = [0.32, 0.72, 1.12, 1.52], estacas = 11 } = {}) {
  const g = new THREE.Group();
  const mat = toon(GOLD, { emissive: 0x3a2408 });
  const N = 46;
  const farpas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.013, 0.16, 4), mat, fios.length * N);
  const m = new THREE.Object3D();
  fios.forEach((y, k) => {
    const pts = Array.from({ length: 60 }, (_, i) => { const a = i / 60 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * r, y + Math.sin(a * 11 + k * 2) * 0.035, Math.sin(a) * r); });
    g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 150, 0.013, 5, true), 0, { mat, outline: false }));
    for (let i = 0; i < N; i++) {
      const a = (i + k * 0.5) / N * Math.PI * 2;
      m.position.set(Math.cos(a) * r, y + Math.sin(a * 11 + k * 2) * 0.035, Math.sin(a) * r);
      m.rotation.set(i * 2.4, a, i * 1.7);
      m.updateMatrix();
      farpas.setMatrixAt(k * N + i, m.matrix);
    }
  });
  farpas.frustumCulled = false;
  g.add(farpas);
  const paus = new THREE.Group();
  for (let i = 0; i < estacas; i++) {
    const a = (i + 0.5) / estacas * Math.PI * 2;
    const p = part(new THREE.CylinderGeometry(0.035, 0.055, 1.85, 6), i % 2 ? 0x4a3526 : 0x3c2a1f);
    p.position.set(Math.cos(a) * r, 0.88, Math.sin(a) * r);
    p.rotation.set(Math.sin(i * 5.1) * 0.13, i, Math.cos(i * 3.7) * 0.13);
    paus.add(p);
  }
  g.add(paus);
  g.userData.estacas = paus;
  g.userData.farpas = farpas;
  return g;
}

// o arame dourado enrolado numa arma: voltas no cano [frente, cima, raio] e no cabo, cada uma torta para um lado
function arameNaArma(g, cano, cabo) {
  cano.forEach(([f, u, r], i) => { const w = aroFarpado(r, { th: 0.0032, farpas: 5, tilt: 0 }); w.position.set(0, -f, u); w.rotation.set(i % 2 ? 0.5 : -0.5, 0, 0.12); g.add(w); });
  cabo.forEach(([f, u, r], i) => { const w = aroFarpado(r, { th: 0.0032, farpas: 5, tilt: 0 }); w.position.set(0, -f, u); w.rotation.set(Math.PI / 2 + (i % 2 ? 0.3 : -0.25), 0, 0.1); g.add(w); });
}

export function addGiovanniProps(rig) {
  const m = magnum({ steel: 0x4a4038, wood: 0x3a2018 });
  arameNaArma(m, [[0.1, 0.05, 0.022], [0.15, 0.052, 0.021], [0.21, 0.054, 0.02]], [[-0.018, -0.03, 0.026]]);
  put(rig, 'handR', 'revolver', m, PISTOLA);
  rig.muzzle = m.userData.muzzle;
  for (const h of ['handR', 'handL']) for (const [y, r] of [[-0.03, 0.05], [-0.075, 0.053]]) {
    const w = aroFarpado(r, { th: 0.0045, farpas: 7 });
    w.position.y = y;
    rig.sockets[h].add(w);
  }
}

export function peDeCabra() {
  const g = new THREE.Group();
  const mat = toon(0x6d737b);
  const V = (y, z) => new THREE.Vector3(0, y, z);
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.2, 0.05), V(0.17, 0.012), V(0.1, 0), V(-0.3, 0), V(-0.5, 0), V(-0.565, 0.02), V(-0.58, 0.075), V(-0.53, 0.115)]), 40, 0.0145, 7, false), 0, { mat }));
  for (const s of [-1, 1]) { // a unha aberta da ponta
    const u = part(new THREE.BoxGeometry(0.011, 0.075, 0.012), 0, { mat });
    u.position.set(s * 0.011, -0.5, 0.133);
    u.rotation.set(-0.65, 0, s * 0.12);
    g.add(u);
  }
  const chato = part(new THREE.BoxGeometry(0.034, 0.05, 0.01), 0, { mat });
  chato.position.set(0, 0.215, 0.068);
  chato.rotation.x = -0.8;
  g.add(chato);
  return g;
}

// a PISTOLA TRANSTORNADA (cânone): uma pistola comum, manchada, com o arame farpado dourado enrolado em toda ela
export function addNandoProps(rig) {
  const g = glock17({ steel: 0x4a4644, frame: 0x2b2422 });
  arameNaArma(g, [[0.02, 0.026, 0.029], [0.07, 0.022, 0.03], [0.12, 0.024, 0.028]], [[-0.004, -0.045, 0.036], [-0.012, -0.075, 0.03]]);
  g.scale.setScalar(1.2);
  put(rig, 'handR', 'pistol', g, PISTOLA);
  rig.muzzle = g.userData.muzzle;
}

export function addCleoProps(rig) {
  put(rig, 'handR', 'crowbar', peDeCabra(), { visible: true });
  const g = glock17();
  g.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material.color) { o.material = o.material.clone(); o.material.color.set(o.position.z < -0.02 ? 0x2a2a2e : 0xb9bdc4); } });
  put(rig, 'handR', 'pistol', g, PISTOLA);
  rig.muzzle = g.userData.muzzle;
}

// ARPÃO DO PESCADOR: haste de madeira escura com a corda enrolada, o ferro de fisga (a ponta e as duas barbelas)
export function arpao() {
  const g = new THREE.Group();
  const ferro = toon(0x7d8288);
  const cabo = part(new THREE.CylinderGeometry(0.0165, 0.0185, 1.62, 9), 0x4a3324);
  g.add(cabo);
  const haste = part(new THREE.CylinderGeometry(0.011, 0.013, 0.36, 8), 0, { mat: ferro });
  haste.position.y = -0.97;
  g.add(haste);
  const ponta = part(new THREE.ConeGeometry(0.034, 0.2, 4), 0, { mat: ferro });
  ponta.scale.z = 0.45;
  ponta.rotation.x = Math.PI;
  ponta.position.y = -1.22;
  g.add(ponta);
  for (const s of [-1, 1]) {
    const b = part(new THREE.ConeGeometry(0.012, 0.13, 5), 0, { mat: ferro });
    b.position.set(s * 0.036, -1.08, 0);
    b.rotation.z = -s * 0.42;
    g.add(b);
  }
  for (let i = 0; i < 9; i++) {
    const c = part(new THREE.TorusGeometry(0.0205, 0.0058, 5, 12), i % 2 ? 0x9a8460 : 0x86714f, { outline: false });
    c.rotation.x = Math.PI / 2;
    c.position.y = -0.74 + i * 0.0125;
    g.add(c);
  }
  const w = aroFarpado(0.024, { th: 0.0035, farpas: 4 });
  w.position.y = -0.56;
  g.add(w);
  return g;
}

export function addTarrafaProps(rig) {
  const h = put(rig, 'handR', 'spear', arpao(), { visible: true });
  rig.gripProp = { obj: h, base: h.rotation.x, rest: SPEAR_REST }; // os golpes de lança giram a pegada (Animator.updateGrip)
  const k = knife();
  put(rig, 'handL', 'knife', k, { visible: true });
}

export function addThiagoIniciacaoProps(rig) {
  put(rig, 'handR', 'sword', swordArnaldo(), { visible: true });
  const p = put(rig, 'handR', 'pistol', glock17(), PISTOLA);
  rig.muzzle = p.userData.muzzle;
}
