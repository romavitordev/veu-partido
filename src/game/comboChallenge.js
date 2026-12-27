// DESAFIOS DE COMBO (dentro do Treino): a sequência de cada personagem está em config/comboChallenges.js, em códigos curtos:
//   s físico · u ↑ + físico · d ↓ + físico · n físico no ar · r à distância · a:<id> habilidade · x especial
// ComboTracker só OBSERVA o lutador: um passo vale quando o golpe ACERTA o alvo antes de o combo cair (a mesma conta de
// acertos do HUD). ComboHand é a mão da demonstração: aperta os botões como um jogador. A mesma mão prova, nos testes,
// que cada desafio é possível (dev/comboSearch.js).
import { COMBO_CHALLENGES } from '../config/comboChallenges.js';

export const CHALLENGE_TARGET = 'caio'; // sem passivas, tamanho comum: o combo sai igual para todos
const KEY = 'arena_desafios';

export const challengesOf = (id) => (COMBO_CHALLENGES[id] || []).map((s) => s.split(' '));

// o que já foi feito: { personagem: [índices] }
let memory = {};
export function loadDone() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) memory = raw;
  } catch { /* sem armazenamento: vale só nesta sessão */ }
  return memory;
}
export function doneOf(id) {
  const list = loadDone()[id];
  const n = challengesOf(id).length;
  return Array.isArray(list) ? list.filter((i) => Number.isInteger(i) && i >= 0 && i < n) : [];
}
export function markDone(id, i) {
  const all = { ...loadDone(), [id]: [...new Set([...doneOf(id), i])].sort() };
  memory = all;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* idem */ }
}
export function totalDone() {
  const ids = Object.keys(COMBO_CHALLENGES);
  return { done: ids.reduce((n, id) => n + doneOf(id).length, 0), all: ids.reduce((n, id) => n + COMBO_CHALLENGES[id].length, 0) };
}

export class ComboTracker {
  // on(evento): 'step' | 'done' | 'drop' (o combo caiu) | 'wrong' (acertou um golpe fora da ordem)
  constructor(match, on = () => {}) {
    [this.f, this.v] = match.fighters;
    this.def = this.f.def; // a ficha do começo: quem troca de lugar com o parceiro (Aed) muda a def no meio
    this.world = match.world;
    this.on = on;
    this.acts = {}; // último golpe começado de cada tipo
    this.last = null;
    this.set([]);
    this.watch();
  }

  set(steps) {
    this.steps = steps;
    this.i = 0;
    this.done = false;
    this.broken = false;
    this.hits = 0;
    this.damage = 0;
    this.act = null; // o golpe que deu o último acerto (um golpe que acerta duas vezes vale um passo só)
    this.seen = this.v.comboHits || 0;
  }

  begin(tok) {
    this.last = { tok };
    this.acts[tok[0] === 'a' ? tok : tok[0]] = this.last;
    if ('sudn'.includes(tok[0]) || tok === 'other') this.acts.strike = this.last;
  }

  watch() {
    const f = this.f;
    const wrap = (name, after) => {
      const orig = f[name].bind(f);
      f[name] = (...args) => {
        const before = { ...f.cooldowns }, last = this.last;
        const r = orig(...args);
        after(args, before, last);
        return r;
      };
    };
    // o golpe começa ANTES de acertar: aqui o registro vem primeiro
    const strike = f.startStrike.bind(f);
    f.startStrike = (s, o = {}) => {
      if (s) this.begin(o.air ? 'n' : o.index != null ? 's' : s.name === f.upStrike().name ? 'u' : s.name === f.downStrike().name ? 'd' : 'other');
      return strike(s, o);
    };
    wrap('useAbility', ([a], before) => { if (f.cooldowns[a.id] > (before[a.id] || 0)) this.begin('a:' + a.id); });
    wrap('tryRanged', (_, before, last) => { if (this.last === last && f.state === 'ranged') this.begin('r'); });
    wrap('trySpecial', (_, before) => { if (f.cooldowns.special > (before.special || 0) || f.state === 'specialStart' || f.state === 'special') this.begin('x'); });
    const prev = this.world.onHit;
    this.world.onHit = (att, vic, dealt, o) => { if (prev) prev(att, vic, dealt, o); this.hit(att, vic, dealt, o || {}); };
  }

