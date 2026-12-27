import { t } from '../i18n/index.js';
import { actionLabel, deviceOf } from './labels.js';
import { abilityLabel } from './touchControls.js';
import { ComboTracker, ComboHand, challengesOf, doneOf, markDone } from '../game/comboChallenge.js';

// DESAFIOS DE COMBO: a fita com a sequência, golpe a golpe, embaixo das barras de vida. Cada peça acende quando o golpe
// ACERTA; se o combo cai, a fita apaga e recomeça. As regras estão em game/comboChallenge.js.
export class ChallengePanel {
  constructor(root, match, player) {
    this.match = match;
    this.player = player;
    this.f = match.fighters[0];
    this.def = this.f.def;
    this.list = challengesOf(this.def.id);
    this.tracker = new ComboTracker(match, (e) => this.event(e));
    this.hand = null; // a demonstração
    this.el = document.createElement('div');
    this.el.id = 'challenge-panel';
    root.appendChild(this.el);
    const done = doneOf(this.def.id), next = this.list.findIndex((_, i) => !done.includes(i));
    this.go(Math.max(0, next));
  }

  go(i) {
    this.i = (i + this.list.length) % (this.list.length || 1);
    this.stopDemo();
    this.tracker.set(this.list[this.i] || []);
    this.note = '';
    this.won = 0;
    this.render();
  }

  demo() {
    this.go(this.i);
    this.match.resetTraining(true);
    this.hand = new ComboHand(this.tracker, this.player, 8);
    this.tries = 3;
    this.render();
  }

  stopDemo() {
    if (!this.hand) return;
    this.hand = null;
    this.player.setVirtual(null);
  }

  event(e) {
    if (e === 'done') {
      this.match.audio.play('armed');
      this.won = this.hand ? 1.6 : 2.4;
      if (!this.hand) markDone(this.def.id, this.i);
    } else if (e === 'step') { this.match.audio.play('select'); this.note = ''; }
    else {
      this.note = e;
      if (this.hand && --this.tries <= 0) this.stopDemo();
    }
    this.render();
  }

  // um quadro, antes da luta andar
  update(dt) {
    if (this.hand) this.hand.update();
    this.tracker.update();
    if (this.source !== deviceOf(this.f.input.source)) this.render();
    if (this.won > 0 && (this.won -= dt) <= 0) {
      const demo = !!this.hand, done = doneOf(this.def.id);
      const next = this.list.findIndex((_, i) => !done.includes(i));
      this.go(demo || next < 0 ? this.i : next);
      this.match.resetTraining(true);
    }
  }

  name(tok) {
    const m = this.def.melee, d = this.def;
    if (tok.startsWith('a:')) return d.abilities.find((a) => 'a:' + a.id === tok).name;
    if (tok === 'r') return d.ranged.name;
    if (tok === 'x') return d.special.name;
    if (tok === 'u') return this.f.upStrike().name;
    if (tok === 'd') return this.f.downStrike().name;
    return tok === 'n' ? (m.air ? m.air.name : '') : '';
  }

  keys(tok) {
    const k = (a) => `<kbd>${actionLabel(0, a, this.source)}</kbd>`;
    if (tok === 's' || tok === 'n') return k('physical');
    if (tok === 'u' || tok === 'd') return `<b>${tok === 'u' ? '↑' : '↓'}</b>${k('physical')}`;
    if (tok === 'r') return k('ranged');
    if (tok === 'x') return k('carga') + k('carga') + k('physical');
    const a = this.def.abilities.find((x) => 'a:' + x.id === tok);
    if (this.source === 'touch') return `<kbd>${abilityLabel(a.name)}</kbd>`;
    return a.input.split('+').map(k).join(a.input === 'carga+physical' || a.input === 'carga+ranged' ? '' : '<b>+</b>');
  }

  render() {
    this.source = deviceOf(this.f.input.source);
    const T = this.tracker, done = doneOf(this.def.id), all = done.length === this.list.length;
    // os físicos seguidos viram uma peça só, com um risco por golpe
    const parts = [];
    T.steps.forEach((tok, i) => { const p = parts[parts.length - 1]; if (p && p.tok === tok && (tok === 's' || tok === 'n')) p.n++; else parts.push({ tok, at: i, n: 1 }); });
    const chips = parts.map((p) => {
      const got = Math.max(0, Math.min(p.n, T.i - p.at));
      const now = !T.done && T.i >= p.at && T.i < p.at + p.n;
      return `<li class="${got === p.n ? 'ok' : now ? 'now' : ''}"><span class="k">${this.keys(p.tok)}${p.n > 1 ? `<em>×${p.n}</em>` : ''}</span>
        <span class="n">${this.name(p.tok) || t(p.tok === 'n' ? 'ch.air' : 'ch.hit')}</span><span class="p">${Array.from({ length: p.n }, (_, j) => `<i${j < got ? ' class="on"' : ''}></i>`).join('')}</span></li>`;
    }).join('');
    const msg = T.done ? t('ch.done', { n: T.hits, d: T.damage }) : this.note ? t(this.note === 'drop' ? 'ch.drop' : 'ch.wrong') : this.hand ? t('ch.demo') : all ? t('ch.all', { name: this.def.name }) : `<kbd>${this.source === 'touch' ? 'II' : actionLabel(0, 'start', this.source)}</kbd> ${t('ch.show')}`;
    this.el.className = T.done ? 'won' : this.hand ? 'demo' : this.note ? 'fell' : '';
    this.el.innerHTML = `<div class="ch-top"><b>${t('ch.title', { i: this.i + 1, n: this.list.length })}</b><span>${this.list.map((_, i) => `<i class="${done.includes(i) ? 'ok' : ''}${i === this.i ? ' at' : ''}"></i>`).join('')}</span><em>${msg}</em></div><ol>${chips}</ol>`;
  }

  dispose() {
    this.stopDemo();
    this.el.remove();
  }
}
