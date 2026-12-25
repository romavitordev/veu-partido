import * as THREE from 'three';
import { toon, part, glowMat } from './rig.js';
import { perfil } from './weapons.js';

// AARON (Ordo Realitas): o RIFLE DE PRECISÃO e o GANCHO. O rifle segue a arte de corpo inteiro (Hexatombe): caixa comprida preta com o
// guarda-mão vazado e o trilho em cima, coronha vazada de metal claro, carregador de caixa grande, luneta de tampas abertas, cano fino
// de aço, bipé dobrado e o silenciador longo. Mão na origem, cano em −Y, topo +Z. P(f, u) = [para a frente, para cima], em metros.
export function rifleAaron() {
  const g = new THREE.Group();
  const preto = toon(0x1d1f23, { emissive: 0x050506 });
  const grafite = toon(0x34383e, { emissive: 0x08090a });
  const metal = toon(0x73797f, { emissive: 0x0b0c0d });
  const aco = toon(0x6d747b, { emissive: 0x0a0b0c });
  const at = (geo, mat, f, u, x = 0, outline = true) => { const m = part(geo, 0, { mat, outline }); m.position.set(x, -f, u); g.add(m); return m; };
  const tubo = (f0, f1, u, r0, r1 = r0, mat = preto, seg = 14) => at(new THREE.CylinderGeometry(r0, r1, f1 - f0, seg), mat, (f0 + f1) / 2, u);
  const caixa = (f0, f1, u0, u1, w, mat, outline = true) => at(new THREE.BoxGeometry(w, f1 - f0, u1 - u0), mat, (f0 + f1) / 2, (u0 + u1) / 2, 0, outline);
  // a caixa e o guarda-mão numa peça só
  perfil(g, [[-0.28, 0.05], [-0.28, 0.094], [-0.24, 0.102], [0.3, 0.104], [0.6, 0.098], [0.625, 0.08], [0.615, 0.04], [0.3, 0.03], [0.24, 0.018], [-0.02, 0.018], [-0.12, 0.04]], 0.042, preto);
  // os rasgos do guarda-mão (três de cada lado, compridos) e o ejetor
  for (const l of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const f = 0.335 + i * 0.085;
      perfil(g, [[f, 0.056], [f + 0.012, 0.048], [f + 0.056, 0.048], [f + 0.068, 0.056], [f + 0.068, 0.076], [f + 0.056, 0.084], [f + 0.012, 0.084], [f, 0.076]], 0.003, grafite, false).position.x = l * 0.022;
    }
    perfil(g, [[0.07, 0.056], [0.07, 0.084], [0.19, 0.084], [0.19, 0.056]], 0.003, aco, false).position.x = l * 0.022;
  }
  // o trilho de cima, dentado
  caixa(-0.16, 0.58, 0.102, 0.11, 0.024, grafite, false);
  for (let i = 0; i < 24; i++) caixa(-0.15 + i * 0.0305, -0.134 + i * 0.0305, 0.11, 0.1155, 0.024, preto, false);
  // o punho de pistola, o guarda-mato e o carregador de caixa (metal claro, com as duas nervuras)
  perfil(g, [[0.026, 0.024], [-0.026, 0.026], [-0.05, -0.03, -0.036, 0.0], [-0.068, -0.094, -0.058, -0.06], [-0.024, -0.104, -0.05, -0.108], [-0.006, -0.05, -0.012, -0.08], [0.012, -0.02, 0.002, -0.028]], 0.03, preto);
  perfil(g, [[0.024, 0.02], [0.03, -0.018], [0.072, -0.018], [0.088, 0.02], [0.08, 0.02], [0.067, -0.009], [0.037, -0.009], [0.032, 0.02]], 0.01, preto);
  perfil(g, [[0.098, 0.03], [0.232, 0.03], [0.238, -0.092], [0.112, -0.112]], 0.03, metal);
  for (const l of [-1, 1]) for (const f of [0.135, 0.19]) perfil(g, [[f, 0.01], [f + 0.01, 0.01], [f + 0.014, -0.094], [f + 0.004, -0.095]], 0.002, aco, false).position.x = l * 0.0165;
  // a coronha vazada: a barra de cima, a trave de baixo e a soleira
  perfil(g, [[-0.05, 0.046], [-0.27, 0.052], [-0.37, 0.092], [-0.39, 0.088], [-0.395, -0.05], [-0.372, -0.056], [-0.32, -0.018], [-0.09, 0.004], [-0.046, 0.016]], 0.024, metal, true,
    [[-0.14, 0.036], [-0.27, 0.036], [-0.352, 0.062], [-0.356, -0.012], [-0.318, 0.002], [-0.14, 0.02]]);
  perfil(g, [[-0.388, 0.1], [-0.41, 0.098], [-0.42, 0.02, -0.426, 0.06], [-0.414, -0.062], [-0.392, -0.062]], 0.034, preto);
  // o cano de aço, o bloco do gás e o SILENCIADOR longo com os anéis e a ponta menor
  tubo(0.6, 0.86, 0.07, 0.0125, 0.0125, aco);
  tubo(0.625, 0.67, 0.07, 0.021, 0.021, preto);
  tubo(0.845, 1.235, 0.07, 0.0305, 0.0305, preto, 18);
  for (const f of [0.845, 0.9, 1.215]) tubo(f, f + 0.014, 0.07, 0.0325, 0.0325, grafite, 18);
  tubo(1.235, 1.275, 0.07, 0.0185, 0.022, grafite);
  tubo(1.274, 1.278, 0.07, 0.0095, 0.0095, toon(0x030304), 10);
  // o bipé dobrado para a frente, colado no cano
  for (const l of [-1, 1]) {
    const p = at(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 8), aco, 0.735, 0.034, l * 0.02);
    p.rotation.x = -0.05;
    at(new THREE.CylinderGeometry(0.0095, 0.012, 0.024, 8), preto, 0.862, 0.028, l * 0.02);
  }
  caixa(0.606, 0.636, 0.02, 0.046, 0.05, preto);
  // a luneta: o tubo, as duas bocas, as torres, os anéis e as tampas abertas para cima
  const y = 0.168;
  tubo(0.03, 0.3, y, 0.0175, 0.0175, preto);
  tubo(-0.045, 0.035, y, 0.025, 0.021, preto);
  tubo(0.29, 0.385, y, 0.021, 0.031, preto);
  at(new THREE.CylinderGeometry(0.0125, 0.0125, 0.03, 10), grafite, 0.165, y + 0.024).rotation.x = Math.PI / 2;
  at(new THREE.CylinderGeometry(0.0115, 0.0115, 0.03, 10), grafite, 0.165, y, 0.025).rotation.z = Math.PI / 2;
  for (const f of [0.08, 0.255]) { caixa(f - 0.014, f + 0.014, 0.112, 0.152, 0.02, grafite, false); tubo(f - 0.012, f + 0.012, y, 0.022, 0.022, grafite); }
  const vidro = (f, r, cor) => { const m = at(new THREE.CircleGeometry(r, 18), glowMat(cor), f, y, 0, false); m.rotation.x = Math.PI / 2 * (f > 0.1 ? 1 : -1); };
  vidro(0.3865, 0.026, 0x6a1614);
  vidro(-0.0465, 0.02, 0x2a0b0b);
  for (const [f, r, a] of [[0.385, 0.031, 0.18], [-0.047, 0.025, -0.18]]) { // a tampa, em pé na borda de cima
    const t = at(new THREE.CylinderGeometry(r, r, 0.006, 16), preto, f + a * 0.16, y + r * 2.02);
    t.rotation.x = a;
  }
  // a bandoleira de couro: da soleira ao guarda-mão, frouxa por baixo
  const couro = toon(0x5b3d26);
  const fita = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.385, -0.05], [-0.25, -0.13], [0.0, -0.17], [0.3, -0.12], [0.52, 0.03]].map(([f, u]) => new THREE.Vector3(0.012, -f, u))), 26, 0.0055, 5, false), 0, { mat: couro });
  fita.scale.x = 2.4;
  g.add(fita);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -1.285, 0.07);
  g.add(muzzle);
  Object.assign(g.userData, { muzzle, butt: 0.3, fore: 0.4, altura: 0.07, fita });
  return g;
}

