// Mede os botões da tela (celular) no jogo aberto com ?touch=1: quem encosta em quem, o que sai da tela e o que cobre das barras e avisos.
//   const { medir } = await import('/src/dev/toque.js'); await medir()   // com uma luta aberta; troque a largura da janela e repita
import { SETTINGS, TOUCH_SIZES } from '../config/settings.js';

const HUD = '.panel .bar, #pvetasks .tk, #pvehud .pv-hint, #pvehud .pv-top, #timer, #hostline span, #subtitle span';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export async function medir(tamanhos = TOUCH_SIZES) {
  const antes = [SETTINGS.touchSize, SETTINGS.touchMirror], W = innerWidth, H = innerHeight, problemas = [];
  for (const tam of tamanhos) {
    for (const canhoto of [false, true]) {
      SETTINGS.touchSize = tam; SETTINGS.touchMirror = canhoto; // só na memória
      window.__game.touch.layout(); await espera(60); // o jogo só recoloca sozinho quando a janela muda de tamanho
      const B = [...document.querySelectorAll('.tb')].filter((e) => e.offsetWidth).map((e) => { const r = e.getBoundingClientRect(); return { n: (e.dataset.label || e.dataset.a || e.textContent).trim().slice(0, 14), x: r.x + r.width / 2, y: r.y + r.height / 2, d: r.width }; });
      const encosta = B.flatMap((a, i) => B.slice(i + 1).map((b) => [a.n, b.n, Math.hypot(a.x - b.x, a.y - b.y) - (a.d + b.d) / 2]).filter((o) => o[2] < -0.5).map((o) => `${o[0]} × ${o[1]} ${o[2].toFixed(1)}`));
      const fora = B.filter((b) => b.x - b.d / 2 < -0.5 || b.y - b.d / 2 < -0.5 || b.x + b.d / 2 > W + 0.5 || b.y + b.d / 2 > H + 0.5).map((b) => b.n);
      const cobre = [...document.querySelectorAll(HUD)].flatMap((e) => {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') return [];
        return B.map((b) => [b.n, Math.hypot(Math.max(r.left, Math.min(b.x, r.right)) - b.x, Math.max(r.top, Math.min(b.y, r.bottom)) - b.y) - b.d / 2]).filter((o) => o[1] < -0.5).map((o) => `${o[0]} sobre ${e.id || e.className} ${o[1].toFixed(0)}`);
      });
      if (encosta.length + fora.length + cobre.length) problemas.push({ caso: `${tam}%${canhoto ? ' canhoto' : ''}`, encosta, fora, cobre });
    }
  }
  [SETTINGS.touchSize, SETTINGS.touchMirror] = antes;
  window.__game.touch.layout();
  return { tela: `${W}x${H}`, habilidades: document.querySelectorAll('.tb.abil').length, botoes: document.querySelectorAll('.tb').length, problemas };
}
