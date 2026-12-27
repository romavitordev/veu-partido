// PERFIL COM ESTATÍSTICAS (ideia aprovada pelo dono, pedida em 2026-12-26): vitórias por personagem, mais usado, maior
// combo e tempo jogado. Aqui ficam as regras e a gravação (sem DOM); a tela está em ui/ProfileScreen.js e a ligação com
// o laço do jogo em main.js. Só LÊ a luta: nada daqui volta para a simulação (o online anda em passo travado).
//   - conta quem é gente (`sides`): o lado da CPU, a CPU contra CPU e quem só assiste não entram;
//   - vitória e derrota: toda luta terminada, menos treino, tutorial e Outro Lado (lá não há luta de rounds);
//   - tempo: tudo o que se joga, treino e Outro Lado também, para o personagem que está em campo;
//   - combo: o mesmo número que o jogo mostra na tela ("N HITS"), só em luta.
const KEY = 'arena_perfil';
const SAVE_EVERY = 20; // segundos de jogo entre uma gravação e outra (o fim da luta grava na hora)

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// aceita qualquer coisa que venha da gravação e devolve um perfil inteiro (o que estiver estragado vira zero)
export function cleanProfile(raw) {
  const r = isObj(raw) ? raw : {};
  const chars = {};
  for (const [id, c] of Object.entries(isObj(r.chars) ? r.chars : {})) {
    if (isObj(c)) chars[id] = { w: num(c.w), l: num(c.l), t: num(c.t) };
  }
  const k = isObj(r.combo) && num(r.combo.hits) ? { hits: num(r.combo.hits), dmg: num(r.combo.dmg), by: String(r.combo.by || ''), vs: String(r.combo.vs || '') } : null;
  return { since: /^\d{4}-\d\d-\d\d$/.test(r.since) ? r.since : today(), time: num(r.time), fights: num(r.fights), chars, combo: k };
}

// armazenamento cheio ou bloqueado: vale até fechar o jogo
let mem = null;
export function loadProfile() {
  if (mem) return mem;
  try { return cleanProfile(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return cleanProfile(null); }
}
function saveProfile(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); mem = null; } catch { mem = p; }
}

// a lista da tela: quem tem mais vitórias primeiro; empate, quem jogou mais tempo
export function ranking(profile) {
  return Object.entries(profile.chars).map(([id, c]) => ({ id, ...c }))
    .sort((a, b) => b.w - a.w || b.t - a.t || a.l - b.l);
}
// o mais usado é o de mais TEMPO em campo (e não o de mais lutas: o Outro Lado não tem lutas)
export function mostUsed(profile) {
  return Object.entries(profile.chars).reduce((best, [id, c]) => (c.t > 0 && (!best || c.t > best.t) ? { id, ...c } : best), null);
}

export class StatsTracker {
  constructor() { this.match = null; this.profile = null; this.pending = 0; }

  // sides: os lados de quem joga aqui ([0], [1] ou [0, 1]); picks[lado] = ids escolhidos; versus: conta vitória e combo
  begin(match, { sides, picks, versus }) {
    this.flush();
    this.match = match;
    this.sides = sides;
    this.picks = picks;
    this.versus = versus;
    this.ended = false;
  }

  char(id) { const c = this.profile.chars; return (c[id] ||= { w: 0, l: 0, t: 0 }); }

  // uma vez por quadro de luta. fighters: os lutadores na ordem dos lados
  tick(dt, fighters) {
    if (!this.match || !this.sides.length || this.ended) return;
    this.profile ||= loadProfile();
    const p = this.profile;
    p.time += dt;
    for (const s of this.sides) {
      const f = fighters[s];
      if (!f) continue;
      const def = f.baseForm?.def ?? f.def; // transformado: o tempo é de quem se transformou
      // em equipe, quem está em campo; alguém fora da escolha (uma forma sem ficha) conta para quem foi escolhido
      const id = this.picks[s].includes(def.id) ? def.id : this.picks[s][0];
      this.char(id).t += dt;
      const foe = this.versus && fighters[1 - s];
      const hits = (foe && foe.comboHits) || 0;
      if (hits < 2) continue;
      const dmg = Math.round(foe.comboDamage || 0);
      if (!p.combo || hits > p.combo.hits || (hits === p.combo.hits && dmg > p.combo.dmg)) {
        p.combo = { hits, dmg, by: id, vs: (foe.baseForm?.def ?? foe.def).id };
      }
    }
    this.pending += dt;
    if (this.pending >= SAVE_EVERY) this.flush();
  }

  // fim da luta: em equipe, a vitória é de todos os que foram escolhidos
  end(winner) {
    if (!this.match || !this.versus || !this.sides.length || this.ended) return;
    this.profile ||= loadProfile();
    this.ended = true;
    this.profile.fights += 1;
    for (const s of this.sides) for (const id of new Set(this.picks[s])) this.char(id)[winner === s ? 'w' : 'l'] += 1;
    this.pending = 1;
    this.flush();
  }

  flush() {
    if (this.pending && this.profile) saveProfile(this.profile);
    this.pending = 0;
    this.profile = null; // a próxima leitura vem da gravação
  }
}
