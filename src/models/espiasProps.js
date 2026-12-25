import * as THREE from 'three';
import { toon, part } from './rig.js';
import { perfil, semiauto } from './weapons.js';

// AS TRÊS ESPIÃS da Ordo Realitas: Clarissa Leão, Alexia Grifo, Samantha Hale e a Clarissa em Calamidade. O corpo e a roupa vêm do Blender
// (tools/blender/espias_common.py e char_<id>.py); aqui ficam as peças que saem do lugar na luta: os óculos aviador de cada uma, as
// pistolas silenciadas, a faca da Sam, o par de Uzis, as granadas, a escuta, o aparelho de choque e o chamador.
// Mão na origem, cano (ou lâmina) em −Y, topo +Z. No perfil: [para a frente, para cima], em metros.
const FIST = -0.06;
const GRIP = -1.35;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRETO = 0x1c1d21, GRAFITE = 0x3a3d43, ACO = 0x858b92;

const add = (rig, socket, name, obj, on = false) => { obj.visible = on; rig.sockets[socket].add(obj); rig.props[name] = obj; return obj; };
const naMao = (o) => { o.rotation.x = GRIP; o.position.y = FIST; return o; };
const arma = (o) => { o.rotation.x = -0.1; o.position.y = -0.03; return o; };
const pos = (m, x, y, z) => { m.position.set(x, y, z); return m; };

// A PISTOLA SILENCIADA (as miniaturas: cinza-escura, com o silenciador grosso e liso)
export function pistolaSilenciada() {
  const g = semiauto({ steel: 0x50545b, frame: 0x26282d, L: 0.165, h: 0.034, w: 0.023, scale: 1.08 }, 0.325);
  const u = 0.018 + 0.034 * 0.52;
  const tubo = (f0, f1, r, cor, outline = true) => g.add(pos(part(new THREE.CylinderGeometry(r, r, f1 - f0, 16), cor, { outline }), 0, -(f0 + f1) / 2, u));
  tubo(0.163, 0.178, 0.0105, ACO, false);
  tubo(0.176, 0.322, 0.0172, 0x17181b);
  tubo(0.184, 0.19, 0.0182, GRAFITE, false);
  tubo(0.306, 0.312, 0.0182, GRAFITE, false);
  tubo(0.3215, 0.3228, 0.0062, 0x030304, false);
  return g;
}

// A UZI da Clarissa em Calamidade: caixa reta preta-acinzentada, a coronha de arame, o cabo VERDE, o carregador comprido por dentro dele e o cano curto
export function uzi() {
  const g = new THREE.Group();
  const corpo = toon(0x2f3237, { emissive: 0x050506 }), escuro = toon(0x17181b), aco = toon(0x767c83), verde = toon(0x3c6a3e, { emissive: 0x060c06 });
  const at = (geo, mat, x, f, u, outline = true) => { const m = part(geo, 0, { mat, outline }); g.add(pos(m, x, -f, u)); return m; };
  perfil(g, [[-0.115, 0.022], [-0.115, 0.078], [-0.108, 0.086], [0.128, 0.086], [0.136, 0.078], [0.136, 0.034], [0.128, 0.022]], 0.04, corpo);
  // os vincos da chapa e a janela de ejeção
  for (const l of [-1, 1]) for (const u of [0.036, 0.05]) at(new THREE.BoxGeometry(0.002, 0.2, 0.004), escuro, l * 0.0225, 0.012, u, false);
  at(new THREE.BoxGeometry(0.002, 0.045, 0.02), escuro, -0.0226, 0.045, 0.068, false);
  at(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 8), aco, 0, 0.04, 0.093, false).rotation.x = Math.PI / 2; // o ferrolho em cima
  for (const f of [-0.095, 0.118]) at(new THREE.BoxGeometry(0.022, 0.012, 0.02), escuro, 0, f, 0.095, false); // alça e massa
  perfil(g, [[0.034, 0.024], [0.128, 0.024], [0.128, 0.004], [0.044, -0.002]], 0.036, escuro); // o guarda-mão
  // o cabo verde, a trava e o carregador comprido que passa por dentro
  perfil(g, [[0.024, 0.024], [-0.028, 0.024], [-0.032, -0.082], [0.02, -0.082]], 0.033, verde);
  for (const l of [-1, 1]) for (let i = 0; i < 5; i++) at(new THREE.BoxGeometry(0.002, 0.036, 0.0035), toon(0x2a4c2c), l * 0.018, 0.004, -0.008 - i * 0.0145, false);
  perfil(g, [[0.014, -0.08], [-0.024, -0.08], [-0.026, -0.215], [0.012, -0.215]], 0.022, escuro);
  at(new THREE.BoxGeometry(0.028, 0.044, 0.008), corpo, 0, -0.007, -0.217);
  perfil(g, [[0.022, 0.0], [0.03, -0.03], [0.062, -0.03], [0.07, 0.006], [0.064, 0.006], [0.057, -0.024], [0.034, -0.024], [0.028, 0.002]], 0.008, escuro);
  // o cano curto com a porca e a coronha de arame, aberta
  at(new THREE.CylinderGeometry(0.0165, 0.0165, 0.026, 12), aco, 0, 0.148, 0.057);
  at(new THREE.CylinderGeometry(0.0095, 0.0095, 0.06, 10), escuro, 0, 0.185, 0.057);
  const arame = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.017, 0.112, 0.07), V(0.017, 0.2, 0.06), V(0.017, 0.215, 0.0), V(-0.017, 0.215, 0.0), V(-0.017, 0.2, 0.06), V(-0.017, 0.112, 0.07)], false, 'catmullrom', 0.15), 30, 0.0042, 6, false), 0, { mat: aco });
  g.add(arame);
  const muzzle = new THREE.Object3D();
  g.add(pos(muzzle, 0, -0.218, 0.057));
  g.userData.muzzle = muzzle;
  g.scale.setScalar(1.12);
  return g;
}

