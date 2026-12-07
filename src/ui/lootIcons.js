// OS ÍCONES DESENHADOS DOS ITENS DO OUTRO LADO (pedido do dono, 2026-12-07: "o [ícone] da moeda e outros ícones ...
// podem ser melhorados"; antes eram caracteres: ● ✦ ♥ ⚗). Um desenho só por item, em caminhos SVG (viewBox 24×24):
// vira <svg> no HTML (lootSvg / iconHtml) e Path2D no canvas (drawLoot) — o HUD, o hub, a loja, o gacha, a tela do baú
// e o ícone que voa do baú aberto mostram o MESMO símbolo. As cores são as de cada item em todo o jogo:
//   ingr  — Ingrediente Ritualístico: a bolsinha de couro com o cristal verde-água (#7affc8), igual ao item no chão
//   coin  — moeda do Outro Lado: disco dourado com o OLHO do Outro Lado em relevo
//   xp    — experiência: três cristais azuis (#6ad1ff), como o cristal que cai dos monstros
//   heal  — poção de cura: o frasco redondo com o líquido verde (#7dffb0), a rolha e a cruz
// No lugar do caractere, as listas de itens usam a FICHA (INGR_ICON = 'ingr', 'coin', 'xp', 'heal').

export const INGR_COLOR = '#7affc8';
export const INGR_ICON = 'ingr';
export const COIN_ICON = 'coin';
export const XP_ICON = 'xp';
export const HEAL_ICON = 'heal';

const LEATHER_RIM = '#f0cf98';
const ICONS = {
  ingr: [
    { d: 'M12 0.6 L15.6 6 L12 11.2 L8.4 6 Z', fill: 'rgba(122,255,200,0.28)' },
    { d: 'M7.2 10.6 C4.2 13.2 3.9 19.4 7.4 21.6 C9.6 22.7 14.4 22.7 16.6 21.6 C20.1 19.4 19.8 13.2 16.8 10.6 Z', fill: '#b07842', stroke: LEATHER_RIM, sw: 1.2 },
    { d: 'M16.8 10.6 C19.8 13.2 20.1 19.4 16.6 21.6 C15.6 22.1 14.2 22.4 12.8 22.5 C15.6 20.6 16.6 15.2 15.4 10.6 Z', fill: 'rgba(60,30,10,0.42)' },
    { d: 'M12 1.4 L14.7 5.8 L12 10.4 L9.3 5.8 Z', fill: INGR_COLOR, stroke: '#1f6e58', sw: 0.8 },
    { d: 'M12 1.4 L12 10.4 L9.3 5.8 Z', fill: '#d8fff0' },
    { d: 'M7.4 10.8 L8.6 8.4 L10.4 9.6 L12 8.2 L13.6 9.6 L15.4 8.4 L16.6 10.8 Z', fill: '#d29a5c', stroke: LEATHER_RIM, sw: 0.9 },
    { d: 'M6.9 10.2 H17.1 V12.1 H6.9 Z', fill: '#5a3418', stroke: LEATHER_RIM, sw: 0.6 },
    { d: 'M12 13.7 A2.9 2.9 0 1 1 11.99 13.7 Z M12 14.2 V19.4 M9.6 16.8 H14.4', stroke: INGR_COLOR, sw: 1.2 },
  ],
  coin: [
    { d: 'M12 1.2 A10.8 10.8 0 1 1 11.99 1.2 Z', fill: '#e6a92e', stroke: '#6e430a', sw: 1.1 },
    { d: 'M12 3.6 A8.4 8.4 0 1 1 11.99 3.6 Z', fill: '#f6c84a', stroke: '#b97a14', sw: 0.8 },
    // o olho do Outro Lado em relevo
    { d: 'M5.6 12 Q12 5.6 18.4 12 Q12 18.4 5.6 12 Z', fill: '#8a560e' },
    { d: 'M12 9.1 A2.9 2.9 0 1 1 11.99 9.1 Z', fill: '#ffe48a' },
    { d: 'M12 9.6 V14.4', stroke: '#4a2c04', sw: 1.3 },
    // o brilho de cima
    { d: 'M5.1 8.6 A7.6 7.6 0 0 1 9.6 4.4', stroke: '#fff6d0', sw: 1.3, alpha: 0.85 },
  ],
  xp: [
    { d: 'M6.6 9.4 L8.8 14 L7.1 21.4 L4.4 14.2 Z', fill: '#2f8fd6', stroke: '#123e66', sw: 0.8 },
    { d: 'M17.4 9.4 L19.6 14.2 L16.9 21.4 L15.2 14 Z', fill: '#2f8fd6', stroke: '#123e66', sw: 0.8 },
    { d: 'M12 1.6 L16.2 9.2 L12 22.2 L7.8 9.2 Z', fill: '#6ad1ff', stroke: '#123e66', sw: 0.9 },
    { d: 'M12 1.6 L12 22.2 L7.8 9.2 Z', fill: '#c8f0ff' },
    { d: 'M12 1.6 L16.2 9.2 L12 10.6 L7.8 9.2 Z', fill: '#e8fbff', alpha: 0.75 },
  ],
  heal: [
    { d: 'M12 8.6 A6.9 6.9 0 1 1 11.99 8.6 Z', fill: 'rgba(210,255,235,0.22)', stroke: '#e0fff2', sw: 1.1 },
    { d: 'M5.2 15.6 Q8.6 13.8 12 15.4 Q15.4 17 18.8 15.4 A6.9 6.9 0 0 1 5.2 15.6 Z', fill: '#4ef59a', stroke: '#1d8a54', sw: 0.6 },
    { d: 'M10.1 4.6 H13.9 V9.2 H10.1 Z', fill: 'rgba(210,255,235,0.3)', stroke: '#e0fff2', sw: 0.9 },
    { d: 'M9.4 2.2 H14.6 V5.1 H9.4 Z', fill: '#b07842', stroke: '#5a3418', sw: 0.6 },
    { d: 'M12 16.3 V20.3 M10 18.3 H14', stroke: '#f2fff8', sw: 1.4 },
    { d: 'M8.2 12.6 Q9 10.9 10.8 10.3', stroke: '#ffffff', sw: 1, alpha: 0.85 },
  ],
};

