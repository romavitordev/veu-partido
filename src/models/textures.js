import { localRandom } from '../core/localRandom.js';
import * as THREE from 'three';

// Texturas pintadas em canvas e aplicadas nos modelos do Blender pelo NOME do
// material (ex.: material "face_mascarado" no Blender → MATERIAL_TEXTURES.face_mascarado).
// Uma entrada pode devolver uma textura ou { map, emissiveMap, emissive }.
//
// ROSTOS: o UV da cabeça (tools/blender/lib.py → head_part) tem a frente em u = 0.5 e
// o topo em v = 1. No canvas 512 × 256: centro do rosto em x = 256; olhos em y ≈ 120,
// nariz ≈ 145, boca ≈ 168. x > 256 = lado ESQUERDO do personagem.

const W = 512;
const HT = 256;
const CX = 256;
const EYE_Y = 120;
const NOSE_Y = 146;
const MOUTH_Y = 170;

// sorteio repetível (mesma semente → mesmos números): para cor e brilho baterem
// A PELE DERRETIDA do Kaiser (artes: placas em gota, de contorno marrom, no tom da própria pele)
function derretida(g, rnd, x0, y0, w, h, n) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * w, y = y0 + rnd() * h, r = 5 + rnd() * 10, a = -0.5 + rnd(), al = 1.3 + rnd() * 1.2;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(al, 1);
    g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * 0.8, -r * 0.8, r * 0.3, -r * 0.9, r, -r * 0.1); g.bezierCurveTo(r * 0.6, r * 0.5, -r * 0.2, r * 0.8, -r, 0); g.closePath();
    g.fillStyle = rnd() < 0.45 ? 'rgba(122,62,46,0.62)' : 'rgba(222,166,142,0.5)'; g.fill();
    g.strokeStyle = 'rgba(92,44,32,0.7)'; g.lineWidth = 1.3; g.stroke();
    g.restore();
  }
}

// A QUEIMADURA do Kaiser vista de perto (arte da wiki e fanarts): placas de pele repuxada que correm em volta do OLHO,
// bem encostadas umas nas outras, mais vermelhas perto dele e no tom da pele longe; sulcos escuros entre elas
function queimadura(g, rnd, x0, y0, w, h, { ox = x0 + w / 2, oy = y0 + h / 2, raio = 90, passo = 11 } = {}) {
  const P = [];
  for (let k = 0; k < 2600; k++) {
    const x = x0 + rnd() * w, y = y0 + rnd() * h, d = passo * (0.72 + rnd() * 0.75);
    if (P.every((q) => (q[0] - x) ** 2 * 0.55 + (q[1] - y) ** 2 > ((q[2] + d) * 0.5) ** 2)) P.push([x, y, d]);
  }
  for (const [x, y, d] of P) {
    const perto = Math.max(0, 1 - Math.hypot(x - ox, y - oy) / raio);
    const a = Math.atan2(y - oy, x - ox) + Math.PI / 2 + (rnd() - 0.5) * 0.9, r = d * 0.6, al = 1.5 + rnd() * 1.1, fundo = rnd() < 0.2;
    const mix = (p, q) => Math.round(p + (q - p) * perto);
    g.save(); g.translate(x, y); g.rotate(a); g.scale(al, 1);
    const forma = (s) => { g.beginPath(); g.moveTo(-r * s, 0); g.bezierCurveTo(-r * 0.9 * s, -r * 0.95 * s, r * 0.35 * s, -r * 0.8 * s, r * s, -r * 0.15 * s); g.bezierCurveTo(r * 0.75 * s, r * 0.75 * s, -r * 0.35 * s, r * 0.9 * s, -r * s, 0); };
    forma(1);
    g.fillStyle = fundo ? `rgb(${mix(158, 138)},${mix(108, 74)},${mix(88, 60)})` : `rgb(${mix(200, 190)},${mix(154, 122)},${mix(130, 100)})`; g.fill();
    g.strokeStyle = 'rgba(98,52,40,0.62)'; g.lineWidth = 1.3; g.stroke();
    if (!fundo) { g.translate(-r * 0.12, -r * 0.2); forma(0.5); g.fillStyle = `rgba(${mix(214, 206)},${mix(172, 146)},${mix(148, 122)},0.55)`; g.fill(); }
    g.restore();
  }
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SIGIL_SET = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒ⊕⊗';

function canvasTex(w, h, paint, { wrap = false, repeat } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

// ------------------------------------------------------------ pintura de rosto
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function baseSkin(g, skin) {
  g.fillStyle = skin;
  g.fillRect(0, 0, W, HT);
  // sombra suave nas laterais (volume do rosto) e sob o queixo
  const side = g.createRadialGradient(CX, 135, 40, CX, 135, 170);
  side.addColorStop(0, 'rgba(0,0,0,0)');
  side.addColorStop(1, 'rgba(40,20,10,0.28)');
  g.fillStyle = side;
  g.fillRect(0, 0, W, HT);
  // bochechas levemente rosadas
  for (const s of [-1, 1]) {
    const b = g.createRadialGradient(CX + s * 46, 150, 2, CX + s * 46, 150, 22);
    b.addColorStop(0, 'rgba(190,80,70,0.16)');
    b.addColorStop(1, 'rgba(190,80,70,0)');
    g.fillStyle = b;
    g.fillRect(CX + s * 46 - 24, 126, 48, 48);
  }
}

function eye(g, x, y, s, o) {
  const w = o.w ?? 15;
  const h = o.h ?? 8;
  const tilt = (o.tilt ?? 0.08) * s; // canto externo um pouco mais alto
  g.save();
  g.translate(x, y);
  g.rotate(-tilt);
  // branco do olho (amendoado)
  g.beginPath();
  g.moveTo(-w, 0);
  g.quadraticCurveTo(0, -h * 1.35, w, -1);
  g.quadraticCurveTo(0, h * 1.0, -w, 0);
  g.closePath();
  g.fillStyle = o.sclera || '#f3eee6';
  g.fill();
  g.save();
  g.clip();
  // íris
  const ir = o.irisR ?? 6.2;
  const ix = (o.look ?? 0) * s;
  const grad = g.createRadialGradient(ix, -1, 1, ix, -1, ir);
  grad.addColorStop(0, o.irisLight || o.iris);
  grad.addColorStop(1, o.iris);
  g.fillStyle = grad;
  g.beginPath(); g.arc(ix, -1, ir, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = '#060406';
  g.beginPath(); g.arc(ix, -1, ir * 0.42, 0, Math.PI * 2); g.fill();
  if (o.glow) {
    g.fillStyle = o.glow;
    g.beginPath(); g.arc(ix, -1, ir * 1.1, 0, Math.PI * 2); g.fill();
  }
  // brilho
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath(); g.arc(ix + 2, -3.4, 1.6, 0, Math.PI * 2); g.fill();
  // sombra da pálpebra
  g.fillStyle = 'rgba(40,20,20,0.22)';
  g.fillRect(-w, -h * 1.4, w * 2, h * 0.7);
  g.restore();
  // pálpebra superior (traço grosso de HQ)
  g.strokeStyle = o.lash || '#140c0a';
  g.lineWidth = o.lid ?? 3.2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-w - 1, 0.5);
  g.quadraticCurveTo(0, -h * 1.45, w + 2, -1.5);
  g.stroke();
  // pálpebra inferior
  g.lineWidth = 1.1;
  g.strokeStyle = 'rgba(30,15,10,0.55)';
  g.beginPath();
  g.moveTo(-w + 3, 1.5);
  g.quadraticCurveTo(0, h * 1.05, w - 1, 0.5);
  g.stroke();
  // olheira / cansaço
  if (o.bags) {
    g.strokeStyle = 'rgba(60,30,30,0.3)';
    g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-w + 5, h + 3); g.quadraticCurveTo(0, h + 6, w - 2, h + 1); g.stroke();
  }
  g.restore();
}

function brow(g, x, y, s, o) {
  // sobrancelha afinando para fora; angry > 0 abaixa a ponta interna
  const len = o.len ?? 22;
  const th = o.thick ?? 5;
  const ang = o.angry ?? 4;
  g.fillStyle = o.color || '#151010';
  g.beginPath();
  g.moveTo(x - s * 4, y + ang);
  g.quadraticCurveTo(x + s * (len * 0.5), y - 4 - (o.arch ?? 2), x + s * len, y + 1);
  g.lineTo(x + s * len, y + 2.5);
  g.quadraticCurveTo(x + s * (len * 0.5), y - 4 - (o.arch ?? 2) + th, x - s * 4, y + ang + th);
  g.closePath();
  g.fill();
}

function noseMouth(g, o) {
  const ink = 'rgba(70,32,24,0.65)';
  // nariz: sombra lateral + narinas
  g.strokeStyle = ink;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(CX - 4, NOSE_Y - 20);
  g.quadraticCurveTo(CX - 8, NOSE_Y - 2, CX - 3, NOSE_Y + 2);
  g.stroke();
  g.fillStyle = 'rgba(60,25,20,0.55)';
  for (const s of [-1, 1]) {
    g.beginPath(); g.ellipse(CX + s * 6, NOSE_Y + 2, 2.6, 1.6, 0, 0, Math.PI * 2); g.fill();
  }
  const nb = g.createRadialGradient(CX, NOSE_Y - 4, 1, CX, NOSE_Y - 4, 14);
  nb.addColorStop(0, 'rgba(255,255,255,0.12)');
  nb.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = nb;
  g.fillRect(CX - 14, NOSE_Y - 18, 28, 28);
  // boca
  const mw = o.mouthW ?? 16;
  const smile = o.smile ?? 0;
  const y = MOUTH_Y;
  if (o.grin) {
    // sorriso largo com dentes
    g.fillStyle = '#2a1012';
    g.beginPath();
    g.moveTo(CX - mw * 1.6, y - 3);
    g.quadraticCurveTo(CX, y + 18, CX + mw * 1.6, y - 3);
    g.quadraticCurveTo(CX, y + 4, CX - mw * 1.6, y - 3);
    g.fill();
    g.fillStyle = '#efe8dc';
    g.beginPath();
    g.moveTo(CX - mw * 1.45, y - 1.5);
    g.quadraticCurveTo(CX, y + 9, CX + mw * 1.45, y - 1.5);
    g.quadraticCurveTo(CX, y + 4, CX - mw * 1.45, y - 1.5);
    g.fill();
    g.strokeStyle = 'rgba(40,20,20,0.5)'; g.lineWidth = 0.8;
    for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(CX + i * 6, y + 1); g.lineTo(CX + i * 6, y + 6); g.stroke(); }
    return;
  }
  g.strokeStyle = o.lipLine || '#4a2220';
  g.lineWidth = 2.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(CX - mw, y - smile * 0.4);
  g.quadraticCurveTo(CX, y + smile, CX + mw, y - smile * 0.4 - (o.smirk ?? 0));
  g.stroke();
  // lábio inferior (sombra)
  g.fillStyle = o.lip || 'rgba(150,70,60,0.35)';
  g.beginPath(); g.ellipse(CX, y + 6, mw * 0.6, 3.2, 0, 0, Math.PI * 2); g.fill();
  if (o.fangs) {
    g.fillStyle = '#f6f2ea';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(CX + s * 7, y);
      g.lineTo(CX + s * 10, y);
      g.lineTo(CX + s * 8.5, y + 6);
      g.closePath();
      g.fill();
    }
  }
}

// a trama do linho: fios claros e escuros cruzados
function linhoTrama(g, w, h) {
  for (let i = 0; i < (w * h) / 60; i++) {
    g.fillStyle = localRandom() < 0.5 ? 'rgba(255,252,238,0.10)' : 'rgba(92,82,60,0.09)';
    if (localRandom() < 0.5) g.fillRect(localRandom() * w, localRandom() * h, 7, 1); else g.fillRect(localRandom() * w, localRandom() * h, 1, 7);
  }
}

function stubble(g, color = 'rgba(30,20,15,0.22)', density = 900, area = { y0: 150, y1: 215, w: 70 }) {
  g.fillStyle = color;
  for (let i = 0; i < density; i++) {
    const a = localRandom() * Math.PI - Math.PI;
    const x = CX + (localRandom() * 2 - 1) * area.w;
    const y = area.y0 + localRandom() * (area.y1 - area.y0);
    if (Math.abs(x - CX) > area.w * (0.4 + (y - area.y0) / (area.y1 - area.y0) * 0.6)) continue;
    if (Math.abs(y - MOUTH_Y) < 4 && Math.abs(x - CX) < 18) continue;
    g.fillRect(x, y, 1.4, 1.4);
    void a;
  }
}


// barba pintada ao redor da boca e na mandíbula (o volume do queixo vem do modelo)
function beardPaint(g, color, { mustache = color, full = true } = {}) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(CX - 78, 150);
  g.quadraticCurveTo(CX - 72, 205, CX, 222);
  g.quadraticCurveTo(CX + 72, 205, CX + 78, 150);
  g.quadraticCurveTo(CX + 60, full ? 176 : 196, CX + 24, MOUTH_Y + 2);
  g.quadraticCurveTo(CX, MOUTH_Y + 12, CX - 24, MOUTH_Y + 2);
  g.quadraticCurveTo(CX - 60, full ? 176 : 196, CX - 78, 150);
  g.fill();
  // textura de fios
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
  for (let i = 0; i < 160; i++) {
    const x = CX - 70 + localRandom() * 140, y = 160 + localRandom() * 60;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 3, y + 5); g.stroke();
  }
  // bigode
  g.fillStyle = mustache;
  g.beginPath();
  g.moveTo(CX - 26, MOUTH_Y - 1);
  g.quadraticCurveTo(CX - 14, MOUTH_Y - 15, CX, MOUTH_Y - 9);
  g.quadraticCurveTo(CX + 14, MOUTH_Y - 15, CX + 26, MOUTH_Y - 1);
  g.quadraticCurveTo(CX, MOUTH_Y - 5, CX - 26, MOUTH_Y - 1);
  g.fill();
}

// o SÍMBOLO DA ORDO CALAMITAS (Celestine): o círculo branco ornamentado — anel duplo, os doze "raios" curvos em volta e,
// no centro, o gládio cruzado com a lança e o olho. k = escala (1 = raio externo de ~74 px)
function calamitasSymbol(g, cx, cy, k = 1) {
  g.save();
  g.translate(cx, cy);
  g.scale(k, k);
  g.strokeStyle = '#e8e4dc'; g.fillStyle = '#e8e4dc'; g.lineCap = 'round';
  g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 52, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
    g.quadraticCurveTo(Math.cos(a + 0.18) * 66, Math.sin(a + 0.18) * 66, Math.cos(a + 0.05) * 74, Math.sin(a + 0.05) * 74); g.stroke();
  }
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(-24, 24); g.lineTo(24, -24); g.stroke();
  g.beginPath(); g.moveTo(24, 24); g.lineTo(-24, -24); g.stroke();
  g.beginPath(); g.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1a191e'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
  g.restore();
}

// ORDO CALAMITAS (v5.32.0): os OLHOS ACESOS das memórias revividas (o brilho em volta da íris na cor da aura) e o PANO
// do peito com o Símbolo (a cor de fundo de cada um; sy achata o Símbolo conforme o comprimento do pano)
function auraEyes(g, rgb, k = 1) {
  for (const s of [-1, 1]) {
    const gr = g.createRadialGradient(CX + s * 32, EYE_Y + 4, 2, CX + s * 32, EYE_Y + 4, 18 * k);
    gr.addColorStop(0, `rgba(${rgb},0.75)`); gr.addColorStop(0.45, `rgba(${rgb},0.3)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(CX + s * 32, EYE_Y + 4, 18 * k, 0, Math.PI * 2); g.fill();
  }
}
function scar(g, x0, y0, x1, y1, dark = 'rgba(60,30,24,0.7)', light = 'rgba(200,150,130,0.45)') {
  g.lineCap = 'round';
  g.strokeStyle = dark; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = light; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0 + 1, y0); g.lineTo(x1 + 1, y1); g.stroke();
}
function ordoTabard(bg, light, fringe, seed, sy = 0.62, y = 110) {
  return () => canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const rnd = seeded(seed);
    for (let i = 0; i < 60; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${0.08 + rnd() * 0.12})` : `rgba(${light},${0.08 + rnd() * 0.12})`; g.fillRect(0, rnd() * h, w, 1 + rnd() * 3); }
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.strokeRect(6, -10, w - 12, h - 30);
    g.fillStyle = fringe;
    for (let x = 0; x < w; x += 9) g.fillRect(x, h - 26 + rnd() * 10, 5, 30);
    g.save(); g.translate(w / 2, y); g.scale(1, sy); calamitasSymbol(g, 0, 0, 1.15); g.restore();
  });
}

// ALVIRA: pálida, as ATADURAS costuradas sobre onde ficavam os olhos (a faixa de pano com os pontos e o sangue seco
// vazando por baixo) e o SORRISO ENORME de dentes afiados, quase de orelha a orelha (as artes de Hexatombe)
const ALVIRA_FACE = {
  skin: '#e6d8d2',
  noEyes: true,
  mouth: { mouthW: 0.1, smile: 0, lip: 'rgba(0,0,0,0)', lipLine: 'rgba(0,0,0,0)' },
};
function alviraFace(g) {
  const rnd = seeded(91);
  // a sombra funda das olheiras por baixo do pano
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(CX + sx * 32, EYE_Y + 6, 4, CX + sx * 32, EYE_Y + 6, 30);
    gr.addColorStop(0, 'rgba(90,50,60,0.55)'); gr.addColorStop(1, 'rgba(90,50,60,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 6, 32, 22, 0, 0, Math.PI * 2); g.fill();
  }
  // a faixa das ataduras: duas voltas de pano encardido atravessando os olhos
  for (const [dy, h, tilt, col] of [[-4, 30, 0.04, '#d8cfc0'], [10, 20, -0.05, '#c8bca8']]) {
    g.save(); g.translate(CX, EYE_Y + dy); g.rotate(tilt);
    g.fillStyle = col; g.fillRect(-110, -h / 2, 220, h);
    g.strokeStyle = 'rgba(90,70,50,0.45)'; g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) { const y = -h / 2 + rnd() * h; g.beginPath(); g.moveTo(-110, y); g.lineTo(110, y + (rnd() - 0.5) * 4); g.stroke(); }
    g.restore();
  }
  // o sangue seco vazando pelo pano onde ficavam os olhos, escorrendo pelo rosto
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(CX + sx * 32, EYE_Y + 2, 2, CX + sx * 32, EYE_Y + 2, 16);
    gr.addColorStop(0, 'rgba(110,10,14,0.85)'); gr.addColorStop(1, 'rgba(110,10,14,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 2, 17, 12, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(110,10,14,0.8)'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + sx * 30, EYE_Y + 20); g.quadraticCurveTo(CX + sx * 33, EYE_Y + 36, CX + sx * 31, EYE_Y + 50); g.stroke();
  }
  // os pontos da costura (linha preta atravessando o pano)
  g.strokeStyle = '#1a1010'; g.lineWidth = 1.8;
  for (let i = -8; i <= 8; i++) {
    const x = CX + i * 11;
    g.beginPath(); g.moveTo(x - 3, EYE_Y - 14); g.lineTo(x + 3, EYE_Y - 4); g.stroke();
    g.beginPath(); g.moveTo(x + 3, EYE_Y + 12); g.lineTo(x - 3, EYE_Y + 20); g.stroke();
  }
  // o SORRISO ENORME: o rasgo largo subindo para as bochechas, as duas fileiras de dentes afiados
  g.fillStyle = '#1a0406';
  g.beginPath(); g.moveTo(CX - 58, MOUTH_Y - 16); g.quadraticCurveTo(CX, MOUTH_Y + 26, CX + 58, MOUTH_Y - 16); g.quadraticCurveTo(CX, MOUTH_Y + 2, CX - 58, MOUTH_Y - 16); g.fill();
  g.fillStyle = '#f4eee2';
  for (let i = -10; i <= 10; i++) {
    const x = CX + i * 5.2;
    const t = i / 10;
    const yTop = MOUTH_Y - 16 + 16 * (1 - t * t) * 0.62 + 0.5;
    g.beginPath(); g.moveTo(x - 2.4, yTop); g.lineTo(x + 2.4, yTop); g.lineTo(x, yTop + 7 - Math.abs(i) * 0.3); g.closePath(); g.fill();
    const yBot = MOUTH_Y - 16 + 42 * (1 - t * t) * 0.5 - 0.5;
    g.beginPath(); g.moveTo(x - 2.2, yBot); g.lineTo(x + 2.2, yBot); g.lineTo(x, yBot - 6 + Math.abs(i) * 0.25); g.closePath(); g.fill();
  }
  // os cantos da boca puxados (as covinhas do sorriso)
  g.strokeStyle = 'rgba(80,30,40,0.6)'; g.lineWidth = 1.6;
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(CX + sx * 58, MOUTH_Y - 16); g.quadraticCurveTo(CX + sx * 64, MOUTH_Y - 20, CX + sx * 63, MOUTH_Y - 28); g.stroke(); }
}

// SABARA: as covas dos olhos e a boca de dentes; `blood` = o Gosto de Sangue (machucada e coberta de sangue)
const SABARA_FACE = {
  skin: '#5a3828',
  noEyes: true,
  mouth: { mouthW: 0.1, smile: 0, lip: 'rgba(0,0,0,0)', lipLine: 'rgba(0,0,0,0)' },
};
function sabaraFace(g, blood) {
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(CX + sx * 32, EYE_Y + 2, 2, CX + sx * 32, EYE_Y + 2, 20);
    gr.addColorStop(0, 'rgba(6,2,2,1)'); gr.addColorStop(0.6, 'rgba(30,6,6,0.9)'); gr.addColorStop(1, 'rgba(40,12,10,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 2, 21, 14, sx * 0.1, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(120,20,20,0.6)'; g.lineWidth = 1.6; // sangue seco escorrendo das covas
    g.beginPath(); g.moveTo(CX + sx * 30, EYE_Y + 14); g.lineTo(CX + sx * 33, EYE_Y + 34); g.stroke();
  }
  if (blood) { // a boca e o queixo encharcados (por baixo dos dentes, que ficam manchados)
    g.fillStyle = 'rgba(120,6,10,0.85)';
    g.beginPath(); g.ellipse(CX, MOUTH_Y + 14, 46, 20, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(150,10,14,0.9)';
    g.beginPath(); g.ellipse(CX + 4, MOUTH_Y + 6, 40, 13, 0.05, 0, Math.PI * 2); g.fill();
  }
  // a boca deformada: um rasgo largo com a fileira de dentes pontiagudos
  g.fillStyle = '#1a0606';
  g.beginPath(); g.moveTo(CX - 34, MOUTH_Y - 4); g.quadraticCurveTo(CX, MOUTH_Y + 18, CX + 34, MOUTH_Y - 4); g.quadraticCurveTo(CX, MOUTH_Y + 4, CX - 34, MOUTH_Y - 4); g.fill();
  g.fillStyle = blood ? '#d8aaa0' : '#f2ece0';
  for (let i = -6; i <= 6; i++) {
    const x = CX + i * 5;
    const y0 = MOUTH_Y - 3 + Math.abs(i) * 0.4;
    g.beginPath(); g.moveTo(x - 2.4, y0); g.lineTo(x + 2.4, y0); g.lineTo(x, y0 + 7 - Math.abs(i) * 0.3); g.closePath(); g.fill();
    const y1 = MOUTH_Y + 9 - Math.abs(i) * 0.6;
    g.beginPath(); g.moveTo(x - 2.2, y1); g.lineTo(x + 2.2, y1); g.lineTo(x, y1 - 6); g.closePath(); g.fill();
  }
  if (!blood) return;
  const rnd = seeded(77);
  // roxo de pancada na maçã do rosto esquerda e inchaço sob o olho direito
  for (const [x, y, r, a] of [[CX + 44, EYE_Y + 26, 26, 0.55], [CX - 40, EYE_Y + 18, 18, 0.4]]) {
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, `rgba(48,10,40,${a})`); gr.addColorStop(1, 'rgba(48,10,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // filetes escorrendo do queixo até o pescoço
  for (let i = 0; i < 9; i++) {
    const x = CX - 38 + i * 9.5 + (rnd() - 0.5) * 4, y = MOUTH_Y + 18 + rnd() * 8, l = 22 + rnd() * 50, w = 2.5 + rnd() * 3.5;
    g.strokeStyle = `rgba(${110 + rnd() * 40 | 0},6,10,0.9)`; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rnd() - 0.5) * 6, y + l * 0.5, x + (rnd() - 0.5) * 4, y + l); g.stroke();
    g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, y + l, w * 0.75, 0, Math.PI * 2); g.fill();
  }
  // as covas dos olhos sangrando fresco (escorre mais do que o sangue seco de sempre)
  for (const sx of [-1, 1]) {
    g.strokeStyle = 'rgba(150,8,12,0.9)'; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(CX + sx * 28, EYE_Y + 10); g.quadraticCurveTo(CX + sx * 31, EYE_Y + 40, CX + sx * 29, EYE_Y + 62); g.stroke();
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(CX + sx * 38, EYE_Y + 10); g.lineTo(CX + sx * 40, EYE_Y + 44); g.stroke();
  }
  // corte aberto numa sobrancelha e o sangue descendo pela têmpora
  g.strokeStyle = 'rgba(70,0,4,0.95)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(CX - 52, EYE_Y - 22); g.lineTo(CX - 30, EYE_Y - 14); g.stroke();
  g.strokeStyle = 'rgba(140,8,12,0.85)'; g.lineWidth = 2.6;
  g.beginPath(); g.moveTo(CX - 48, EYE_Y - 18); g.quadraticCurveTo(CX - 58, EYE_Y + 10, CX - 56, EYE_Y + 40); g.stroke();
  // respingos pela testa e bochechas
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, d = 40 + rnd() * 70;
    const x = CX + Math.cos(a) * d * 1.1, y = EYE_Y + 20 + Math.sin(a) * d * 0.8, r = 0.8 + rnd() * rnd() * 4;
    g.fillStyle = `rgba(${100 + rnd() * 60 | 0},6,10,${0.6 + rnd() * 0.35})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
}

// VELISAR (wiki, arte de Hexatombe): pele vermelho-escura, careca com os CORTES fundos na cabeça (mais na testa), os
// BURACOS no lugar dos olhos com a borda vermelha, o sorriso macabro de dentes longos e as presas
const VELISAR_FACE = {
  skin: '#9a4a44',
  noEyes: true,
  mouth: { mouthW: 0.1, smile: 0, lip: 'rgba(0,0,0,0)', lipLine: 'rgba(0,0,0,0)' },
};
function velisarFace(g) {
  const rnd = seeded(131);
  // os cortes na cabeça: riscos escuros verticais pela testa e pelo alto, com a borda viva
  for (let i = 0; i < 14; i++) {
    const x = CX + (i - 6.5) * 22 + (rnd() - 0.5) * 10;
    const y0 = 4 + rnd() * 10, y1 = (Math.abs(x - CX) < 70 ? 92 : 60) + rnd() * 10;
    g.strokeStyle = 'rgba(200,90,80,0.7)'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + (rnd() - 0.5) * 14, (y0 + y1) / 2, x + (rnd() - 0.5) * 8, y1); g.stroke();
    g.strokeStyle = 'rgba(40,6,8,0.95)'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + (rnd() - 0.5) * 14, (y0 + y1) / 2, x + (rnd() - 0.5) * 8, y1); g.stroke();
  }
  // os buracos dos olhos: fundos e escuros, a borda vermelha inflamada
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(CX + sx * 32, EYE_Y + 2, 2, CX + sx * 32, EYE_Y + 2, 24);
    gr.addColorStop(0, 'rgba(4,0,0,1)'); gr.addColorStop(0.55, 'rgba(30,4,6,0.95)'); gr.addColorStop(0.8, 'rgba(170,30,30,0.7)'); gr.addColorStop(1, 'rgba(120,30,30,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 2, 24, 16, sx * 0.15, 0, Math.PI * 2); g.fill();
  }
  // as maçãs do rosto fundas (a cara de caveira do Conde)
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(CX + sx * 48, MOUTH_Y - 18, 2, CX + sx * 48, MOUTH_Y - 18, 26);
    gr.addColorStop(0, 'rgba(40,8,10,0.45)'); gr.addColorStop(1, 'rgba(40,8,10,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(CX + sx * 48, MOUTH_Y - 18, 26, 0, Math.PI * 2); g.fill();
  }
  // o sorriso macabro: a boca fina e larga, os dentes longos e as duas presas no meio
  g.fillStyle = '#1a0406';
  g.beginPath(); g.moveTo(CX - 44, MOUTH_Y - 6); g.quadraticCurveTo(CX, MOUTH_Y + 14, CX + 44, MOUTH_Y - 6); g.quadraticCurveTo(CX, MOUTH_Y + 2, CX - 44, MOUTH_Y - 6); g.fill();
  g.fillStyle = '#ece2cc';
  for (let i = -7; i <= 7; i++) {
    const x = CX + i * 5.6;
    const long = Math.abs(i) === 1 ? 13 : 7;
    const y0 = MOUTH_Y - 5 + Math.abs(i) * 0.3;
    g.beginPath(); g.moveTo(x - 2.4, y0); g.lineTo(x + 2.4, y0); g.lineTo(x, y0 + long); g.closePath(); g.fill();
  }
  // o sangue no queixo
  g.strokeStyle = 'rgba(110,8,12,0.85)'; g.lineWidth = 2.4;
  for (const dx of [-14, 6, 18]) { g.beginPath(); g.moveTo(CX + dx, MOUTH_Y + 6); g.lineTo(CX + dx + 2, MOUTH_Y + 30); g.stroke(); }
}

// ZÉFERO (wiki, arte de Hexatombe): pele clara SUJA DE SANGUE, o rosto todo ARRANHADO e cortado, os olhos arrancados e a
// boca ENORME (a mandíbula alargada pelo Velisar) cheia de dentes afiados
const ZEFERO_FACE = {
  skin: '#c49a8c',
  noEyes: true,
  mouth: { mouthW: 0.1, smile: 0, lip: 'rgba(0,0,0,0)', lipLine: 'rgba(0,0,0,0)' },
};
function zeferoFace(g) {
  const rnd = seeded(149);
  // o sangue espalhado por tudo
  for (let i = 0; i < 60; i++) {
    const x = rnd() * W, y = rnd() * HT, r = 6 + rnd() * 26;
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, `rgba(${110 + rnd() * 40 | 0},10,14,0.5)`); gr.addColorStop(1, 'rgba(110,10,14,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // os arranhões em diagonal pelo rosto inteiro
  for (let i = 0; i < 26; i++) {
    const x = CX - 110 + rnd() * 220, y = 20 + rnd() * 200, l = 20 + rnd() * 50, a = 0.6 + rnd() * 0.8;
    g.strokeStyle = 'rgba(90,6,10,0.8)'; g.lineWidth = 1.4 + rnd() * 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * (rnd() < 0.5 ? -1 : 1), y + Math.sin(a) * l); g.stroke();
  }
  // as covas dos olhos
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(CX + sx * 32, EYE_Y + 2, 2, CX + sx * 32, EYE_Y + 2, 21);
    gr.addColorStop(0, 'rgba(6,2,2,1)'); gr.addColorStop(0.6, 'rgba(40,6,6,0.9)'); gr.addColorStop(1, 'rgba(60,12,10,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 2, 21, 15, sx * 0.1, 0, Math.PI * 2); g.fill();
  }
  // a boca enorme, de orelha a orelha, as duas fileiras de dentes raspados em ponta
  g.fillStyle = 'rgba(130,8,12,0.9)';
  g.beginPath(); g.ellipse(CX, MOUTH_Y + 10, 70, 30, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#160404';
  g.beginPath(); g.moveTo(CX - 64, MOUTH_Y - 10); g.quadraticCurveTo(CX, MOUTH_Y + 40, CX + 64, MOUTH_Y - 10); g.quadraticCurveTo(CX, MOUTH_Y - 2, CX - 64, MOUTH_Y - 10); g.fill();
  g.fillStyle = '#d8c8b0';
  for (let i = -11; i <= 11; i++) {
    const x = CX + i * 5.6, t = i / 11;
    const yTop = MOUTH_Y - 10 + 8 * (1 - t * t);
    g.beginPath(); g.moveTo(x - 2.4, yTop); g.lineTo(x + 2.4, yTop); g.lineTo(x, yTop + 9); g.closePath(); g.fill();
    const yBot = MOUTH_Y - 10 + 50 * (1 - t * t) * 0.5;
    g.beginPath(); g.moveTo(x - 2.2, yBot); g.lineTo(x + 2.2, yBot); g.lineTo(x, yBot - 8); g.closePath(); g.fill();
  }
}

function face(paintExtras, o) {
  return () => canvasTex(W, HT, (g) => {
    baseSkin(g, o.skin);
    if (o.before) o.before(g);
    for (const s of o.noEyes ? [] : [-1, 1]) {
      const eo = { ...o.eye, iris: (s > 0 && o.eye.irisL) || o.eye.iris, irisLight: (s < 0 && o.eye.irisLightR) || o.eye.irisLight };
      eye(g, CX + s * (o.eyeGap ?? 32), EYE_Y, s, eo);
      brow(g, CX + s * ((o.eyeGap ?? 32) - 10), EYE_Y - 20, s, o.brow || {});
    }
    noseMouth(g, o.mouth || {});
    if (o.after) o.after(g);
    if (paintExtras) paintExtras(g);
  }, { wrap: true });
}

// QUEIMADURAS (Tristan): manchas irregulares de pele rosada repuxada, com a borda escura e as faixas de cicatriz por
// dentro. spots = [[x, y, raioX, raioY]]
// SARDAS de tamanhos diferentes: onde(rnd) sorteia o ponto; fora(x, y) = onde não pinta
function sardas(g, semente, n, onde, fora) {
  const rnd = seeded(semente);
  for (let i = 0; i < n; i++) {
    const [x, y] = onde(rnd), r = 0.7 + rnd() ** 3 * 2.1;
    if (fora(x, y)) continue;
    g.fillStyle = `rgba(${112 + Math.floor(rnd() * 26)},${56 + Math.floor(rnd() * 16)},38,${0.45 + rnd() * 0.35})`;
    g.beginPath(); g.ellipse(x, y, r * 1.15, r, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
}
// QUEIMADURA ANTIGA (Tristan, pelas miniaturas da wiki): mancha vermelha de borda escura, com os veios da pele repuxada correndo
// ao longo dela. spots: [x, y, raio x, raio y, giro]
function peleRepuxada(g, spots, rnd) {
  for (const [x, y, rx, ry, giro = 0] of spots) {
    g.save(); g.translate(x, y); g.rotate(giro);
    const N = 26, R = Array.from({ length: N }, () => 0.78 + rnd() * 0.34);
    const forma = (k) => { g.beginPath(); for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = R[i % N] * k; if (i) g.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); else g.moveTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); } g.closePath(); };
    forma(1.16); g.fillStyle = 'rgba(150,84,70,0.3)'; g.fill();
    forma(1); g.fillStyle = '#8c4f45'; g.fill();
    g.save(); g.clip();
    for (let yy = -ry * 1.1, i = 0; yy < ry * 1.1; yy += 5 + rnd() * 5, i++) {
      g.strokeStyle = i % 3 === 1 ? 'rgba(180,116,100,0.6)' : i % 3 ? 'rgba(108,54,48,0.5)' : 'rgba(158,92,80,0.6)'; g.lineWidth = 1.6 + rnd() * 2.6;
      const j = () => yy + (rnd() - 0.5) * 9;
      g.beginPath(); g.moveTo(-rx * 1.1, j()); g.bezierCurveTo(-rx * 0.4, j(), rx * 0.3, j(), rx * 1.1, j()); g.stroke();
    }
    g.restore();
    forma(1); g.strokeStyle = 'rgba(88,42,36,0.7)'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
    g.restore();
  }
}
function burnPatches(g, spots, seed = 1) {
  let sd = seed * 7919 + 13;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (const [x, y, rx, ry] of spots) {
    const blob = (k) => {
      g.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = k * (0.75 + rnd() * 0.4);
        const px = x + Math.cos(a) * rx * r; const py = y + Math.sin(a) * ry * r;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.closePath();
    };
    g.fillStyle = 'rgba(168,84,78,0.5)'; blob(1.08); g.fill();
    g.fillStyle = 'rgba(222,140,128,0.75)'; blob(0.9); g.fill();
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = i % 2 ? 'rgba(150,64,62,0.3)' : 'rgba(240,176,166,0.35)'; g.lineWidth = 1 + rnd() * 1.5;
      const yy = y - ry * 0.4 + i * ry * 0.4;
      g.beginPath(); g.moveTo(x - rx * 0.7, yy + rnd() * 4); g.bezierCurveTo(x - rx * 0.2, yy - 5, x + rx * 0.2, yy + 5, x + rx * 0.7, yy - rnd() * 4); g.stroke();
    }
  }
}

// O rosto do casal Carvalho (um corpo só): pele negra, barba rala, a cicatriz abaixo do olho direito (x < CX) e os
// olhos de quem está no controle (iris/irisLight); smile > 0 = boca gentil (Fernando), < 0 = fechada (Luciano)
// pele com linhas de texto em sérvio tatuadas (os irmãos Lukic), escritas ao longo do braço
function escritaLukic(pele) {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = pele; g.fillRect(0, 0, 512, 256);
    const palavras = ['крв', 'братство', 'судбина', 'на звук', 'ноћ', 'синови', 'мач и крст', 'ћутање', 'завет', 'отац', 'знање', 'дуг', 'камен', 'памти'];
    const rnd = seeded(1941);
    g.fillStyle = 'rgba(38,24,24,0.86)';
    g.textBaseline = 'middle';
    for (let x = 14, k = 0; x < 512; x += 34, k++) {
      g.save(); g.translate(x, 256); g.rotate(-Math.PI / 2);
      g.font = `${k % 3 === 1 ? 'italic ' : ''}bold ${26 + Math.floor(rnd() * 5)}px Georgia, serif`;
      for (let y = -Math.floor(rnd() * 40); y < 256;) { const w = palavras[Math.floor(rnd() * palavras.length)]; g.fillText(w, y, 0); y += g.measureText(w).width + 12; }
      g.restore();
    }
  }, { wrap: true });
}

// CRISTOPHER: as escamas (dragão ou cobra) da tatuagem das costas, em fileiras desencontradas
function escamasCris(g, dentro) {
  for (let y = 0, k = 0; y < 256; y += 11, k++) {
    for (let x = (k % 2) * 8; x < 512; x += 16) {
      if (!dentro(x, y)) continue;
      g.fillStyle = k % 3 ? 'rgba(58,98,62,0.88)' : 'rgba(74,118,70,0.88)';
      g.beginPath(); g.moveTo(x - 8, y); g.quadraticCurveTo(x - 7, y + 12, x, y + 15); g.quadraticCurveTo(x + 7, y + 12, x + 8, y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,34,24,0.9)'; g.lineWidth = 1.8; g.stroke();
    }
  }
}

function tribalCris(escamas) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d8a080'; g.fillRect(0, 0, w, h);
    g.translate(0, h); g.scale(1, -1); // no braço nu o ombro fica embaixo do desenho
    if (escamas) escamasCris(g, (x, y) => { const d = Math.abs(((x / 512 - 0.95 + 1.5) % 1) - 0.5); return y < 190 * (1 - (d / 0.27) ** 2); }); // só atrás do ombro
    g.fillStyle = 'rgba(20,20,24,0.94)';
    // uma lâmina curva: começa grossa, dobra e acaba em ponta
    const lamina = (x, y, dx, dy, gr, vira) => {
      for (const o of [-w, 0, w]) {
        g.beginPath(); g.moveTo(x + o + gr, y);
        g.bezierCurveTo(x + o + gr + vira, y + dy * 0.4, x + o + dx * 0.8 + vira, y + dy * 0.6, x + o + dx, y + dy);
        g.bezierCurveTo(x + o + dx * 0.4 + vira * 0.3, y + dy * 0.7, x + o - gr + vira * 0.3, y + dy * 0.5, x + o - gr, y);
        g.closePath(); g.fill();
      }
    };
    // duas argolas quebradas (acima do cotovelo e no antebraço) com as lâminas saindo para cima e para baixo
    for (const [y0, sobe, desce, k] of [[226, -58, 70, 5], [352, -52, 84, 4]]) {
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 - 9 + 5 * Math.sin(x / w * Math.PI * 2 * k));
      for (let x = w; x >= 0; x -= 8) g.lineTo(x, y0 + 9 + 5 * Math.sin(x / w * Math.PI * 2 * k + 0.9));
      g.closePath(); g.fill();
      for (let i = 0; i < k; i++) {
        const x = (i + 0.3) * w / k;
        lamina(x, y0 + 4, 46, desce, 21, 30); lamina(x + w / k * 0.5, y0 - 4, -40, sobe, 19, -24);
        lamina(x + w / k * 0.55, y0 + 6, 26, desce * 0.55, 11, 14);
      }
    }
    for (let i = 0; i < 4; i++) lamina(30 + i * 128, 452, 40, 44, 15, 20);
    g.strokeStyle = 'rgba(130,70,52,0.3)'; g.lineWidth = 2.4; // veias do antebraço
    for (let i = 0; i < 5; i++) { const x = 60 + i * 92; g.beginPath(); g.moveTo(x, 330); g.bezierCurveTo(x + 14, 390, x - 12, 440, x + 8, 505); g.stroke(); }
  }, { wrap: true });
}

function carvalhoFace(iris, irisLight, browO, smile) {
  return face((g) => {
    stubble(g, 'rgba(20,12,8,0.42)', 1500, { y0: 140, y1: 222, w: 80 });
    // a cicatriz comprida abaixo do olho direito
    g.strokeStyle = 'rgba(40,22,16,0.85)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(CX - 52, EYE_Y + 12); g.lineTo(CX - 26, EYE_Y + 30); g.stroke();
    g.strokeStyle = 'rgba(140,96,80,0.5)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(CX - 51, EYE_Y + 11); g.lineTo(CX - 27, EYE_Y + 28); g.stroke();
  }, {
    skin: '#704833',
    eye: { iris, irisLight, w: 14, h: 7, tilt: 0.04, lid: 3 },
    brow: browO,
    mouth: { mouthW: 12, smile, lip: 'rgba(60,30,24,0.5)' },
  });
}

// JAE (Park Jae-Yoon): pele clara, maquiagem preta esfumada forte em volta dos olhos escuros, batom vermelho e a pinta
// falsa no queixo (lado esquerdo dela, x > 256) — referências "jae serio" e "jae rosto"; grin = sorriso com dentes
function jaeFace(grin) {
  return face((g) => {
    g.fillStyle = '#2a1214';
    g.beginPath(); g.arc(CX + 14, MOUTH_Y + 26, 3.2, 0, Math.PI * 2); g.fill();
    if (grin) {
      // batom vermelho em volta do sorriso
      g.strokeStyle = 'rgba(170,20,36,0.95)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(CX - 20, MOUTH_Y - 4); g.quadraticCurveTo(CX, MOUTH_Y + 20, CX + 20, MOUTH_Y - 4); g.stroke();
      g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(CX - 20, MOUTH_Y - 4); g.quadraticCurveTo(CX, MOUTH_Y + 2, CX + 20, MOUTH_Y - 4); g.stroke();
    }
  }, {
    skin: '#e6c4a8',
    before(g) {
      // sombra preta esfumada, alongada para fora (sem virar "olho roxo")
      for (const s of [-1, 1]) {
        const grd = g.createRadialGradient(CX + s * 36, EYE_Y - 1, 3, CX + s * 36, EYE_Y - 1, 22);
        grd.addColorStop(0, 'rgba(18,8,12,0.7)');
        grd.addColorStop(0.6, 'rgba(26,10,16,0.32)');
        grd.addColorStop(1, 'rgba(26,10,16,0)');
        g.fillStyle = grd;
        g.beginPath(); g.ellipse(CX + s * 36, EYE_Y - 1, 24, 12, s * -0.12, 0, Math.PI * 2); g.fill();
      }
    },
    after(g) {
      // delineado preto grosso com a ponta puxada para fora e para cima
      g.fillStyle = '#0a0608';
      for (const s of [-1, 1]) {
        const x = CX + s * 32;
        g.beginPath();
        g.moveTo(x - s * 15, EYE_Y - 3);
        g.quadraticCurveTo(x, EYE_Y - 10, x + s * 15, EYE_Y - 5);
        g.lineTo(x + s * 25, EYE_Y - 11);
        g.lineTo(x + s * 15, EYE_Y - 1);
        g.quadraticCurveTo(x, EYE_Y - 6, x - s * 15, EYE_Y - 1);
        g.closePath();
        g.fill();
      }
    },
    eye: { iris: '#2a1810', irisLight: '#5a3a28', tilt: 0.1, lashes: true, w: 15, h: 7 },
    brow: { angry: 2, thick: 3.5, color: '#100c0e' },
    mouth: grin ? { mouthW: 12, grin: true } : { mouthW: 14, lip: 'rgba(170,20,36,0.95)' },
  });
}

// ------------------------------------------------------------ peles com padrões
function glyphs(g, x0, y0, w, h, color, size = 11, density = 0.7) {
  g.fillStyle = color;
  g.font = `${size}px serif`;
  const set = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ⊕⊗ᛝ';
  for (let y = y0 + size; y < y0 + h; y += size + 2) {
    for (let x = x0; x < x0 + w; x += size * 0.8) {
      if (localRandom() < density) g.fillText(set[Math.floor(localRandom() * set.length)], x, y);
    }
  }
}

const LATIN = 'iustitia lex propterea moveat fiat justitia ruat caelum dura lex sed lex nemo iudex in causa sua veritas audi alteram partem poena culpa ius vindicta sententia ';

// a ESCRITA do Kian (miniaturas da wiki): sinais caligráficos inventados, de barras, ganchos e pontos, corridos numa linha
function sinal(g, x, y, s, rnd) {
  const L = (...p) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s))); g.stroke(); };
  const k = Math.floor(rnd() * 7), j = () => (rnd() - 0.5) * 0.12;
  if (k === 0) { L([-0.4, -0.32 + j()], [0.4, -0.36]); L([0.02, -0.34], [0 + j(), 0.42], [-0.22, 0.3]); L([-0.3, 0.02], [0.32, -0.02 + j()]); }
  else if (k === 1) { L([-0.34, -0.3], [0.34, -0.32], [0.3, 0.12], [-0.3, 0.14], [-0.34, -0.3]); L([0, -0.44], [0.02, 0.44]); L([-0.2, 0.3], [0.24, 0.28 + j()]); }
  else if (k === 2) { L([-0.36, 0.4], [-0.3, -0.1], [0, -0.4], [0.3, -0.08], [0.38, 0.4]); L([-0.2, 0.06], [0.22, 0.04]); L([0, -0.1], [0, 0.34]); }
  else if (k === 3) { g.beginPath(); g.arc(x - 0.06 * s, y - 0.1 * s, 0.24 * s, 2.4, 7.4); g.stroke(); L([0.1, 0.1], [0.34, 0.4]); L([-0.36, 0.38], [0.04, 0.34 + j()]); }
  else if (k === 4) { L([-0.36, -0.34], [0.34, -0.38]); L([-0.3, 0], [0.3, -0.04 + j()]); L([-0.38, 0.36], [0.38, 0.3]); L([0.06, -0.36], [-0.06, 0.32]); }
  else if (k === 5) { L([-0.32, -0.38], [0.3, 0.36]); L([0.32, -0.36], [-0.3, 0.38]); L([0, -0.44], [0, 0.42]); L([-0.4, 0 + j()], [0.4, 0]); }
  else { L([-0.26, -0.42], [-0.3, 0.38], [0.1, 0.4]); L([0.24, -0.4], [0.2, 0.2]); L([-0.3, -0.06], [0.34, -0.12 + j()]); }
}
function escrita(g, x0, y0, x1, y1, s, color, rnd, dens = 0.96) {
  const n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / (s * 0.92))), a = Math.atan2(y1 - y0, x1 - x0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  g.strokeStyle = color; g.lineWidth = Math.max(1.1, s * 0.125); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < n; i++) if (rnd() < dens) sinal(g, (i + 0.5) * s * 0.92, 0, s * (0.82 + rnd() * 0.2), rnd);
  g.restore();
}
// traço de PINCEL: afina nas pontas (as listras pretas do rosto dele)
function pincel(g, pts, w, color) {
  g.fillStyle = color;
  const N = 60;
  for (let i = 0; i <= N; i++) {
    const u = i / N * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k;
    const P = (q) => pts[Math.max(0, Math.min(pts.length - 1, q))];
    const cr = (c) => { const [a, b, d, e] = [P(k - 1)[c], P(k)[c], P(k + 1)[c], P(k + 2)[c]]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); };
    g.beginPath(); g.arc(cr(0), cr(1), Math.max(0.5, w * 0.5 * Math.sin(Math.PI * Math.min(1, 0.08 + (i / N) * 0.9)) ** 0.8), 0, Math.PI * 2); g.fill();
  }
}

// desenha um padrão de labirinto (linhas retas que viram em ângulo reto) numa área
function mazeLines(g, x0, y0, w, h, cell, color, width = 1.6) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'square';
  for (let y = y0; y < y0 + h; y += cell) {
    for (let x = x0; x < x0 + w; x += cell) {
      g.beginPath();
      const r = localRandom();
      if (r < 0.35) { g.moveTo(x, y); g.lineTo(x + cell, y); g.lineTo(x + cell, y + cell); }
      else if (r < 0.7) { g.moveTo(x, y); g.lineTo(x, y + cell); g.lineTo(x + cell * 0.6, y + cell); }
      else { g.moveTo(x + cell * 0.5, y); g.lineTo(x + cell * 0.5, y + cell * 0.5); g.lineTo(x, y + cell * 0.5); }
      g.stroke();
    }
  }
}

// feixes de tendão (Deus da Morte): cordas paralelas onduladas, escuras no meio e claras nas bordas
function tendonRopes(g, w, h) {
  g.fillStyle = '#0c0b0e'; g.fillRect(0, 0, w, h);
  let x = 0;
  while (x < w) {
    const bw = 5 + localRandom() * 9;
    const ph = localRandom() * 6;
    for (const [off, col, lw] of [[0, 'rgba(18,16,22,1)', bw], [-bw * 0.35, 'rgba(92,88,100,0.55)', 1.4], [bw * 0.3, 'rgba(40,38,46,0.9)', 1]]) {
      g.strokeStyle = col; g.lineWidth = lw;
      g.beginPath();
      for (let y = 0; y <= h; y += 16) g.lineTo(x + off + Math.sin(y * 0.025 + ph) * 5, y);
      g.stroke();
    }
    x += bw * 0.85;
  }
}

// veias de Energia (Anfitrião): linhas tortas rosa e azul brilhando sobre o roxo
function energyVeins(g, w, h) {
  const rnd = seeded(13);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,106,208,0.85)' : 'rgba(90,170,255,0.85)';
    g.lineWidth = 1 + rnd() * 2.5;
    g.beginPath();
    let x = rnd() * w;
    let y = rnd() * h;
    g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; g.lineTo(x, y); }
    g.stroke();
  }
}

// o SÍMBOLO DE SANGUE costurado nas costas da jaqueta do Cristino: a haste com a ponta de flecha em cima e as duas
// travessas com pontas de flecha (a de baixo mais larga). (x, y) = meio da haste; `size` = altura; `down` vira de
// cabeça para baixo (no UV da jaqueta a barra fica no alto do canvas)
function bloodSymbol(g, x, y, size, color, { down = false, stitch } = {}) {
  g.save();
  g.translate(x, y);
  if (down) g.rotate(Math.PI);
  const u = size / 10;
  const arrow = (px, py, ang) => {
    g.save(); g.translate(px, py); g.rotate(ang);
    g.beginPath(); g.moveTo(0, -1.3 * u); g.lineTo(1.1 * u, 0.4 * u); g.lineTo(-1.1 * u, 0.4 * u); g.closePath(); g.fill();
    g.restore();
  };
  g.fillStyle = color;
  g.fillRect(-0.45 * u, -4.2 * u, 0.9 * u, 9.2 * u); // a haste
  arrow(0, -4.6 * u, 0);
  g.fillRect(-2.6 * u, -1.6 * u, 5.2 * u, 0.85 * u); // travessa de cima
  arrow(-3.0 * u, -1.18 * u, -Math.PI / 2); arrow(3.0 * u, -1.18 * u, Math.PI / 2);
  g.fillRect(-4.0 * u, 1.6 * u, 8.0 * u, 0.85 * u); // travessa de baixo (mais larga)
  arrow(-4.4 * u, 2.02 * u, -Math.PI / 2); arrow(4.4 * u, 2.02 * u, Math.PI / 2);
  if (stitch) { // a costura em volta
    g.strokeStyle = stitch; g.lineWidth = Math.max(1, u * 0.18); g.setLineDash([u * 0.4, u * 0.35]);
    g.strokeRect(-0.75 * u, -4.2 * u, 1.5 * u, 9.2 * u);
    g.setLineDash([]);
  }
  g.restore();
}

// couro gasto: vincos verticais, manchas e brilho fraco (base de jaqueta, calça e chapéu do Cristino)
function leather(g, w, h, base, seed, { dark = '40,16,8', light = '200,130,90', marks = 50 } = {}) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < marks; i++) {
    const x = rnd() * w;
    const ww = 3 + rnd() * 12;
    const isDark = rnd() < 0.6;
    const grd = g.createLinearGradient(x - ww, 0, x + ww, 0);
    const c = isDark ? dark : light;
    const a = isDark ? 0.2 + rnd() * 0.25 : 0.1 + rnd() * 0.12;
    grd.addColorStop(0, `rgba(${c},0)`); grd.addColorStop(0.5, `rgba(${c},${a})`); grd.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grd;
    const y0 = rnd() * h * 0.4;
    g.fillRect(x - ww, y0, ww * 2, h - y0 * rnd());
  }
  for (let i = 0; i < 18; i++) { // manchas de sangue seco e sujeira
    g.fillStyle = rnd() < 0.5 ? 'rgba(90,10,8,0.25)' : 'rgba(30,18,10,0.2)';
    g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 16, 3 + rnd() * 10, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  return rnd;
}

// AS TATUAGENS DO DANTE (Olhos Abertos, pelas artes da wiki): no pescoço e no braço ESQUERDO, pintas de onça e espirais; no DIREITO, as
// fórmulas, os átomos e os triângulos do cientista. area = onde pinta; base = cor da pele (null = por cima do que já existe)
const DANTE_PELE = '#d9b9ac';
const DANTE_TINTA = 'rgba(28,16,20,0.9)';
function dantePele(g, w, h) {
  g.fillStyle = DANTE_PELE; g.fillRect(0, 0, w, h);
  const rnd = seeded(1265);
  for (let i = 0; i < 90; i++) { // a pele fina, rosada nas juntas
    const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 40, gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, 'rgba(190,120,112,0.1)'); gr.addColorStop(1, 'rgba(190,120,112,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
function dantePintas(g, { x: x0, y: y0, w, h }, k = 1, semente = 77) {
  const rnd = seeded(semente);
  const giros = [];
  for (let t = 0; t < 400 && giros.length < (w * h) / (15000 * k * k); t++) { // as espirais primeiro; as pintas desviam delas
    const x = x0 + rnd() * w, y = y0 + rnd() * h, r = (18 + rnd() * 20) * k;
    if (giros.every((q) => Math.hypot(q[0] - x, q[1] - y) > q[2] + r + 6 * k)) giros.push([x, y, r, rnd() * 6.28, rnd() < 0.5 ? 1 : -1]);
  }
  g.strokeStyle = DANTE_TINTA; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [x, y, r, f, s] of giros) {
    g.lineWidth = 3.4 * k; g.beginPath();
    for (let i = 0; i <= 70; i++) { const t = i / 70, a = f + s * t * 14, q = r * t ** 0.85; if (i) g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else g.moveTo(x, y); }
    g.stroke();
  }
  g.fillStyle = DANTE_TINTA;
  for (let i = 0; i < (w * h) / (105 * k * k); i++) {
    const x = x0 + rnd() * w, y = y0 + rnd() * h;
    if (giros.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + 5 * k)) continue;
    const rx = (2 + rnd() * 4.4) * k, a = rnd() * 3.14;
    g.beginPath(); g.ellipse(x, y, rx, rx * (0.45 + rnd() * 0.4), a, 0, 6.3); g.fill();
  }
}
function danteFormulas(g, w, h) {
  const rnd = seeded(314);
  const F = ['∫ f(x) dx', 'x = 4,7²', '∑ n=0', 'E = mc²', 'π r²', '√ 1265', 'a²+b²=c²', 'Δt → 0', '6,02·10²³', 'H₂O', 'λ = h/p', '∂y / ∂t', '3,1415', 'CLH', 'C₂O'];
  g.fillStyle = DANTE_TINTA; g.strokeStyle = DANTE_TINTA; g.lineCap = 'round'; g.lineJoin = 'round'; g.textBaseline = 'middle';
  g.save(); g.translate(w, h); g.rotate(Math.PI); // no braço a textura sobe do punho para o ombro
  for (let y = 18; y < h; y += 27) {
    for (let x = -rnd() * 60; x < w;) {
      const q = rnd();
      if (q < 0.14) { // o átomo
        const r = 15 + rnd() * 6; g.lineWidth = 2.2;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + r, y, r, r * 0.36, i * 1.047 + 0.3, 0, 6.3); g.stroke(); }
        g.beginPath(); g.arc(x + r, y, 3, 0, 6.3); g.fill(); x += r * 2 + 12;
      } else if (q < 0.27) { // o triângulo com o risco
        const r = 13 + rnd() * 7; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x + r, y - r); g.lineTo(x + r * 2, y + r * 0.8); g.lineTo(x, y + r * 0.8); g.closePath(); g.moveTo(x + r, y - r * 0.4); g.lineTo(x + r, y + r * 0.8); g.stroke(); x += r * 2 + 12;
      } else if (q < 0.38) { // o gráfico: eixos e curva
        g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x, y + 12); g.lineTo(x + 38, y + 12); g.moveTo(x + 2, y + 9); g.quadraticCurveTo(x + 20, y + 8, x + 34, y - 12); g.stroke(); x += 50;
      } else {
        g.font = `${q > 0.8 ? 'italic ' : ''}bold ${17 + Math.floor(rnd() * 9)}px Georgia, serif`;
        const t = F[Math.floor(rnd() * F.length)]; g.fillText(t, x, y); x += g.measureText(t).width + 14;
      }
    }
  }
  g.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, d = 16 + rnd() * 46, a = rnd() < 0.7 ? 0.12 : 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.stroke(); }
  g.restore();
}

// NUBI: o rosto normal (olhos pretos de íris, faixas pretas descendo) e o da AFINIDADE COM A MORTE (a Transformação):
// o olho inteiro fica PRETO e o Lodo escorre mais grosso dos olhos, como na Mansão Leone
function nubiFace(open) {
  return face((g) => {
    // as duas faixas pretas: saem da pálpebra de baixo e descem pela bochecha até o maxilar (um pouco irregulares)
    g.strokeStyle = 'rgba(8,4,6,0.94)'; g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = CX + s * 32;
      g.lineWidth = open ? 11 : 7;
      g.beginPath(); g.moveTo(x - s * 2, EYE_Y + 6); g.bezierCurveTo(x - s * 1, EYE_Y + 40, x + s * 3, EYE_Y + 80, x + s * 1, 236); g.stroke();
      g.lineWidth = open ? 4 : 2.5;
      g.beginPath(); g.moveTo(x + s * 6, EYE_Y + 8); g.quadraticCurveTo(x + s * 8, EYE_Y + 40, x + s * 6, EYE_Y + 66); g.stroke();
      if (open) {
        // o Lodo transbordando: uma mancha em volta do olho, um fio a mais e gotas penduradas
        g.fillStyle = 'rgba(6,4,6,0.55)';
        g.beginPath(); g.ellipse(x, EYE_Y + 2, 21, 12, 0, 0, Math.PI * 2); g.fill();
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(x - s * 9, EYE_Y + 7); g.quadraticCurveTo(x - s * 12, EYE_Y + 34, x - s * 10, EYE_Y + 52); g.stroke();
        g.fillStyle = 'rgba(8,4,6,0.95)';
        for (const [dx, dy, r] of [[-s * 10, EYE_Y + 54, 3], [s * 6, EYE_Y + 68, 2.6], [s * 1, 238, 4]]) { g.beginPath(); g.arc(x + dx, dy, r, 0, Math.PI * 2); g.fill(); }
        // o brilho molhado do Lodo
        g.strokeStyle = 'rgba(120,112,130,0.35)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x - s * 3, EYE_Y + 30); g.lineTo(x - s * 2, EYE_Y + 60); g.stroke();
        g.strokeStyle = 'rgba(8,4,6,0.94)';
      }
    }
    // "MORTE" na testa, em letras escuras de traço fino (como escrito à mão)
    g.fillStyle = 'rgba(14,8,8,0.92)'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(CX, 74); g.scale(1.15, 1); g.fillText('MORTE', 0, 0); g.restore();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    // tatuagens dos Escriptas: fileiras de escrita subindo pelo pescoço (a parte de baixo do canvas)
    glyphs(g, CX - 130, 206, 260, 50, 'rgba(18,10,8,0.85)', 10, 0.75);
  }, {
    skin: '#5a3828',
    // transformada: o olho todo preto (íris e branco), só um reflexo fraco
    eye: open ? { iris: '#040304', irisLight: '#2a2630', sclera: '#060406', tilt: 0.04, lashes: true, w: 14, h: 7 }
      : { iris: '#0a0606', irisLight: '#1c1214', tilt: 0.04, lashes: true, w: 14, h: 7 },
    brow: { angry: open ? 0.15 : 0, thick: 2.6, color: '#0c0808' },
    mouth: { mouthW: 13, smile: 0, lip: 'rgba(40,18,16,0.85)', lipLine: '#1a0c0a' },
  });
}

// o rosto do Dante (miniaturas de Calamidade): FECHADO, as pálpebras escuras e pesadas, o sobrolho grosso, os riscos claros ao lado do olho
// esquerdo e a cicatriz que desce para o maxilar; ABERTO, os olhos inteiros pretos, a faixa da testa com o infinito, a linha que corta o olho
// direito até o queixo, a que vem da orelha esquerda até a boca e as pintas no pescoço
function danteFace(open) {
  return face((g) => {
    const tr = (cor, lw, x0, y0, ...c) => { g.strokeStyle = cor; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); if (c.length === 2) g.lineTo(...c); else if (c.length === 4) g.quadraticCurveTo(...c); else g.bezierCurveTo(...c); g.stroke(); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    const mancha = (x, y, rx, ry, cor, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 1, 0, 0, rx); q.addColorStop(0, `rgba(${cor},${a})`); q.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
    mancha(CX, NOSE_Y - 4, 17, 24, '176,84,80', 0.34); // o nariz avermelhado
    mancha(CX, 214, 74, 30, '92,56,62', 0.28);
    for (const s of [-1, 1]) {
      const x = CX + s * 32;
      mancha(x - s * 2, EYE_Y - 1, 27, 17, '74,50,56', open ? 0.5 : 0.55); // a órbita funda
      mancha(CX + s * 62, 176, 30, 36, '120,70,68', 0.26); // a maçã do rosto seca
      // o sobrolho: grosso no meio, fino na ponta
      g.fillStyle = '#4a3222'; g.beginPath(); g.moveTo(CX + s * 13, EYE_Y - (open ? 13 : 18)); g.quadraticCurveTo(CX + s * 30, EYE_Y - 29, CX + s * 57, EYE_Y - 19); g.quadraticCurveTo(CX + s * 32, EYE_Y - 22, CX + s * 14, EYE_Y - (open ? 7 : 12)); g.closePath(); g.fill();
      tr('rgba(70,36,38,0.5)', 1.3, CX + s * 12, EYE_Y + 11, x, EYE_Y + 20, CX + s * 46, EYE_Y + 12);
      if (!open) {
        g.fillStyle = 'rgba(166,124,116,0.7)'; g.beginPath(); g.moveTo(x - 17, EYE_Y - 2); g.quadraticCurveTo(x, EYE_Y - 13, x + 17, EYE_Y - 3); g.quadraticCurveTo(x, EYE_Y + 9, x - 17, EYE_Y - 2); g.fill();
        tr('rgba(58,28,28,0.85)', 1.8, x - 16, EYE_Y - 6, x, EYE_Y - 13, x + 16, EYE_Y - 7);
        tr('#1c0f0e', 3.6, x - 17, EYE_Y - 2, x, EYE_Y + 8, x + 17, EYE_Y - 3); // a pálpebra fechada
        for (let k = 0; k < 4; k++) { const t = 0.3 + k * 0.17, lx = x - s * 17 + s * 34 * t, ly = EYE_Y - 2 + 10 * t * (1 - t) * 2; tr('#1c0f0e', 1.5, lx, ly, lx + s * 3, ly + 4.5); }
      } else {
        g.fillStyle = '#050305'; g.beginPath(); g.moveTo(x - 18, EYE_Y + 1); g.quadraticCurveTo(x - 2, EYE_Y - 13, x + 18, EYE_Y - 2); g.quadraticCurveTo(x, EYE_Y + 11, x - 18, EYE_Y + 1); g.fill();
        tr('#0a0606', 4, x - 19, EYE_Y + 1, x - 2, EYE_Y - 14, x + 19, EYE_Y - 3);
        g.fillStyle = 'rgba(150,160,180,0.55)'; g.beginPath(); g.ellipse(x + 5, EYE_Y - 4, 2.6, 1.5, -0.3, 0, 6.3); g.fill();
        tr('rgba(60,30,30,0.8)', 1.8, CX + s * 6, EYE_Y - 20, CX + s * 8, EYE_Y - 12, CX + s * 5, EYE_Y - 4); // a testa franzida
      }
    }
    // o nariz comprido: a sombra de um lado e a ponta
    tr('rgba(112,54,52,0.55)', 2.2, CX - 7, EYE_Y + 2, CX - 10, NOSE_Y - 10, CX - 12, NOSE_Y + 2);
    // a boca fina, caída, com o traço embaixo
    tr('#40201e', 2.8, CX - 19, MOUTH_Y + 2, CX - 2, MOUTH_Y - 3, CX + 20, MOUTH_Y + (open ? -1 : 3));
    tr('rgba(96,46,44,0.6)', 1.8, CX - 8, MOUTH_Y + 11, CX, MOUTH_Y + 14, CX + 9, MOUTH_Y + 11);
    // as cicatrizes do lado esquerdo: os riscos claros junto do olho e a linha do maxilar
    for (const [x, y, x1, y1] of [[54, -3, 72, -10], [55, 5, 76, 1], [52, 13, 70, 14]]) { tr('rgba(120,62,60,0.55)', 4, CX + x, EYE_Y + y + 1, CX + x1, EYE_Y + y1 + 1); tr('#f0d6cc', 2, CX + x, EYE_Y + y, CX + x1, EYE_Y + y1); }
    if (!open) { tr('rgba(70,34,36,0.85)', 2.4, CX + 84, MOUTH_Y - 20, CX + 72, MOUTH_Y - 4, CX + 62, MOUTH_Y + 16); return; }
    // a faixa da testa: o traço, o infinito no meio e as pontinhas
    const FY = 83;
    tr(DANTE_TINTA, 3, CX - 74, FY + 3, CX - 22, FY); tr(DANTE_TINTA, 3, CX + 22, FY, CX + 74, FY + 3);
    tr(DANTE_TINTA, 3, CX - 22, FY - 4, CX - 22, FY + 4); tr(DANTE_TINTA, 3, CX + 22, FY - 4, CX + 22, FY + 4);
    g.lineWidth = 3.2; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * 6.2832, x = CX + 14 * Math.sin(t), y = FY + 11 * Math.sin(t) * Math.cos(t); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    tr('#0a0608', 6, CX - 34, 56, CX - 36, 96, CX - 33, 150, CX - 24, 204); // a linha que corta o olho direito
    tr('#0a0608', 5, CX + 96, EYE_Y + 14, CX + 88, MOUTH_Y - 16, CX + 52, MOUTH_Y + 4, CX + 4, MOUTH_Y + 1); // da orelha esquerda à boca
    dantePintas(g, { x: CX - 130, y: 214, w: 260, h: 42 }, 0.6, 9);
  }, {
    skin: DANTE_PELE,
    noEyes: true,
    eye: {},
    mouth: { mouthW: 1, smile: 0, lip: 'rgba(0,0,0,0)', lipLine: 'rgba(0,0,0,0)' },
  });
}

function carinaFace(eye) {
  return face(() => {}, {
    skin: '#e2b89c',
    eye: { w: 15, h: 8, tilt: 0.08, lid: 3.2, lashes: true, ...eye },
    brow: { angry: 0.5, thick: 4, color: '#3a2418' },
    mouth: { mouthW: 13, smile: 3, lip: 'rgba(150,80,70,0.4)' },
  });
}

// ------------------------------------------------------------ o pano do Caio (camisa de força suja de sangue)
function caioCloth(g, w, h, seed) {
  g.fillStyle = '#d9d0bb'; g.fillRect(0, 0, w, h);
  const rnd = seeded(seed);
  for (let i = 0; i < 260; i++) { // o encardido e a trama
    g.fillStyle = `rgba(${rnd() < 0.5 ? '120,104,80' : '240,236,224'},${0.05 + rnd() * 0.08})`;
    g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 30, 2 + rnd() * 6);
  }
}
// a faixa ENCHARCADA: uma borda irregular de sangue de y0 até y0 + bh, com os escorridos para dentro do pano
function caioSoak(g, w, y0, bh, k, seed) {
  const rnd = seeded(seed);
  const top = y0 === 0;
  for (let x = 0; x < w; x += 6) {
    const edge = bh * (0.55 + 0.45 * rnd()) * k;
    g.fillStyle = `rgba(${105 + rnd() * 30},${14 + rnd() * 14},${16 + rnd() * 10},${0.55 + rnd() * 0.3})`;
    if (top) g.fillRect(x, 0, 7, edge);
    else g.fillRect(x, y0 + bh - edge, 7, edge);
    if (rnd() < 0.18) { // o escorrido
      const l = 20 + rnd() * 70;
      g.fillRect(x + 2, top ? edge : y0 + bh - edge - l, 3, l);
    }
  }
}
function caioSpatter(g, w, h, n, seed) {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 16;
    g.fillStyle = `rgba(${110 + rnd() * 40},${16 + rnd() * 16},${18 + rnd() * 10},${0.5 + rnd() * 0.4})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    for (let j = 0; j < 5; j++) { const a = rnd() * 6.28, d = r + rnd() * 18; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + rnd() * 3, 0, Math.PI * 2); g.fill(); }
    if (rnd() < 0.5) g.fillRect(x - 1.5, y, 3, 10 + rnd() * 30); // escorrendo
  }
}

// MOSTO: cicatrizes e COSTURAS grossas (o pesponto preto atravessado nos rasgos mal fechados)
function mostoStitches(g, w, h, n, seed) {
  const rnd = seeded(seed);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 24 + rnd() * 60;
    const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l;
    g.strokeStyle = 'rgba(110,40,34,0.7)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = 'rgba(230,170,150,0.55)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
    if (rnd() < 0.6) {
      g.strokeStyle = 'rgba(20,14,12,0.9)'; g.lineWidth = 1.4;
      const k = Math.round(l / 7);
      for (let j = 0; j <= k; j++) {
        const px = x + (x1 - x) * j / k, py = y + (y1 - y) * j / k;
        g.beginPath(); g.moveTo(px - Math.sin(a) * 5, py + Math.cos(a) * 5); g.lineTo(px + Math.sin(a) * 5, py - Math.cos(a) * 5); g.stroke();
      }
    }
  }
}

// o rosto do Caio (a maquiagem preta, a sobrancelha cortada, os piercings e a barba rala) e as opções do face()
function caioFace(g) {
  stubble(g, 'rgba(30,20,16,0.3)', 1100, { y0: 150, y1: 226, w: 74 });
  for (const sx of [-1, 1]) { // a maquiagem preta borrada embaixo dos olhos
    g.fillStyle = 'rgba(16,12,14,0.55)';
    g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 9, 19, 7, sx * 0.08, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#d2a07e'; g.fillRect(CX + 18, EYE_Y - 26, 4, 14); // a fresta na sobrancelha
  g.strokeStyle = '#b8b8bc'; g.lineWidth = 2.4; // os piercings: a argola na narina e a da boca
  g.beginPath(); g.arc(CX + 9, EYE_Y + 50, 4, 0, Math.PI * 1.6); g.stroke();
  g.beginPath(); g.arc(CX - 8, EYE_Y + 78, 4, 0, Math.PI * 1.6); g.stroke();
}
const CAIO_FACE = {
  skin: '#d2a07e',
  eye: { iris: '#5a3820', irisLight: '#9a6a40', w: 14, h: 7, tilt: 0.02, lid: 3 },
  brow: { angry: 0.35, thick: 3.4, color: '#141214' },
  mouth: { mouthW: 15, smile: 5, lip: 'rgba(120,60,56,0.5)' },
};

// o FRANCO (PSIKOLERA; cânone: ruivo, 19 anos, QUEIMADURAS pelo corpo): sardas, as manchas de queimadura e o lápis
// preto borrado da banda
function francoBurn(g, x, y, r, seed) {
  const rnd = seeded(seed);
  g.fillStyle = 'rgba(176,74,60,0.55)';
  g.beginPath(); g.ellipse(x, y, r, r * 0.75, rnd() * 3, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 7; i++) { // a pele repuxada e brilhante por dentro
    g.fillStyle = `rgba(${200 + rnd() * 30},${120 + rnd() * 30},${110 + rnd() * 20},0.5)`;
    g.beginPath(); g.ellipse(x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r * 0.7, r * (0.15 + rnd() * 0.25), r * (0.1 + rnd() * 0.15), rnd() * 3, 0, Math.PI * 2); g.fill();
  }
}
function francoFace(g) {
  const rnd = seeded(75);
  for (let i = 0; i < 70; i++) { // as sardas no nariz e nas bochechas
    g.fillStyle = `rgba(150,80,50,${0.25 + rnd() * 0.3})`;
    g.beginPath(); g.arc(CX + (rnd() - 0.5) * 120, EYE_Y + 22 + rnd() * 36, 1 + rnd() * 1.6, 0, Math.PI * 2); g.fill();
  }
  francoBurn(g, CX - 46, EYE_Y + 58, 26, 76); // a queimadura na bochecha direita, descendo para o queixo
  francoBurn(g, CX + 60, EYE_Y - 30, 14, 77);
  for (const sx of [-1, 1]) {
    g.fillStyle = 'rgba(16,12,14,0.5)';
    g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 8, 17, 6, sx * 0.08, 0, Math.PI * 2); g.fill();
  }
}
const FRANCO_FACE = {
  skin: '#e6b89a',
  eye: { iris: '#4a7a3a', irisLight: '#8ab86a', w: 13, h: 7, tilt: 0.03, lid: 3 },
  brow: { angry: 0.25, thick: 2.6, color: '#b8401a' },
  mouth: { mouthW: 13, smile: 6, lip: 'rgba(170,90,80,0.5)' },
};

// ALÊ (PSIKOLERA; cânone: olhos AZUIS, 25 anos): o delineado preto borrado da banda e uma sombra escura embaixo dos olhos
// (os piercings da sobrancelha, do lábio e das orelhas são peças do modelo)
function aleFace(g) {
  for (const sx of [-1, 1]) {
    g.fillStyle = 'rgba(14,10,14,0.55)';
    g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 8, 18, 6.5, sx * 0.1, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(14,10,14,0.35)'; g.lineWidth = 2; // o lápis escorrido
    g.beginPath(); g.moveTo(CX + sx * 30, EYE_Y + 12); g.lineTo(CX + sx * 28, EYE_Y + 34); g.stroke();
  }
}
const ALE_FACE = {
  skin: '#efd6c6',
  eye: { iris: '#2a6ad0', irisLight: '#8ac0ff', w: 13, h: 7, tilt: 0.02, lid: 3 },
  brow: { angry: 0.1, thick: 2.4, color: '#c87a3a' },
  mouth: { mouthW: 13, smile: 3, lip: 'rgba(150,90,90,0.5)' },
};

// CAÍTO: o delineador borrado escorrendo, o piercing da sobrancelha e do lábio, o estigma do Rancor na testa; no Ódio
// Suprimido (odio = true), os dentes afiados e o sangue cristalizado no queixo e no pescoço
const CAITO_FACE = {
  skin: '#e8cdb8',
  eye: { iris: '#2a1a14', irisLight: '#5a3a28', w: 14, h: 7, tilt: 0.08, lid: 3.4 },
  brow: { angry: 0.7, thick: 2.6, color: '#1a1214' },
  mouth: { mouthW: 13, smile: -1, lip: 'rgba(120,70,74,0.55)' },
};
function caitoFace(g, odio) {
  for (const s of [-1, 1]) { // o delineador: o contorno grosso e o borrão escorrendo
    g.strokeStyle = 'rgba(14,10,12,0.9)'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(CX + s * 32, EYE_Y, 17, 9, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(20,14,18,0.35)'; g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 8, 18, 10, 0, 0, Math.PI); g.fill();
    g.strokeStyle = 'rgba(20,14,18,0.55)'; g.lineWidth = 2; g.lineCap = 'round';
    for (const dx of [-7, 5]) { g.beginPath(); g.moveTo(CX + s * 32 + dx, EYE_Y + 10); g.lineTo(CX + s * 32 + dx + s, EYE_Y + 26 + Math.abs(dx)); g.stroke(); }
  }
  g.fillStyle = '#c8c8cc'; // os piercings: a argola na sobrancelha esquerda e no canto do lábio
  g.beginPath(); g.arc(CX + 50, EYE_Y - 22, 2.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(CX + 9, MOUTH_Y + 4, 2.2, 0, Math.PI * 2); g.fill();
  // o ESTIGMA DO RANCOR na testa: a marca vermelha em gancho
  g.strokeStyle = odio ? 'rgba(230,20,24,0.95)' : 'rgba(170,20,26,0.85)'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(CX - 12, 62); g.lineTo(CX, 48); g.lineTo(CX + 12, 62); g.moveTo(CX, 48); g.lineTo(CX, 78); g.stroke();
  if (!odio) return;
  g.fillStyle = '#f4f0e8'; // os dentes afiados
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(CX + i * 4.4 - 2.2, MOUTH_Y - 2); g.lineTo(CX + i * 4.4, MOUTH_Y + 6); g.lineTo(CX + i * 4.4 + 2.2, MOUTH_Y - 2); g.fill(); }
  g.strokeStyle = 'rgba(150,0,10,0.95)'; g.lineWidth = 3; // o sangue cristalizado escorrendo do queixo
  for (const dx of [-10, -2, 8]) { g.beginPath(); g.moveTo(CX + dx, MOUTH_Y + 6); g.lineTo(CX + dx + 1, 236 + Math.abs(dx) * 2); g.stroke(); }
  for (const s of [-1, 1]) { g.strokeStyle = 'rgba(200,10,20,0.7)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(CX + s * 32, EYE_Y + 9); g.lineTo(CX + s * 33, EYE_Y + 44); g.stroke(); } // lágrimas de sangue
}

// linhas de texto manuscrito tatuadas (rabiscos, sem letras legíveis): sempre as mesmas
function inkText(g, x0, y0, w, lines, step) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.save();
  g.strokeStyle = 'rgba(38,30,34,0.72)'; g.lineWidth = 1.5; g.lineCap = 'round';
  for (let l = 0; l < lines; l++) {
    const y = y0 + l * step;
    let x = x0 + rnd() * 5;
    while (x < x0 + w - 4) {
      const len = 6 + rnd() * 12;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < len; k += 2.2) g.lineTo(x + k, y + (rnd() - 0.5) * step * 0.55);
      g.stroke();
      x += len + 3.5;
    }
  }
  g.restore();
}

export const MATERIAL_TEXTURES = {
  // ---------------- KAISER: queimadura no lado ESQUERDO (x > 256)
  // KAISER depois do orfanato (wiki): a metade ESQUERDA do rosto queimada, sem barba e sem a sobrancelha esquerda; com
  // 50% de exposição os olhos ficaram roxos
  face_cineraria: face((g) => {
    stubble(g, 'rgba(24,18,16,0.34)', 1500, { y0: 150, y1: 226, w: 78 }); // a barba por fazer
    // a sobrancelha esquerda (x > CX) sumiu na queimadura: a pele queimada cobre o lugar dela
    g.fillStyle = '#b3745d';
    g.beginPath(); g.ellipse(CX + 22, EYE_Y - 20, 17, 7, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(92,44,32,0.7)'; g.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(CX + 12 + i * 5, EYE_Y - 20 + (i % 2) * 3, 4, 3, 0.4, 0, Math.PI * 2); g.stroke(); }
  }, {
    skin: '#c49478',
    eye: { iris: '#6a3aa8', irisLight: '#b48ae8', bags: true, tilt: 0.05 },
    brow: { angry: 5, thick: 5.5 },
    mouth: { mouthW: 14, smile: -1, smirk: 2 },
    before(g) {
      // queimadura: pele derretida e rachada do lado esquerdo (testa → olho → bochecha → pescoço)
      g.save();
      g.beginPath();
      g.moveTo(CX + 2, 0);
      g.lineTo(CX + 118, 0);
      g.bezierCurveTo(CX + 124, 40, CX + 122, 80, CX + 114, 130);
      g.bezierCurveTo(CX + 106, 200, CX + 60, 250, CX + 24, 256);
      g.bezierCurveTo(CX + 30, 200, CX + 8, 150, CX + 14, 110);
      g.bezierCurveTo(CX + 18, 80, CX - 2, 50, CX + 2, 0);
      g.closePath();
      const burn = g.createRadialGradient(CX + 34, 122, 8, CX + 34, 122, 110);
      burn.addColorStop(0, '#a4654f');
      burn.addColorStop(0.5, '#b07a62');
      burn.addColorStop(1, '#ba8a70');
      g.fillStyle = burn;
      g.fill();
      g.clip();
      queimadura(g, seeded(41), CX - 4, 0, 130, 256, { ox: CX + 34, oy: 122, raio: 74, passo: 17 });
      g.restore();
    },
  }),

  // KAISER: o casacão cinza-claro DO AVESSO (as costuras para fora), sujo de fuligem, com BURACOS queimados de borda
  // escura e a barra esfiapada
  jacket_kaiser: () => canvasTex(512, 512, (g) => {
    const rnd = seeded(175);
    g.fillStyle = '#d2d0c6'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(60,58,52,0.06)'; g.fillRect(rnd() * 512, rnd() * 512, 2, 1); }
    g.strokeStyle = 'rgba(120,116,104,0.5)'; g.lineWidth = 2; g.setLineDash([6, 4]);
    for (const x of [64, 192, 320, 448]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } // as costuras do avesso
    g.setLineDash([]);
    for (let i = 0; i < 14; i++) { // fuligem
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.save(); g.translate(rnd() * 512, rnd() * 512); g.scale(20 + rnd() * 50, 14 + rnd() * 30);
      grd.addColorStop(0, 'rgba(40,36,32,0.28)'); grd.addColorStop(1, 'rgba(40,36,32,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    }
    for (let i = 0; i < 16; i++) { // os buracos queimados
      const x = rnd() * 512, y = rnd() * 512, r = 5 + rnd() * 14;
      g.fillStyle = 'rgba(70,40,24,0.75)'; g.beginPath(); g.ellipse(x, y, r * 1.35, r, rnd() * 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#121214'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    const hem = g.createLinearGradient(0, 470, 0, 512);
    hem.addColorStop(0, 'rgba(60,52,44,0)'); hem.addColorStop(1, 'rgba(60,52,44,0.35)');
    g.fillStyle = hem; g.fillRect(0, 470, 512, 42);
  }, { wrap: true }),
  // a gola alta preta canelada (as nervuras verticais)
  turtleneck_kaiser: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#18181c'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 6) {
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, 0, 3, 256);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 3, 0, 1, 256);
    }
  }, { wrap: true }),
  // a calça preta: sarja, joelhos gastos e a fuligem embaixo
  pants_kaiser: () => canvasTex(256, 512, (g) => {
    const rnd = seeded(29);
    g.fillStyle = '#1c1c20'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(255,255,255,0.035)'; g.lineWidth = 1;
    for (let k = -512; k < 512; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); }
    const knee = g.createRadialGradient(128, 300, 0, 128, 300, 70);
    knee.addColorStop(0, 'rgba(90,90,100,0.2)'); knee.addColorStop(1, 'rgba(90,90,100,0)');
    g.fillStyle = knee; g.fillRect(0, 220, 256, 160);
    g.strokeStyle = 'rgba(70,70,80,0.6)'; g.lineWidth = 2;
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(60,50,40,${0.12 + rnd() * 0.15})`; g.beginPath(); g.ellipse(rnd() * 256, 340 + rnd() * 170, 4 + rnd() * 12, 3 + rnd() * 7, rnd() * 3, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true }),
  // a pele QUEIMADA do braço esquerdo (as mesmas placas e rachaduras do rosto)
  skin_burn_kaiser: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#b07a62'; g.fillRect(0, 0, 256, 256);
    queimadura(g, seeded(66), 0, 0, 256, 256, { ox: 60, oy: 90, raio: 90, passo: 24 });
  }, { wrap: true }),

  // ---------------- ARTHUR: heterocromia (direito castanho, esquerdo verde), cicatriz diagonal
  face_abutre: face((g) => {
    // cicatriz diagonal da testa, cruzando o olho direito e o nariz
    g.strokeStyle = '#7a3c34'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX - 60, 60); g.lineTo(CX + 8, 162); g.stroke();
    g.strokeStyle = 'rgba(240,190,170,0.6)'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(CX - 58, 62); g.lineTo(CX + 9, 160); g.stroke();
    // mais dois rasgos de garra, paralelos e menores (testa e bochecha), avermelhados como na arte
    for (const [x0, y0, x1, y1] of [[CX - 28, 50, CX + 6, 98], [CX + 2, 132, CX + 30, 176]]) {
      g.strokeStyle = '#8a2e2a'; g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = 'rgba(240,170,150,0.5)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0 + 1, y0 + 1); g.lineTo(x1, y1 - 1); g.stroke();
    }
    // rugas de expressão
    g.strokeStyle = 'rgba(80,40,30,0.35)'; g.lineWidth = 1.2;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 50, 112); g.lineTo(CX + s * 58, 118); g.stroke(); }
    g.beginPath(); g.moveTo(CX - 20, 80); g.lineTo(CX + 20, 80); g.stroke();
  }, {
    skin: '#c09a80',
    eye: { iris: '#4a3020', irisL: '#3f8a5a', irisLight: '#7ab88a', tilt: 0.02, bags: true },
    brow: { angry: 3, thick: 5, color: '#4a3a30' },
    mouth: { mouthW: 13, smile: -1 },
    after: (g) => beardPaint(g, '#b8b2aa', { mustache: '#4a3626' }),
  }),

  hand_abutre: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#c09a80';
    g.fillRect(0, 0, 128, 128);
    // tatuagem tribal/escrita no dorso da mão
    g.strokeStyle = '#1a1210'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(44, 30); g.bezierCurveTo(64, 50, 54, 80, 70, 100); g.moveTo(64, 40); g.lineTo(84, 60); g.moveTo(56, 70); g.lineTo(36, 86); g.stroke();
  }),

  // ---------------- ERIN: olhos verdes com olheiras sutis, sardas, sorriso solto
  // DARA: olhos escuros com sombra e delineado (a maquiagem simples da arte)
  // MORATO: a calça CAMUFLADA (arte conceitual: manchas oliva, marrom e preto)
  camo_morato: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#5a5c48'; g.fillRect(0, 0, 256, 256);
    const cols = ['#3a3c2c', '#6e6a50', '#2a2620', '#4a4232'];
    for (let i = 0; i < 46; i++) {
      g.fillStyle = cols[i % cols.length];
      g.beginPath();
      const x = localRandom() * 256, y = localRandom() * 256, r = 10 + localRandom() * 22;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const rr = r * (0.6 + localRandom() * 0.6); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); }
      g.closePath(); g.fill();
    }
  }, { wrap: true }),
  // MORATO: olhar cansado (olheiras), a barba por fazer
  face_morato: face((g) => {
    g.fillStyle = 'rgba(20,12,8,0.35)';
    for (let i = 0; i < 260; i++) { const a = localRandom() * Math.PI; const r = 60 + localRandom() * 14; g.fillRect(CX + Math.cos(a) * r * 0.9, 150 + Math.sin(a) * r * 1.05, 1.6, 1.6); }
  }, {
    skin: '#5a3a28',
    eye: { iris: '#2a1a10', irisLight: '#4a3020', tilt: 0, lashes: false, bags: true },
    brow: { angry: 1, thick: 4, color: '#120c08' },
    mouth: { mouthW: 13, smile: 0, lip: 'rgba(60,30,24,0.5)' },
  }),
  // CHICO: as ESPIRAIS VERMELHAS nas bochechas, o piercing na sobrancelha e o cavanhaque por fazer
  face_chico: face((g) => {
    g.strokeStyle = 'rgba(200,40,40,0.85)'; g.lineWidth = 2.2;
    for (const s of [-1, 1]) {
      g.beginPath();
      for (let t = 0; t < 1; t += 0.02) { const a = t * Math.PI * 5; const r = 2 + t * 13; const x = CX + s * 58 + Math.cos(a) * r, y = 150 + Math.sin(a) * r; if (t === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = '#c8c8d0'; g.beginPath(); g.arc(CX + 46, EYE_Y - 22, 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(70,44,24,0.35)';
    for (let i = 0; i < 120; i++) g.fillRect(CX - 30 + localRandom() * 60, 190 + localRandom() * 40, 1.5, 1.5);
  }, {
    skin: '#eac6ac',
    eye: { iris: '#5a3a20', irisLight: '#8a6040', tilt: 0, lashes: false, bags: true },
    brow: { angry: 0, thick: 3.5, color: '#4a2c18' },
    mouth: { mouthW: 13, smile: 5, lip: 'rgba(170,90,80,0.4)' },
  }),
  // a manga da The Pression: listras AMARELAS e PRETAS
  sleeve_chico: () => canvasTex(128, 128, (g) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1a1a1e' : '#e0b828'; g.fillRect(0, i * 16, 128, 16); }
  }, { wrap: true }),
  // DARA (o Cartão dela na wiki): olhos escuros de olheira leve, sobrancelha cheia, a pintinha embaixo do canto do olho
  // ESQUERDO dela (x > CX) e a boca séria, de lábio rosado
  face_dara: face((g) => {
    for (const s of [-1, 1]) {
      g.strokeStyle = 'rgba(150,86,78,0.38)'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.arc(CX + s * 32, EYE_Y + 3, 17, 0.5, Math.PI - 0.5); g.stroke();
    }
    g.fillStyle = '#4a2620';
    g.beginPath(); g.arc(CX + 53, EYE_Y + 13, 2.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(CX + 47, EYE_Y + 19, 1.5, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#efcdb6',
    eye: { iris: '#2c2a2c', irisLight: '#6c7074', w: 18, h: 12, lid: 4, tilt: 0.03, lashes: true },
    brow: { angry: 0.4, thick: 5, color: '#4e2a1c' },
    mouth: { mouthW: 13, smile: -0.05, lip: 'rgba(190,96,92,0.55)' },
  }),
  // ---------------- AS TRÊS ESPIÃS (as miniaturas e a arte do trio): a Clarissa de olhos azuis e meio sorriso, a Alexia de sobrancelha
  // grossa e sorriso torto, a Samantha de olhos verde-acinzentados; na Calamidade a Clarissa não sorri mais
  face_clarissa: face((g) => {
    for (const s of [-1, 1]) { g.fillStyle = 'rgba(226,120,104,0.16)'; g.beginPath(); g.ellipse(CX + s * 44, EYE_Y + 28, 15, 9, 0, 0, Math.PI * 2); g.fill(); } // corada
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(CX + 1, MOUTH_Y + 5, 4, 1.2, 0, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#efc9b2',
    eye: { iris: '#2f6a9a', irisLight: '#86bfe2', w: 15, h: 8.4, tilt: 0.09, lid: 3.6, lashes: true },
    brow: { angry: -1.4, thick: 3.6, arch: 3.4, len: 23, color: '#8a5f36' },
    mouth: { mouthW: 14, smile: 5, smirk: 2.6, lip: 'rgba(172,80,74,0.62)', lipLine: '#6a2c2a' },
  }),
  face_alexia: face((g) => {
    g.strokeStyle = 'rgba(86,44,32,0.26)'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 57, NOSE_Y - 6); g.quadraticCurveTo(CX + s * 46, NOSE_Y + 10, CX + s * 36, NOSE_Y + 15); g.stroke(); } // maçãs altas
    g.beginPath(); g.moveTo(CX + 17, MOUTH_Y - 7); g.quadraticCurveTo(CX + 22, MOUTH_Y - 3, CX + 20, MOUTH_Y + 2); g.stroke(); // o canto que sobe
  }, {
    skin: '#c08f70',
    eye: { iris: '#4a2016', irisLight: '#93502e', w: 15, h: 7.4, tilt: 0.12, lid: 4, lashes: true },
    brow: { angry: 3, thick: 5.4, arch: 3.6, len: 24, color: '#1c1413' },
    mouth: { mouthW: 14.5, smile: 3, smirk: 5, lip: 'rgba(116,44,42,0.72)', lipLine: '#401a1a' },
  }),
  face_samantha: face((g) => {
    for (const s of [-1, 1]) { g.fillStyle = 'rgba(214,112,92,0.12)'; g.beginPath(); g.ellipse(CX + s * 44, EYE_Y + 28, 14, 8, 0, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(120,64,48,0.2)'; g.lineWidth = 1.5; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 21, NOSE_Y + 6); g.quadraticCurveTo(CX + s * 25, NOSE_Y + 14, CX + s * 22, NOSE_Y + 20); g.stroke(); }
  }, {
    skin: '#efc8b0',
    eye: { iris: '#557a66', irisLight: '#a6c4ae', w: 15, h: 7.6, tilt: 0.05, lid: 3.4, lashes: true },
    brow: { angry: 0.6, thick: 3.8, arch: 2.6, len: 23, color: '#8a4426' },
    mouth: { mouthW: 13.5, smile: 3.6, lip: 'rgba(148,72,58,0.6)', lipLine: '#5c2a22' },
  }),
  face_clarissa_calamidade: face((g) => {
    g.strokeStyle = 'rgba(80,44,44,0.36)'; g.lineWidth = 1.8; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 19, EYE_Y + 13); g.quadraticCurveTo(CX + s * 32, EYE_Y + 21, CX + s * 47, EYE_Y + 12); g.stroke(); } // noites sem dormir
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 4, EYE_Y - 21); g.lineTo(CX + s * 5, EYE_Y - 30); g.stroke(); } // a testa franzida
    g.strokeStyle = 'rgba(150,72,64,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(CX - 47, NOSE_Y + 2); g.lineTo(CX - 38, NOSE_Y + 12); g.stroke();
  }, {
    skin: '#ecc4ac',
    eye: { iris: '#2c5f8c', irisLight: '#78aed4', w: 15, h: 6.6, tilt: 0.12, lid: 4.2, lashes: true },
    brow: { angry: 7, thick: 4, arch: 1.6, len: 23, color: '#7a5330' },
    mouth: { mouthW: 13.5, smile: -3.2, lip: 'rgba(150,72,68,0.5)', lipLine: '#5a2626' },
  }),
  face_erin: face((g) => {
    // sardas no nariz e nas bochechas
    g.fillStyle = 'rgba(170,90,50,0.45)';
    for (let i = 0; i < 70; i++) {
      const s = localRandom() < 0.5 ? -1 : 1;
      const x = CX + s * (8 + localRandom() * 50), y = 132 + localRandom() * 30;
      g.beginPath(); g.arc(x, y, 1 + localRandom() * 1.2, 0, Math.PI * 2); g.fill();
    }
  }, {
    skin: '#eac2a8',
    eye: { iris: '#3a8a4a', irisLight: '#7ad08a', bags: true, tilt: -0.02, lashes: true },
    brow: { angry: -2, thick: 3.5, color: '#a04a20' },
    mouth: { mouthW: 13, smile: 4, lip: 'rgba(190,90,90,0.45)' },
  }),

  // ---------------- AGUIAR (arte de Natal Macabro, sem a máscara): pele bronzeada, olhos escuros de pálpebra pesada,
  // sobrancelhas grossas, a sombra da barba feita, meio sorriso de quem sabe mais do que diz e a cicatriz no queixo
  face_aguiar: face((g) => {
    stubble(g, 'rgba(25,18,14,0.2)', 1500, { y0: 140, y1: 222, w: 78 });
    g.strokeStyle = '#8a5a4a'; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX - 22, 198); g.lineTo(CX - 13, 211); g.stroke(); // a cicatriz no queixo
    g.strokeStyle = 'rgba(240,200,180,0.45)'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(CX - 21, 198); g.lineTo(CX - 12, 210); g.stroke();
  }, {
    skin: '#a06a46',
    before(g) {
      for (const s of [-1, 1]) {
        // olheiras e a sombra funda sob a sobrancelha (o olhar pesado)
        const grd = g.createRadialGradient(CX + s * 33, EYE_Y + 10, 2, CX + s * 33, EYE_Y + 10, 20);
        grd.addColorStop(0, 'rgba(70,35,25,0.32)'); grd.addColorStop(1, 'rgba(70,35,25,0)');
        g.fillStyle = grd; g.beginPath(); g.ellipse(CX + s * 33, EYE_Y + 10, 21, 9, 0, 0, Math.PI * 2); g.fill();
        const br = g.createRadialGradient(CX + s * 33, EYE_Y - 9, 2, CX + s * 33, EYE_Y - 9, 20);
        br.addColorStop(0, 'rgba(60,30,20,0.28)'); br.addColorStop(1, 'rgba(60,30,20,0)');
        g.fillStyle = br; g.beginPath(); g.ellipse(CX + s * 33, EYE_Y - 9, 22, 8, 0, 0, Math.PI * 2); g.fill();
        // maçãs e o sulco do nariz até a boca
        g.strokeStyle = 'rgba(90,45,30,0.25)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(CX + s * 14, 148); g.quadraticCurveTo(CX + s * 22, 162, CX + s * 20, MOUTH_Y + 4); g.stroke();
        g.fillStyle = 'rgba(90,45,30,0.18)';
        g.beginPath(); g.ellipse(CX + s * 9, 140, 3.5, 16, s * 0.08, 0, Math.PI * 2); g.fill();
      }
    },
    after(g) {
      // a pálpebra de cima pesada (meio fechada) e o canto da boca puxado de um lado (o meio sorriso)
      g.fillStyle = 'rgba(120,70,45,0.85)';
      for (const s of [-1, 1]) {
        g.beginPath(); g.ellipse(CX + s * 32, EYE_Y - 4, 15, 4.5, s * 0.06, Math.PI, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(30,15,10,0.7)'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(CX + s * 18, EYE_Y - 3); g.quadraticCurveTo(CX + s * 32, EYE_Y - 9, CX + s * 46, EYE_Y - 2); g.stroke();
      }
      g.strokeStyle = 'rgba(60,25,20,0.7)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(CX + 12, MOUTH_Y); g.quadraticCurveTo(CX + 17, MOUTH_Y - 3, CX + 20, MOUTH_Y - 5); g.stroke();
    },
    eye: { iris: '#2f4a38', irisLight: '#5f8468', tilt: 0.06 },
    brow: { angry: 4, thick: 7, color: '#0e0b0c' },
    mouth: { mouthW: 13, smile: 0 },
  }),
  // a camiseta creme justa: malha, manchas de sujeira e de sangue seco (respingos) e a gola mais escura. A frente é o meio
  // (u = 0,5); o pescoço é a parte de baixo da textura
  shirt_aguiar: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#ddd6c6'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) { g.fillStyle = localRandom() < 0.5 ? 'rgba(255,255,245,0.06)' : 'rgba(90,70,50,0.06)'; g.fillRect(localRandom() * 512, localRandom() * 256, 2, 1); }
    const side = g.createLinearGradient(0, 0, 512, 0);
    side.addColorStop(0, 'rgba(90,70,50,0.22)'); side.addColorStop(0.3, 'rgba(90,70,50,0)'); side.addColorStop(0.7, 'rgba(90,70,50,0)'); side.addColorStop(1, 'rgba(90,70,50,0.22)');
    g.fillStyle = side; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 18; i++) { // sujeira
      g.fillStyle = `rgba(110,90,60,${0.06 + localRandom() * 0.08})`;
      g.beginPath(); g.ellipse(localRandom() * 512, localRandom() * 256, 8 + localRandom() * 18, 5 + localRandom() * 10, localRandom(), 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 26; i++) { // respingos de sangue seco no peito e na barriga (frente)
      const x = 200 + localRandom() * 112, y = 40 + localRandom() * 170;
      g.fillStyle = `rgba(110,20,18,${0.35 + localRandom() * 0.35})`;
      g.beginPath(); g.arc(x, y, 1 + localRandom() * 3.5, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#c4bba8'; g.fillRect(0, 244, 512, 12); // a gola
  }, { wrap: true }),
  // o colete vermelho (a jaqueta sem mangas): tecido gasto, as costuras mais escuras e manchas de sangue
  vest_aguiar: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#9a2420'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 3000; i++) { g.fillStyle = localRandom() < 0.5 ? 'rgba(255,180,160,0.05)' : 'rgba(40,0,0,0.08)'; g.fillRect(localRandom() * 512, localRandom() * 256, 2, 1); }
    for (let i = 0; i < 14; i++) { // o desbotado e o gasto
      g.fillStyle = `rgba(190,90,70,${0.06 + localRandom() * 0.08})`;
      g.beginPath(); g.ellipse(localRandom() * 512, localRandom() * 256, 16 + localRandom() * 30, 8 + localRandom() * 16, localRandom(), 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(50,8,6,0.55)'; g.lineWidth = 2; g.setLineDash([5, 3]);
    for (const x of [128, 384, 60, 452]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    g.setLineDash([]);
    for (let i = 0; i < 10; i++) { // manchas de sangue escuro
      g.fillStyle = `rgba(50,4,4,${0.25 + localRandom() * 0.25})`;
      g.beginPath(); g.ellipse(localRandom() * 512, localRandom() * 256, 4 + localRandom() * 10, 3 + localRandom() * 7, localRandom(), 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),
  // o jeans cinza-esverdeado escuro: a sarja, o desbotado nas coxas, as costuras laterais e os vincos atrás do joelho
  jeans_aguiar: () => canvasTex(256, 512, (g) => {
    g.fillStyle = '#3e4840'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(255,255,255,0.04)'; g.lineWidth = 1;
    for (let k = -512; k < 512; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); }
    const fade = g.createLinearGradient(0, 0, 256, 0);
    fade.addColorStop(0.3, 'rgba(160,175,160,0)'); fade.addColorStop(0.5, 'rgba(160,175,160,0.16)'); fade.addColorStop(0.7, 'rgba(160,175,160,0)');
    g.fillStyle = fade; g.fillRect(0, 60, 256, 220);
    g.strokeStyle = 'rgba(200,170,110,0.35)'; g.setLineDash([4, 3]);
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    g.setLineDash([]);
    g.strokeStyle = 'rgba(15,20,15,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const y = 250 + i * 9; g.beginPath(); g.moveTo(200, y); g.quadraticCurveTo(225, y + 4, 250, y); g.stroke(); } // vincos
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(120,110,90,0.06)'; g.fillRect(localRandom() * 256, localRandom() * 512, 3, 2); }
  }, { wrap: true }),
  // braços com várias cicatrizes
  arms_aguiar: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#9a6644'; g.fillRect(0, 0, 256, 256);
    g.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const x = localRandom() * 256, y = localRandom() * 256, a = localRandom() * Math.PI, l = 10 + localRandom() * 26;
      g.strokeStyle = 'rgba(150,80,70,0.7)'; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      g.strokeStyle = 'rgba(245,205,185,0.6)'; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + Math.cos(a) * l + 1, y + Math.sin(a) * l); g.stroke();
    }
    g.fillStyle = 'rgba(30,20,15,0.12)';
    for (let i = 0; i < 400; i++) g.fillRect(localRandom() * 256, localRandom() * 256, 1, 2); // pelos
  }, { wrap: true }),
  // máscara do Mutilador Noturno: branca e suja, com a MÃO VERMELHA aberta sobre o rosto
  // (UV da frente da cabeça: olhos em x = 0,5 ± 0,126 e y ≈ 0,52; boca y ≈ 0,74)
  mask_mutilador: () => canvasTex(512, 512, (g) => {
    const w = 512, h = 512;
    g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,110,90,0.18)';
    for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(localRandom() * w, localRandom() * h, 1 + localRandom() * 5, 0, Math.PI * 2); g.fill(); }
    // mão vermelha: palma no nariz/boca, dedos subindo pela testa (abertos), polegar na bochecha
    g.fillStyle = '#b8141a';
    g.beginPath(); g.ellipse(w * 0.5, h * 0.66, w * 0.13, h * 0.12, 0, 0, Math.PI * 2); g.fill();
    const finger = (x0, y0, x1, y1, r) => {
      g.lineWidth = r * 2; g.strokeStyle = '#b8141a'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    };
    finger(w * 0.41, h * 0.62, w * 0.39, h * 0.12, 9);
    finger(w * 0.47, h * 0.6, w * 0.465, h * 0.08, 9);
    finger(w * 0.53, h * 0.6, w * 0.535, h * 0.08, 9);
    finger(w * 0.59, h * 0.62, w * 0.61, h * 0.12, 9);
    finger(w * 0.38, h * 0.7, w * 0.24, h * 0.62, 17); // polegar
    // escorridos de tinta
    g.strokeStyle = 'rgba(160,15,20,0.85)';
    for (let i = 0; i < 9; i++) {
      const x = w * (0.4 + localRandom() * 0.2);
      g.lineWidth = 3 + localRandom() * 4;
      g.beginPath(); g.moveTo(x, h * 0.72); g.lineTo(x + (localRandom() - 0.5) * 6, h * (0.8 + localRandom() * 0.12)); g.stroke();
    }
    // olhos: buracos pretos inclinados
    g.fillStyle = '#060606';
    for (const s of [-1, 1]) {
      g.save(); g.translate(w * (0.5 + s * 0.126), h * 0.52); g.rotate(s * 0.15);
      g.beginPath(); g.ellipse(0, 0, w * 0.06, h * 0.028, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    // fileiras de furinhos na boca
    for (let r = 0; r < 2; r++) for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(w * (0.5 + i * 0.028), h * (0.76 + r * 0.035), 4, 0, Math.PI * 2); g.fill(); }
    // rachaduras
    g.strokeStyle = 'rgba(40,30,25,0.6)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(w * 0.7, h * 0.3); g.lineTo(w * 0.74, h * 0.4); g.lineTo(w * 0.71, h * 0.46); g.stroke();
  }),

  // ---------------- LABIRINTO: pele pálida coberta de cicatrizes geométricas (escarificação em labirinto)
  skin_labirinto: () => canvasTex(512, 512, (g) => {
    // pele pálida ACINZENTADA (as artes) com as cicatrizes finas e escuras do labirinto e o relevo claro ao lado
    g.fillStyle = '#a99f95'; g.fillRect(0, 0, 512, 512);
    mazeLines(g, 0, 0, 512, 512, 18, 'rgba(82,66,60,0.62)', 1.6);
    mazeLines(g, 2, 2, 512, 512, 18, 'rgba(250,244,236,0.45)', 0.8); // brilho da cicatriz
  }, { wrap: true }),
  face_labirinto: face((g) => {
    // cabeça raspada: o labirinto sobe pela testa e pelo crânio, contornando os olhos
    g.save();
    g.beginPath(); g.rect(0, 0, W, HT); g.ellipse(CX - 32, EYE_Y, 26, 16, 0, 0, Math.PI * 2); g.ellipse(CX + 32, EYE_Y, 26, 16, 0, 0, Math.PI * 2); g.ellipse(CX, 175, 30, 18, 0, 0, Math.PI * 2);
    g.clip('evenodd');
    mazeLines(g, 0, 0, W, HT, 15, 'rgba(82,66,60,0.6)', 1.5);
    g.restore();
  }, {
    skin: '#a99f95',
    eye: { iris: '#8a9098', irisLight: '#c0c8d0', tilt: 0, bags: true },
    brow: { angry: 0, thick: 2, color: '#b8a89a' },
    mouth: { mouthW: 12, smile: -1, lip: 'rgba(160,110,110,0.35)' },
  }),
  // retalhos de tecido desenhados com labirintos (saia por baixo da túnica)
  patch_skirt: () => canvasTex(256, 256, (g) => {
    const cols = ['#8a5a44', '#a07a5a', '#6a3a30', '#b08a6a'];
    for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) {
      g.fillStyle = cols[(x / 32 + y / 32 * 3) % cols.length];
      g.fillRect(x + 1, y + 1, 30, 30);
      mazeLines(g, x + 4, y + 4, 24, 24, 8, 'rgba(40,20,16,0.6)', 1);
    }
    g.fillStyle = 'rgba(120,10,10,0.35)';
    for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(localRandom() * 256, 200 + localRandom() * 56, 6 + localRandom() * 10, 0, Math.PI * 2); g.fill(); } // sangue na barra
  }, { wrap: true }),
  feet_labirinto: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#d8c6b8'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(110,20,16,0.6)';
    for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(localRandom() * 128, 60 + localRandom() * 68, 3 + localRandom() * 8, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true }),
  // elmo de ferro arranhado com o SORRISO enorme (u 0,5 = frente; boca em y ≈ 0,62–0,8)
  helmet_labirinto: () => canvasTex(512, 512, (g) => {
    const w = 512, h = 512;
    g.fillStyle = '#7a7470'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,36,34,0.45)'; g.lineWidth = 1;
    for (let i = 0; i < 160; i++) { const x = localRandom() * w, y = localRandom() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 40, y + (localRandom() - 0.5) * 10); g.stroke(); }
    g.fillStyle = 'rgba(120,60,30,0.35)';
    for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(localRandom() * w, localRandom() * h, 4 + localRandom() * 14, 0, Math.PI * 2); g.fill(); } // ferrugem
    // rebites
    g.fillStyle = '#4a4440';
    for (let x = 0; x < w; x += 24) { g.beginPath(); g.arc(x, h * 0.18, 4, 0, Math.PI * 2); g.fill(); }
    // lábios carnudos
    const cx = w * 0.5, cy = h * 0.68, mw = w * 0.22, mh = h * 0.15;
    g.fillStyle = '#b8484a';
    g.beginPath(); g.ellipse(cx, cy, mw, mh, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a0e10';
    g.beginPath(); g.ellipse(cx, cy, mw * 0.86, mh * 0.72, 0, 0, Math.PI * 2); g.fill();
    // dentes enormes (fileira de cima e de baixo)
    g.fillStyle = '#efe6d4'; g.strokeStyle = '#8a7a66'; g.lineWidth = 2;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = cx - mw * 0.8 + (i / (n - 1)) * mw * 1.6;
      const tw = (mw * 1.6) / n;
      const curve = Math.cos(((i / (n - 1)) - 0.5) * Math.PI) * mh * 0.12;
      g.fillRect(x - tw / 2, cy - mh * 0.62 - curve * 0.5, tw - 2, mh * 0.55); g.strokeRect(x - tw / 2, cy - mh * 0.62 - curve * 0.5, tw - 2, mh * 0.55);
      g.fillRect(x - tw / 2, cy + mh * 0.08 + curve * 0.3, tw - 2, mh * 0.5); g.strokeRect(x - tw / 2, cy + mh * 0.08 + curve * 0.3, tw - 2, mh * 0.5);
    }
    g.fillStyle = 'rgba(170,40,44,0.75)'; // gengiva
    g.fillRect(cx - mw * 0.8, cy - mh * 0.7, mw * 1.6, mh * 0.1);
    // duas faixas de metal rebitadas emoldurando o sorriso (dão a volta no elmo)
    for (const y of [cy - mh * 1.08, cy + mh * 0.9]) {
      g.fillStyle = '#4e4a48'; g.fillRect(0, y, w, h * 0.045);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, w, 3);
      g.fillStyle = '#7a3a20';
      for (let x = 12; x < w; x += 40) { g.beginPath(); g.arc(x, y + h * 0.022, 4, 0, Math.PI * 2); g.fill(); }
    }
  }),
  paper_maze: () => canvasTex(128, 256, (g) => {
    g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, 128, 256);
    mazeLines(g, 8, 8, 112, 240, 12, 'rgba(30,24,20,0.7)', 1.4);
  }, { wrap: true }),

  // ---------------- JOUI: cordas trançadas (listras diagonais = fios torcidos)
  rope_twist_red: () => canvasTex(64, 64, (g) => {
    g.fillStyle = '#8a1018'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#3a0608'; g.lineWidth = 5;
    for (let x = -64; x < 128; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 40, 64); g.stroke(); }
    g.strokeStyle = 'rgba(255,120,120,0.35)'; g.lineWidth = 1.5;
    for (let x = -64; x < 128; x += 12) { g.beginPath(); g.moveTo(x + 4, 0); g.lineTo(x + 44, 64); g.stroke(); }
  }, { wrap: true, repeat: [12, 1] }),
  rope_twist_cream: () => canvasTex(64, 64, (g) => {
    g.fillStyle = '#c8b08a'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#7a6448'; g.lineWidth = 4;
    for (let x = -64; x < 128; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 40, 64); g.stroke(); }
  }, { wrap: true, repeat: [6, 1] }),

  // ---------------- KAISER: pesponto do acolchoado na jaqueta e canelado na gola alta
  jacket: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#d6d4cc'; g.fillRect(0, 0, 256, 256);
    // faixas acolchoadas: costura horizontal + leve sombra embaixo de cada gomo
    for (let y = 0; y < 256; y += 64) {
      const grd = g.createLinearGradient(0, y, 0, y + 64);
      grd.addColorStop(0, 'rgba(255,255,255,0.06)'); grd.addColorStop(0.85, 'rgba(0,0,0,0.03)'); grd.addColorStop(1, 'rgba(0,0,0,0.08)');
      g.fillStyle = grd; g.fillRect(0, y, 256, 64);
      g.strokeStyle = 'rgba(90,88,82,0.3)'; g.lineWidth = 1; g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(0, y + 63); g.lineTo(256, y + 63); g.stroke();
    }
    g.setLineDash([]);
  }, { wrap: true, repeat: [1, 1] }),
  turtleneck: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#141416'; g.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 6) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, 0, 3, 128); }
  }, { wrap: true, repeat: [6, 2] }),

  // ---------------- XANDE: olhos azuis, rosto jovem; camiseta amarela com 3 triângulos e "oculto"
  face_xande: face((g) => {
    // rosto jovem e limpo (a arte não tem barba): o arranhão de skate bem de leve na maçã do rosto
    g.strokeStyle = 'rgba(170,90,80,0.35)'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(CX + 52, 150); g.lineTo(CX + 63, 157); g.stroke();
    g.beginPath(); g.moveTo(CX + 50, 154); g.lineTo(CX + 58, 160); g.stroke();
  }, {
    skin: '#e8c0a4',
    before(g) {
      // volumes suaves: sombra embaixo dos olhos (cansado, ouve música a noite inteira), o dorso do nariz e o queixo
      for (const s of [-1, 1]) {
        const grd = g.createRadialGradient(CX + s * 33, EYE_Y + 11, 2, CX + s * 33, EYE_Y + 11, 20);
        grd.addColorStop(0, 'rgba(150,95,85,0.22)'); grd.addColorStop(1, 'rgba(150,95,85,0)');
        g.fillStyle = grd; g.beginPath(); g.ellipse(CX + s * 33, EYE_Y + 11, 20, 9, 0, 0, Math.PI * 2); g.fill();
        // as maçãs do rosto um pouco mais quentes
        const ck = g.createRadialGradient(CX + s * 52, 150, 2, CX + s * 52, 150, 26);
        ck.addColorStop(0, 'rgba(220,120,105,0.16)'); ck.addColorStop(1, 'rgba(220,120,105,0)');
        g.fillStyle = ck; g.beginPath(); g.arc(CX + s * 52, 150, 26, 0, Math.PI * 2); g.fill();
        // a lateral do nariz
        g.fillStyle = 'rgba(160,100,85,0.16)';
        g.beginPath(); g.ellipse(CX + s * 9, 140, 3.5, 16, s * 0.08, 0, Math.PI * 2); g.fill();
      }
      const ch = g.createRadialGradient(CX, 205, 4, CX, 205, 30);
      ch.addColorStop(0, 'rgba(160,100,85,0.14)'); ch.addColorStop(1, 'rgba(160,100,85,0)');
      g.fillStyle = ch; g.beginPath(); g.arc(CX, 205, 30, 0, Math.PI * 2); g.fill();
    },
    after(g) {
      // a dobra da pálpebra de cima (olhar meio sonolento, sereno) e o contorno dos lábios mais rosado
      g.strokeStyle = 'rgba(120,70,55,0.55)'; g.lineWidth = 1.5;
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(CX + s * 20, EYE_Y - 9); g.quadraticCurveTo(CX + s * 33, EYE_Y - 15, CX + s * 46, EYE_Y - 8); g.stroke();
      }
      g.fillStyle = 'rgba(190,105,95,0.35)';
      g.beginPath(); g.ellipse(CX, MOUTH_Y + 5, 12, 3.6, 0, 0, Math.PI * 2); g.fill();
    },
    eye: { iris: '#3a78c4', irisLight: '#86c0f4', tilt: -0.03, lashes: true, w: 14, h: 6.5 },
    brow: { angry: 0, thick: 3.2, color: '#6a4a26' },
    mouth: { mouthW: 13, smile: 0 },
  }),
  // camiseta amarela-mostarda: o tecido (trama e as dobras dos lados mais escuras), a gola canelada e a estampa preta
  // dos 3 triângulos em pirâmide com "oculto" embaixo. A frente é o meio (u = 0,5); o pescoço é a parte de BAIXO da
  // textura (o tubo do tronco vai do quadril ao pescoço): a estampa é desenhada de cabeça para baixo
  shirt_xande: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#d9ac22'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) { // trama
      g.fillStyle = localRandom() < 0.5 ? 'rgba(255,240,170,0.06)' : 'rgba(90,60,0,0.07)';
      g.fillRect(localRandom() * 512, localRandom() * 256, 2, 1);
    }
    // dobras: lados (u ≈ 0 e 1, as costas e as laterais) mais escuros, e vincos verticais suaves
    const side = g.createLinearGradient(0, 0, 512, 0);
    side.addColorStop(0, 'rgba(110,70,0,0.25)'); side.addColorStop(0.25, 'rgba(110,70,0,0.0)');
    side.addColorStop(0.75, 'rgba(110,70,0,0.0)'); side.addColorStop(1, 'rgba(110,70,0,0.25)');
    g.fillStyle = side; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(120,80,0,0.12)'; g.lineWidth = 3;
    for (const x of [150, 200, 318, 362]) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 8, 128, x - 4, 256); g.stroke(); }
    // a gola canelada (em cima do tronco = embaixo da textura) e a barra (em cima da textura)
    g.fillStyle = '#c49a1c'; g.fillRect(0, 244, 512, 12);
    g.strokeStyle = 'rgba(80,50,0,0.35)'; g.lineWidth = 1;
    for (let x = 0; x < 512; x += 4) { g.beginPath(); g.moveTo(x, 244); g.lineTo(x, 256); g.stroke(); }
    g.fillStyle = 'rgba(110,70,0,0.3)'; g.fillRect(0, 0, 512, 5);
    // a estampa (de cabeça para baixo na textura → direita no peito: o pescoço é a parte de baixo da textura)
    g.save();
    g.translate(256, 128); g.scale(1, -1); g.translate(-256, -128);
    g.translate(0, -58); // sobe a estampa para o peito (o cinto e as tiras cobrem a barriga)
    const tri = (x, y, sz, hollow) => {
      g.beginPath(); g.moveTo(x, y - sz); g.lineTo(x + sz * 0.95, y + sz * 0.65); g.lineTo(x - sz * 0.95, y + sz * 0.65); g.closePath();
      g.fillStyle = '#141210'; g.fill();
      if (hollow) { g.beginPath(); g.moveTo(x, y - sz * 0.45); g.lineTo(x + sz * 0.45, y + sz * 0.33); g.lineTo(x - sz * 0.45, y + sz * 0.33); g.closePath(); g.fillStyle = '#d9ac22'; g.fill(); }
    };
    tri(256, 96, 26, true); tri(228, 140, 22, true); tri(284, 140, 22, true);
    // o "oculto" à mão embaixo dos triângulos (o X das tiras de couro já cruza por cima, como na arte)
    g.fillStyle = '#141210'; g.font = 'italic bold 32px Georgia, serif'; g.textAlign = 'center';
    g.fillText('oculto', 256, 192);
    // a tinta da estampa gasta (falhas claras)
    for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(217,172,34,0.55)'; g.fillRect(196 + localRandom() * 120, 66 + localRandom() * 140, 2, 2); }
    g.restore();
  }, { wrap: true }),
  // as mangas cinza largas da camiseta: malha com a barra dobrada mais escura
  sleeve_xande: () => canvasTex(128, 256, (g) => {
    g.fillStyle = '#6e7066'; g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = localRandom() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; g.fillRect(localRandom() * 128, localRandom() * 256, 2, 1); }
    g.fillStyle = 'rgba(30,32,28,0.35)'; g.fillRect(0, 238, 128, 18); // a barra (embaixo da manga)
    g.strokeStyle = 'rgba(20,20,18,0.45)'; g.lineWidth = 1; g.setLineDash([3, 3]);
    g.beginPath(); g.moveTo(0, 236); g.lineTo(128, 236); g.stroke(); g.setLineDash([]);
  }, { wrap: true }),
  // a bermuda preta: sarja (diagonais finas), a costura lateral e um pesponto
  shorts_xande: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#18181b'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(255,255,255,0.035)'; g.lineWidth = 1;
    for (let k = -256; k < 256; k += 4) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.setLineDash([4, 3]);
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    g.setLineDash([]);
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(120,110,100,0.06)'; g.fillRect(localRandom() * 256, localRandom() * 256, 3, 2); } // poeira de skate
  }, { wrap: true }),
  // a balaclava cinza-esverdeada embolada: malha canelada com os triângulos brancos (wiki)
  gaiter_xande: () => canvasTex(256, 128, (g) => {
    g.fillStyle = '#5f6656'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 2;
    for (let x = 0; x < 256; x += 5) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
    g.fillStyle = 'rgba(235,235,225,0.75)';
    for (let k = 0; k < 7; k++) { const x = 18 + k * 36, y = 40 + (k % 2) * 40; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 7, y + 5); g.lineTo(x - 7, y + 5); g.closePath(); g.fill(); }
  }, { wrap: true, repeat: [3, 1] }),
  // pernas: a pele clara com os arranhões das quedas de skate e as marcas de mordida de cachorro nas canelas (wiki)
  legs_xande: () => canvasTex(256, 512, (g) => {
    g.fillStyle = '#e6bea2'; g.fillRect(0, 0, 256, 512);
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const x = localRandom() * 256;
      const y = 260 + localRandom() * 200; // da canela para baixo
      g.strokeStyle = `rgba(${160 + localRandom() * 40},${70 + localRandom() * 30},60,${0.2 + localRandom() * 0.25})`;
      g.lineWidth = 1 + localRandom() * 1.6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 18, y + 10 + localRandom() * 22); g.stroke();
    }
    for (const [x, y] of [[70, 330], [190, 300]]) { // mordidas: pontinhos em arco
      g.fillStyle = 'rgba(150,60,55,0.35)';
      for (let k = 0; k < 7; k++) { const a = Math.PI * (0.15 + k * 0.12); g.beginPath(); g.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 8, 1.6, 0, Math.PI * 2); g.fill(); }
    }
  }, { wrap: true }),
  // a barra amarela da bermuda e das munhequeiras: uma fileira de triângulos pretos entre dois filetes
  trim_xande: () => canvasTex(256, 32, (g) => {
    g.fillStyle = '#e2b524'; g.fillRect(0, 0, 256, 32);
    g.fillStyle = '#141414';
    g.fillRect(0, 2, 256, 3); g.fillRect(0, 27, 256, 3);
    for (let x = 0; x < 256; x += 21) { g.beginPath(); g.moveTo(x, 24); g.lineTo(x + 10, 8); g.lineTo(x + 20, 24); g.closePath(); g.fill(); }
  }, { wrap: true, repeat: [3, 1] }),

  // ---------------- GUIZO (Sinais do Outro Lado): rosto fino, olhos castanho-avermelhados, sobrancelhas escuras
  // grossas, meio sorriso curioso (referência "Guizo rosto")
  face_guizo: face((g) => {
    g.strokeStyle = 'rgba(150,90,70,0.35)'; g.lineWidth = 1.4; // maçãs do rosto marcadas (rosto fino)
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 46, 138); g.quadraticCurveTo(CX + s * 50, 160, CX + s * 40, 182); g.stroke(); }
  }, {
    skin: '#c98d64',
    eye: { iris: '#6a2418', irisLight: '#a8442c', tilt: 0.02 },
    brow: { angry: 0, thick: 6, color: '#2a1612' },
    mouth: { mouthW: 13, smile: 3 },
  }),
  // camiseta preta da banda AHLEVO ("ovelha" ao contrário): a ovelha de cabeça para baixo, o nome rabiscado em branco,
  // △ X O espalhados; a gola da camisa listrada aparecendo em volta do pescoço. A frente é o meio (u = 0,5); o pescoço
  // é a parte de BAIXO da textura (o tubo do tronco vai do quadril ao pescoço)
  shirt_guizo: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#242226'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(localRandom() * 512, localRandom() * 256, 2, 2); }
    // gola listrada (camisa de baixo) no topo do tronco = fim da textura
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#e8e2da' : '#b01c28'; g.fillRect(0, 246 + k * 3, 512, 3); }
    g.save();
    g.translate(256, 0); g.scale(1, -1); g.translate(-256, -256); // estampa de cabeça para cima no peito
    // ovelha de cabeça para baixo: o corpo de lã (nuvem) em cima, as patas para cima, a cabeça preta embaixo
    g.fillStyle = '#d8d6d4';
    for (const [x, y, r] of [[256, 128, 30], [228, 124, 20], [284, 124, 20], [240, 108, 18], [272, 108, 18], [256, 100, 16], [236, 140, 16], [276, 140, 16]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#d8d6d4';
    for (const x of [236, 250, 262, 276]) g.fillRect(x - 2, 72, 4, 22); // patas para cima
    g.fillStyle = '#0c0c0e';
    g.beginPath(); g.ellipse(256, 168, 16, 20, 0, 0, Math.PI * 2); g.fill(); // cabeça embaixo
    g.fillStyle = '#d8d6d4'; g.beginPath(); g.arc(250, 172, 2.5, 0, Math.PI * 2); g.arc(262, 172, 2.5, 0, Math.PI * 2); g.fill();
    // △ X O na barriga da ovelha
    g.strokeStyle = '#141416'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(256, 112); g.lineTo(266, 128); g.lineTo(246, 128); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(236, 134); g.lineTo(246, 144); g.moveTo(246, 134); g.lineTo(236, 144); g.stroke();
    g.beginPath(); g.arc(274, 139, 6, 0, Math.PI * 2); g.stroke();
    // o nome da banda rabiscado
    g.fillStyle = '#ecebe8'; g.font = 'bold 30px "Comic Sans MS", cursive, sans-serif'; g.textAlign = 'center';
    g.fillText('AHLEVO', 256, 56);
    // △ X O nas mangas / lados
    g.strokeStyle = '#ecebe8'; g.lineWidth = 2.5;
    for (const cx of [120, 392]) {
      g.beginPath(); g.moveTo(cx, 60); g.lineTo(cx + 9, 75); g.lineTo(cx - 9, 75); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(cx - 14, 92); g.lineTo(cx - 4, 102); g.moveTo(cx - 4, 92); g.lineTo(cx - 14, 102); g.stroke();
      g.beginPath(); g.arc(cx + 10, 97, 6, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }, { wrap: true }),
  // camisa listrada vermelha e branca (mangas compridas por baixo da camiseta)
  sleeve_guizo: () => canvasTex(64, 128, (g) => {
    for (let y = 0; y < 128; y += 16) { g.fillStyle = '#b81c2a'; g.fillRect(0, y, 64, 9); g.fillStyle = '#ebe5dc'; g.fillRect(0, y + 9, 64, 7); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 3, 128);
  }, { wrap: true, repeat: [1, 2] }),
  // calça cinza-oliva gasta, rasgada no joelho e na canela (a pele aparecendo, fios soltos), barra dobrada embaixo
  pants_guizo: () => canvasTex(256, 256, (g) => {
    let seed = 77;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#5e5d52'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(30,30,24,0.2)' : 'rgba(140,138,120,0.14)'; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    g.strokeStyle = 'rgba(30,30,26,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.moveTo(192, 0); g.lineTo(192, 256); g.stroke();
    const rip = (cx, cy, rx, ry) => {
      g.fillStyle = '#8a5a44';
      g.beginPath();
      for (let k = 0; k <= 22; k++) { const a = (k / 22) * Math.PI * 2; const r = 1 + (k % 2 ? 0.3 : -0.1) * rnd(); const x = cx + Math.cos(a) * rx * r; const y = cy + Math.sin(a) * ry * r; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(200,196,176,0.85)'; g.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) { const y = cy - ry * 0.6 + k * ry * 0.4; g.beginPath(); g.moveTo(cx - rx, y); g.quadraticCurveTo(cx, y + 3, cx + rx, y); g.stroke(); }
    };
    rip(118, 120, 20, 9); rip(142, 176, 14, 7); rip(100, 205, 12, 6);
    for (let y = 232; y < 256; y += 7) { g.fillStyle = 'rgba(20,20,16,0.4)'; g.fillRect(0, y, 256, 2); }
  }, { wrap: true }),
  // pano xadrez preto e vermelho-escuro preso na pochete
  // ---------------- INTERFLORADO (o Ninho do Estrangeiro): camiseta clara manchada de limo, camisa xadrez marrom,
  // jeans gasto e os antebraços com as VEIAS VERDES (arte de referência do dono, 2026-11-06)
  tee_interflorado: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#d6d2c4'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9; i++) { // manchas de limo verde escorrendo
      const x = localRandom() * 256; const h = 30 + localRandom() * 90;
      const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(70,130,30,0.55)'); grd.addColorStop(1, 'rgba(70,130,30,0)');
      g.fillStyle = grd; g.fillRect(x, localRandom() * 120, 4 + localRandom() * 10, h);
    }
    g.fillStyle = 'rgba(60,50,30,0.12)'; for (let i = 0; i < 300; i++) g.fillRect(localRandom() * 256, localRandom() * 256, 2, 2);
  }, { wrap: true }),
  plaid_interflorado: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#6a4a30'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(30,18,10,0.5)';
    for (let k = 0; k < 128; k += 32) { g.fillRect(k, 0, 14, 128); g.fillRect(0, k, 128, 14); }
    g.fillStyle = 'rgba(210,180,130,0.3)';
    for (let k = 22; k < 128; k += 32) { g.fillRect(k, 0, 3, 128); g.fillRect(0, k, 128, 3); }
    g.fillStyle = 'rgba(140,40,30,0.25)';
    for (let k = 8; k < 128; k += 32) { g.fillRect(k, 0, 2, 128); g.fillRect(0, k, 128, 2); }
  }, { wrap: true, repeat: [3, 3] }),
  jeans_interflorado: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#3a4a6a'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(15,25,50,0.3)'; g.lineWidth = 1;
    for (let i = -256; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
    const fade = g.createRadialGradient(128, 150, 4, 128, 150, 80);
    fade.addColorStop(0, 'rgba(200,215,235,0.25)'); fade.addColorStop(1, 'rgba(200,215,235,0)');
    g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(70,130,30,0.35)'; for (let i = 0; i < 6; i++) g.fillRect(localRandom() * 256, localRandom() * 256, 6, 20 + localRandom() * 30);
  }, { wrap: true }),
  arms_interflorado: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#a8a88a'; g.fillRect(0, 0, 256, 256);
    // as VEIAS verdes saltadas subindo pelo antebraço, ramificando
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      let x = localRandom() * 256; let y = 256;
      g.strokeStyle = `rgba(${40 + localRandom() * 30},${110 + localRandom() * 50},${30},0.85)`;
      g.lineWidth = 2 + localRandom() * 2.5;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 10; k++) {
        x += (localRandom() - 0.5) * 30; y -= 20 + localRandom() * 10;
        g.lineTo(x, y);
        if (localRandom() < 0.3) { g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 40, y - 20); g.stroke(); g.beginPath(); g.moveTo(x, y); }
      }
      g.stroke();
    }
  }, { wrap: true }),
  plaid_guizo: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#6a1018'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(10,8,10,0.55)';
    for (let k = 0; k < 128; k += 32) { g.fillRect(k, 0, 12, 128); g.fillRect(0, k, 128, 12); }
    g.fillStyle = 'rgba(200,160,160,0.25)';
    for (let k = 20; k < 128; k += 32) { g.fillRect(k, 0, 2, 128); g.fillRect(0, k, 128, 2); }
  }, { wrap: true, repeat: [2, 2] }),

  // ---------------- BALU: rosto largo e sorridente, bigode grosso e cavanhaque curto no meio do queixo, sobrancelhas
  // grossas, e a cicatriz em ESPIRAL no lugar da orelha direita (lado direito = x < 256); polo branca com flores
  // amarelas; antebraços fortes e peludos; jeans azul-claro; fivela do Amuleto (veias vermelhas + Símbolo de Sangue)
  face_balu: face((g) => {
    stubble(g, 'rgba(25,18,14,0.22)', 900, { y0: 150, y1: 215, w: 74 });
    // bigode grosso (a malha dá o volume; a pintura dá a sombra e os fios)
    g.fillStyle = '#17110f';
    g.beginPath();
    g.moveTo(CX - 34, MOUTH_Y + 2);
    g.quadraticCurveTo(CX - 20, MOUTH_Y - 20, CX, MOUTH_Y - 12);
    g.quadraticCurveTo(CX + 20, MOUTH_Y - 20, CX + 34, MOUTH_Y + 2);
    g.quadraticCurveTo(CX, MOUTH_Y - 4, CX - 34, MOUTH_Y + 2);
    g.fill();
    // cavanhaque curto só no meio do queixo
    g.beginPath(); g.ellipse(CX, MOUTH_Y + 30, 10, 12, 0, 0, Math.PI * 2); g.fill();
    // cicatriz em espiral onde ficava a orelha direita
    g.strokeStyle = 'rgba(150,80,72,0.85)'; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath();
    for (let k = 0; k <= 60; k++) {
      const a = k * 0.32;
      const r = 2 + k * 0.33;
      const x = 128 + Math.cos(a) * r;
      const y = 132 + Math.sin(a) * r * 1.2;
      if (k) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
    // marcas de expressão (sempre sorrindo)
    g.strokeStyle = 'rgba(90,50,35,0.35)'; g.lineWidth = 1.4;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 30, 150); g.quadraticCurveTo(CX + s * 40, 168, CX + s * 34, 182); g.stroke(); }
  }, {
    skin: '#c8946e',
    eye: { iris: '#3a2a20', irisLight: '#6a5040', tilt: -0.04, h: 6 },
    brow: { angry: -1, thick: 11, color: '#17110f' },
    mouth: { mouthW: 20, smile: 6, teeth: true },
  }),
  // ---------------- ARNALDO FRITZ (Desconjuração/Calamidade): ~50 anos, barba castanha bem aparada, olhar confiante de
  // ator (meio sorriso de canto), rugas leves de expressão
  face_arnaldo: face((g) => {
    stubble(g, 'rgba(62,38,20,0.5)', 1600, { y0: 140, y1: 225, w: 82 });
    g.strokeStyle = 'rgba(110,70,50,0.35)'; g.lineWidth = 1.3;
    for (const s of [-1, 1]) { // pés de galinha e marca do sorriso
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CX + s * 58, EYE_Y - 4 + k * 5); g.lineTo(CX + s * 68, EYE_Y - 7 + k * 7); g.stroke(); }
      g.beginPath(); g.moveTo(CX + s * 26, 150); g.quadraticCurveTo(CX + s * 34, 166, CX + s * 30, 180); g.stroke();
    }
    for (const [y, w] of [[-37, 26], [-44, 30], [-51, 22]]) { g.beginPath(); g.moveTo(CX - w, EYE_Y + y + 2); g.quadraticCurveTo(CX, EYE_Y + y - 2, CX + w, EYE_Y + y + 2); g.stroke(); } // as rugas da testa
    g.fillStyle = 'rgba(96,58,44,0.2)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 12, 17, 5, 0, 0, Math.PI * 2); g.fill(); } // o cansaço embaixo dos olhos
  }, {
    skin: '#d4a484',
    eye: { iris: '#4a3018', irisLight: '#7a5a38', tilt: 0.02, h: 7, lid: 3.6 },
    brow: { angry: 1, thick: 6, color: '#3e2614', arch: 3 },
    mouth: { mouthW: 18, smirk: true, lipLine: true },
  }),
  // ANFITRIÃO: matéria caótica da Energia — roxo com veias rosa e azul pulsando (o rosto fica sob a máscara)
  face_anfitriao: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#6a2ac0'; g.fillRect(0, 0, 512, 256);
    energyVeins(g, 512, 256);
  }, { wrap: true }),
  skin_anfitriao: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#6a2ac0'; g.fillRect(0, 0, 256, 256);
    energyVeins(g, 256, 256);
  }, { wrap: true }),
  // colete MARROM abotoado com a camisa social BRANCA aparecendo em V no peito (a gravata é malha)
  vest_arnaldo: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#5a3a24'; g.fillRect(0, 0, 512, 512);
    const rnd = seeded(7);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '30,18,10' : '120,86,60'},0.12)`; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
    // o V fica embaixo da textura (o UV do tronco tem v=1 no pescoço)
    g.fillStyle = '#eeeae2'; // camisa branca no V
    g.beginPath(); g.moveTo(196, 512); g.lineTo(256, 322); g.lineTo(316, 512); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,18,10,0.6)'; g.lineWidth = 3; // borda do colete
    g.beginPath(); g.moveTo(196, 512); g.lineTo(256, 322); g.lineTo(316, 512); g.stroke();
    g.fillStyle = 'rgba(30,18,10,0.35)'; // bolsos
    for (const x of [150, 330]) g.fillRect(x, 207, 46, 5);
  }, { wrap: true }),
  coat_arnaldo: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#26252c'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(9);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '10,10,14' : '70,68,80'},0.14)`; g.fillRect(rnd() * 256, rnd() * 256, 1.5, 3); }
  }, { wrap: true }),
  pants_arnaldo: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#5a4030'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(40,26,16,0.4)'; g.lineWidth = 2; // vinco
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  }, { wrap: true }),
  // ---------------- SENHOR VERÍSSIMO (Calamidade): 60 anos, cansado e pálido, OLHEIRAS grandes, rugas fundas, olhar
  // sério e concentrado; barba e bigode grisalhos (a malha dá o volume)
  face_verissimo: face((g) => {
    stubble(g, 'rgba(150,146,140,0.55)', 1800, { y0: 135, y1: 230, w: 88 });
    g.strokeStyle = 'rgba(100,70,60,0.4)'; g.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CX - 30, EYE_Y - 32 - k * 7); g.quadraticCurveTo(CX, EYE_Y - 36 - k * 7, CX + 30, EYE_Y - 32 - k * 7); g.stroke(); } // testa
    g.beginPath(); g.moveTo(CX - 6, EYE_Y - 20); g.lineTo(CX - 4, EYE_Y - 8); g.moveTo(CX + 6, EYE_Y - 20); g.lineTo(CX + 4, EYE_Y - 8); g.stroke(); // vinco entre as sobrancelhas
    for (const s of [-1, 1]) {
      g.fillStyle = 'rgba(90,60,70,0.28)'; // olheiras fundas
      g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 13, 19, 8, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(CX + s * 24, 148); g.quadraticCurveTo(CX + s * 36, 168, CX + s * 32, 190); g.stroke(); // bigode-chinês
    }
  }, {
    skin: '#d8b49c',
    eye: { iris: '#3a4a5a', irisLight: '#6a7a8a', tilt: -0.06, h: 6, lid: 4, bags: true },
    brow: { angry: 3, thick: 7, color: '#b8b4ae' },
    mouth: { mouthW: 18, lipLine: true },
  }),
  // ---------------- CALISTO BESATT (Sinais do Outro Lado, ~22 anos): olhos AZUIS, sobrancelhas ruivas, sardas leves e a
  // cara de quem tomou café demais (o cavanhaque é malha)
  face_calisto: face((g) => {
    const rnd = seeded(1997);
    g.fillStyle = 'rgba(170,96,60,0.32)';
    for (let i = 0; i < 46; i++) { g.beginPath(); g.arc(CX + (rnd() - 0.5) * 96, EYE_Y + 22 + rnd() * 24, 1 + rnd() * 1.2, 0, Math.PI * 2); g.fill(); } // sardas
    stubble(g, 'rgba(170,80,44,0.35)', 500, { y0: 165, y1: 225, w: 50 });
  }, {
    skin: '#eac4a8',
    eye: { iris: '#3a78b8', irisLight: '#7ab0e0', tilt: 0.02, h: 7, lid: 3 },
    brow: { angry: 0.5, thick: 5, color: '#b4482a' },
    mouth: { mouthW: 14, smile: 0.3 },
  }),
  // CALISTO, O OBCECADO (Enigma do Medo, 47 anos): os olhos AMARELOS, olheiras fundas, rugas de cansaço e a barba por fazer
  face_calisto_enigma: face((g) => {
    stubble(g, 'rgba(150,70,36,0.45)', 1200, { y0: 150, y1: 232, w: 90 }); // a barba curta embaixo da malha
    g.strokeStyle = 'rgba(110,70,56,0.38)'; g.lineWidth = 1.5;
    for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(CX - 28, EYE_Y - 32 - k * 7); g.quadraticCurveTo(CX, EYE_Y - 35 - k * 7, CX + 28, EYE_Y - 32 - k * 7); g.stroke(); } // testa
    g.beginPath(); g.moveTo(CX - 6, EYE_Y - 19); g.lineTo(CX - 4, EYE_Y - 8); g.moveTo(CX + 6, EYE_Y - 19); g.lineTo(CX + 4, EYE_Y - 8); g.stroke();
    for (const s of [-1, 1]) {
      // as OLHEIRAS fundas e pretas dos retratos de Enigma do Medo: o anel escuro em volta do olho, mais forte embaixo
      const ring = g.createRadialGradient(CX + s * 32, EYE_Y + 12, 4, CX + s * 32, EYE_Y + 12, 22);
      ring.addColorStop(0, 'rgba(50,28,34,0.6)'); ring.addColorStop(0.6, 'rgba(70,40,48,0.32)'); ring.addColorStop(1, 'rgba(70,40,48,0)');
      g.fillStyle = ring; g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 12, 22, 11, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(70,40,40,0.5)'; g.beginPath(); g.moveTo(CX + s * 18, EYE_Y + 20); g.quadraticCurveTo(CX + s * 32, EYE_Y + 27, CX + s * 46, EYE_Y + 18); g.stroke(); // o vinco da olheira
      g.beginPath(); g.moveTo(CX + s * 24, 150); g.quadraticCurveTo(CX + s * 35, 168, CX + s * 31, 188); g.stroke();
    }
  }, {
    skin: '#dcb398',
    eye: { iris: '#d8a810', irisLight: '#f4d460', tilt: -0.05, h: 6, lid: 4.2, bags: true },
    brow: { angry: 3.5, thick: 6, color: '#8c3a24' },
    mouth: { mouthW: 15, lipLine: true },
  }),
  // MANANCIAL (invocação do Ferreiro; miniaturas e a HQ de O Segredo na Floresta): pálido cinza-esverdeado, os olhos
  // FUNDOS e PRETOS (covas escuras, sem íris), olheiras, o rosto chupado e os lábios rachados de quem enlouqueceu na cela
  face_manancial: () => canvasTex(W, HT, (g) => {
    g.fillStyle = '#bcbdac'; g.fillRect(0, 0, W, HT);
    const rnd = seeded(15);
    for (let i = 0; i < 80; i++) { // a pele manchada e encardida
      g.fillStyle = `rgba(${90 + rnd() * 40 | 0},${96 + rnd() * 30 | 0},${80 + rnd() * 20 | 0},${0.05 + rnd() * 0.08})`;
      g.beginPath(); g.ellipse(rnd() * W, rnd() * HT, 4 + rnd() * 16, 3 + rnd() * 12, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    // as covas dos olhos: a olheira larga e, dentro, o olho PRETO e fundo
    for (const s of [-1, 1]) {
      const ring = g.createRadialGradient(CX + s * 32, EYE_Y + 4, 6, CX + s * 32, EYE_Y + 6, 32);
      ring.addColorStop(0, 'rgba(40,34,40,0.9)'); ring.addColorStop(0.55, 'rgba(70,58,66,0.55)'); ring.addColorStop(1, 'rgba(70,58,66,0)');
      g.fillStyle = ring; g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 6, 32, 22, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#060606'; g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 4, 15, 11, s * -0.08, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(220,220,210,0.55)'; g.beginPath(); g.arc(CX + s * 28, EYE_Y, 2.2, 0, Math.PI * 2); g.fill(); // o brilho úmido
    }
    // o rosto chupado: as sombras sob as maçãs e o nariz fino
    g.strokeStyle = 'rgba(70,72,60,0.4)'; g.lineWidth = 2;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(CX + s * 46, EYE_Y + 34); g.quadraticCurveTo(CX + s * 50, MOUTH_Y - 16, CX + s * 40, MOUTH_Y + 26); g.stroke();
      g.beginPath(); g.moveTo(CX + s * 4, EYE_Y + 16); g.lineTo(CX + s * 7, NOSE_Y + 4); g.stroke();
    }
    // a boca entreaberta, escura, com os lábios rachados
    g.fillStyle = 'rgba(40,24,28,0.85)'; g.beginPath(); g.ellipse(CX, MOUTH_Y, 14, 5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(120,70,70,0.55)'; g.lineWidth = 1;
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(CX + k * 6, MOUTH_Y - 7); g.lineTo(CX + k * 6 + 1, MOUTH_Y - 2); g.stroke(); }
  }),
  // o TRONCO esquálido: a pele pálida com as sombras das costelas, a sujeira e o SÍMBOLO ESPIRAL marcado no peito
  // (a marca do Santo; frente = metade de baixo da textura, como nas outras camisas)
  skin_manancial_torso: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#bcbdac'; g.fillRect(0, 0, 512, 512);
    const rnd = seeded(11);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${80 + rnd() * 40 | 0},${84 + rnd() * 30 | 0},${70 + rnd() * 20 | 0},${0.05 + rnd() * 0.1})`;
      g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 10 + rnd() * 40, 6 + rnd() * 30, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    // as sombras entre as costelas (faixas curvas dos lados)
    g.strokeStyle = 'rgba(80,84,70,0.28)'; g.lineWidth = 6;
    for (let k = 0; k < 7; k++) {
      const y = 250 + k * 26;
      for (const x0 of [40, 300]) { g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + 85, y - 22, x0 + 170, y); g.stroke(); }
    }
    // o Símbolo Espiral cortado na pele (cicatriz escura e avermelhada)
    g.strokeStyle = 'rgba(90,24,28,0.85)'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath();
    for (let t = 0; t <= 1; t += 0.01) {
      const a = t * Math.PI * 6;
      const r = 4 + t * 46;
      const x = 256 + Math.cos(a) * r;
      const y = 372 + Math.sin(a) * r;
      if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }, { wrap: true }),
  vest_verissimo: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#1c1c20'; g.fillRect(0, 0, 512, 512);
    const rnd = seeded(5);
    for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '70,70,80'},0.14)`; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
    g.fillStyle = '#efece6'; // camisa branca no V (embaixo da textura = no pescoço)
    g.beginPath(); g.moveTo(200, 512); g.lineTo(256, 332); g.lineTo(312, 512); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(200, 512); g.lineTo(256, 332); g.lineTo(312, 512); g.stroke();
    g.fillStyle = 'rgba(80,80,90,0.5)';
    for (const x of [150, 330]) g.fillRect(x, 208, 46, 4);
    // o RISCADO DE GIZ do colete (Calamidade): listras claras finas na vertical, fora do V da camisa
    g.strokeStyle = 'rgba(150,150,160,0.32)'; g.lineWidth = 1.5;
    for (let x = 6; x < 512; x += 14) {
      g.beginPath(); g.moveTo(x, 0);
      const inV = x > 200 && x < 312;
      g.lineTo(x, inV ? 332 + Math.abs(x - 256) * (180 / 56) : 512); g.stroke(); // para na borda do V
    }
  }, { wrap: true }),
  shirt_verissimo: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#efece6'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(3);
    for (let i = 0; i < 14; i++) {
      const x = rnd() * 256;
      g.strokeStyle = 'rgba(120,120,135,0.22)'; g.lineWidth = 3 + rnd() * 5;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 20, 90, x - 20, 170, x + 8, 256); g.stroke();
    }
  }, { wrap: true }),
  // calça escura RISCADA (Calamidade) com o vinco
  pants_verissimo: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#2a2a30'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(140,140,150,0.28)'; g.lineWidth = 1;
    for (let x = 4; x < 256; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    g.strokeStyle = 'rgba(10,10,14,0.5)'; g.lineWidth = 2;
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  }, { wrap: true }),
  // polo VERDE-CLARA (o desenho de Calamidade, base do modelo): dobras sombreadas, carcela com botões e a abertura em V
  shirt_balu: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#9cc49a'; g.fillRect(0, 0, 512, 512);
    // dobras do tecido (faixas mais escuras e mais claras, na vertical e em diagonal)
    const rnd = seeded(41);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 512;
      const w = 6 + rnd() * 14;
      g.fillStyle = rnd() < 0.6 ? 'rgba(40,80,50,0.16)' : 'rgba(255,255,255,0.12)';
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 30, 170, x - 30, 340, x + 10, 512); g.lineTo(x + w + 10, 512); g.bezierCurveTo(x + w - 30, 340, x + w + 30, 170, x + w, 0); g.closePath(); g.fill();
    }
    // trama fina do piquê
    g.strokeStyle = 'rgba(30,60,40,0.10)'; g.lineWidth = 1;
    for (let y = 0; y < 512; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    // abertura da gola em V no meio da frente (pele), carcela e dois botões
    g.fillStyle = '#c8946e';
    g.beginPath(); g.moveTo(228, 0); g.lineTo(256, 78); g.lineTo(284, 0); g.closePath(); g.fill();
    g.fillStyle = '#86b088'; g.fillRect(250, 78, 12, 70);
    g.fillStyle = '#e8eee4';
    for (const y of [96, 128]) { g.beginPath(); g.arc(256, y, 4, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true }),
  arms_balu: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#c8946e'; g.fillRect(0, 0, 256, 256);
    // pelos escuros nos antebraços e veias leves
    for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(30,20,14,0.3)'; g.fillRect(localRandom() * 256, localRandom() * 256, 1, 2.5); }
    g.strokeStyle = 'rgba(110,70,60,0.25)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const x = 20 + localRandom() * 216; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 20, 80, x - 20, 160, x + 10, 256); g.stroke(); }
  }, { wrap: true }),
  jeans_balu: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#7f9aa8'; g.fillRect(0, 0, 256, 256); // azul acinzentado da miniatura de Calamidade
    // trama diagonal do jeans, desbotado no joelho, costura dourada
    g.strokeStyle = 'rgba(40,60,100,0.22)'; g.lineWidth = 1;
    for (let i = -256; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
    const fade = g.createRadialGradient(128, 140, 4, 128, 140, 90);
    fade.addColorStop(0, 'rgba(230,240,250,0.35)'); fade.addColorStop(1, 'rgba(230,240,250,0)');
    g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(200,150,60,0.6)'; g.setLineDash([4, 3]);
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.moveTo(192, 0); g.lineTo(192, 256); g.stroke();
    g.setLineDash([]);
  }, { wrap: true }),
  amulet_balu: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#9a8e80'; g.fillRect(0, 0, 128, 128);
    // veias vermelhas e o Símbolo de Sangue
    g.strokeStyle = '#a01018'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(64, 64); g.quadraticCurveTo(localRandom() * 128, localRandom() * 128, localRandom() * 128, localRandom() * 128); g.stroke(); }
    g.strokeStyle = '#ff2a3d'; g.lineWidth = 4;
    g.beginPath(); g.arc(64, 64, 22, 0, Math.PI * 2); g.moveTo(64, 34); g.lineTo(64, 94); g.moveTo(40, 64); g.lineTo(88, 64); g.stroke();
  }),

  // ---------------- LÍRIO: rosto largo e sorridente, barba loira aparada; camisa azul com o emblema branco;
  // antebraços com cicatrizes de corte (ataduras são malhas à parte)
  face_lirio: face((g) => {
    stubble(g, 'rgba(150,110,40,0.42)', 1600, { y0: 150, y1: 225, w: 92 });
    // cicatriz pequena no supercílio direito
    g.strokeStyle = 'rgba(170,90,80,0.65)'; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX - 52, 96); g.lineTo(CX - 40, 108); g.stroke();
  }, {
    skin: '#e8c0a2',
    eye: { iris: '#5a4a2a', irisLight: '#8a7a4a', tilt: -0.02 },
    brow: { angry: 2, thick: 6, color: '#8a6a2a' },
    mouth: { mouthW: 17, smile: 4, smirk: 1 },
  }),
  shirt_lirio: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#2c4f8a'; g.fillRect(0, 0, 512, 256);
    // o tubo do tronco vai do quadril ao pescoço: desenha "em pé" (y = 0 no pescoço)
    g.translate(0, 256); g.scale(1, -1);
    // emblema branco no peito (frente = meio da textura): triângulo vazado com a "cabeça" dos Cinco
    g.fillStyle = '#e8eef4';
    g.beginPath(); g.moveTo(256, 54); g.lineTo(296, 128); g.lineTo(216, 128); g.closePath(); g.fill();
    g.fillStyle = '#2c4f8a';
    g.beginPath(); g.moveTo(256, 80); g.lineTo(279, 120); g.lineTo(233, 120); g.closePath(); g.fill();
    g.fillStyle = '#e8eef4';
    g.beginPath(); g.ellipse(256, 108, 9, 11, 0, 0, Math.PI * 2); g.fill();
    // gola em V amarrada (cadarço)
    g.strokeStyle = '#1a2e52'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(240, 0); g.lineTo(256, 36); g.lineTo(272, 0); g.stroke();
    g.strokeStyle = 'rgba(230,230,230,0.7)'; g.lineWidth = 1.2;
    for (let y = 8; y < 34; y += 8) { g.beginPath(); g.moveTo(246, y); g.lineTo(266, y + 4); g.stroke(); }
    // trama do tecido e sujeira
    g.strokeStyle = 'rgba(10,20,40,0.18)'; g.lineWidth = 1;
    for (let y = 0; y < 256; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(60,40,20,0.12)'; g.beginPath(); g.arc(localRandom() * 512, 150 + localRandom() * 100, 4 + localRandom() * 8, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true }),
  arms_lirio: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#e8c0a2'; g.fillRect(0, 0, 256, 256);
    // pelos claros e várias cicatrizes de corte (riscos rosados com pontos de sutura)
    for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(190,150,80,0.18)'; g.fillRect(localRandom() * 256, localRandom() * 256, 1, 2); }
    for (let i = 0; i < 11; i++) {
      const x = 10 + localRandom() * 236; const y = 60 + localRandom() * 180; const len = 14 + localRandom() * 26; const a = -0.6 + localRandom() * 1.2;
      g.strokeStyle = 'rgba(180,96,86,0.75)'; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
      g.strokeStyle = 'rgba(120,60,50,0.6)'; g.lineWidth = 1;
      for (let k = 4; k < len; k += 6) { const cx = x + Math.cos(a) * k; const cy = y + Math.sin(a) * k; g.beginPath(); g.moveTo(cx - Math.sin(a) * 3, cy + Math.cos(a) * 3); g.lineTo(cx + Math.sin(a) * 3, cy - Math.cos(a) * 3); g.stroke(); }
    }
  }, { wrap: true }),
  glove_lirio: () => canvasTex(128, 128, (g) => {
    // luva marrom com faixas azuis
    g.fillStyle = '#6a4428'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#2c4f8a'; g.fillRect(0, 40, 128, 14); g.fillRect(0, 84, 128, 10);
    g.strokeStyle = 'rgba(30,18,8,0.5)'; g.lineWidth = 1; g.setLineDash([3, 3]);
    g.beginPath(); g.moveTo(0, 38); g.lineTo(128, 38); g.moveTo(0, 56); g.lineTo(128, 56); g.stroke();
    g.setLineDash([]);
  }, { wrap: true }),
  coat_lirio: () => canvasTex(256, 256, (g) => {
    // lã azul-escura grossa com desgaste nas bordas
    g.fillStyle = '#1c2a44'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { g.fillStyle = localRandom() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)'; g.fillRect(localRandom() * 256, localRandom() * 256, 2, 1); }
    const grd = g.createLinearGradient(0, 200, 0, 256);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(60,50,40,0.35)');
    g.fillStyle = grd; g.fillRect(0, 200, 256, 56);
  }, { wrap: true }),
  fur_white: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(150,140,128,0.45)'; g.lineWidth = 1;
    for (let i = 0; i < 600; i++) { const x = localRandom() * 128; const y = localRandom() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 6, y + 4 + localRandom() * 5); g.stroke(); }
  }, { wrap: true, repeat: [3, 2] }),
  // pelo cinza-claro do sobretudo do Lírio (a miniatura de Sinais do Outro Lado)
  fur_lirio: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#d6d1c8'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(120,112,102,0.5)'; g.lineWidth = 1;
    for (let i = 0; i < 600; i++) { const x = localRandom() * 128; const y = localRandom() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 6, y + 4 + localRandom() * 5); g.stroke(); }
  }, { wrap: true, repeat: [3, 2] }),

  // ---------------- FERREIRO (Luzidio): pele cinza, olhos todo pretos, faixas pretas dos olhos às bochechas e do
  // nariz subindo pela cabeça; queimaduras nos braços
  face_luzidio: face((g) => {
    g.fillStyle = 'rgba(12,12,14,0.92)';
    // faixa do nariz subindo pela testa
    g.beginPath(); g.moveTo(CX - 7, 150); g.lineTo(CX - 10, 0); g.lineTo(CX + 10, 0); g.lineTo(CX + 7, 150); g.closePath(); g.fill();
    // faixas que descem dos olhos curvando para as bochechas
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(CX + s * 22, EYE_Y + 4);
      g.quadraticCurveTo(CX + s * 30, EYE_Y + 50, CX + s * 58, EYE_Y + 78);
      g.lineTo(CX + s * 66, EYE_Y + 70);
      g.quadraticCurveTo(CX + s * 44, EYE_Y + 40, CX + s * 40, EYE_Y + 4);
      g.closePath(); g.fill();
    }
    // queimadura parcial no rosto (lado direito)
    g.fillStyle = 'rgba(120,70,60,0.45)';
    g.beginPath(); g.ellipse(CX - 70, 180, 26, 34, 0.3, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#8e9096',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: 0.04 },
    brow: { angry: 4, thick: 6, color: '#d8d6d0' },
    mouth: { mouthW: 14, smile: 0 },
  }),
  // ---------------- A FAZENDEIRA (Luzidia, dona da vaca Jennifer — Santo Berço, Ato 1): a pele cinza-esverdeada, os
  // olhos todo pretos e a FAIXA PRETA que cruza o rosto na horizontal, de têmpora a têmpora por cima dos olhos (a wiki e
  // a arte da graphic novel); rabugenta: a boca fechada e caída
  face_fazendeira: face((g) => {
    g.fillStyle = 'rgba(10,10,12,0.94)';
    g.beginPath();
    g.moveTo(0, EYE_Y - 20); g.quadraticCurveTo(CX, EYE_Y - 26, W, EYE_Y - 20);
    g.lineTo(W, EYE_Y + 14); g.quadraticCurveTo(CX, EYE_Y + 22, 0, EYE_Y + 14);
    g.closePath(); g.fill();
  }, {
    skin: '#8a9088',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: 0.02 },
    brow: { angry: 3, thick: 4, color: '#1a1a1c' },
    mouth: { mouthW: 13, smile: -0.4 },
  }),
  // ---------------- THIAGO FRITZ em Santo Berço (a graphic novel Pt.2): olhos castanhos, sobrancelhas grossas e a
  // CICATRIZ que vai da orelha esquerda até a bochecha (wiki); a barba é peça do modelo
  face_thiago: face((g) => {
    g.strokeStyle = 'rgba(150,80,70,0.85)';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(CX + 112, EYE_Y + 6); g.quadraticCurveTo(CX + 84, EYE_Y + 22, CX + 58, EYE_Y + 44); g.stroke();
  }, {
    skin: '#d6a482',
    eye: { iris: '#5a3a22', irisLight: '#8a5a32', tilt: 0.02 },
    brow: { angry: 2, thick: 7, color: '#6a4a30' },
    mouth: { mouthW: 14, smile: 0.1 },
  }),
  // THIAGO DE INICIAÇÃO (33 anos): a barba por fazer, as olheiras de fechamento e a sobrancelha levantada de quem pergunta
  face_thiagoini: face((g) => {
    stubble(g, 'rgba(52,34,24,0.4)', 1500, { y0: MOUTH_Y - 16, y1: 236, w: 66 });
    for (const s of [-1, 1]) { g.strokeStyle = 'rgba(120,70,60,0.3)'; g.lineWidth = 4; g.beginPath(); g.arc(CX + s * 32, EYE_Y + 3, 17, 0.5, Math.PI - 0.5); g.stroke(); }
  }, {
    skin: '#d6a482',
    eye: { iris: '#5a3a22', irisLight: '#8a5a32', h: 10.5, lid: 4.2, tilt: 0.02 },
    brow: { angry: 1, thick: 6.5, color: '#4a3020' },
    mouth: { mouthW: 14, smile: 0.35 },
  }),
  // GIOVANNI (Transtornados): por trás das barras, pálido, a sombra escura nos olhos claros e o sorriso fino; o arame riscou a testa
  face_giovanni: face((g) => {
    for (const s of [-1, 1]) { const q = g.createRadialGradient(CX + s * 32, EYE_Y, 6, CX + s * 32, EYE_Y, 34); q.addColorStop(0, 'rgba(40,14,20,0.75)'); q.addColorStop(1, 'rgba(40,14,20,0)'); g.fillStyle = q; g.fillRect(CX + s * 32 - 36, EYE_Y - 36, 72, 72); }
    g.strokeStyle = 'rgba(150,24,30,0.85)'; g.lineWidth = 2.6; g.lineCap = 'round';
    for (const [x, y, l] of [[-46, -46, 16], [-14, -52, 22], [30, -48, 15], [52, -40, 20]]) { g.beginPath(); g.moveTo(CX + x, EYE_Y + y); g.lineTo(CX + x + 2, EYE_Y + y + l); g.stroke(); }
    stubble(g, 'rgba(40,24,20,0.25)', 700, { y0: MOUTH_Y - 14, y1: 232, w: 60 });
  }, {
    skin: '#d9b49c',
    eye: { iris: '#a8b4a0', irisLight: '#e2e8d8', h: 9.5, lid: 5, tilt: 0.1 },
    brow: { angry: 4, thick: 5, color: '#2c1c18' },
    mouth: { mouthW: 17, smile: 0.5 },
  }),
  // NANDO (Transtornados): o sorriso torto de dentes à mostra, os olhos azuis e a covinha de quem se acha
  face_nando: face((g) => {
    g.save(); g.translate(CX, MOUTH_Y); g.scale(1.28, 1.28); g.translate(-CX, -MOUTH_Y);
    const y = MOUTH_Y;
    g.fillStyle = '#3a1214'; // a boca aberta, puxada para a esquerda dele
    g.beginPath(); g.moveTo(CX - 19, y); g.quadraticCurveTo(CX - 2, y + 2, CX + 25, y - 8); g.quadraticCurveTo(CX + 14, y + 12, CX - 4, y + 11); g.quadraticCurveTo(CX - 14, y + 9, CX - 19, y); g.fill();
    g.fillStyle = '#f3ede1';
    g.beginPath(); g.moveTo(CX - 17, y + 0.8); g.quadraticCurveTo(CX - 2, y + 3, CX + 23, y - 6.4); g.quadraticCurveTo(CX + 13, y + 8, CX - 3, y + 7.4); g.quadraticCurveTo(CX - 12, y + 6, CX - 17, y + 0.8); g.fill();
    g.strokeStyle = 'rgba(90,50,46,0.45)'; g.lineWidth = 0.8;
    for (let i = -2; i <= 3; i++) { g.beginPath(); g.moveTo(CX + i * 6, y + 1.6 - Math.max(0, i) * 1.3); g.lineTo(CX + i * 6, y + 7 - Math.max(0, i) * 1.2); g.stroke(); }
    g.strokeStyle = 'rgba(110,52,44,0.6)'; g.lineWidth = 1.8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + 27, y - 14); g.quadraticCurveTo(CX + 33, y - 7, CX + 28, y + 2); g.stroke(); // a covinha do lado que sobe
    g.beginPath(); g.moveTo(CX - 23, y - 4); g.quadraticCurveTo(CX - 26, y + 1, CX - 22, y + 5); g.stroke();
    g.fillStyle = 'rgba(170,84,72,0.4)'; g.beginPath(); g.ellipse(CX, y + 14, 11, 3, -0.1, 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(120,70,58,0.35)'; g.lineWidth = 2; // os sulcos do nariz à boca
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 13, NOSE_Y + 3); g.quadraticCurveTo(CX + s * 24, y - 10, CX + s * 26, y - 3); g.stroke(); }
    stubble(g, 'rgba(70,44,34,0.13)', 500, { y0: MOUTH_Y - 6, y1: 232, w: 62 });
  }, {
    skin: '#d9a284',
    eye: { iris: '#2f6ea6', irisLight: '#7ab8e2', h: 9, lid: 4.6, tilt: 0.1 },
    brow: { angry: 2, thick: 6, arch: 4, color: '#38251c' },
    mouth: { mouthW: 1, lipLine: 'rgba(0,0,0,0)', lip: 'rgba(0,0,0,0)' },
  }),
  // os ANTEBRAÇOS do Nando: a tatuagem de circuito (faixas paralelas que dobram em ângulo, os nós redondos e as pulseiras).
  // No UV do braço o alto da tela é o ombro e o cotovelo cai em y = 271; o desenho se repete duas vezes em volta
  arm_nando: () => canvasTex(256, 512, (g) => {
    g.fillStyle = '#d9a284'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = '#4a3026'; g.fillStyle = '#4a3026'; g.lineJoin = 'miter'; g.lineCap = 'butt';
    const p = (w, ...q) => { g.lineWidth = w; g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    for (const x of [-128, 0, 128]) {
      for (let i = 0; i < 3; i++) p(6, [x + 14 + i * 13, 262], [x + 14 + i * 13, 318 - i * 9], [x + 58 + i * 13, 362 - i * 9], [x + 58 + i * 13, 404 - i * 6]);
      p(7, [x + 112, 262], [x + 112, 306], [x + 134, 328], [x + 134, 372], [x + 104, 402], [x + 104, 440]);
      p(6, [x + 8, 352], [x + 30, 374], [x + 30, 418], [x + 48, 436]);
      p(6, [x + 44, 340], [x + 44, 392]);
      p(6, [x + 71, 410], [x + 71, 446]);
      g.beginPath(); g.arc(x + 71, 408, 9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + 104, 446, 8, 0, Math.PI * 2); g.fill();
      for (const dx of [18, 34, 86, 118]) p(6, [x + dx, 474], [x + dx, 512]);
    }
    p(8, [0, 458], [256, 458]); p(5, [0, 471], [256, 471]);
  }, { wrap: true }),
  // a CAMISA de linho: a trama e o sangue do estigma manchando em volta do decote (a frente é o meio da tela, a cintura é o alto)
  shirt_nando: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#cbc4b0'; g.fillRect(0, 0, 256, 256);
    linhoTrama(g, 256, 256);
    for (const [x, y, r, a] of [[104, 142, 22, 0.5], [152, 136, 26, 0.6], [98, 176, 16, 0.4], [160, 170, 18, 0.45], [128, 112, 20, 0.4]]) {
      const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, `rgba(158,30,28,${a})`); q.addColorStop(1, 'rgba(158,30,28,0)');
      g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const rnd = seeded(66);
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { // o que escorreu para baixo (y menor)
      const x = 128 + (rnd() - 0.5) * 66, y = 118 + rnd() * 26, l = 8 + rnd() * 26;
      g.strokeStyle = `rgba(140,20,22,${0.2 + rnd() * 0.3})`; g.lineWidth = 0.8 + rnd() * 1.6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - l); g.stroke();
    }
  }, { wrap: true }),
  // as beiras viradas da camisa aberta: o vermelho entra pela borda do corte
  lapela_nando: () => canvasTex(64, 128, (g) => {
    g.fillStyle = '#cbc4b0'; g.fillRect(0, 0, 64, 128);
    linhoTrama(g, 64, 128);
    const rnd = seeded(13);
    for (let i = 0; i < 7; i++) {
      const x = rnd() * 64, y = rnd() * 128, r = 12 + rnd() * 14;
      const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, `rgba(158,30,28,${0.2 + rnd() * 0.3})`); q.addColorStop(1, 'rgba(158,30,28,0)');
      g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }),
  // a GRAVATA: listras na diagonal, azul-marinho e azul-petróleo
  tie_nando: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#1c2f4a'; g.fillRect(0, 0, 128, 128);
    for (let i = -2; i < 4; i++) {
      g.fillStyle = '#3b87ab'; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(128, i * 64 + 64); g.lineTo(128, i * 64 + 92); g.lineTo(0, i * 64 + 28); g.fill();
      g.fillStyle = '#7cc0d8'; g.beginPath(); g.moveTo(0, i * 64 + 34); g.lineTo(128, i * 64 + 98); g.lineTo(128, i * 64 + 102); g.lineTo(0, i * 64 + 38); g.fill();
    }
  }, { wrap: true }),
  // CLEO (Transtornados, 23 anos): os olhos verdes atentos, o blush, as sardas e o curativo na bochecha
  face_cleo: face((g) => {
    for (const s of [-1, 1]) { const q = g.createRadialGradient(CX + s * 46, NOSE_Y + 2, 2, CX + s * 46, NOSE_Y + 2, 24); q.addColorStop(0, 'rgba(226,120,108,0.4)'); q.addColorStop(1, 'rgba(226,120,108,0)'); g.fillStyle = q; g.fillRect(CX + s * 46 - 24, NOSE_Y - 22, 48, 48); }
    g.fillStyle = 'rgba(160,96,66,0.55)';
    for (const [x, y] of [[-40, -8], [-32, -3], [-46, 0], [34, -7], [42, -2], [48, -9], [-6, -12], [8, -10]]) { g.beginPath(); g.arc(CX + x, NOSE_Y + y, 1.7, 0, Math.PI * 2); g.fill(); }
  }, {
    skin: '#efcbb2',
    eye: { iris: '#5c7a3a', irisLight: '#a6c266', w: 18, h: 12.5, lid: 3.6, tilt: 0.05 },
    brow: { angry: 2.5, thick: 4, color: '#a87c3c' },
    mouth: { mouthW: 12, smile: -0.05, lip: '#c06a62' },
  }),
  // TARRAFA (Transtornados): magro, as olheiras roxas, o olho fundo e os riscos do arame no rosto
  face_tarrafa: face((g) => {
    for (const s of [-1, 1]) {
      g.strokeStyle = 'rgba(84,44,62,0.6)'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.arc(CX + s * 32, EYE_Y + 3, 17, 0.4, Math.PI - 0.4); g.stroke();
      g.strokeStyle = 'rgba(90,60,50,0.28)'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(CX + s * 58, NOSE_Y - 6); g.lineTo(CX + s * 40, MOUTH_Y + 2); g.stroke();
    }
    g.strokeStyle = 'rgba(158,22,28,0.9)'; g.lineWidth = 2.8;
    for (const [x, y, a, b] of [[-62, 14, -40, 22], [-60, 26, -42, 32], [38, -30, 56, -22], [20, 40, 34, 48]]) { g.beginPath(); g.moveTo(CX + x, EYE_Y + y); g.lineTo(CX + a, EYE_Y + b); g.stroke(); }
  }, {
    skin: '#cdb49c',
    eye: { iris: '#4c5a5e', irisLight: '#8a9a9c', h: 9.5, lid: 5, tilt: -0.04 },
    brow: { angry: 3, thick: 4.5, color: '#2a2420' },
    mouth: { mouthW: 15, smile: 0.15 },
  }),
  // ---------------- ELIZABETH WEBBER, A LIZ (wiki e as artes de Santo Berço): olhos grandes e pesados, castanho-escuros,
  // com as OLHEIRAS marcadas, a boca séria e a PINTA embaixo do canto esquerdo da boca (o esquerdo dela: x > CX)
  face_liz: face((g) => {
    for (const s of [-1, 1]) {
      g.strokeStyle = 'rgba(112,72,84,0.5)'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.arc(CX + s * 32, EYE_Y + 2, 17, 0.45, Math.PI - 0.45); g.stroke();
    }
    g.fillStyle = '#4a2c26';
    g.beginPath(); g.arc(CX + 20, MOUTH_Y + 11, 2.4, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#ecccb6',
    eye: { iris: '#33211a', irisLight: '#5e3d2c', w: 17, h: 10, lid: 4.6, tilt: 0.03 },
    brow: { angry: 1, thick: 4, color: '#1c1716' },
    mouth: { mouthW: 12, smile: -0.15 },
  }),
  // A LIZ DE INICIAÇÃO (28 anos): as mesmas olheiras, mais leves, e a pinta
  face_lizini: face((g) => {
    for (const s of [-1, 1]) {
      g.strokeStyle = 'rgba(112,72,84,0.34)'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.arc(CX + s * 32, EYE_Y + 2, 17, 0.5, Math.PI - 0.5); g.stroke();
    }
    g.fillStyle = '#4a2c26';
    g.beginPath(); g.arc(CX + 20, MOUTH_Y + 11, 2.4, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#ecccb6',
    eye: { iris: '#33211a', irisLight: '#6a4632', w: 18, h: 11.5, lid: 3.8, tilt: 0.03 },
    brow: { angry: 0.6, thick: 4, color: '#1c1716' },
    mouth: { mouthW: 12, smile: -0.05 },
  }),
  // A LIZ DE DESCONJURAÇÃO (o corpo com 50): as olheiras fundas, os pés de galinha, os sulcos do nariz à boca, a sobrancelha
  // grisalha e o TEXTO tatuado pelos Escriptas na bochecha esquerda dela (x > CX), descendo para o pescoço (ink_lizdes)
  face_lizdes: face((g) => {
    inkText(g, CX + 46, EYE_Y + 24, 74, 7, 8.5);
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.strokeStyle = 'rgba(98,62,72,0.55)'; g.lineWidth = 5.5;
      g.beginPath(); g.arc(CX + s * 32, EYE_Y + 3, 18, 0.4, Math.PI - 0.4); g.stroke();
      g.strokeStyle = 'rgba(120,78,66,0.5)'; g.lineWidth = 1.8;
      g.beginPath(); g.arc(CX + s * 32, EYE_Y + 4, 24, 0.7, Math.PI - 0.7); g.stroke();
      for (const d of [-7, 0, 7]) { g.beginPath(); g.moveTo(CX + s * 54, EYE_Y + d * 0.4); g.lineTo(CX + s * 66, EYE_Y + d); g.stroke(); }
      g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(CX + s * 15, NOSE_Y - 2); g.quadraticCurveTo(CX + s * 27, NOSE_Y + 10, CX + s * 25, MOUTH_Y + 6); g.stroke();
    }
    g.strokeStyle = 'rgba(120,78,66,0.35)'; g.lineWidth = 1.8;
    for (const y of [-50, -41]) { g.beginPath(); g.moveTo(CX - 34, EYE_Y + y); g.quadraticCurveTo(CX, EYE_Y + y - 5, CX + 34, EYE_Y + y); g.stroke(); }
    g.fillStyle = '#4a2c26';
    g.beginPath(); g.arc(CX + 20, MOUTH_Y + 11, 2.4, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#dcb9a2',
    eye: { iris: '#33211a', irisLight: '#5e3d2c', w: 16.5, h: 9, lid: 4.8, tilt: 0.0 },
    brow: { angry: 0.4, thick: 4, color: '#77736e' },
    mouth: { mouthW: 12, smile: 0.02 },
  }),
  // a pele do pescoço dela, coberta de linhas de texto
  ink_lizdes: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#dcb9a2'; g.fillRect(0, 0, w, h);
    inkText(g, 0, 10, w, Math.floor(h / 13), 13);
  }, { wrap: true }),
  // ---------------- THIAGO LUZIDIO (as duas artes da wiki): pele cinza-esverdeada, olhos todo pretos e a CRUZ escura — uma
  // faixa da linha do cabelo até a ponta do nariz e outra atravessando a testa; a cicatriz da orelha continua
  face_thiago_luzidio: face((g) => {
    g.fillStyle = 'rgba(46,54,46,0.82)';
    g.beginPath(); g.moveTo(CX - 7, 0); g.lineTo(CX + 7, 0); g.lineTo(CX + 5, NOSE_Y); g.lineTo(CX - 5, NOSE_Y); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(46,54,46,0.82)';
    g.lineWidth = 12;
    g.beginPath(); g.moveTo(CX - 120, EYE_Y - 34); g.quadraticCurveTo(CX, EYE_Y - 42, CX + 120, EYE_Y - 34); g.stroke();
    g.strokeStyle = 'rgba(60,62,56,0.85)';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(CX + 112, EYE_Y + 6); g.quadraticCurveTo(CX + 84, EYE_Y + 22, CX + 58, EYE_Y + 44); g.stroke();
  }, {
    skin: '#8f988c',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: 0.02 },
    brow: { angry: 2, thick: 0.01, color: '#8f988c' },
    mouth: { mouthW: 14, smile: 0 },
  }),
  // ---------------- O DOUTOR (Luzidio, Santo Berço — a graphic novel Pt.2 e a miniatura): pele cinza, olhos todo pretos,
  // os dois ARCOS pretos que saem de baixo dos olhos e a faixa da boca ao queixo (wiki); a boca caída de mal-humorado
  face_doutor: face((g) => {
    g.strokeStyle = 'rgba(12,12,14,0.94)';
    g.lineCap = 'round';
    g.lineWidth = 8;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(CX + s * 40, EYE_Y + 12); g.quadraticCurveTo(CX + s * 74, EYE_Y + 34, CX + s * 60, EYE_Y + 84); g.stroke();
    }
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(CX, MOUTH_Y + 12); g.lineTo(CX, MOUTH_Y + 44); g.stroke();
    g.strokeStyle = 'rgba(60,66,66,0.55)'; // ~50 anos: o sulco do nariz à boca
    g.lineWidth = 2.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 17, MOUTH_Y - 18); g.quadraticCurveTo(CX + s * 25, MOUTH_Y - 6, CX + s * 23, MOUTH_Y + 6); g.stroke(); }
  }, {
    skin: '#9aa0a0',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: 0.0 },
    brow: { angry: 3, thick: 5, color: '#1c1a1a' },
    mouth: { mouthW: 14, smile: -0.6 },
  }),
  // ---------------- O KENAN VELHO (Santo Berço, a cela da Caverna Central — a miniatura e a HQ Parte 2): ~65 anos, pele
  // pálida de quem não vê o sol, olhos castanhos cansados e arregalados, olheiras fundas e rugas
  // KENAN aos 29 (Equipe Kelvin): olhar calmo e pesado, sobrancelha grossa, a marca fina na têmpora e o cavanhaque
  // ---------------- O SEGREDO NA FLORESTA (florestaProps.js): a Mariana da Equipe Kelvin e o trio mais novo da Equipe E
  face_mariana: face((g) => {
    g.lineCap = 'round';
    for (const s of [-1, 1]) { // as maçãs do rosto marcadas e a olheira de quem não dorme em missão
      g.strokeStyle = 'rgba(52,26,20,0.3)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(CX + s * 58, NOSE_Y - 8); g.quadraticCurveTo(CX + s * 46, NOSE_Y + 12, CX + s * 34, NOSE_Y + 18); g.stroke();
    }
  }, {
    skin: '#84563f',
    eye: { iris: '#2c1a12', irisLight: '#5a3a26', tilt: 0.1, lashes: true, lid: 3.8, h: 7 },
    brow: { angry: 6, thick: 4.6, color: '#1a1212' },
    mouth: { mouthW: 15, smile: -1, lip: 'rgba(92,34,36,0.7)', lipLine: '#33151a' },
  }),
  face_arthur_osnf: face((g) => {
    g.strokeStyle = 'rgba(96,52,40,0.28)'; g.lineWidth = 1.6; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 50, 113); g.lineTo(CX + s * 57, 117); g.stroke(); }
  }, {
    skin: '#c79f84',
    eye: { iris: '#4a2e1c', irisL: '#2f8a86', irisLight: '#6fb0a4', irisLightR: '#7a5034', tilt: 0.03 },
    brow: { angry: 3, thick: 6, color: '#3a2a21' },
    mouth: { mouthW: 14, smile: 1 },
    after: (g) => beardPaint(g, '#453329', { mustache: '#4d3a2e' }),
  }),
  face_joui_osnf: face(null, {
    skin: '#dfb798',
    eye: { iris: '#2a1a14', irisLight: '#5a3a2c', tilt: 0.12, h: 7 },
    brow: { angry: 1.5, thick: 4.2, color: '#1b191d' },
    mouth: { mouthW: 12, smile: 1.5 },
  }),
  face_cesar_osnf: face((g) => {
    for (const s of [-1, 1]) { // as olheiras fundas de quem vira a noite no computador
      const r = g.createRadialGradient(CX + s * 32, EYE_Y + 13, 3, CX + s * 32, EYE_Y + 13, 26);
      r.addColorStop(0, 'rgba(86,48,58,0.5)'); r.addColorStop(1, 'rgba(86,48,58,0)');
      g.fillStyle = r; g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 14, 24, 13, 0, 0, Math.PI * 2); g.fill();
    }
    stubble(g, 'rgba(30,24,24,0.26)', 1300, { y0: 144, y1: 220, w: 74 });
  }, {
    skin: '#d2a88c',
    eye: { iris: '#231713', irisLight: '#4a3228', tilt: -0.05, bags: true, h: 7 },
    brow: { angry: -2, thick: 4.4, color: '#1d1a1c' },
    mouth: { mouthW: 13, smile: -1.5 },
  }),
  face_miguel: face((g) => {
    g.lineCap = 'round';
    for (const s of [-1, 1]) { // o vinco entre as sobrancelhas, as maçãs e o maxilar marcados da arte
      g.strokeStyle = 'rgba(104,60,46,0.5)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(CX + s * 5, EYE_Y - 9); g.lineTo(CX + s * 7, EYE_Y - 25); g.stroke();
      g.strokeStyle = 'rgba(104,60,46,0.26)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(CX + s * 17, EYE_Y + 17); g.quadraticCurveTo(CX + s * 32, EYE_Y + 24, CX + s * 48, EYE_Y + 16); g.stroke();
      g.strokeStyle = 'rgba(104,60,46,0.12)'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(CX + s * 60, NOSE_Y - 2); g.quadraticCurveTo(CX + s * 52, NOSE_Y + 14, CX + s * 45, MOUTH_Y + 2); g.stroke();
    }
    g.strokeStyle = 'rgba(104,60,46,0.4)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(CX - 9, MOUTH_Y + 17); g.quadraticCurveTo(CX, MOUTH_Y + 21, CX + 9, MOUTH_Y + 17); g.stroke();
    stubble(g, 'rgba(40,30,28,0.16)', 700, { y0: 150, y1: 220, w: 70 });
  }, {
    skin: '#cf9f80',
    eye: { iris: '#3a2618', irisLight: '#7a5434', tilt: 0.03, h: 7.5 },
    brow: { angry: 6.5, thick: 7.5, color: '#1a1b1c' },
    mouth: { mouthW: 17, smile: 0.5 },
  }),
  face_kenan_jovem: face((g) => {
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.strokeStyle = 'rgba(96,58,48,0.24)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(CX + s * 17, EYE_Y + 17); g.quadraticCurveTo(CX + s * 32, EYE_Y + 25, CX + s * 48, EYE_Y + 16); g.stroke();
      g.strokeStyle = 'rgba(80,58,50,0.16)'; g.lineWidth = 12; // a barba rala do maxilar
      g.beginPath(); g.moveTo(CX + s * 66, MOUTH_Y - 8); g.quadraticCurveTo(CX + s * 54, MOUTH_Y + 26, CX + s * 16, MOUTH_Y + 36); g.stroke();
    }
    g.fillStyle = 'rgba(30,24,25,0.86)';
    g.beginPath(); g.moveTo(CX - 5, MOUTH_Y + 9); g.lineTo(CX + 5, MOUTH_Y + 9); g.lineTo(CX + 3, MOUTH_Y + 18);
    g.quadraticCurveTo(CX + 20, MOUTH_Y + 20, CX + 17, MOUTH_Y + 44); g.lineTo(CX - 17, MOUTH_Y + 44); g.quadraticCurveTo(CX - 20, MOUTH_Y + 20, CX - 3, MOUTH_Y + 18); g.fill();
  }, {
    skin: '#c69a7c',
    eye: { iris: '#3a2820', irisLight: '#6a4a34', tilt: 0 },
    brow: { angry: 5, thick: 8, color: '#1e191a' },
    mouth: { mouthW: 14 },
  }),
  face_kenan: face((g) => {
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const ring = g.createRadialGradient(CX + s * 32, EYE_Y + 12, 4, CX + s * 32, EYE_Y + 12, 30);
      ring.addColorStop(0, 'rgba(110,70,72,0.42)'); ring.addColorStop(1, 'rgba(110,70,72,0)');
      g.fillStyle = ring; g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 14, 28, 15, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(96,62,52,0.6)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(CX + s * 15, EYE_Y + 17); g.quadraticCurveTo(CX + s * 32, EYE_Y + 27, CX + s * 50, EYE_Y + 16); g.stroke(); // a bolsa do olho
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(CX + s * 56, EYE_Y + 2 + k * 5); g.lineTo(CX + s * 69, EYE_Y + 3 + k * 10); g.stroke(); } // pés de galinha
      g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(CX + s * 14, NOSE_Y + 4); g.quadraticCurveTo(CX + s * 32, MOUTH_Y - 12, CX + s * 34, MOUTH_Y + 10); g.stroke();
      g.strokeStyle = 'rgba(96,62,52,0.3)'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(CX + s * 58, EYE_Y + 32); g.quadraticCurveTo(CX + s * 54, MOUTH_Y - 14, CX + s * 46, MOUTH_Y + 14); g.stroke();
    }
    g.strokeStyle = 'rgba(96,62,52,0.5)'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(CX - 44 + k * 3, EYE_Y - 38 - k * 9); g.quadraticCurveTo(CX, EYE_Y - 46 - k * 9, CX + 44 - k * 3, EYE_Y - 38 - k * 9); g.stroke(); }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 5, EYE_Y - 8); g.lineTo(CX + s * 7, EYE_Y - 24); g.stroke(); }
  }, {
    skin: '#cdb7a0',
    eye: { iris: '#5a4030', irisLight: '#8a6a4c', sclera: '#e6dccb', tilt: -0.05 },
    brow: { angry: -3, thick: 6, color: '#a8a49c' },
    mouth: { mouthW: 13, smile: 0.35 },
  }),
  // ---------------- O PORTEIRO (Luzidio, Santo Berço — a arte do Livro de Regras e a graphic novel): pele cinza, olhos
  // todo pretos, uma faixa de cada olho descendo meio curva para a bochecha e uma terceira da boca até o queixo (wiki);
  // simpático: o sorriso de canto
  face_porteiro: face((g) => {
    g.fillStyle = 'rgba(10,10,12,0.94)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(CX + s * 26, EYE_Y + 6);
      g.quadraticCurveTo(CX + s * 30, EYE_Y + 46, CX + s * 50, EYE_Y + 82);
      g.lineTo(CX + s * 57, EYE_Y + 78);
      g.quadraticCurveTo(CX + s * 40, EYE_Y + 44, CX + s * 38, EYE_Y + 6);
      g.closePath(); g.fill();
    }
    g.beginPath(); g.moveTo(CX - 3, MOUTH_Y + 9); g.lineTo(CX + 3, MOUTH_Y + 9); g.lineTo(CX + 2, MOUTH_Y + 46); g.lineTo(CX - 2, MOUTH_Y + 46); g.closePath(); g.fill();
  }, {
    skin: '#8c9294',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: 0.03 },
    brow: { angry: 0, thick: 5, color: '#141416' },
    mouth: { mouthW: 13, smile: 0.5 },
  }),
  // ---------------- O HOTELEIRO (Luzidio, Santo Berço — a miniatura e a HQ Parte 2): uma listra curva sai de cada sobrancelha
  // testa acima e uma faixa passa embaixo dos olhos, de bochecha a bochecha, por cima do nariz
  // ---------------- O CARENTE na forma infantil: SEM ROSTO, só a pele com os cortes vermelhos cruzados (a miniatura da wiki)
  face_carente_menino: () => canvasTex(W, HT, (g) => {
    baseSkin(g, '#cfa390');
    const corte = (x0, y0, x1, y1, w) => { // a borda repuxada clara, a carne e o fundo escuro, afinando nas pontas
      const mx = (x0 + x1) / 2 + (y1 - y0) * 0.05, my = (y0 + y1) / 2 + (x1 - x0) * 0.05;
      const nx = (y1 - y0), ny = -(x1 - x0), L = Math.hypot(nx, ny) || 1;
      for (const [k, c] of [[1.9, 'rgba(240,206,190,0.75)'], [1.15, '#7d1720'], [0.5, '#2c060b']]) {
        g.fillStyle = c; g.beginPath(); g.moveTo(x0, y0);
        g.quadraticCurveTo(mx + (nx / L) * w * k, my + (ny / L) * w * k, x1, y1);
        g.quadraticCurveTo(mx - (nx / L) * w * k, my - (ny / L) * w * k, x0, y0); g.fill();
      }
    };
    for (const [x0, y0, x1, y1, w] of [[-62, -34, -24, 30, 6], [-14, -44, -52, 30, 6], [10, -46, 34, 34, 7], [52, -34, 4, 22, 6], [-40, 14, 44, 74, 8], [30, 26, -30, 88, 7], [58, 10, 30, 40, 4], [-66, 34, -36, 60, 4], [-6, 40, 6, 100, 5], [-30, 78, 34, 84, 4]]) corte(CX + x0, EYE_Y + y0, CX + x1, EYE_Y + y1, w);
  }, { wrap: true }),
  face_hoteleiro: face((g) => {
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(12,12,14,0.94)';
    g.lineWidth = 9;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 30, EYE_Y - 22); g.quadraticCurveTo(CX + s * 44, EYE_Y - 52, CX + s * 34, EYE_Y - 84); g.stroke(); }
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(CX - 82, EYE_Y + 10); g.quadraticCurveTo(CX - 38, EYE_Y + 25, CX, EYE_Y + 13); g.quadraticCurveTo(CX + 38, EYE_Y + 25, CX + 82, EYE_Y + 10); g.stroke();
    g.strokeStyle = 'rgba(50,56,56,0.5)'; g.lineWidth = 2.2; // ~42 anos: o vinco do sorriso
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 19, MOUTH_Y - 14); g.quadraticCurveTo(CX + s * 28, MOUTH_Y - 4, CX + s * 24, MOUTH_Y + 8); g.stroke(); }
  }, {
    skin: '#8b9190',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: -0.02 },
    brow: { angry: -2, thick: 1, color: '#8b9190' },
    mouth: { mouthW: 17, smile: 2.4 },
  }),
  // ---------------- O TAVERNEIRO (Luzidio, Santo Berço — o busto colorido da graphic novel Parte 2): pele cinza-esverdeada,
  // olhos todo pretos e uma faixa saindo de cada olho, descendo para fora até a bochecha (a faixa em arco da testa e o
  // bigodão são peças do modelo); sobrancelhas brancas
  face_taverneiro: face((g) => {
    g.fillStyle = 'rgba(10,10,12,0.94)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(CX + s * 22, EYE_Y + 4);
      g.quadraticCurveTo(CX + s * 34, EYE_Y + 34, CX + s * 56, EYE_Y + 60);
      g.lineTo(CX + s * 63, EYE_Y + 52);
      g.quadraticCurveTo(CX + s * 46, EYE_Y + 30, CX + s * 40, EYE_Y + 2);
      g.closePath(); g.fill();
    }
  }, {
    skin: '#7f8a84',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: -0.02 },
    brow: { angry: 0, thick: 1, color: '#7f8a84' }, // as sobrancelhas brancas são peças do modelo
    mouth: { mouthW: 12, smile: 0.3 },
  }),
  // ---------------- O MINERADOR (Luzidio, Santo Berço — a arte colorida da graphic novel Parte 2): pele cinza, olhos todo
  // pretos e as DUAS FAIXAS PRETAS que descem retas de baixo de cada olho até a barba; sobrancelhas ruivas
  face_minerador: face((g) => {
    g.fillStyle = 'rgba(10,10,12,0.94)';
    for (const s of [-1, 1]) {
      const x = CX + s * 32;
      g.beginPath();
      g.moveTo(x - 9, EYE_Y + 2); g.lineTo(x + 9, EYE_Y + 2);
      g.lineTo(x + 7, EYE_Y + 86); g.quadraticCurveTo(x, EYE_Y + 92, x - 7, EYE_Y + 86);
      g.closePath(); g.fill();
    }
  }, {
    skin: '#8e9096',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: 0.02 },
    brow: { angry: 1, thick: 7, color: '#a04a22' },
    mouth: { mouthW: 15, smile: 0.4 },
  }),
  // O MINERADOR EM FÚRIA (ep. 13; tools/blender/char_minerador_furia.py): o mesmo rosto, sem o sorriso — sobrancelhas
  // fechadas, a boca torta para baixo, veias vermelhas na testa e em volta dos olhos, e o olho direito (do jogador: o da
  // esquerda da textura) ferido pelo cristal da funda, com o brilho vermelho e o sangue escorrendo
  face_minerador_furia: face((g) => {
    g.fillStyle = 'rgba(10,10,12,0.94)';
    for (const s of [-1, 1]) {
      const x = CX + s * 32;
      g.beginPath();
      g.moveTo(x - 9, EYE_Y + 2); g.lineTo(x + 9, EYE_Y + 2);
      g.lineTo(x + 7, EYE_Y + 86); g.quadraticCurveTo(x, EYE_Y + 92, x - 7, EYE_Y + 86);
      g.closePath(); g.fill();
    }
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(200,24,12,0.75)';
    g.lineWidth = 2.2;
    for (const [x0, y0, dx, dy] of [[CX - 20, EYE_Y - 44, -16, -26], [CX + 18, EYE_Y - 42, 14, -28], [CX - 58, EYE_Y - 8, -18, -10], [CX + 58, EYE_Y - 6, 18, -12], [CX + 6, EYE_Y - 52, 4, -24]]) {
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + dx * 0.6 + 4, y0 + dy * 0.4, x0 + dx, y0 + dy); g.stroke();
    }
    const ex = CX - 32;
    const gl = g.createRadialGradient(ex, EYE_Y, 1, ex, EYE_Y, 22);
    gl.addColorStop(0, 'rgba(255,60,30,0.95)');
    gl.addColorStop(0.5, 'rgba(200,16,8,0.55)');
    gl.addColorStop(1, 'rgba(120,0,0,0)');
    g.fillStyle = gl;
    g.fillRect(ex - 24, EYE_Y - 24, 48, 48);
    g.strokeStyle = 'rgba(110,8,6,0.85)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(ex + 2, EYE_Y + 8); g.quadraticCurveTo(ex - 3, EYE_Y + 30, ex + 1, EYE_Y + 54); g.stroke();
  }, {
    skin: '#8e9096',
    eye: { iris: '#050506', irisLight: '#101012', sclera: '#0a0a0c', tilt: -0.08 },
    brow: { angry: 11, thick: 8, color: '#a04a22' },
    mouth: { mouthW: 15, smile: -0.7 },
  }),
  // o peito e a barriga à mostra: pele cinza com os pelos ruivo-escuros no peito e a linha que desce até o umbigo
  // (tubo do tronco: u = 0,5 na frente; no .glb o v = 0 é a linha de CIMA do canvas → a cintura fica em cima e o peito
  // embaixo; a barba cobre o alto do peito, então o que aparece é o meio do peito e a linha da barriga)
  skin_chest_minerador: () => canvasTex(256, 512, (g) => {
    g.fillStyle = '#8e9096'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 900; i++) { g.fillStyle = localRandom() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)'; g.fillRect(localRandom() * 256, localRandom() * 512, 3, 2); }
    let sd = 41;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const hairs = (cx, cy, rx, ry, n) => {
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2; const r = Math.sqrt(rnd());
        const x = cx + Math.cos(a) * rx * r; const y = cy + Math.sin(a) * ry * r;
        g.strokeStyle = rnd() < 0.5 ? 'rgba(96,52,34,0.32)' : 'rgba(70,40,28,0.28)'; g.lineWidth = 1;
        const dx = (x - cx) * 0.05 + (rnd() - 0.5) * 2.5;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx, y - 2, x + dx * 1.5, y - 5 - rnd() * 3); g.stroke();
      }
    };
    hairs(128, 372, 36, 52, 330); // o peito (entre os suspensórios)
    hairs(128, 262, 8, 56, 90); // a linha que desce pela barriga até o cinturão
  }),
  // a barba e o cabelo RUIVOS da HQ (os fios escuros e claros correndo para baixo)
  beard_minerador: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#a8481f'; g.fillRect(0, 0, 128, 128);
    g.lineWidth = 1;
    for (let i = 0; i < 650; i++) {
      g.strokeStyle = localRandom() < 0.5 ? 'rgba(90,30,12,0.5)' : 'rgba(240,150,90,0.35)';
      const x = localRandom() * 128; const y = localRandom() * 128;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 6, y + 4 + localRandom() * 5); g.stroke();
    }
  }, { wrap: true, repeat: [3, 2] }),
  // braços inteiros marcados pelas queimaduras (nas artes: pele cinza toda manchada de placas marrom-avermelhadas
  // com contorno escuro, como couro rachado), mais densas no antebraço
  arms_luzidio: () => canvasTex(256, 512, (g) => {
    let seed = 22;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#8e9096'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 260; i++) {
      const y = rnd() ** 0.8 * 512;
      if (rnd() > 0.35 + (y / 512) * 0.65) continue; // ombro com menos marcas
      const x = rnd() * 256;
      const r = 5 + rnd() * 14;
      const tone = rnd();
      g.fillStyle = tone < 0.4 ? 'rgba(118,84,74,0.85)' : tone < 0.75 ? 'rgba(138,104,92,0.8)' : 'rgba(98,70,64,0.85)';
      g.beginPath();
      for (let k = 0; k <= 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const rr = r * (0.75 + rnd() * 0.45);
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr * 0.8;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(44,26,24,0.6)'; g.lineWidth = 1.3; g.stroke();
    }
  }, { wrap: true }),

  // ---------------- DEUS DA MORTE: tendões de Lodo preto, espiral no peito, crânio com as faixas Luzidias
  // tendões: cordas fibrosas pretas e cinza, com as bordas de cada feixe mais claras (como nas artes)
  lodo_tendon: () => canvasTex(256, 256, (g) => tendonRopes(g, 256, 256), { wrap: true, repeat: [2, 1] }),
  // peito: os tendões se retorcem numa ESPIRAL, que brilha em vermelho (emissiveMap)
  lodo_chest: () => {
    const spiral = (g, glow) => {
      for (let k = 0; k < (glow ? 2 : 3); k++) {
        g.strokeStyle = glow ? (k ? 'rgba(255,120,90,0.9)' : 'rgba(255,40,30,0.95)') : k === 1 ? 'rgba(120,114,126,0.9)' : 'rgba(8,6,10,0.95)';
        g.lineWidth = glow ? (k ? 2 : 6) : k === 1 ? 3 : 8;
        g.beginPath();
        for (let t = 0; t < 1; t += 0.008) {
          const a = t * Math.PI * 7;
          const r = 5 + t * 78 + k * 2;
          const x = 256 + Math.cos(a) * r;
          const y = 186 + Math.sin(a) * r * 0.6; // no tronco o V cresce de baixo para cima: 186 ≈ meio do peito
          if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
    };
    const map = canvasTex(512, 256, (g) => { tendonRopes(g, 512, 256); spiral(g, false); }, { wrap: true });
    const emissiveMap = canvasTex(512, 256, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256);
      const grd = g.createRadialGradient(256, 186, 4, 256, 186, 90);
      grd.addColorStop(0, 'rgba(120,10,8,0.8)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(150, 100, 212, 156);
      spiral(g, true);
    }, { wrap: true });
    return { map, emissiveMap, emissive: 0xff3a2a };
  },
  face_skull: () => canvasTex(W, HT, (g) => {
    // crânio exposto (osso amarelado), órbitas fundas, nariz triangular e dentes; faixas Luzidias no osso
    g.fillStyle = '#d8d0bc'; g.fillRect(0, 0, W, HT);
    g.fillStyle = 'rgba(150,140,120,0.5)';
    for (let i = 0; i < 300; i++) g.fillRect(localRandom() * W, localRandom() * HT, 2, 2);
    g.fillStyle = '#060506';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 2, 22, 18, 0, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.moveTo(CX, 140); g.lineTo(CX - 11, 170); g.lineTo(CX + 11, 170); g.closePath(); g.fill();
    g.fillStyle = '#efe8d6';
    for (let i = -4; i <= 4; i++) { g.fillRect(CX + i * 9 - 3.5, 186, 7, 14); }
    g.strokeStyle = '#3a342c'; g.lineWidth = 1.5;
    g.strokeRect(CX - 40, 186, 80, 14);
    g.fillStyle = 'rgba(12,12,14,0.85)';
    g.fillRect(CX - 7, 0, 14, 128); // faixa preta vertical do topo do crânio até o nariz
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 30, EYE_Y + 18); g.lineTo(CX + s * 52, EYE_Y + 78); g.lineTo(CX + s * 62, EYE_Y + 72); g.lineTo(CX + s * 42, EYE_Y + 16); g.closePath(); g.fill(); }
  }, { wrap: true }),
  // CARNIÇAL: a caveira bege rachada, sem a faixa do Ferreiro, e o SÍMBOLO ESPIRAL aceso na testa (emissiveMap)
  face_skull_carnical: () => {
    const swirl = (g, glow) => {
      for (let k = 0; k < (glow ? 2 : 1); k++) {
        g.strokeStyle = glow ? (k ? 'rgba(255,150,120,0.9)' : 'rgba(255,40,30,1)') : '#4a0c0a';
        g.lineWidth = glow ? (k ? 1.5 : 4) : 6;
        g.beginPath();
        for (let t = 0; t < 1; t += 0.01) {
          const a = t * Math.PI * 6;
          const r = 2 + t * 22;
          const x = CX + Math.cos(a) * r, y = EYE_Y - 44 + Math.sin(a) * r;
          if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
    };
    const map = canvasTex(W, HT, (g) => {
      const rnd = seeded(213);
      g.fillStyle = '#cbb68f'; g.fillRect(0, 0, W, HT);
      g.fillStyle = 'rgba(110,84,56,0.45)';
      for (let i = 0; i < 400; i++) g.fillRect(rnd() * W, rnd() * HT, 2, 2);
      g.fillStyle = '#060508';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 2, 22, 18, 0, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.moveTo(CX, 140); g.lineTo(CX - 11, 170); g.lineTo(CX + 11, 170); g.closePath(); g.fill();
      g.fillStyle = '#e4d8bc';
      for (let i = -4; i <= 4; i++) g.fillRect(CX + i * 9 - 3.5, 186, 7, 14);
      g.strokeStyle = '#3a2c20'; g.lineWidth = 1.5; g.strokeRect(CX - 40, 186, 80, 14);
      // as rachaduras saindo do topo rompido
      g.strokeStyle = '#2a1e16'; g.lineWidth = 2;
      for (let c = 0; c < 9; c++) {
        let x = CX + (rnd() - 0.5) * 220, y = 0;
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 6; s++) { x += (rnd() - 0.5) * 26; y += 8 + rnd() * 12; g.lineTo(x, y); }
        g.stroke();
      }
      swirl(g, false);
    }, { wrap: true });
    const emissiveMap = canvasTex(W, HT, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, HT); swirl(g, true); }, { wrap: true });
    return { map, emissiveMap, emissive: 0xff3a2a };
  },

  // ---------------- JUAN (Henri): olho ESQUERDO perdido (buraco com cicatriz), o direito esbranquiçado, piercings na
  // boca e no olho, olheiras; torso cheio de cortes e frases tatuadas (menos o peito/braço esquerdo)
  // KEMI: pele negra, olhos âmbar, piercing no septo
  face_kemi: face((g) => {
    g.strokeStyle = '#c8c8d0'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(CX, NOSE_Y + 6, 5, 0.2, Math.PI - 0.2); g.stroke();
  }, {
    skin: '#573726',
    eye: { iris: '#b8801a', irisLight: '#f0b040', tilt: 0.02, lashes: true },
    brow: { angry: 3, thick: 4, color: '#2a1810' },
    mouth: { mouthW: 15, lip: 'rgba(60,30,26,0.6)' },
  }),
  // o top branco curto: malha canelada, encardido de poeira e sangue seco
  top_kemi: () => canvasTex(512, 256, (g) => {
    const rnd = seeded(61);
    g.fillStyle = '#e4ded0'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(150,140,120,0.16)'; g.lineWidth = 1;
    for (let x = 0; x < 512; x += 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    for (let i = 0; i < 18; i++) { // poeira e suor
      g.fillStyle = `rgba(140,120,90,${0.06 + rnd() * 0.1})`;
      g.beginPath(); g.ellipse(rnd() * 512, rnd() * 256, 10 + rnd() * 30, 6 + rnd() * 18, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 8; i++) { // respingos de sangue seco
      g.fillStyle = `rgba(110,30,24,${0.2 + rnd() * 0.25})`;
      g.beginPath(); g.arc(rnd() * 512, rnd() * 256, 1.5 + rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),
  // a calça cáqui larga: sarja grossa, joelhos gastos, costuras e terra na barra
  pants_kemi: () => canvasTex(256, 512, (g) => {
    const rnd = seeded(83);
    g.fillStyle = '#9c8c70'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(255,245,220,0.06)'; g.lineWidth = 1;
    for (let k = -512; k < 512; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); }
    const knee = g.createRadialGradient(128, 300, 0, 128, 300, 70);
    knee.addColorStop(0, 'rgba(210,195,160,0.25)'); knee.addColorStop(1, 'rgba(210,195,160,0)');
    g.fillStyle = knee; g.fillRect(0, 220, 256, 160);
    g.strokeStyle = 'rgba(60,48,32,0.45)'; g.lineWidth = 2; g.setLineDash([5, 3]);
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    g.setLineDash([]);
    const dirt = g.createLinearGradient(0, 400, 0, 512);
    dirt.addColorStop(0, 'rgba(70,52,34,0)'); dirt.addColorStop(1, 'rgba(70,52,34,0.4)');
    g.fillStyle = dirt; g.fillRect(0, 400, 256, 112);
    for (let i = 0; i < 24; i++) {
      g.fillStyle = `rgba(80,62,40,${0.1 + rnd() * 0.15})`;
      g.beginPath(); g.ellipse(rnd() * 256, rnd() * 512, 4 + rnd() * 14, 3 + rnd() * 8, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),
  // o casaco de pano marrom amarrado na cintura: a trama, as dobras escuras e a barra suja
  coat_kemi: () => canvasTex(512, 512, (g) => {
    const rnd = leather(g, 512, 512, '#5c3c26', 19, { dark: '28,14,6', light: '150,100,64', marks: 60 });
    g.strokeStyle = 'rgba(30,16,8,0.1)'; g.lineWidth = 1;
    for (let k = 0; k < 512; k += 3) { g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
    g.strokeStyle = 'rgba(190,150,100,0.35)'; g.lineWidth = 1.5; g.setLineDash([5, 4]);
    for (const x of [8, 504]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    g.setLineDash([]);
    for (let i = 0; i < 1200; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,220,180,0.04)' : 'rgba(0,0,0,0.06)'; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  }, { wrap: true }),
  // JAE (Park Jae-Yoon): pele clara, maquiagem preta esfumada forte em volta dos olhos escuros, batom vermelho e a pinta
  // falsa no queixo (lado esquerdo dela, x > 256) — referências "jae serio" e "jae rosto"
  face_jae: jaeFace(false),
  // o sorriso de canto debaixo do capuz (cena da Transformação, o gif)
  face_jae_grin: jaeFace(true),
  // DALMO (o Colosso): pele escura, olhar pesado, cicatriz na bochecha esquerda e no nariz, barba rala
  face_dalmo: face((g) => {
    g.strokeStyle = 'rgba(30,14,10,0.7)'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + 30, EYE_Y + 16); g.lineTo(CX + 50, EYE_Y + 44); g.stroke();
    g.beginPath(); g.moveTo(CX - 6, NOSE_Y - 18); g.lineTo(CX + 8, NOSE_Y - 6); g.stroke();
    g.fillStyle = 'rgba(20,10,8,0.35)';
    for (let i = 0; i < 260; i++) { const a = localRandom() * Math.PI; const r = 34 + localRandom() * 12; g.fillRect(CX + Math.cos(a) * r * 1.2, MOUTH_Y - 6 + Math.sin(a) * r * 0.75, 1.5, 1.5); }
  }, {
    skin: '#5a3a2a',
    eye: { iris: '#2a1a10', irisLight: '#4a3020', tilt: -0.04, w: 14, h: 6 },
    brow: { angry: 3, thick: 5, color: '#120c0a' },
    mouth: { mouthW: 17, lip: 'rgba(70,36,30,0.75)' },
  }),
  // tronco do Dalmo: pele escura cheia de cicatrizes das arenas (aparece no Colosso, sem a camisa)
  skin_torso_dalmo: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#5a3a2a'; g.fillRect(0, 0, 512, 256);
    const sh = g.createLinearGradient(0, 0, 0, 256);
    sh.addColorStop(0, 'rgba(255,220,190,0.06)'); sh.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = sh; g.fillRect(0, 0, 512, 256);
    // peitoral e barriga marcados
    g.strokeStyle = 'rgba(30,16,10,0.35)'; g.lineWidth = 4;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(256 + s * 46, 70, 44, 0.2, Math.PI - 0.2); g.stroke(); }
    g.beginPath(); g.moveTo(256, 40); g.lineTo(256, 200); g.stroke();
    // cicatrizes: riscos claros com borda escura
    let seed = 11;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 26; i++) {
      const x = r() * 512; const y = 20 + r() * 220; const len = 18 + r() * 50; const a = r() * Math.PI;
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(30,14,10,0.6)'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
      g.strokeStyle = 'rgba(150,100,80,0.75)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
  }, { wrap: true }),
  // cargo verde-musgo: costuras laterais, vincos de pano largo, o joelho rasgado (fendas desfiadas com a pele aparecendo)
  // e o pano franzido embaixo, por cima do coturno
  pants_dalmo: () => canvasTex(256, 256, (g) => {
    let seed = 41;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#3f4b35'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(20,26,16,0.22)' : 'rgba(110,120,90,0.15)'; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    for (let i = 0; i < 22; i++) {
      const x = rnd() * 256;
      const w = 4 + rnd() * 9;
      const grd = g.createLinearGradient(x - w, 0, x + w, 0);
      grd.addColorStop(0, 'rgba(18,24,14,0)'); grd.addColorStop(0.5, `rgba(18,24,14,${0.18 + rnd() * 0.2})`); grd.addColorStop(1, 'rgba(18,24,14,0)');
      g.fillStyle = grd; g.fillRect(x - w, rnd() * 80, w * 2, 256);
    }
    g.strokeStyle = 'rgba(20,24,14,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.moveTo(192, 0); g.lineTo(192, 256); g.stroke();
    // joelho rasgado: fendas horizontais irregulares, fios claros soltos
    {
      const cx = 128;
      const cy = 166;
      g.fillStyle = '#5c3c2a'; // a pele aparecendo pelo rasgo
      g.beginPath();
      for (let k = 0; k <= 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        const r = 1 + (k % 2 ? 0.28 : -0.08) * rnd();
        const px = cx + Math.cos(a) * 30 * r;
        const py = cy + Math.sin(a) * 13 * r;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
      // fios claros atravessando o buraco e a borda desfiada
      g.strokeStyle = 'rgba(214,204,176,0.9)'; g.lineWidth = 1.6;
      for (let k = 0; k < 5; k++) {
        const y = cy - 8 + k * 4;
        g.beginPath(); g.moveTo(cx - 30, y + rnd() * 2); g.quadraticCurveTo(cx, y + 3 + rnd() * 3, cx + 30, y + rnd() * 2); g.stroke();
      }
      g.lineWidth = 1;
      for (let k = 0; k < 30; k++) {
        const a = (k / 30) * Math.PI * 2;
        const px = cx + Math.cos(a) * 30;
        const py = cy + Math.sin(a) * 13;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 4, py + Math.sin(a) * 4 + 1); g.stroke();
      }
    }
    // franzido embaixo (o pano dobra em cima do coturno)
    for (let y = 205; y < 256; y += 9) {
      g.strokeStyle = 'rgba(16,20,12,0.5)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.08 + y) * 3); g.stroke();
    }
  }, { wrap: true }),
  // camisa social preta folgada: vincos verticais e repuxados (a camisa esticada na barriga), brilho fraco do tecido
  shirt_dalmo: () => canvasTex(512, 256, (g) => {
    let seed = 13;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#2d2c31'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 40; i++) {
      const x = rnd() * 512;
      const w = 4 + rnd() * 14;
      const dark = rnd() < 0.6;
      const grd = g.createLinearGradient(x - w, 0, x + w, 0);
      const c = dark ? '10,10,14' : '86,84,94';
      const a = dark ? 0.3 + rnd() * 0.25 : 0.15 + rnd() * 0.15;
      grd.addColorStop(0, `rgba(${c},0)`); grd.addColorStop(0.5, `rgba(${c},${a})`); grd.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grd;
      g.fillRect(x - w, 0, w * 2, 256);
    }
    // repuxados diagonais (tecido esticado)
    g.strokeStyle = 'rgba(12,12,16,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 512;
      const y = rnd() * 256;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 6, x + 24 + rnd() * 16, y + 4 + rnd() * 8); g.stroke();
    }
  }, { wrap: true }),
  // gola alta preta canelada (listras verticais)
  turtleneck_jae: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#1b191d'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      g.fillStyle = 'rgba(70,66,74,0.55)'; g.fillRect(x, 0, 2, 256);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 4, 0, 2, 256);
    }
  }, { wrap: true }),
  // sobretudo de couro vermelho: vincos verticais escuros, brilhos do couro e a costura do meio das costas (u = 0,5)
  coat_jae: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#a3192a'; g.fillRect(0, 0, 512, 512);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 512;
      const w = 3 + rnd() * 10;
      const y0 = rnd() * 200;
      const grd = g.createLinearGradient(x - w, 0, x + w, 0);
      const dark = rnd() < 0.6;
      const c = dark ? '70,6,16' : '214,70,80';
      const a = dark ? 0.25 + rnd() * 0.25 : 0.12 + rnd() * 0.12;
      grd.addColorStop(0, `rgba(${c},0)`); grd.addColorStop(0.5, `rgba(${c},${a})`); grd.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grd;
      g.fillRect(x - w, y0, w * 2, 512 - y0 * (0.3 + rnd() * 0.5));
    }
    g.fillStyle = 'rgba(60,4,12,0.6)'; g.fillRect(254, 0, 3, 512);
    g.fillStyle = 'rgba(220,90,100,0.25)'; g.fillRect(258, 0, 1, 512);
  }, { wrap: true }),
  // A FANTASMA: rosto todo enfaixado; só os olhos âmbar numa fenda de escuridão
  face_fantasma: () => canvasTex(W, HT, (g) => {
    const rnd = seeded(41);
    g.fillStyle = '#d6cab0'; g.fillRect(0, 0, W, HT);
    // as voltas de faixa sobrepostas, cada uma com a borda de cima sombreada e a trama fina
    for (let y = -10; y < HT; y += 16) {
      const tilt = (rnd() - 0.5) * 10;
      g.fillStyle = `rgba(${200 + rnd() * 30},${188 + rnd() * 26},${160 + rnd() * 24},0.9)`;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + tilt); g.lineTo(W, y + tilt + 15); g.lineTo(0, y + 15); g.fill();
      g.strokeStyle = 'rgba(100,80,55,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + tilt); g.stroke();
    }
    g.strokeStyle = 'rgba(120,100,70,0.12)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, HT); g.stroke(); }
    for (let i = 0; i < 16; i++) { // sujeira e sangue velho
      g.fillStyle = rnd() < 0.6 ? 'rgba(110,85,55,0.18)' : 'rgba(110,30,20,0.18)';
      g.beginPath(); g.ellipse(rnd() * W, rnd() * HT, 6 + rnd() * 18, 4 + rnd() * 10, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    // a fenda dos olhos: escuridão com as bordas da faixa puídas e os olhos âmbar brilhando lá dentro
    const slit = g.createLinearGradient(0, EYE_Y - 18, 0, EYE_Y + 16);
    slit.addColorStop(0, 'rgba(6,4,6,0.3)'); slit.addColorStop(0.25, '#060406'); slit.addColorStop(0.8, '#060406'); slit.addColorStop(1, 'rgba(6,4,6,0.3)');
    g.fillStyle = slit; g.fillRect(0, EYE_Y - 18, W, 34);
    g.strokeStyle = 'rgba(200,185,155,0.7)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 4) { // os fiapos soltos nas bordas da fenda
      g.beginPath(); g.moveTo(x, EYE_Y - 16); g.lineTo(x + rnd() * 3, EYE_Y - 16 + rnd() * 6); g.stroke();
      g.beginPath(); g.moveTo(x, EYE_Y + 14); g.lineTo(x + rnd() * 3, EYE_Y + 14 - rnd() * 5); g.stroke();
    }
    for (const s of [-1, 1]) {
      const glow = g.createRadialGradient(CX + s * 32, EYE_Y, 0, CX + s * 32, EYE_Y, 14);
      glow.addColorStop(0, 'rgba(255,190,60,0.55)'); glow.addColorStop(1, 'rgba(255,140,20,0)');
      g.fillStyle = glow; g.fillRect(CX + s * 32 - 14, EYE_Y - 14, 28, 28);
      g.fillStyle = '#f0a020'; g.beginPath(); g.ellipse(CX + s * 32, EYE_Y, 6, 4.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(CX + s * 32 + 1.5, EYE_Y - 1.2, 1.4, 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),
  // o sobretudo de couro marrom gasto: vincos, arranhões claros, as costuras pespontadas e a barra mais escura
  coat_fantasma: () => canvasTex(512, 512, (g) => {
    const rnd = leather(g, 512, 512, '#5e3e27', 77, { dark: '30,16,8', light: '170,120,80', marks: 70 });
    for (let i = 0; i < 40; i++) { // arranhões
      const x = rnd() * 512, y = rnd() * 512, a = rnd() * Math.PI, l = 6 + rnd() * 20;
      g.strokeStyle = `rgba(190,150,110,${0.15 + rnd() * 0.2})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.strokeStyle = 'rgba(200,160,110,0.4)'; g.lineWidth = 1.5; g.setLineDash([5, 4]);
    for (const x of [6, 250, 262, 506]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    g.setLineDash([]);
    const hem = g.createLinearGradient(0, 430, 0, 512);
    hem.addColorStop(0, 'rgba(25,14,6,0)'); hem.addColorStop(1, 'rgba(25,14,6,0.45)');
    g.fillStyle = hem; g.fillRect(0, 430, 512, 82);
    for (let i = 0; i < 1500; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,220,180,0.04)' : 'rgba(0,0,0,0.06)'; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  }, { wrap: true }),
  // a calça cargo marrom: o tecido grosso, o joelho gasto, as costuras laterais e os bolsos
  pants_fantasma: () => canvasTex(256, 512, (g) => {
    const rnd = seeded(91);
    g.fillStyle = '#4e3c2a'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(255,230,190,0.05)'; g.lineWidth = 1;
    for (let k = -512; k < 512; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); }
    const knee = g.createRadialGradient(128, 300, 0, 128, 300, 70);
    knee.addColorStop(0, 'rgba(150,120,85,0.22)'); knee.addColorStop(1, 'rgba(150,120,85,0)');
    g.fillStyle = knee; g.fillRect(0, 220, 256, 160);
    g.strokeStyle = 'rgba(30,20,10,0.5)'; g.lineWidth = 2;
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    g.strokeRect(20, 150, 40, 56); g.strokeRect(196, 150, 40, 56); // os bolsos laterais
    g.beginPath(); g.moveTo(20, 164); g.lineTo(60, 164); g.moveTo(196, 164); g.lineTo(236, 164); g.stroke();
    for (let i = 0; i < 20; i++) { // terra e poeira
      g.fillStyle = `rgba(90,70,45,${0.12 + rnd() * 0.15})`;
      g.beginPath(); g.ellipse(rnd() * 256, 300 + rnd() * 212, 4 + rnd() * 14, 3 + rnd() * 8, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),
  // as faixas de pano (braços, canelas e cabeça): a trama, as bordas desfiadas e a sujeira
  bandage_fantasma: () => canvasTex(256, 256, (g) => {
    const rnd = seeded(23);
    g.fillStyle = '#d8ccb2'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,100,70,0.16)'; g.lineWidth = 1;
    for (let k = 0; k < 256; k += 3) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke();
      g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke();
    }
    g.strokeStyle = 'rgba(95,75,50,0.45)'; g.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 2); g.stroke(); }
    for (let i = 0; i < 22; i++) {
      g.fillStyle = rnd() < 0.7 ? `rgba(120,95,60,${0.12 + rnd() * 0.18})` : `rgba(110,30,20,${0.12 + rnd() * 0.15})`;
      g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 5 + rnd() * 16, 3 + rnd() * 9, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),
  face_juan: face((g) => {
    // olho esquerdo arrancado: órbita escura com cicatriz e sangue seco
    g.fillStyle = '#2a0e0c';
    g.beginPath(); g.ellipse(CX + 32, EYE_Y, 17, 10, 0.08, 0, Math.PI * 2); g.fill();
    // ferida em CRUZ sobre o olho perdido (sangue escorrendo) e os pontos de metal que a costuram
    g.strokeStyle = 'rgba(150,20,24,0.9)'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + 32, EYE_Y - 34); g.lineTo(CX + 32, EYE_Y + 30); g.moveTo(CX + 8, EYE_Y - 6); g.lineTo(CX + 58, EYE_Y - 6); g.stroke();
    g.strokeStyle = 'rgba(120,10,14,0.6)'; g.lineWidth = 3;
    for (const dx of [-6, 2, 9]) { g.beginPath(); g.moveTo(CX + 32 + dx, EYE_Y + 28); g.lineTo(CX + 33 + dx, EYE_Y + 52 + localRandom() * 18); g.stroke(); }
    g.strokeStyle = '#c8c8d0'; g.lineWidth = 2;
    for (let k = 0; k < 5; k++) { const y = EYE_Y - 26 + k * 12; g.beginPath(); g.moveTo(CX + 25, y); g.lineTo(CX + 39, y + 3); g.stroke(); }
    // BOCA COSTURADA: grampos de metal verticais atravessando os lábios
    g.strokeStyle = '#d0d0d8'; g.lineWidth = 2.6;
    for (let k = -3; k <= 3; k++) { const x = CX + k * 5; g.beginPath(); g.moveTo(x, MOUTH_Y - 8); g.lineTo(x + 1, MOUTH_Y + 9); g.stroke(); }
    g.fillStyle = 'rgba(90,30,30,0.55)';
    for (let k = -3; k <= 3; k++) { for (const y of [MOUTH_Y - 9, MOUTH_Y + 10]) { g.beginPath(); g.arc(CX + k * 5, y, 1.6, 0, Math.PI * 2); g.fill(); } }
    // barba por fazer no queixo
    stubble(g, 'rgba(70,45,30,0.4)', 700, { y0: 175, y1: 225, w: 70 });
    // olheiras e respingos de sangue
    g.fillStyle = 'rgba(90,40,50,0.35)';
    g.beginPath(); g.ellipse(CX - 32, EYE_Y + 12, 16, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(140,16,20,0.55)';
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(CX - 80 + localRandom() * 160, 140 + localRandom() * 90, 1.5 + localRandom() * 2.5, 0, Math.PI * 2); g.fill(); }
    // "psycho" tatuado na lateral da cabeça
    g.fillStyle = 'rgba(25,20,24,0.85)'; g.font = 'italic 16px serif';
    g.fillText('psycho', CX - 175, 70);
  }, {
    skin: '#d8a888',
    eye: { iris: '#d8d4cc', irisLight: '#f4f2ee', irisL: '#2a0e0c', tilt: 0.1 },
    brow: { angry: 3, thick: 4.5, color: '#3a2412' },
    mouth: { mouthW: 17, smile: 5, smirk: 3, lip: 'rgba(150,60,60,0.4)' },
  }),
  skin_torso_juan: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#d8a888'; g.fillRect(0, 0, 512, 256);
    // frases sombrias tatuadas (como as dos Escriptas), menos no peito esquerdo (x entre 256 e 330 na frente)
    g.fillStyle = 'rgba(25,20,24,0.8)'; g.font = '10px serif';
    const L = 'sangue livre dor desejo novo começo não quero morrer correntes quebradas o diabo escuta ';
    for (let y = 14; y < 256; y += 13) {
      let x = (y % 26) - 10;
      while (x < 512) {
        const w = 90;
        if (!(x > 250 && x < 330)) g.fillText(L.slice((x + y) % 40, ((x + y) % 40) + 14), x, y);
        x += w;
      }
    }
    // cortes (vermelhos, alguns frescos)
    for (let i = 0; i < 22; i++) {
      const x = localRandom() * 512; const y = localRandom() * 256; const len = 10 + localRandom() * 28; const a = -1 + localRandom() * 2;
      g.strokeStyle = localRandom() < 0.5 ? 'rgba(170,30,34,0.85)' : 'rgba(120,50,46,0.7)'; g.lineWidth = 1.5 + localRandom() * 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
  }, { wrap: true }),
  arms_juan: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#d8a888'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(25,20,24,0.75)'; g.font = '10px serif';
    for (let y = 14; y < 256; y += 13) g.fillText('dor desejo liberdade sangue', (y * 3) % 40 - 20, y);
    g.fillStyle = 'rgba(140,16,20,0.5)';
    for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(localRandom() * 256, localRandom() * 256, 1 + localRandom() * 3, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true }),

  // ---------------- O DIABO (Juan Portador do Trono): sorriso enorme e dentado, olho preto de íris amarela (o outro
  // perdido, como o do Juan), nariz grande; torso com o símbolo de Sangue, boca vertical no umbigo e Sigilos de
  // Conhecimento DOURADOS brilhando no lado direito
  // (2026-12-22, pela arte completa ampliada): pele vermelho-escura, o olho direito ACESO em laranja e o outro perdido
  // (órbita preta), Sigilos na testa, o sorriso de dentes compridos cerrados de orelha a orelha
  face_diabo: () => {
    const sigil = (g, color) => {
      const rnd = seeded(5);
      g.fillStyle = color; g.font = 'bold 13px serif';
      for (let y = 52; y < 92; y += 13) for (let x = CX - 46; x < CX - 6; x += 12) g.fillText(SIGIL_SET[Math.floor(rnd() * SIGIL_SET.length)], x, y);
    };
    const eye = (g) => { // um risco de brasa sob a sobrancelha
      g.fillStyle = '#ff9a1e'; g.beginPath(); g.ellipse(CX - 32, EYE_Y + 3, 13, 5.5, 0.28, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff0b0'; g.beginPath(); g.arc(CX - 30, EYE_Y + 3, 3, 0, Math.PI * 2); g.fill();
    };
    const map = canvasTex(W, HT, (g) => {
      g.fillStyle = '#7e191c'; g.fillRect(0, 0, W, HT);
      const sh = g.createRadialGradient(CX, 126, 18, CX, 130, 170);
      sh.addColorStop(0, 'rgba(210,80,66,0.32)'); sh.addColorStop(1, 'rgba(30,0,4,0.45)');
      g.fillStyle = sh; g.fillRect(0, 0, W, HT);
      for (const sx of [-1, 1]) { // órbitas fundas e a sobrancelha de osso
        g.fillStyle = 'rgba(18,2,6,0.85)'; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 2, 23, 13, sx * -0.25, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#a83430'; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(CX + sx * 10, EYE_Y - 5); g.quadraticCurveTo(CX + sx * 34, EYE_Y - 20, CX + sx * 60, EYE_Y - 16); g.stroke();
        g.strokeStyle = 'rgba(40,4,8,0.8)'; g.lineWidth = 3; // a dobra da bochecha puxada pelo sorriso
        g.beginPath(); g.moveTo(CX + sx * 18, NOSE_Y - 4); g.quadraticCurveTo(CX + sx * 58, NOSE_Y - 2, CX + sx * 78, MOUTH_Y + 6); g.stroke();
      }
      eye(g); sigil(g, '#ffb42a');
      g.fillStyle = 'rgba(24,2,6,0.8)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(CX + sx * 7, NOSE_Y + 5, 4, 3, 0, 0, Math.PI * 2); g.fill(); }
      const y0 = MOUTH_Y - 14, wq = 72;
      const curve = (x) => -16 * (x / wq) ** 2; // os cantos sobem
      g.fillStyle = '#160306'; g.beginPath(); g.moveTo(CX - wq - 5, y0 - 18);
      for (let x = -wq; x <= wq; x += 6) g.lineTo(CX + x, y0 + curve(x) - 3);
      g.lineTo(CX + wq + 5, y0 - 18);
      for (let x = wq; x >= -wq; x -= 6) g.lineTo(CX + x, y0 + curve(x) + 34 * (1 - (x / wq) ** 4));
      g.closePath(); g.fill();
      g.fillStyle = '#d8c090';
      for (let i = -9; i <= 9; i++) { // dentes compridos cerrados: os de cima e os de baixo se encaixam
        const x = i * (wq / 10), top = y0 + curve(x), h = 31 * (1 - (x / wq) ** 4);
        g.beginPath(); g.moveTo(CX + x - 3.4, top); g.lineTo(CX + x + 3.4, top); g.lineTo(CX + x + 0.6, top + h * 0.6); g.fill();
        g.beginPath(); g.moveTo(CX + x + 0.4, top + h); g.lineTo(CX + x + 6.6, top + h); g.lineTo(CX + x + 3.6, top + h * 0.42); g.fill();
      }
      g.fillStyle = '#d8d8de'; // os piercings do Juan
      for (const [x, y] of [[CX + 62, 190], [CX + 66, 199], [CX + 60, 207]]) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); }
    });
    const emissiveMap = canvasTex(W, HT, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, HT); eye(g); sigil(g, '#c87a10'); });
    return { map, emissiveMap, emissive: 0xffffff };
  },
  // o tronco: fileiras de Sigilos no lado direito inteiro e uma faixa cruzando o alto do peito; o SÍMBOLO DE SANGUE
  // aceso em vermelho no esterno (a textura vai do quadril ao pescoço: desenha-se de cabeça para baixo)
  skin_torso_diabo: () => {
    const up = (g, fn) => { g.save(); g.translate(0, 256); g.scale(1, -1); fn(); g.restore(); };
    const sigils = (g, color) => up(g, () => {
      const rnd = seeded(7);
      g.fillStyle = color; g.font = 'bold 12px serif';
      const row = (y, x0, x1) => { for (let x = x0; x < x1; x += 10) if (rnd() < 0.93) g.fillText(SIGIL_SET[Math.floor(rnd() * SIGIL_SET.length)], x, y); };
      row(56, 198, 304); row(68, 194, 308);
      for (let y = 92; y < 246; y += 13) row(y, 150, 232 - Math.max(0, 6 - Math.abs(y - 180) / 8));
    });
    const sym = (g, color, w) => up(g, () => {
      g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round';
      g.beginPath(); g.moveTo(256, 74); g.lineTo(256, 116); g.moveTo(242, 90); g.lineTo(270, 90); g.moveTo(248, 80); g.lineTo(264, 101); g.moveTo(264, 80); g.lineTo(248, 101); g.stroke();
    });
    const map = canvasTex(512, 256, (g) => {
      g.fillStyle = '#8c1c1e'; g.fillRect(0, 0, 512, 256);
      const rnd = seeded(3); // fibras de músculo
      g.lineWidth = 1.5;
      for (let i = 0; i < 260; i++) { const x = rnd() * 512, y = rnd() * 256; g.strokeStyle = rnd() < 0.5 ? 'rgba(50,4,10,0.35)' : 'rgba(200,70,60,0.18)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 14, y + 10 + rnd() * 20); g.stroke(); }
      sigils(g, '#f0a828'); sym(g, '#ff3020', 5);
    }, { wrap: true });
    const emissiveMap = canvasTex(512, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); sigils(g, '#c87a10'); sym(g, '#ff2010', 5); }, { wrap: true });
    return { map, emissiveMap, emissive: 0xffffff };
  },
  // braço DIREITO: onde o Juan tinha as tatuagens, fileiras cerradas de Sigilos de Conhecimento acesos em dourado
  arms_diabo: () => {
    const sigils = (g, color) => {
      const rnd = seeded(11);
      g.fillStyle = color; g.font = 'bold 14px serif';
      for (let y = 22; y < 250; y += 15) for (let x = 2; x < 256; x += 12) if (rnd() < 0.94) g.fillText(SIGIL_SET[Math.floor(rnd() * SIGIL_SET.length)], x, y);
    };
    const map = canvasTex(256, 256, (g) => { g.fillStyle = '#7a181b'; g.fillRect(0, 0, 256, 256); sigils(g, '#f0a828'); }, { wrap: true });
    const emissiveMap = canvasTex(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); sigils(g, '#c87a10'); }, { wrap: true });
    return { map, emissiveMap, emissive: 0xffffff };
  },

  // ---------------- JOUI: cicatriz em X na bochecha esquerda
  face_mascarado: face((g) => {
    g.strokeStyle = '#8a3e36'; g.lineWidth = 3.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + 36, 142); g.lineTo(CX + 58, 166); g.moveTo(CX + 58, 142); g.lineTo(CX + 36, 166); g.stroke();
    stubble(g, 'rgba(25,20,15,0.3)', 800);
  }, {
    skin: '#d0a888',
    eye: { iris: '#2a1e18', irisLight: '#5a4030', tilt: 0.1 },
    brow: { angry: 6, thick: 6, color: '#0e0e10' },
    mouth: { mouthW: 13, smile: -1.5 },
  }),

  // ---------------- AGHATA: olhar provocador, presas
  face_vampira: face((g) => {
    // pintinha e tatuagem pequena no pescoço (parte de baixo do rosto)
    g.fillStyle = '#3a2420';
    g.beginPath(); g.arc(CX + 30, 184, 1.8, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#d6a68c',
    eye: { iris: '#2a1414', irisLight: '#7a2a30', w: 16, h: 8.5, tilt: 0.14, lid: 3.8 },
    brow: { angry: -1, thick: 4.5, arch: 4 },
    mouth: { mouthW: 15, smile: 5, smirk: 3, fangs: true, lip: 'rgba(160,50,60,0.45)' },
  }),
  arms_vampira: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#d6a68c';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(25,20,24,0.85)';
    g.lineWidth = 2;
    // sigilos de círculo e linhas (tatuagens rituais)
    for (let i = 0; i < 9; i++) {
      const x = 20 + localRandom() * 216;
      const y = 20 + localRandom() * 216;
      const r = 5 + localRandom() * 8; // sigilos menores e mais finos (a arte)
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r * 1.6); g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const x = localRandom() * 256, y = localRandom() * 256;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() > 0.5 ? 18 : 0), y + (localRandom() > 0.5 ? 0 : 18)); g.stroke();
    }
    // cicatrizes no antebraço
    g.strokeStyle = 'rgba(170,90,80,0.7)'; g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(100 + i * 9, 170); g.lineTo(108 + i * 9, 196); g.stroke(); }
  }, { wrap: true }),
  // CARINA LEONE: os olhos VERDES (wiki), semblante sereno; na Transformação (a Marca) os olhos ficam DOURADOS e brilham;
  // abrindo o Grimório de Arnaldo ficam COMPLETAMENTE BRANCOS (wiki)
  // MIA (Enigma do Medo): pele clara, olhos castanho-escuros (cânone); as SARDAS leves no nariz e nas bochechas são
  // PROPOSTA (a ruiva das artes); o sorriso de canto, de quem não desiste
  face_mia: face((g) => {
    let sd = 4242;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const s = rnd() < 0.5 ? -1 : 1;
      const x = CX + s * (8 + rnd() * 46);
      const y = EYE_Y + 16 + rnd() * 26 - Math.max(0, 30 - Math.abs(x - CX)) * 0.25;
      g.fillStyle = `rgba(${150 + rnd() * 30},${80 + rnd() * 20},${50 + rnd() * 20},${0.35 + rnd() * 0.25})`;
      g.beginPath(); g.arc(x, y, 1.1 + rnd() * 1.4, 0, Math.PI * 2); g.fill();
    }
  }, {
    skin: '#f0cdb4',
    eye: { iris: '#4a2a18', irisLight: '#8a5a38', w: 15, h: 8, tilt: 0.06, lid: 3, lashes: true },
    brow: { thick: 3.6, color: '#9a3e1c' },
    mouth: { mouthW: 12, smile: 4, lip: 'rgba(176,96,86,0.45)' },
  }),
  // JASER (Enigma do Medo; wiki "Jaser Strach"): os olhos COMPLETAMENTE VERDES, sem pupila (o brilho verde cobre a
  // pupila), a cara parada de quem já sabe tudo, e a CICATRIZ no símbolo do MEDO do lado direito (x < CX): a haste que
  // desce da testa pelo olho até a bochecha, o gancho em cima terminando num anel, o braço com o outro anel e a curva
  // de baixo (o desenho de public/sobre/elementos/medo.webp, simplificado)
  face_jaser: face((g) => {
    const x0 = CX - 34;
    const scar = (w, c) => {
      g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0 + 2, EYE_Y - 40); g.quadraticCurveTo(x0 - 4, EYE_Y + 4, x0 + 4, EYE_Y + 46); g.stroke(); // a haste
      g.beginPath(); g.moveTo(x0 + 2, EYE_Y - 40); g.bezierCurveTo(x0 + 26, EYE_Y - 52, x0 + 30, EYE_Y - 24, x0 + 12, EYE_Y - 18); g.stroke(); // o gancho
      g.beginPath(); g.moveTo(x0 - 1, EYE_Y + 14); g.quadraticCurveTo(x0 + 16, EYE_Y + 16, x0 + 22, EYE_Y + 30); g.stroke(); // o braço
      g.beginPath(); g.moveTo(x0 + 3, EYE_Y + 30); g.quadraticCurveTo(x0 - 18, EYE_Y + 34, x0 - 20, EYE_Y + 50); g.stroke(); // a curva de baixo
      g.beginPath(); g.arc(x0 + 12, EYE_Y - 18, 3.4, 0, Math.PI * 2); g.stroke(); // os anéis
      g.beginPath(); g.arc(x0 + 24, EYE_Y + 32, 3.2, 0, Math.PI * 2); g.stroke();
    };
    scar(4.2, 'rgba(150,62,56,0.55)');
    scar(1.6, 'rgba(226,150,140,0.7)');
    // as olheiras de quem não dorme
    g.fillStyle = 'rgba(90,60,80,0.16)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 9, 15, 5, 0, 0, Math.PI * 2); g.fill(); }
  }, {
    skin: '#ecd0bc',
    eye: { iris: '#1fae78', irisLight: '#9affd0', sclera: '#3ad8a0', glow: 'rgba(110,255,190,0.85)', w: 14, h: 7, tilt: -0.03, lid: 3.6 },
    brow: { thick: 3, color: '#141016' },
    mouth: { mouthW: 10, smile: -1, lip: 'rgba(160,96,96,0.4)' },
  }),
  face_carina: carinaFace({ iris: '#3a7a48', irisLight: '#7ac088' }),
  face_carina_gold: carinaFace({ iris: '#e0a820', irisLight: '#fff0a0', glow: 'rgba(255,214,90,0.45)' }),
  face_carina_white: carinaFace({ iris: '#f4f4f0', irisLight: '#ffffff', sclera: '#ffffff', glow: 'rgba(255,255,255,0.8)' }),
  // os BRAÇOS TATUADOS da Carina (wiki: "muitas tatuagens pelos dois braços"): traços de tinta preta — a juba e as
  // escamas do dragão que sobe das costas, estrelas e linhas
  arms_carina: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#e2b89c';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(22,20,26,0.85)';
    g.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) { // escamas em arco
      const x = 30 + localRandom() * 196, y = 30 + localRandom() * 196;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * 9, y + k * 5, 7, Math.PI, 0); g.stroke(); }
    }
    for (let i = 0; i < 5; i++) { // a juba: raios curvos em volta de um centro
      const x = 30 + localRandom() * 196, y = 30 + localRandom() * 196;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        g.beginPath(); g.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
        g.quadraticCurveTo(x + Math.cos(a + 0.4) * 12, y + Math.sin(a + 0.4) * 12, x + Math.cos(a) * 16, y + Math.sin(a) * 16); g.stroke();
      }
    }
    g.fillStyle = 'rgba(22,20,26,0.85)';
    for (let i = 0; i < 8; i++) { // estrelas pequenas
      const x = localRandom() * 256, y = localRandom() * 256, r = 3 + localRandom() * 3;
      g.beginPath();
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.fill();
    }
    for (let i = 0; i < 18; i++) {
      const x = localRandom() * 256, y = localRandom() * 256;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + (localRandom() - 0.5) * 10); g.stroke();
    }
  }, { wrap: true }),
  // BEATRICE PORTINARI: as SARDAS (rosto, mais nas bochechas e no nariz arrebitado), olhos castanhos, semblante gentil
  // miniaturas de Desconjuração (wiki): sardas de muitos tamanhos nas maçãs e no nariz, olhos castanho-escuros cansados, sobrancelha
  // escura caída para o meio e a boca séria
  face_beatrice: face((g) => {
    sardas(g, 169, 230, (rnd) => { const s = rnd() < 0.5 ? -1 : 1; return [CX + s * (4 + rnd() * 74), EYE_Y + 14 + rnd() * 44]; }, (x, y) => Math.abs(y - MOUTH_Y) < 9 && Math.abs(x - CX) < 24);
    sardas(g, 170, 26, (rnd) => [CX - 70 + rnd() * 140, 60 + rnd() * 44], () => false);
    g.strokeStyle = 'rgba(120,64,48,0.5)'; g.lineWidth = 1.4; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 18, EYE_Y + 11); g.quadraticCurveTo(CX + s * 32, EYE_Y + 17, CX + s * 46, EYE_Y + 10); g.stroke(); }
  }, {
    skin: '#cf9f86',
    eye: { iris: '#33241a', irisLight: '#5e4632', w: 15, h: 8, tilt: 0.0, lid: 3.4, lashes: true },
    brow: { angry: 1.6, thick: 5.4, color: '#2a1b13' },
    mouth: { mouthW: 13, smile: -2, lip: 'rgba(150,80,72,0.6)', lipLine: '#5a2c26' },
  }),
  // o colo sardento no V da blusa
  skin_beatrice_colo: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#cf9f86'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,64,48,0.45)'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 10, 44); g.quadraticCurveTo(128 + s * 60, 34, 128 + s * 118, 18); g.stroke(); }
    g.beginPath(); g.moveTo(128, 60); g.lineTo(128, 130); g.stroke();
    sardas(g, 44, 150, (rnd) => [rnd() * 256, rnd() * 256], () => false);
  }),
  face_beatrice_existida: face((g) => {
    const rnd = seeded(1690);
    g.fillStyle = 'rgba(24,18,20,0.75)';
    g.font = 'italic 11px serif';
    const words = ['saber', 'tudo', 'é', 'perder', 'lembra', 'de', 'mim', 'Beatrice', 'eu', 'era', 'marcada', 'Lilian'];
    for (let i = 0; i < 70; i++) {
      const x = 40 + rnd() * 430, y = 20 + rnd() * 230;
      if (Math.abs(y - EYE_Y) < 14 && Math.abs(Math.abs(x - CX) - 32) < 24) continue;
      g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 0.6); g.fillText(words[Math.floor(rnd() * words.length)], 0, 0); g.restore();
    }
    g.fillStyle = 'rgba(255,214,90,0.5)';
    g.beginPath(); g.ellipse(CX, MOUTH_Y + 1, 12, 3, 0, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#c8c4b8',
    eye: { iris: '#f4f0e0', irisLight: '#ffffff', sclera: '#f8f6ee', glow: 'rgba(255,214,90,0.55)', w: 15, h: 9, lid: 2.6 },
    brow: { angry: 1, thick: 3, color: '#5a4a40' },
    mouth: { mouthW: 13, smile: -1, lip: 'rgba(60,40,40,0.5)' },
  }),
  skin_beatrice_existida: () => canvasTex(256, 256, (g) => {
    const rnd = seeded(1691);
    g.fillStyle = '#c8c4b8'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(24,18,20,0.7)';
    g.font = 'italic 10px serif';
    const words = ['saber', 'tudo', 'perder', 'lembra', 'mim', 'marcada', 'Orpheu', 'Dante', 'Clara', 'Lilian', 'Kian'];
    for (let i = 0; i < 60; i++) {
      g.save(); g.translate(rnd() * 256, rnd() * 256); g.rotate((rnd() - 0.5) * 0.8); g.fillText(words[Math.floor(rnd() * words.length)], 0, 0); g.restore();
    }
    g.strokeStyle = 'rgba(90,80,80,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(rnd() * 256, rnd() * 256); g.lineTo(rnd() * 256, rnd() * 256); g.stroke(); }
  }, { wrap: true, repeat: [2, 2] }),
  // O CASAL CARVALHO (wiki "Fernando Carvalho" / "Luciano Carvalho"): o MESMO rosto (o corpo é o do Luciano), negro,
  // barba rala e a cicatriz abaixo do olho direito (o tiro do Devorado, ep. 14). Só os OLHOS mudam: ROSA quando o
  // Fernando está no controle (sobrancelha aflita, gentil), AMARELOS quando é o Luciano (sobrancelha fechada, sério)
  face_fernando: carvalhoFace('#ff6ab8', '#ffb0dc', { angry: -0.6, thick: 3.4, color: '#1c1410' }, 2),
  face_luciano: carvalhoFace('#e8b818', '#fff07a', { angry: 1.6, thick: 3.8, color: '#1c1410' }, -1),
  // ---------------- TRISTAN MONTEIRO (Desconjuração; wiki "Tristan Monteiro" + a miniatura e a arte promocional): pele
  // clara, olhos escuros, barba rala, e as QUEIMADURAS das missões antigas nos braços e no peito (manchas rosadas de
  // pele repuxada, com a borda mais escura) — o rosto fica limpo, só uma queimada subindo do pescoço do lado direito
  face_tristan: face((g) => {
    stubble(g, 'rgba(44,32,26,0.4)', 2600, { y0: 146, y1: 230, w: 84 });
    g.strokeStyle = 'rgba(96,52,40,0.5)'; g.lineWidth = 1.5; g.lineCap = 'round'; // o olhar cansado: a bolsa e o risco do lado do olho
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 16, EYE_Y + 12); g.quadraticCurveTo(CX + s * 32, EYE_Y + 19, CX + s * 48, EYE_Y + 11); g.stroke(); g.beginPath(); g.moveTo(CX + s * 54, EYE_Y + 4); g.lineTo(CX + s * 61, EYE_Y + 9); g.stroke(); }
    peleRepuxada(g, [[CX + 104, 232, 30, 17, -0.5]], seeded(3));
  }, {
    skin: '#d0a088',
    eye: { iris: '#2c241c', irisLight: '#57483a', w: 14, h: 7, tilt: -0.02, lid: 3 },
    brow: { angry: 0.6, thick: 5.6, color: '#2a1c14' },
    mouth: { mouthW: 15, smile: 3, smirk: 2, lip: 'rgba(140,72,62,0.55)', lipLine: '#5a2c24' },
  }),
  // tronco, por (ângulo, altura) como o do Kian: as manchas da clavícula, do V da regata e dos ombros
  skin_torso_tristan: () => canvasTex(512, 512, (g) => {
    const P = (a, z, rx, ry, r) => [(0.5 + a / (Math.PI * 2)) * 512, (0.78 - z) / 0.86 * 512, rx, ry, r];
    g.fillStyle = '#d0a088'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(110,62,48,0.5)'; g.lineWidth = 2.2; g.lineCap = 'round';
    const L = (...p) => { g.beginPath(); p.forEach(([a, z], i) => { const [x, y] = P(a, z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); };
    for (const s of [-1, 1]) { L([s * 0.12, 0.56], [s * 0.6, 0.6], [s * 1.2, 0.62]); L([s * 0.14, 0.7], [s * 0.1, 0.6]); L([s * 0.05, 0.38], [s * 0.4, 0.365], [s * 0.9, 0.4]); }
    L([0, 0.53], [0, 0.38]);
    peleRepuxada(g, [P(0.62, 0.63, 30, 22, 0.6), P(-0.55, 0.6, 26, 14, -0.4), P(0.42, 0.5, 13, 9, 0.3), P(-0.36, 0.49, 12, 9, -0.6), P(1.3, 0.5, 34, 18, 0.2), P(-1.4, 0.44, 24, 26, 0)], seeded(11));
  }, { wrap: true }),
  // braços: a mancha comprida por fora, do ombro ao cotovelo, e a do antebraço
  arms_tristan: () => canvasTex(512, 1024, (g) => {
    g.fillStyle = '#d0a088'; g.fillRect(0, 0, 512, 1024);
    g.strokeStyle = 'rgba(110,62,48,0.4)'; g.lineWidth = 3; g.lineCap = 'round';
    for (const [x, y, x2, y2] of [[300, 300, 330, 380], [230, 470, 290, 484], [250, 640, 262, 760], [210, 690, 216, 780]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + 12, (y + y2) / 2, x2, y2); g.stroke(); }
    peleRepuxada(g, [[395, 250, 70, 150, 0.12], [120, 330, 62, 105, -0.2], [360, 620, 78, 92, 0.3], [150, 760, 60, 80, -0.3], [470, 880, 40, 40, 0]], seeded(23));
  }, { wrap: true }),
  // ---------------- IVETE BEICUR (Desconjuração; wiki + a arte promocional): entre 50 e 60 anos, pele morena clara e
  // marcada (pés de galinha, as linhas do nariz à boca, a testa), olhos escuros e semicerrados, sobrancelha fina e
  // batom escuro
  face_ivete: face((g) => {
    g.strokeStyle = 'rgba(110,64,44,0.5)';
    g.lineWidth = 1.3;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) { // pés de galinha
        g.beginPath(); g.moveTo(CX + s * 50, EYE_Y - 4 + k * 5); g.lineTo(CX + s * (62 + k * 2), EYE_Y - 8 + k * 7); g.stroke();
      }
      g.beginPath(); g.moveTo(CX + s * 16, EYE_Y + 30); g.quadraticCurveTo(CX + s * 30, MOUTH_Y - 8, CX + s * 24, MOUTH_Y + 8); g.stroke(); // nariz → boca
      g.beginPath(); g.moveTo(CX + s * 30, EYE_Y + 10); g.quadraticCurveTo(CX + s * 40, EYE_Y + 18, CX + s * 46, EYE_Y + 12); g.stroke(); // olheira
    }
    for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(CX - 34, EYE_Y - 44 - k * 8); g.quadraticCurveTo(CX, EYE_Y - 48 - k * 8, CX + 34, EYE_Y - 44 - k * 8); g.stroke(); } // a testa
  }, {
    skin: '#d6a688',
    eye: { iris: '#2a1c16', irisLight: '#5a3e30', w: 14, h: 6, tilt: 0.06, lid: 3.6, lashes: true, bags: true },
    brow: { angry: 1.2, thick: 2.6, color: '#8a8480' },
    mouth: { mouthW: 13, smile: 0, smirk: 1.5, lip: 'rgba(90,30,36,0.75)' },
  }),
  // o braço DIREITO com a TATUAGEM da insígnia dos Gaudérios Abutres (cânone: no braço direito, a mesma do pescoço do
  // Arthur): o abutre de asas abertas com a faixa, e o resto do antebraço fechado com rosas e traços (a arte
  // promocional). O desenho exato da insígnia é PROPOSTA
  arms_ivete: () => canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#d6a688'; g.fillRect(0, 0, w, h);
    const rnd = seeded(211);
    const ink = 'rgba(28,24,30,0.88)';
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 2.4;
    const vulture = (cx, cy, sc) => {
      g.save(); g.translate(cx, cy); g.scale(sc, sc);
      for (const s of [-1, 1]) { // as asas abertas em penas
        for (let k = 0; k < 6; k++) {
          g.beginPath(); g.moveTo(s * 8, -4 + k * 2); g.quadraticCurveTo(s * (24 + k * 6), -24 + k * 6, s * (40 + k * 4), -6 + k * 9); g.stroke();
        }
      }
      g.beginPath(); g.ellipse(0, 4, 8, 14, 0, 0, Math.PI * 2); g.fill(); // o corpo
      g.beginPath(); g.arc(0, -14, 5, 0, Math.PI * 2); g.fill(); // a cabeça careca
      g.beginPath(); g.moveTo(0, -12); g.lineTo(5, -6); g.lineTo(-1, -9); g.fill(); // o bico
      g.beginPath(); g.moveTo(-26, 26); g.quadraticCurveTo(0, 34, 26, 26); g.lineTo(26, 36); g.quadraticCurveTo(0, 44, -26, 36); g.closePath(); g.stroke(); // a faixa
      g.restore();
    };
    vulture(128, 130, 1.6);
    vulture(128, 380, 1.4);
    for (let i = 0; i < 9; i++) { // rosas
      const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 6;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x, y, r - k * 3, rnd() * 3, rnd() * 3 + 4.4); g.stroke(); }
    }
    for (let i = 0; i < 26; i++) { // traços e espinhos
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 8, x + 4 + rnd() * 16, y + 16 + rnd() * 10); g.stroke();
    }
  }, { wrap: true }),
  // a JAQUETA JEANS gasta (arte promocional de Desconjuração): azul desbotado, a trama diagonal, costuras amarelas,
  // partes mais claras de desgaste e uns rasgos
  denim_ivete: () => canvasTex(512, 512, (g, w, h) => {
    const rnd = seeded(212);
    g.fillStyle = '#5a7c9e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(30,50,80,0.18)'; g.lineWidth = 1;
    for (let i = -h; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } // a sarja
    for (let i = 0; i < 3000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(10,20,40,0.07)'; g.fillRect(rnd() * w, rnd() * h, 2, 1); }
    for (let i = 0; i < 10; i++) { // desbotado
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.save(); g.translate(rnd() * w, rnd() * h); g.scale(30 + rnd() * 50, 20 + rnd() * 40);
      grd.addColorStop(0, 'rgba(200,220,235,0.28)'); grd.addColorStop(1, 'rgba(200,220,235,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.strokeStyle = 'rgba(214,170,80,0.75)'; g.lineWidth = 2; g.setLineDash([6, 4]);
    for (const x of [96, 256, 416]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.setLineDash([]);
    for (let i = 0; i < 5; i++) { // rasgos
      const x = rnd() * w, y = rnd() * h;
      g.fillStyle = 'rgba(230,236,240,0.85)'; g.fillRect(x, y, 18 + rnd() * 14, 3);
      g.fillStyle = 'rgba(230,236,240,0.6)'; g.fillRect(x + 2, y + 5, 14, 2);
    }
  }, { wrap: true }),
  // a camisa social branca do casal com as MANGAS de FLORES vinho (as artes da HQ e da campanha): flores de cinco pétalas
  // com o miolo claro, espalhadas, e folhinhas escuras
  sleeve_carvalho: () => canvasTex(256, 256, (g) => { // as flores vinho grandes e juntas da manga (artes do Fernando); dá a volta sem emenda
    g.fillStyle = '#e4e0d9';
    g.fillRect(0, 0, 256, 256);
    const rnd = seeded(178), ps = [];
    for (let t = 0; t < 900 && ps.length < 17; t++) {
      const x = rnd() * 256, y = rnd() * 256, r = 19 + rnd() * 13;
      const d = (a, b) => { const q = Math.abs(a - b); return Math.min(q, 256 - q); };
      if (ps.every((q) => Math.hypot(d(q.x, x), d(q.y, y)) > (q.r + r) * 0.92)) ps.push({ x, y, r, rot: rnd() * 6.28 });
    }
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) for (const { x, y, r, rot } of ps) {
      g.save(); g.translate(x + ox, y + oy); g.rotate(rot);
      g.fillStyle = '#2c1016';
      for (const a of [0.6, 2.7, 4.4]) { g.beginPath(); g.ellipse(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, r * 0.42, r * 0.17, a, 0, Math.PI * 2); g.fill(); } // folhinhas
      for (let p = 0; p < 5; p++) {
        const a = p * 1.2566;
        g.fillStyle = '#571223'; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.46, r * 0.36, a, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#e4e0d9'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25); g.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); g.stroke();
      }
      g.fillStyle = '#e9cfd2'; g.beginPath(); g.arc(0, 0, r * 0.15, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }, { wrap: true, repeat: [2, 2] }),
  // RUBENS NALUTI: pardo, olhos CASTANHOS (wiki), o rosto sério e fechado de quem fala por palavras-chave
  // ---------------- DAMIR LUKIC (wiki: careca, pálido, o TAPA-OLHO preto sobre o olho direito; o esquerdo castanho,
  // as sobrancelhas finas e o ar de deboche)
  // (2026-12-25) o tapa-olho é malha e fica no olho ESQUERDO dele, como nas miniaturas: aqui só a sombra da órbita
  face_damir: face((g) => {
    g.fillStyle = 'rgba(40,20,20,0.35)';
    g.beginPath(); g.ellipse(CX + 33, EYE_Y + 2, 24, 19, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(130,80,66,0.5)'; g.lineWidth = 1.5;
    for (const s of [-1, 1]) { // o vinco do sorriso e os pés de galinha
      g.beginPath(); g.moveTo(CX + s * 20, 146); g.quadraticCurveTo(CX + s * 34, 162, CX + s * 28, 182); g.stroke();
      if (s < 0) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CX + s * 56, EYE_Y - 3 + k * 5); g.lineTo(CX + s * 67, EYE_Y - 7 + k * 7); g.stroke(); }
    }
    g.fillStyle = 'rgba(196,96,84,0.22)'; g.beginPath(); g.ellipse(CX, EYE_Y + 26, 15, 11, 0, 0, Math.PI * 2); g.fill(); // o nariz corado
  }, {
    skin: '#dcb9a2',
    eye: { iris: '#2f6470', irisLight: '#6fa8b0', w: 14, h: 6.5, tilt: 0.07, lid: 4 },
    brow: { angry: 0.9, thick: 3.6, color: '#4a3a34' },
    mouth: { mouthW: 19, smile: 5, smirk: true, teeth: true, lip: 'rgba(140,70,70,0.6)' },
  }),
  // ---------------- DAMIR NO HEXATOMBE (o Sacrifício da Culpa; artes "Damir Lukic em Hexatombe"): sem o tapa-olho — a
  // CICATRIZ de Calamidade cruzando o rosto por cima do olho direito (esbranquiçado), o rosto sujo de SANGUE seco
  // escorrendo da testa, cortes nas maçãs e o cansaço fundo embaixo dos olhos
  face_damir_hex: face((g) => {
    g.fillStyle = 'rgba(214,208,200,0.8)'; // o olho direito (sob a cicatriz) esbranquiçado
    g.beginPath(); g.ellipse(CX - 32, EYE_Y - 1, 6.5, 6, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(150,80,74,0.8)'; g.lineWidth = 5; g.lineCap = 'round'; // a cicatriz, da testa à bochecha
    g.beginPath(); g.moveTo(CX - 62, EYE_Y - 44); g.quadraticCurveTo(CX - 34, EYE_Y, CX - 8, EYE_Y + 46); g.stroke();
    g.strokeStyle = 'rgba(236,196,180,0.7)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(CX - 60, EYE_Y - 44); g.quadraticCurveTo(CX - 32, EYE_Y - 1, CX - 6, EYE_Y + 45); g.stroke();
    g.fillStyle = 'rgba(70,40,40,0.22)'; // o cansaço
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(CX + s * 32, EYE_Y + 13, 19, 6, 0, 0, Math.PI * 2); g.fill(); }
    g.lineCap = 'round'; // o sangue seco escorrendo da testa e do nariz
    const rnd = seeded(77);
    for (let i = 0; i < 7; i++) {
      const x = CX - 70 + rnd() * 140; const y0 = 30 + rnd() * 30; const l = 40 + rnd() * 90;
      g.strokeStyle = `rgba(${110 + rnd() * 40 | 0},12,18,${0.55 + rnd() * 0.3})`; g.lineWidth = 2 + rnd() * 3;
      g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + (rnd() - 0.5) * 10, y0 + l * 0.5, x + (rnd() - 0.5) * 8, y0 + l); g.stroke();
    }
    g.strokeStyle = 'rgba(120,14,20,0.75)'; g.lineWidth = 2;
    for (const [x, y] of [[CX + 50, EYE_Y + 30], [CX - 48, EYE_Y + 52]]) { g.beginPath(); g.moveTo(x - 9, y - 3); g.lineTo(x + 9, y + 3); g.stroke(); }
  }, {
    skin: '#d8b8a2',
    eye: { iris: '#4a3020', irisLight: '#7a5434', w: 14, h: 6, tilt: 0.06, lid: 4 },
    brow: { angry: 0.2, thick: 2.6, color: '#6a5444' },
    mouth: { mouthW: 13, smile: -2, lip: 'rgba(140,60,60,0.55)' },
  }),
  // o PEITO NU do Damir no Hexatombe (o blazer aberto sem camisa): a pele pálida, os furos dos Vampiros e a grande
  // FERIDA do ESTIGMA DA CULPA no meio do peito (o alto da tela é a cintura no UV do tronco)
  torso_damir_hex: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#d8b8a2'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(41);
    for (let i = 0; i < 26; i++) { // os furos das perfurações (a dama de ferro e as mordidas)
      const x = rnd() * 256, y = rnd() * 256;
      g.fillStyle = 'rgba(90,10,16,0.85)'; g.beginPath(); g.arc(x, y, 2 + rnd() * 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(130,16,22,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y + 8 + rnd() * 16); g.stroke();
    }
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { // os cortes
      const x = rnd() * 256, y = rnd() * 256, a = (rnd() - 0.5) * 1.4, l = 16 + rnd() * 30;
      g.strokeStyle = 'rgba(140,20,26,0.7)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // a FERIDA do estigma: o rasgo vertical aberto no meio do peito, com a carne viva e o sangue escorrendo
    const cx = 128, cy = 175; // a frente (u = 0,5), no meio do peito
    const grd = g.createRadialGradient(cx, cy, 4, cx, cy, 46);
    grd.addColorStop(0, 'rgba(60,0,6,0.95)'); grd.addColorStop(0.45, 'rgba(150,14,22,0.9)'); grd.addColorStop(1, 'rgba(150,14,22,0)');
    g.fillStyle = grd; g.beginPath(); g.ellipse(cx, cy, 22, 46, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2a0004'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy - 34); g.quadraticCurveTo(cx + 6, cy, cx - 2, cy + 34); g.stroke();
    g.strokeStyle = 'rgba(130,10,18,0.8)'; g.lineWidth = 3;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(cx - 10 + k * 7, cy - 30); g.lineTo(cx - 12 + k * 7, cy - 70 - rnd() * 40); g.stroke(); }
  }, { wrap: true }),
  // ---------------- CAÍTO ROCHA (o Sacrifício da PSIKOLERA; wiki e artes "Caíto Rocha"): pálido, o DELINEADOR preto
  // borrado escorrendo, olhos escuros de quem não dorme, o piercing na sobrancelha e no lábio e o ESTIGMA DO RANCOR (a
  // marca vermelha) na testa
  face_caito: face((g) => caitoFace(g, false), CAITO_FACE),
  // ÓDIO SUPRIMIDO: a esclera PRETA com a íris VERMELHA, os dentes afiados à mostra, o sangue cristalizado escorrendo
  face_caito_odio: face((g) => caitoFace(g, true), { ...CAITO_FACE, eye: { ...CAITO_FACE.eye, iris: '#e01010', irisLight: '#ff5a40', sclera: '#0a0606', glow: 'rgba(255,30,20,0.6)' }, mouth: { mouthW: 20, smile: 6, lip: 'rgba(120,8,14,0.95)' } }),
  // os braços de fora (a camiseta sem manga por baixo das munhequeiras): pele pálida com arranhões
  arm_caito: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#e8cdb8'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(19);
    g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const x = rnd() * 256, y = rnd() * 256, a = (rnd() - 0.5) * 0.8, l = 10 + rnd() * 14;
      g.strokeStyle = 'rgba(190,110,100,0.5)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }, { wrap: true }),
  // ÓDIO SUPRIMIDO: os braços abrem em CORTES profundos e o sangue CRISTALIZA (os riscos escuros com o brilho vermelho)
  arm_caito_odio: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#d8b4a4'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(66);
    g.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const x = rnd() * 256, y = rnd() * 256, a = (rnd() - 0.5) * 0.5, l = 30 + rnd() * 50;
      g.strokeStyle = 'rgba(40,0,4,0.95)'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      g.strokeStyle = 'rgba(220,20,30,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l - 1); g.stroke();
      g.strokeStyle = 'rgba(160,10,20,0.7)'; g.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) { const t = rnd(); g.beginPath(); g.moveTo(x + Math.cos(a) * l * t, y + Math.sin(a) * l * t); g.lineTo(x + Math.cos(a) * l * t, y + Math.sin(a) * l * t + 10 + rnd() * 26); g.stroke(); }
    }
  }, { wrap: true }),
  // a CAMISETA preta da PSIKOLERA: o logo na frente e o SETLIST nas costas (a arte de costas), desbotada
  tee_caito: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#18171a'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,255,255,0.04)'; for (let i = 0; i < 400; i++) g.fillRect(localRandom() * 256, localRandom() * 256, 2, 2);
    g.textAlign = 'center';
    // no UV do tronco a FRENTE é o meio da tela (u = 0,5) e as COSTAS ficam nas bordas; o alto da tela é a cintura
    const up = (t, x, y) => { g.save(); g.translate(x, y); g.scale(1, -1); g.fillText(t, 0, 0); g.restore(); }; // o UV é invertido na vertical
    g.fillStyle = '#c8181e'; g.font = 'bold 14px Impact, sans-serif'; up('PSIKOLERA', 128, 192); // a frente: o logo VERMELHO de metal
    g.strokeStyle = '#c8181e'; g.lineWidth = 1.4; // os espinhos do logo
    for (let i = 0; i < 9; i++) { const x = 96 + i * 8; g.beginPath(); g.moveTo(x, 200); g.lineTo(x + (i - 4) * 2, 214 + (i % 2) * 6); g.stroke(); }
    g.font = 'bold 8px monospace'; // as costas: SETLIST em vermelho e as músicas em branco (a arte de costas)
    for (const x of [0, 256]) {
      g.fillStyle = '#c8181e'; up('SETLIST', x, 214);
      g.fillStyle = '#d8d4cc';
      ['DESARME', 'TORMENTA TARDIA', 'COÁGULO SOVIÉTICO', 'BRUTAL', 'NADA RESTA', 'PORTAL', 'EPITÁFIO', 'INFARTE'].forEach((t, i) => up(t, x, 202 - i * 11));
    }
  }, { wrap: true }),
  // a calça CARGO verde-oliva larga, gasta, com os joelhos rasgados (a pele aparecendo)
  pants_caito: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#4e5434'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(20,24,10,0.25)'; g.lineWidth = 1;
    for (let i = 0; i < 256; i += 3) { g.beginPath(); g.moveTo(0, i); g.lineTo(256, i + 6); g.stroke(); }
    for (const x of [64, 192]) { // os rasgos dos joelhos
      g.fillStyle = '#e8cdb8'; g.beginPath(); g.ellipse(x, 128, 18, 10, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#d8d2bc'; g.lineWidth = 1.2;
      for (let k = -14; k <= 14; k += 4) { g.beginPath(); g.moveTo(x + k, 120); g.lineTo(x + k + 1, 136); g.stroke(); }
    }
  }, { wrap: true }),
  // ---------------- BORIS LUKIC (wiki: a barba curta cinzenta, o rosto sereno e o sorriso meigo)
  face_boris: face((g) => {
    stubble(g, 'rgba(120,116,110,0.4)', 1500, { y0: 154, y1: 236, w: 86 });
    g.strokeStyle = 'rgba(126,72,58,0.3)'; g.lineWidth = 1.6;
    for (const s of [-1, 1]) { // as rugas dos 41 anos mal dormidos: olhos, sorriso e bochecha
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CX + s * 56, EYE_Y - 4 + k * 5); g.lineTo(CX + s * 70, EYE_Y - 9 + k * 8); g.stroke(); }
      g.beginPath(); g.moveTo(CX + s * 20, 144); g.quadraticCurveTo(CX + s * 36, 162, CX + s * 29, 186); g.stroke();
      g.beginPath(); g.moveTo(CX + s * 18, EYE_Y + 14); g.quadraticCurveTo(CX + s * 32, EYE_Y + 21, CX + s * 48, EYE_Y + 13); g.stroke();
      g.beginPath(); g.moveTo(CX + s * 58, 150); g.quadraticCurveTo(CX + s * 50, 166, CX + s * 54, 184); g.stroke();
    }
    for (const [y, w] of [[-38, 28], [-46, 24]]) { g.beginPath(); g.moveTo(CX - w, EYE_Y + y + 2); g.quadraticCurveTo(CX, EYE_Y + y - 2, CX + w, EYE_Y + y + 2); g.stroke(); }
    g.fillStyle = 'rgba(196,96,84,0.2)'; g.beginPath(); g.ellipse(CX, EYE_Y + 26, 16, 12, 0, 0, Math.PI * 2); g.fill();
  }, {
    skin: '#d3a68c',
    eye: { iris: '#2f6a5c', irisLight: '#6fae98', w: 14, h: 7, tilt: -0.03, lid: 3.4 },
    brow: { angry: -0.2, thick: 7, color: '#3a2820' },
    mouth: { mouthW: 17, smile: 5, teeth: true, lip: 'rgba(140,80,70,0.55)' },
  }),
  // a ESCRITA dos Lukic tatuada na pele (o antebraço e a mão do Boris, as costas da mão do Damir): palavras em sérvio
  escrita_lukic: () => escritaLukic('#dcb9a2'),
  escrita_boris: () => escritaLukic('#d3a68c'),
  // ---------------- ARTEMIS (wiki: os olhos CINZENTOS, o olhar fixo e o sorriso torto da "Mamãe")
  face_artemis: face((g) => {
    g.strokeStyle = 'rgba(90,60,60,0.35)'; g.lineWidth = 1.4;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 20, EYE_Y + 16); g.quadraticCurveTo(CX + s * 32, EYE_Y + 22, CX + s * 46, EYE_Y + 14); g.stroke(); } // as olheiras
  }, {
    skin: '#e6c4ae',
    eye: { iris: '#8a9098', irisLight: '#c4c8ce', w: 15, h: 8, tilt: 0.02, lid: 2.4 },
    brow: { angry: 0.3, thick: 3, color: '#2a2224' },
    mouth: { mouthW: 15, smile: 4, lip: 'rgba(120,60,64,0.6)' },
  }),
  // ---------------- ELOY FURTADO (wiki: os olhos VERDES, o cabelo castanho caindo no rosto; o mediador gentil da banda
  // sem a focinheira — com ela os olhos ficam brancos, a peça prop_maskOn do modelo)
  face_eloy: face((g) => {
    stubble(g, 'rgba(60,40,28,0.16)', 500, { y0: 160, y1: 224, w: 70 });
    g.strokeStyle = 'rgba(80,40,30,0.3)'; g.lineWidth = 1.3;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 20, EYE_Y + 15); g.quadraticCurveTo(CX + s * 32, EYE_Y + 20, CX + s * 46, EYE_Y + 13); g.stroke(); } // o cansaço
  }, {
    skin: '#e0b898',
    eye: { iris: '#3c7a46', irisLight: '#7ab878', w: 14, h: 7, tilt: -0.03, lid: 3.2 },
    brow: { angry: -0.6, thick: 4, color: '#3a2618' },
    mouth: { mouthW: 14, smile: 2, lip: 'rgba(140,80,70,0.4)' },
  }),
  // ---------------- CINDY LOPES (wiki: sem a máscara, os olhos AZUIS com a maquiagem que IMITA SANGUE escorrendo, a
  // PINTA à esquerda perto do nariz e o sorriso debochado; com a máscara, a peça prop_maskOn do modelo)
  face_cindy: face((g) => {
    for (const sx of [-1, 1]) { // a maquiagem de sangue: o borrão escuro em volta e os fios escorrendo
      g.fillStyle = 'rgba(90,10,20,0.35)';
      g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 2, 20, 11, sx * 0.1, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(150,14,24,0.85)'; g.lineWidth = 2.2; g.lineCap = 'round';
      for (const dx of [-6, 3]) { g.beginPath(); g.moveTo(CX + sx * 32 + dx, EYE_Y + 10); g.lineTo(CX + sx * 32 + dx + sx, EYE_Y + 26 + Math.abs(dx) * 1.5); g.stroke(); }
    }
    g.fillStyle = '#4a2a22'; g.beginPath(); g.arc(CX + 14, EYE_Y + 40, 2.2, 0, Math.PI * 2); g.fill(); // a pinta
  }, {
    skin: '#f0d2be',
    eye: { iris: '#3a7ac8', irisLight: '#8ac0f0', w: 14, h: 7, tilt: 0.06, lid: 3 },
    brow: { angry: 0.2, thick: 2.6, color: '#b8904a' },
    mouth: { mouthW: 13, smile: 5, lip: 'rgba(140,16,28,0.92)' },
  }),
  // ---------------- CAIO TELES (wiki: sem a máscara, os olhos CASTANHOS com a maquiagem PRETA embaixo, a SOBRANCELHA
  // CORTADA, os piercings no nariz e na boca e a barba rala; com a máscara, a placa PARE — prop_maskOn, mask_caio)
  face_caio: face((g) => caioFace(g), CAIO_FACE),
  // com a máscara (o despertar): os olhos BRANCOS, sem íris (dono, 2026-11-17) — de lado aparecem por trás da placa
  face_caio_white: face((g) => caioFace(g), { ...CAIO_FACE, eye: { ...CAIO_FACE.eye, iris: '#f4f4f0', irisLight: '#ffffff', sclera: '#ffffff', glow: 'rgba(255,255,255,0.85)' } }),
  // o MACACÃO do Caio (a arte: creme, encardido e cheio de sangue). O tronco: respingos e a mancha na cintura (no UV do
  // tronco, v = 1 é a cintura — o alto da tela)
  suit_caio: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 31);
    caioSoak(g, w, 0, 70, 0.55, 41); // a cintura
    caioSpatter(g, w, h, 18, 51);
  }, { wrap: true }),
  // as mangas: o sangue escorre até o punho (o fim da manga é a base da tela)
  sleeve_caio: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 32);
    caioSoak(g, w, h - 120, 120, 0.9, 42);
    caioSpatter(g, w, h, 10, 52);
  }, { wrap: true }),
  // as pernas: o joelho manchado na frente (u = 0,5) e a BARRA encharcada (a base da tela)
  pants_caio: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 33);
    caioSoak(g, w, h - 150, 150, 1, 43);
    const rnd = seeded(44);
    for (let i = 0; i < 9; i++) { // os joelhos (a frente da perna, perto do meio da altura)
      g.fillStyle = `rgba(${110 + rnd() * 40},${20 + rnd() * 20},${20 + rnd() * 10},${0.35 + rnd() * 0.35})`;
      g.beginPath(); g.ellipse(w * (0.4 + rnd() * 0.2), h * (0.42 + rnd() * 0.12), 20 + rnd() * 40, 14 + rnd() * 30, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    caioSpatter(g, w, h, 14, 53);
  }, { wrap: true }),
  // ---------------- FRANCO (PSIKOLERA): o rosto com sardas e queimaduras; a camisa de força encardida e chamuscada; a calça
  // escura; a CANELA com a TATUAGEM TRIBAL e queimaduras; o MANTO CINZA queimado e furado (cânone)
  face_franco: face((g) => francoFace(g), FRANCO_FACE),
  suit_franco: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 61);
    const rnd = seeded(62);
    for (let i = 0; i < 12; i++) { // as marcas de chamuscado
      g.fillStyle = `rgba(40,30,24,${0.25 + rnd() * 0.3})`;
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 14 + rnd() * 36, 8 + rnd() * 20, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    caioSpatter(g, w, h, 8, 63);
  }, { wrap: true }),
  sleeve_franco: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 64);
    caioSoak(g, w, h - 90, 90, 0.6, 65);
  }, { wrap: true }),
  // as pernas bufantes do macacão (as artes da wiki, 2026-11-18): o mesmo pano creme encardido, chamuscado na barra
  pants_franco: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 66);
    const rnd = seeded(69);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(40,30,24,${0.2 + rnd() * 0.3})`;
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 12 + rnd() * 30, 8 + rnd() * 18, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    caioSoak(g, w, h - 70, 70, 0.5, 70);
  }, { wrap: true }),
  skin_franco_leg: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e6b89a'; g.fillRect(0, 0, w, h);
    // a TATUAGEM TRIBAL na panturrilha (atrás da perna: u perto de 0 e de 1)
    g.fillStyle = '#141214';
    for (const cx of [0, w]) {
      for (let k = 0; k < 5; k++) {
        const y = 40 + k * 36;
        g.beginPath();
        g.moveTo(cx - 40, y); g.quadraticCurveTo(cx, y - 30, cx + 40, y);
        g.quadraticCurveTo(cx + 10, y - 8, cx, y + 26); g.quadraticCurveTo(cx - 10, y - 8, cx - 40, y);
        g.fill();
      }
    }
    francoBurn(g, w * 0.55, h * 0.35, 30, 67);
  }, { wrap: true }),
  cloak_franco: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6a6864'; g.fillRect(0, 0, w, h);
    const rnd = seeded(68);
    for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '40,38,36' : '140,136,128'},${0.06 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 30, 2 + rnd() * 5); }
    for (let i = 0; i < 16; i++) { // os FUROS queimados: o miolo preto e a borda marrom chamuscada
      const x = rnd() * w, y = h * 0.15 + rnd() * h * 0.85, r = 6 + rnd() * 16;
      g.fillStyle = 'rgba(90,50,24,0.7)'; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 1.2, rnd() * 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0c0a0a'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    const grd = g.createLinearGradient(0, h * 0.8, 0, h); // a barra queimada
    grd.addColorStop(0, 'rgba(20,16,14,0)'); grd.addColorStop(1, 'rgba(20,16,14,0.9)');
    g.fillStyle = grd; g.fillRect(0, h * 0.8, w, h * 0.2);
  }, { wrap: true }),
  // ---------------- ALÊ (PSIKOLERA): o rosto de olhos azuis e o delineado; o macacão de camisa de força encardido
  face_ale: face((g) => aleFace(g), ALE_FACE),
  face_alvira: face((g) => alviraFace(g), ALVIRA_FACE), // ALVIRA (Vampiros): as ataduras costuradas nos olhos e o sorriso enorme
  suit_ale: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 81);
    caioSpatter(g, w, h, 9, 82);
  }, { wrap: true }),
  legs_ale: () => canvasTex(512, 512, (g, w, h) => {
    caioCloth(g, w, h, 83);
    caioSpatter(g, w, h, 5, 84);
  }, { wrap: true }),
  // a MÁSCARA DE FERRO do Caio: a placa PARE alongada (o UV é plano: a largura e a altura da placa inteira). O vermelho
  // gasto, a borda branca, o PARE no alto, as frestas dos olhos, a fenda da boca, os riscos e o sangue
  mask_caio: () => canvasTex(256, 448, (g, w, h) => {
    const oct = (k) => { // o octógono da placa (os mesmos cantos do char_caio.py), encolhido por k
      const P = [[-0.05, 0.205], [0.05, 0.205], [0.118, 0.125], [0.118, -0.125], [0.05, -0.205], [-0.05, -0.205], [-0.118, -0.125], [-0.118, 0.125]];
      g.beginPath();
      P.forEach(([x, z], i) => { const px = (0.5 + (x * k) / 0.236) * w, py = (0.5 - (z * k) / 0.41) * h; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
      g.closePath();
    };
    g.fillStyle = '#7a0a10'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2ece2'; oct(0.94); g.fill(); // a borda branca
    g.fillStyle = '#b8141c'; oct(0.86); g.fill();
    const rnd = seeded(77);
    for (let i = 0; i < 120; i++) { // o ferro gasto: manchas e riscos
      g.fillStyle = `rgba(${rnd() < 0.5 ? '60,8,10' : '200,60,50'},${0.08 + rnd() * 0.12})`;
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 10, 1 + rnd() * 3);
    }
    g.fillStyle = '#f2ece2'; g.font = 'bold 66px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PARE', w / 2, 150);
    g.fillStyle = '#0a0606'; // as frestas dos olhos e a fenda da boca
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 49, 236, 21, 10, s * -0.12, 0, Math.PI * 2); g.fill(); }
    g.fillRect(w / 2 - 22, 342, 44, 7);
    // os OLHOS BRANCOS por trás das frestas (dono, 2026-11-17: com a máscara, os olhos dele são brancos): o olhar vazio,
    // sem íris, com um halo claro em volta
    for (const s of [-1, 1]) {
      const ex = w / 2 + s * 49;
      const halo = g.createRadialGradient(ex, 236, 2, ex, 236, 19);
      halo.addColorStop(0, 'rgba(255,255,255,0.55)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = halo; g.beginPath(); g.ellipse(ex, 236, 20, 9.5, s * -0.12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f8f8f4'; g.beginPath(); g.ellipse(ex, 237, 12, 5.2, s * -0.12, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(90,6,10,0.85)'; g.lineWidth = 3; g.lineCap = 'round'; // o sangue escorrido
    for (const [x, l] of [[70, 90], [178, 60], [140, 120]]) { g.beginPath(); g.moveTo(x, 270); g.lineTo(x + 3, 270 + l); g.stroke(); }
  }),
  // os braços de fora do Eloy: a pele com as CICATRIZES DE CORTE (wiki)
  arm_eloy: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#e0b898'; g.fillRect(0, 0, 256, 256);
    g.lineCap = 'round';
    const rnd = seeded(25);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 256, y = rnd() * 256, a = (rnd() - 0.5) * 0.6, l = 14 + rnd() * 22;
      g.strokeStyle = 'rgba(170,90,80,0.65)'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      g.strokeStyle = 'rgba(250,220,200,0.6)'; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l + 1); g.stroke();
    }
  }, { wrap: true }),
  // ---------------- SABARA (wiki: os olhos ARRANCADOS — dois buracos escuros —, a boca deformada cheia de dentes
  // pontiagudos; pele negra)
  face_sabara: face((g) => sabaraFace(g, false), SABARA_FACE),
  face_velisar: face((g) => velisarFace(g), VELISAR_FACE), // VELISAR (Vampiros): os cortes na careca, os buracos dos olhos e as presas
  face_zefero: face((g) => zeferoFace(g), ZEFERO_FACE), // ZÉFERO (Vampiros): arranhado, sujo de sangue, a boca enorme
  // GOSTO DE SANGUE (o Despertar): o rosto lavado de sangue — a boca e o queixo encharcados de quem acabou de morder,
  // respingos pelas bochechas e testa, um corte aberto na sobrancelha e o roxo de pancada na maçã do rosto
  face_sabara_blood: face((g) => sabaraFace(g, true), SABARA_FACE),
  // ---------------- MAEL (A Vigília; wiki): pele clara corada, olhos VERDES, o bigode fino e a barba rala por fazer, e a
  // CICATRIZ cortando a sobrancelha esquerda (x > CX) — a fresta na sobrancelha e o risco claro descendo
  face_mael: face((g) => {
    stubble(g, 'rgba(60,36,22,0.7)', 2000, { y0: 150, y1: 236, w: 88 });
    g.fillStyle = 'rgba(62,38,24,0.75)';
    g.beginPath(); g.ellipse(CX, MOUTH_Y - 9, 26, 5, 0, 0, Math.PI * 2); g.fill(); // o bigode fino
    g.fillStyle = '#e0ae8e'; g.fillRect(CX + 30, EYE_Y - 30, 5, 16); // a fresta na sobrancelha esquerda
    g.strokeStyle = 'rgba(176,100,86,0.7)'; g.lineWidth = 3.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + 30, EYE_Y - 34); g.lineTo(CX + 35, EYE_Y - 10); g.stroke();
    g.strokeStyle = 'rgba(244,206,190,0.85)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(CX + 31, EYE_Y - 33); g.lineTo(CX + 35, EYE_Y - 12); g.stroke();
  }, {
    skin: '#e0ae8e',
    eye: { iris: '#4a8a3a', irisLight: '#8ac070', w: 13, h: 6, tilt: 0.02, lid: 3.4 },
    brow: { angry: 0.4, thick: 4.5, color: '#3a2418' },
    mouth: { mouthW: 12, smile: 0.2, lip: 'rgba(160,80,70,0.5)' },
  }),
  // a CALÇA VERDE RISCADA larga (u dá a volta na perna): verde-musgo com riscas claras finas na vertical e o pano gasto
  pants_mael: () => canvasTex(256, 256, (g) => {
    const rnd = seeded(311);
    g.fillStyle = '#4a5a34'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '24,30,16' : '110,120,80'},${0.08 + rnd() * 0.08})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 1 + rnd() * 4); }
    g.fillStyle = 'rgba(196,200,160,0.55)';
    for (let x = 4; x < 256; x += 16) g.fillRect(x, 0, 1.4, 256);
    // as dobras soltas caindo
    for (let x = 0; x < 256; x += 22 + rnd() * 20) { g.fillStyle = 'rgba(16,20,10,0.18)'; g.fillRect(x, 0, 4 + rnd() * 6, 256); }
  }),
  // a CAPA ESFARRAPADA do Herói (canvas de cabeça para baixo: o topo é a BARRA): oliva manchado, mais escuro na barra,
  // os FUROS escuros espalhados e as tiras soltas
  cloak_mael: () => canvasTex(512, 512, (g) => {
    const rnd = seeded(1031);
    g.fillStyle = '#5a5a32'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      const r = 20 + rnd() * 50;
      g.fillStyle = `rgba(${rnd() < 0.5 ? '40,42,20' : '120,116,70'},${0.12 + rnd() * 0.12})`;
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,20,10' : '140,134,90'},${0.06 + rnd() * 0.07})`; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 2 + rnd() * 8); }
    const gr = g.createLinearGradient(0, 0, 0, 180); gr.addColorStop(0, 'rgba(22,20,10,0.6)'); gr.addColorStop(1, 'rgba(22,20,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 180);
    // os furos: buracos irregulares escuros com a borda puída clara
    for (let i = 0; i < 26; i++) {
      const cx = rnd() * 512, cy = rnd() * 512, rx = 5 + rnd() * 14, ry = 4 + rnd() * 10;
      g.fillStyle = 'rgba(160,150,100,0.5)';
      g.beginPath(); g.ellipse(cx, cy, rx + 3, ry + 3, rnd(), 0, Math.PI * 2); g.fill();
      g.fillStyle = '#12100a';
      g.beginPath();
      for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI * 2; const q = 0.7 + rnd() * 0.5; const x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath(); g.fill();
    }
  }),
  // ---------------- BRAN (A Vigília; wiki): pele clara com SARDAS, a CICATRIZ na bochecha esquerda (x > 256), os olhos
  // verdes levemente azulados, as sobrancelhas ruivas grossas e a barba ruiva começando no rosto (o volume é do modelo)
  face_bran: face((g) => {
    const rnd = seeded(890);
    stubble(g, 'rgba(150,60,24,0.75)', 2400, { y0: 146, y1: 236, w: 92 });
    g.fillStyle = 'rgba(150,62,28,0.85)';
    g.beginPath(); g.ellipse(CX, MOUTH_Y - 9, 30, 7, 0, 0, Math.PI * 2); g.fill(); // o bigode
    // as sardas no nariz e nas maçãs do rosto
    for (let i = 0; i < 110; i++) {
      const sx = rnd() < 0.5 ? -1 : 1;
      const x = CX + sx * (8 + rnd() * 62), y = EYE_Y + 16 + rnd() * 30;
      g.fillStyle = `rgba(${150 + rnd() * 40 | 0},${70 + rnd() * 30 | 0},40,${0.25 + rnd() * 0.3})`;
      g.beginPath(); g.arc(x, y, 0.8 + rnd() * 1.4, 0, Math.PI * 2); g.fill();
    }
    // a cicatriz na bochecha esquerda: um corte em diagonal, claro com a borda rosada
    g.strokeStyle = 'rgba(170,90,80,0.7)'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + 44, EYE_Y + 14); g.lineTo(CX + 66, EYE_Y + 44); g.stroke();
    g.strokeStyle = 'rgba(240,200,184,0.85)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(CX + 45, EYE_Y + 15); g.lineTo(CX + 65, EYE_Y + 42); g.stroke();
  }, {
    skin: '#e8b496',
    eye: { iris: '#4a8a7c', irisLight: '#8ac0b4', w: 13, h: 6, tilt: 0.03, lid: 3.6 },
    brow: { angry: 0.8, thick: 5, color: '#a8441c' },
    mouth: { mouthW: 12, smile: 0, lip: 'rgba(150,70,60,0.5)' },
  }),
  // a TÚNICA-COLETE de couro escuro toda REMENDADA (o topo do canvas é o decote; u dá a volta no corpo, frente em 0 e 1):
  // retalhos de couro de tons diferentes, as costuras em X e o cordão do decote
  tunic_bran: () => canvasTex(256, 256, (g) => {
    const rnd = seeded(32);
    g.fillStyle = '#3a3430'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,16,14' : '90,80,70'},${0.06 + rnd() * 0.08})`; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 6, 1 + rnd() * 3); }
    const patches = [[10, 70, 50, 46, '#4a3e34'], [150, 40, 44, 60, '#2e2a28'], [90, 150, 62, 40, '#463a30'], [196, 140, 46, 52, '#3e3630'], [30, 190, 56, 44, '#2a2624'], [120, 90, 30, 34, '#504234']];
    for (const [x, y, w, h, c] of patches) {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((rnd() - 0.5) * 0.3);
      g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(14,10,8,0.7)'; g.lineWidth = 1.5; g.strokeRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(190,170,140,0.6)'; g.lineWidth = 1;
      for (let k = -w / 2 + 3; k < w / 2; k += 6) { for (const yy of [-h / 2, h / 2]) { g.beginPath(); g.moveTo(k, yy - 2); g.lineTo(k + 3, yy + 2); g.stroke(); } }
      for (let k = -h / 2 + 3; k < h / 2; k += 6) { for (const xx of [-w / 2, w / 2]) { g.beginPath(); g.moveTo(xx - 2, k); g.lineTo(xx + 2, k + 3); g.stroke(); } }
      g.restore();
    }
    // o cordão do decote (na frente: perto de u = 0 e u = 1)
    g.strokeStyle = '#1a1614'; g.lineWidth = 2;
    for (const x0 of [6, 250]) for (let y = 4; y < 40; y += 8) { g.beginPath(); g.moveTo(x0 - 5, y); g.lineTo(x0 + 5, y + 6); g.stroke(); }
    // a sombra embaixo do cinto e o desgaste na barra
    const gr = g.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,8,6,0.45)');
    g.fillStyle = gr; g.fillRect(0, 200, 256, 56);
  }),
  // o MANTO PRETO (o canvas de cabeça para baixo: o topo é a BARRA, a base é a gola; u vai da borda da frente do lado
  // esquerdo, pelas costas, até a borda da frente do lado direito) com os RETALHOS DE XADREZ verde-escuro e vinho
  // costurados — a frente esquerda, o lado esquerdo e as costas, como nas artes de frente e de costas
  cloak_bran: () => canvasTex(512, 512, (g) => {
    const rnd = seeded(77);
    g.fillStyle = '#1e1c1e'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '70,66,70'},${0.05 + rnd() * 0.07})`; g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 10, 1 + rnd() * 2); }
    const plaid = (x, y, w, h, base, line, bar, rot) => {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
      g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip();
      g.fillStyle = base; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = bar;
      for (let k = -w / 2; k < w / 2; k += 28) g.fillRect(k, -h / 2, 10, h);
      for (let k = -h / 2; k < h / 2; k += 28) g.fillRect(-w / 2, k, w, 10);
      g.fillStyle = line;
      for (let k = -w / 2 + 18; k < w / 2; k += 28) g.fillRect(k, -h / 2, 2, h);
      for (let k = -h / 2 + 18; k < h / 2; k += 28) g.fillRect(-w / 2, k, w, 2);
      g.restore();
      // a costura grossa em volta
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
      g.strokeStyle = 'rgba(8,6,8,0.8)'; g.lineWidth = 2; g.strokeRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(160,150,140,0.55)'; g.lineWidth = 1.4;
      const per = 2 * (w + h);
      for (let d = 0; d < per; d += 9) {
        let px, py;
        if (d < w) { px = -w / 2 + d; py = -h / 2; } else if (d < w + h) { px = w / 2; py = -h / 2 + d - w; } else if (d < 2 * w + h) { px = w / 2 - (d - w - h); py = h / 2; } else { px = -w / 2; py = h / 2 - (d - 2 * w - h); }
        g.beginPath(); g.moveTo(px - 3, py - 3); g.lineTo(px + 3, py + 3); g.stroke();
      }
      g.restore();
    };
    const WINE = ['#4a2226', 'rgba(210,190,170,0.5)', 'rgba(20,8,10,0.45)'];
    const GREEN = ['#24302a', 'rgba(170,60,50,0.55)', 'rgba(8,14,10,0.5)'];
    plaid(402, 30, 90, 170, ...WINE, -0.04); // a frente esquerda, de baixo até a cintura (u alto = o lado esquerdo dele)
    plaid(362, 230, 80, 110, ...GREEN, 0.08); // o lado esquerdo, alto
    plaid(252, 10, 100, 150, ...WINE, 0.05); // as costas, embaixo à esquerda
    plaid(170, 260, 70, 90, ...GREEN, -0.1); // as costas, no alto (o retalho do ombro direito)
    // a barra gasta (no topo do canvas)
    const gr = g.createLinearGradient(0, 0, 0, 40); gr.addColorStop(0, 'rgba(60,56,58,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 40);
  }),
  // ---------------- GWAYNE (A Vigília; wiki): pele clara, olhos AZUIS, o nariz grande, a barba rala por fazer e a
  // CICATRIZ cortando a sobrancelha esquerda (x > CX)
  face_gwayne: face((g) => {
    stubble(g, 'rgba(50,34,24,0.5)', 1400, { y0: 160, y1: 236, w: 84 });
    g.fillStyle = 'rgba(150,96,74,0.35)'; // a sombra do nariz grande
    g.beginPath(); g.ellipse(CX, EYE_Y + 34, 13, 20, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e6b89a'; g.fillRect(CX + 26, EYE_Y - 31, 5, 15); // a fresta na sobrancelha esquerda
    g.strokeStyle = 'rgba(176,100,86,0.65)'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + 25, EYE_Y - 36); g.lineTo(CX + 31, EYE_Y - 12); g.stroke();
  }, {
    skin: '#e6b89a',
    eye: { iris: '#3a6aa8', irisLight: '#8ab0e0', w: 13, h: 6, tilt: 0.0, lid: 3.2 },
    brow: { angry: 0.6, thick: 4.2, color: '#2e2018' },
    mouth: { mouthW: 12, smile: 0.05, lip: 'rgba(160,84,74,0.5)' },
  }),
  // o pano VERMELHO-XADREZ amarrado na cintura (a arte): vermelho com as faixas escuras e o fio claro
  plaid_gwayne: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#8a2420'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(30,10,10,0.45)';
    for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 12, 128); g.fillRect(0, i, 128, 12); }
    g.fillStyle = 'rgba(40,60,40,0.35)';
    for (let i = 16; i < 128; i += 32) { g.fillRect(i, 0, 4, 128); g.fillRect(0, i, 128, 4); }
    g.fillStyle = 'rgba(220,200,170,0.35)';
    for (let i = 24; i < 128; i += 32) { g.fillRect(i, 0, 1.5, 128); g.fillRect(0, i, 128, 1.5); }
  }, { wrap: true, repeat: [4, 1] }),
  // o PONCHO ESFARRAPADO de O Morto que Caminha: o mesmo pano oliva manchado e furado da capa do Herói (Mael)
  poncho_gwayne: () => MATERIAL_TEXTURES.cloak_mael(),
  // ---------------- ZURI (A Vigília; wiki): pele escura de tons quentes, olhos COR DE MEL, SARDAS no rosto
  face_zuri: face((g) => {
    const rnd = seeded(2207);
    g.fillStyle = 'rgba(60,30,16,0.5)';
    for (let i = 0; i < 60; i++) {
      const s2 = rnd() < 0.5 ? -1 : 1;
      g.beginPath(); g.arc(CX + s2 * (8 + rnd() * 48), 130 + rnd() * 30, 1 + rnd() * 1.1, 0, Math.PI * 2); g.fill();
    }
  }, {
    skin: '#7a4a30',
    eye: { iris: '#9a6a1e', irisLight: '#e0aa48', w: 14, h: 7, tilt: 0.06, lid: 3, lashes: true },
    brow: { angry: 0.1, thick: 3.2, color: '#1a100a' },
    mouth: { mouthW: 12, smile: 2, lip: 'rgba(90,40,30,0.55)' },
  }),
  // o pano XADREZ pendurado na cintura dela: oliva e marrom com o fio claro
  plaid_zuri: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#5a5a2a'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(60,34,18,0.5)';
    for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 12, 128); g.fillRect(0, i, 128, 12); }
    g.fillStyle = 'rgba(200,180,130,0.35)';
    for (let i = 20; i < 128; i += 32) { g.fillRect(i, 0, 2, 128); g.fillRect(0, i, 128, 2); }
  }, { wrap: true, repeat: [3, 1] }),
  // a CAPA ESFARRAPADA da fantasia: o mesmo pano oliva manchado e furado da capa do Herói (Mael)
  robe_zuri: () => MATERIAL_TEXTURES.cloak_mael(),
  // ---------------- MAEDB (A Vigília; wiki "Maedb"): pele clara, olhos AZUIS, sobrancelhas loiras, a expressão firme
  // e uma CICATRIZ de corte na bochecha (o corpo dela é marcado de cicatrizes — cânone)
  face_maedb: face((g) => {
    g.strokeStyle = 'rgba(170,90,80,0.55)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(CX + 30, 120); g.lineTo(CX + 44, 146); g.stroke();
    g.strokeStyle = 'rgba(230,180,160,0.6)'; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(CX + 31, 121); g.lineTo(CX + 44, 145); g.stroke();
  }, {
    skin: '#ecc4a4',
    eye: { iris: '#3a6aa8', irisLight: '#8ab8e8', w: 13, h: 6.5, tilt: 0.08, lid: 3.2, lashes: true },
    brow: { angry: 0.18, thick: 3, color: '#a88848' },
    mouth: { mouthW: 13, smile: 0.5, lip: 'rgba(170,90,80,0.5)' },
  }),
  // ---------------- MARBAN (A Vigília; wiki "Marban" e a arte de frente): o druida velho e sem paciência — as rugas fundas
  // na testa e nos cantos dos olhos, os OLHOS AZUIS (cânone, ep. 2: "mesmo sabendo que ele tinha olhos azuis"), o
  // ESQUERDO meio fechado, desconfiado (a arte), as VERRUGAS na testa e na bochecha, as sobrancelhas grossas grisalhas e a
  // barba ruiva com mechas grisalhas descendo do rosto (a barba comprida é malha: prop_beard)
  face_marban: face((g) => {
    g.strokeStyle = 'rgba(120,70,50,0.45)'; g.lineWidth = 1.4;
    for (const dy of [0, 9, 18]) { g.beginPath(); g.moveTo(CX - 46, EYE_Y - 52 + dy); g.quadraticCurveTo(CX, EYE_Y - 60 + dy, CX + 46, EYE_Y - 52 + dy); g.stroke(); }
    for (const s of [-1, 1]) for (const k of [0, 1, 2]) { // os pés de galinha
      g.beginPath(); g.moveTo(CX + s * 50, EYE_Y + 2); g.lineTo(CX + s * (62 + k * 2), EYE_Y - 6 + k * 7); g.stroke();
    }
    g.beginPath(); g.moveTo(CX - 6, EYE_Y - 30); g.lineTo(CX - 4, EYE_Y - 16); g.moveTo(CX + 6, EYE_Y - 30); g.lineTo(CX + 4, EYE_Y - 16); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 20, EYE_Y + 34); g.quadraticCurveTo(CX + s * 30, EYE_Y + 52, CX + s * 26, EYE_Y + 66); g.stroke(); }
    // o olho ESQUERDO (x > CX) meio fechado: a pálpebra de pele desce sobre a metade de cima e a ruga embaixo aperta
    g.fillStyle = '#d8a888';
    g.beginPath(); g.ellipse(CX + 32, EYE_Y - 4, 17, 7.5, -0.12, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(70,40,30,0.85)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(CX + 16, EYE_Y + 1); g.quadraticCurveTo(CX + 32, EYE_Y + 5, CX + 48, EYE_Y - 1); g.stroke();
    g.strokeStyle = 'rgba(120,70,50,0.5)'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(CX + 18, EYE_Y + 9); g.quadraticCurveTo(CX + 32, EYE_Y + 14, CX + 46, EYE_Y + 7); g.stroke();
    // as verrugas (a arte: na testa, perto do olho direito e na bochecha esquerda)
    for (const [x, y, r] of [[CX - 22, EYE_Y - 34, 3.4], [CX - 50, EYE_Y + 14, 2.6], [CX + 44, EYE_Y + 26, 3], [CX + 52, EYE_Y + 34, 2.2]]) {
      g.fillStyle = 'rgba(150,96,70,0.9)'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(230,180,150,0.5)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, Math.PI * 2); g.fill();
    }
    beardPaint(g, '#7a3a22', { mustache: '#8a5a40' });
    const rnd = seeded(2301);
    g.strokeStyle = 'rgba(210,205,195,0.6)'; g.lineWidth = 1.3; // as mechas grisalhas
    for (let i = 0; i < 90; i++) { const x = CX - 66 + rnd() * 132, y = 158 + rnd() * 56; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y + 7); g.stroke(); }
  }, {
    skin: '#e2b494',
    eye: { iris: '#4a7ab0', irisLight: '#8ab4dc', w: 12, h: 5.6, tilt: -0.04, lid: 3.6 },
    brow: { angry: 0.42, thick: 4.6, color: '#b8a898' },
    mouth: { mouthW: 12, smile: -0.35, lip: 'rgba(150,80,70,0.45)' },
  }),
  // MARBAN — TUATHA DÉ DANANN (a forma real, o cadáver do ep. 2): a pele CINZA apodrecida, os olhos todos PRETOS e a
  // "tatuagem" preta — o "V" curvo atravessando o olho esquerdo (x > CX) e a faixa do lábio ao queixo (wiki "Marban");
  // a barba e o bigode BRANCOS
  face_marban_tuatha: face((g) => {
    g.fillStyle = '#121014';
    g.beginPath(); // o V curvo, grosso no meio e afinando nas pontas
    g.moveTo(CX + 18, EYE_Y - 44);
    g.quadraticCurveTo(CX + 28, EYE_Y + 10, CX + 38, EYE_Y + 46);
    g.quadraticCurveTo(CX + 50, EYE_Y + 8, CX + 66, EYE_Y - 42);
    g.lineTo(CX + 58, EYE_Y - 44);
    g.quadraticCurveTo(CX + 46, EYE_Y - 2, CX + 38, EYE_Y + 26);
    g.quadraticCurveTo(CX + 32, EYE_Y - 4, CX + 27, EYE_Y - 46);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,36,44,0.4)'; g.lineWidth = 1.3; // a pele seca e repuxada, as rugas fundas do cadáver
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 34, EYE_Y + 22); g.quadraticCurveTo(CX + s * 48, EYE_Y + 44, CX + s * 40, EYE_Y + 70); g.stroke(); }
    for (const dy of [0, 10]) { g.beginPath(); g.moveTo(CX - 44, EYE_Y - 50 + dy); g.quadraticCurveTo(CX, EYE_Y - 58 + dy, CX + 44, EYE_Y - 50 + dy); g.stroke(); }
    beardPaint(g, '#d8d6d2', { mustache: '#e4e2de' });
    g.fillStyle = '#121014'; // a faixa do lábio ao queixo, por cima da barba pintada
    g.beginPath(); g.moveTo(CX - 6, MOUTH_Y + 2); g.lineTo(CX + 6, MOUTH_Y + 2); g.lineTo(CX + 4, 224); g.lineTo(CX - 4, 224); g.closePath(); g.fill();
  }, {
    skin: '#8a8690',
    eye: { iris: '#050406', irisLight: '#141218', sclera: '#0c0a0e', w: 13, h: 6, tilt: 0.12, lid: 2.4 },
    brow: { angry: 0.3, thick: 3.6, color: '#d8d6d2' },
    mouth: { mouthW: 12, smile: -0.3, lip: 'rgba(40,36,44,0.6)' },
  }),
  // ---------------- FERGUS (A Vigília; wiki "Fergus"): o rosto jovem e sem barba, MUITAS SARDAS, olhos azul-acinzentados
  // e a cara de preocupado (ansioso e inseguro — cânone), as sobrancelhas ruivas erguidas no meio
  // ---------------- AED · CATHAL · TADG (A Vigília; wiki e as artes de frente): os três soldados do Exército Real.
  // AED: o rapaz LOIRO, o bigodinho FINO e ralo, o rosto magro e um pouco preocupado (inseguro)
  face_aed: face((g) => {
    g.strokeStyle = 'rgba(190,150,80,0.85)'; g.lineWidth = 1.6; // o bigodinho fino, ralo, de pontas caídas
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 3, MOUTH_Y - 7); g.quadraticCurveTo(CX + s * 14, MOUTH_Y - 9, CX + s * 22, MOUTH_Y - 1); g.stroke(); }
    g.strokeStyle = 'rgba(150,100,80,0.3)'; g.lineWidth = 1.1; // a ruga de preocupação entre as sobrancelhas
    g.beginPath(); g.moveTo(CX - 4, EYE_Y - 26); g.lineTo(CX - 2, EYE_Y - 16); g.moveTo(CX + 4, EYE_Y - 26); g.lineTo(CX + 2, EYE_Y - 16); g.stroke();
  }, {
    skin: '#f0c8aa',
    eye: { iris: '#6a8aa0', irisLight: '#a8c4d4', w: 12.5, h: 6.6, tilt: -0.14, lid: 2.6 },
    brow: { angry: -0.45, thick: 3.0, color: '#c8a060' },
    mouth: { mouthW: 11, smile: -0.25, lip: 'rgba(170,90,80,0.5)' },
  }),
  // CATHAL: careca, as bochechas cheias e coradas, o BIGODE RUIVO de pontas curvadas para cima e o CAVANHAQUE ruivo meio
  // grisalho (o volume é malha: prop_beard); simpático
  face_cathal: face((g) => {
    g.fillStyle = 'rgba(220,110,100,0.26)'; // as bochechas coradas e cheias
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(CX + sx * 46, EYE_Y + 32, 22, 13, 0, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(150,90,70,0.35)'; g.lineWidth = 1.3;
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(CX + sx * 22, EYE_Y + 36); g.quadraticCurveTo(CX + sx * 34, EYE_Y + 52, CX + sx * 30, EYE_Y + 64); g.stroke(); }
    g.fillStyle = '#b0502a'; // o cavanhaque ruivo pintado no queixo (debaixo da malha)
    g.beginPath(); g.moveTo(CX - 28, MOUTH_Y + 8); g.quadraticCurveTo(CX, MOUTH_Y + 52, CX + 28, MOUTH_Y + 8); g.quadraticCurveTo(CX, MOUTH_Y + 18, CX - 28, MOUTH_Y + 8); g.fill();
    g.strokeStyle = '#b0502a'; g.lineWidth = 5; g.lineCap = 'round'; // o bigode de pontas curvadas para cima
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX, MOUTH_Y - 8); g.quadraticCurveTo(CX + s * 26, MOUTH_Y - 6, CX + s * 34, MOUTH_Y - 20); g.stroke(); }
    g.strokeStyle = 'rgba(220,210,200,0.6)'; g.lineWidth = 1.2; // os fios grisalhos
    const rnd = seeded(2401);
    for (let i = 0; i < 30; i++) { const x = CX - 22 + rnd() * 44, y = MOUTH_Y + 10 + rnd() * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 6); g.stroke(); }
  }, {
    skin: '#ecb898',
    eye: { iris: '#6a7a5a', irisLight: '#a0b090', w: 11.5, h: 5.8, tilt: 0.04, lid: 3.0 },
    brow: { angry: -0.1, thick: 3.8, color: '#b0603a' },
    mouth: { mouthW: 13, smile: 0.45, lip: 'rgba(170,90,80,0.5)' },
  }),
  // TADG: a BARBA CHEIA escura (o volume é malha: prop_beard), a expressão SÉRIA, as sobrancelhas baixas — o ar de
  // superioridade
  face_tadg: face((g) => {
    beardPaint(g, '#2a2018', { mustache: '#2a2018' });
    g.strokeStyle = 'rgba(120,80,60,0.35)'; g.lineWidth = 1.2;
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(CX + sx * 18, EYE_Y + 30); g.quadraticCurveTo(CX + sx * 24, EYE_Y + 40, CX + sx * 22, EYE_Y + 48); g.stroke(); }
  }, {
    skin: '#d8a888',
    eye: { iris: '#4a3a2a', irisLight: '#7a6448', w: 12, h: 5.4, tilt: 0.06, lid: 3.6 },
    brow: { angry: 0.55, thick: 4.2, color: '#2a2018' },
    mouth: { mouthW: 12, smile: -0.15, lip: 'rgba(120,70,60,0.45)' },
  }),
  face_fergus: face((g) => {
    const rnd = seeded(2201);
    for (let i = 0; i < 170; i++) {
      const sx = rnd() < 0.5 ? -1 : 1;
      const x = CX + sx * (6 + rnd() * 66), y = EYE_Y + 12 + rnd() * 38;
      g.fillStyle = `rgba(${160 + rnd() * 40 | 0},${76 + rnd() * 30 | 0},42,${0.3 + rnd() * 0.3})`;
      g.beginPath(); g.arc(x, y, 0.8 + rnd() * 1.5, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(220,120,110,0.18)'; // as bochechas coradas
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(CX + sx * 44, EYE_Y + 30, 18, 10, 0, 0, Math.PI * 2); g.fill(); }
  }, {
    skin: '#f0c8aa',
    eye: { iris: '#5a7a98', irisLight: '#9ab8d0', w: 13, h: 6.8, tilt: -0.06, lid: 2.8 },
    brow: { angry: -0.35, thick: 3.4, color: '#b05024' },
    mouth: { mouthW: 11, smile: 0.1, lip: 'rgba(170,90,80,0.5)' },
  }),
  // a TÚNICA escura (oliva-acinzentada) com as BARRAS AZUIS no decote e a barra bege na bainha (o topo do canvas é o
  // decote; v desce até a bainha)
  tunic_fergus: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#3e4034'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(2202);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 6, 1 + rnd() * 3); }
    g.fillStyle = '#4a7aa8'; g.fillRect(0, 0, 256, 10); // a barra azul do decote
    g.fillStyle = '#c8b48a'; g.fillRect(0, 226, 256, 22); // a barra bege da bainha
    g.fillStyle = '#4a7aa8'; g.fillRect(0, 222, 256, 4);
    g.strokeStyle = 'rgba(220,200,150,0.35)'; g.lineWidth = 1; g.setLineDash([3, 3]);
    g.beginPath(); g.moveTo(0, 14); g.lineTo(256, 14); g.stroke();
    g.setLineDash([]);
  }, { wrap: true }),
  // as MANGAS e as faixas das canelas enroladas em BRANCO e AZUL (cânone)
  wrap_fergus: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#d8d4c8'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#5a8ab8';
    for (let i = 0; i < 128; i += 24) { g.save(); g.translate(0, i); g.transform(1, 0.25, 0, 1, 0, 0); g.fillRect(0, 0, 128, 7); g.restore(); }
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 12; i < 128; i += 24) g.fillRect(0, i, 128, 1);
  }, { wrap: true, repeat: [2, 3] }),
  // a CAMISA SEM MANGA DE RETALHOS QUADRADOS (cânone): vinho, mostarda, azul, verde e cinza, costurados com a linha clara
  patch_maedb: () => canvasTex(256, 256, (g) => {
    const cols = ['#6a1e24', '#b08a2a', '#2a3a6a', '#4a5a3a', '#5a5450', '#8a2a2a', '#3a4a5a', '#7a6a2a'];
    const rnd = seeded(890);
    const n = 8, w = 256 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.fillRect(i * w, j * w, w, w);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(i * w, j * w + w * 0.6, w, w * 0.4); // o pano gasto, mais escuro embaixo
    }
    g.strokeStyle = 'rgba(210,190,150,0.55)'; g.lineWidth = 1.2; g.setLineDash([3, 3]);
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i * w); g.lineTo(256, i * w); g.stroke();
    }
    g.setLineDash([]);
  }, { wrap: true, repeat: [2, 2] }),
  // ---------------- EILEEN (A Vigília; wiki): pele clara com SARDAS pelo rosto todo, olhos VERDES com o centro
  // castanho (heterocromia central) e os dentes encavalados
  face_eileen: face((g) => {
    const rnd = seeded(2411);
    g.fillStyle = 'rgba(176,92,52,0.5)';
    for (let i = 0; i < 140; i++) {
      const s2 = rnd() < 0.5 ? -1 : 1;
      g.beginPath(); g.arc(CX + s2 * (4 + rnd() * 62), 112 + rnd() * 62, 0.8 + rnd() * 1.3, 0, Math.PI * 2); g.fill();
    }
    // os dentes encavalados no sorriso: um da frente torto, por cima do vizinho
    g.fillStyle = '#f2ece0'; g.strokeStyle = 'rgba(120,80,70,0.6)'; g.lineWidth = 0.8;
    g.save(); g.translate(CX + 4, MOUTH_Y + 1); g.rotate(0.25);
    g.fillRect(-3, -2, 6, 6); g.strokeRect(-3, -2, 6, 6); g.restore();
  }, {
    skin: '#f0c8b0',
    eye: { iris: '#3a8a4a', irisLight: '#8a5a24', w: 14, h: 7.5, tilt: 0.05, lid: 2.8, lashes: true },
    brow: { angry: 0, thick: 2.8, color: '#b0482a' },
    mouth: { mouthW: 14, smile: 4, lip: 'rgba(190,96,90,0.5)', teeth: true },
  }),
  // o AVENTAL branco gasto com a FLOR VERMELHA bordada
  apron_eileen: () => canvasTex(256, 256, (g) => {
    const rnd = seeded(2419);
    g.fillStyle = '#e8e2d4'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '150,130,100' : '255,255,250'},${0.05 + rnd() * 0.07})`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 2 + rnd() * 6); }
    const gr = g.createLinearGradient(0, 180, 0, 256); gr.addColorStop(0, 'rgba(120,96,60,0)'); gr.addColorStop(1, 'rgba(120,96,60,0.35)');
    g.fillStyle = gr; g.fillRect(0, 180, 256, 76);
    // a flor: cinco pétalas vermelhas, o miolo amarelo e o caule verde
    const fx = 150, fy = 92;
    g.strokeStyle = '#4a7a3a'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(fx, fy + 8); g.quadraticCurveTo(fx - 8, fy + 40, fx + 2, fy + 62); g.stroke();
    g.fillStyle = '#5a8a40'; g.beginPath(); g.ellipse(fx - 9, fy + 36, 9, 4, -0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b8282a';
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.ellipse(fx + Math.cos(a) * 10, fy + Math.sin(a) * 10, 9, 6, a, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#e8b830'; g.beginPath(); g.arc(fx, fy, 5, 0, Math.PI * 2); g.fill();
  }),
  // o SACO de estopa da máscara: a trama grossa marrom-clara, manchada
  sack_eileen: () => canvasTex(256, 256, (g) => {
    const rnd = seeded(2423);
    g.fillStyle = '#b8a078'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(90,70,40,0.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 256; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + rnd() * 2, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i + rnd() * 2); g.stroke(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(70,50,28,${0.08 + rnd() * 0.12})`; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 8 + rnd() * 26, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true, repeat: [2, 2] }),
  face_rubens: face(() => {}, {
    skin: '#9a6a46',
    eye: { iris: '#3a2214', irisLight: '#6a4428', w: 14, h: 7, tilt: 0.04, lid: 3.4 },
    brow: { angry: 1.5, thick: 4, color: '#d8d4cc' },
    mouth: { mouthW: 11, smile: 0, lip: 'rgba(90,50,36,0.45)' },
  }),
  // a flanela VERDE amarrada na cintura: fundo verde-acinzentado, faixas escuras e o fio claro do xadrez
  plaid_rubens: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#3e5a44'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(16,26,20,0.45)';
    for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 12, 128); g.fillRect(0, i, 128, 12); }
    g.fillStyle = 'rgba(200,210,190,0.35)';
    for (let i = 20; i < 128; i += 32) { g.fillRect(i, 0, 2, 128); g.fillRect(0, i, 128, 2); }
  }, { wrap: true, repeat: [3, 1] }),
  // camisa de flanela CÁQUI amarrada na cintura (a arte de corpo inteiro): fundo mostarda e o xadrez marrom fino
  plaid: () => canvasTex(128, 128, (g) => {
    g.fillStyle = '#7f693f'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(90,64,32,0.35)';
    for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 10, 128); g.fillRect(0, i, 128, 10); }
    g.fillStyle = 'rgba(60,40,20,0.7)';
    for (let i = 14; i < 128; i += 32) { g.fillRect(i, 0, 2, 128); g.fillRect(0, i, 128, 2); }
  }, { wrap: true, repeat: [3, 1] }),

  // ---------------- INJUSTIÇA: venda cobre os olhos (geometria); sorriso largo; texto pela pele
  face_injustica: face((g) => {
    // gota escorrendo de baixo da venda
    g.strokeStyle = '#3a1416'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(CX - 26, 132); g.lineTo(CX - 27, 160); g.stroke();
    // texto também no pescoço/mandíbula
    g.fillStyle = 'rgba(20,16,16,0.75)'; g.font = 'italic 10px serif';
    for (let y = 200; y < 256; y += 11) g.fillText(LATIN.slice((y * 3) % 60, (y * 3) % 60 + 40), CX - 90, y);
  }, {
    skin: '#d8c2b4',
    noEyes: true, // a faixa preta cobre os olhos
    eye: { iris: '#202020', tilt: 0.05 },
    brow: { angry: 2, thick: 4, color: '#0d0d0f' },
    mouth: { grin: true, mouthW: 15, lip: 'rgba(18,8,10,0.85)', lipLine: '#080406' }, // lábios escuros
  }),
  skin_injustica: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#d8c2b4';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = 'rgba(18,14,14,0.82)';
    let k = 0;
    for (let y = 14; y < 512; y += 15) {
      g.font = `${y % 45 === 14 ? 'bold ' : ''}italic 13px serif`;
      const line = (LATIN + LATIN).slice(k % LATIN.length, (k % LATIN.length) + 80);
      g.fillText(line, -((y * 7) % 40), y);
      k += 23;
    }
    // sigilo na palma (fica na região da mão)
    g.strokeStyle = '#140e0e'; g.lineWidth = 2;
    g.beginPath(); g.arc(256, 470, 22, 0, Math.PI * 2); g.moveTo(234, 470); g.lineTo(278, 470); g.moveTo(256, 448); g.lineTo(256, 492); g.stroke();
  }, { wrap: true }),

  // o poncho do Gal: pano preto gasto, a trama, as manchas desbotadas, os remendos costurados e a barra mais clara
  poncho_gal: () => canvasTex(512, 512, (g) => {
    const rnd = seeded(55);
    g.fillStyle = '#1d1c1c'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255,255,255,0.035)'; g.lineWidth = 1;
    for (let k = 0; k < 512; k += 3) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke();
      g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke();
    }
    for (let i = 0; i < 26; i++) { // o desbotado
      g.fillStyle = `rgba(90,86,100,${0.05 + rnd() * 0.07})`;
      g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 50, 10 + rnd() * 30, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 6; i++) { // os remendos com a costura em pontos
      const x = rnd() * 440, y = 60 + rnd() * 380, w = 30 + rnd() * 40, h = 24 + rnd() * 34;
      g.fillStyle = 'rgba(8,8,10,0.55)'; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(170,150,110,0.45)'; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.strokeRect(x + 2, y + 2, w - 4, h - 4); g.setLineDash([]);
    }
    const hem = g.createLinearGradient(0, 440, 0, 512);
    hem.addColorStop(0, 'rgba(110,100,90,0)'); hem.addColorStop(1, 'rgba(110,100,90,0.25)');
    g.fillStyle = hem; g.fillRect(0, 440, 512, 72);
  }, { wrap: true }),
  // a calça preta do Gal: pano gasto, joelhos desbotados e a barra puída
  pants_inj: () => canvasTex(256, 512, (g) => {
    const rnd = seeded(37);
    g.fillStyle = '#191818'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(255,255,255,0.04)'; g.lineWidth = 1;
    for (let k = -512; k < 512; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); }
    const knee = g.createRadialGradient(128, 300, 0, 128, 300, 70);
    knee.addColorStop(0, 'rgba(90,88,100,0.22)'); knee.addColorStop(1, 'rgba(90,88,100,0)');
    g.fillStyle = knee; g.fillRect(0, 220, 256, 160);
    g.strokeStyle = 'rgba(60,58,70,0.6)'; g.lineWidth = 2;
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let i = 0; i < 40; i++) { // a barra puída
      const x = rnd() * 256;
      g.strokeStyle = 'rgba(120,115,125,0.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, 490); g.lineTo(x + rnd() * 4 - 2, 512); g.stroke();
    }
  }, { wrap: true }),
  // ---------------- KIAN: sigilo na testa (lado direito), linha do olho, 3 riscos pretos
  // A MAGISTRADA: o rosto inteiro é a MÁSCARA DO DESESPERO (wiki) — oval branca encardida, três sulcos escuros em
  // forma de folha descendo dos olhos e da boca até a borda, a fenda de coração invertido no nariz (como uma caveira) e
  // o Símbolo da Relíquia de Conhecimento na testa. Em volta, a pele escura (as laterais e a nuca são cobertas pelas
  // tranças). Inspirada em "O Grito".
  face_magistrada: () => canvasTex(W, HT, (g) => { g.fillStyle = '#4a2e22'; g.fillRect(0, 0, W, HT); }), // só a pele: o rosto é a máscara
  // A MÁSCARA DO DESESPERO (miniatura de Desconjuração e Livro de Regras): osso, o Símbolo riscado muitas vezes na testa com a mancha
  // avermelhada, os sulcos de costelas dos olhos ao queixo, o do meio na boca e os dois da mandíbula, o nariz em coração invertido.
  // Mesma conta da malha (char_magistrada.py): u = 0,5 + x / 0,34 H; de cima (z = 0,2 H) para baixo (z = -0,2 H)
  mask_magistrada: () => canvasTex(870, 1024, (g, w, h) => {
    const rnd = seeded(1313), X = (x) => (0.5 + x / 0.34) * w, Z = (z) => (0.2 - z) / 0.4 * h, U = w / 0.34;
    const gr = g.createRadialGradient(X(-0.02), Z(0.07), 30, X(0), Z(0), h * 0.52);
    gr.addColorStop(0, '#d9d4ca'); gr.addColorStop(0.65, '#bcb6ab'); gr.addColorStop(1, '#8b857c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.085; g.fillStyle = `rgba(${120 + rnd() * 30 | 0},${40 + rnd() * 20 | 0},48,${0.12 + rnd() * 0.2})`; g.beginPath(); g.arc(X(Math.cos(a) * r), Z(0.1 + Math.sin(a) * r * 0.8), 2 + rnd() * 7, 0, Math.PI * 2); g.fill(); }
    // o Símbolo: círculos e triângulos repassados à mão
    g.strokeStyle = 'rgba(20,10,14,0.85)'; g.lineCap = 'round'; g.lineJoin = 'round';
    const cx = X(0), cy = Z(0.098), R = 0.044 * U, tre = () => (rnd() - 0.5) * R * 0.12;
    for (let k = 0; k < 4; k++) {
      g.lineWidth = 4 + rnd() * 3.4;
      for (const q of [1, 0.62, 0.3]) { g.beginPath(); g.ellipse(cx + tre(), cy + tre(), R * q * (0.95 + rnd() * 0.1), R * q * (0.95 + rnd() * 0.1), rnd(), 0, Math.PI * 2); g.stroke(); }
      for (const rot of [0, Math.PI]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = rot + i / 3 * Math.PI * 2 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * 1.32 + tre(), cy + Math.sin(a) * R * 1.32 + tre()); } g.stroke(); }
    }
    g.fillStyle = 'rgba(20,10,14,0.9)';
    for (const d of [-1.34, 1.34]) { g.beginPath(); g.arc(cx, cy + d * R, 8, 0, Math.PI * 2); g.fill(); }
    // os sulcos, com as costelas em arco
    const sulco = (xc, z0, z1, larg) => {
      const N = 60, borda = (s) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [X(xc(t) + s * larg(t)), Z(z0 + (z1 - z0) * t)]; });
      const L = borda(-1), D = borda(1);
      const cam = () => { g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); D.reverse().forEach(([x, y]) => g.lineTo(x, y)); D.reverse(); g.closePath(); };
      cam(); g.strokeStyle = 'rgba(60,50,48,0.35)'; g.lineWidth = 26; g.stroke();
      cam(); g.fillStyle = '#1b1517'; g.fill();
      g.save(); cam(); g.clip();
      g.strokeStyle = 'rgba(150,140,130,0.75)'; g.lineWidth = 3.4;
      for (let i = 1; i < N; i += 2) { const [x0, y0] = L[i], [x1, y1] = D[i]; g.beginPath(); g.moveTo(x0 - 4, y0 - 5); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 13, x1 + 4, y1 - 5); g.stroke(); }
      g.restore();
      cam(); g.strokeStyle = '#0d090b'; g.lineWidth = 5; g.stroke();
    };
    const seno = (t, p = 0.8) => Math.sin(Math.PI * t) ** p;
    for (const s of [-1, 1]) {
      sulco((t) => s * (0.02 + 0.045 * Math.sin(Math.PI * t ** 0.8 * 0.75)), 0.038, -0.102, (t) => 0.021 * seno(t ** 0.85) + 0.001);
      sulco((t) => s * (0.106 - 0.04 * t ** 1.5), -0.012, -0.108, (t) => 0.0105 * seno(t) + 0.0008);
    }
    sulco(() => 0, -0.05, -0.142, (t) => 0.0145 * seno(t) + 0.001);
    g.fillStyle = '#0d090b'; // o nariz: o coração de cabeça para baixo
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Z(0.012)); g.quadraticCurveTo(X(s * 0.003), Z(-0.008), X(s * 0.0125), Z(-0.024)); g.quadraticCurveTo(X(s * 0.008), Z(-0.036), X(0), Z(-0.024)); g.fill(); }
    // o rachado e a sujeira das beiras
    g.strokeStyle = 'rgba(50,40,38,0.55)'; g.lineWidth = 2.4;
    for (const pts of [[[0.115, 0.12], [0.1, 0.085], [0.108, 0.05], [0.098, 0.03]], [[-0.12, 0.06], [-0.105, 0.045], [-0.108, 0.02]], [[0.05, 0.185], [0.043, 0.165], [0.05, 0.15]]]) { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); }
  }),
  // O ESTRANGEIRO: a máscara cinza "em forma de cabeça humana" (os olhos verdes e a divisão do meio são malha; aqui só o
  // relevo: maçãs e testa marcadas, arranhões e o cinza frio) — a cabeça inteira é a máscara
  // O DIABO (o de Ordem Paranormal, a miniatura do usuário): pele vermelha, olhos amarelos estreitos e maldosos sob a
  // testa franzida, nariz enrugado e o SORRISO enorme de orelha a orelha cheio de dentes finos e pontudos
  face_o_diabo: () => canvasTex(W, HT, (g) => {
    g.fillStyle = '#a8262a'; g.fillRect(0, 0, W, HT);
    const shade = g.createRadialGradient(CX, 130, 20, CX, 130, 200);
    shade.addColorStop(0, 'rgba(255,120,100,0.18)'); shade.addColorStop(1, 'rgba(40,0,0,0.35)');
    g.fillStyle = shade; g.fillRect(0, 0, W, HT);
    // rugas da testa franzida
    g.strokeStyle = 'rgba(60,6,10,0.7)'; g.lineWidth = 2.4;
    for (const dy of [0, 10, 20]) { g.beginPath(); g.moveTo(CX - 40, 70 + dy); g.quadraticCurveTo(CX, 82 + dy, CX + 40, 70 + dy); g.stroke(); }
    for (const sx of [-1, 1]) {
      // sobrancelha em V (cara de deboche)
      g.lineWidth = 5; g.beginPath(); g.moveTo(CX + sx * 12, EYE_Y - 4); g.lineTo(CX + sx * 56, EYE_Y - 20); g.stroke();
      // olho amarelo estreito com a pupila em fenda
      g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 4, 16, 6, sx * -0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1a0a04'; g.fillRect(CX + sx * 32 - 1.5, EYE_Y - 2, 3, 12);
      // maçãs do rosto puxadas pelo sorriso
      g.lineWidth = 2.4; g.beginPath(); g.moveTo(CX + sx * 22, NOSE_Y + 6); g.quadraticCurveTo(CX + sx * 54, NOSE_Y + 2, CX + sx * 74, NOSE_Y + 26); g.stroke();
    }
    // nariz enrugado
    g.beginPath(); g.moveTo(CX - 8, NOSE_Y + 4); g.quadraticCurveTo(CX, NOSE_Y + 10, CX + 8, NOSE_Y + 4); g.stroke();
    // o sorriso: boca larga escura e duas fileiras de dentes finos
    const y0 = MOUTH_Y + 2, wq = 78;
    g.fillStyle = '#2a0406';
    g.beginPath(); g.moveTo(CX - wq, y0 - 10); g.quadraticCurveTo(CX, y0 + 40, CX + wq, y0 - 10); g.quadraticCurveTo(CX, y0 + 14, CX - wq, y0 - 10); g.fill();
    g.fillStyle = '#f2ead8';
    for (let i = -10; i <= 10; i++) {
      const x = CX + i * (wq / 11);
      const top = y0 - 10 + (1 - (i / 11) ** 2) * 12;
      const bot = y0 - 10 + (1 - (i / 11) ** 2) * 36;
      g.beginPath(); g.moveTo(x - 3, top); g.lineTo(x + 3, top); g.lineTo(x, top + 9); g.fill();
      g.beginPath(); g.moveTo(x - 3, bot); g.lineTo(x + 3, bot); g.lineTo(x, bot - 9); g.fill();
    }
  }),
  face_estrangeiro: () => canvasTex(W, HT, (g) => {
    g.fillStyle = '#8a8c88'; g.fillRect(0, 0, W, HT);
    const grd = g.createRadialGradient(CX, 110, 10, CX, 120, 150);
    grd.addColorStop(0, '#b4b6b0'); grd.addColorStop(1, '#6a6c68');
    g.fillStyle = grd; g.fillRect(CX - 160, 0, 320, HT);
    // relevo: sobrancelhas fundas sobre os olhos, maçãs e o queixo
    g.strokeStyle = 'rgba(40,42,40,0.55)'; g.lineWidth = 3;
    for (const sx of [-1, 1]) {
      g.beginPath(); g.moveTo(CX + sx * 18, EYE_Y - 18); g.quadraticCurveTo(CX + sx * 48, EYE_Y - 30, CX + sx * 72, EYE_Y - 8); g.stroke();
      g.beginPath(); g.moveTo(CX + sx * 30, NOSE_Y + 8); g.quadraticCurveTo(CX + sx * 56, NOSE_Y + 4, CX + sx * 70, NOSE_Y - 24); g.stroke();
      g.beginPath(); g.ellipse(CX + sx * 46, EYE_Y, 34, 18, sx * -0.35, 0, Math.PI * 2); g.fillStyle = 'rgba(20,24,20,0.6)'; g.fill(); // órbita escura em volta do olho
    }
    g.beginPath(); g.moveTo(CX - 26, MOUTH_Y + 18); g.quadraticCurveTo(CX, MOUTH_Y + 30, CX + 26, MOUTH_Y + 18); g.stroke();
    // arranhões e manchas
    g.strokeStyle = 'rgba(30,30,30,0.3)'; g.lineWidth = 1;
    for (let i = 0; i < 40; i++) { const x = CX - 140 + localRandom() * 280, y = localRandom() * HT; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 18, y + localRandom() * 12); g.stroke(); }
  }),
  // KIAN: olhos dourados; do lado DIREITO dele o losango de penas na testa e o risco branco que cruza o olho e desce até a
  // boca; do lado esquerdo as listras PRETAS de pincel, da testa ao queixo; barba por fazer
  face_desconjurado: () => {
    const map = face((g) => {
      stubble(g, 'rgba(10,6,4,0.5)', 2000, { y0: 146, y1: 228, w: 82 });
      g.strokeStyle = 'rgba(28,15,10,0.5)'; g.lineWidth = 1.8; g.lineCap = 'round'; // as rugas entre as sobrancelhas e a cicatriz do Luciano (o corpo é o dele)
      for (const [x0, y0, x1, y1] of [[CX - 6, 92, CX - 8, 104], [CX + 6, 91, CX + 7, 103], [CX - 58, EYE_Y + 14, CX - 46, EYE_Y + 24]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      pincel(g, [[CX + 26, 84], [CX + 25, 102], [CX + 29, 128], [CX + 36, 152], [CX + 32, 186]], 10, 'rgba(12,8,7,0.9)');
      pincel(g, [[CX + 50, 86], [CX + 46, 104], [CX + 48, 130], [CX + 58, 150], [CX + 55, 180]], 11, 'rgba(12,8,7,0.9)');
      pincel(g, [[CX + 24, 158], [CX + 27, 176], [CX + 18, 202]], 9, 'rgba(12,8,7,0.9)');
      paintKianSigils(g, '#f4ead2');
    }, {
      skin: '#5a3a28', // o tom do casal Carvalho (o corpo é o do Luciano)
      eye: { iris: '#c47e18', irisLight: '#ffd45a', tilt: 0.06, bags: true },
      brow: { angry: 4, thick: 8, color: '#120c0a' },
      mouth: { mouthW: 16, smile: -1, lipLine: '#1e100c', lip: 'rgba(70,30,24,0.55)' },
      // sem barba cheia (Desconjuração); a de Calamidade é malha e cresce na Transformação
    })();
    const emissiveMap = canvasTex(W, HT, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, HT);
      paintKianSigils(g, '#b9a274');
    }, { wrap: true });
    return { map, emissiveMap, emissive: 0xffe2a8 };
  },
  // TRONCO do Kian, pintado por coordenada: P(a, z) = ângulo (0 = frente, + = esquerda dele) e altura em H acima do quadril
  // (o char_kian.py grava o UV com a mesma conta). Copia a "Miniatura Kian marcado": o V é uma FAIXA de escrita preta entre
  // dois fios brancos, do ombro ao esterno; os fios que descem do pescoço; os que riscam o peitoral; as colunas de escrita
  skin_torso_kian: () => {
    const paint = (N, glow) => canvasTex(N, N, (g) => {
      const rnd = seeded(77), S2 = N / 1024;
      g.scale(S2, S2);
      const P = (a, z) => [(0.5 + a / (Math.PI * 2)) * 1024, (0.78 - z) / 0.86 * 1024];
      g.fillStyle = glow ? '#000' : '#5a3a28'; g.fillRect(0, 0, 1024, 1024);
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (!glow) {
        // o traço de nanquim dos músculos: peitoral, gomos, oblíquos, clavículas, escápulas e a coluna
        const tinta = (w, ...pts) => { g.strokeStyle = 'rgba(26,14,9,0.62)'; g.lineWidth = w; g.beginPath(); pts.forEach(([a, z], i) => (i ? g.lineTo(...P(a, z)) : g.moveTo(...P(a, z)))); g.stroke(); };
        for (const s of [-1, 1]) {
          tinta(5, [s * 0.08, 0.385], [s * 0.35, 0.37], [s * 0.7, 0.375], [s * 0.98, 0.41]);
          for (const z of [0.3, 0.225, 0.15]) tinta(3.4, [s * 0.05, z], [s * 0.2, z - 0.008], [s * 0.38, z + 0.008]);
          tinta(3, [s * 0.5, 0.33], [s * 0.46, 0.2], [s * 0.5, 0.08]);
          for (let k = 0; k < 4; k++) tinta(3, [s * (0.85 + k * 0.05), 0.33 - k * 0.045], [s * (1.02 + k * 0.05), 0.345 - k * 0.045]);
          tinta(4, [s * 0.4, 0.1], [s * 0.2, 0.0], [s * 0.1, -0.05]);
          tinta(3, [s * 0.12, 0.7], [s * 0.1, 0.64], [s * 0.16, 0.59]);
          tinta(4, [s * 2.0, 0.5], [s * 2.35, 0.4], [s * 2.6, 0.44]);
        }
        tinta(4, [0, 0.36], [0, 0.04]); tinta(4, [Math.PI, 0.5], [Math.PI, 0.05]); tinta(4, [-Math.PI, 0.5], [-Math.PI, 0.05]);
        // a escrita preta: a faixa do V (três linhas), as colunas do peito e da barriga, as costas
        const preto = 'rgba(12,7,5,0.88)';
        const fila = (a0, z0, a1, z1, s, n, passo) => { const [x0, y0] = P(a0, z0), [x1, y1] = P(a1, z1), l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l; for (let k = 0; k < n; k++) { const d = (k - (n - 1) / 2) * passo; escrita(g, x0 + nx * d, y0 + ny * d, x1 + nx * d, y1 + ny * d, s, preto, rnd); } };
        for (const s of [-1, 1]) {
          const e = s < 0 ? [-1.55, 0.6, -0.1, 0.475] : [0.1, 0.475, 1.55, 0.6];
          fila(...e, 21, 3, 22);
          fila(s * 2.0, 0.6, s * 3.0, 0.42, 21, 2, 24); // as costas repetem o V
          fila(s * 2.86, 0.4, s * 2.86, 0.03, 18, 1, 20);
        }
        fila(-0.06, 0.41, -0.05, -0.02, 20, 3, 21);
        fila(0.44, 0.42, 0.74, 0.06, 23, 2, 24);
        fila(-0.56, 0.43, -0.72, 0.24, 21, 2, 22);
      }
      // os fios brancos, com um brilho só na beira
      const fio = (...pts) => {
        for (const [lw, st] of glow ? [[9, '#a5946c']] : [[13, 'rgba(255,238,200,0.22)'], [6.5, '#fbf4e2']]) {
          g.strokeStyle = st; g.lineWidth = lw; g.beginPath(); pts.forEach(([a, z], i) => (i ? g.lineTo(...P(a, z)) : g.moveTo(...P(a, z)))); g.stroke();
        }
      };
      const seta = (a, z, da, dz) => { // a ponta cheia, no fim do fio
        const [x, y] = P(a, z), [x2, y2] = P(a + da, z + dz), l = Math.hypot(x2 - x, y2 - y), ux = (x2 - x) / l, uy = (y2 - y) / l;
        g.fillStyle = glow ? '#a5946c' : '#fbf4e2';
        g.beginPath(); g.moveTo(x + ux * 20, y + uy * 20); g.lineTo(x - uy * 12, y + ux * 12); g.lineTo(x + uy * 12, y - ux * 12); g.fill();
      };
      fio([-1.42, 0.645], [-0.16, 0.515]); seta(-0.16, 0.515, 0.1, -0.012);
      fio([0.16, 0.515], [1.36, 0.64]); seta(1.36, 0.64, 0.1, 0.01);
      fio([-1.62, 0.575], [0, 0.42], [0.5, 0.34]); seta(-1.2, 0.535, 0.1, -0.012);
      fio([-0.3, 0.418], [0.12, 0.424], [1.62, 0.575]);
      fio([-0.98, 0.76], [-1.12, 0.66], [-1.02, 0.608]); fio([-0.7, 0.76], [-0.78, 0.586]);
      fio([0.62, 0.76], [0.66, 0.572]); fio([0.98, 0.76], [1.0, 0.606]);
      fio([-0.42, 0.46], [-0.6, 0.35]); seta(-0.52, 0.4, -0.02, -0.02); fio([-1.5, 0.42], [-0.56, 0.4]);
      fio([0.36, 0.455], [0.62, 0.25]); seta(0.62, 0.25, 0.012, -0.012);
      fio([0.66, 0.345], [1.05, 0.315], [1.5, 0.325]);
      fio([-0.2, 0.17], [-0.16, 0.07]);
      for (const s of [-1, 1]) { fio([s * 1.62, 0.575], [s * Math.PI, 0.38]); fio([s * 1.75, 0.65], [s * 2.95, 0.485]); fio([s * 2.6, 0.36], [s * 2.74, 0.16]); }
    }, { wrap: true });
    return { map: paint(1024, false), emissiveMap: paint(512, true), emissive: 0xffe2a8 };
  },
  // braços e mãos do Kian: pele preta de tão escrita, fileiras de tamanhos diferentes, os fios brancos com setas entre elas
  arms_kian: () => {
    const paint = (k, glow) => canvasTex(512 * k, 1024 * k, (g) => {
      const rnd = seeded(204);
      g.scale(k, k);
      g.fillStyle = glow ? '#000' : '#1c120d'; g.fillRect(0, 0, 512, 1024);
      const cor = glow ? '#6e6248' : '#f1e7d0';
      let y = 14;
      for (let i = 0; y < 1016; i++) {
        const s = [22, 26, 19, 34, 24, 20, 17, 17][i % 8];
        escrita(g, 0, y, 512, y, s, cor, rnd, 0.97);
        y += s * 1.06;
        if (i % 7 === 6) { // o fio branco, com a seta
          y += 6;
          g.strokeStyle = glow ? '#a5946c' : '#fbf4e2'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
          g.fillStyle = g.strokeStyle;
          for (const x of [150, 420]) { g.beginPath(); g.moveTo(x + 15, y); g.lineTo(x - 12, y - 12); g.lineTo(x - 12, y + 12); g.fill(); }
          y += 22;
        }
      }
    }, { wrap: true });
    return { map: paint(1, false), emissiveMap: paint(0.5, true), emissive: 0xffe2a8 };
  },
  // os pés: a pele com a escrita PRETA (no pé ela não brilha)
  feet_kian: () => canvasTex(256, 256, (g) => {
    const rnd = seeded(31);
    g.fillStyle = '#5a3a28'; g.fillRect(0, 0, 256, 256);
    for (let y = 8; y < 256; y += 19) escrita(g, 0, y, 256, y, 17, 'rgba(12,7,5,0.88)', rnd, 0.94);
  }, { wrap: true }),
  skin_desconjurado: () => {
    const paint = (g, glowOnly) => {
      g.fillStyle = glowOnly ? '#000' : '#5e4234';
      g.fillRect(0, 0, 512, 512);
      if (!glowOnly) {
        // faixas de glifos escritos (escuros, com brilho fraco)
        for (let band = 0; band < 512; band += 64) glyphs(g, 0, band, 512, 40, 'rgba(250,236,200,0.55)', 12, 0.75);
      } else {
        for (let band = 0; band < 512; band += 64) glyphs(g, 0, band, 512, 40, 'rgba(255,210,120,0.55)', 12, 0.75);
      }
      // linhas luminosas tipo circuito com setas
      g.strokeStyle = glowOnly ? '#ffd27a' : '#fff1c8';
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(180, 0); g.lineTo(256, 150); g.lineTo(332, 0); g.stroke();
      g.beginPath(); g.moveTo(256, 150); g.lineTo(256, 512); g.stroke();
      g.beginPath(); g.moveTo(140, 230); g.lineTo(372, 190); g.stroke();
      for (const [x, y] of [[372, 190], [140, 230]]) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x > 256 ? -12 : 12), y - 7); g.moveTo(x, y); g.lineTo(x + (x > 256 ? -12 : 12), y + 7); g.stroke();
      }
    };
    const map = canvasTex(512, 512, (g) => paint(g, false), { wrap: true });
    const emissiveMap = canvasTex(512, 512, (g) => paint(g, true), { wrap: true });
    return { map, emissiveMap, emissive: 0xffd27a };
  },

  // ---------------- DANTE (Calamidade), refeito em 2026-12-25: FECHADO, a pele limpa; ABERTO (forma dante_aberto), as tatuagens voltam: as
  // fórmulas no braço direito, as pintas e espirais no esquerdo e no pescoço (props.js → DANTE_OPEN troca os materiais)
  face_dante: danteFace(false),
  face_dante_open: danteFace(true),

  // ---------------- NUBI (Escriptas): pele escura, olhos pretos, uma FAIXA PRETA descendo de cada olho até o queixo,
  // "MORTE" escrito na testa e as tatuagens dos Escriptas subindo pelo pescoço (wiki "Nubi" + a arte de referência)
  face_nubi: nubiFace(false),
  face_nubi_open: nubiFace(true),
  // pele dos braços, mãos, pernas e pés: escura, com fileiras de escrita dos Escriptas em tinta preta
  skin_nubi: () => canvasTex(256, 512, (g) => {
    g.fillStyle = '#5a3828'; g.fillRect(0, 0, 256, 512);
    for (let y = 8; y < 512; y += 26) glyphs(g, 0, y, 256, 16, 'rgba(16,8,6,0.82)', 13, 0.55);
    g.strokeStyle = 'rgba(16,8,6,0.7)'; g.lineWidth = 2;
    for (const y of [150, 330]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  }, { wrap: true }),
  // tronco: o mesmo, com uma coluna de escrita descendo pelo meio da barriga e linhas finas nos lados
  skin_torso_nubi: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#5a3828'; g.fillRect(0, 0, 512, 512);
    for (let y = 10; y < 512; y += 30) glyphs(g, 0, y, 512, 18, 'rgba(16,8,6,0.7)', 12, 0.42);
    g.fillStyle = 'rgba(12,6,4,0.9)';
    for (let y = 40; y < 470; y += 16) glyphs(g, 236, y, 40, 14, 'rgba(12,6,4,0.95)', 13, 0.95);
  }, { wrap: true }),
  // manto preto: dobras verticais (faixas um pouco mais claras e mais escuras) e a barra gasta
  cloak_nubi: () => canvasTex(512, 512, (g) => {
    g.fillStyle = '#141114'; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 32) {
      const grd = g.createLinearGradient(x, 0, x + 32, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.05)'); grd.addColorStop(1, 'rgba(0,0,0,0.12)');
      g.fillStyle = grd; g.fillRect(x, 0, 32, 512);
    }
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 60; i++) { const x = localRandom() * 512, y = 420 + localRandom() * 92; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (localRandom() - 0.5) * 8, y + 10); g.stroke(); }
  }, { wrap: true }),
  // tranças pretas puxadas para trás: listras finas com brilho azulado
  hair_nubi: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#0e0a0c'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 12) {
      g.fillStyle = 'rgba(90,90,110,0.18)'; g.fillRect(x + 3, 0, 3, 256);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 9, 0, 2, 256);
    }
  }, { wrap: true }),
  skin_dante: () => canvasTex(256, 256, (g) => dantePele(g, 256, 256), { wrap: true }),
  skin_dante_dir: () => canvasTex(256, 256, (g) => dantePele(g, 256, 256), { wrap: true }),
  skin_dante_esq: () => canvasTex(256, 256, (g) => dantePele(g, 256, 256), { wrap: true }),
  skin_dante_open: () => canvasTex(512, 512, (g) => { dantePele(g, 512, 512); dantePintas(g, { x: 0, y: 0, w: 512, h: 512 }, 1.1, 5); }, { wrap: true }),
  skin_dante_dir_open: () => canvasTex(512, 512, (g) => { dantePele(g, 512, 512); danteFormulas(g, 512, 512); }, { wrap: true }),
  skin_dante_esq_open: () => canvasTex(512, 512, (g) => { dantePele(g, 512, 512); dantePintas(g, { x: 0, y: 0, w: 512, h: 512 }, 1, 21); }, { wrap: true }),

  // ---------------- CRISTINO (Transtornados, Hexatombe): 45 anos, pele curtida de sol, barba por fazer, o olho DIREITO
  // cego (leitoso, atravessado por uma cicatriz de combate) e outras cicatrizes; bigode grosso (volume no modelo)
  face_cristino: face((g) => {
    stubble(g, 'rgba(48,30,18,0.5)', 1700, { y0: 140, y1: 228, w: 84 });
    // o olho direito CEGO: a íris some num branco leitoso (pintado por cima do olho normal)
    const blind = g.createRadialGradient(CX - 32, EYE_Y - 1, 1, CX - 32, EYE_Y - 1, 7);
    blind.addColorStop(0, '#e4ded4'); blind.addColorStop(1, '#bdb4a8');
    g.fillStyle = blind;
    g.beginPath(); g.arc(CX - 32, EYE_Y - 1, 6.4, 0, Math.PI * 2); g.fill();
    // a cicatriz que cega o olho direito (x < 256): da testa até a maçã do rosto
    g.strokeStyle = 'rgba(120,58,44,0.9)'; g.lineWidth = 3.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX - 40, EYE_Y - 34); g.lineTo(CX - 30, EYE_Y - 4); g.lineTo(CX - 26, EYE_Y + 30); g.stroke();
    g.strokeStyle = 'rgba(230,180,160,0.5)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(CX - 39, EYE_Y - 33); g.lineTo(CX - 29, EYE_Y - 4); g.lineTo(CX - 25, EYE_Y + 29); g.stroke();
    // cicatrizes menores: a bochecha esquerda e o queixo
    g.strokeStyle = 'rgba(120,64,48,0.7)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(CX + 44, NOSE_Y - 4); g.lineTo(CX + 60, NOSE_Y + 10); g.stroke();
    g.beginPath(); g.moveTo(CX + 8, MOUTH_Y + 30); g.lineTo(CX + 18, MOUTH_Y + 40); g.stroke();
    // rugas de quem vive no sol
    g.strokeStyle = 'rgba(90,50,32,0.4)'; g.lineWidth = 1.3;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CX + s * 56, EYE_Y - 2 + k * 5); g.lineTo(CX + s * 68, EYE_Y - 6 + k * 8); g.stroke(); }
    g.beginPath(); g.moveTo(CX - 22, EYE_Y - 36); g.lineTo(CX + 22, EYE_Y - 36); g.stroke();
  }, {
    skin: '#b88262',
    eye: { iris: '#3a2616', irisLight: '#6a4a2a', tilt: -0.05, h: 6.5, lid: 4 },
    brow: { angry: 2, thick: 7, color: '#2e1e14' },
    mouth: { mouthW: 18, lip: 'rgba(110,60,44,0.7)' },
  }),
  // ---------------- MOSTO (Transtornados, Hexatombe; arte da wiki sem máscara): o rosto que o Colosso destruiu — o lado
  // DIREITO (x < 256) cheio de feridas abertas mal costuradas, o olho ESQUERDO (x > 256) é só um buraco escuro (os arames
  // saem dele no modelo) e o olho que sobrou tem a íris VERMELHA; sobrancelha franzida, barba rala loira
  face_mosto: face((g) => {
    stubble(g, 'rgba(130,90,40,0.35)', 1300, { y0: 150, y1: 228, w: 92 });
    // o buraco do olho esquerdo: carne escura e o sangue escorrido
    const hole = g.createRadialGradient(CX + 32, EYE_Y, 2, CX + 32, EYE_Y, 20);
    hole.addColorStop(0, '#1a0606'); hole.addColorStop(0.55, '#4a0c0c'); hole.addColorStop(1, 'rgba(120,40,34,0)');
    g.fillStyle = hole; g.beginPath(); g.ellipse(CX + 32, EYE_Y, 21, 15, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(110,14,14,0.75)'; g.fillRect(CX + 28, EYE_Y + 10, 4, 34); g.fillRect(CX + 38, EYE_Y + 8, 3, 22);
    // o lado direito: as feridas abertas (rasgos vermelhos) com os pontos pretos atravessados
    const rnd = seeded(77);
    const wound = (x0, y0, x1, y1) => {
      g.strokeStyle = 'rgba(90,10,12,0.9)'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = 'rgba(190,60,50,0.85)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 8));
      g.strokeStyle = 'rgba(20,12,10,0.95)'; g.lineWidth = 1.6;
      const nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny) || 1;
      for (let k = 0; k <= n; k++) {
        const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
        g.beginPath(); g.moveTo(x - nx / L * 6, y - ny / L * 6); g.lineTo(x + nx / L * 6, y + ny / L * 6); g.stroke();
      }
    };
    wound(CX - 70, EYE_Y - 46, CX - 34, EYE_Y - 16);
    wound(CX - 78, EYE_Y + 4, CX - 52, EYE_Y + 52);
    wound(CX - 46, NOSE_Y + 6, CX - 18, MOUTH_Y + 26);
    wound(CX - 20, EYE_Y - 60, CX + 6, EYE_Y - 30);
    for (let i = 0; i < 14; i++) { // inchaço e hematomas
      g.fillStyle = `rgba(${120 + rnd() * 40},${40 + rnd() * 20},${50 + rnd() * 20},0.22)`;
      g.beginPath(); g.ellipse(CX - 40 - rnd() * 50, EYE_Y - 20 + rnd() * 90, 8 + rnd() * 14, 6 + rnd() * 10, 0, 0, Math.PI * 2); g.fill();
    }
    // cicatrizes velhas do lado bom
    g.strokeStyle = 'rgba(120,64,48,0.6)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(CX + 50, NOSE_Y); g.lineTo(CX + 64, NOSE_Y + 22); g.stroke();
  }, {
    skin: '#c08868',
    eye: { iris: '#c01010', irisLight: '#ff3a2a', tilt: -0.05, h: 6.5, lid: 4 },
    brow: { angry: 4, thick: 6, color: '#6a4a22' },
    mouth: { mouthW: 19, lip: 'rgba(110,50,40,0.75)' },
  }),
  // o tronco (aparece nas costas e nos lados do avental): cicatrizes e costuras grossas
  skin_torso_mosto: () => canvasTex(512, 256, (g) => {
    g.fillStyle = '#c08868'; g.fillRect(0, 0, 512, 256);
    const sh = g.createLinearGradient(0, 0, 0, 256);
    sh.addColorStop(0, 'rgba(255,220,190,0.06)'); sh.addColorStop(1, 'rgba(60,20,10,0.2)');
    g.fillStyle = sh; g.fillRect(0, 0, 512, 256);
    mostoStitches(g, 512, 256, 18, 31);
  }, { wrap: true }),
  // braço direito: as costuras e cicatrizes da arte
  arm_mosto: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#c08868'; g.fillRect(0, 0, 256, 256);
    mostoStitches(g, 256, 256, 9, 53);
  }, { wrap: true }),
  // braço esquerdo: a tatuagem do símbolo do Diabo no lado de fora (u = 0,75) e as costuras
  arm_mosto_tattoo: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#c08868'; g.fillRect(0, 0, 256, 256);
    mostoStitches(g, 256, 256, 6, 67);
    g.save(); g.translate(192, 70); g.strokeStyle = 'rgba(24,16,16,0.88)'; g.lineWidth = 4; g.lineCap = 'round';
    // a cruz invertida dentro do círculo com as pontas — o "símbolo do Diabo" das artes (linhas grossas de tatuagem)
    g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 34); g.moveTo(-16, 14); g.lineTo(16, 14); g.stroke();
    for (const a of [-2.4, -0.75]) { g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a) * 52, Math.sin(a) * 52); g.stroke(); }
    g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 42, 0.3, 2.8); g.stroke();
    g.restore();
  }, { wrap: true }),
  // o AVENTAL de açougueiro: branco encardido, o sangue encharcando a barra e a frente, a MÃO de sangue na barriga
  apron_mosto: () => canvasTex(256, 512, (g) => {
    caioCloth(g, 256, 512, 91);
    caioSpatter(g, 256, 512, 26, 92);
    caioSoak(g, 256, 380, 132, 0.8, 93); // a barra, de baixo para cima
    const rnd = seeded(94);
    for (let i = 0; i < 40; i++) { // os escorridos verticais da frente
      g.fillStyle = `rgba(${110 + rnd() * 40},16,18,${0.25 + rnd() * 0.35})`;
      g.fillRect(40 + rnd() * 176, 120 + rnd() * 200, 2 + rnd() * 4, 20 + rnd() * 70);
    }
    // a mão de sangue na barriga (a arte)
    g.save(); g.translate(150, 230); g.rotate(-0.3); g.fillStyle = 'rgba(130,16,18,0.8)';
    g.beginPath(); g.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2); g.fill();
    for (const [x, l] of [[-14, 26], [-5, 32], [4, 32], [13, 26]]) g.fillRect(x - 3, -18 - l, 7, l);
    g.fillRect(-26, -4, 10, 20);
    g.restore();
  }, { wrap: true }),
  // o SACO DE PÃO: papel pardo, as dobras e vincos, manchas de gordura e de sangue (os furos dos olhos são malhas)
  bag_mosto: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#a88252'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(101);
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(80,56,30,0.12)' : 'rgba(210,180,130,0.12)'; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    g.strokeStyle = 'rgba(70,46,24,0.4)'; g.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) { const x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 60); g.stroke(); }
    for (const x of [0, 64, 128, 192]) { g.strokeStyle = 'rgba(60,40,20,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 256); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(90,60,30,0.25)'; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 10 + rnd() * 18, 8 + rnd() * 12, 0, 0, Math.PI * 2); g.fill(); }
    caioSpatter(g, 256, 256, 4, 117); // poucas manchas (uma redonda na bochecha parecia rosto pintado)
  }, { wrap: true }),
  // a calça jeans cinza-azulada, gasta e manchada de sangue
  jeans_mosto: () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#56657a'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(30,40,60,0.22)'; g.lineWidth = 1;
    for (let i = -256; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
    const fade = g.createRadialGradient(128, 130, 4, 128, 130, 90);
    fade.addColorStop(0, 'rgba(220,230,240,0.25)'); fade.addColorStop(1, 'rgba(220,230,240,0)');
    g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
    caioSpatter(g, 256, 256, 8, 111);
  }, { wrap: true }),
  // camisa social azul-esverdeada, amassada e suja de sangue
  shirt_cristino: () => canvasTex(512, 256, (g, w, h) => {
    const rnd = leather(g, w, h, '#3f8a86', 23, { dark: '14,40,40', light: '140,200,190', marks: 40 });
    g.strokeStyle = 'rgba(14,40,40,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 24; i++) { const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 6, x + 22, y + 3); g.stroke(); }
  }, { wrap: true }),
  // a jaqueta de couro marrom-avermelhada: costuras grossas e o grande SÍMBOLO DE SANGUE costurado nas costas (u = 0,5;
  // no UV da jaqueta a barra fica no alto do canvas, então o símbolo vai de cabeça para baixo, na parte de baixo)
  jacket_cristino: () => canvasTex(512, 512, (g, w, h) => {
    leather(g, w, h, '#8a4a2c', 31, { marks: 24 });
    g.strokeStyle = 'rgba(40,16,8,0.6)'; g.lineWidth = 2; g.setLineDash([7, 5]);
    for (const x of [96, 416]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } // costuras dos lados
    g.beginPath(); g.moveTo(0, 30); g.lineTo(w, 30); g.stroke();
    g.setLineDash([]);
    bloodSymbol(g, 256, 360, 210, '#3a160c', { down: true, stitch: 'rgba(220,190,150,0.55)' });
  }, { wrap: true }),
  // acabamento branco das bordas: ziguezague marrom (os "dentes" da arte)
  trim_cristino: () => canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6a3a20';
    for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 16); g.lineTo(0, y + 32); g.closePath(); g.fill(); }
  }, { wrap: true, repeat: [1, 4] }),
  // calça de couro: costuras em X subindo as laterais
  pants_cristino: () => canvasTex(256, 256, (g, w, h) => {
    leather(g, w, h, '#7a4630', 47);
    g.strokeStyle = 'rgba(232,214,180,0.75)'; g.lineWidth = 1.6;
    for (const x0 of [64, 192]) {
      for (let y = 8; y < h; y += 18) { g.beginPath(); g.moveTo(x0 - 6, y); g.lineTo(x0 + 6, y + 12); g.moveTo(x0 + 6, y); g.lineTo(x0 - 6, y + 12); g.stroke(); }
    }
  }, { wrap: true }),
  // faixas das canelas: pano cru com as manchas de sangue
  bandage_cristino: () => canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#d8ccbc'; g.fillRect(0, 0, w, h);
    let s = 9;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.strokeStyle = 'rgba(120,100,80,0.35)'; g.lineWidth = 1;
    for (let y = 4; y < h; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd() * 2); g.stroke(); }
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(${120 + rnd() * 40 | 0},10,12,${0.45 + rnd() * 0.4})`;
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 14, 2 + rnd() * 8, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),
  // o couro do chapéu: claro, gasto, com a costura da aba
  hat_cristino: () => canvasTex(256, 256, (g, w, h) => {
    leather(g, w, h, '#9a5a34', 59, { marks: 40 });
    g.strokeStyle = 'rgba(232,210,170,0.6)'; g.lineWidth = 1.4; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(0, 40); g.lineTo(w, 40); g.stroke();
    g.setLineDash([]);
  }, { wrap: true }),

  // ---------------- CRISTOPHER "CRIS" COHEN (Ordo Realitas, OSNF): 59 anos, olhos azuis, rugas, barba por fazer grisalha e
  // a grande QUEIMADURA no lado ESQUERDO do rosto (x > 256): faixas vermelho-arroxeadas repuxadas, da testa ao queixo
  face_cristopher: face((g) => {
    stubble(g, 'rgba(150,140,130,0.55)', 1800, { y0: 140, y1: 228, w: 86 });
    // a queimadura (Desconjuração / OSNF): só o lado ESQUERDO — da testa, pelo olho e a bochecha, até o maxilar e a
    // orelha; não passa do nariz nem pega a boca. Base vermelho-arroxeada e as faixas de pele repuxada, irregulares
    g.save();
    g.beginPath();
    g.moveTo(CX + 18, 40); g.quadraticCurveTo(CX + 50, 26, CX + 104, 44); g.lineTo(CX + 130, 150); g.quadraticCurveTo(CX + 118, 224, CX + 66, 238);
    g.quadraticCurveTo(CX + 44, 206, CX + 40, 176); g.quadraticCurveTo(CX + 24, 150, CX + 22, 120); g.quadraticCurveTo(CX + 14, 80, CX + 18, 40); g.closePath();
    g.clip();
    g.fillStyle = '#7d3f42'; g.fillRect(0, 0, W, HT);
    let sd = 5;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    // as faixas repuxadas: cada uma é uma língua de pele que afina para o meio do rosto, clara no lombo e escura na dobra
    const faixa = (x0, y, alt, cor) => {
      g.fillStyle = cor;
      g.beginPath(); g.moveTo(x0, y + 5);
      g.bezierCurveTo(CX + 46, y - alt * 0.7, CX + 84, y + alt * 0.5, CX + 140, y - alt);
      g.lineTo(CX + 140, y + alt * 0.2); g.bezierCurveTo(CX + 84, y + alt * 1.5, CX + 50, y + alt * 0.6, x0, y + 5);
      g.closePath(); g.fill();
    };
    const faixas = (dx) => {
      for (let y = 30; y < 246; y += 9 + rnd() * 5) {
        const x0 = CX + 16 + dx + rnd() * 16 + Math.max(0, y - 140) * 0.45;
        faixa(x0, y, 10 + rnd() * 4, rnd() < 0.3 ? '#a4615a' : '#94504f');
        faixa(x0 + 14, y + 1, 4 + rnd() * 2, 'rgba(204,146,124,0.75)');
        faixa(x0 + 4, y + 8, 3.2, 'rgba(66,20,32,0.85)');
      }
    };
    faixas(6);
    g.restore();
    g.globalAlpha = 0.8; // a borda não é uma linha reta: as pontas das faixas entram na pele boa
    for (let y = 44; y < 214; y += 13 + rnd() * 6) faixa(CX + 8 + rnd() * 10 + Math.max(0, y - 140) * 0.5, y, 4 + rnd() * 3, '#9a5650');
    g.globalAlpha = 1;
    // o olho esquerdo continua lá dentro da cicatriz (um pouco caído): o branco, a íris azul e a pálpebra repuxada
    g.fillStyle = '#e8ddd4';
    g.beginPath(); g.ellipse(CX + 32, EYE_Y + 1, 13, 6, 0.12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a6aa8'; g.beginPath(); g.arc(CX + 31, EYE_Y + 1, 5.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0a0608'; g.beginPath(); g.arc(CX + 31, EYE_Y + 1, 2.4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(40,10,18,0.9)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(CX + 18, EYE_Y - 1); g.quadraticCurveTo(CX + 32, EYE_Y - 9, CX + 46, EYE_Y + 2); g.stroke();
    // rugas da idade
    g.strokeStyle = 'rgba(110,60,40,0.4)'; g.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CX - 26, EYE_Y - 38 + k * 6); g.lineTo(CX + 4, EYE_Y - 40 + k * 6); g.stroke(); }
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CX - 54, EYE_Y - 3 + k * 5); g.lineTo(CX - 68, EYE_Y - 6 + k * 7); g.stroke(); }
    g.beginPath(); g.moveTo(CX - 26, 150); g.quadraticCurveTo(CX - 36, 168, CX - 30, 184); g.stroke();
  }, {
    skin: '#d8a080',
    eye: { iris: '#3a6aa8', irisLight: '#8ab8e8', tilt: -0.02, h: 6.5, lid: 4 },
    brow: { angry: 0, thick: 6, color: '#a8a49c' },
    mouth: { mouthW: 21, smile: 4, lip: 'rgba(150,80,70,0.5)' },
  }),
  // o tronco: pele e as ESCAMAS VERDES tatuadas nas costas, subindo pelo ombro esquerdo (u = 0/1 nas costas; x > 256 = esquerda)
  skin_torso_cristopher: () => canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#d8a080'; g.fillRect(0, 0, w, h);
    escamasCris(g, (x, y) => (x < 118 || x > 352) && y > 24 && y < 172 && !(x > 352 && x < 392 && y > 96));
  }, { wrap: true }),
  // os braços: TRIBAIS pretos em lâminas em volta do cotovelo e do antebraço; o esquerdo tem as escamas no alto do ombro
  arms_cristopher: () => tribalCris(false),
  arms_cristopher_e: () => tribalCris(true),
  // a REGATA branca: canelada, encardida, com manchas de sangue e de terra da floresta
  tank_cristopher: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ebe6dc'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(160,150,135,0.25)'; g.fillRect(x, 0, 1.5, h); }
    let s = 17;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 14; i++) {
      g.fillStyle = rnd() < 0.4 ? `rgba(140,20,24,${0.3 + rnd() * 0.3})` : `rgba(110,90,60,${0.15 + rnd() * 0.2})`;
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 16, 3 + rnd() * 10, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { wrap: true }),

  // ---------------------------------------------------------------- RAZIEL (Vampiros, Hexatombe)
  // o rosto DESCARNADO: carne rosada com as fibras e as cicatrizes, sem olhos nem nariz (só as covas fundas), e o
  // ESTIGMA da Coroa de Espinhos cortado na testa, brilhando vermelho (cinemática "O Verdadeiro Raziel"). A boca de fera
  // (gengiva e dentes) é esculpida no modelo.
  // CELESTINE (Ordo Calamitas): pele clara, os olhos azul-claros (na memória revivida eles BRILHAM nessa cor), as
  // sobrancelhas loiras e o meio-sorriso debochado de quem desafia até o imperador
  face_celestine: face((g) => {
    g.strokeStyle = 'rgba(150,90,80,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(CX - 14, MOUTH_Y + 1); g.quadraticCurveTo(CX + 2, MOUTH_Y + 4, CX + 16, MOUTH_Y - 3); g.stroke(); // o meio-sorriso torto
    for (const s of [-1, 1]) { // o brilho azul em volta da íris
      const gr = g.createRadialGradient(CX + s * 32, EYE_Y + 4, 2, CX + s * 32, EYE_Y + 4, 16);
      gr.addColorStop(0, 'rgba(120,220,255,0.35)'); gr.addColorStop(1, 'rgba(120,220,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(CX + s * 32, EYE_Y + 4, 16, 0, Math.PI * 2); g.fill();
    }
  }, {
    skin: '#e8c8b0',
    eye: { iris: '#4ab0e0', irisLight: '#c8f4ff', tilt: 0.04, lashes: true },
    brow: { angry: 2, thick: 3, color: '#c8b890' },
    mouth: { mouthW: 15, lip: 'rgba(170,100,96,0.5)' },
  }),
  // GAIUS (Ordo Calamitas): o velho guerreiro — pele morena, rugas na testa e em volta dos olhos cansados, sobrancelhas
  // grisalhas grossas; nas memórias revividas os olhos brilham ROXOS (a aura dele)
  face_gaius: face((g) => {
    g.strokeStyle = 'rgba(70,40,30,0.45)'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(CX - 40, EYE_Y - 34 - i * 8); g.quadraticCurveTo(CX, EYE_Y - 40 - i * 8, CX + 40, EYE_Y - 34 - i * 8); g.stroke(); } // a testa enrugada
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(CX + s * 50, EYE_Y + 2 + i * 5); g.lineTo(CX + s * 60, EYE_Y - 2 + i * 7); g.stroke(); } // pés de galinha
      g.beginPath(); g.moveTo(CX + s * 22, EYE_Y + 16); g.quadraticCurveTo(CX + s * 32, EYE_Y + 22, CX + s * 42, EYE_Y + 16); g.stroke(); // as olheiras
      g.beginPath(); g.moveTo(CX + s * 12, NOSE_Y + 4); g.quadraticCurveTo(CX + s * 24, MOUTH_Y - 6, CX + s * 24, MOUTH_Y + 8); g.stroke(); // o sulco do nariz à boca
      const gr = g.createRadialGradient(CX + s * 32, EYE_Y + 4, 2, CX + s * 32, EYE_Y + 4, 16);
      gr.addColorStop(0, 'rgba(190,120,255,0.35)'); gr.addColorStop(1, 'rgba(190,120,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(CX + s * 32, EYE_Y + 4, 16, 0, Math.PI * 2); g.fill();
    }
  }, {
    skin: '#a87858',
    eye: { iris: '#8a5ad8', irisLight: '#e0c8ff', tilt: -0.04 },
    brow: { angry: 1, thick: 5, color: '#b8b4ae' },
    mouth: { mouthW: 18, lip: 'rgba(110,60,50,0.5)' },
  }),
  // AMALIA (Ordo Calamitas): pele negra, a grande CICATRIZ EM CRUZ no rosto (wiki) e, nas memórias revividas, os OLHOS
  // ACESOS de branco-ciano (a miniatura de Calamidade); sobrancelhas grossas e a boca séria de quem fala pouco
  face_amalia: face((g) => {
    g.strokeStyle = 'rgba(40,20,14,0.75)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX - 46, EYE_Y - 26); g.lineTo(CX + 30, MOUTH_Y - 8); g.stroke(); // a cicatriz em cruz
    g.beginPath(); g.moveTo(CX + 40, EYE_Y - 30); g.lineTo(CX - 26, MOUTH_Y - 4); g.stroke();
    g.strokeStyle = 'rgba(150,100,84,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(CX - 44, EYE_Y - 25); g.lineTo(CX + 28, MOUTH_Y - 9); g.stroke();
    g.beginPath(); g.moveTo(CX + 38, EYE_Y - 29); g.lineTo(CX - 24, MOUTH_Y - 5); g.stroke();
    for (const s of [-1, 1]) {
      const gr = g.createRadialGradient(CX + s * 32, EYE_Y + 4, 2, CX + s * 32, EYE_Y + 4, 18);
      gr.addColorStop(0, 'rgba(200,255,240,0.9)'); gr.addColorStop(0.4, 'rgba(90,255,210,0.45)'); gr.addColorStop(1, 'rgba(90,255,210,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(CX + s * 32, EYE_Y + 4, 18, 0, Math.PI * 2); g.fill();
    }
  }, {
    skin: '#5e3c2c',
    eye: { iris: '#e8fff8', irisLight: '#ffffff', tilt: 0.02, lashes: true },
    brow: { angry: 2, thick: 5, color: '#140c0a' },
    mouth: { mouthW: 14, lip: 'rgba(60,30,24,0.6)' },
  }),
  // o pano do peito da AMALIA: verde-escuro gasto com o Símbolo da Ordo Calamitas
  tabard_amalia: () => canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#2c3a30'; g.fillRect(0, 0, w, h);
    const rnd = seeded(70);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '90,120,96'},${0.08 + rnd() * 0.12})`; g.fillRect(0, rnd() * h, w, 1 + rnd() * 3); }
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.strokeRect(6, -10, w - 12, h - 30);
    g.fillStyle = '#16201a';
    for (let x = 0; x < w; x += 9) g.fillRect(x, h - 26 + rnd() * 10, 5, 30);
    g.save(); g.translate(w / 2, 150); g.scale(1, 0.95); calamitasSymbol(g, 0, 0, 1.15); g.restore(); // o pano é curto: o Símbolo quase sem achatar
  }),
  // o pano do peito do GAIUS / AMPHITRUO: roxo-acinzentado com o Símbolo da Ordo Calamitas
  tabard_amphitruo: () => canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#4a3a62'; g.fillRect(0, 0, w, h);
    const rnd = seeded(69);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '120,100,150'},${0.08 + rnd() * 0.12})`; g.fillRect(0, rnd() * h, w, 1 + rnd() * 3); }
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.strokeRect(6, -10, w - 12, h - 30);
    g.fillStyle = '#2a1e3a';
    for (let x = 0; x < w; x += 9) g.fillRect(x, h - 26 + rnd() * 10, 5, 30);
    g.save(); g.translate(w / 2, 100); g.scale(1, 0.55); calamitasSymbol(g, 0, 0, 1.15); g.restore(); // o pano é ~3,5× mais comprido que largo
  }),
  // a camisa preta (o Símbolo da Ordo Calamitas fica no PANO por cima — tabard_celestine)
  shirt_celestine: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#1a191e'; g.fillRect(0, 0, w, h);
    const rnd = seeded(67);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '60,58,66'},${0.1 + rnd() * 0.15})`; g.fillRect(rnd() * w, 0, 3 + rnd() * 10, h); }
  }, { wrap: true }),
  // o PANO do peito (wiki: "o Símbolo da Ordo Calamitas em um pano presente em seu peito"): cinza-escuro gasto, com a
  // trama, a barra desfiada embaixo e o Símbolo branco no alto (u = largura, v = de cima para baixo)
  tabard_celestine: () => canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#34323a'; g.fillRect(0, 0, w, h);
    const rnd = seeded(68);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '90,88,98'},${0.08 + rnd() * 0.12})`; g.fillRect(0, rnd() * h, w, 1 + rnd() * 3); }
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.strokeRect(6, -10, w - 12, h - 30); // a barra costurada
    g.fillStyle = '#1a191e'; // a barra desfiada
    for (let x = 0; x < w; x += 9) g.fillRect(x, h - 26 + rnd() * 10, 5, 30);
    // o pano é ~3× mais comprido que largo e a textura só 2×: o Símbolo vai achatado aqui para sair redondo no corpo
    g.save(); g.translate(w / 2, 110); g.scale(1, 0.65); calamitasSymbol(g, 0, 0, 1.15); g.restore();
  }),
  // ============================================================== ORDO CALAMITAS (v5.32.0) — lore/ORDO-CALAMITAS.md
  // FAUSTUS: homem negro, as CICATRIZES no rosto (wiki), a barba rala e os olhos AZUIS acesos da memória (a aura rosa e azul)
  face_faustus: face((g) => {
    stubble(g, 'rgba(14,8,6,0.45)', 1400, { y0: 150, y1: 222, w: 78 });
    scar(g, CX + 18, EYE_Y - 34, CX + 40, EYE_Y + 30, 'rgba(26,12,8,0.8)', 'rgba(150,100,84,0.5)');
    scar(g, CX - 50, NOSE_Y - 4, CX - 30, MOUTH_Y + 6, 'rgba(26,12,8,0.8)', 'rgba(150,100,84,0.5)');
    scar(g, CX - 8, EYE_Y - 44, CX + 6, EYE_Y - 26, 'rgba(26,12,8,0.7)', 'rgba(150,100,84,0.4)');
    auraEyes(g, '90,160,255');
  }, {
    skin: '#4e3022',
    eye: { iris: '#5aa0ff', irisLight: '#d8ecff', tilt: -0.02 },
    brow: { angry: 2, thick: 5, color: '#120a08' },
    mouth: { mouthW: 17, lip: 'rgba(50,24,18,0.6)' },
  }),
  tabard_faustus: ordoTabard('#3e3a42', '110,96,116', '#1c1a20', 71),
  // MARIUS: as cicatrizes de QUEIMADURA do incêndio de Roma (wiki), o olhar quieto e os olhos vermelhos da aura
  face_marius: face((g) => {
    burnPatches(g, [[CX - 44, EYE_Y + 26, 28, 22], [CX + 52, NOSE_Y + 16, 22, 30], [CX + 6, EYE_Y - 44, 34, 14]], 5);
    stubble(g, 'rgba(40,24,16,0.35)', 1100, { y0: 150, y1: 222, w: 78 });
    auraEyes(g, '255,70,50');
  }, {
    skin: '#b88a6a',
    eye: { iris: '#ff4a3a', irisLight: '#ffd0c8', tilt: 0.0 },
    brow: { angry: 1, thick: 6, color: '#2a1810' },
    mouth: { mouthW: 16, lip: 'rgba(110,60,50,0.5)' },
  }),
  tabard_marius: ordoTabard('#3a2422', '130,80,70', '#1a100e', 72, 0.55, 100),
  // REMUS: o Cativante — pele clara, o SORRISO CONSTANTE, os olhos verdes acesos e os cílios marcados
  face_remus: face((g) => {
    // rosto liso: sem bigode nem barba (dono, 2026-12-25); os olhos acesos sem pupila (miniaturas da wiki)
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(96,58,48,0.5)'; g.lineWidth = 1.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 17, EYE_Y + 12); g.quadraticCurveTo(CX + s * 32, EYE_Y + 19, CX + s * 48, EYE_Y + 9); g.stroke(); }
    auraEyes(g, '130,255,110');
  }, {
    skin: '#bd9480',
    eye: { iris: '#eaffdf', irisLight: '#ffffff', sclera: '#f2ffe8', glow: 'rgba(120,255,90,0.55)', w: 16, h: 6.5, tilt: 0.04, lid: 3.6 },
    brow: { angry: 1.4, thick: 4, color: '#1e1611', arch: 2 },
    mouth: { mouthW: 13, smile: -1, lip: 'rgba(132,78,72,0.6)', lipLine: '#4e2822' },
  }),
  // o torso nu: o traço de nanquim dos músculos (mesma conta de ângulo e altura do Kian)
  skin_torso_remus: () => canvasTex(1024, 1024, (g) => {
    const P = (a, z) => [(0.5 + a / (Math.PI * 2)) * 1024, (0.78 - z) / 0.86 * 1024];
    g.fillStyle = '#bd9480'; g.fillRect(0, 0, 1024, 1024);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const curva = (pts) => { g.beginPath(); pts.forEach(([a, z], i) => (i ? g.lineTo(...P(a, z)) : g.moveTo(...P(a, z)))); g.stroke(); };
    const tinta = (w, ...pts) => { g.strokeStyle = 'rgba(120,70,56,0.3)'; g.lineWidth = w * 4; curva(pts); g.strokeStyle = 'rgba(70,38,30,0.62)'; g.lineWidth = w; curva(pts); };
    for (const s of [-1, 1]) {
      tinta(4.5, [s * 0.08, 0.398], [s * 0.36, 0.385], [s * 0.72, 0.39], [s * 1.0, 0.43]);
      for (const z of [0.303, 0.23, 0.156]) tinta(3, [s * 0.05, z], [s * 0.2, z - 0.008], [s * 0.4, z + 0.008]);
      tinta(2.8, [s * 0.5, 0.34], [s * 0.46, 0.2], [s * 0.5, 0.08]);
      for (let k = 0; k < 4; k++) tinta(2.6, [s * (0.85 + k * 0.05), 0.34 - k * 0.045], [s * (1.02 + k * 0.05), 0.355 - k * 0.045]);
      tinta(3.4, [s * 0.42, 0.1], [s * 0.2, 0.0], [s * 0.1, -0.05]);
      tinta(2.8, [s * 0.14, 0.7], [s * 0.1, 0.64], [s * 0.16, 0.592]);
      tinta(3, [s * 0.2, 0.585], [s * 0.7, 0.598], [s * 1.2, 0.605]);
      tinta(3.6, [s * 2.0, 0.5], [s * 2.35, 0.4], [s * 2.6, 0.44]);
      g.fillStyle = 'rgba(120,66,58,0.8)'; g.beginPath(); g.ellipse(...P(s * 0.62, 0.435), 9, 7, 0, 0, Math.PI * 2); g.fill();
    }
    tinta(3.4, [0, 0.37], [0, 0.04]); tinta(3.6, [Math.PI, 0.5], [Math.PI, 0.05]); tinta(3.6, [-Math.PI, 0.5], [-Math.PI, 0.05]);
    g.fillStyle = 'rgba(80,44,36,0.7)'; g.beginPath(); g.ellipse(...P(0, 0.13), 4, 8, 0, 0, Math.PI * 2); g.fill();
  }),
  tabard_remus: ordoTabard('#4a5438', '120,136,96', '#262c1c', 75, 1.1, 225),
  // CASCADIA: o rosto CANSADO das miniaturas: olheira funda em três dobras, a ruga que desce do nariz, a boca seca e os olhos brancos acesos
  face_cascadia: face((g) => {
    const ruga = (w, a, ...p) => { g.strokeStyle = `rgba(74,42,42,${a})`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
    for (const s of [-1, 1]) {
      const x = CX + s * 32;
      const gr = g.createRadialGradient(x, EYE_Y + 12, 2, x, EYE_Y + 12, 30);
      gr.addColorStop(0, 'rgba(84,56,64,0.36)'); gr.addColorStop(1, 'rgba(84,56,64,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, EYE_Y + 10, 30, 20, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 3; i++) ruga(1.7 - i * 0.3, 0.6 - i * 0.12, CX + s * (15 - i), EYE_Y + 10 + i * 5, x, EYE_Y + 20 + i * 6, CX + s * (50 + i), EYE_Y + 9 + i * 6);
      ruga(1.7, 0.5, CX + s * 13, NOSE_Y + 2, CX + s * 23, NOSE_Y + 12, CX + s * 24, MOUTH_Y + 8);
      ruga(1.3, 0.4, CX + s * 50, EYE_Y - 2, CX + s * 58, EYE_Y - 6, CX + s * 63, EYE_Y - 4);
      ruga(1.3, 0.4, CX + s * 50, EYE_Y + 3, CX + s * 58, EYE_Y + 5, CX + s * 63, EYE_Y + 9);
    }
    for (let i = 0; i < 2; i++) ruga(1.4, 0.35, CX - 28, EYE_Y - 40 - i * 8, CX, EYE_Y - 45 - i * 8, CX + 28, EYE_Y - 40 - i * 8);
    for (let i = -3; i <= 3; i++) ruga(1, 0.4, CX + i * 4, MOUTH_Y - 6, CX + i * 4.2, MOUTH_Y - 2, CX + i * 4.4, MOUTH_Y + 1);
    auraEyes(g, '110,150,255', 0.45);
  }, {
    skin: '#b58d7f',
    eye: { iris: '#eef4ff', irisLight: '#ffffff', sclera: '#f4f8ff', glow: 'rgba(90,130,255,0.6)', w: 15, h: 6, tilt: -0.05, lid: 3.4 },
    brow: { angry: 0.6, thick: 3.6, color: '#4a3226', arch: 2 },
    mouth: { mouthW: 13, smile: -2, lip: 'rgba(120,72,68,0.6)', lipLine: '#43211e' },
  }),
  // o pano do peito à canela: o Símbolo a nanquim ocupa o peito inteiro; as dobras compridas e a barra acesa de azul
  tabard_cascadia: () => canvasTex(512, 1024, (g, w, h) => {
    const rnd = seeded(73);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#4d5557'); gr.addColorStop(0.45, '#38434f'); gr.addColorStop(1, '#223c72');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(130,150,165,0.08)'; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 60 + rnd() * 200); }
    const c = document.createElement('canvas'); c.width = c.height = 320;
    const q = c.getContext('2d');
    calamitasSymbol(q, 160, 160, 2.2);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#101418'; q.fillRect(0, 0, 320, 320);
    g.drawImage(c, w / 2 - 235, 205 - 82, 470, 164);
    g.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[90, 350, 150, 530], [420, 345, 350, 550], [250, 560, 210, 960], [360, 600, 400, 980], [120, 620, 90, 900], [300, 470, 310, 700]]) { g.strokeStyle = 'rgba(8,12,20,0.6)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 20, (y0 + y1) / 2, x1, y1); g.stroke(); }
    g.strokeStyle = 'rgba(8,12,18,0.7)'; g.lineWidth = 16; g.strokeRect(10, -30, w - 20, h + 20);
  }),
  // CORNELIUS: meia-idade, o BIGODE castanho grosso (wiki), a testa franzida de pavio curto e os olhos azuis acesos
  face_cornelius: face((g) => {
    g.strokeStyle = 'rgba(120,70,56,0.45)'; g.lineWidth = 2;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(CX - 10, EYE_Y - 22 - i * 4); g.lineTo(CX - 4, EYE_Y - 34 - i * 4); g.stroke(); g.beginPath(); g.moveTo(CX + 10, EYE_Y - 22 - i * 4); g.lineTo(CX + 4, EYE_Y - 34 - i * 4); g.stroke(); }
    stubble(g, 'rgba(70,40,20,0.25)', 900, { y0: 160, y1: 222, w: 76 });
    g.fillStyle = '#5a3418'; // o bigode grosso, as pontas caindo
    g.beginPath(); g.moveTo(CX - 40, MOUTH_Y + 10);
    g.quadraticCurveTo(CX - 26, MOUTH_Y - 20, CX, MOUTH_Y - 12);
    g.quadraticCurveTo(CX + 26, MOUTH_Y - 20, CX + 40, MOUTH_Y + 10);
    g.quadraticCurveTo(CX + 24, MOUTH_Y - 2, CX, MOUTH_Y - 3);
    g.quadraticCurveTo(CX - 24, MOUTH_Y - 2, CX - 40, MOUTH_Y + 10); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const x = CX - 34 + i * 2.7; g.beginPath(); g.moveTo(x, MOUTH_Y - 12 + Math.abs(x - CX) * 0.1); g.lineTo(x + (x < CX ? -2 : 2), MOUTH_Y - 2); g.stroke(); }
    auraEyes(g, '90,140,255');
  }, {
    skin: '#e0b898',
    eye: { iris: '#5a8cff', irisLight: '#d8e4ff', tilt: -0.08 },
    brow: { angry: 4, thick: 6, color: '#4a2a14' },
    mouth: { mouthW: 15, smile: -3, lip: 'rgba(150,80,70,0.5)' },
  }),
  tabard_cornelius: ordoTabard('#2e3448', '90,100,140', '#141824', 74, 0.55, 100),
  // KARISE: mulher negra, os olhos azuis acesos por trás da mascarilha (a peça de metal é código: ordoWeapons.mascarilha)
  face_karise: face((g) => {
    auraEyes(g, '60,200,255', 1.1);
  }, {
    skin: '#4a2e22',
    eye: { iris: '#3ac8ff', irisLight: '#e0f8ff', tilt: 0.06, lashes: true },
    brow: { angry: 2, thick: 4, color: '#0c0808' },
    mouth: { mouthW: 13, smile: 1, lip: 'rgba(70,30,26,0.65)' },
  }),
  tabard_karise: ordoTabard('#22282e', '70,90,110', '#0e1216', 75),
  // MARCELLUS: magro, pele negra, ANIMADO (o meio sorriso, as sobrancelhas erguidas) e os olhos azuis acesos
  face_marcellus: face((g) => {
    stubble(g, 'rgba(14,8,6,0.3)', 900, { y0: 160, y1: 222, w: 70 });
    auraEyes(g, '120,176,255');
  }, {
    skin: '#5a3a2a',
    eye: { iris: '#7ab0ff', irisLight: '#e4f0ff', tilt: 0.06 },
    brow: { angry: -2, thick: 4, color: '#1a0e0a' },
    mouth: { mouthW: 17, smile: 5, lip: 'rgba(70,32,24,0.6)' },
  }),
  tabard_marcellus: ordoTabard('#383a44', '100,104,124', '#18191e', 76),
  // NERO: o imperador — pele clara, as SOBRANCELHAS RUIVAS, as sardas, o olhar de cima e os olhos azuis acesos
  face_nero: face((g) => {
    const rnd = seeded(54);
    g.fillStyle = 'rgba(170,90,50,0.35)';
    for (let i = 0; i < 70; i++) { const x = CX + (rnd() * 2 - 1) * 60, y = EYE_Y + 12 + rnd() * 34; if (Math.abs(x - CX) < 8) continue; g.beginPath(); g.arc(x, y, 1 + rnd() * 1.3, 0, Math.PI * 2); g.fill(); }
    stubble(g, 'rgba(160,70,30,0.3)', 900, { y0: 160, y1: 222, w: 74 });
    auraEyes(g, '70,110,255');
  }, {
    skin: '#ecc8ac',
    eye: { iris: '#3a6aff', irisLight: '#d8e2ff', tilt: -0.06, lid: 5 },
    brow: { angry: 1, thick: 4, color: '#b0401a' },
    mouth: { mouthW: 16, smile: 1, smirk: 3, lip: 'rgba(170,96,86,0.55)' },
  }),
  tabard_nero: ordoTabard('#5a5a62', '140,140,150', '#2a2a30', 77), // os panos CINZAS do imperador (wiki)
  // VERITUS: meia-idade, a BARBA LOIRA cheia (wiki) e os olhos azuis acesos (dourados quando se revela — a aura é código)
  face_veritus: face((g) => {
    beardPaint(g, '#b08a4a', { mustache: '#a07a3c' });
    auraEyes(g, '80,160,255');
  }, {
    skin: '#e4c0a2',
    eye: { iris: '#4a9aff', irisLight: '#dcecff', tilt: -0.04 },
    brow: { angry: 1, thick: 5, color: '#9a7638' },
    mouth: { mouthW: 15, lip: 'rgba(150,84,74,0.4)' },
  }),
  // VERITUS REVELADO (o Kian): o mesmo rosto com os olhos AMARELOS acesos (cânone: depois de se revelar)
  face_veritus_kian: face((g) => {
    beardPaint(g, '#b08a4a', { mustache: '#a07a3c' });
    auraEyes(g, '255,200,60', 1.2);
  }, {
    skin: '#e4c0a2',
    eye: { iris: '#ffc83a', irisLight: '#fff4c8', tilt: -0.06 },
    brow: { angry: 2, thick: 5, color: '#9a7638' },
    mouth: { mouthW: 15, smile: 1, lip: 'rgba(150,84,74,0.4)' },
  }),
  tabard_veritus: ordoTabard('#56585e', '140,140,150', '#26272c', 78), // o pano CINZA no peito (wiki)
  // O SACRIFÍCIO DO RANCOR (Hexatombe): a barba cheia LOIRA (dono, 2026-11-20: o Veritus é loiro), os riscos de sangue e os olhos AMARELOS acesos (a arte
  // de Hexatombe)
  face_veritus_rancor: face((g) => {
    beardPaint(g, '#a8823e', { mustache: '#987234' });
    scar(g, CX + 30, EYE_Y - 40, CX + 44, EYE_Y - 4, 'rgba(110,10,14,0.75)', 'rgba(220,80,80,0.4)');
    g.fillStyle = 'rgba(140,10,16,0.5)';
    for (const [x, y, r] of [[CX - 46, EYE_Y - 30, 5], [CX - 58, NOSE_Y, 4], [CX + 50, NOSE_Y + 10, 6]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    auraEyes(g, '255,200,60');
  }, {
    skin: '#dcb898',
    eye: { iris: '#ffc83a', irisLight: '#fff4c8', tilt: -0.08 },
    brow: { angry: 3, thick: 5, color: '#8e6a30' },
    mouth: { mouthW: 15, smile: -2, lip: 'rgba(140,70,60,0.45)' },
  }),
  face_raziel: () => canvasTex(W, HT, (g) => {
    g.fillStyle = '#c4847c'; g.fillRect(0, 0, W, HT);
    const rnd = seeded(390);
    // as fibras e manchas de carne viva
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = rnd() < 0.5 ? `rgba(120,30,34,${0.12 + rnd() * 0.2})` : `rgba(240,190,180,${0.1 + rnd() * 0.15})`;
      g.lineWidth = 0.8 + rnd() * 1.6;
      const x = rnd() * W, y = rnd() * HT;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rnd() - 0.5) * 20, y + 10, x + (rnd() - 0.5) * 12, y + 24 + rnd() * 20); g.stroke();
    }
    // as cicatrizes do crânio (riscos escuros)
    g.strokeStyle = 'rgba(70,10,14,0.65)'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const x = rnd() * W, y = rnd() * 90; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 50, y + 10 + rnd() * 30); g.stroke(); }
    // onde seriam os olhos: covas fundas e escuras, cobertas de cicatriz
    for (const sx of [-1, 1]) {
      const gr = g.createRadialGradient(CX + sx * 32, EYE_Y + 4, 2, CX + sx * 32, EYE_Y + 4, 22);
      gr.addColorStop(0, 'rgba(60,8,12,0.85)'); gr.addColorStop(1, 'rgba(60,8,12,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(CX + sx * 32, EYE_Y + 4, 24, 14, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(90,16,20,0.7)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(CX + sx * 16, EYE_Y + 2); g.lineTo(CX + sx * 48, EYE_Y + 8); g.stroke();
    }
    // sem nariz: as duas fendas
    g.fillStyle = 'rgba(50,6,10,0.85)';
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(CX + sx * 6, NOSE_Y, 3, 7, sx * 0.3, 0, Math.PI * 2); g.fill(); }
    // o ESTIGMA da Coroa de Espinhos: o traço curvo de espinhos cortado na testa, vermelho e aceso
    g.strokeStyle = '#ff2a30'; g.lineWidth = 5; g.shadowColor = '#ff1020'; g.shadowBlur = 10;
    g.beginPath(); g.moveTo(CX - 46, EYE_Y - 30); g.quadraticCurveTo(CX - 10, EYE_Y - 74, CX + 30, EYE_Y - 40); g.quadraticCurveTo(CX + 50, EYE_Y - 22, CX + 36, EYE_Y - 8); g.stroke();
    g.beginPath(); g.moveTo(CX + 2, EYE_Y - 56); g.lineTo(CX - 4, EYE_Y - 12); g.stroke();
    for (const [x, y, a] of [[-36, -40, -0.8], [-18, -56, -1.2], [14, -54, -2.0], [32, -38, -2.6], [-2, -32, -1.6], [40, -18, 0.6]]) {
      g.beginPath(); g.moveTo(CX + x, EYE_Y + y); g.lineTo(CX + x + Math.cos(a) * 14, EYE_Y + y + Math.sin(a) * 14); g.stroke();
    }
    g.shadowBlur = 0;
    // sangue escorrendo do estigma
    g.fillStyle = 'rgba(140,10,18,0.6)';
    for (const x of [-30, 6, 34]) g.fillRect(CX + x, EYE_Y - 10, 3, 30 + rnd() * 20);
  }),
  // o tronco DESCARNADO (aparece na Verdadeira Forma): músculos à mostra, cortes fundos e sangue seco
  skin_raziel_torso: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#9a4844'; g.fillRect(0, 0, w, h); // carne viva (mais escura que o rosto)
    const rnd = seeded(905);
    for (let i = 0; i < 520; i++) {
      g.strokeStyle = rnd() < 0.55 ? `rgba(120,24,30,${0.15 + rnd() * 0.25})` : `rgba(235,180,170,${0.12 + rnd() * 0.15})`;
      g.lineWidth = 1 + rnd() * 2.2;
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 14, y + 18 + rnd() * 30); g.stroke();
    }
    for (let i = 0; i < 12; i++) { // os cortes fundos
      g.strokeStyle = 'rgba(80,6,12,0.85)'; g.lineWidth = 3 + rnd() * 4;
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 80, y + (rnd() - 0.5) * 60); g.stroke();
    }
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(110,10,16,${0.2 + rnd() * 0.3})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 30, 6 + rnd() * 20, rnd() * 3, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true }),
  // o CASACÃO: preto-avermelhado, mais vermelho embaixo, gasto nas bordas e MANCHADO de sangue
  coat_raziel: () => canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a1014'); gr.addColorStop(1, '#4a1218');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const rnd = seeded(77);
    for (let x = 0; x < w; x += 6) { g.fillStyle = `rgba(0,0,0,${0.08 + rnd() * 0.1})`; g.fillRect(x, 0, 2, h); }
    for (let i = 0; i < 26; i++) { // as manchas e escorridos de sangue
      g.fillStyle = `rgba(${120 + rnd() * 60 | 0},10,18,${0.25 + rnd() * 0.35})`;
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.ellipse(x, y, 10 + rnd() * 34, 6 + rnd() * 20, rnd() * 3, 0, Math.PI * 2); g.fill();
      g.fillRect(x - 2, y, 4, 20 + rnd() * 60);
    }
  }, { wrap: true }),
  pants_raziel: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1c181c'; g.fillRect(0, 0, w, h);
    const rnd = seeded(13);
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(110,10,16,${0.25 + rnd() * 0.3})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 18, 4 + rnd() * 12, rnd() * 3, 0, Math.PI * 2); g.fill(); }
  }, { wrap: true }),
};

function paintKianSigils(g, color) {
  // "Miniatura Kian marcado" (wiki), lado direito dele = x < 256: o losango de penas na testa, a ponta por cima do olho, o arco por
  // baixo e o risco que desce até o canto da boca
  g.strokeStyle = color; g.fillStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  const L = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const x = CX - 36, y = 74, e = CX - 32;
  L(3, [x - 1, y - 18], [x - 17, y - 2], [x + 1, y + 20]); // a metade lisa do losango
  L(2.4, [x + 2, y - 13], [x + 15, y - 6]); L(2.4, [x + 1, y - 4], [x + 18, y + 4]); L(2.4, [x, y + 5], [x + 13, y + 16]); // as penas
  L(2, [x + 9, y - 16], [x + 5, y - 5]); L(2, [x + 15, y - 3], [x + 9, y + 7]); L(2, [x + 12, y + 7], [x + 4, y + 14]); L(2, [x - 5, y - 2], [x + 3, y + 1]);
  g.beginPath(); g.moveTo(e - 3, EYE_Y - 27); g.lineTo(e + 2, EYE_Y - 16); g.lineTo(e + 11, EYE_Y - 10); g.lineTo(e - 11, EYE_Y - 10); g.lineTo(e - 5, EYE_Y - 16); g.fill();
  g.lineWidth = 3.2; g.beginPath(); g.moveTo(e - 21, EYE_Y + 6); g.quadraticCurveTo(e, EYE_Y + 24, e + 21, EYE_Y + 11); g.stroke();
  L(2.4, [e - 17, EYE_Y + 5], [e - 22, EYE_Y + 14]); L(2.4, [e + 18, EYE_Y + 8], [e + 20, EYE_Y + 18]);
  g.beginPath(); g.moveTo(e - 7, EYE_Y + 10); g.lineTo(e + 7, EYE_Y + 10); g.lineTo(e, EYE_Y + 21); g.fill();
  g.lineWidth = 3.2; g.beginPath(); g.moveTo(e, EYE_Y + 16); g.quadraticCurveTo(e - 2, 152, e + 9, 172); g.stroke();
}
