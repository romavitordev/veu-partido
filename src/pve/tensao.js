// A TENSÃO (dono, 2026-12-24: "um clima de mais tensão no labirinto de santo berço e o mesmo pra floresta das aranhas, tensão,
// vinheta na tela"). SÓ TELA E SOM: não mexe na simulação (no online cada computador tem a sua; por isso `localRandom`).
// Quem usa diz o quanto está tenso (0..1) e de onde vêm os ruídos; o resto sai daqui:
//  · a VINHETA de galhos: as bordas escurecem e a mata cresce por cima da tela, de fora para dentro, respirando com o coração;
//  · o CORAÇÃO, cada vez mais rápido, e um RONCO grave que quase não se ouve no começo;
//  · os PASSOS ATRÁS: quem anda sozinho por um tempo ouve alguém pisando atrás; ao parar, os passos dão mais um e param também;
//  · os RUÍDOS com lugar (folhas, galho que estala, respiração, sussurro), sempre fora da vista, com silêncio antes.
// Acessibilidade (a mesma regra do pve/dread.js): nada pisca mais de 2 vezes por segundo; com "Efeitos de tela reduzidos" a
// vinheta não respira e fica mais fraca. PROPOSTA: todos os números.
import { localRandom } from '../core/localRandom.js';
import { SETTINGS } from '../config/settings.js';

export const TENSAO = {
  up: 0.55, down: 0.3,          // quão depressa sobe e desce (por segundo)
  beat: [1.5, 0.62], from: 0.3, // o coração: a partir de 0,3; de 1,5 s a 0,62 s entre batidas
  noise: [13, 5],               // s entre os ruídos: calmo … no limite
  hush: 1.6,                    // s de silêncio (o ronco some) antes de um ruído
  walk: 3.2, stride: 0.46,      // s andando até os passos começarem; o ritmo deles
};
// o quanto cada motivo pesa junto com os outros: nenhum passa de 1, e dois médios já apertam
export const juntar = (...k) => 1 - k.reduce((a, q) => a * (1 - Math.max(0, Math.min(1, q || 0))), 1);

// a moldura de galhos: hastes que entram pelas quatro bordas e se bifurcam, com folhas estreitas (desenhada uma vez)
function galhos(w = 960, h = 540) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.strokeStyle = x.fillStyle = '#070a07';
  x.lineCap = 'round';
  const haste = (px, py, a, len, th, n) => {
    for (let i = 0; i < 7; i++) {
      const qx = px + Math.cos(a) * (len / 7), qy = py + Math.sin(a) * (len / 7);
      x.lineWidth = th * (1 - i * 0.11);
      x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke();
      px = qx; py = qy;
      a += (localRandom() - 0.5) * 0.7;
      if (localRandom() < 0.62) { // a folha
        const b = a + (localRandom() < 0.5 ? 1 : -1) * (0.7 + localRandom() * 0.6), l = 7 + localRandom() * 12;
        x.beginPath();
        x.moveTo(px, py);
        x.quadraticCurveTo(px + Math.cos(b - 0.4) * l * 0.6, py + Math.sin(b - 0.4) * l * 0.6, px + Math.cos(b) * l, py + Math.sin(b) * l);
        x.quadraticCurveTo(px + Math.cos(b + 0.4) * l * 0.6, py + Math.sin(b + 0.4) * l * 0.6, px, py);
        x.fill();
      }
      if (n > 0 && i > 1 && localRandom() < 0.38) haste(px, py, a + (localRandom() < 0.5 ? 1 : -1) * (0.5 + localRandom() * 0.5), len * 0.5, th * 0.55, n - 1);
    }
  };
  const N = 46, per = 2 * (w + h);
  for (let i = 0; i < N; i++) {
    let s = ((i + localRandom() * 0.8) / N) * per, px, py, a;
    if (s < w) { px = s; py = -4; a = Math.PI / 2; } else if ((s -= w) < h) { px = w + 4; py = s; a = Math.PI; } else if ((s -= h) < w) { px = s; py = h + 4; a = -Math.PI / 2; } else { px = -4; py = s - w; a = 0; }
    // mais compridas nos cantos: o meio da tela, onde se joga, fica livre
    const canto = Math.abs(px / w - 0.5) + Math.abs(py / h - 0.5);
    haste(px, py, a + (localRandom() - 0.5) * 0.7, (36 + Math.max(0, canto - 0.5) * 210 + localRandom() * 34) * (py > h && px > w * 0.2 && px < w * 0.8 ? 0.6 : 1), 3 + localRandom() * 4, 2);
  }
  return c;
}

export class Tensao {
  // d: a fase (Dungeon). onde(): um ponto fora da vista de onde pode vir um ruído (ou null: atrás de quem olha)
  constructor(d, { onde = null, ruidos = ['rustle', 'twig', 'breath', 'whisper'] } = {}) {
    this.d = d;
    this.audio = d.world.audio;
    this.onde = onde;
    this.ruidos = ruidos;
    this.k = 0; this.t = 0; this.beatT = 0; this.pulse = 0;
    this.next = 7; this.hush = 0; this.walk = 0; this.stepT = 0; this.extra = 0;
    const el = this.el = document.createElement('div');
    el.className = 'tensao';
    el.append(document.createElement('i'), galhos());
    const root = d.hud.root;
    root.insertBefore(el, root.firstChild); // embaixo das barras e do objetivo
  }

