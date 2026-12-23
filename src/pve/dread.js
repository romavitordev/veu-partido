// SUSPENSE E SENSAÇÕES POR FASE (TODO, itens 6 e 9; PROPOSTA). Só desenho e som, por cima do canvas: não mexe na
// simulação.
//  6. SANIDADE BAIXA (todas as fases do Outro Lado): abaixo de 25% de Sanidade a visão AFUNILA (as bordas escurecem),
//     as cores perdem a saturação e, de tempos em tempos, vêm SUSSURROS. Volta ao normal quando a Sanidade sobe.
//  9. PRESSA NAS ONDAS: quando o que se defende está para cair (o alçapão do arsenal na Árvore Anciã, ou a lamparina de
//     uma casa no Samhain), a borda da tela fica VERMELHA e o coração bate cada vez mais rápido.
// Regra de acessibilidade (TODO, 2026-11-26): nada pisca mais de 3 vezes por segundo (o pulso da borda vai até 2 Hz) e,
// com "Efeitos de tela reduzidos", não há pulso nem desbotar — só a borda parada, mais fraca.
import { localRandom } from '../core/localRandom.js';
import { SETTINGS } from '../config/settings.js';

export const DREAD = {
  sanity: { below: 0.25, sat: 0.35, whisper: [4, 7] }, // abaixo de 25%; no fundo, 35% da saturação; sussurro a cada 4–7 s
  rush: { below: 0.3, beat: [1.1, 0.42] }, // abaixo de 30% da vida; o coração de 1,1 s (no começo) a 0,42 s (quase caindo)
};

export class DreadScreen {
  constructor(parent, canvas, audio) {
    const d = document.createElement('div');
    d.className = 'dread';
    d.hidden = true;
    parent.insertBefore(d, parent.firstChild); // embaixo das barras e do HUD do modo
    this.el = d;
    this.canvas = canvas;
    this.audio = audio;
    this.mad = 0; // 0..1 (sanidade baixa, suavizado)
    this.rush = 0; // 0..1 (pressa, suavizado)
    this.t = 0;
    this.whisperT = 2;
    this.beatT = 0;
  }

  // sanity: fração 0..1 da Sanidade (a menor entre os jogadores locais); danger: fração 0..1 da vida do que se defende
  // (null se a fase não tem nada para defender)
  update(dt, sanity, danger) {
    this.t += dt;
    const S = DREAD.sanity;
    const R = DREAD.rush;
    const wantMad = sanity == null ? 0 : Math.max(0, Math.min(1, (S.below - sanity) / S.below));
    const wantRush = danger == null ? 0 : Math.max(0, Math.min(1, (R.below - danger) / R.below));
    this.mad += (wantMad - this.mad) * Math.min(1, dt * 1.5);
    this.rush += (wantRush - this.rush) * Math.min(1, dt * 3);
    const calm = SETTINGS.reduceFx;
    if (this.mad < 0.01 && this.rush < 0.01) {
      if (!this.el.hidden) { this.el.hidden = true; this.setSat(1); }
      return;
    }
    this.el.hidden = false;
    // o túnel da sanidade: o raio livre encolhe de 75% para 42% da tela
    const r = 75 - 33 * this.mad;
    this.el.style.setProperty('--r', `${r.toFixed(1)}%`);
    this.el.style.setProperty('--dark', (0.86 * this.mad).toFixed(3));
    // a borda vermelha: respira no ritmo do coração (até 2 Hz); com efeitos reduzidos, fica parada e mais fraca
    const beat = R.beat[0] + (R.beat[1] - R.beat[0]) * this.rush;
    const pulse = calm ? 0.55 : 0.6 + 0.4 * Math.max(0, Math.cos(((this.t % beat) / beat) * Math.PI * 2));
    this.el.style.setProperty('--red', (this.rush * pulse * (calm ? 0.5 : 0.75)).toFixed(3));
    this.setSat(calm ? 1 : 1 - (1 - S.sat) * this.mad);
    if (!this.audio) return;
    // os sussurros (só com a sanidade bem baixa)
    if (this.mad > 0.35) {
      this.whisperT -= dt;
      if (this.whisperT <= 0) {
        this.whisperT = S.whisper[0] + localRandom() * (S.whisper[1] - S.whisper[0]);
        this.audio.play('whisper', { volume: 0.35 + 0.45 * this.mad, pitch: 0.8 + localRandom() * 0.4 });
      }
    }
    // o coração da pressa
    if (this.rush > 0.05) {
      this.beatT -= dt;
      if (this.beatT <= 0) {
        this.beatT = beat;
        this.audio.play('heartbeat', { volume: 0.35 + 0.5 * this.rush });
      }
    } else this.beatT = 0;
  }

  setSat(s) {
    if (!this.canvas) return;
    const v = s > 0.995 ? '' : `saturate(${s.toFixed(2)})`;
    if (this.canvas.style.filter !== v) this.canvas.style.filter = v;
  }

  hide() {
    this.mad = 0;
    this.rush = 0;
    this.el.hidden = true;
    this.setSat(1);
  }

  dispose() {
    this.setSat(1);
    this.el.remove();
  }
}
