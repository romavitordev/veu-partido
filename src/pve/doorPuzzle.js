// O ENIGMA DA PORTA (Santo Berço, Ato 2 — docs/SANTO-BERCO-FASE.md, D20; dono, 2026-12-13: "tem que ser uma sequencia
// de botoes e ter que clicar no tempo certo"). O cartão preto acende o Símbolo Espiral no painel, cercado por um anel de
// OITO sigilos: quatro são do Símbolo (desenhados no centro, em volta da espiral) e quatro NÃO são (cânone, ep. 13).
// 1) os quatro intrusos piscam, um de cada vez — a ORDEM;
// 2) uma luz corre pelo anel; o jogador aperta cada intruso, na ordem, NO MOMENTO em que a luz está sobre ele
//    (clique no sigilo, ou Pular/A quando a luz estiver em cima).
// Errou o sigilo ou o tempo: o painel dá um choque (um pouco de sanidade), mostra a ordem de novo e a luz fica mais lenta.
// Depois de três erros aparece o "pular". Abriu: a voz robótica, "Bem-vindo, Ferreiro". PROPOSTA: os tempos e o desenho.
// Usado como a caixa de fala (o Dungeon chama update(dt, inputs) com o mundo parado e close() ao sair).
// COOP (dono, 2026-12-21: "alguns desafios não estão multiplayer"): com dois jogadores a ordem é REPARTIDA — o 1º e o
// 3º intruso são do P1, o 2º e o 4º do P2 (piscam na cor de cada um). Só o pulo de quem é a vez aperta; o do outro
// não conta nem erra. PROPOSTA.

import { t } from '../i18n/index.js';
import { soltarMouse } from '../input/mouse.js';

const GLYPH = {
  // os do SÍMBOLO original
  olho: '<circle cx="20" cy="20" r="12"/><circle cx="20" cy="20" r="3.5" class="f"/>',
  volta: '<path d="M20 8 A12 12 0 1 1 8 20 A7 7 0 1 1 20 27"/>',
  ponta: '<path d="M20 6 L34 32 L6 32 Z"/><path d="M20 18 V27"/>',
  haste: '<path d="M20 5 V35 M11 13 H29 M11 27 H29"/>',
  // os INTRUSOS
  cruz: '<path d="M9 9 L31 31 M31 9 L9 31"/>',
  caixa: '<path d="M8 8 H32 V32 H8 Z M8 32 L32 8"/>',
  serra: '<path d="M5 22 L12 11 L19 29 L26 11 L33 22"/>',
  par: '<circle cx="13" cy="20" r="7"/><circle cx="27" cy="20" r="7"/>',
};
const ORIGINAL = ['olho', 'volta', 'ponta', 'haste'];
const INTRUDERS = ['cruz', 'caixa', 'serra', 'par'];
export const DOOR_PUZZLE = { turn: 3.4, slower: 1.18, window: 20, flash: 0.75, gap: 0.25, shock: 0.05, skipAfter: 3 };

