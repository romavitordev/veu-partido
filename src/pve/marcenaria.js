// OUTRO LADO: a MADEIRA dos móveis que são do jogo (portas, armários do Espreitador, gavetas) — v7.7.0. Antes eram caixas de
// cor chapada, e destoavam dos cenários refeitos. O veio é cinza-claro (a cor do material o tinge: serve a qualquer fase) e
// a folha almofadada (montantes, travessas e almofadas em relevo) é UMA geometria só, com o UV em metros.
import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let grain = null;
// o veio em pé, com nós e riscos de uso (0,9 m por repetição)
export function woodGrainMap() {
  if (grain) return grain;
  if (typeof document === 'undefined') return null; // testes no Node
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#d8d0c8';
  g.fillRect(0, 0, s, s);
  const knots = [[70, 90], [190, 200]];
  for (let x = -10; x < s + 10; x += 2.5) {
    const v = 150 + localRandom() * 105 | 0;
    g.strokeStyle = `rgba(${v},${v - 8},${v - 18},0.55)`;
    g.lineWidth = 1 + localRandom() * 2;
    g.beginPath();
    for (let y = 0; y <= s; y += 12) {
      let q = x + Math.sin((y / s) * Math.PI * 2 + x * 0.03) * 3;
      for (const [kx, ky] of knots) q += Math.sign(q - kx || 1) * 12 * Math.exp(-((y - ky) ** 2) / 900 - ((q - kx) ** 2) / 500);
      g.lineTo(q, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = i % 4 ? 'rgba(40,28,20,0.4)' : 'rgba(255,250,240,0.4)';
    g.lineWidth = 0.8;
    const x = localRandom() * s;
    const y = localRandom() * s;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + localRandom() * 6 - 3, y + 10 + localRandom() * 60); g.stroke();
  }
  grain = new THREE.CanvasTexture(c);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = 4;
  return grain;
}

const M = 1 / 0.9;
// caixa com o UV em metros; `chamfer` = quanto a face da frente encolhe (o relevo da almofada)
function block(w, h, d, x, y, z, chamfer = 0, across = false) {
  const b = new THREE.BoxGeometry(w, h, d);
  const p = b.attributes.position;
  const uv = b.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    if (chamfer && p.getZ(i) > 0) p.setXY(i, p.getX(i) - Math.sign(p.getX(i)) * chamfer, p.getY(i) - Math.sign(p.getY(i)) * chamfer);
    const u = p.getX(i) + p.getZ(i) + x;
    const v = p.getY(i) + y;
    if (across) uv.setXY(i, v * M, u * M); else uv.setXY(i, u * M, v * M); // travessa: o veio corre deitado
  }
  if (chamfer) b.computeVertexNormals();
  b.translate(x, y, z);
  return b;
}

const leaves = new Map();
/** Folha de porta almofadada, centrada na origem, a frente em +z. rows = as alturas relativas das almofadas (de baixo p/ cima). */
export function panelLeaf(w, h, { rows = [1.1, 1.5], depth = 0.06, back = false } = {}) {
  const key = [w, h, rows, depth, back].join();
  if (leaves.has(key)) return leaves.get(key).clone();
  const st = Math.min(0.13, w * 0.2); // montantes e travessas
  const rel = 0.02;
  const parts = [block(w, h, depth, 0, 0, 0)];
  const total = rows.reduce((a, b) => a + b, 0);
  const usable = h - st * (rows.length + 1);
  for (const side of back ? [1, -1] : [1]) {
    const face = [];
    const z = depth / 2 + rel / 2;
    for (const s of [-1, 1]) face.push(block(st, h, rel, s * (w - st) / 2, 0, z));
    let y = -h / 2;
    for (let i = 0; i <= rows.length; i++) {
      face.push(block(w - 2 * st, st, rel, 0, y + st / 2, z, 0, true));
      if (i === rows.length) break;
      const ph = (usable * rows[i]) / total;
      face.push(block(w - 2 * st - 0.05, ph - 0.05, rel * 1.3, 0, y + st + ph / 2, depth / 2 + rel * 0.65, Math.min(0.045, w * 0.06)));
      y += st + ph;
    }
    if (side < 0) face.forEach((f) => f.rotateY(Math.PI));
    parts.push(...face);
  }
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  leaves.set(key, g);
  return g.clone();
}

