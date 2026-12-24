// Depuração: mostra retratos lado a lado num painel por cima do jogo (para comparar modelos).
// uso no console: await (await import('/src/dev/lineup.js')).lineup(['jae', 'aguiar'], { full: true, turns: [0.35, 3.5] })
import { renderPortraits } from '../ui/portraits.js';
import { ensureModels, preloadModels } from '../models/index.js';

export async function lineup(models, { full = true, turns = [0.35], w = 260, h = 420, anim = 'idle', animTime = 0.3, zoom = null, size = 1 } = {}) {
  await Promise.all([preloadModels(), ensureModels(models)]);
  const renderer = window.__game.renderer;
  let box = document.getElementById('__lineup');
  if (!box) {
    box = document.createElement('div');
    box.id = '__lineup';
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:flex;flex-wrap:wrap;gap:4px;padding:4px;overflow:auto';
    box.onclick = () => box.remove();
    document.body.appendChild(box);
  }
  box.innerHTML = '';
  for (const turn of turns) {
    const defs = models.map((m) => ({ id: m + '_' + turn, model: m, color: '#444444', anims: {}, stats: { size } }));
    const out = renderPortraits(defs, renderer, { full, turn, w, h, anim, animTime, background: false });
    for (const d of defs) {
      const img = new Image();
      img.src = out[d.id];
      img.style.cssText = `width:${w}px;height:${h}px;background:#3a3440` + (zoom ? `;object-fit:none;object-position:${zoom}` : '');
      box.appendChild(img);
    }
  }
  return models.length * turns.length;
}

// FICHA de conferência de um modelo refeito: corpo inteiro (4 ângulos) e busto (4 ângulos) na mesma tela; com dois ou mais
// modelos, 2 + 2 de cada. await (await import('/src/dev/lineup.js')).ficha('morato')
export async function ficha(...models) {
  for (let i = 0; i < 80 && !window.__game?.renderer; i++) await new Promise((r) => setTimeout(r, 300));
  document.getElementById('bootscreen')?.remove();
  const one = models.length === 1;
  let html = '';
  for (const m of models) {
    for (const [full, turns] of [[true, one ? [0, 0.6, 1.6, 3.3] : [0, 0.6]], [false, one ? [0, 0.7, -0.8, 2.6] : [0, 2.6]]]) {
      await lineup([m], { full, turns, w: 245, h: 370 });
      html += document.getElementById('__lineup').innerHTML;
    }
  }
  document.getElementById('__lineup').innerHTML = html;
  return models.join(', ');
}
