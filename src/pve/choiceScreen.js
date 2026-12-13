// OUTRO LADO — as telas de ESCOLHA do modo no mesmo visual do menu (pedido do dono, 2026-11-13: "só a primeira tela e
// as lojas foram melhoradas; a tela solo e multiplayer, dados, equipe e sozinho também devem ser melhoradas").
// Substitui o MenuScreen genérico nas telas LOCAIS do modo (entrada, jogadores, formato, dificuldade, dados, confirmações,
// backup, resultado). Cada opção vira um CARTÃO com ícone, título e uma linha explicando; VOLTAR/NÃO ficam pequenos no
// rodapé. Mantém o contrato do MenuScreen: `options[{ id, label, disabled }]`, `index`, `render()`, `update()` → id.
// Campos extras das opções: icon, desc, tag (selo no canto; tagHtml = o selo já em HTML, com o ícone da moeda), tone ('danger' | 'gold'), wide (ocupa a linha toda),
// carousel (dono, 2026-12-13: "a seleção de fase … poderia se tornar um carrossel, quando você libera a próxima fase o
// carrossel gira indicando ela, ainda dá pra voltar pra trás"): os cartões em arco, o escolhido no meio e de frente;
// ←/→ giram (o VOLTAR do rodapé fica no ↓); `spinTo(i)` gira com calma até um cartão (a fase recém-liberada).
// foot (vai para o rodapé pequeno, como VOLTAR), pic (a imagem em cima do cartão: { src, key } — key acha o cartão
// para trocar a imagem quando ela fica pronta depois; setPic). `panel` = HTML livre entre o subtítulo e os cartões (tela do fim).
import { hoverIndex } from '../ui/hover.js';
import { coinSvg } from '../ui/lootIcons.js';
import { actionLabel } from '../ui/labels.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SECONDARY = new Set(['back', 'no']);

// CORRENTES E CADEADO nas fases trancadas do carrossel (dono, 2026-12-13: "pode ter uma corrente com um cadeado nos cards
// que não foram desbloqueados"): duas correntes em X de elos alternados (de frente / de lado) e o cadeado no cruzamento
function chainLine(x1, y1, x2, y2, step = 22) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const n = Math.ceil(len / step);
  let out = '';
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    out += k % 2
      ? `<rect x="-13" y="-3.2" width="26" height="6.4" rx="3.2" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})" class="lk s"/>`
      : `<rect x="-14" y="-8" width="28" height="16" rx="8" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})" class="lk"/>`;
  }
  return out;
}
const CHAINS = `<svg class="pc-chains" viewBox="0 0 440 248" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g>${chainLine(-20, 18, 460, 230)}${chainLine(-20, 230, 460, 18)}</g>
  <g class="pad" transform="translate(220 128)">
    <path d="M-17 -6 V-20 a17 17 0 0 1 34 0 V-6" class="sh"/>
    <rect x="-26" y="-8" width="52" height="42" rx="7" class="bd"/>
    <circle cx="0" cy="8" r="5.5" class="kh"/><rect x="-2.2" y="9" width="4.4" height="13" rx="2" class="kh"/>
  </g></svg>`;