// A FACA DA SAM: cabo verde-acinzentado de anéis, guarda oval, lâmina escura de ponta rebaixada com o dorso serrilhado
export function facaSam() {
  const g = new THREE.Group();
  const cabo = toon(0x4f6b58, { emissive: 0x070b08 });
  g.add(pos(part(new THREE.CylinderGeometry(0.0155, 0.0145, 0.118, 10), 0, { mat: cabo }), 0, 0.02, 0));
  for (let i = 0; i < 6; i++) {
    const r = part(new THREE.TorusGeometry(0.0158, 0.0028, 5, 12), 0x2e4236, { outline: false });
    r.rotation.x = Math.PI / 2;
    g.add(pos(r, 0, 0.066 - i * 0.0178, 0));
  }
  g.add(pos(part(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 10), 0x8d9499), 0, 0.084, 0));
  const guarda = part(new THREE.CylinderGeometry(0.03, 0.03, 0.009, 16), 0x8d9499);
  guarda.scale.x = 0.55;
  g.add(pos(guarda, 0, -0.043, 0.002));
  const s = new THREE.Shape();
  const serra = [];
  for (let i = 0; i < 6; i++) serra.push([-0.016, -0.07 - i * 0.0135], [-0.0095, -0.0765 - i * 0.0135]);
  [[0.019, -0.046], [0.0205, -0.15], [0.012, -0.196], [-0.002, -0.232], [-0.0075, -0.19], [-0.0155, -0.162], ...serra.reverse(), [-0.016, -0.046]].forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.0052, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 1 });
  geo.translate(0, 0, -0.0026);
  geo.rotateY(-Math.PI / 2);
  g.add(part(geo, 0, { mat: toon(0x3c4644, { emissive: 0x050606 }) }));
  // o fio claro do gume
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.048, 0.0208), V(0, -0.15, 0.0222), V(0, -0.197, 0.0135), V(0, -0.231, -0.0015)]), 14, 0.0016, 4, false), 0xd6dcd8, { outline: false }));
  const argola = new THREE.Object3D(); // onde o cabo de aço prende
  g.add(pos(argola, 0, 0.092, 0));
  g.userData.argola = argola;
  return g;
}