// o GANCHO de escalar: a haste, a argola do cabo e as três garras curvas, abertas para baixo (a ponta de cima é +Y)
export function gancho() {
  const g = new THREE.Group();
  const ferro = toon(0x868c92, { emissive: 0x0c0d0e });
  const haste = part(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 8), 0, { mat: ferro });
  g.add(haste);
  const argola = part(new THREE.TorusGeometry(0.02, 0.005, 6, 14), 0, { mat: ferro });
  argola.position.y = -0.12;
  g.add(argola);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2, d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const pts = [[0.004, 0.09], [0.05, 0.13], [0.105, 0.1], [0.118, 0.03]].map(([r, y]) => d.clone().multiplyScalar(r).setY(y));
    g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0085, 6, false), 0, { mat: ferro }));
    const p = part(new THREE.ConeGeometry(0.0105, 0.035, 6), 0, { mat: ferro });
    p.position.copy(pts[3]).add(new THREE.Vector3(0, -0.014, 0));
    p.rotation.x = Math.PI;
    g.add(p);
  }
  return g;
}

// o brilho das LENTES (a mira dele no lugar do laser): dois discos e o halo, por cima das lentes do modelo
function lentes() {
  const g = new THREE.Group();
  const halos = [];
  for (const s of [-1, 1]) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.041, 24), new THREE.MeshBasicMaterial({ color: 0xff3a2c }));
    d.position.set(s * 0.0625, 0.197, 0.187); // o centro das lentes do modelo (char_aaron.py)
    d.rotation.y = s * 0.29;
    const h = new THREE.Mesh(new THREE.CircleGeometry(0.078, 24), new THREE.MeshBasicMaterial({ color: 0xd8201c, transparent: true, opacity: 0.4, depthWrite: false }));
    h.position.z = -0.002;
    d.add(h);
    halos.push(h);
    g.add(d);
  }
  g.userData.k = (k) => { for (const h of halos) { h.scale.setScalar(0.8 + k * 1.1); h.material.opacity = 0.22 + k * 0.4; } };
  g.userData.k(0);
  return g;
}

