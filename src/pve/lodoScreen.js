// A TELA INFECTADA (dono, 2026-12-23: "a tela ser infectada nas laterais por lodo e tentáculos", quando nasce o Deus da
// Morte): o lodo entra pelos dois lados, escorre e solta tentáculos que se torcem para o meio. `set(0..1)`: o quanto tomou.
// Só desenho (canvas 2D em meia resolução, embaixo do HUD): não mexe na simulação.
import { SETTINGS } from '../config/settings.js';

const SCALE = 0.5;
const TENT = Array.from({ length: 6 }, (_, i) => ({ y: 0.1 + i * 0.165, len: [0.21, 0.13, 0.25, 0.16, 0.23, 0.14][i], w: [0.036, 0.024, 0.042, 0.028, 0.036, 0.024][i], s: 0.55 + (i * 0.37) % 0.5, f: i * 1.9 }));

export class LodoScreen {
  constructor(parent) {
    const cv = document.createElement('canvas');
    cv.className = 'ink-drips lodo-screen';
    parent.insertBefore(cv, parent.firstChild);
    this.cv = cv;
    this.g = cv.getContext('2d');
    this.k = 0;
    this.want = 0;
    this.t = 0;
  }
  set(k, now = false) { this.want = k; if (now) this.k = k; }

  draw() {
    const now = performance.now(), dt = Math.min(0.1, (now - (this.last || now)) / 1000);
    this.last = now;
    this.k += (this.want - this.k) * Math.min(1, dt * 1.5);
    this.t += SETTINGS.reduceFx ? 0 : dt;
    const cv = this.cv, g = this.g;
    if (this.k < 0.01) { if (!cv.hidden) cv.hidden = true; return; }
    cv.hidden = false;
    const W = Math.max(2, Math.round(cv.clientWidth * SCALE)), H = Math.max(2, Math.round(cv.clientHeight * SCALE));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g.clearRect(0, 0, W, H);
    this.side(g, W, H, 0);
    g.save();
    g.translate(W, 0);
    g.scale(-1, 1);
    this.side(g, W, H, 2.7);
    g.restore();
  }

  side(g, W, H, o) {
    const k = this.k, t = this.t, U = Math.min(W, H * 1.7);
    for (const T of TENT) this.tentacle(g, U, H, T, o, k, t);
    // a massa: a borda ondula e engrossa embaixo, onde o lodo se junta
    const edge = (y) => U * k * (0.035 + 0.03 * y * y + 0.014 * Math.sin(y * 9 + t * 0.7 + o) + 0.01 * Math.sin(y * 23 - t * 1.1 + o * 3));
    const path = (cut) => { g.beginPath(); g.moveTo(-4, -4); for (let i = 0; i <= 30; i++) g.lineTo(edge(i / 30) * cut, (i / 30) * H); g.lineTo(-4, H + 4); g.closePath(); };
    g.fillStyle = 'rgba(9,10,14,.95)';
    path(1);
    g.fill();
    g.lineWidth = Math.max(1, U * 0.0022);
    g.strokeStyle = 'rgba(150,154,178,.42)'; // o brilho molhado
    g.beginPath();
    for (let i = 0; i <= 30; i++) { const y = i / 30; g[i ? 'lineTo' : 'moveTo'](edge(y) * 0.72, y * H); }
    g.stroke();
    // os pingos que descem pela borda
    for (let i = 0; i < 7; i++) {
      const p = (t * (0.05 + (i % 3) * 0.02) + i * 0.29 + o * 0.1) % 1, x = edge(p) * (0.9 + (i % 2) * 0.16), r = U * k * (0.006 + (i % 3) * 0.002);
      g.fillStyle = 'rgba(9,10,14,.95)';
      g.beginPath();
      g.ellipse(x, p * H, r, r * 2.4, 0, 0, 6.29);
      g.fill();
    }
  }

  tentacle(g, U, H, T, o, k, t) {
    const L = U * T.len * Math.max(0, k * 1.25 - 0.25), n = 16;
    if (L < 3) return;
    const mid = [], top = [], bot = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = Math.sin(t * T.s + T.f + o + u * 3.4) * 0.5 * u + Math.sin(t * T.s * 1.7 + u * 6 + o) * 0.18 * u;
      mid.push([u * L * Math.cos(a * 0.7), T.y * H + Math.sin(a) * L * 0.75]);
    }
    for (let i = 0; i <= n; i++) {
      const A = mid[Math.max(0, i - 1)], B = mid[Math.min(n, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, w = U * T.w * 0.5 * (1 - i / n) ** 0.75 * (0.6 + 0.4 * k);
      top.push([mid[i][0] + (dy / d) * w, mid[i][1] - (dx / d) * w]);
      bot.push([mid[i][0] - (dy / d) * w, mid[i][1] + (dx / d) * w]);
    }
    g.fillStyle = 'rgba(12,13,18,.95)';
    g.beginPath();
    top.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    for (let i = n; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(150,154,178,.45)';
    g.lineWidth = Math.max(1, U * 0.0022);
    g.beginPath();
    for (let i = 2; i < n - 1; i++) { const x = (top[i][0] * 0.7 + mid[i][0] * 0.3), y = (top[i][1] * 0.7 + mid[i][1] * 0.3); g[i > 2 ? 'lineTo' : 'moveTo'](x, y); }
    g.stroke();
    // as ventosas do lado de baixo
    g.fillStyle = 'rgba(98,40,46,.8)';
    for (let i = 3; i < n - 2; i += 2) { const r = U * T.w * 0.09 * (1 - i / n) + 0.4; g.beginPath(); g.arc(bot[i][0] * 0.65 + mid[i][0] * 0.35, bot[i][1] * 0.65 + mid[i][1] * 0.35, r, 0, 6.29); g.fill(); }
  }

  dispose() { this.cv.remove(); }
}
