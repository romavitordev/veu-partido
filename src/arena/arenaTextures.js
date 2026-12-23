import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';

// Texturas dos cenários, pintadas em canvas e aplicadas pelo NOME do material do Blender.
// Os UVs dos cenários vêm da projeção em cubo do Blender (1 unidade = 1 metro), então
// `meters` diz quantos metros a textura cobre antes de repetir.

function tex(size, meters, paint, opts = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  paint(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / meters, 1 / meters);
  t.anisotropy = 8;
  if (opts.roughness !== undefined || opts.glow) return { map: t, roughness: opts.roughness, glow: opts.glow };
  return t;
}

const rnd = (a, b) => a + localRandom() * (b - a);

function noise(g, s, colors, n = 1800, size = [1, 3], alpha = 0.25) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(localRandom() * colors.length)];
    g.globalAlpha = alpha * localRandom();
    const r = rnd(size[0], size[1]);
    g.fillRect(localRandom() * s, localRandom() * s, r, r);
  }
  g.globalAlpha = 1;
}

function bricks(g, s, { base, mortar, rows = 8, cols = 4, vary = 18, dirt = 0.2 }) {
  g.fillStyle = mortar;
  g.fillRect(0, 0, s, s);
  const h = s / rows;
  const w = s / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? w / 2 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * w + off;
      const k = 1 + (localRandom() - 0.5) * vary / 100;
      const [R, G, B] = base;
      g.fillStyle = `rgb(${R * k | 0},${G * k | 0},${B * k | 0})`;
      g.fillRect(x + 2, r * h + 2, w - 4, h - 4);
    }
  }
  noise(g, s, ['#000', '#fff'], 2500, [1, 2], 0.18);
  if (dirt) {
    const grd = g.createLinearGradient(0, s, 0, s * 0.4);
    grd.addColorStop(0, `rgba(30,20,10,${dirt})`);
    grd.addColorStop(1, 'rgba(30,20,10,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }
}

function flyers(titles) {
  return tex(512, 1, (g, s) => {
    g.fillStyle = '#d8d4ca'; g.fillRect(0, 0, s, s);
    const bg = ['#141414', '#b01818', '#e8d020', '#1a3aa0', '#f0ece0', '#2a7a3a', '#e85a1a'];
    for (let i = 0; i < 14; i++) {
      const w = rnd(90, 150), h = rnd(120, 190);
      const x = rnd(-20, s - w + 20), y = rnd(-20, s - h + 20);
      g.save();
      g.translate(x + w / 2, y + h / 2); g.rotate(rnd(-0.12, 0.12));
      const c = bg[i % bg.length];
      g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = c === '#f0ece0' || c === '#e8d020' ? '#141414' : '#f6f0e0';
      g.font = `bold ${Math.round(w / 7)}px Impact, Arial, sans-serif`; g.textAlign = 'center';
      g.fillText(titles[i % titles.length], 0, -h / 6, w - 10);
      g.font = `${Math.round(w / 11)}px Arial, sans-serif`;
      g.fillText('ao vivo', 0, h / 6, w - 10);
      g.restore();
    }
    noise(g, s, ['#000', '#fff'], 1500, [1, 3], 0.2);
  });
}

// ---- Torre da TV Varminho
function dirtSpot(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function torreWall(g, s, { base, fine, seam, stain, stripes }) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += stripes ? 6 : 3) {
    g.globalAlpha = stripes ? rnd(0.25, 0.55) : rnd(0.05, 0.22);
    g.fillStyle = fine[(x / 6 | 0) % 2]; g.fillRect(x, 0, stripes ? 3 : 2, s);
  }
  g.globalAlpha = 1;
  noise(g, s, fine, 5000, [1, 3], 0.3);
  // emendas do papel: a sombra e, em alguns trechos, a ponta descolada
  for (const x of [0, s / 2]) {
    g.fillStyle = seam; g.fillRect(x, 0, 1.6, s);
    for (let i = 0; i < 2; i++) { const y = rnd(0, s - 80); g.fillStyle = seam; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd(5, 12), y + 30, x, y + rnd(50, 80)); g.fill(); }
  }
  for (let i = 0; i < 7; i++) dirtSpot(g, rnd(0, s), rnd(0, s), rnd(30, 95), stain, 0.26);
  for (let i = 0; i < 10; i++) { const x = rnd(0, s); const h = rnd(50, 210); const y = rnd(0, s - h); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(${stain},0.3)`); gr.addColorStop(1, `rgba(${stain},0)`); g.fillStyle = gr; g.fillRect(x, y, rnd(2, 9), h); }
}
function torreCarpet(g, s, base, tones, tiles) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  noise(g, s, tones, 26000, [1, 3], 0.55);
  if (tiles) { g.fillStyle = 'rgba(0,0,0,0.09)'; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2); g.fillStyle = 'rgba(0,0,0,0.3)'; for (const k of [0, s / 2]) { g.fillRect(k, 0, 1.5, s); g.fillRect(0, k, s, 1.5); } }
  for (let i = 0; i < 9; i++) dirtSpot(g, rnd(0, s), rnd(0, s), rnd(20, 80), '14,12,6', 0.26);
}
function torreMetal(g, s, base) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 2) { g.fillStyle = `rgba(${localRandom() < 0.5 ? '255,255,255' : '0,0,0'},${rnd(0.02, 0.07)})`; g.fillRect(0, y, s, 1); }
  noise(g, s, ['#3a3a38', '#b0b2aa'], 900, [1, 3], 0.3);
  g.lineWidth = 1;
  for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(30,28,24,0.3)'; const x = rnd(0, s); const y = rnd(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-24, 24), y + rnd(-10, 10)); g.stroke(); }
  for (let i = 0; i < 5; i++) dirtSpot(g, rnd(0, s), rnd(0, s), rnd(8, 24), '96,54,24', 0.32);
}
function torreScreen(bg, rgb, glow) {
  const t = tex(128, 0.44, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    dirtSpot(g, s / 2, s / 2, s * 0.62, rgb, 0.55);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rgb},${rnd(0, 0.3)})`; g.fillRect(rnd(0, s), rnd(0, s), rnd(1, 4), 1); }
    g.strokeStyle = `rgba(${rgb},0.95)`; g.lineWidth = 3;
    g.beginPath(); g.arc(s / 2, s / 2, 24, 0, 6.28); g.stroke();
    g.beginPath(); for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + k * 2.0944; g[k ? 'lineTo' : 'moveTo'](s / 2 + Math.cos(a) * 24, s / 2 + Math.sin(a) * 24); } g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = 0; y < s; y += 3) g.fillRect(0, y, s, 1);
  }, { roughness: 0.3, glow });
  t.map.offset.set(0.5, 0.5); // o UV em cubo nasce no centro da tela
  return t;
}

