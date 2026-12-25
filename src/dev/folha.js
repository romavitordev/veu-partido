// FOLHA DE CORPO INTEIRO (dev): vários lutadores lado a lado, para comparar modelos.
// const F = await import('/src/dev/folha.js'); await F.folha(['kaiser', 'joui'], { w: 200, pose: { anim: 'run', animTime: 0.2, turn: 0.8 } })
import { ROSTER } from '../characters/index.js';
import { getForm } from '../characters/forms/index.js';
import { ensureModels } from '../models/index.js';
import { renderPortraits } from '../ui/portraits.js';

export async function folha(ids, { w = 128, h = w * 1.5, full = true, limpa = true, pose = null } = {}) {
  const b = document.getElementById('spx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'spx' }));
  b.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#223;overflow:auto;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start;font:11px sans-serif;color:#fff';
  if (limpa) b.innerHTML = '';
  for (const id of ids) {
    const def = ROSTER.find((c) => c.id === id) || getForm(id);
    if (!def) { b.append(`${id}?`); continue; }
    await ensureModels([def.model || def.id]);
    const im = new Image(), d = document.createElement('div');
    im.src = renderPortraits([pose ? { ...def, portrait: pose } : def], window.__game.renderer, { w: w * 2, h: h * 2, full })[id];
    im.style.width = `${w}px`;
    d.append(im, document.createElement('br'), id);
    b.append(d);
  }
  return ids.length;
}