// as duas GRANADAS da Calamidade: a redonda (explode) e a cilíndrica de furos (cega)
export function granadaRedonda() {
  const g = new THREE.Group();
  const corpo = part(new THREE.SphereGeometry(0.043, 16, 12), 0x59604f);
  g.add(corpo, part(new THREE.TorusGeometry(0.0432, 0.004, 6, 20), 0xc9a23a, { outline: false }));
  g.children[1].rotation.x = Math.PI / 2;
  g.add(pos(part(new THREE.CylinderGeometry(0.014, 0.017, 0.026, 10), GRAFITE), 0, 0.05, 0));
  const alca = part(new THREE.BoxGeometry(0.012, 0.062, 0.005), ACO);
  alca.rotation.x = -0.5;
  g.add(pos(alca, 0, 0.038, 0.034));
  const pino = part(new THREE.TorusGeometry(0.013, 0.0024, 5, 14), ACO, { outline: false });
  g.add(pos(pino, 0.026, 0.056, 0));
  return g;
}
export function granadaLuz() {
  const g = new THREE.Group();
  g.add(part(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 14), 0x4a4f55));
  for (const y of [-0.05, 0.05]) g.add(pos(part(new THREE.CylinderGeometry(0.03, 0.03, 0.011, 6), 0x22252a), 0, y, 0));
  for (let i = 0; i < 12; i++) { // os furos por onde sai o clarão
    const a = i / 6 * Math.PI * 2 + (i > 5 ? 0.5 : 0);
    const f = part(new THREE.CircleGeometry(0.0068, 10), 0x0a0b0d, { outline: false });
    g.add(pos(f, Math.sin(a) * 0.0264, i > 5 ? 0.018 : -0.018, Math.cos(a) * 0.0264));
    f.rotation.y = a;
  }
  g.add(pos(part(new THREE.CylinderGeometry(0.01, 0.012, 0.024, 8), GRAFITE), 0, 0.066, 0));
  const alca = part(new THREE.BoxGeometry(0.01, 0.07, 0.004), ACO);
  g.add(pos(alca, 0, 0.044, 0.034));
  return g;
}

// a ESCUTA (Grampo, PROPOSTA): um botão preto com a luz amarela e três garrinhas
export function escuta(cor = 0xffb02e) {
  const g = new THREE.Group();
  const d = part(new THREE.CylinderGeometry(0.024, 0.028, 0.014, 16), PRETO);
  d.rotation.x = Math.PI / 2;
  g.add(d);
  const luz = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 16), new THREE.MeshBasicMaterial({ color: cor }));
  g.add(pos(luz, 0, 0, 0.0075));
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.5;
    const p = part(new THREE.ConeGeometry(0.0045, 0.024, 5), ACO, { outline: false });
    p.rotation.x = -Math.PI / 2;
    g.add(pos(p, Math.cos(a) * 0.022, Math.sin(a) * 0.022, -0.012));
  }
  g.userData.luz = luz;
  return g;
}

// o APARELHO DE CHOQUE da Alexia (PROPOSTA): um punho preto com as duas pontas e a faixa amarela
function aparelhoChoque() {
  const g = new THREE.Group();
  perfil(g, [[-0.055, -0.018], [-0.05, 0.02], [0.05, 0.026], [0.062, 0.018], [0.062, -0.014], [0.05, -0.022]], 0.034, toon(0x474d56));
  g.add(pos(part(new THREE.BoxGeometry(0.04, 0.03, 0.05), 0xffb02e, { outline: false }), 0, -0.036, 0.002));
  for (const s of [-1, 1]) g.add(pos(part(new THREE.CylinderGeometry(0.0038, 0.0038, 0.03, 6), ACO), s * 0.011, -0.075, 0.004));
  const ponta = new THREE.Object3D();
  g.add(pos(ponta, 0, -0.092, 0.004));
  g.userData.ponta = ponta;
  return g;
}

// o CHAMADOR (o mesmo que a Clarissa deu para a Erin): uma caixinha com as três luzes, vermelha, amarela e verde
function chamador() {
  const g = new THREE.Group();
  g.add(part(new THREE.BoxGeometry(0.05, 0.085, 0.018), 0x24262b));
  g.add(pos(part(new THREE.BoxGeometry(0.04, 0.03, 0.004), 0x3d434b, { outline: false }), 0, 0.02, 0.0095));
  g.userData.luzes = [0xff4a3c, 0xffb02e, 0x3dffa8].map((cor, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.005, 12), new THREE.MeshBasicMaterial({ color: cor }));
    m.rotation.x = Math.PI / 2;
    g.add(pos(m, (i - 1) * 0.0145, -0.018, 0.011));
    return m;
  });
  g.add(pos(part(new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 6), ACO, { outline: false }), 0.018, 0.066, 0));
  return g;
}