/** Várias caixas [w, h, d, x, y, z, deitado?] numa geometria só (batentes, cornijas, corpo de armário). */
export function woodBlocks(list) {
  const parts = list.map(([w, h, d, x, y, z, across]) => block(w, h, d, x, y, z, 0, across));
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

// ---------------------------------------------------------------- as superfícies dos interiores da vila (UV em metros)
const maps = new Map();
function canvasMap(key, meters, paint) {
  if (maps.has(key)) return maps.get(key);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  paint(c.getContext('2d'), 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(0.9 / meters); // o UV do block() já vem dividido por 0,9
  t.anisotropy = 4;
  maps.set(key, t);
  return t;
}
const R = (a, b) => a + localRandom() * (b - a);
function specks(g, s, n, lo, hi, r = 3, a = 0.3) {
  for (let i = 0; i < n; i++) { const v = R(lo, hi) | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 10},${localRandom() * a})`; g.fillRect(localRandom() * s, localRandom() * s, R(1, r), R(1, r)); }
}
// pedra talhada a ponteiro: manchas, lascas e fuligem (cinza-claro: a cor do material tinge)
export const stoneMap = () => canvasMap('stone', 1.3, (g, s) => {
  g.fillStyle = '#c4beb4'; g.fillRect(0, 0, s, s);
  specks(g, s, 2600, 90, 245, 6, 0.35);
  for (let i = 0; i < 12; i++) { const x = R(0, s); const y = R(0, s); const r = R(16, 50); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(60,54,48,0.32)' : 'rgba(240,232,216,0.25)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.lineWidth = 1.2;
  for (let i = 0; i < 40; i++) { const x = R(0, s); const y = R(0, s); g.strokeStyle = 'rgba(50,44,38,0.4)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-9, 9), y + R(4, 16)); g.stroke(); g.strokeStyle = 'rgba(255,248,236,0.35)'; g.beginPath(); g.moveTo(x + 1.5, y); g.lineTo(x + 1.5 + R(-9, 9), y + R(4, 16)); g.stroke(); }
});
export const brickMap = () => canvasMap('brick', 0.8, (g, s) => {
  g.fillStyle = '#5c5048'; g.fillRect(0, 0, s, s);
  const h = s / 8; const w = s / 4;
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const v = R(0.75, 1.1); g.fillStyle = `rgb(${230 * v | 0},${205 * v | 0},${190 * v | 0})`; g.fillRect(k * w + (r % 2) * w / 2 + 2, r * h + 2, w - 4, h - 4); }
  specks(g, s, 1800, 20, 200, 4, 0.35);
});
export const metalMap = () => canvasMap('metal', 0.5, (g, s) => {
  g.fillStyle = '#c8c8ca'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${i % 3 ? '40,38,38' : '250,250,250'},${R(0.05, 0.22)})`; g.beginPath(); g.ellipse(R(0, s), R(0, s), R(4, 16), R(3, 10), R(0, 3), 0, Math.PI * 2); g.fill(); }
  specks(g, s, 700, 60, 230, 3, 0.3);
});
export const clothMap = () => canvasMap('cloth', 0.6, (g, s) => {
  g.fillStyle = '#d0c8c0'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 4) { g.fillStyle = `rgba(40,30,24,${R(0.05, 0.22)})`; g.fillRect(0, i, s, 2); g.fillStyle = `rgba(40,30,24,${R(0.05, 0.16)})`; g.fillRect(i, 0, 2, s); }
});