export function addAaronProps(rig) {
  const { sockets, props } = rig;
  const rifle = rifleAaron();
  rifle.position.y = -0.02;
  rifle.rotation.x = -0.1;
  rifle.visible = false;
  sockets.handR.add(rifle);
  props.rifle = rifle;
  rig.muzzle = rifle.userData.muzzle;
  // nas costas, em pé, do lado esquerdo dele, de boca para baixo (a arte): a coronha passa do ombro
  const costas = rifleAaron();
  costas.userData.fita.visible = false; // a bandoleira já está no peito do modelo
  costas.position.set(0.13, 0.12, -0.115);
  costas.rotation.set(0.03, Math.PI, 0.1);
  sockets.back.add(costas);
  props.rifleBack = costas;
  // o gancho preso atrás, na cintura
  const h = gancho();
  h.position.set(-0.13, 0.03, -0.15);
  h.rotation.set(0.15, 0.4, 2.9);
  h.scale.setScalar(0.95);
  rig.attach('hips', h);
  props.hook = h;
  // o dedo erguido do "silêncio" (a mão do modelo é um punho): só aparece no gesto
  const dedo = new THREE.Group();
  const ponta = part(new THREE.CapsuleGeometry(0.0125, 0.052, 4, 8), 0, { mat: toon(0x84563b) });
  const luva = part(new THREE.CylinderGeometry(0.0155, 0.0165, 0.032, 8), 0, { mat: toon(0x5b5e62) });
  ponta.position.y = -0.1; luva.position.y = -0.062;
  dedo.add(ponta, luva);
  dedo.position.z = 0.012;
  dedo.visible = false;
  sockets.handR.add(dedo);
  props.dedo = dedo;
  const l = lentes();
  l.visible = false;
  sockets.head.add(l);
  props.lentes = l;
}
