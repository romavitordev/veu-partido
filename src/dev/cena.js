// QUADROS GRANDES de um especial, na hora certa (dev): const C = await import('/src/dev/cena.js');
// await C.quadros('arthur', [0.3, 1.1, 2.3], { foe: 'doutor', dist: 5 }) — segundos desde o começo da cinemática, na proporção da tela
import { run } from './specials.js';

export async function quadros(id, tempos, { foe = 'doutor', arena = 'sertao_dia', dist = 5, w = 512, ...o } = {}) {
  await window.__game.load([id, foe], arena);
  const b = document.getElementById('spx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'spx' }));
  b.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;overflow:auto;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start;font:11px sans-serif;color:#fff';
  b.innerHTML = '';
  let i = 0;
  return run(id, { foe, arena, dist, ...o, onFrame({ m, cine }) {
    if (i >= tempos.length || cine < tempos[i] * 60) return;
    m.render();
    const e = m.world.renderer.domElement, h = Math.round(w * 9 / 16);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
    const sh = Math.min(e.height, e.width * 9 / 16), sw = sh * 16 / 9; // recorta em 16:9 pelo meio, sem esticar
    g.drawImage(e, (e.width - sw) / 2, (e.height - sh) / 2, sw, sh, 0, 0, w, h);
    g.fillStyle = '#fff'; g.fillRect(0, 0, 34, 13); g.fillStyle = '#000'; g.fillText(tempos[i], 3, 10);
    b.appendChild(c);
    i++;
  } });
}