export const ARENA_TEXTURES = {
  // ---------------- comuns
  grass_dry: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#8a7a4a'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#6a5a32', '#a8955a', '#5a6a32', '#c2ae70'], 6000, [1, 3], 0.5);
    g.strokeStyle = 'rgba(70,60,30,0.5)';
    for (let i = 0; i < 500; i++) { const x = localRandom() * s, y = localRandom() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 7)); g.stroke(); }
  }, { roughness: 1 }),
  dirt: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#6a5038'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#4a3626', '#8a6a4a', '#3a2a1e', '#a08060'], 6000, [1, 4], 0.45);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(60,40,25,0.35)'; g.beginPath(); g.ellipse(localRandom() * s, localRandom() * s, rnd(3, 10), rnd(2, 6), localRandom() * 3, 0, Math.PI * 2); g.fill(); }
  }, { roughness: 1 }),
  bark: () => tex(128, 1.5, (g, s) => {
    g.fillStyle = '#3a2c22'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(15,10,8,0.7)'; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = localRandom() * s; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd(-8, 8), s / 3, x + rnd(-8, 8), (2 * s) / 3, x + rnd(-6, 6), s); g.stroke(); }
    noise(g, s, ['#5a4636', '#1a120c'], 1500, [1, 3], 0.4);
  }),
  foliage_pine: () => tex(128, 2, (g, s) => {
    g.fillStyle = '#1e3226'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#2a4a34', '#142218', '#3a5a3a'], 3000, [1, 4], 0.6);
  }),
  wood_plank: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#6a4a30'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 32) { g.fillStyle = 'rgba(30,18,10,0.6)'; g.fillRect(0, i, s, 2); }
    g.strokeStyle = 'rgba(40,25,15,0.35)';
    for (let i = 0; i < 60; i++) { const y = localRandom() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s / 3, y + rnd(-4, 4), (2 * s) / 3, y + rnd(-4, 4), s, y); g.stroke(); }
  }),
  wood_dark: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#3a2618'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(15,8,4,0.45)';
    for (let i = 0; i < 80; i++) { const y = localRandom() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s / 3, y + rnd(-5, 5), (2 * s) / 3, y + rnd(-5, 5), s, y); g.stroke(); }
    noise(g, s, ['#000', '#7a5a3a'], 900, [1, 2], 0.25);
  }),
  stone_trim: () => tex(256, 1.5, (g, s) => {
    g.fillStyle = '#a8a092'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#8a8476', '#c2baa8', '#6a6458'], 4000, [1, 4], 0.4);
  }),

  // ---------------- Orfanato Santa Menefreda
  brick_manor: () => tex(512, 1.6, (g, s) => bricks(g, s, { base: [122, 74, 56], mortar: '#6e6258', rows: 22, cols: 7, vary: 26, dirt: 0.3 })),
  stone_manor: () => tex(512, 2, (g, s) => {
    g.fillStyle = '#7a7266'; g.fillRect(0, 0, s, s);
    // blocos de pedra irregulares
    for (let y = 0; y < s; y += 42) {
      let x = -rnd(0, 40);
      while (x < s) { const w = rnd(50, 110); const k = rnd(0.85, 1.12); g.fillStyle = `rgb(${130 * k | 0},${122 * k | 0},${108 * k | 0})`; g.fillRect(x + 3, y + 3, w - 6, 36); x += w; }
    }
    noise(g, s, ['#000', '#fff'], 4000, [1, 3], 0.2);
  }),
  roof_red: () => tex(256, 1.4, (g, s) => {
    g.fillStyle = '#5a2a1e'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 22) {
      for (let x = (y / 22) % 2 ? -14 : 0; x < s; x += 28) {
        const k = rnd(0.8, 1.15);
        g.fillStyle = `rgb(${150 * k | 0},${66 * k | 0},${44 * k | 0})`;
        g.beginPath(); g.ellipse(x + 14, y + 14, 13, 12, 0, 0, Math.PI); g.fill();
      }
    }
    noise(g, s, ['#000', '#2a2a1a'], 2500, [1, 3], 0.3);
  }),
  hedge: () => tex(128, 2, (g, s) => {
    g.fillStyle = '#2e3a22'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#3e4e2a', '#1e2816', '#56643a'], 4000, [2, 5], 0.7);
  }),
  water_pond: () => tex(128, 4, (g, s) => {
    g.fillStyle = '#3a4a46'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(200,220,220,0.15)';
    for (let i = 0; i < 30; i++) { const y = localRandom() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s / 3, y + 3, (2 * s) / 3, y - 3, s, y); g.stroke(); }
  }, { roughness: 0.1 }),
  statue_stone: () => tex(128, 1, (g, s) => {
    g.fillStyle = '#9a968c'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#6a6a5e', '#c4c0b2', '#4a5a3a'], 2500, [1, 3], 0.45);
  }),

  // ---------------- Bar Suvaco Seco
  tile_white: () => tex(256, 0.8, (g, s) => {
    g.fillStyle = '#5a5a58'; g.fillRect(0, 0, s, s);
    const n = 8;
    const w = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = rnd(0.82, 0.96);
      g.fillStyle = `rgb(${226 * k | 0},${224 * k | 0},${216 * k | 0})`;
      g.fillRect(x * w + 2, y * w + 2, w - 4, w - 4);
    }
    // encardido: manchas e escorridos
    for (let i = 0; i < 18; i++) { const x = localRandom() * s; const grd = g.createLinearGradient(x, 0, x, s); grd.addColorStop(0, 'rgba(90,70,40,0)'); grd.addColorStop(1, 'rgba(90,70,40,0.25)'); g.fillStyle = grd; g.fillRect(x, rnd(0, s / 2), rnd(4, 18), s); }
    noise(g, s, ['#3a3020', '#000'], 1500, [1, 3], 0.25);
  }, { roughness: 0.35 }),
  brick_red: () => tex(512, 1.4, (g, s) => bricks(g, s, { base: [140, 64, 44], mortar: '#5a4a40', rows: 18, cols: 6, vary: 30, dirt: 0.25 })),
  concrete_floor: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#4a4642'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#2a2622', '#6a6660', '#3a2a1a'], 6000, [1, 4], 0.4);
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(20,14,8,0.25)'; g.beginPath(); g.ellipse(localRandom() * s, localRandom() * s, rnd(8, 30), rnd(5, 20), localRandom() * 3, 0, Math.PI * 2); g.fill(); }
  }, { roughness: 0.9 }),
  checker_floor: () => tex(256, 1.2, (g, s) => {
    const n = 4;
    const w = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? '#2a2826' : '#b8b2a4';
      g.fillRect(x * w, y * w, w, w);
    }
    noise(g, s, ['#000', '#5a4a30'], 2500, [1, 3], 0.3);
  }, { roughness: 0.6 }),
  ceiling: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#3a3836'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#1a1816', '#5a5652'], 3000, [1, 5], 0.4);
  }),
  asphalt: () => tex(256, 4, (g, s) => {
    g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#1a1a1c', '#4a4a4c', '#3a3a3a'], 8000, [1, 2], 0.6);
  }, { roughness: 0.95 }),
  sidewalk: () => tex(256, 1.5, (g, s) => {
    g.fillStyle = '#6a6862'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#4a4844';
    for (let i = 0; i < s; i += 64) { g.fillRect(i, 0, 3, s); g.fillRect(0, i, s, 3); }
    noise(g, s, ['#000', '#8a8880'], 3000, [1, 3], 0.3);
  }),
  felt_green: () => tex(128, 1, (g, s) => {
    g.fillStyle = '#1e6a3a'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#145a2e', '#2a7a46'], 2500, [1, 2], 0.5);
  }),
  chalkboard: () => tex(256, 1.6, (g, s) => {
    g.fillStyle = '#1e3a2a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(230,230,220,0.85)'; g.fillStyle = 'rgba(230,230,220,0.85)'; g.lineWidth = 2;
    g.font = '18px sans-serif';
    const names = ['Beto', 'Arthur', 'Thiago', 'Samuel', 'Rubens'];
    names.forEach((n, i) => {
      g.fillText(n, 20 + (i % 3) * 80, 40 + Math.floor(i / 3) * 90);
      for (let k = 0; k < 2 + i; k++) { g.beginPath(); g.moveTo(24 + (i % 3) * 80 + k * 8, 50 + Math.floor(i / 3) * 90); g.lineTo(24 + (i % 3) * 80 + k * 8, 72 + Math.floor(i / 3) * 90); g.stroke(); }
    });
  }),
  poster_choro: () => tex(256, 1, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, '#3a1a10'); grd.addColorStop(1, '#a8501e');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    // anjo estilizado
    g.fillStyle = '#d8d0c0';
    g.beginPath(); g.moveTo(60, 200); g.lineTo(80, 90); g.lineTo(100, 200); g.fill();
    g.beginPath(); g.ellipse(80, 80, 12, 14, 0, 0, Math.PI * 2); g.fill();
    for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(80, 110); g.quadraticCurveTo(80 + s2 * 60, 60, 80 + s2 * 50, 150); g.fill(); }
    g.fillStyle = '#f2e8d8'; g.font = 'italic bold 30px serif';
    g.fillText('choro', 128, 100); g.fillText('dos anjos', 120, 140);
  }),
  poster_flame: () => tex(128, 1, (g, s) => {
    g.fillStyle = '#1a2a5a'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#ffb030';
    g.beginPath(); g.moveTo(64, 20); g.quadraticCurveTo(90, 70, 64, 110); g.quadraticCurveTo(38, 70, 64, 20); g.fill();
    g.fillStyle = '#fff2a0';
    g.beginPath(); g.moveTo(64, 50); g.quadraticCurveTo(76, 80, 64, 104); g.quadraticCurveTo(52, 80, 64, 50); g.fill();
  }),
  dartboard: () => tex(128, 0.5, (g, s) => {
    g.fillStyle = '#111'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = i % 2 ? '#e8dcc0' : '#1a1a1a';
      g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 60, (i / 20) * Math.PI * 2, ((i + 1) / 20) * Math.PI * 2); g.fill();
    }
    for (const [r, c] of [[60, '#a01a1a'], [54, null], [38, '#1a7a3a'], [33, null], [8, '#a01a1a']]) {
      if (!c) continue;
      g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2); g.stroke();
    }
  }),
  // placa de 3,4 × 1,2 m: a textura quadrada é esticada na largura, então desenha numa área
  // virtual com a mesma proporção da placa e o título se ajusta para caber inteiro (sem cortar)
  sign_suvaco: () => tex(512, 1, (g, s) => {
    const R = 3.4 / 1.2;
    const W = s * R;
    g.save();
    g.scale(1 / R, 1);
    g.fillStyle = '#7a4a26'; g.fillRect(0, 0, W, s);
    g.strokeStyle = 'rgba(40,20,10,0.4)'; g.lineWidth = 3;
    for (let i = 0; i < 40; i++) { const y = localRandom() * s; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + rnd(-6, 6)); g.stroke(); }
    g.strokeStyle = '#3a2010'; g.lineWidth = 18; g.strokeRect(9, 9, W - 18, s - 18);
    // o crânio com chifres (o enfeite de cima da placa do bar de Hexatombe) dos dois lados
    for (const x of [150, W - 150]) {
      g.fillStyle = '#e8dcc0';
      g.beginPath(); g.ellipse(x, 200, 62, 70, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(x - 36, 240, 72, 56);
      for (const d of [-1, 1]) {
        g.beginPath(); g.moveTo(x + d * 40, 160); g.quadraticCurveTo(x + d * 120, 120, x + d * 110, 40); g.quadraticCurveTo(x + d * 90, 110, x + d * 30, 140); g.fill();
      }
      g.fillStyle = '#2a140a';
      for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * 24, 200, 16, 20, 0, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.moveTo(x, 225); g.lineTo(x - 9, 248); g.lineTo(x + 9, 248); g.fill();
      for (let k = -2; k <= 2; k++) g.fillRect(x + k * 13 - 3, 270, 6, 22);
    }
    // título: maior tamanho que cabe com folga nas bordas
    const title = 'SUVACO SECO';
    let size = 230;
    g.font = `bold ${size}px Georgia, serif`;
    while (g.measureText(title).width > W - 560 && size > 40) { size -= 6; g.font = `bold ${size}px Georgia, serif`; }
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#2a140a'; g.fillText(title, W / 2 + 6, 352 + 6);
    g.fillStyle = '#f6ead2'; g.fillText(title, W / 2, 352);
    g.font = 'italic 64px Georgia, serif';
    g.fillText('bar & sinuca', W / 2, 452);
    g.restore();
  }),
  // ---- o Suvaco Seco de Hexatombe (v5.29)
  brick_bar: () => tex(512, 1.4, (g, s) => bricks(g, s, { base: [140, 64, 44], mortar: '#6a5a50', rows: 18, cols: 6, vary: 30, dirt: 0.2 })),
  paint_wall: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#cfcbc2'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#a8a49a', '#e6e2da', '#8a8478'], 2600, [2, 7], 0.18);
    const grd = g.createLinearGradient(0, s, 0, s * 0.6);
    grd.addColorStop(0, 'rgba(60,50,40,0.25)'); grd.addColorStop(1, 'rgba(60,50,40,0)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  }),
  plaster_red: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#962a22'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#6a1a14', '#b8443a', '#4a1410'], 3000, [2, 8], 0.22);
    g.fillStyle = 'rgba(30,10,8,0.18)';
    for (let i = 0; i < 6; i++) g.fillRect(rnd(0, s), 0, rnd(2, 5), rnd(s * 0.2, s * 0.7));
  }),
  plaster_wall: () => tex(256, 3, (g, s) => { g.fillStyle = '#7a6e62'; g.fillRect(0, 0, s, s); noise(g, s, ['#5a5046', '#9a8e80'], 2600, [2, 8], 0.22); }),
  plaster_wall2: () => tex(256, 3, (g, s) => { g.fillStyle = '#5e6670'; g.fillRect(0, 0, s, s); noise(g, s, ['#3e4650', '#7e8690'], 2600, [2, 8], 0.22); }),
  plaster_wall3: () => tex(256, 3, (g, s) => { g.fillStyle = '#8a7a5a'; g.fillRect(0, 0, s, s); noise(g, s, ['#6a5a3a', '#aa9a7a'], 2600, [2, 8], 0.22); }),
  awning_canvas: () => tex(128, 1.2, (g, s) => {
    g.fillStyle = '#d6b47c'; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(120,80,30,0.18)';
    for (let x = 0; x < s; x += 32) g.fillRect(x, 0, 16, s);
    noise(g, s, ['#5a4020', '#fff'], 600, [1, 3], 0.2);
  }),
  // panfletos de bandas colados uns sobre os outros (paredes brancas do bar em Hexatombe)
  flyers_bands: () => flyers(['LOS CAÍDOS', 'SÁBADO 22H', 'NOITE DO ROCK', 'MURO NEGRO', 'SHOW GRÁTIS', 'VÉU']),
  flyers_bands2: () => flyers(['SAMBA DE SEXTA', 'TRIBUTO', 'OS AVULSOS', 'KARAOKÊ', 'DOMINGO 18H', 'ACÚSTICO']),
  poster_opspor: () => tex(512, 1, (g, s) => {
    g.fillStyle = '#f0ece2'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#1a3a6a'; g.fillRect(0, 0, s, s * 0.3);
    g.fillStyle = '#fff'; g.font = 'bold 76px Arial, sans-serif'; g.textAlign = 'center';
    g.fillText('OPSPOR', s / 2, 110);
    g.font = '30px Arial, sans-serif'; g.fillText('CONSTRUTORA', s / 2, 145);
    // o prédio do anúncio
    g.fillStyle = '#8a9ab0';
    g.fillRect(s * 0.32, s * 0.36, s * 0.36, s * 0.46);
    g.fillStyle = '#d8e4f0';
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) g.fillRect(s * 0.35 + c * 42, s * 0.39 + r * 32, 26, 18);
    g.fillStyle = '#1a3a6a'; g.font = 'bold 34px Arial, sans-serif';
    g.fillText('O FUTURO DO BAIRRO', s / 2, s * 0.9);
    g.font = '22px Arial, sans-serif'; g.fillText('lançamento em breve', s / 2, s * 0.96);
    noise(g, s, ['#5a4a30'], 1400, [1, 4], 0.3);
  }),
  poster_missing: () => tex(256, 1, (g, s) => {
    g.fillStyle = '#ece6d4'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#b01818'; g.font = 'bold 34px Arial, sans-serif'; g.textAlign = 'center';
    g.fillText('DESAPARECIDO', s / 2, 40);
    g.fillStyle = '#6a6458'; g.fillRect(s * 0.25, 56, s * 0.5, 110);
    g.fillStyle = '#3a342c'; g.beginPath(); g.ellipse(s / 2, 100, 26, 32, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(s / 2 - 44, 135, 88, 31);
    g.fillStyle = '#141414'; g.font = 'bold 26px Arial, sans-serif'; g.fillText('CAÍTO ROCHA', s / 2, 196);
    g.font = '15px Arial, sans-serif'; g.fillText('visto pela última vez nesta rua', s / 2, 220);
    g.fillText('qualquer informação ligue', s / 2, 240);
    noise(g, s, ['#5a4a30'], 900, [1, 3], 0.3);
  }),
  // a geladeira amarela de vidro: garrafas iluminadas por dentro
  fridge_bottles: () => tex(256, 1, (g, s) => {
    g.fillStyle = '#e8e4d0'; g.fillRect(0, 0, s, s);
    const cols = ['#c8221c', '#2a7a2a', '#e8a020', '#3a5ac8', '#8a2a8a', '#d8d0a0'];
    for (let r = 0; r < 5; r++) {
      const y = 12 + r * 49;
      g.fillStyle = '#9a968a'; g.fillRect(0, y + 40, s, 4);
      for (let k = 0; k < 10; k++) {
        g.fillStyle = cols[(r * 3 + k) % cols.length];
        g.fillRect(8 + k * 24, y + 8, 14, 32); g.fillRect(12 + k * 24, y, 6, 10);
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(s * 0.1, 0, s * 0.08, s);
  }, { glow: 0.55 }),
  keypad: () => tex(64, 1, (g, s) => {
    g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#7dff9a'; g.fillRect(10, 5, 44, 10);
    g.fillStyle = '#c8c8c0';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.fillRect(12 + c * 15, 20 + r * 11, 10, 8);
  }),
  arcade_tetris: () => tex(256, 1, (g, s) => {
    g.fillStyle = '#060814'; g.fillRect(0, 0, s, s);
    const C = ['#30e0f0', '#f0e030', '#c040f0', '#40f060', '#f04040', '#3060f0', '#f0a030'];
    const cell = 16;
    g.strokeStyle = '#4a4a70'; g.strokeRect(70, 8, cell * 7 + 2, s - 16);
    for (let r = 0; r < 14; r++) {
      if (r < 6) continue;
      for (let c = 0; c < 7; c++) {
        if (r < 10 && localRandom() < 0.5) continue;
        if (r >= 10 && c === 3) continue;
        g.fillStyle = C[(r + c * 2) % C.length]; g.fillRect(71 + c * cell, 9 + r * cell + 8, cell - 1, cell - 1);
      }
    }
    g.fillStyle = C[2]; for (const [c, r] of [[2, 1], [3, 1], [4, 1], [3, 2]]) g.fillRect(71 + c * cell, 9 + r * cell + 8, cell - 1, cell - 1);
    g.fillStyle = '#f0f0ff'; g.font = 'bold 18px monospace';
    g.fillText('SCORE', 196, 40); g.fillText('0413', 196, 64);
  }, { glow: 1.4 }),
  tv_screen: () => tex(256, 1, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, '#2a6ac8'); grd.addColorStop(0.55, '#7ac0f0'); grd.addColorStop(0.56, '#2a8a3a'); grd.addColorStop(1, '#1a5a24');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(s * 0.6, s * 0.75, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, s * 0.86, s, s * 0.14);
    g.fillStyle = '#fff'; g.font = 'bold 22px Arial, sans-serif'; g.fillText('SÃO PAULO 1 x 0', 12, s * 0.95);
  }, { glow: 1.0 }),
  crate_red: () => crate('#b82a24'),
  crate_blue: () => crate('#2a4ab0'),
  crate_yellow: () => crate('#d8a624'),


  // ---------------- Ilha de Tipora
  // a terra clara e rachada da praça (como no mapa do RPG), com tufos de grama
  dirt_cracked: () => tex(512, 7, (g, s) => {
    g.fillStyle = '#b49a78'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#9a8060', '#c8b08a', '#8a7050'], 9000, [1, 3], 0.4);
    g.strokeStyle = 'rgba(70,50,30,0.22)'; g.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      let x = localRandom() * s, y = localRandom() * s;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += rnd(-26, 26); y += rnd(-26, 26); g.lineTo(x, y); }
      g.stroke();
    }
    noise(g, s, ['#5a6a2a', '#4a5a22'], 260, [2, 5], 0.6);
  }, { roughness: 1 }),
  // a terra PISADA dos caminhos da praça (v7.9.0): a mesma terra, só mais escura e lisa
  dirt_worn: () => tex(512, 7, (g, s) => {
    g.fillStyle = '#97805f'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#846c4e', '#a8906c', '#78624a'], 11000, [1, 3], 0.4);
  }, { roughness: 1 }),
  wood_grey: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#5a5248'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 26) { g.fillStyle = 'rgba(20,16,12,0.55)'; g.fillRect(i, 0, 2, s); }
    noise(g, s, ['#000', '#8a8070'], 1400, [1, 3], 0.25);
  }),
  roof_shingle: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#3a2618'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 20) {
      for (let x = (y / 20) % 2 ? -16 : 0; x < s; x += 32) {
        const k = rnd(0.75, 1.15);
        g.fillStyle = `rgb(${84 * k | 0},${60 * k | 0},${40 * k | 0})`;
        g.fillRect(x + 1, y + 1, 30, 18);
      }
    }
    noise(g, s, ['#000', '#3a5a2a'], 1200, [1, 3], 0.3);
  }),
  sea_tipora: () => tex(256, 8, (g, s) => {
    g.fillStyle = '#2a7a72'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(160,220,210,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = localRandom() * s, y = localRandom() * s, w = rnd(14, 40);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke();
    }
  }, { roughness: 0.25 }),

  // ---------------- Coliseu
  sand: () => tex(512, 5, (g, s) => {
    g.fillStyle = '#c9a46a'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#a8844e', '#e0c08a', '#8a6a3a', '#f0d8a8'], 12000, [1, 3], 0.45);
    // rachaduras
    g.strokeStyle = 'rgba(90,60,30,0.45)'; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      let x = localRandom() * s, y = localRandom() * s;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += rnd(-22, 22); y += rnd(-22, 22); g.lineTo(x, y); }
      g.stroke();
    }
  }, { roughness: 1 }),
  stone_block: () => tex(512, 2.4, (g, s) => {
    g.fillStyle = '#7a6448'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 64) {
      let x = -rnd(0, 60);
      while (x < s) { const w = rnd(90, 160); const k = rnd(0.82, 1.12); g.fillStyle = `rgb(${196 * k | 0},${164 * k | 0},${118 * k | 0})`; g.fillRect(x + 3, y + 3, w - 6, 58); x += w; }
    }
    noise(g, s, ['#5a4a32', '#e8d0a0', '#000'], 6000, [1, 4], 0.3);
  }),
  stone_worn: () => tex(256, 2, (g, s) => {
    g.fillStyle = '#b8966a'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#8a6a44', '#d8b888', '#6a5030', '#000'], 6000, [1, 5], 0.35);
  }),
  banner_red: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#9a2a1a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#d8a43a'; g.lineWidth = 6;
    g.strokeRect(14, 14, s - 28, s - 28);
    g.beginPath(); g.arc(s / 2, s / 2, 50, 0, Math.PI * 2); g.moveTo(s / 2, s / 2 - 70); g.lineTo(s / 2, s / 2 + 70); g.moveTo(s / 2 - 50, s / 2 - 20); g.quadraticCurveTo(s / 2, s / 2 - 70, s / 2 + 50, s / 2 - 20); g.stroke();
    noise(g, s, ['#000', '#5a1a10'], 2500, [1, 3], 0.35);
  }),

  // ---------------- Santo Berço
  // reboco claro de casa medieval (as vigas escuras são peças do modelo); manchas de umidade embaixo
  timber_wall: () => tex(256, 2, (g, s) => {
    g.fillStyle = '#e4dcc6'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#c8bea4', '#f2ecdc', '#b0a68c'], 5000, [1, 4], 0.35);
    const grd = g.createLinearGradient(0, s * 0.7, 0, s);
    grd.addColorStop(0, 'rgba(90,80,60,0)'); grd.addColorStop(1, 'rgba(90,80,60,0.25)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  }),
  // grama viva e farta (o Santo Berço deixa o solo "perfeito para viver")
  grass_lush: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#4a6a2a'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#3a5a22', '#5a7a32', '#6a8a3a', '#2e4a1e'], 7000, [1, 3], 0.55);
    g.strokeStyle = 'rgba(30,50,20,0.5)';
    for (let i = 0; i < 600; i++) { const x = localRandom() * s, y = localRandom() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 7)); g.stroke(); }
    // florzinhas de cores estranhas
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#c8a0e8', '#f0d060', '#e87aa0'][i % 3]; g.beginPath(); g.arc(localRandom() * s, localRandom() * s, 1.6, 0, Math.PI * 2); g.fill(); }
  }, { roughness: 1 }),
  hay: () => tex(128, 1, (g, s) => {
    g.fillStyle = '#c8a650'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(120,90,30,0.5)';
    for (let i = 0; i < 300; i++) { const x = localRandom() * s, y = localRandom() * s, a = rnd(-0.4, 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.stroke(); }
  }),
  // o SÍMBOLO ESPIRAL entalhado na laje da praça: espiral de curvas concêntricas e o anel de sigilos em volta
  spiral_symbol: () => tex(512, 1, (g, s) => {
    const c = s / 2;
    // fundo transparente: o entalhe aparece direto sobre a laje de pedra
    g.clearRect(0, 0, s, s);
    g.strokeStyle = 'rgba(30,24,28,0.85)'; g.lineCap = 'round';
    // anel duplo
    g.lineWidth = 6; g.beginPath(); g.arc(c, c, s * 0.46, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(c, c, s * 0.38, 0, Math.PI * 2); g.stroke();
    // sigilos entre os anéis
    g.font = 'bold 26px serif'; g.fillStyle = 'rgba(30,24,28,0.85)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const sig = 'ᛟᚱᛝᛉᚦᛗᛞᚹᛊᛏᚲᛒ';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.save(); g.translate(c + Math.cos(a) * s * 0.42, c + Math.sin(a) * s * 0.42); g.rotate(a + Math.PI / 2); g.fillText(sig[i], 0, 0); g.restore();
    }
    // a espiral: várias curvas saindo do centro e se abrindo
    for (let k = 0; k < 7; k++) {
      g.lineWidth = 7 - k * 0.6;
      g.beginPath();
      for (let t = 0; t <= 1.001; t += 0.01) {
        const a = k * 0.9 + t * Math.PI * 2.2;
        const r = s * (0.03 + 0.31 * t) * (1 - k * 0.06);
        const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
        if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  }),
  lodo_black: () => tex(128, 2, (g, s) => {
    g.fillStyle = '#060508'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(120,110,140,0.25)';
    for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(localRandom() * s, localRandom() * s, rnd(4, 18), 0, Math.PI * 2); g.stroke(); }
  }, { roughness: 0.05 }),
  // ---------------- Acampamento Varminho (Sinais do Outro Lado)
  // grama escura de mato à noite, com falhas de terra
  ground_camp: () => tex(256, 4, (g, s) => {
    g.fillStyle = '#1e2a1c'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#16201a', '#2a3a24', '#3a3424', '#121812', '#34442a'], 7000, [1, 4], 0.5);
    g.strokeStyle = 'rgba(60,80,44,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 400; i++) { const x = localRandom() * s; const y = localRandom() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 7)); g.stroke(); }
  }, { roughness: 1 }),
  // clareira de terra batida em volta da fogueira (decalque redondo, bordas que somem na grama)
  camp_dirt: () => tex(512, 1, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, s * 0.05, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(70,52,36,1)');
    grd.addColorStop(0.55, 'rgba(62,48,34,0.95)');
    grd.addColorStop(0.85, 'rgba(52,44,32,0.45)');
    grd.addColorStop(1, 'rgba(40,40,30,0)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2500; i++) {
      const a = localRandom() * Math.PI * 2; const r = Math.sqrt(localRandom()) * s * 0.45;
      g.fillStyle = localRandom() < 0.5 ? 'rgba(30,22,16,0.4)' : 'rgba(110,90,64,0.35)';
      g.fillRect(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, rnd(1, 3), rnd(1, 3));
    }
    // cinza e carvão perto do fogo
    const ash = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.16);
    ash.addColorStop(0, 'rgba(20,16,14,0.9)'); ash.addColorStop(1, 'rgba(40,36,32,0)');
    g.fillStyle = ash; g.fillRect(0, 0, s, s);
  }),
  // lateral da van "Chico Eletrônicos" dos Cinco: grafite verde neon com o alienígena de asas e o nome em letra cursiva
  van_side: () => tex(1024, 1, (g, s) => {
    const R = 3.1; // proporção do decalque (4,4 m × 1,42 m)
    const W = s * R;
    g.save();
    g.scale(1 / R, 1);
    g.clearRect(0, 0, W, s);
    // linhas de relevo topográfico (a pintura da arte conceitual)
    g.strokeStyle = 'rgba(80,255,120,0.35)'; g.lineWidth = 7;
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      for (let x = 0; x <= W; x += 40) g.lineTo(x, 120 + k * 100 + Math.sin(x * 0.004 + k) * 50 + Math.sin(x * 0.011 + k * 2) * 20);
      g.stroke();
    }
    // alienígena com asas (a marca da van)
    const cx = W * 0.62; const cy = s * 0.47;
    g.fillStyle = 'rgba(60,255,110,0.9)';
    for (const d of [-1, 1]) {
      g.beginPath(); g.moveTo(cx + d * 90, cy);
      g.quadraticCurveTo(cx + d * 420, cy - 260, cx + d * 560, cy - 120);
      g.quadraticCurveTo(cx + d * 400, cy - 60, cx + d * 470, cy + 40);
      g.quadraticCurveTo(cx + d * 300, cy + 20, cx + d * 330, cy + 130);
      g.quadraticCurveTo(cx + d * 200, cy + 60, cx + d * 90, cy + 90);
      g.fill();
    }
    g.beginPath(); g.ellipse(cx, cy - 20, 150, 190, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#081a0c';
    for (const d of [-1, 1]) { g.beginPath(); g.ellipse(cx + d * 66, cy - 30, 58, 92, d * -0.5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,90,200,0.85)';
    g.beginPath(); g.arc(cx, cy + 120, 14, 0, Math.PI * 2); g.fill();
    // nome em letra cursiva, com contorno escuro
    g.font = 'italic bold 230px "Brush Script MT", "Segoe Script", cursive';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.lineWidth = 18; g.strokeStyle = '#06140a';
    g.strokeText('Chico', 120, s * 0.36);
    g.fillStyle = '#ff6ad8'; g.fillText('Chico', 120, s * 0.36);
    g.font = 'italic bold 150px "Brush Script MT", "Segoe Script", cursive';
    g.strokeText('Eletrônicos', 160, s * 0.66);
    g.fillStyle = '#7dff9a'; g.fillText('Eletrônicos', 160, s * 0.66);
    g.restore();
  }, { glow: 0.35 }),
  // placas de papelão escritas à mão dos conspiracionistas
  sign_vindo: () => cardboard(['ELES', 'ESTÃO', 'VINDO!'], '#b01818'),
  sign_levem: () => cardboard(['NOS', 'LEVEM', 'JUNTO'], '#141414', true),
  sign_sinal: () => cardboard(['O SINAL', 'É REAL'], '#1a3aa0'),
  sign_varminho: () => cardboard(['VARMINHO', '26·07·90', 'NÃO', 'ESQUEÇA'], '#141414'),
  // chapa ondulada escura da estação abandonada
  shed_metal: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#26262c'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 16) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, 0, 6, s); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 9, 0, 4, s); }
    noise(g, s, ['#4a2a1a', '#1a1a1e', '#3a3a40'], 1200, [1, 5], 0.4); // ferrugem
  }),
  // porta dupla de metal da estação
  shed_door: () => tex(256, 1, (g, s) => {
    g.fillStyle = '#5a5e68'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#3a3e46'; g.fillRect(s / 2 - 3, 0, 6, s);
    g.strokeStyle = '#2a2c34'; g.lineWidth = 6; g.strokeRect(10, 10, s - 20, s - 20);
    for (const x of [s / 2 - 30, s / 2 + 18]) { g.fillStyle = '#8a8e98'; g.fillRect(x, s * 0.5, 12, 30); }
    noise(g, s, ['#6a3a22', '#2a2a30'], 500, [1, 4], 0.35);
  }),
  // pichação na parede da estação: o símbolo da emissora (antena com ondas) e "TV VARMINHO"
  station_tag: () => tex(512, 1, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.strokeStyle = 'rgba(230,230,240,0.85)'; g.lineWidth = 16; g.lineCap = 'round';
    g.beginPath(); g.moveTo(s / 2, s * 0.62); g.lineTo(s / 2, s * 0.28); g.stroke();
    g.beginPath(); g.moveTo(s * 0.38, s * 0.62); g.lineTo(s / 2, s * 0.4); g.lineTo(s * 0.62, s * 0.62); g.stroke();
    for (const r of [60, 110, 160]) { g.beginPath(); g.arc(s / 2, s * 0.28, r, -Math.PI * 0.85, -Math.PI * 0.15); g.stroke(); }
    g.font = 'bold 64px Impact, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(230,230,240,0.85)';
    g.fillText('TV VARMINHO', s / 2, s * 0.86);
  }),
  // ---------------- Igreja Antiga (a base dos Vampiros em Hexatombe)
  // alvenaria escura de blocos grandes, encardida, com escorridos de sangue velho
  church_stone: () => tex(512, 3, (g, s) => {
    g.fillStyle = '#2a2624'; g.fillRect(0, 0, s, s);
    const rows = 8;
    const h = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -rnd(20, 60) : 0;
      while (x < s) {
        const w = rnd(90, 150);
        const k = rnd(0.78, 1.1);
        g.fillStyle = `rgb(${92 * k | 0},${84 * k | 0},${80 * k | 0})`;
        g.fillRect(x + 3, r * h + 3, w - 6, h - 6);
        x += w;
      }
    }
    noise(g, s, ['#000', '#3a3430', '#8a8078'], 7000, [1, 5], 0.3);
    for (let i = 0; i < 9; i++) { // escorridos de sangue velho
      const x = rnd(0, s);
      const grd = g.createLinearGradient(0, rnd(0, s * 0.5), 0, s);
      grd.addColorStop(0, 'rgba(90,10,10,0.55)');
      grd.addColorStop(1, 'rgba(90,10,10,0)');
      g.fillStyle = grd;
      g.fillRect(x, 0, rnd(3, 9), s);
    }
  }),
  // piso de lajes grandes, rachadas
  church_floor: () => tex(512, 4, (g, s) => {
    g.fillStyle = '#1e1a18'; g.fillRect(0, 0, s, s);
    const n = 4;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const k = rnd(0.75, 1.05);
        g.fillStyle = `rgb(${74 * k | 0},${68 * k | 0},${64 * k | 0})`;
        g.fillRect(c * s / n + 4, r * s / n + 4, s / n - 8, s / n - 8);
      }
    }
    noise(g, s, ['#000', '#5a524c', '#3a0a0a'], 6000, [1, 6], 0.3);
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2;
    for (let i = 0; i < 10; i++) { g.beginPath(); let x = rnd(0, s), y = rnd(0, s); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += rnd(-30, 30); y += rnd(-30, 30); g.lineTo(x, y); } g.stroke(); }
  }),
  // o VITRAL vermelho: os vidros em losango e o chumbo escuro (a luz da lua de sangue atravessa)
  stained_blood: () => tex(256, 0.9, (g, s) => {
    g.fillStyle = '#1a0404'; g.fillRect(0, 0, s, s);
    const n = 6;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const k = rnd(0.6, 1.0);
        g.fillStyle = `rgb(${255 * k | 0},${(30 + 40 * localRandom()) * k | 0},${20 * k | 0})`;
        const cx = (c + 0.5) * s / n;
        const cy = (r + 0.5) * s / n;
        const d = s / n / 2 - 4;
        g.beginPath(); g.moveTo(cx, cy - d); g.lineTo(cx + d, cy); g.lineTo(cx, cy + d); g.lineTo(cx - d, cy); g.closePath(); g.fill();
      }
    }
  }, { glow: 1.6 }),
  table_cloth: () => tex(256, 1.5, (g, s) => {
    g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#b8ae9e', '#efe8dc'], 2000, [1, 3], 0.3);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(110,10,10,${rnd(0.2, 0.5)})`; g.beginPath(); g.arc(rnd(0, s), rnd(0, s), rnd(6, 30), 0, Math.PI * 2); g.fill(); }
  }),
  seraph_stone: () => tex(256, 2, (g, s) => {
    g.fillStyle = '#5a2424'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#2a0a0a', '#8a3a34', '#000'], 5000, [1, 4], 0.35);
  }),

  // ---------------- Mansão Endiabrada (OUTRO LADO: o território do Espreitador)
  // papel de parede adamascado, desbotado, com manchas de umidade escorrendo (a goteira)
  wallpaper_mansao: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#4a3a34'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 64) { g.fillStyle = 'rgba(20,12,10,0.35)'; g.fillRect(x, 0, 6, s); }
    g.fillStyle = 'rgba(150,120,90,0.22)';
    for (let y = 0; y < s; y += 64) for (let x = 0; x < s; x += 64) {
      const ox = x + 32 + ((y / 64) % 2 ? 0 : 0);
      g.beginPath(); g.ellipse(ox, y + 32, 10, 18, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(ox, y + 8); g.lineTo(ox + 14, y + 32); g.lineTo(ox, y + 56); g.lineTo(ox - 14, y + 32); g.closePath(); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
    }
    for (let i = 0; i < 5; i++) {
      const x = rnd(0, s); const w = rnd(20, 60); const h = rnd(80, 300);
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, 'rgba(30,22,14,0.55)'); grd.addColorStop(1, 'rgba(30,22,14,0)');
      g.fillStyle = grd; g.fillRect(x, 0, w, h);
    }
    noise(g, s, ['#000', '#7a6a5a'], 2500, [1, 3], 0.25);
  }),
  // rodada 3 (salas soltas): a sala de jantar em adamascado vinho, o quarto infantil em listras verdes desbotadas com
  // patinhos, o quarto dos olhos em roxo escuro com olhinhos de gato estampados e arranhado
  wallpaper_jantar: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#4a1a1a'; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(170,110,60,0.2)';
    for (let y = 0; y < s; y += 80) for (let x = 0; x < s; x += 80) {
      const ox = x + ((y / 80) % 2 ? 40 : 0) + 20;
      g.beginPath(); g.ellipse(ox, y + 40, 12, 26, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(ox, y + 40, 24, 8, 0, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 4; i++) {
      const x = rnd(0, s); const h = rnd(100, 280);
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, 'rgba(20,8,6,0.55)'); grd.addColorStop(1, 'rgba(20,8,6,0)');
      g.fillStyle = grd; g.fillRect(x, 0, rnd(20, 50), h);
    }
    noise(g, s, ['#000', '#7a3a2a'], 2500, [1, 3], 0.25);
  }),
  wallpaper_infantil: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#5a6a58'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 64) { g.fillStyle = 'rgba(200,210,170,0.18)'; g.fillRect(x, 0, 28, s); }
    g.fillStyle = 'rgba(230,200,90,0.35)';
    for (let y = 30; y < s; y += 96) for (let x = 46; x < s; x += 128) {
      const ox = x + ((y / 96) % 2 ? 64 : 0);
      g.beginPath(); g.ellipse(ox, y, 11, 8, 0, 0, Math.PI * 2); g.fill(); // o patinho
      g.beginPath(); g.arc(ox + 9, y - 8, 5, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 6; i++) { // mofo e descascado
      g.fillStyle = 'rgba(30,34,24,0.35)';
      g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(20, 60), rnd(10, 40), rnd(0, 3), 0, Math.PI * 2); g.fill();
    }
    noise(g, s, ['#000', '#9aa888'], 2500, [1, 3], 0.2);
  }),
  wallpaper_olhos: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#2a2030'; g.fillRect(0, 0, s, s);
    for (let y = 24; y < s; y += 64) for (let x = 24; x < s; x += 64) {
      const ox = x + ((y / 64) % 2 ? 32 : 0);
      g.fillStyle = 'rgba(200,170,60,0.22)';
      g.beginPath(); g.ellipse(ox, y, 9, 5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(10,6,12,0.6)';
      g.fillRect(ox - 1, y - 4, 2, 8); // a pupila fina de gato
    }
    g.strokeStyle = 'rgba(8,4,8,0.6)'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) { // arranhões em trios
      const x = rnd(0, s); const y = rnd(0, s); const l = rnd(30, 90); const a = rnd(-0.4, 0.4);
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + k * 6, y); g.lineTo(x + k * 6 + Math.sin(a) * l, y + Math.cos(a) * l); g.stroke(); }
    }
    noise(g, s, ['#000', '#5a4a6a'], 2500, [1, 3], 0.25);
  }),
  boards_infantil: () => tex(512, 2, (g, s) => {
    g.fillStyle = '#5a4030'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      const c = 80 + Math.floor(rnd(-12, 12));
      g.fillStyle = `rgb(${c + 10},${c - 10},${c - 30})`; g.fillRect(0, y, s, 30);
      g.fillStyle = 'rgba(10,5,2,0.6)'; g.fillRect(0, y + 30, s, 2);
      g.fillRect(rnd(0, s), y, 2, 30);
    }
    noise(g, s, ['#000', '#8a6a4a'], 3000, [1, 3], 0.3);
  }),
  // taco de madeira em espinha de peixe, gasto
  parquet_mansao: () => tex(512, 2, (g, s) => {
    g.fillStyle = '#3e2a1c'; g.fillRect(0, 0, s, s);
    const L = 64; const W = 16;
    for (let y = -L; y < s + L; y += W * 2) for (let x = -L; x < s + L; x += L) {
      for (const k of [0, 1]) {
        g.save(); g.translate(x + k * W, y); g.rotate(k ? -Math.PI / 4 : Math.PI / 4);
        const c = 46 + Math.floor(rnd(-10, 12));
        g.fillStyle = `rgb(${c + 16},${c},${c - 14})`; g.fillRect(0, 0, L * 0.7, W);
        g.strokeStyle = 'rgba(10,5,2,0.6)'; g.strokeRect(0, 0, L * 0.7, W);
        g.restore();
      }
    }
    noise(g, s, ['#000', '#6a4a30'], 3000, [1, 3], 0.3);
  }),
  // tapete persa vermelho escuro, puído
  rug_mansao: () => tex(512, 3, (g, s) => {
    g.fillStyle = '#4a1414'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#a8803a'; g.lineWidth = 10; g.strokeRect(20, 20, s - 40, s - 40);
    g.strokeStyle = '#1a2a3a'; g.lineWidth = 18; g.strokeRect(48, 48, s - 96, s - 96);
    g.fillStyle = 'rgba(168,128,58,0.5)';
    for (let i = 0; i < 8; i++) { g.save(); g.translate(s / 2, s / 2); g.rotate((i / 8) * Math.PI * 2); g.beginPath(); g.ellipse(0, 80, 18, 50, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.fillStyle = '#1a2a3a'; g.beginPath(); g.arc(s / 2, s / 2, 40, 0, Math.PI * 2); g.fill();
    noise(g, s, ['#000', '#7a3a2a'], 6000, [1, 4], 0.35);
  }),
  // lombadas de livros nas estantes da biblioteca
  books_mansao: () => tex(512, 1.4, (g, s) => {
    g.fillStyle = '#140c08'; g.fillRect(0, 0, s, s);
    const shelf = s / 4;
    const cols = ['#5a1a14', '#1a3a24', '#2a2a4a', '#6a4a1a', '#3a1a2a', '#4a3a2a', '#1a1a1a'];
    for (let r = 0; r < 4; r++) {
      let x = 0;
      while (x < s) {
        const w = rnd(10, 26); const h = shelf * rnd(0.62, 0.9);
        g.fillStyle = cols[Math.floor(localRandom() * cols.length)];
        g.fillRect(x, (r + 1) * shelf - h - 6, w - 2, h);
        g.fillStyle = 'rgba(200,170,90,0.45)'; g.fillRect(x + 2, (r + 1) * shelf - h + 8, w - 6, 3);
        x += w;
      }
      g.fillStyle = '#2a1a10'; g.fillRect(0, (r + 1) * shelf - 6, s, 6);
    }
    noise(g, s, ['#000'], 2000, [1, 3], 0.3);
  }),
  // o relógio parado nas 2:11 (a hora do Espreitador na Mansão Endiabrada)
  clock_211: () => tex(256, 1, (g, s) => {
    g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, s, s);
    const c = s / 2;
    g.fillStyle = '#eee4cc'; g.beginPath(); g.arc(c, c, c - 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2a1a10'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#2a1a10'; g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    R.forEach((n, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; g.fillText(n, c + Math.cos(a) * (c - 34), c + Math.sin(a) * (c - 34)); });
    const hand = (ang, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(ang) * len, c + Math.sin(ang) * len); g.stroke(); };
    hand(((2 + 11 / 60) / 12) * Math.PI * 2 - Math.PI / 2, c * 0.45, 8);
    hand((11 / 60) * Math.PI * 2 - Math.PI / 2, c * 0.7, 5);
    g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(c, c, 8, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(40,30,20,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(c - 60, 40); g.lineTo(c + 10, c + 30); g.stroke(); // o vidro trincado
  }),
  // a marcenaria da Mansão (v7.7.0): mogno com veio e verniz gasto — deitado (tampos, molduras) e em pé (portas, pernas)
  wood_mansao: () => tex(256, 0.9, (g, s) => mahogany(g, s, [84, 50, 30]), { roughness: 0.5 }),
  wood_v_mansao: () => tex(256, 0.9, (g, s) => { g.translate(s, 0); g.rotate(Math.PI / 2); mahogany(g, s, [74, 43, 26]); }, { roughness: 0.55 }),
  wood_light_mansao: () => tex(256, 0.9, (g, s) => mahogany(g, s, [122, 86, 54]), { roughness: 0.6 }),
  wood_panel_mansao: () => tex(256, 1.1, (g, s) => mahogany(g, s, [60, 38, 24]), { roughness: 0.6 }),
  velvet_mansao: () => tex(256, 0.8, (g, s) => velvet(g, s, [92, 26, 36])),
  velvet_green_mansao: () => tex(256, 0.8, (g, s) => velvet(g, s, [40, 72, 54])),
  curtain_mansao: () => tex(256, 0.9, (g, s) => velvet(g, s, [84, 20, 30], true)),
  linen_mansao: () => tex(256, 0.8, (g, s) => { weave(g, s, [168, 160, 144]); stains(g, s, 5, 'rgba(92,70,40,0.16)'); }),
  dust_sheet_mansao: () => tex(256, 1.2, (g, s) => { weave(g, s, [152, 147, 136]); stains(g, s, 6, 'rgba(60,54,44,0.18)'); }),
  marble_mansao: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#8b867c'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#6e6a62', '#a39d92'], 1400, [3, 12], 0.22);
    for (let i = 0; i < 16; i++) { // veios que se bifurcam
      let x = rnd(0, s); let y = rnd(0, s); let a = rnd(0.3, 1.2);
      g.strokeStyle = i % 3 ? 'rgba(52,46,42,0.5)' : 'rgba(206,198,182,0.5)'; g.lineWidth = rnd(0.6, 2.2);
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 14; k++) { a += rnd(-0.45, 0.45); x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y); }
      g.stroke();
    }
  }, { roughness: 0.4 }),
  carpet_persa_mansao: () => tex(512, 1, (g, s) => persian(g, s, '#561519', '#1c2836', '#a3783c'), { roughness: 1 }),
  carpet_verde_mansao: () => tex(512, 1, (g, s) => persian(g, s, '#26402f', '#3c1a1c', '#a08a52'), { roughness: 1 }),
  globe_mansao: () => tex(256, 0.6, (g, s) => {
    g.fillStyle = '#4c5a4c'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#a08450';
    for (let i = 0; i < 9; i++) { const x = rnd(0, s); const y = rnd(0, s); g.beginPath(); for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; const r = rnd(16, 46); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); } g.fill(); }
    g.strokeStyle = 'rgba(30,24,14,0.45)'; g.lineWidth = 1;
    for (let i = 0; i < s; i += 32) { g.strokeRect(i, -2, 32, s + 4); g.strokeRect(-2, i, s + 4, 32); }
  }),
  // retrato a óleo escurecido (o rosto apagado)
  portrait_mansao: () => tex(256, 1, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s * 0.42, 10, s / 2, s / 2, s * 0.7);
    grd.addColorStop(0, '#5a4a36'); grd.addColorStop(1, '#120c08');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(s / 2, s * 0.4, 40, 52, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(s / 2, s * 0.92, 90, 70, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(242,194,48,0.9)'; // olhos amarelos riscados no quadro
    for (const x of [-14, 14]) { g.beginPath(); g.arc(s / 2 + x, s * 0.38, 4, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#7a5a2a'; g.lineWidth = 16; g.strokeRect(8, 8, s - 16, s - 16);
  }),
  // ---------------- Escola Nostradamus (2ª dungeon do Outro Lado). PROPOSTA: a wiki não descreve as superfícies;
  // pintura de escola pública/particular brasileira dos anos 2000: parede de tinta verde-acinzentada descascando,
  // piso de granilite, carteiras de madeira, armários de aço riscados e o bunker de blocos de concreto
  wall_escola: () => tex(512, 2.4, (g, s) => {
    g.fillStyle = '#7c8a70'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#6a7860', '#8e9c82', '#5a6450'], 9000, [1, 4], 0.35);
    // tinta descascando: lascas mais claras (o reboco) com borda escura
    for (let i = 0; i < 14; i++) {
      const x = rnd(0, s); const y = rnd(0, s); const r = rnd(4, 14);
      g.fillStyle = 'rgba(40,44,34,0.45)'; g.beginPath(); g.ellipse(x, y, r + 2, r * 0.7 + 2, rnd(0, 3), 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(190,184,164,0.8)'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd(0, 3), 0, Math.PI * 2); g.fill();
    }
    // escorridos de umidade e marcas de mão/mochila
    for (let i = 0; i < 9; i++) { const x = rnd(0, s); const h = rnd(60, 260); const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(40,40,26,0.35)'); grd.addColorStop(1, 'rgba(40,40,26,0)'); g.fillStyle = grd; g.fillRect(x, rnd(0, s - h), rnd(3, 10), h); }
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(30,30,24,0.05)'; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(20, 50), rnd(8, 18), 0, 0, Math.PI * 2); g.fill(); }
  }, { roughness: 0.9 }),
  wall_escola_queimada: () => tex(512, 2.4, (g, s) => {
    g.fillStyle = '#3a3632'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#1a1816', '#4e4840', '#5a3a26'], 9000, [1, 5], 0.45);
    // fuligem subindo em línguas (o incêndio do laboratório)
    for (let i = 0; i < 12; i++) { const x = rnd(0, s); const w = rnd(30, 90); const grd = g.createLinearGradient(0, s, 0, 0); grd.addColorStop(0, 'rgba(8,6,6,0.7)'); grd.addColorStop(1, 'rgba(8,6,6,0)'); g.fillStyle = grd; g.beginPath(); g.moveTo(x - w / 2, s); g.quadraticCurveTo(x + rnd(-30, 30), s / 2, x + rnd(-20, 20), rnd(0, s / 3)); g.quadraticCurveTo(x + rnd(-30, 30), s / 2, x + w / 2, s); g.fill(); }
    // rachaduras
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { let x = rnd(0, s); let y = rnd(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-18, 18); y += rnd(6, 22); g.lineTo(x, y); } g.stroke(); }
  }, { roughness: 1 }),
  // granilite: placas de 40 cm com junta e pedrinhas
  floor_escola: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#3a3630'; g.fillRect(0, 0, s, s);
    const n = 4; const w = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = rnd(0.92, 1.06);
      g.fillStyle = `rgb(${106 * k | 0},${100 * k | 0},${90 * k | 0})`;
      g.fillRect(x * w + 2, y * w + 2, w - 4, w - 4);
    }
    noise(g, s, ['#d8d0c0', '#2a2620', '#8a5a3a', '#e8e4dc', '#4a4a50'], 14000, [1, 3], 0.6);
    // gasto no meio (onde os alunos passam) e encardido
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(20,16,10,0.18)'; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(20, 60), rnd(10, 30), rnd(0, 3), 0, Math.PI * 2); g.fill(); }
  }, { roughness: 0.55 }),
  wood_escola: () => tex(256, 1.2, (g, s) => woodGrain(g, s, [106, 74, 48])),
  wood_light_escola: () => tex(256, 1.2, (g, s) => woodGrain(g, s, [154, 122, 82])),
  // aço pintado dos armários: riscos, amassados e ferrugem nas bordas
  locker_escola: () => tex(256, 1, (g, s) => {
    g.fillStyle = '#3e5a6a'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#34505e', '#4a6878'], 3000, [1, 3], 0.4);
    g.strokeStyle = 'rgba(200,210,214,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const x = rnd(0, s); const y = rnd(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-30, 30), y + rnd(-8, 8)); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(110,60,30,0.35)'; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(3, 9), rnd(2, 6), 0, 0, Math.PI * 2); g.fill(); }
    const grd = g.createLinearGradient(0, s, 0, s * 0.7); grd.addColorStop(0, 'rgba(20,16,10,0.35)'); grd.addColorStop(1, 'rgba(20,16,10,0)'); g.fillStyle = grd; g.fillRect(0, 0, s, s);
  }, { roughness: 0.5 }),
  steel_escola: () => tex(256, 1, (g, s) => {
    g.fillStyle = '#6a6e72'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) { g.fillStyle = `rgba(${localRandom() < 0.5 ? '255,255,255' : '0,0,0'},${rnd(0.02, 0.07)})`; g.fillRect(0, y, s, 1); }
    noise(g, s, ['#3a3a3a', '#8a8e92'], 1200, [1, 3], 0.3);
  }, { roughness: 0.4 }),
  // o bunker: blocos de concreto com junta e infiltração
  wall_bunker: () => tex(256, 1.6, (g, s) => {
    bricks(g, s, { base: [78, 78, 74], mortar: '#2e2e2a', rows: 8, cols: 4, vary: 10, dirt: 0.35 });
    noise(g, s, ['#5a5a54', '#3a3a36'], 4000, [1, 4], 0.35);
  }, { roughness: 1 }),
  rust_bunker: () => tex(128, 1, (g, s) => {
    g.fillStyle = '#5a3a26'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#8a4a20', '#2a1a10', '#6a5a4a'], 3000, [1, 4], 0.55);
  }, { roughness: 0.8 }),

  // ---------------- Torre da TV Varminho (v7.6.0): os nomes são os materiais de tools/blender/arena_torre.py
  // papel de parede bege de escritório dos anos 90: textura fina, emendas a cada 1,2 m, manchas e desbotado
  wall_torre: () => tex(512, 2.4, (g, s) => torreWall(g, s, { base: '#a39778', fine: ['#8f8366', '#b5a98a'], seam: 'rgba(60,48,30,0.45)', stain: '70,52,26' }), { roughness: 0.95 }),
  wall_torre_dark: () => tex(512, 2.4, (g, s) => torreWall(g, s, { base: '#43443f', fine: ['#35362f', '#53544c'], seam: 'rgba(8,8,6,0.6)', stain: '10,10,8' }), { roughness: 0.95 }),
  // os Becos: papel listrado amarelo-esverdeado (ep. 7, 1h47)
  wall_becos: () => tex(512, 2.4, (g, s) => torreWall(g, s, { base: '#aeae78', fine: ['#9c9c66', '#bebe8c'], seam: 'rgba(70,70,36,0.55)', stain: '80,74,30', stripes: true }), { roughness: 0.95 }),
  // o 4º andar tomado: a parede verde com infiltração e veios de gosma
  wall_lab_verde: () => tex(512, 2.4, (g, s) => {
    torreWall(g, s, { base: '#33502f', fine: ['#26401f', '#41623a'], seam: 'rgba(8,16,8,0.6)', stain: '8,14,6' });
    for (let i = 0; i < 16; i++) {
      let x = rnd(0, s); let y = rnd(-40, s * 0.7);
      g.strokeStyle = `rgba(${rnd(60, 110) | 0},${rnd(140, 190) | 0},50,${rnd(0.12, 0.34)})`; g.lineWidth = rnd(1.5, 5); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += rnd(-9, 9); y += rnd(12, 40); g.lineTo(x, y); }
      g.stroke();
    }
  }, { roughness: 0.7 }),
  carpet_torre: () => tex(512, 2, (g, s) => torreCarpet(g, s, '#4c5054', ['#3a3e42', '#62666a', '#2e3032'], true), { roughness: 1 }),
  carpet_becos: () => tex(512, 2, (g, s) => torreCarpet(g, s, '#7c7c50', ['#64643e', '#94946a', '#54542f'], false), { roughness: 1 }),
  // vinílico em placas de 40 cm, encerado e riscado
  floor_torre: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#2e2c27'; g.fillRect(0, 0, s, s);
    const n = 4; const w = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = rnd(0.93, 1.05) * ((x + y) % 2 ? 0.86 : 1);
      g.fillStyle = `rgb(${112 * k | 0},${108 * k | 0},${96 * k | 0})`;
      g.fillRect(x * w + 1, y * w + 1, w - 2, w - 2);
      g.save(); g.beginPath(); g.rect(x * w + 1, y * w + 1, w - 2, w - 2); g.clip();
      for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(${localRandom() < 0.5 ? '200,196,180' : '40,38,32'},0.12)`; g.lineWidth = rnd(1, 4); const a = x * w + rnd(0, w); g.beginPath(); g.moveTo(a, y * w); g.lineTo(a + rnd(-20, 20), y * w + w); g.stroke(); }
      g.restore();
    }
    noise(g, s, ['#2a2824', '#8e8a7c'], 3500, [1, 2], 0.35);
    for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(16,14,10,0.35)'; g.lineWidth = 2; g.beginPath(); const x = rnd(0, s); const y = rnd(0, s); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + rnd(-10, 10), x + rnd(30, 70), y + rnd(-20, 20)); g.stroke(); }
    for (let i = 0; i < 7; i++) dirtSpot(g, rnd(0, s), rnd(0, s), rnd(24, 70), '16,14,8', 0.3);
  }, { roughness: 0.5 }),
  concrete_torre: () => tex(512, 3, (g, s) => {
    g.fillStyle = '#4a4d46'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#34372f', '#5e6158', '#2a2c26'], 9000, [1, 5], 0.4);
    for (let i = 0; i < 12; i++) dirtSpot(g, rnd(0, s), rnd(0, s), rnd(30, 90), i % 3 ? '14,18,10' : '50,90,30', 0.3);
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) { let x = rnd(0, s); let y = rnd(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-30, 30); y += rnd(-30, 30); g.lineTo(x, y); } g.stroke(); }
  }, { roughness: 0.9 }),
  wood_torre: () => tex(256, 1.2, (g, s) => woodGrain(g, s, [104, 72, 46])),
  steel_torre: () => tex(256, 1, (g, s) => torreMetal(g, s, '#6e7274'), { roughness: 0.45 }),
  arquivo_torre: () => tex(256, 1, (g, s) => torreMetal(g, s, '#7e7f75'), { roughness: 0.55 }),
  arquivo_frente_torre: () => tex(256, 1, (g, s) => torreMetal(g, s, '#97978a'), { roughness: 0.55 }),
  sofa_torre: () => tex(256, 0.6, (g, s) => {
    g.fillStyle = '#5c3834'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) for (let x = 0; x < s; x += 4) { g.fillStyle = (x + y) % 8 ? 'rgba(0,0,0,0.14)' : 'rgba(255,220,200,0.07)'; g.fillRect(x, y, 3, 3); }
    noise(g, s, ['#3a201c', '#7c5048'], 1500, [1, 3], 0.3);
    for (let i = 0; i < 3; i++) dirtSpot(g, rnd(0, s), rnd(0, s), rnd(20, 50), '20,10,8', 0.3);
  }, { roughness: 1 }),
  // o casulo: casca orgânica com escamas, veios e pontos claros
  casulo_torre: () => tex(512, 1.4, (g, s) => {
    g.fillStyle = '#5c6e3e'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#46582c', '#74884e', '#38461f'], 6000, [2, 7], 0.35);
    for (let i = 0; i < 40; i++) { let x = rnd(0, s); let y = rnd(0, s); let a = rnd(0, 6.28); g.strokeStyle = `rgba(28,38,16,${rnd(0.25, 0.6)})`; g.lineWidth = rnd(1, 3); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { a += rnd(-0.5, 0.5); x += Math.cos(a) * 13; y += Math.sin(a) * 13; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 9; i++) dirtSpot(g, rnd(0, s), rnd(0, s), rnd(20, 60), '170,190,110', 0.22);
  }, { roughness: 0.55 }),
  raiz_torre: () => tex(256, 0.5, (g, s) => {
    g.fillStyle = '#22331f'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { g.strokeStyle = localRandom() < 0.5 ? 'rgba(8,14,6,0.5)' : 'rgba(80,120,60,0.28)'; g.lineWidth = rnd(1, 4); const y = rnd(0, s); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s / 3, y + rnd(-14, 14), s * 0.66, y + rnd(-14, 14), s, y); g.stroke(); }
  }, { roughness: 0.45 }),
  bell_ornate: () => tex(512, 1.6, (g, s) => {
    g.fillStyle = '#7e7246'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#5a5030', '#a89a62', '#3e5a3a'], 7000, [1, 5], 0.4);
    // faixas de sinais gravados e a pátina verde escorrida
    g.strokeStyle = 'rgba(30,26,12,0.75)'; g.lineWidth = 3;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const x = (c + 0.5) * s / 8; const y = (r + 0.5) * s / 4; const k = (r * 3 + c * 5) % 4;
      g.beginPath();
      if (k === 0) g.arc(x, y, 14, 0, 6.28); else if (k === 1) { g.moveTo(x, y - 15); g.lineTo(x + 14, y + 11); g.lineTo(x - 14, y + 11); g.closePath(); } else if (k === 2) { g.arc(x, y, 14, 0.6, 4.4); g.moveTo(x, y); g.lineTo(x + 12, y - 12); } else { g.moveTo(x - 12, y - 12); g.lineTo(x + 12, y + 12); g.moveTo(x, y - 15); g.lineTo(x, y + 15); }
      g.stroke();
    }
    for (let i = 0; i < 14; i++) { const x = rnd(0, s); const h = rnd(60, 220); const y = rnd(0, s - h); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(70,130,90,0.45)'); gr.addColorStop(1, 'rgba(70,130,90,0)'); g.fillStyle = gr; g.fillRect(x, y, rnd(4, 14), h); }
  }, { roughness: 0.4 }),
  // telas: o brilho sai da própria imagem (linhas de varredura, chiado e o sinal)
  screen_verde: () => torreScreen('#0a1a0c', '90,255,120', 1.5),
  screen_vermelha: () => torreScreen('#1a0806', '255,80,60', 1.4),

  // ---------------- Ferro Velho (Hexatombe): terra de cânion encharcada de óleo, paredão em estratos, sucata
  junk_dirt: () => tex(512, 6, (g, s) => {
    g.fillStyle = '#6a4a34'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#4a3222', '#8a6448', '#3a2a20', '#7a5a40'], 12000, [1, 4], 0.45);
    for (let i = 0; i < 14; i++) { // poças de óleo
      const x = localRandom() * s, y = localRandom() * s, r = rnd(10, 40);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(14,10,8,0.55)'); grd.addColorStop(1, 'rgba(14,10,8,0)');
      g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    noise(g, s, ['#8a8a8a', '#5a3a2a'], 500, [2, 5], 0.5); // parafusos e cacos
  }, { roughness: 1 }),
  canyon_rock: () => tex(512, 6, (g, s) => {
    g.fillStyle = '#5a4a44'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += rnd(10, 30)) { // estratos horizontais
      const k = rnd(0.75, 1.2);
      g.fillStyle = `rgba(${110 * k | 0},${88 * k | 0},${76 * k | 0},0.5)`;
      g.fillRect(0, y, s, rnd(4, 16));
    }
    noise(g, s, ['#2a2224', '#7a6a60', '#3a3034'], 9000, [1, 5], 0.4);
  }, { roughness: 1 }),
  canyon_rock_dark: () => tex(512, 5, (g, s) => {
    g.fillStyle = '#3e3434'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += rnd(12, 34)) { g.fillStyle = `rgba(20,16,18,${rnd(0.2, 0.5)})`; g.fillRect(0, y, s, rnd(3, 10)); }
    noise(g, s, ['#1a1416', '#5a4a46'], 8000, [1, 5], 0.4);
  }, { roughness: 1 }),
  rust_metal: () => tex(256, 1.5, (g, s) => {
    g.fillStyle = '#6a3a22'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#a0521e', '#3a2014', '#7a6a5a', '#c06a28'], 5000, [1, 6], 0.5);
    g.fillStyle = 'rgba(30,20,14,0.6)';
    for (let i = 0; i < 16; i++) g.fillRect(localRandom() * s, localRandom() * s, 4, 4); // rebites
  }, { roughness: 0.85 }),
  // chapa ondulada enferrujada, cada faixa de um tom (remendos de várias chapas)
  corrugated_rust: () => tex(256, 2.4, (g, s) => {
    const tones = ['#5a4030', '#6a3a26', '#4a4440', '#7a5030', '#3e3a36'];
    for (let x = 0; x < s; x += 64) { g.fillStyle = tones[Math.floor(localRandom() * tones.length)]; g.fillRect(x, 0, 64, s); }
    for (let x = 0; x < s; x += 10) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x, 0, 4, s); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 6, 0, 3, s); }
    noise(g, s, ['#a0521e', '#2a1a10'], 2500, [1, 6], 0.45);
    const grd = g.createLinearGradient(0, s, 0, 0); // escorrido de ferrugem de baixo para cima
    grd.addColorStop(0, 'rgba(90,40,14,0.5)'); grd.addColorStop(0.5, 'rgba(90,40,14,0)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  }, { roughness: 0.85 }),

  // ---------------- A CAVERNA CENTRAL (Santo Berço, Ato 4): rocha escura e marrom, úmida, com lascas; a terra batida
  cave_rock: () => tex(512, 3.2, (g, s) => {
    g.fillStyle = '#4c4038'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 230; i++) { // lascas: um plano claro e a sombra do lado de baixo (dá a volta na borda)
      const x = rnd(0, s), y = rnd(0, s), r = rnd(14, 58), k = 4 + (i % 3), a0 = rnd(0, 6);
      const P = Array.from({ length: k }, (_, j) => [Math.cos(a0 + (j / k) * 6.283) * r * rnd(0.6, 1.1), Math.sin(a0 + (j / k) * 6.283) * r * rnd(0.4, 0.8)]);
      const v = rnd(0.62, 1.3);
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        if (x + ox < -70 || x + ox > s + 70 || y + oy < -70 || y + oy > s + 70) continue;
        const shape = (dx, dy, c) => { g.fillStyle = c; g.beginPath(); P.forEach(([px, py], j) => (j ? g.lineTo : g.moveTo).call(g, x + ox + px + dx, y + oy + py + dy)); g.closePath(); g.fill(); };
        shape(3, 5, 'rgba(14,10,8,0.42)');
        shape(0, 0, `rgba(${84 * v | 0},${70 * v | 0},${60 * v | 0},0.62)`);
      }
    }
    noise(g, s, ['#1c1614', '#7c6c5e', '#2e2622'], 9000, [1, 4], 0.35);
  }, { roughness: 0.92 }),
  cave_stone: () => tex(256, 1.6, (g, s) => {
    g.fillStyle = '#40362f'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#1c1614', '#6c5e52', '#2e2622', '#554840'], 6000, [1, 9], 0.4);
  }, { roughness: 0.95 }),
  cave_dirt: () => tex(512, 3.6, (g, s) => {
    g.fillStyle = '#54432f'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rnd(0, 1) < 0.5 ? '34,25,18' : '112,92,68'},${rnd(0.06, 0.2)})`; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(16, 70), rnd(10, 40), rnd(0, 3), 0, Math.PI * 2); g.fill(); }
    noise(g, s, ['#2a1f16', '#86705a', '#3c2e22'], 11000, [1, 4], 0.42);
    for (let i = 0; i < 90; i++) { const x = rnd(0, s), y = rnd(0, s), r = rnd(2, 6); g.fillStyle = 'rgba(18,13,10,0.6)'; g.beginPath(); g.ellipse(x + 1.5, y + 2, r, r * 0.7, 0, 0, 7); g.fill(); g.fillStyle = `rgba(${rnd(96, 140) | 0},${rnd(82, 116) | 0},${rnd(66, 94) | 0},0.85)`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, 7); g.fill(); }
  }, { roughness: 1 }),
  // ---- CIRCO DOS PSIKOLERA (Hexatombe): terra clara de sol, tábuas pintadas e gastas, a lona listrada
  // ---------------- Acampamento dos Pássaros (Hexatombe)
  // o pano das barracas: vermelho escuro TRANÇADO (o modelo 3D da wiki), com manchas de sangue e de chuva
  bird_tent_red: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#7a2218'; g.fillRect(0, 0, s, s);
    const n = 16; const c = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? 'rgba(140,46,34,0.28)' : 'rgba(70,16,12,0.25)';
      if ((i + j) % 2) g.fillRect(i * c + 1, j * c + c * 0.2, c - 2, c * 0.6); else g.fillRect(i * c + c * 0.2, j * c + 1, c * 0.6, c - 2);
    }
    for (let i = 0; i < 6; i++) { // losangos do padrão
      const x = rnd(0, s), y = rnd(0, s), r = rnd(10, 22);
      g.strokeStyle = 'rgba(200,120,80,0.35)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.stroke();
    }
    for (let i = 0; i < 5; i++) { const x = rnd(0, s), y = rnd(0, s), r = rnd(14, 40); const grd = g.createRadialGradient(x, y, 0, x, y, r); grd.addColorStop(0, 'rgba(40,4,4,0.6)'); grd.addColorStop(1, 'rgba(40,4,4,0)'); g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2); }
    noise(g, s, ['#000', '#a0402a'], 3000, [1, 2], 0.3);
  }, { roughness: 0.95 }),
  // a lona cinza da barraca do Pomba (a única limpa)
  bird_tent_grey: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#4a4440'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(30,28,26,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < s; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
    noise(g, s, ['#2a2622', '#6a625a'], 2500, [1, 3], 0.35);
  }, { roughness: 0.95 }),
  // a terra do acampamento: barro seco avermelhado, pegadas e capim ralo
  bird_earth: () => tex(512, 6, (g, s) => {
    g.fillStyle = '#5a4030'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#3e2a1e', '#6e5038', '#4a2a1e', '#7a5a3e', '#5a2a1c'], 14000, [1, 4], 0.45);
    for (let i = 0; i < 40; i++) { // pegadas (descalças e calçadas)
      const x = rnd(0, s), y = rnd(0, s), a = rnd(0, Math.PI * 2);
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(30,18,12,0.35)';
      g.beginPath(); g.ellipse(0, 0, 3, 7, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.strokeStyle = 'rgba(110,90,50,0.4)'; g.lineWidth = 1;
    for (let i = 0; i < 900; i++) { const x = rnd(0, s), y = rnd(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 8)); g.stroke(); }
  }, { roughness: 1 }),
  circus_sand: () => tex(512, 6, (g, s) => {
    g.fillStyle = '#c8a878'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#b09060', '#d8bc8c', '#a8885a', '#e0c8a0'], 14000, [1, 4], 0.4);
    for (let i = 0; i < 40; i++) { // marcas de pneu e de pisada
      g.strokeStyle = `rgba(120,90,60,${rnd(0.08, 0.2)})`; g.lineWidth = rnd(2, 6);
      g.beginPath(); const y = localRandom() * s; g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + rnd(-40, 40), s * 0.6, y + rnd(-40, 40), s, y + rnd(-30, 30)); g.stroke();
    }
    noise(g, s, ['#7a6a4a', '#f0e0c0'], 800, [2, 4], 0.5); // pedrinhas
  }, { roughness: 1 }),
  sandstone: () => tex(512, 8, (g, s) => {
    g.fillStyle = '#b48a62'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += rnd(10, 30)) { g.fillStyle = `rgba(${localRandom() < 0.5 ? '230,190,140' : '120,80,50'},${rnd(0.15, 0.35)})`; g.fillRect(0, y, s, rnd(3, 12)); }
    noise(g, s, ['#8a6448', '#d0a880'], 8000, [1, 5], 0.35);
  }, { roughness: 1 }),
  sandstone_dark: () => tex(512, 8, (g, s) => {
    g.fillStyle = '#8a6448'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += rnd(10, 30)) { g.fillStyle = `rgba(80,50,30,${rnd(0.2, 0.4)})`; g.fillRect(0, y, s, rnd(3, 12)); }
    noise(g, s, ['#6a4a34', '#b08a64'], 8000, [1, 5], 0.35);
  }, { roughness: 1 }),
  // as tábuas vermelhas do tapume de demônio (pintura descascada mostrando a madeira)
  facade_planks: () => planks('#8a2418', '#5a3a24', 2.2),
  stall_red: () => planks('#a82a1e', '#6a4a30', 1.6),
  stall_blue: () => planks('#2a4ab0', '#6a5a48', 1.6),
  stall_yellow: () => planks('#d8a028', '#7a5a34', 1.6),
  sign_blue: () => planks('#2a50c0', '#5a5a5a', 2.5),
  horn_red: () => planks('#c4301c', '#6a3020', 1.4),
  wood_plank: () => planks('#6a4a30', '#3a2818', 1.2),
  // o nariz xadrez da cara de demônio
  checker_board: () => tex(128, 0.5, (g, s) => {
    const n = 8, c = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#1a1410' : '#e0d4a8'; g.fillRect(i * c, j * c, c, c); }
  }, { roughness: 0.6 }),
  // os panos escuros listrados das barracas
  curtain_stripes: () => tex(256, 1.6, (g, s) => {
    for (let x = 0; x < s; x += 32) { g.fillStyle = (x / 32) % 2 ? '#3a3028' : '#241e1a'; g.fillRect(x, 0, 32, s); }
    noise(g, s, ['#14100c', '#4a4034'], 2000, [1, 3], 0.4);
  }, { roughness: 0.95 }),
  // o cano do canhão: vermelho com estrelinhas amarelas
  cannon_stars: () => tex(256, 1.2, (g, s) => {
    g.fillStyle = '#8a2a1e'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#e0b030';
    for (let i = 0; i < 18; i++) {
      const x = localRandom() * s, y = localRandom() * s, r = rnd(5, 9);
      g.beginPath();
      for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.sin(a) * rr, y - Math.cos(a) * rr); }
      g.fill();
    }
    noise(g, s, ['#5a1a10', '#b04a30'], 1500, [1, 4], 0.4);
  }, { roughness: 0.6, metalness: 0.2 }),
  brick_red: () => tex(256, 2, (g, s) => {
    g.fillStyle = '#5a2a20'; g.fillRect(0, 0, s, s);
    const bh = 16, bw = 48;
    for (let y = 0, row = 0; y < s; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < s; x += bw) {
      g.fillStyle = ['#8a3a2a', '#7a3424', '#9a4632', '#6a3022'][Math.floor(localRandom() * 4)]; g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
    noise(g, s, ['#3a1a10', '#b06a50'], 2000, [1, 3], 0.35);
  }, { roughness: 0.9 }),

  // ---------------- Sertão do Quibungo (Hexatombe ep. 5): caatinga seca, a trilha de terra clara, mandacaru
  caatinga_earth: () => tex(512, 6, (g, s) => {
    g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#36281e', '#5a4836', '#6a5a44', '#2e2218'], 14000, [1, 4], 0.45);
    g.strokeStyle = 'rgba(120,104,80,0.35)'; g.lineWidth = 1; // folhas e gravetos secos
    for (let i = 0; i < 700; i++) { const x = rnd(0, s), y = rnd(0, s), a = rnd(0, Math.PI * 2), L = rnd(2, 7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  }, { roughness: 1 }),
  // a terra batida da clareira (v7.9.0): entre a mata escura e a trilha clara
  caatinga_clearing: () => tex(512, 6, (g, s) => {
    g.fillStyle = '#75624c'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#5e4d3a', '#867259', '#6a5743', '#948066'], 14000, [1, 4], 0.4);
  }, { roughness: 1 }),
  trail_sand: () => tex(512, 6, (g, s) => {
    g.fillStyle = '#9a8468'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#867056', '#b09a7c', '#7a6650', '#c0aa8a'], 14000, [1, 4], 0.4);
    for (let i = 0; i < 26; i++) { // rachaduras da terra seca
      g.strokeStyle = `rgba(70,56,40,${rnd(0.15, 0.35)})`; g.lineWidth = rnd(0.8, 1.6);
      let x = rnd(0, s), y = rnd(0, s); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += rnd(-14, 14); y += rnd(-14, 14); g.lineTo(x, y); }
      g.stroke();
    }
    noise(g, s, ['#5a4a3a', '#e0d0b0'], 900, [2, 4], 0.5); // pedrinhas
  }, { roughness: 1 }),
  cactus: () => tex(128, 0.6, (g, s) => {
    g.fillStyle = '#4a5a44'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 16) { // as costelas do mandacaru com os espinhos
      g.fillStyle = 'rgba(30,40,28,0.5)'; g.fillRect(x, 0, 3, s);
      g.fillStyle = 'rgba(120,140,110,0.35)'; g.fillRect(x + 7, 0, 3, s);
      g.fillStyle = 'rgba(220,210,180,0.7)';
      for (let y = rnd(0, 8); y < s; y += 10) g.fillRect(x + 1, y, 1, 2);
    }
  }, { roughness: 0.8 }),
  dead_wood: () => tex(256, 1.5, (g, s) => {
    g.fillStyle = '#4a4038'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${localRandom() < 0.5 ? '30,24,20' : '110,100,90'},${rnd(0.2, 0.45)})`; g.lineWidth = rnd(1, 2.5); const x = rnd(0, s); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd(-6, 6), s * 0.3, x + rnd(-6, 6), s * 0.7, x + rnd(-4, 4), s); g.stroke(); }
  }, { roughness: 0.95 }),
  barrel_wood: () => planks('#5a3a24', '#2e1e12', 0.9),

  // ---------------- Treb Ciach (A Vigília; o mapa da wiki e AV ep. 1 5h08/5h39)
  // a grama irlandesa: verde escuro e úmido, trevos e talos
  irish_grass: () => tex(256, 3, (g, s) => {
    g.fillStyle = '#3e5030'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#2e4024', '#4a5e36', '#566a3e', '#34442a'], 7000, [1, 3], 0.55);
    g.strokeStyle = 'rgba(26,40,18,0.5)';
    for (let i = 0; i < 700; i++) { const x = localRandom() * s, y = localRandom() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 8)); g.stroke(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(70,58,40,0.35)'; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(6, 16), rnd(4, 10), rnd(0, 3), 0, Math.PI * 2); g.fill(); } // terra aparecendo
  }, { roughness: 1 }),
  // a lama batida da praça: terra molhada, marcas de roda e de pé, pedrinhas
  village_mud: () => tex(512, 5, (g, s) => {
    g.fillStyle = '#4a3c2e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd(30, 50) | 0},${rnd(24, 38) | 0},${rnd(18, 28) | 0},0.4)`; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(10, 50), rnd(6, 28), rnd(0, 3), 0, Math.PI * 2); g.fill(); }
    noise(g, s, ['#2e241a', '#5e4e3c', '#6a5a46'], 9000, [1, 3], 0.45);
    g.strokeStyle = 'rgba(28,20,14,0.45)'; g.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const y = rnd(0, s); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 10); g.stroke(); } // as marcas de roda
    for (let i = 0; i < 160; i++) { g.fillStyle = ['#7a7468', '#5e5a52', '#8a8478'][i % 3]; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(1.5, 4), rnd(1, 3), rnd(0, 3), 0, Math.PI * 2); g.fill(); }
  }, { roughness: 0.92 }),
  // a rua de PEDRA (AV ep. 1 5h39): seixos arredondados e desiguais, com lama e musgo nas juntas
  cobble_street: () => tex(512, 2.2, (g, s) => {
    g.fillStyle = '#2e2820'; g.fillRect(0, 0, s, s);
    const n = 9;
    const cw = s / n;
    for (let r = 0; r < n + 1; r++) for (let c = -1; c < n + 1; c++) {
      const x = c * cw + (r % 2) * cw / 2 + rnd(-5, 5), y = r * cw + rnd(-5, 5);
      const v = rnd(0.75, 1.15);
      g.fillStyle = `rgb(${110 * v | 0},${104 * v | 0},${94 * v | 0})`;
      g.beginPath(); g.ellipse(x, y, cw * rnd(0.36, 0.46), cw * rnd(0.32, 0.42), rnd(0, 3), 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(x - 4, y - 5, cw * 0.2, cw * 0.14, 0, 0, Math.PI * 2); g.fill(); // o brilho gasto
    }
    noise(g, s, ['#4a5a30', '#3a3226'], 1600, [2, 5], 0.35); // musgo e lama nas juntas
    noise(g, s, ['#000', '#fff'], 3000, [1, 2], 0.12);
  }, { roughness: 0.85 }),
  // o reboco de barro claro entre as vigas: manchado, rachado, sujo de lama embaixo
  wattle_daub: () => tex(256, 2, (g, s) => {
    g.fillStyle = '#c4b89c'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#a89a7c', '#d6ccb2', '#8e826a'], 6000, [1, 5], 0.4);
    g.strokeStyle = 'rgba(70,60,44,0.4)'; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) { let x = rnd(0, s), y = rnd(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd(-12, 12); y += rnd(4, 14); g.lineTo(x, y); } g.stroke(); }
    const grd = g.createLinearGradient(0, s * 0.6, 0, s);
    grd.addColorStop(0, 'rgba(70,56,40,0)'); grd.addColorStop(1, 'rgba(70,56,40,0.35)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  }, { roughness: 1 }),
  // a PALHA grossa: feixes de colmo, fios claros e escuros; a velha tem musgo
  thatch_straw: () => tex(256, 1.4, (g, s) => thatch(g, s, [150, 124, 76], 0)),
  thatch_old: () => tex(256, 1.4, (g, s) => thatch(g, s, [112, 94, 60], 0.35)),
  thatch_moss: () => tex(128, 1, (g, s) => {
    g.fillStyle = '#4a5230'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#3a4224', '#5e6a3a', '#6a6440', '#2e3420'], 3000, [1, 4], 0.6);
  }, { roughness: 1 }),
  // o carvalho escuro do enxaimel e a madeira bruta das portas, cercas e lenha
  oak_timber: () => tex(256, 1.2, (g, s) => woodGrain(g, s, [66, 46, 30])),
  rough_wood: () => tex(256, 1.2, (g, s) => woodGrain(g, s, [98, 74, 50])),
  // a pedra de campo das bases, chaminés e do muro: pedras irregulares assentadas
  field_stone: () => tex(256, 1.6, (g, s) => fieldStone(g, s, [112, 108, 100])),
  field_stone_dark: () => tex(256, 1.6, (g, s) => fieldStone(g, s, [80, 78, 72])),
  // o OSSO do crânio e dos chifres do símbolo: marfim encardido com rachaduras
  bone_skull: () => tex(128, 0.6, (g, s) => {
    g.fillStyle = '#d6cab0'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#b8a888', '#ece2c8', '#9a8a6a'], 2200, [1, 4], 0.4);
    g.strokeStyle = 'rgba(80,66,44,0.5)';
    for (let i = 0; i < 8; i++) { let x = rnd(0, s), y = rnd(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rnd(-10, 10); y += rnd(-10, 10); g.lineTo(x, y); } g.stroke(); }
  }, { roughness: 0.7 }),
  // o SÍMBOLO DO RITUAL da chama de proteção (dono: "o símbolo do ritual da chama de proteção em dourado no chão em
  // volta da fogueira"), num quadrado de 17,6 m centrado na fogueira: dois anéis largos, os sigilos entre eles, os raios
  // ligando ao anel de dentro (r ≈ 5 m, logo depois da fogueira) e os nós. PROPOSTA o desenho. Fundo transparente; brilha.
  protection_sigil: () => tex(1024, 1, (g, s) => {
    const c = s / 2;
    const m = s / 17.6; // pixels por metro
    g.clearRect(0, 0, s, s);
    g.strokeStyle = '#f2c040'; g.fillStyle = '#f2c040';
    g.shadowColor = '#ffd860'; g.shadowBlur = 14; g.lineCap = 'round';
    const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r * m, 0, Math.PI * 2); g.stroke(); };
    ring(8.3, 10); ring(7.7, 4); ring(5.3, 8); ring(5.0, 3);
    // os raios entre os anéis, com um losango no meio
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const cs = Math.cos(a), sn = Math.sin(a);
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(c + cs * 5.3 * m, c + sn * 5.3 * m); g.lineTo(c + cs * 7.7 * m, c + sn * 7.7 * m); g.stroke();
    }
    // os sigilos entre os raios (traços simples: círculo cortado, flecha, olho, cruz em anel)
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2;
      g.save();
      g.translate(c + Math.cos(a) * 6.5 * m, c + Math.sin(a) * 6.5 * m);
      g.rotate(a + Math.PI / 2);
      g.lineWidth = 5;
      const k = 0.55 * m;
      g.beginPath();
      switch (i % 4) {
        case 0: g.arc(0, 0, k, 0, Math.PI * 2); g.moveTo(0, -k * 1.5); g.lineTo(0, k * 1.5); break;
        case 1: g.moveTo(-k, k); g.lineTo(0, -k * 1.2); g.lineTo(k, k); g.moveTo(-k * 0.5, k * 0.2); g.lineTo(k * 0.5, k * 0.2); break;
        case 2: g.ellipse(0, 0, k * 1.2, k * 0.6, 0, 0, Math.PI * 2); g.moveTo(k * 0.25, 0); g.arc(0, 0, k * 0.25, 0, Math.PI * 2); break;
        default: g.arc(0, 0, k * 0.8, 0, Math.PI * 2); g.moveTo(-k * 1.2, 0); g.lineTo(k * 1.2, 0); g.moveTo(0, -k * 1.2); g.lineTo(0, k * 1.2);
      }
      g.stroke();
      g.restore();
    }
    // os nós no anel de fora
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      g.beginPath(); g.arc(c + Math.cos(a) * 8.3 * m, c + Math.sin(a) * 8.3 * m, i % 2 ? 6 : 10, 0, Math.PI * 2); g.fill();
    }
  }, { glow: 1.4 }),
  // os panos e as peles da fogueira: couro escuro com dobras
  hide_drape: () => tex(256, 1.5, (g, s) => {
    g.fillStyle = '#3a2c22'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += rnd(10, 22)) { g.fillStyle = `rgba(${rnd(10, 30) | 0},${rnd(8, 20) | 0},6,0.4)`; g.fillRect(x, 0, rnd(3, 8), s); } // as dobras caindo
    noise(g, s, ['#2a1e16', '#5a4632', '#4a3a2a'], 3000, [1, 4], 0.45);
  }, { roughness: 0.95 }),
};

