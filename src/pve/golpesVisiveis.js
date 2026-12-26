// O CORPO DE CADA GOLPE (dono, 2026-12-25: "Alguns criam uma area demonstrando onde vão atacar, mas não se mexem ou lançam
// algo, apenas dão dano em quem está naquela area/cone/retangulo vermelho"). Toda marca de pve/cavernaGolpes.js diz em `ver`
// o que se mexe em cima dela; `corpo` é quando o próprio chefe (ou a coisa que cai) passa por ali. tests/golpes-visiveis.test.js acusa quem esquecer.
//   bola       sai da mão (o.de) e cai no círculo; o.seda: teia     maos       mãos de Lodo sobem do chão e fecham
//              o.voo (s no ar): passa por cima da pessoa, perde a força e cai na frente dela, com a sombra crescendo na marca; o.malha: a bola é esta peça
//   onda       a crista corre pela faixa (o.corre m/s)         chicote    o tentáculo sobe e desce na faixa
//   corrente   o mesmo, de elos de ferro                       redemoinho o chão é sugado para o meio; o.vento: só o ar
//   estouro    pinga dela no aviso e, ESTOURO s antes, voa do meio para todos os lados: cai na marca na hora do dano
// Só desenho: nada aqui decide dano (quem decide é Golpes). Por isso usa localRandom.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { localRandom } from '../core/localRandom.js';

export const CORPOS = ['corpo', 'bola', 'maos', 'onda', 'chicote', 'corrente', 'redemoinho', 'estouro'];
export const ESTOURO = 0.22; // s que a gosma leva do corpo que estourou até a beira da marca
const FIM = 0.5; // quanto o corpo fica depois do golpe
const lento = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), D = new THREE.Vector3();

const guarda = {};
const peca = (nome, faz) => (guarda[nome] ??= faz()); // geometria e material são de todos: ninguém descarta
const lodo = () => peca('lodo', () => new THREE.MeshToonMaterial({ color: 0x352a4e, emissive: 0x1a0f30 }));
const carne = () => peca('carne', () => new THREE.MeshToonMaterial({ color: 0x6a2420, emissive: 0x160404 }));
const ferro = () => peca('ferro', () => new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 0.6, roughness: 0.4 }));
const seda = () => peca('seda', () => new THREE.MeshToonMaterial({ color: 0xcfcabb, emissive: 0x24221c }));
const gosma = () => peca('gosma', () => new THREE.MeshToonMaterial({ color: 0xa8621c, emissive: 0x3a1a04 }));
// a bola de teia no ar passa por cima do facho da lanterna: mais clara que a peça do cenário, senão some no escuro. Uma só por fase
let claro = null;
const clara = (m) => { if (m !== claro?.de && m !== claro?.c) { claro?.c.dispose(); claro = { de: m, c: m.clone() }; claro.c.emissive?.set(0x8a8676); claro.c.emissiveIntensity = 0.75; } return claro.c; };
const vento = () => peca('vento', () => new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.38, depthWrite: false }));
const gota = () => peca('gota', () => new THREE.IcosahedronGeometry(1, 2));
const sombra = () => new THREE.Mesh(peca('sombraG', () => new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2)), peca('sombraM', () => new THREE.MeshBasicMaterial({ color: 0x05030a, transparent: true, opacity: 0.62, depthWrite: false, fog: false })));