  // alvo: 0..1; quieto: conversa ou cena na tela (a vinheta fica, os sons param)
  update(dt, alvo, quieto = false) {
    const calm = SETTINGS.reduceFx, T = TENSAO;
    this.t += dt;
    const want = Math.max(0, Math.min(1, alvo));
    this.k += Math.max(-T.down * dt, Math.min(T.up * dt, want - this.k));
    const k = this.k;
    this.pulse = Math.max(0, this.pulse - dt * 2.2);
    if (!quieto) this.sons(dt, k);
    // a mata cresce de fora para dentro: começa maior que a tela (galhos fora do quadro) e fecha
    const inn = calm ? k * 0.7 : k + this.pulse * 0.05 * k + Math.sin(this.t * 0.9) * 0.012;
    this.el.style.setProperty('--z', (1.42 - 0.42 * inn).toFixed(4));
    this.el.style.setProperty('--g', Math.min(1, k * (calm ? 1 : 1.5)).toFixed(3));
    this.el.style.setProperty('--d', (k * (calm ? 0.55 : 0.78 + this.pulse * 0.12)).toFixed(3));
    this.el.style.setProperty('--r', `${(82 - 30 * k).toFixed(1)}%`);
    this.ronco(quieto ? 0 : k);
  }

  sons(dt, k) {
    const T = TENSAO, a = this.audio;
    if (!a) return;
    if (k > T.from && (this.beatT -= dt) <= 0) {
      const f = (k - T.from) / (1 - T.from);
      this.beatT = T.beat[0] + (T.beat[1] - T.beat[0]) * f;
      this.pulse = 1;
      a.play('heartbeat', { volume: 0.18 + f * 0.6 });
    }
    // os ruídos com lugar: o silêncio primeiro, o som depois
    if (this.hush > 0) {
      if ((this.hush -= dt) <= 0) {
        const pos = this.onde?.() || this.atras(6);
        const s = this.ruidos[Math.floor(localRandom() * this.ruidos.length)];
        if (pos) a.at(pos, () => a.play(s, { volume: 0.75 + k * 0.5, pitch: 0.85 + localRandom() * 0.3 }));
      }
    } else if ((this.next -= dt) <= 0) {
      this.next = (T.noise[0] + (T.noise[1] - T.noise[0]) * k) * (0.75 + localRandom() * 0.5);
      if (k > 0.08) this.hush = T.hush;
    }
    this.passos(dt, k);
  }

  // ALGUÉM ATRÁS: só o som, e só de quem está olhando esta tela
  passos(dt, k) {
    const p = this.d.eye()?.p;
    if (!p) return;
    const v = this.last ? Math.hypot(p.pos.x - this.last.x, p.pos.z - this.last.z) / Math.max(dt, 1e-3) : 0;
    this.last = { x: p.pos.x, z: p.pos.z };
    if (v > 1.2 && v < 30) { this.walk += dt; this.extra = 1; } else if (this.walk > TENSAO.walk && this.extra > 0) {
      // parou: mais um passo, atrasado, e silêncio
      if ((this.stepT -= dt) <= 0) { this.extra--; this.pisa(k); this.walk = 0; }
      return;
    } else { this.walk = Math.max(0, this.walk - dt * 2); return; }
    if (k < 0.22 || this.walk < TENSAO.walk) return;
    if (this.walk > TENSAO.walk + 6 + 5 * k) { this.walk = -7; return; } // some; volta depois
    if ((this.stepT -= dt) <= 0) { this.stepT = TENSAO.stride * (0.92 + localRandom() * 0.16); this.pisa(k); }
  }

  pisa(k) { const at = this.atras(5 - 2.2 * k); if (at) this.audio.at(at, () => this.audio.play('steps', { count: 1, volume: 0.9 + k })); }

  atras(m) {
    const V = this.d.eye(), p = V?.p, c = V?.rig?.camera || this.d.world.camera;
    if (!p) return null;
    const x = c.position.x - p.pos.x, z = c.position.z - p.pos.z, l = Math.hypot(x, z) || 1;
    return { x: p.pos.x + (x / l) * m, y: 0.2, z: p.pos.z + (z / l) * m };
  }

  // o ronco: duas senoides graves quase iguais (o batimento entre elas é que incomoda); some no silêncio antes do ruído
  ronco(k) {
    const a = this.audio, C = a?.ctx;
    if (!C || !a.buses?.sfx) return;
    if (!this.bed) {
      const g = C.createGain();
      g.gain.value = 0;
      g.connect(a.buses.sfx);
      const os = [43, 45.5, 86.6].map((f, i) => { const o = C.createOscillator(), q = C.createGain(); o.frequency.value = f; q.gain.value = i === 2 ? 0.16 : 0.5; o.connect(q).connect(g); o.start(); return o; });
      this.bed = { g, os };
    }
    this.bed.g.gain.setTargetAtTime(this.hush > 0 ? 0 : k * k * 0.3, C.currentTime, this.hush > 0 ? 0.15 : 0.8);
  }

  dispose() {
    this.el.remove();
    if (!this.bed) return;
    const t = this.audio.ctx.currentTime;
    this.bed.g.gain.setTargetAtTime(0, t, 0.2);
    for (const o of this.bed.os) o.stop(t + 1);
    this.bed = null;
  }
}