const svg = (g, size = 40) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${GLYPH[g]}</svg>`;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export class DoorPuzzle {
  // onShock(): o choque de quem errou (sanidade); onSound(nome)
  // hints: o Porteiro do lado dá dicas a cada erro (D20)
  // noClick: no coop em rede o painel é o MESMO nas duas telas e só anda pelos controles sincronizados (o pulo de
  // qualquer um dos dois aperta o sigilo sob a luz); clicar é de um computador só
  constructor({ onShock = null, onSound = null, hints = false, noClick = false, coop = false, golpe = 'L' } = {}) {
    this.hints = hints;
    this.coop = coop;
    this.noClick = noClick;
    this.porteiroLine = '';
    this.onShock = onShock;
    this.onSound = onSound;
    this.ring = shuffle([...ORIGINAL, ...INTRUDERS]); // a posição de cada sigilo no anel
    this.order = shuffle([...INTRUDERS]); // a sequência a apertar
    this.turn = DOOR_PUZZLE.turn; // segundos por volta da luz
    this.angle = -90; // graus (0 = direita, cresce no sentido horário); começa no alto
    this.fails = 0;
    this.step = 0;
    this.done = false;
    this.solved = false;
    this.skipped = false;
    if (!noClick) soltarMouse(); // o mouse solto para clicar nos sigilos
    const el = document.createElement('div');
    el.className = 'door-puzzle';
    const R = 41.5; // % do mostrador
    el.innerHTML = `<div class="dp-panel">
      <div class="dp-title">${t('door.title')}</div>
      <div class="dp-dial">
        <div class="dp-sweep"></div>
        <div class="dp-core">
          <svg class="dp-spiral" viewBox="-50 -50 100 100" width="104" height="104" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round">
            <path d="M0 0 C4 -4 10 0 8 7 C6 15 -6 16 -12 8 C-19 -2 -12 -17 2 -19 C18 -21 28 -7 26 9 C24 26 4 35 -12 31 C-30 26 -38 6 -33 -12"/>
          </svg>
          ${ORIGINAL.map((g, i) => `<span class="dp-orig" style="--a:${i * 90 + 45}deg">${svg(g, 22)}</span>`).join('')}
        </div>
        ${this.ring.map((g, i) => {
          const a = (i / 8) * 360 - 90;
          return `<button class="dp-sig" data-i="${i}" style="left:${50 + Math.cos((a * Math.PI) / 180) * R}%;top:${50 + Math.sin((a * Math.PI) / 180) * R}%">${svg(g)}</button>`;
        }).join('')}
      </div>
      <div class="dp-steps">${this.order.map((_, i) => (coop ? `<i data-p="P${(i % 2) + 1}"></i>` : '<i></i>')).join('')}</div>
      <div class="dp-hint"></div>
      <div class="dp-skip">${t('door.skip')} <b>${golpe}</b></div>
    </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.sweep = el.querySelector('.dp-sweep');
    this.hintEl = el.querySelector('.dp-hint');
    this.sigs = [...el.querySelectorAll('.dp-sig')];
    if (noClick) el.classList.add('no-click');
    else this.sigs.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(+b.dataset.i); }));
    this.showOrder();
  }

  // a ORDEM: os intrusos piscam um de cada vez (a luz para enquanto isso)
  showOrder() {
    this.phase = 'show';
    this.showT = -0.5;
    this.step = 0;
    this.paintSteps();
    this.hint(t('door.watch'));
  }

  hint(text) { this.hintEl.textContent = text; }

  // AS DICAS DO PORTEIRO (D20): 1º erro, quais são os do Símbolo; 2º, o 1º intruso fica marcado na hora de apertar;
  // 3º em diante, o próximo intruso da vez sempre marcado
  porteiroHint() {
    if (!this.hints) return;
    this.porteiroLine = t(this.fails <= 1 ? 'door.porteiro1' : this.fails === 2 ? 'door.porteiro2' : 'door.porteiro3');
    this.hintMark = this.fails >= 2;
  }

  paintSteps() {
    [...this.el.querySelectorAll('.dp-steps i')].forEach((s, i) => { s.classList.toggle('on', i < this.step); s.classList.toggle('cur', i === this.step); });
  }

  // de quem é a vez (coop): o P1 nas etapas pares, o P2 nas ímpares; -1 = qualquer um
  owner(step = this.step) { return this.coop ? step % 2 : -1; }

  // o sigilo sob a luz agora (ou -1)
  lit() {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 360 - 90;
      let d = Math.abs(((this.angle - a) % 360 + 540) % 360 - 180);
      if (d <= DOOR_PUZZLE.window) return i;
    }
    return -1;
  }

  press(i) {
    if (this.done || this.phase !== 'play') return;
    const want = this.order[this.step];
    const ok = this.ring[i] === want && this.lit() === i;
    const b = this.sigs[i];
    if (ok) {
      this.step++;
      b.classList.add('hit');
      this.paintSteps();
      this.onSound?.('select');
      if (this.step >= this.order.length) this.win();
      return;
    }
    this.fail(i, t(this.ring[i] === want ? 'door.late' : 'door.wrong'));
  }

  fail(i, msg) {
    this.fails++;
    this.onShock?.();
    this.onSound?.('denied');
    if (i >= 0) { const b = this.sigs[i]; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); }
    this.el.querySelector('.dp-panel').classList.remove('shake');
    void this.el.offsetWidth;
    this.el.querySelector('.dp-panel').classList.add('shake');
    this.sigs.forEach((s) => s.classList.remove('hit'));
    this.turn *= DOOR_PUZZLE.slower; // a cada erro a luz anda mais devagar
    if (this.fails >= DOOR_PUZZLE.skipAfter) this.el.classList.add('can-skip');
    this.showOrder();
    this.hint(msg + ' ' + t('door.again'));
    this.porteiroHint();
  }

  win() {
    this.phase = 'won';
    this.solved = true;
    this.winT = 1.6;
    this.el.classList.add('won');
    this.hint(t('door.welcome'));
    this.onSound?.('confirm');
  }

  close() {
    this.done = true;
    this.el.remove();
  }

  update(dt, inputs = []) {
    if (this.done) return true;
    for (let k = 0; k < inputs.length; k++) {
      const pr = (inputs[k] && inputs[k].pressed) || {};
      if (pr.physical && this.fails >= DOOR_PUZZLE.skipAfter) { this.skipped = true; this.close(); return true; }
      if (pr.jump && this.phase === 'play' && (this.owner() < 0 || this.owner() === k)) { const i = this.lit(); if (i >= 0) this.press(i); else this.fail(-1, t('door.nolight')); }
    }
    if (this.phase === 'show') {
      this.showT += dt;
      const per = DOOR_PUZZLE.flash + DOOR_PUZZLE.gap;
      const k = Math.floor(this.showT / per);
      const on = this.showT >= 0 && this.showT % per < DOOR_PUZZLE.flash;
      this.sigs.forEach((b, i) => {
        const f = on && this.ring[i] === this.order[k];
        b.classList.toggle('flash', f);
        b.classList.toggle('p1', f && this.owner(k) === 0);
        b.classList.toggle('p2', f && this.owner(k) === 1);
      });
      if (k >= this.order.length) {
        this.phase = 'play';
        this.hint(t(this.coop ? 'door.go_coop' : this.noClick ? 'door.go_net' : 'door.go') + (this.porteiroLine ? '\n' + this.porteiroLine : ''));
      }
    } else if (this.phase === 'play') {
      this.angle = (this.angle + (360 / this.turn) * dt) % 360;
    } else if (this.phase === 'won' && (this.winT -= dt) <= 0) {
      this.close();
      return true;
    }
    this.sweep.style.transform = `rotate(${this.angle + 90}deg)`;
    const L = this.phase === 'play' ? this.lit() : -1;
    this.sigs.forEach((b, i) => b.classList.toggle('lit', i === L));
    const nextI = this.hintMark && this.phase === 'play' && (this.fails >= 3 || this.step === 0) ? this.ring.indexOf(this.order[this.step]) : -1;
    this.sigs.forEach((b, i) => b.classList.toggle('hinted', i === nextI));
    return false;
  }
}
