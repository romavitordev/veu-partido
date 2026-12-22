// MODELOS SIMPLIFICADOS no próprio aparelho (2026-12-22; qualidade BAIXA, a do celular): os lutadores têm uns 63 mil triângulos,
// desenhados duas vezes (corpo e contorno) — numa tela de 6 polegadas ninguém vê a diferença para um terço disso. Só a lista
// de triângulos muda: os vértices, os pesos do esqueleto, as texturas e os nomes ficam iguais, e não há outro arquivo a baixar.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';

// ratio: quanto sobra; error: desvio máximo, em fração do tamanho da peça
export const LITE = { fighter: { ratio: 0.36, error: 0.006 }, arena: { ratio: 0.5, error: 0.004 } };
const MIN = 900; // índices: peça pequena fica como está

export async function simplifyScene(root, { ratio, error } = LITE.fighter) {
  await MeshoptSimplifier.ready;
  const done = new Set();
  let before = 0;
  let after = 0;
  root.traverse((o) => {
    const g = o.isMesh && o.geometry;
    if (!g || done.has(g) || !g.index || g.index.count < MIN || g.morphAttributes.position) return;
    done.add(g);
    const p = g.attributes.position;
    if (p.isInterleavedBufferAttribute || !(p.array instanceof Float32Array)) return;
    const idx = g.index.array instanceof Uint32Array ? g.index.array : new Uint32Array(g.index.array);
    const target = Math.floor((idx.length * ratio) / 3) * 3;
    const n = p.count;
    // UV e cor entram na conta para o rosto pintado e as listras não escorregarem
    const uv = g.attributes.uv;
    const attr = new Float32Array(n * 2);
    if (uv) for (let i = 0; i < n; i++) { attr[i * 2] = uv.getX(i); attr[i * 2 + 1] = uv.getY(i); }
    const [out] = MeshoptSimplifier.simplifyWithAttributes(idx, p.array, 3, attr, 2, [0.6, 0.6], null, target, error, []);
    if (!out.length || out.length >= idx.length) return;
    before += idx.length;
    after += out.length;
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(out) : out, 1));
  });
  return { before: before / 3, after: after / 3 };
}