// uma mão aberta com o antebraço, em pé, o pulso em y = 0.62: a palma, quatro dedos tortos e o polegar
function mao() {
  const L = [], cap = (r, h, x, y, z, rx, rz) => L.push(new THREE.CapsuleGeometry(r, h, 3, 7).rotateX(rx).rotateZ(rz).translate(x, y, z));
  cap(0.075, 0.55, 0, 0.3, 0, 0, 0);
  L.push(new THREE.SphereGeometry(0.13, 9, 7).scale(1, 1.05, 0.55).translate(0, 0.72, 0));
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.062; cap(0.026, 0.14, x * 1.25, 0.9 - Math.abs(i - 1.4) * 0.018, 0.02, 0.25, -x * 1.6); cap(0.021, 0.1, x * 1.55, 1.02 - Math.abs(i - 1.4) * 0.03, 0.075, 0.75, -x * 1.2); }
  cap(0.029, 0.12, 0.15, 0.76, 0.03, 0.2, -0.85);
  return mergeGeometries(L);
}
// a crista: um corte de onda que quebra para a frente, da largura da faixa
function crista(half) {
  const C = new THREE.Shape([[-0.95, 0], [-0.62, 0.3], [-0.3, 0.78], [0.05, 1.05], [0.42, 1.02], [0.56, 0.8], [0.34, 0.84], [0.2, 0.62], [0.26, 0.3], [0.5, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(C, { depth: half * 2, bevelEnabled: false, steps: 8 }).translate(0, 0, -half).rotateY(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 - (x / half) ** 2 * 0.45; p.setY(i, p.getY(i) * k * (1 + Math.sin(x * 5) * 0.08)); p.setZ(i, p.getZ(i) - (x / half) ** 2 * 0.35); }
  g.computeVertexNormals();
  return g;
}

const FAZ = {
  bola(o, g) {
    const m = new THREE.InstancedMesh(gota(), o.seda ? seda() : lodo(), 5), de = o.de || { x: o.x, y: 6, z: o.z }, voo = o.voo ?? Math.min(0.6, o.wind * 0.65);
    const lob = !!o.voo, chao = lob ? sombra() : null; // chao: a sombra dela em cima da marca
    g.add(m);
    if (chao) { chao.renderOrder = 4; chao.position.set(o.x, 0.11, o.z); m.frustumCulled = false; g.add(chao); }
    if (o.malha) { o.malha.matrixAutoUpdate = true; o.malha.traverse((q) => { if (q.isMesh) q.material = clara(q.material); }); g.add(o.malha); }
    const onde = (q, V) => { // onde ela está em q (0..1 do voo)
      const a = lob ? 1 - (1 - q) ** 3 : q, y = lob ? de.y + (0.2 - de.y) * q * q + Math.sin(Math.PI * q) * 0.7 : de.y + (0.2 - de.y) * q + Math.sin(Math.PI * q) * 3.2;
      return V.set(de.x + (o.x - de.x) * a, y, de.z + (o.z - de.z) * a);
    };
    return (k, t) => {
      const x = Math.min(1, Math.max(0, (t - (o.wind - voo)) / voo)), v = lob ? x : lento(x * 0.5) * 2, junta = Math.min(1, t / Math.max(0.1, o.wind - voo));
      for (let i = 0; i < 5; i++) { // a bola e os pingos que ela larga atrás
        const q = Math.max(0, v - i * 0.055), r = (o.malha ? 0 : i ? 0.2 - i * 0.025 : 0.42) * junta * (o.gros ?? 1);
        onde(q, P);
        if (o.malha && !i) { o.malha.position.copy(P); o.malha.quaternion.setFromUnitVectors(Z, onde(q + 0.02, D).sub(P).normalize()); o.malha.rotateZ(t * 4); o.malha.scale.setScalar(0.68 * junta * (o.gros ?? 1)); } // os fios (−z da peça) ficam para trás; 0,68: ela tem 0,62 m de raio
        S.set(r, r * (1 + v * 0.35), r); E.set(t * 5 + i, t * 3, i); m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S));
      }
      m.instanceMatrix.needsUpdate = true;
      chao?.scale.setScalar(o.r * (0.12 + 0.68 * x));
      return k < 1; // caiu: o respingo é do onFire
    };
  },
  maos(o, g) {
    const n = Math.max(5, Math.round(o.r * 5.5)), m = new THREE.InstancedMesh(peca('mao', mao), lodo(), n), L = [];
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = o.r * 0.88 * Math.sqrt((i + 0.5) / n); L.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, y: localRandom() * 6.28, s: 0.9 + localRandom() * 0.45, f: localRandom() * 6 }); }
    m.castShadow = true;
    g.add(m);
    return (k, t) => {
      const sai = t - o.wind;
      L.forEach((q, i) => {
        // no aviso só as pontas dos dedos, tremendo; na hora do golpe elas saltam até o antebraço e depois afundam
        const y = sai < -0.14 ? -1.12 + 0.42 * lento(k) + Math.sin(t * 22 + q.f) * 0.025 : sai < 0 ? -0.7 + 0.72 * lento((sai + 0.14) / 0.14) : 0.02 - 1.15 * lento((sai - 0.22) / (FIM - 0.22));
        P.set(o.x + q.x, y * q.s, o.z + q.z); S.setScalar(q.s); E.set(sai > -0.1 ? -0.28 : 0, q.y, Math.sin(t * 7 + q.f) * 0.12); m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S));
      });
      m.instanceMatrix.needsUpdate = true;
      return sai < FIM;
    };
  },
  onda(o, g) {
    const m = new THREE.Mesh(peca(`crista${o.half}`, () => crista(o.half)), lodo());
    m.castShadow = true;
    g.add(m);
    return (k, t) => { // no aviso ela incha aos pés dele; depois corre (o.frente é de Golpes) e se desmancha no fim da faixa
      const f = o.frente ?? 0, fim = lento((f - o.len + 2) / 2);
      m.position.set(o.x + Math.sin(o.yaw) * (0.9 + f), 0, o.z + Math.cos(o.yaw) * (0.9 + f));
      m.rotation.y = o.yaw;
      m.scale.set(1, (f ? 1.1 + Math.sin(t * 16) * 0.08 : 0.55 * lento(k)) * (1 - fim) + 0.01, 1);
      return f < o.len;
    };
  },
  chicote: (o, g) => tira(o, g, new THREE.InstancedMesh(gota(), carne(), 20), (i, n, S) => { const r = 0.24 * (1 - (i / n) * 0.72); S.set(r, r, (o.len / n) * 0.78); }),
  corrente: (o, g) => { const n = Math.round(o.len / 0.27); return tira(o, g, new THREE.InstancedMesh(peca('elo', () => new THREE.TorusGeometry(0.15, 0.05, 6, 10).rotateY(Math.PI / 2).scale(1, 1, 1.25)), ferro(), n), (i, _, S) => S.setScalar(1), true); },
  redemoinho(o, g) {
    const n = 150, m = new THREE.InstancedMesh(gota(), o.vento ? vento() : lodo(), n), R = o.r * 1.5, fino = o.vento ? 0.35 : 1;
    g.add(m);
    return (k, t) => {
      for (let i = 0; i < n; i++) { // três braços que giram e encolhem; perto do meio o Lodo sobe
        const q = ((i / n) * 1.7 + t * (0.45 + k * 0.5)) % 1, r = R * (1 - q) ** 1.2 + 0.35, a = (i % 3) * 2.094 + q * 5.2 + t * 2.2, s = (0.03 + 0.05 * Math.sin(Math.PI * Math.min(1, q * 1.15))) * (1 + (i % 4) * 0.22);
        const d = r + (((i * 7) % 5) - 2) * 0.13; // braço com largura, não uma fila
        P.set(o.x + Math.sin(a) * d, (o.vento ? 0.4 + (i % 5) * 0.35 : 0.14 + ((i * 3) % 4) * 0.07) + q ** 4 * 2.1, o.z + Math.cos(a) * d); S.set(s * fino, s * 0.8 * fino, s * (o.vento ? 9 : 6)); E.set(0, a + Math.PI / 2, 0); m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S));
      }
      m.instanceMatrix.needsUpdate = true;
      return k < 1;
    };
  },
  estouro(o, g) {
    const n = Math.round(o.r * 16), m = new THREE.InstancedMesh(gota(), gosma(), n), L = [];
    for (let i = 0; i < n; i++) L.push({ a: i * 2.4 + localRandom() * 0.4, r: o.r * Math.sqrt((i + 1) / n), alto: 0.5 + localRandom() * 0.7, s: 0.09 + localRandom() * 0.09, f: localRandom() });
    m.castShadow = true; m.frustumCulled = false;
    g.add(m);
    return (k, t) => {
      const sai = (t - (o.wind - ESTOURO)) / ESTOURO, fim = lento((t - o.wind) / FIM);
      L.forEach((q, i) => {
        if (sai < 0) { // pinga em volta dela, cada vez mais
          const c = (q.f + t * (0.9 + k)) % 1, s = i < n * (0.15 + 0.35 * k) ? q.s * 0.6 : 0;
          P.set(o.x + Math.sin(q.a) * (0.35 + q.f * 0.45), 0.75 * (1 - c * c), o.z + Math.cos(q.a) * (0.35 + q.f * 0.45)); S.set(s, s * 1.4, s);
        } else { // voa e se esborracha no chão
          const v = Math.min(1, sai), s = q.s * (1 - fim), chato = sai >= 1;
          P.set(o.x + Math.sin(q.a) * q.r * v, 0.7 * (1 - v) + 0.05 + Math.sin(Math.PI * v) * q.alto, o.z + Math.cos(q.a) * q.r * v); S.set(s * (chato ? 1.2 + (i % 3) * 0.35 : 1), s * (chato ? 0.35 : 1.2), s * (chato ? 1.9 - (i % 3) * 0.35 : 1));
        }
        m.setMatrixAt(i, M.compose(P, Q.identity(), S));
      });
      m.instanceMatrix.needsUpdate = true;
      return t < o.wind + FIM && !(o.m && !o.m.parent && o.t < o.wind); // morta antes de estourar: a marca sai do chão e a gosma também
    };
  },
};

