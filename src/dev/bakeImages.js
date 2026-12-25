// RETRATOS E PRÉVIAS como imagens prontas (public/retratos, public/previas). Rodar no console do `npm run dev` quando um modelo,
// uma pose de retrato ou um cenário mudar:
//   const b = await import('/src/dev/bakeImages.js'); await b.portraits(['arthur']); await b.stages();
// Sem lista, refaz todos. O servidor de desenvolvimento grava os arquivos (vite.config.js, bakePlugin).
import { ROSTER } from '../characters/index.js';
import { getForm } from '../characters/forms/index.js';
import { VILLAINS } from '../game/tower.js';
import { ARENA_ORDER, ensureArena } from '../arena/index.js';
import { ensureModels } from '../models/index.js';
import { renderPortraits } from '../ui/portraits.js';
import { renderArenaThumbs } from '../ui/arenaThumbs.js';

async function save(path, url, q) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  const blob = await new Promise((r) => c.toBlob(r, 'image/webp', q));
  const res = await fetch(`/__bake/${path}`, { method: 'POST', body: blob });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return blob.size;
}

export async function portraits(ids = [...VILLAINS, ...ROSTER.map((c) => c.id)]) {
  let bytes = 0;
  for (const id of ids) {
    const def = ROSTER.find((c) => c.id === id) || getForm(id);
    await ensureModels([def.model || def.id]);
    bytes += await save(`retratos/${id}.webp`, renderPortraits([def], window.__game.renderer)[id], 0.86);
  }
  return { n: ids.length, kb: Math.round(bytes / 1024) };
}

// o retrato de 240×320 da página Sobre e do VS: sai em public/retratos/zz_<id>.webp; mover para public/sobre/elenco/<id>.webp
export async function elenco(ids) {
  for (const id of ids) {
    const def = ROSTER.find((c) => c.id === id) || getForm(id);
    await ensureModels([def.model || def.id]);
    await save(`retratos/zz_${id}.webp`, renderPortraits([def], window.__game.renderer, { w: 240, h: 320 })[id], 0.86);
  }
  return ids.length;
}

export async function stages(ids = ARENA_ORDER) {
  let bytes = 0;
  for (const id of ids) {
    await ensureArena(id);
    bytes += await save(`previas/${id}.webp`, renderArenaThumbs(window.__game.renderer, { ids: [id] })[id], 0.8);
  }
  return { n: ids.length, kb: Math.round(bytes / 1024) };
}
