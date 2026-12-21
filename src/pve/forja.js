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

// as regras sem tela (tests/forja.test.js): qual botão, quanto tempo falta, quanto esquentou
export class ForgeRules {
  constructor(rand = Math.random) {
    this.rand = rand;
    this.hits = 0;
    this.misses = 0;
    this.limit = FORJA.time;
    this.want = null;
    this.next();
  }

  next() {
    const pool = FORJA_ACTIONS.filter((a) => a !== this.want); // nunca o mesmo duas vezes seguidas
    this.want = pool[Math.floor(this.rand() * pool.length)];
    this.left = this.limit;
  }

  // pressed: os botões apertados neste quadro. Devolve 'hit', 'miss' ou null (ainda esperando)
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