/** Caixa com UV em metros e quina chanfrada (o fio de luz que uma caixa lisa não tem). O veio segue o lado mais comprido. */
export function metricBox(w, h, d, bevel = 0) {
  const b = new THREE.BoxGeometry(w, h, d);
  const p = b.attributes.position;
  const n = b.attributes.normal;
  const uv = b.attributes.uv;
  const dims = [w, h, d];
  const off = localRandom() * 3; // cada tábua com um pedaço diferente do veio
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)];
    const ax = Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(n.getY(i)) > 0.5 ? 1 : 2;
    const [a, q] = [0, 1, 2].filter((k) => k !== ax);
    const [u, v] = dims[a] > dims[q] ? [q, a] : [a, q]; // v = o lado comprido (o veio é em pé na textura)
    uv.setXY(i, (c[u] + off) * M, (c[v] + off * 1.7) * M);
  }
  if (!(bevel > 0)) return b;
  // chanfro nas quatro arestas do comprimento: um tronco octogonal
  const L = dims.indexOf(Math.max(...dims));
  const [A, B] = [0, 1, 2].filter((k) => k !== L);
  const r = Math.min(bevel, dims[A] * 0.3, dims[B] * 0.3);
  const ha = dims[A] / 2; const hb = dims[B] / 2; const hl = dims[L] / 2;
  const ring = [[ha - r, -hb], [ha, -hb + r], [ha, hb - r], [ha - r, hb], [-ha + r, hb], [-ha, hb - r], [-ha, -hb + r], [-ha + r, -hb]];
  const pos = []; const uvs = []; const nor = [];
  const flip = (L === 1); // a ordem dos eixos troca o lado da face
  const put = (a, q, l, na, nq, nl, u, v) => { const P = [0, 0, 0]; P[A] = a; P[B] = q; P[L] = l; pos.push(...P); const N = [0, 0, 0]; N[A] = na; N[B] = nq; N[L] = nl; nor.push(...N); uvs.push((u + off) * M, (v + off * 1.7) * M); };
  const tri = (t) => { for (const k of flip ? [0, 2, 1] : [0, 1, 2]) put(...t[k]); };
  let run = 0;
  for (let i = 0; i < 8; i++) {
    const [a0, b0] = ring[i]; const [a1, b1] = ring[(i + 1) % 8];
    const len = Math.hypot(a1 - a0, b1 - b0);
    const na = (b1 - b0) / len; const nb = -(a1 - a0) / len;
    const v = [[a0, b0, -hl, na, nb, 0, run, -hl], [a1, b1, -hl, na, nb, 0, run + len, -hl], [a1, b1, hl, na, nb, 0, run + len, hl], [a0, b0, hl, na, nb, 0, run, hl]];
    tri([v[0], v[1], v[2]]); tri([v[0], v[2], v[3]]);
    run += len;
  }
  for (const e of [1, -1]) for (let i = 1; i < 7; i++) {
    const q = [ring[0], ring[i], ring[i + 1]].map(([a, bb]) => [a, bb, e * hl, 0, 0, e, a, bb]);
    tri(e > 0 ? q : [q[0], q[2], q[1]]);
  }
  b.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

/** Funde as malhas paradas de um grupo, uma por material. `keep(mesh)` = ficam soltas (as que somem, giram ou piscam). */
export function mergeStatic(group, keep = () => false) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const by = new Map();
  const gone = [];
  group.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || keep(o)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const k = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;
    if (!by.has(k)) by.set(k, { m: o.material, cast: o.castShadow, rec: o.receiveShadow, list: [] });
    by.get(k).list.push(g);
    gone.push(o);
  });
  for (const o of gone) { o.parent.remove(o); o.geometry.dispose(); }
  const out = [];
  for (const { m, cast, rec, list } of by.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(list), m);
    list.forEach((g) => g.dispose());
    mesh.castShadow = cast;
    mesh.receiveShadow = rec;
    group.add(mesh);
    out.push(mesh);
  }
  return out;
}
