// A FORJA DO FERREIRO (Santo Berço, vila; pedido do dono 2026-12-21): o Ferreiro ficou sem o Ajudante (cânone, ep. 9:
// o Porteiro o matou na noite em que a Noite caiu) e pede ajuda no fole e no martelo. Um botão por vez aparece; acertar
// no tempo esquenta o ferro, errar ou demorar esfria. Esquentou até o fim: ele afia as armas do grupo — DANO FÍSICO um
// pouco maior nas Minas (o buff entra em minas.js applyForge). PROPOSTA: a tarefa e os números não são do cânone.
export const FORJA = {
  intro: 3,        // a CONTAGEM 3-2-1 antes do primeiro botão (dono, 2026-12-21: "com um timer antes de começar")
  time: 1.25,      // segundos para o 1º botão…
  faster: 0.93,    // …cada um dá um pouco menos…
  min: 0.62,       // …até aqui
  gap: 0.22,       // entre um botão e o próximo
  heat: 8,         // acertos para o ferro ficar no ponto
  cool: 3,         // erros que apagam o fogo (tenta de novo)
  mult: 1.1,       // o prêmio: +10% de dano físico (corpo a corpo) nas Minas
};
// os botões: os da luta, que existem no teclado, no controle e no toque
export const FORJA_ACTIONS = ['jump', 'physical', 'ranged', 'block'];

// as regras sem tela (tests/forja.test.js): qual botão, quanto tempo falta, quanto esquentou.
// COOP (dono, 2026-12-21: "alguns desafios não estão multiplayer"): com dois jogadores cada botão é de UM deles
// (`who`, sorteado, no máximo 2 seguidos do mesmo) — um no fole, o outro no martelo. Só o aperto do dono do botão
// conta; o outro pode apertar à vontade sem errar. PROPOSTA.
export class ForgeRules {
  constructor(rand = Math.random, players = 1) {
    this.rand = rand;
    this.players = Math.max(1, players);
    this.who = 0;
    this.run = 0;
    this.hits = 0;
    this.misses = 0;
    this.limit = FORJA.time;
    this.want = null;
    this.next();
  }

  next() {
    const pool = FORJA_ACTIONS.filter((a) => a !== this.want); // nunca o mesmo duas vezes seguidas
    this.want = pool[Math.floor(this.rand() * pool.length)];
    if (this.players > 1) {
      const prev = this.who;
      this.who = this.run >= 2 ? (prev + 1) % this.players : Math.floor(this.rand() * this.players);
      this.run = this.who === prev ? this.run + 1 : 1;
    }
    this.left = this.limit;
  }

  // pressed: os botões que o dono do botão da vez (this.who) apertou neste quadro. Devolve 'hit', 'miss' ou null
  step(dt, pressed = {}) {
    if (this.result) return null;
    const any = FORJA_ACTIONS.filter((a) => pressed[a]);
    this.left -= dt;
    let r = null;
    if (any.length) r = any.length === 1 && any[0] === this.want ? 'hit' : 'miss';
    else if (this.left <= 0) r = 'miss';
    if (!r) return null;
    if (r === 'hit') this.hits++;
    else this.misses++;
    this.limit = Math.max(FORJA.min, this.limit * FORJA.faster);
    if (this.hits >= FORJA.heat) this.result = 'win';
    else if (this.misses >= FORJA.cool) this.result = 'lose';
    else this.next();
    return r;
  }
}