// A PLANTA da Alexia: a folha azul com as linhas claras (só aparece nos golpes dela)
function planta() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 180;
  const c = cv.getContext('2d');
  c.fillStyle = '#174a86'; c.fillRect(0, 0, 256, 180);
  c.strokeStyle = 'rgba(190,222,255,.28)'; c.lineWidth = 1;
  for (let i = 0; i < 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 180); c.stroke(); }
  for (let i = 0; i < 180; i += 16) { c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); }
  c.strokeStyle = '#e8f4ff'; c.lineWidth = 3;
  c.strokeRect(28, 24, 200, 130);
  c.beginPath(); c.moveTo(28, 86); c.lineTo(96, 86); c.moveTo(120, 86); c.lineTo(156, 86); c.lineTo(156, 24); c.moveTo(156, 110); c.lineTo(156, 154); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(96, 86, 24, 0, Math.PI / 2); c.stroke();
  c.strokeStyle = '#ffc04a'; c.setLineDash([7, 5]); c.lineWidth = 3;
  c.beginPath(); c.moveTo(50, 136); c.quadraticCurveTo(110, 118, 108, 70); c.lineTo(196, 58); c.stroke();
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(0.42, 0.29, 14, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(Math.abs(p.getX(i)) / 0.21, 3) * 0.05); // as pontas enroladas
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
  return m;
}

// ÓCULOS AVIADOR: duas lentes em gota com o degradê [de cima, de baixo], o aro de metal e a ponte dupla. De frente para +Z, centro na ponte
export function aviador([cima, baixo], { metal = 0x9aa0a6, ponte2 = false, hastes = true, aberto = 1 } = {}) {
  const g = new THREE.Group();
  const aro = toon(metal, { emissive: 0x0b0c0d });
  const contorno = [[-0.026, 0.017], [0.0, 0.02], [0.022, 0.018], [0.03, 0.008], [0.027, -0.012], [0.014, -0.026], [-0.004, -0.028], [-0.02, -0.016], [-0.028, 0.002]];
  for (const s of [-1, 1]) {
    const pts = contorno.map(([x, y]) => V(s * x, y, -0.09 * x * x * 8));
    const curva = new THREE.CatmullRomCurve3(pts, true);
    const borda = curva.getPoints(40);
    const sh = new THREE.Shape(borda.map((q) => new THREE.Vector2(q.x, q.y)));
    const geo = new THREE.ShapeGeometry(sh);
    const c1 = new THREE.Color(cima), c2 = new THREE.Color(baixo), cor = [], P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const k = THREE.MathUtils.smoothstep(P.getY(i), -0.026, 0.02); const c = c2.clone().lerp(c1, k); cor.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    const lado = new THREE.Group();
    const lente = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.93 }));
    const brilho = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.022), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    brilho.position.set(-0.008, 0.004, 0.0012);
    brilho.rotation.z = -0.5;
    lado.add(lente, brilho, part(new THREE.TubeGeometry(curva, 40, 0.0019, 5, true), 0, { mat: aro, outline: false }));
    lado.position.x = s * 0.036;
    lado.rotation.y = s * 0.16;
    g.add(lado);
    if (hastes) {
      const h = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(s * 0.004 * aberto, 0.001, -0.05), V(s * -0.002, -0.004, -0.1), V(s * -0.006, -0.026, -0.122)]), 14, 0.0018, 5, false), 0, { mat: aro, outline: false });
      g.add(pos(h, s * 0.067, 0.009, -0.007));
    }
  }
  const barra = (y, arco) => g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.014, y, 0), V(0, y + arco, 0.002), V(0.014, y, 0)]), 8, 0.0019, 5, false), 0, { mat: aro, outline: false }));
  barra(0.006, 0.004);
  if (ponte2) barra(0.017, 0.002);
  return g;
}

const DO = { // os óculos de cada uma (as artes): [cima, baixo], metal, ponte dupla
  clarissa: [[0xe8481c, 0xff9a3c], { metal: 0x8f959b }],
  alexia: [[0xc02a78, 0xf0502c], { metal: 0xb08a48 }],
  samantha: [[0x6a2a9a, 0xd23c9a], { metal: 0x2c2e33, ponte2: true }],
};
const guardado = (id, o) => aviador(DO[id][0], { ...DO[id][1], ...o });