const svgOf = (l) => `<path d="${l.d}" fill="${l.fill || 'none'}"${l.stroke ? ` stroke="${l.stroke}" stroke-width="${l.sw}" stroke-linejoin="round" stroke-linecap="round"` : ''}${l.alpha ? ` opacity="${l.alpha}"` : ''}/>`;
const SVGS = Object.fromEntries(Object.entries(ICONS).map(([k, ls]) => [k, `<svg class="loot-ico loot-${k}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ls.map(svgOf).join('')}</svg>`]));

export const isLootIcon = (icon) => Object.prototype.hasOwnProperty.call(ICONS, icon);
// o símbolo em HTML (do tamanho do texto: .loot-ico em styles.css)
export function lootSvg(kind) { return SVGS[kind] || ''; }
export function ingrSvg() { return SVGS.ingr; }
export function coinSvg() { return SVGS.coin; }
// o ícone de um item numa lista: a ficha vira o desenho; o resto continua sendo texto escapado
export function iconHtml(icon, esc) { return isLootIcon(icon) ? SVGS[icon] : esc(icon); }

// o símbolo no canvas 2D: centro (cx, cy), `size` px de altura
export function drawLoot(g, kind, cx, cy, size) {
  const ls = ICONS[kind];
  if (!ls || typeof Path2D === 'undefined') return;
  const k = size / 24;
  g.save();
  g.translate(cx - 12 * k, cy - 12 * k);
  g.scale(k, k);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const l of ls) {
    const p = new Path2D(l.d);
    g.globalAlpha = l.alpha ?? 1;
    if (l.fill && l.fill !== 'none') { g.fillStyle = l.fill; g.fill(p); }
    if (l.stroke) { g.strokeStyle = l.stroke; g.lineWidth = l.sw; g.stroke(p); }
  }
  g.restore();
}
export const drawIngr = (g, cx, cy, size) => drawLoot(g, 'ingr', cx, cy, size);