export class PveChoiceScreen {
  // random: { id, label } — o ALEATÓRIO num BOTÃO (dono, 2026-12-13: "aleatória na escolha de fases deve ser o botão
  // Y/triângulo/I e não um card novo"): Y/△ (o `carga`, o mesmo do Aleatório da seleção de personagens) ou a tecla dele
  constructor(root, { title, subtitle = '', options, extra = '', panel = '', coins = null, kicker = 'OUTRO LADO', audio = null, cols = 0, carousel = false, random = null }) {
    this.random = random;
    this.carousel = carousel;
    this.options = options;
    this.audio = audio;
    this.index = 0;
    const main = options.map((o, i) => [o, i]).filter(([o]) => !SECONDARY.has(o.id) && !o.foot);
    const foot = options.map((o, i) => [o, i]).filter(([o]) => SECONDARY.has(o.id) || o.foot);
    const label = (o) => (typeof o.label === 'function' ? o.label() : o.label);
    const el = document.createElement('div');
    el.className = 'screen pve-hub pve-choice';
    el.innerHTML = `
      <div class="ph-wrap">
        <header class="ph-top">
          <div><small>${esc(kicker)}</small><h1>${esc(title)}</h1></div>
          ${coins === null ? '' : `<div class="ph-coins" title="Moedas do Outro Lado"><i>${coinSvg()}</i><b>${coins}</b><small>moedas</small></div>`}
        </header>
        ${subtitle ? `<p class="pc-sub">${subtitle}</p>` : ''}
        ${panel}
        ${extra ? `<div class="pc-note">${extra}</div>` : ''}
        ${carousel ? '<div class="pc-stage"><div class="pc-fog" aria-hidden="true"><i></i><i></i><i></i></div><button class="pc-arrow l" data-dir="-1" aria-label="Anterior">‹</button>' : ''}
        <nav class="pc-grid ${carousel ? 'pc-carousel' : ''}" style="${cols ? `--cols:${cols}` : ''}">
          ${main.map(([o, i]) => `
            <button data-i="${i}" class="${o.tone || ''} ${o.wide ? 'wide' : ''} ${o.pic ? 'pic' : ''}">
              ${o.pic ? `<figure data-pic="${esc(o.pic.key)}">${o.pic.src ? `<img src="${o.pic.src}" alt="">` : ''}</figure>` : ''}
              ${carousel && o.tone === 'veiled' ? CHAINS : ''}${carousel && o.pic ? '<s class="pc-mist" aria-hidden="true"></s>' : ''}
              ${o.icon ? `<i>${o.icon}</i>` : ''}
              <span><b>${esc(label(o))}</b>${o.desc ? `<small>${o.desc}</small>` : ''}</span>
              ${o.tagHtml ? `<em>${o.tagHtml}</em>` : o.tag ? `<em>${esc(o.tag)}</em>` : ''}
            </button>`).join('')}
        </nav>
        ${carousel ? `<button class="pc-arrow r" data-dir="1" aria-label="Próxima">›</button></div><div class="pc-dots">${main.map(([, i]) => `<i data-dot="${i}"></i>`).join('')}</div>` : ''}
        ${foot.length || random ? `<footer class="ph-foot"><span>${random ? `<button class="pc-random" data-random>⚄ <kbd>${esc(actionLabel(0, 'carga', 'gamepad'))}</kbd> / <kbd>${esc(actionLabel(0, 'carga', 'keyboard'))}</kbd> ${esc(random.label)}</button>` : ''}</span><span class="ph-sm">${foot.map(([o, i]) => `<button data-i="${i}">${esc(label(o))}</button>`).join('')}</span></footer>` : ''}
      </div>`;
    root.appendChild(el);
    this.el = el;
    el.querySelector('[data-random]')?.addEventListener('click', () => { this.clickedRandom = true; });
    this.btns = [];
    this.main = main.map(([, i]) => i);
    el.querySelectorAll('[data-i]').forEach((b) => {
      const i = +b.dataset.i;
      this.btns[i] = b;
      // no carrossel, clicar num cartão de lado só gira até ele; o do meio entra
      b.addEventListener('click', () => {
        if (this.carousel && this.main.includes(i) && i !== this.index) { this.go(i); return; }
        if (!this.options[i].disabled) this.clicked = i; else this.deny(i);
      });
      if (!(this.carousel && this.main.includes(i))) hoverIndex(this, b, i);
    });
    el.querySelectorAll('[data-dir]').forEach((a) => a.addEventListener('click', () => this.step(+a.dataset.dir)));
    el.querySelectorAll('[data-dot]').forEach((d) => d.addEventListener('click', () => this.go(+d.dataset.dot)));
    if (carousel) el.querySelector('.pc-stage').addEventListener('wheel', (e) => { e.preventDefault(); const now = performance.now(); if (now - (this.wheelT || 0) > 220) { this.wheelT = now; this.step(Math.sign(e.deltaY || e.deltaX)); } }, { passive: false });
    this.render();
  }

  render() {
    this.btns.forEach((b, i) => {
      if (!b) return;
      b.classList.toggle('on', i === this.index);
      b.classList.toggle('disabled', !!this.options[i].disabled);
    });
    if (!this.carousel) return;
    // o cartão do meio: o escolhido; com o VOLTAR escolhido, o carrossel fica parado no último
    if (this.main.includes(this.index)) this.center = this.index;
    const c = this.main.indexOf(this.center ?? this.main[0]);
    this.main.forEach((i, k) => {
      const off = k - c;
      const a = Math.abs(off);
      const b = this.btns[i];
      b.style.setProperty('--off', off);
      b.style.setProperty('--abs', a);
      b.style.zIndex = String(50 - a);
      b.classList.toggle('far', a > 2);
      b.classList.toggle('mid', a === 0);
      b.tabIndex = a === 0 ? 0 : -1;
    });
    this.el.querySelectorAll('[data-dot]').forEach((d) => d.classList.toggle('on', +d.dataset.dot === this.center));
    const L = this.el.querySelector('.pc-arrow.l');
    const R = this.el.querySelector('.pc-arrow.r');
    if (L) L.disabled = c <= 0;
    if (R) R.disabled = c >= this.main.length - 1;
  }