// a palha do telhado: fios inclinados em camadas; `moss` (0–1) põe manchas de musgo
function thatch(g, s, [R, G, B], moss) {
  g.fillStyle = `rgb(${R * 0.7 | 0},${G * 0.7 | 0},${B * 0.7 | 0})`; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1600; i++) {
    const k = rnd(0.6, 1.25);
    g.strokeStyle = `rgba(${R * k | 0},${G * k | 0},${B * k | 0},0.75)`;
    g.lineWidth = rnd(1, 2);
    const x = rnd(0, s), y = rnd(-10, s);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-3, 3), y + rnd(14, 30)); g.stroke();
  }
  for (let y = 0; y < s; y += 32) { g.fillStyle = 'rgba(30,22,12,0.35)'; g.fillRect(0, y, s, 3); } // as fiadas de colmo
  if (moss) for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,84,44,${moss})`; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(8, 26), rnd(5, 14), 0, 0, Math.PI * 2); g.fill(); }
}

// pedra de campo assentada: blocos irregulares com junta de barro
function fieldStone(g, s, [R, G, B]) {
  g.fillStyle = '#3a342c'; g.fillRect(0, 0, s, s);
  let y = 0;
  while (y < s) {
    const h = rnd(22, 40);
    let x = rnd(-20, 0);
    while (x < s) {
      const w = rnd(28, 60);
      const v = rnd(0.78, 1.15);
      g.fillStyle = `rgb(${R * v | 0},${G * v | 0},${B * v | 0})`;
      g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, rnd(4, 10)); g.fill();
      x += w;
    }
    y += h;
  }
  noise(g, s, ['#000', '#fff', '#4a5a30'], 3000, [1, 3], 0.18);
}

// tábuas pintadas e gastas (o circo): faixas horizontais, junta escura e a madeira aparecendo onde a tinta caiu
function planks(paint, wood, meters) {
  return tex(256, meters, (g, s) => {
    g.fillStyle = paint; g.fillRect(0, 0, s, s);
    const n = 8, h = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(0,0,0,${rnd(0.0, 0.15)})`; g.fillRect(0, i * h, s, h);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, i * h, s, 2);
    }
    g.fillStyle = wood;
    for (let i = 0; i < 26; i++) { g.globalAlpha = rnd(0.4, 0.9); g.fillRect(localRandom() * s, Math.floor(localRandom() * n) * h + rnd(2, h - 6), rnd(6, 40), rnd(2, 6)); }
    g.globalAlpha = 1;
    noise(g, s, ['rgba(255,255,255,0.5)', 'rgba(0,0,0,0.5)'], 1500, [1, 3], 0.3);
  }, { roughness: 0.85 });
}

