// MALHA DO AVESSO: acha pedaços fechados com as faces viradas para dentro (no jogo somem ou ficam pretos, e o contorno os engole).
// Cada pedaço solto tem o volume com sinal; negativo = do avesso. O build.mjs chama sozinho; à mão:
//   node tools/avesso.mjs                     (todos os modelos)     node tools/avesso.mjs public/models/miguel.glb
// Com --desvirar (o build.mjs faz sempre), vira as faces e as normais desses pedaços e regrava o arquivo.
import { readdirSync } from 'node:fs';
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

export async function avesso(arquivo, { desvirar = false } = {}) {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const doc = await io.read(arquivo);
  const ruins = [];
  let mudou = false;
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial();
    if (prim.getMode() !== 4 || mesh.getName().startsWith('COL_')) continue; // os de duas faces também contam: a luz e o contorno saem errados
    const pos = prim.getAttribute('POSITION');
    const idx = prim.getIndices();
    const n = pos.getCount();
    const P = Array.from({ length: n }, (_, i) => pos.getElement(i, []));
    // junta os vértices repetidos nas costuras de cor e UV, senão um pedaço vira vários abertos
    const lo = [0, 1, 2].map((k) => P.reduce((m, p) => Math.min(m, p[k]), Infinity));
    const hi = [0, 1, 2].map((k) => P.reduce((m, p) => Math.max(m, p[k]), -Infinity));
    const passo = Math.max(...hi.map((h, k) => h - lo[k])) / 20000 || 1;
    const chave = new Map();
    const id = P.map((p) => { const c = p.reduce((s, x, k) => s * 20002 + Math.round((x - lo[k]) / passo), 0); if (!chave.has(c)) chave.set(c, chave.size); return chave.get(c); });
    const pai = Array.from({ length: chave.size }, (_, i) => i);
    const raiz = (i) => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
    const T = [];
    for (let i = 0; i < (idx ? idx.getCount() : n); i += 3) {
      const t = [0, 1, 2].map((k) => (idx ? idx.getScalar(i + k) : i + k));
      const [a, b, c] = t.map((v) => id[v]);
      if (a === b || b === c || a === c) continue;
      T.push([t, a, b, c]);
      pai[raiz(a)] = raiz(b); pai[raiz(b)] = raiz(c);
    }
    const pedacos = new Map();
    for (const [t, a, b, c] of T) {
      const r = raiz(a);
      if (!pedacos.has(r)) pedacos.set(r, { tris: 0, vol: 0, area: 0, arestas: new Map(), o: P[t[0]] });
      const s = pedacos.get(r);
      const [u, v, w] = t.map((i) => P[i].map((x, k) => x - s.o[k]));
      const x = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
      s.vol += (u[0] * x[0] + u[1] * x[1] + u[2] * x[2]) / 6;
      const e = v.map((q, k) => q - u[k]), f = w.map((q, k) => q - u[k]);
      s.area += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2;
      s.tris++;
      for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = p < q ? p * chave.size + q : q * chave.size + p; s.arestas.set(k, (s.arestas.get(k) || 0) + 1); }
    }
    const viradas = new Set();
    for (const [r, s] of pedacos) {
      const abertas = [...s.arestas.values()].filter((q) => q === 1).length / s.arestas.size;
      // só pedaço (quase) fechado tem dentro e fora; -0,02 de folga: chapa fina e dobrada dá volume quase zero
      if (s.tris >= 12 && abertas < 0.02 && s.vol / s.area ** 1.5 < -0.004) { viradas.add(r); ruins.push({ malha: mesh.getName(), material: mat ? mat.getName() : '', tris: s.tris, em: s.o.map((x) => +x.toFixed(2)) }); }
    }
    if (!desvirar || !viradas.size) continue;
    // índice trocado (o 2º pelo 3º canto) e normal ao contrário; as cópias soltam o que outra malha por acaso divida
    const nor = prim.getAttribute('NORMAL') && prim.getAttribute('NORMAL').clone();
    const novo = idx ? idx.clone() : doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from({ length: n }, (_, i) => i)).setBuffer(pos.getBuffer());
    const mexidos = new Set();
    for (let i = 0; i < novo.getCount(); i += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => novo.getScalar(i + q));
      if (!viradas.has(raiz(id[a]))) continue;
      novo.setScalar(i + 1, c).setScalar(i + 2, b);
      mexidos.add(a).add(b).add(c);
    }
    prim.setIndices(novo);
    if (nor) { for (const v of mexidos) nor.setElement(v, nor.getElement(v, []).map((x) => -x)); prim.setAttribute('NORMAL', nor); }
    mudou = true;
  }
  if (mudou) { await doc.transform(prune({ propertyTypes: [PropertyType.ACCESSOR], keepAttributes: true, keepLeaves: true })); await io.write(arquivo, doc); }
  return ruins;
}

export const texto = (ruins) => ruins.sort((a, b) => b.tris - a.tris).map((r) => `   do avesso: ${r.malha} (${r.material}), ${r.tris} triângulos, perto de ${r.em.join(' / ')}`).join('\n');

if (process.argv[1] && process.argv[1].endsWith('avesso.mjs')) {
  const desvirar = process.argv.includes('--desvirar');
  const alvo = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const lista = alvo.length ? alvo : ['models', 'npcs'].flatMap((d) => readdirSync(`public/${d}`).filter((f) => f.endsWith('.glb')).map((f) => `public/${d}/${f}`));
  let n = 0;
  for (const f of lista) { const r = await avesso(f, { desvirar }); if (r.length) { n++; console.log(`✖ ${f}: ${r.length} pedaço(s)\n${texto(r.slice(0, 4))}`); } }
  console.log(`${lista.length} modelos, ${n} com pedaço do avesso`);
}