// uma tira presa no chefe: ergue-se para trás no aviso e desce estalando na faixa; a ponta chega por último
function tira(o, g, m, tamanho, elos) {
  const n = m.count, seg = o.len / n, alt = o.alto ?? 1.25;
  m.castShadow = true;
  m.frustumCulled = false;
  g.add(m);
  return (k, t) => {
    const ergue = lento(Math.min(1, (t / o.wind) * 1.35)), cai = (t - (o.wind - 0.16)) / 0.16, volta = lento((t - o.wind - 0.2) / (FIM - 0.2)), sx = Math.sin(o.yaw), cz = Math.cos(o.yaw);
    let f = 0, y = alt;
    for (let i = 0; i < n; i++) {
      const s = i / n, em = 0.35 + 1.75 * ergue - s * 1.15 * ergue, no = i * seg < 1.4 ? -0.95 : 0, d = lento(cai - s * 0.35 + (cai > 1 ? 1 : 0)); // em pé, curvada para trás na base → deitada na faixa
      const a = em + (no - em) * d, c = Math.cos(a), h = Math.sin(a), k2 = 1 - volta * 0.85;
      f += c * seg * k2 * 0.5; y = Math.max(0.12, y + h * seg * k2 * 0.5);
      P.set(o.x + sx * f, y, o.z + cz * f);
      Q.setFromUnitVectors(Z, D.set(sx * c, h, cz * c).normalize());
      if (elos && i % 2) Q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2));
      tamanho(i, n, S); m.setMatrixAt(i, M.compose(P, Q, S));
      f += c * seg * k2 * 0.5; y = Math.max(0.12, y + h * seg * k2 * 0.5);
    }
    m.instanceMatrix.needsUpdate = true;
    return t < o.wind + FIM;
  };
}

// veste o golpe: devolve { passo(dt) → continua?, tira() } ou null quando o corpo é o do próprio chefe
export function vestir(o, grupo) {
  const faz = FAZ[o.ver];
  if (!faz) return null;
  const g = new THREE.Group(), move = faz(o, g);
  let t = 0;
  grupo.add(g);
  move(0, 0);
  return { passo: (dt) => { t += dt; return move(Math.min(1, t / o.wind), t); }, tira: () => { g.parent?.remove(g); for (const m of g.children) m.isInstancedMesh && m.dispose(); } };
}

// a parede baixa da onda de choque: só o anel no chão não dizia que dá para pular
export function parede(cor) {
  const m = new THREE.Mesh(peca('parede', () => { const g = new THREE.CylinderGeometry(1, 0.985, 0.5, 72, 1, true).translate(0, 0.25, 0), c = new Float32Array(g.attributes.position.count * 4).fill(1); for (let i = 0; i < c.length / 4; i++) c[i * 4 + 3] = g.attributes.position.getY(i) > 0.3 ? 0 : 0.8; return g.setAttribute('color', new THREE.BufferAttribute(c, 4)); }),
    new THREE.MeshBasicMaterial({ color: cor, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 4;
  return m;
}