// a pistola no COLDRE da coxa esquerda (o coldre é do modelo): cabo para cima, cano para baixo
function noColdre(rig, name = 'coldre') {
  const g = pistolaSilenciada();
  const s = rig.attach('lL', g);
  s.userData.coldre = true;
  g.rotation.set(0, Math.PI, 0);
  g.position.set(0.112, -0.235, 0.03);
  g.scale.multiplyScalar(0.9);
  rig.props[name] = g;
  return g;
}

export function addClarissaProps(rig) {
  const r = add(rig, 'handR', 'pistolaR', arma(pistolaSilenciada()), true);
  add(rig, 'handL', 'pistolaL', arma(pistolaSilenciada()), true);
  rig.muzzle = r.userData.muzzle;
  // pendurados na tira do peito, e no rosto (especial e vitória)
  const o = guardado('clarissa', { hastes: false });
  o.position.set(0, -0.045, 0.045);
  o.rotation.set(-0.1, 0, Math.PI / 2);
  o.scale.setScalar(0.86);
  add(rig, 'chest', 'oculos', o, true);
  oculosNoRosto(rig, 'clarissa');
  const c = add(rig, 'handL', 'chamador', chamador());
  c.position.set(0.0, -0.07, 0.03);
  c.rotation.x = -0.5;
}

export function addAlexiaProps(rig) {
  noColdre(rig);
  const r = add(rig, 'handR', 'pistola', arma(pistolaSilenciada()));
  rig.muzzle = r.userData.muzzle;
  const o = guardado('alexia', { hastes: false });
  o.position.set(0.0, -0.05, 0.045);
  o.rotation.set(-0.1, 0, Math.PI / 2);
  o.scale.setScalar(0.86);
  add(rig, 'chest', 'oculos', o, true);
  oculosNoRosto(rig, 'alexia');
  const ch = add(rig, 'handR', 'choque', aparelhoChoque());
  ch.rotation.x = -0.6;
  ch.position.set(0, -0.098, 0.012); // o corpo do aparelho para fora do punho: tem que dar para ler o que é
  ch.scale.setScalar(1.35);
  const e = add(rig, 'handL', 'escuta', escuta());
  e.position.set(0, -0.1, 0.03);
  e.scale.setScalar(1.3);
  const b = add(rig, 'handL', 'botao', chamador()); // o aparelho das três luzes: é nele que ela aperta (especial)
  b.position.set(0.0, -0.085, 0.03);
  b.rotation.x = 2.6;
  b.scale.setScalar(1.15);
  const p = add(rig, 'handL', 'planta', planta());
  p.position.set(-0.1, -0.06, 0.12);
  p.rotation.set(-0.9, 0, 0);
}

export function addSamanthaProps(rig) {
  noColdre(rig);
  add(rig, 'handR', 'faca', naMao(facaSam()), true);
  const r = add(rig, 'handR', 'pistola', arma(pistolaSilenciada()));
  rig.muzzle = r.userData.muzzle;
  oculosNoRosto(rig, 'samantha');
  // empurrados para cima, na cabeça
  const o = guardado('samantha', {});
  o.scale.setScalar(1.12);
  o.position.set(0, 0.318, 0.152);
  o.rotation.x = -0.85;
  add(rig, 'head', 'oculos', o, true);
}

export function addClarissaCalamidadeProps(rig) {
  const r = add(rig, 'handR', 'uziR', arma(uzi()), true);
  add(rig, 'handL', 'uziL', arma(uzi()), true);
  rig.muzzle = r.userData.muzzle;
  add(rig, 'handR', 'faca', naMao(facaSam()));
  const a = add(rig, 'handR', 'granada', granadaRedonda()); a.position.set(0, -0.08, 0.01);
  const b = add(rig, 'handL', 'granadaLuz', granadaLuz()); b.position.set(0, -0.08, 0.01);
}

function oculosNoRosto(rig, id) {
  const o = guardado(id, {});
  o.scale.setScalar(1.18);
  o.position.set(0, 0.2, 0.172);
  o.rotation.x = 0.06;
  add(rig, 'head', 'oculosRosto', o);
}