  hit(att, vic, dealt, o) {
    const n = vic.comboHits || 0;
    if (vic !== this.v || att !== this.f || o.blocked || this.done || !this.steps.length) return;
    if (n === this.seen) return; // sangramento, veneno: tira vida, mas não é acerto do combo
    this.seen = n;
    const act = (o.strike && this.acts.strike) || (o.ability && this.acts['a:' + o.ability]) || (o.kind === 'special' && this.acts.x) || (o.kind === 'ranged' && this.acts.r) || this.last;
    if (n <= 1) { this.i = 0; this.broken = false; this.act = null; } // combo novo
    this.hits = n;
    this.damage = Math.round(vic.comboDamage || 0);
    if (!act || act === this.act || this.broken) return;
    this.act = act;
    if (act.tok !== this.steps[this.i]) {
      this.broken = true; // espera este combo cair para começar de novo
      if (this.i > 0) this.on('wrong');
      this.i = 0;
      return;
    }
    this.i++;
    this.done = this.i >= this.steps.length;
    this.on(this.done ? 'done' : 'step');
  }

  update() {
    const n = this.v.comboHits || 0;
    if (n === 0 && this.seen) {
      const fell = this.i > 0 && !this.done && !this.broken;
      if (!this.done) { this.i = 0; this.broken = false; this.act = null; }
      if (fell) this.on('drop');
    }
    this.seen = n;
  }
}

const NONE = { moveX: 0, moveY: 0, held: {} };

export class ComboHand {
  // delay: quadros entre ver o acerto e apertar o próximo botão (a reação de quem joga)
  constructor(tracker, player, delay = 5) {
    Object.assign(this, { tracker, player, delay });
    this.queue = [];
    this.at = -1;
    this.wait = 0;
    this.quiet = 0;
  }

  press(tok) {
    const f = this.tracker.f;
    const p = (held, move = NONE, n = 3) => Array.from({ length: n }, () => ({ moveX: move.moveX, moveY: move.moveY, held }));
    const up = p({}, NONE, 2);
    if (tok === 's' || tok === 'n') return [...p({ physical: true }), ...up];
    if (tok === 'u' || tok === 'd') { const mv = { moveX: 0, moveY: tok === 'u' ? 1 : -1 }; return [...p({}, mv, 1), ...p({ physical: true }, mv), ...up]; }
    if (tok === 'r') return [...p({ ranged: true }), ...up];
    if (tok === 'x') return [...p({ carga: true }), ...up, ...p({ carga: true }), ...up, ...p({ physical: true }), ...up];
    const [mod, btn] = this.tracker.def.abilities.find((a) => 'a:' + a.id === tok).input.split('+');
    return [...p({ [mod]: true }, NONE, 2), ...p({ [mod]: true, [btn]: true }), ...up];
  }

  // um quadro; chamar antes de input.update
  update() {
    const T = this.tracker, f = T.f;
    if (this.queue.length) { this.player.setVirtual(this.queue.shift()); return; }
    this.player.setVirtual(NONE);
    if (T.done || !T.steps.length) return;
    if (T.i !== this.at) { this.at = T.i; this.wait = T.i ? this.delay : 0; this.started = T.last; }
    if (T.last !== this.started && T.last.tok === T.steps[T.i]) return; // já saiu: espera acertar
    if (this.wait-- > 0) return;
    const tok = T.steps[T.i];
    if (T.i === 0 && 'su'.includes(tok[0])) { // chega perto para o primeiro golpe
      const dx = T.v.pos.x - f.pos.x, dz = T.v.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d > 1.5) {
        const b = f.moveBasis();
        this.player.setVirtual({ moveX: (dx * b.right.x + dz * b.right.z) / d, moveY: (dx * b.forward.x + dz * b.forward.z) / d, held: {} });
        this.wait = 0;
        return;
      }
    }
    // △ no meio de um golpe só vale depois que a janela de acerto passa; antes disso o ○ do comando viraria outro golpe
    if ((tok[0] === 'a' || tok === 'x' || tok === 'r') && T.i && f.combo.strike && f.state === 'attack' && ++this.quiet < 40) {
      const w = f.combo.windows, end = w.length ? w[w.length - 1][1] : 0;
      if (!tok.startsWith('a:') || !this.tracker.def.abilities.find((a) => 'a:' + a.id === tok).input.startsWith('carga') || f.stateTime <= end) return;
    }
    this.quiet = 0;
    this.queue = this.press(tok);
    this.wait = 6; // não saiu: tenta de novo
    this.player.setVirtual(this.queue.shift());
  }
}
