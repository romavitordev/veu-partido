// O GOLPE NO TEMPO CERTO: um anel fecha em volta do alvo e o botão (o golpe físico) vale quando ele encosta. Subir na cabeça da
// Aracnasita e o tiro do sinalizador (pve/florestaChefe.js; dono, 2026-12-25: "clicar no tempo certo … esperar ela dar a abertura e
// atirar"). As regras são sem tela (tests/floresta.test.js) e no passo da simulação: iguais no online. PROPOSTA: os números.
import { actionLabel, deviceOf } from '../ui/labels.js';
import { tHud } from '../i18n/index.js';

export class RitmoRules {
  // need: acertos; miss: erros até perder (0 = nunca perde); time: s do anel; antes/depois: a folga em volta da hora certa
  constructor({ need = 1, miss = 0, time = 0.9, antes = 0.17, depois = 0.12, gap = 0.35, aperta = 1 } = {}) { Object.assign(this, { need, miss, time, antes, depois, gap, aperta, hits: 0, misses: 0, t: -gap, result: null }); }
  // 'hit' | 'early' | 'late' | null; o fim fica em result: 'ok' | 'lost'
  step(dt, press) {
    if (this.result) return null;
    this.t += dt;
    if (this.t < 0) return null; // o aperto de antes de o anel nascer não conta
    const r = press ? (this.t >= this.time - this.antes ? 'hit' : 'early') : this.t > this.time + this.depois ? 'late' : null;
    if (!r) return null;
    if (r === 'hit') { this.hits++; this.time *= this.aperta; } else this.misses++;
    if (this.hits >= this.need) this.result = 'ok'; else if (this.miss && this.misses >= this.miss) this.result = 'lost';
    this.t = -this.gap;
    return r;
  }
  get k() { return Math.max(0, Math.min(1.2, this.t / this.time)); } // 1: a hora
}

export class Ritmo {
  constructor(act, p, o = {}) {
    this.act = act; this.p = p; this.R = new RitmoRules(o);
    const d = act.d, i = this.i = d.players.indexOf(p);
    if (d.net && d.eye().p !== p) return; // em rede, só a tela de quem está fazendo
    const el = this.el = document.createElement('div'), split = d.players.length > 1 && !d.net;
    el.className = 'pv-ritmo';
    el.style.setProperty('--at', split ? (i ? '75%' : '25%') : '50%');
    el.innerHTML = `<div class="rt-alvo"><i class="rt-anel"></i><b></b></div><p>${tHud(o.texto || 'Aperte quando o anel fechar')}</p><span></span>`;
    (document.getElementById('pvehud') || document.body).appendChild(el);
    this.anel = el.querySelector('.rt-anel');
    const dev = deviceOf(p.input?.source);
    el.querySelector('b').innerHTML = i === 0 && dev === 'keyboard' && document.pointerLockElement ? '<svg class="mouse" viewBox="0 0 40 56"><rect x="3" y="3" width="34" height="50" rx="17"/><path d="M20 3A17 17 0 0 0 3 20v5h17z"/></svg>' : actionLabel(i, 'physical', dev);
    this.pips();
  }
  pips() { if (this.el && this.R.need > 1) this.el.querySelector('span').innerHTML = Array.from({ length: this.R.need }, (_, k) => `<i class="${k < this.R.hits ? 'on' : ''}"></i>`).join(''); }
  step(dt) {
    const I = this.p.input?.pressed || {}, r = this.R.step(dt, !!I.physical);
    I.physical = false;
    if (r) {
      this.act.w.audio.play(r === 'hit' ? 'confirm' : 'guardBreak', { volume: 0.6, pitch: r === 'hit' ? 1 + this.R.hits * 0.1 : 0.7 });
      if (this.el) { this.el.classList.remove('ok', 'bad'); void this.el.offsetWidth; this.el.classList.add(r === 'hit' ? 'ok' : 'bad'); this.pips(); }
    }
    if (this.anel) { const k = this.R.k; this.anel.style.opacity = this.R.t < 0 ? 0 : 1; this.anel.style.transform = `scale(${Math.max(0.9, 1 + (1 - k) * 1.9)})`; this.el.classList.toggle('hora', this.R.t >= this.R.time - this.R.antes); }
    return r;
  }
  close() { this.el?.remove(); this.el = null; }
}