  // trancada: o som de negado e o cadeado treme (o cartão inteiro, se não tiver cadeado)
  deny(i) {
    this.audio?.play('denied');
    const b = this.btns[i];
    if (!b || !this.carousel) return;
    b.classList.remove('shake');
    void b.offsetWidth; // reinicia a animação num clique repetido
    b.classList.add('shake');
    clearTimeout(this.shakeT);
    this.shakeT = setTimeout(() => b.classList.remove('shake'), 500);
  }

  // carrossel: um passo para o lado (sem dar a volta: as fases têm ordem)
  step(dir) {
    const k = this.main.indexOf(this.center ?? this.main[0]) + dir;
    if (k < 0 || k >= this.main.length) return;
    this.go(this.main[k]);
  }

  go(i) {
    if (i === this.index) return;
    this.index = i;
    this.audio?.play('select');
    this.render();
  }

  // gira até um cartão devagar, um de cada vez (a fase que acabou de abrir); depois o brilho de NOVA
  spinTo(i, { delay = 650, each = 260 } = {}) {
    clearTimeout(this.spinT);
    const target = this.main.indexOf(i);
    const tick = () => {
      if (!this.el.isConnected) return;
      const k = this.main.indexOf(this.center ?? this.main[0]);
      if (k === target) {
        const b = this.btns[i];
        b.classList.add('unveil');
        this.audio?.play('confirm', { volume: 0.6, pitch: 1.25 });
        return;
      }
      this.go(this.main[k + Math.sign(target - k)]);
      this.spinT = setTimeout(tick, each);
    };
    this.spinT = setTimeout(tick, delay);
  }

  update(input) {
    if (this.clicked !== undefined) { const i = this.clicked; this.clicked = undefined; this.audio?.play('confirm'); return this.options[i].id; }
    const n = this.options.length;
    let i = this.index;
    if (this.carousel) {
      // ←/→ giram; ↓ vai para o VOLTAR; ↑ volta ao carrossel
      for (const p of input.players.slice(0, 2)) {
        const onMain = this.main.includes(i);
        if (onMain && p.menu.right) { const k = this.main.indexOf(i); if (k < this.main.length - 1) i = this.main[k + 1]; }
        if (onMain && p.menu.left) { const k = this.main.indexOf(i); if (k > 0) i = this.main[k - 1]; }
        if (onMain && p.menu.down) { const f = this.options.findIndex((o, j) => !this.main.includes(j)); if (f >= 0) i = f; }
        if (!onMain && (p.menu.up || p.menu.left || p.menu.right)) i = this.center ?? this.main[0];
      }
      if (i !== this.index) { clearTimeout(this.spinT); this.go(i); }
    } else {
      for (const p of input.players.slice(0, 2)) {
        if (p.menu.down || p.menu.right) i = (i + 1) % n;
        if (p.menu.up || p.menu.left) i = (i + n - 1) % n;
      }
      if (i !== this.index) { this.index = i; this.audio?.play('select'); this.render(); }
    }
    const p = input.players[0];
    if (this.random && (this.clickedRandom || p.pressed.carga)) { this.clickedRandom = false; this.audio?.play('confirm'); return this.random.id; }
    if (p.pressed.jump || input.keyPressedOnce('Enter')) {
      if (this.options[this.index].disabled) { this.deny(this.index); return null; }
      this.audio?.play('confirm');
      return this.options[this.index].id;
    }
    if (p.pressed.physical || input.keyPressedOnce('Escape')) { this.audio?.play('select'); return 'back'; }
    return null;
  }

  // a imagem de um cartão ficou pronta (as prévias das fases são geradas na hora: a Torre carrega o cenário antes)
  setPic(key, src) {
    const f = this.el.querySelector(`figure[data-pic="${key}"]`);
    if (f && src && !f.querySelector('img')) f.innerHTML = `<img src="${src}" alt="">`;
  }

  dispose() { clearTimeout(this.spinT); this.el.remove(); }
}
