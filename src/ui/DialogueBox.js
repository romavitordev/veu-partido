// A CAIXA DE FALA das cenas (pve/scenes.js). Mostra retrato, nome e o texto letra a letra; o botão de PULO avança (a
// primeira vez completa a frase, a segunda passa para a próxima) e o de ataque FÍSICO pula a cena inteira — os mesmos
// botões da oferta de reviver (A confirma, B desiste). Um clique na caixa também avança.
// A fala SÓ ANDA pelo botão ou pelo clique (dono, 2026-12-21: "os diálogos não devem avançar sozinhos"); quem quiser que
// passe sozinha (uma bateria de teste sem ninguém) pede { auto: true } e cada frase inteira fica HOLD segundos.
import { t } from '../i18n/index.js';
import { actionLabel } from './labels.js';

const CPS = 42; // letras por segundo
const NET_TIME = 1.1; // em rede toda frase leva este tempo para se escrever: o tamanho do texto muda com o idioma de cada um
const HOLD = 4.5; // segundos com a frase inteira antes de passar sozinha (só com { auto: true })
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class DialogueBox {
  // lines: [{ name, color, portrait, text, time }] (o texto já traduzido); parent: onde a caixa entra (o #hud)
  // noClick: no coop em rede a fala só anda pelos controles dos dois (o clique é de um computador só e tiraria os dois
  // da mesma simulação)
  constructor(parent, lines, { source = 'keyboard', onLine = null, noClick = false, auto = false } = {}) {
    this.auto = auto;
    this.net = noClick; // ver NET_TIME: quando o botão completa ou passa a frase tem de ser igual nos dois computadores
    this.age = 0;
    this.lines = lines;
    this.i = 0;
    this.shown = 0;
    this.hold = 0;
    this.done = false;
    this.skipped = false;
    this.clicked = false;
    this.lock = 0.4; // o botão que ainda estava apertado na luta não avança a primeira fala
    this.onLine = onLine;
    const el = document.createElement('div');
    el.id = 'dialoguebox';
    el.innerHTML = `<div class="dl-card"><img class="dl-face" alt=""><div class="dl-body"><b class="dl-name"></b><p class="dl-text"></p></div></div>
      <small class="dl-keys">${esc(actionLabel(0, 'jump', source))} ${esc(t('dialogue.next'))} · ${esc(actionLabel(0, 'physical', source))} ${esc(t('dialogue.skip'))}</small>`;
    if (!noClick) el.addEventListener('pointerdown', () => { this.clicked = true; });
    parent.appendChild(el);
    this.el = el;
    this.show();
  }

  show() {
    const L = this.lines[this.i];
    const face = this.el.querySelector('.dl-face');
    face.src = L.portrait || '';
    face.style.visibility = L.portrait ? '' : 'hidden';
    const name = this.el.querySelector('.dl-name');
    name.textContent = L.name;
    name.style.color = L.color || '#fff';
    this.el.style.setProperty('--c', L.color || '#fff');
    this.el.querySelector('.dl-text').textContent = '';
    this.shown = 0;
    this.age = 0;
    this.hold = HOLD;
    this.el.classList.remove('on');
    void this.el.offsetWidth;
    this.el.classList.add('on');
    if (this.onLine) this.onLine(L);
  }

  get full() { return this.net ? this.age >= NET_TIME : this.shown >= this.lines[this.i].text.length; }

  next() {
    if (!this.full) { this.age = NET_TIME; this.shown = this.lines[this.i].text.length; this.paint(); return; }
    if (++this.i >= this.lines.length) { this.close(); return; }
    this.show();
  }

  paint() { this.el.querySelector('.dl-text').textContent = this.lines[this.i].text.slice(0, Math.floor(this.shown)); }

  close() {
    this.done = true;
    this.el.remove();
  }

  // inputs: os estados de controle de quem joga ({ pressed }). Devolve true quando a cena acabou.
  update(dt, inputs = []) {
    if (this.done) return true;
    let adv = this.clicked;
    this.clicked = false;
    if (this.lock > 0) { this.lock -= dt; adv = false; inputs = []; }
    for (const inp of inputs) {
      const pr = (inp && inp.pressed) || {};
      if (pr.physical) { this.skipped = true; this.close(); return true; }
      if (pr.jump) adv = true;
    }
    if (adv) { this.next(); return this.done; }
    if (!this.full) {
      const L = this.lines[this.i]; // `time`: a gravação dura isso (as fitas), e a legenda anda junto com a voz
      this.age += dt;
      this.shown = Math.min(L.text.length, this.shown + (this.net ? L.text.length / NET_TIME : L.time ? L.text.length / (L.time * 0.94) : CPS) * dt);
      this.paint();
    } else if (this.auto && (this.hold -= dt) <= 0) this.next();
    return this.done;
  }
}