function crate(color) {
  return tex(128, 0.45, (g, s) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < 3; i++) g.fillRect(14 + i * 38, 30, 22, 50);
    noise(g, s, ['#000', '#fff'], 600, [1, 2], 0.2);
  });
}

// placa de papelão escrita à mão (texto em linhas, tinta da cor pedida); torta = letras tremidas
function cardboard(lines, ink, shaky = false) {
  return tex(256, 1, (g, s) => {
    g.fillStyle = '#b08a5a'; g.fillRect(0, 0, s, s);
    noise(g, s, ['#9a7646', '#c49c6a', '#8a6a40'], 1500, [1, 3], 0.4);
    g.strokeStyle = 'rgba(80,56,30,0.5)'; g.lineWidth = 3; g.strokeRect(6, 6, s - 12, s - 12);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length;
    const size = Math.min(70, Math.floor((s - 30) / n));
    lines.forEach((t, i) => {
      g.save();
      g.translate(s / 2, 20 + (i + 0.5) * ((s - 40) / n));
      g.rotate(rnd(-0.06, 0.06) + (shaky ? rnd(-0.06, 0.06) : 0));
      let sz = size;
      g.font = `bold ${sz}px "Comic Sans MS", "Segoe Print", sans-serif`;
      while (g.measureText(t).width > s - 30 && sz > 20) { sz -= 4; g.font = `bold ${sz}px "Comic Sans MS", "Segoe Print", sans-serif`; }
      g.fillText(t, 0, 0);
      g.restore();
    });
  });
}

