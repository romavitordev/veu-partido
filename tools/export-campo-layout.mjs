// Grava o layout de Santo Berço — Campo de Batalha (src/arena/santoBercoCampo.js) em JSON para o Blender
// (tools/blender/arena_santo_berco_campo.py). Uma fonte só: a colisão do jogo e a arte do .glb saem dos mesmos números.
//   node tools/export-campo-layout.mjs
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SANTO_BERCO_CAMPO, campoHeight } from '../src/arena/santoBercoCampo.js';

export function campoLayoutJSON() {
  const C = SANTO_BERCO_CAMPO;
  const r = (v) => Math.round(v * 1000) / 1000;
  // o chão de 1 em 1 m, com folga além dos limites (a mata em volta fica em cima dele)
  const B = C.bounds.rects[0];
  const sample = (g) => {
    const heights = [];
    for (let z = g.minZ; z <= g.maxZ + 1e-9; z += g.step) for (let x = g.minX; x <= g.maxX + 1e-9; x += g.step) heights.push(r(campoHeight(x, z)));
    return { ...g, heights };
  };
  // a área de luta com folga (1 m) e, por fora, os morros da mata até a névoa (3 m)
  const grid = sample({ minX: B.minX - 10, maxX: B.maxX + 10, minZ: B.minZ - 10, maxZ: B.maxZ + 10, step: 1 });
  const outer = sample({ minX: B.minX - 90, maxX: B.maxX + 90, minZ: B.minZ - 90, maxZ: B.maxZ + 90, step: 4 });
  const surfaces = C.surfaces.map((s) => ({ ...s, rot: r(s.rot || 0), cx: r(s.cx), cz: r(s.cz), base: r(campoHeight(s.cx, s.cz)) }));
  const decor = C.decor.map((d) => (d.cx !== undefined ? { ...d, base: r(campoHeight(d.cx, d.cz)) } : d));
  return { id: C.id, bounds: C.bounds.rects[0], grid, outer, roads: C.roads, surfaces, decor, spawns: C.spawns };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(dirname(fileURLToPath(import.meta.url)), 'blender', 'santo_berco_campo.json');
  writeFileSync(out, JSON.stringify(campoLayoutJSON()));
  console.log('gravado', out);
}