// mogno: faixas de tom, veio ondulado que se abre em volta dos nós, brilho do verniz e riscos
function mahogany(g, s, [R, G, B]) {
  g.fillStyle = `rgb(${R},${G},${B})`; g.fillRect(0, 0, s, s);
  const ks = [[rnd(0, s), rnd(0, s)], [rnd(0, s), rnd(0, s)]];
  for (let y = -10; y < s + 10; y += 2.5) {
    const k = rnd(0.62, 1.3);
    g.strokeStyle = `rgba(${R * k | 0},${G * k | 0},${B * k | 0},0.7)`; g.lineWidth = rnd(1, 3);
    g.beginPath();
    for (let x = 0; x <= s; x += 12) {
      let q = y + Math.sin((x / s) * Math.PI * 2 + y * 0.03) * 3;
      for (const [kx, ky] of ks) q += Math.sign(q - ky || 1) * 13 * Math.exp(-((x - kx) ** 2) / 900 - ((q - ky) ** 2) / 500);
      g.lineTo(x, q);
    }
    g.stroke();
  }
  for (let i = 0; i < 26; i++) { g.strokeStyle = i % 4 ? 'rgba(14,7,3,0.4)' : 'rgba(220,170,120,0.16)'; g.lineWidth = 0.7; const x = rnd(0, s); const y = rnd(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(10, 60), y + rnd(-3, 3)); g.stroke(); }
}
// veludo puído: o pelo penteado em manchas; cortina = pregas mais escuras
function velvet(g, s, [R, G, B], folds = false) {
  g.fillStyle = `rgb(${R},${G},${B})`; g.fillRect(0, 0, s, s);
  noise(g, s, [`rgb(${R * 0.6 | 0},${G * 0.6 | 0},${B * 0.6 | 0})`, `rgb(${R * 1.4 | 0},${G * 1.4 | 0},${B * 1.4 | 0})`], 5000, [1, 3], 0.35);
  for (let i = 0; i < 9; i++) { const x = rnd(0, s); const y = rnd(0, s); const r = rnd(20, 60); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(255,220,200,0.08)' : 'rgba(0,0,0,0.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  if (folds) for (let x = 0; x < s; x += 32) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, 0, 12, s); }
}
function weave(g, s, [R, G, B]) {
  g.fillStyle = `rgb(${R},${G},${B})`; g.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 3) { g.fillStyle = `rgba(40,34,26,${rnd(0.03, 0.12)})`; g.fillRect(0, i, s, 1); g.fillRect(i, 0, 1, s); }
}
function stains(g, s, n, color) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(12, 46), rnd(8, 30), rnd(0, 3), 0, Math.PI * 2); g.fill(); }
}
// tapete persa INTEIRO: três barras, cantoneiras, o medalhão em estrela e o miolo de flores; puído onde se pisa
function persian(g, s, field, dark, gold) {
  g.fillStyle = dark; g.fillRect(0, 0, s, s);
  const frame = (m, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(m, m, s - 2 * m, s - 2 * m); };
  const flower = (x, y, r, c1, c2) => { g.fillStyle = c1; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42, r * 0.2, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = c2; g.beginPath(); g.arc(x, y, r * 0.26, 0, Math.PI * 2); g.fill(); };
  frame(6, gold, 3); frame(16, field, 10); frame(64, gold, 3);
  for (let i = 0; i < 12; i++) { const t = 42 + (i * (s - 84)) / 11; for (const [x, y] of [[t, 42], [t, s - 42], [42, t], [s - 42, t]]) flower(x, y, 13, i % 2 ? gold : '#8a5a4a', field); }
  g.fillStyle = field; g.fillRect(72, 72, s - 144, s - 144);
  frame(84, gold, 1.5);
  for (let y = 108; y < s - 90; y += 34) for (let x = 108; x < s - 90; x += 34) flower(x + ((y / 34 | 0) % 2 ? 9 : 0), y, 6, 'rgba(163,130,80,0.42)', dark);
  for (const [cx, cy] of [[72, 72], [s - 72, 72], [72, s - 72], [s - 72, s - 72]]) { g.fillStyle = dark; g.beginPath(); g.moveTo(cx, cy); const sx = cx < s / 2 ? 1 : -1; const sy = cy < s / 2 ? 1 : -1; g.lineTo(cx + sx * 84, cy); g.quadraticCurveTo(cx + sx * 40, cy + sy * 40, cx, cy + sy * 84); g.fill(); g.strokeStyle = gold; g.lineWidth = 2; g.stroke(); flower(cx + sx * 26, cy + sy * 26, 15, gold, field); }
  const star = (r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; const q = r * (k % 2 ? 0.86 : k % 4 ? 0.98 : 1.1); g.lineTo(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q); } g.fill(); };
  star(92, gold); star(86, dark); star(58, field); star(52, dark); flower(s / 2, s / 2, 42, gold, field);
  for (let k = 0; k < 8; k++) flower(s / 2 + Math.cos(k * 0.785) * 71, s / 2 + Math.sin(k * 0.785) * 71, 10, '#9a6a52', gold);
  noise(g, s, ['#000', '#b09070'], 7000, [1, 3], 0.3);
  for (let i = 0; i < 9; i++) { const x = rnd(80, s - 80); const y = rnd(80, s - 80); const r = rnd(26, 70); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(120,100,80,0.22)'); q.addColorStop(1, 'rgba(120,100,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
}

// veio de madeira (carteiras e mesas da Escola): tábuas no sentido do comprimento
function woodGrain(g, s, [R, G, B]) {
  g.fillStyle = `rgb(${R},${G},${B})`; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 3) {
    const k = 0.85 + localRandom() * 0.25;
    g.fillStyle = `rgba(${R * k | 0},${G * k | 0},${B * k | 0},0.6)`;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / 40 + y) * 1.5);
    g.lineTo(s, y + 2); g.lineTo(0, y + 2); g.fill();
  }
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(40,24,12,0.4)'; g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(4, 9), rnd(2, 4), 0, 0, Math.PI * 2); g.fill(); } // nós
  noise(g, s, ['#000', '#fff'], 800, [1, 2], 0.1);
}
