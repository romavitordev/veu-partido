// OS INVOCADOS DE QUEM JOGA DIVIDEM OS ALVOS no Outro Lado (dono: "poderiam se separar para ir derrotando criaturas de
// forma inteligente"). Antes todo invocado corria para owner.opponent (o Devorado, muitas vezes ESCONDIDO na sala).
// Só vale no PvE (world.specialStandIn) e para quem é do jogador; no 1 contra 1 e nos bichos inimigos nada muda.
// Coop online é passo travado: nada de Math.random nem hora real aqui; empate = ordem da lista.
import * as THREE from 'three';
import { npcDamage } from './damage.js';

export const ALVOS = { trava: 1.5, troca: 3, coleira: 16, volta: 19, cerco: 3, raioCerco: 5, aliado: 12 };

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// FUNÇÃO PURA. eu/dono: {x, z}; cands: [{id, x, z, vida (0..1), chefe, ameaca (ataca o dono)}]; aliados: os ids em que os
// OUTROS invocados estão; atual: o id em que este está; preso: a trava de tempo ainda vale. Devolve o id (null = voltar).
export function escolherAlvo({ eu, dono, cands, aliados = [], atual = null, preso = false }) {
  let lista = cands.filter((c) => dist(c, dono) <= ALVOS.coleira);
  if (dist(eu, dono) > ALVOS.volta || !lista.length) return null;
  const perto = lista.filter((c) => dist(c, dono) <= ALVOS.raioCerco);
  const cercado = perto.length >= ALVOS.cerco;
  const meu = lista.find((c) => c.id === atual);
  if (cercado) lista = perto; // o dono cercado: ajuda ele
  if (preso && meu && lista.includes(meu)) return atual;
  const chefes = lista.filter((c) => c.chefe);
  const misto = chefes.length > 0 && chefes.length < lista.length;
  const noChefe = chefes.some((c) => aliados.includes(c.id));
  // com chefe e criaturas, pelo menos um no chefe (quando há mais de um invocado)
  if (misto && !cercado && !noChefe && aliados.length) lista = chefes;
  const nota = (c) => {
    const d = dist(c, dono);
    return -dist(eu, c) + 4 * (1 - c.vida) + (c.vida < 0.3 ? 3 : 0) + (c.ameaca ? 4 : 0) + Math.max(0, 4 - d / 2)
      - ALVOS.aliado * aliados.filter((a) => a === c.id).length - (misto && c.chefe && noChefe ? ALVOS.aliado : 0);
  };
  let melhor = null, top = -Infinity;
  for (const c of lista) {
    const n = nota(c) + (c.id === atual ? ALVOS.troca : 0);
    if (n > top) { top = n; melhor = c; }
  }
  return melhor.id;
}

// ---------------------------------------------------------------- a ligação com o mundo
const jogadores = (w) => w.fighters.filter((f) => f !== w.fighters[1]);
export const invocadoDoJogador = (n) => !!n.world.specialStandIn && jogadores(n.world).includes(n.owner);

// as criaturas e o inimigo que dá para alcançar agora
export function inimigos(w) {
  const out = [];
  const e = w.fighters[1];
  if (e && e.visible && !e.lurking && !e.standIn && e.state !== 'ko' && e.state !== 'intro') out.push(e);
  const meus = jogadores(w);
  for (const n of w.npcs) {
    if (!n.alive || !(n.hp > 0) || !n.hitBy || n.isCloset || meus.includes(n.owner)) continue;
    if (n.state === 'die' || n.state === 'leave' || n.state === 'rise' || n.unseen) continue;
    out.push(n);
  }
  return out;
}

// uma criatura vista como alvo: os golpes dos invocados a tratam como a "presa" (isPrey: dano direto por hurt, sem agarrão)
function comoAlvo(n) {
  if (n.comoAlvo) return n.comoAlvo;
  const nada = () => {};
  return (n.comoAlvo = {
    isPrey: true, npc: n, vel: new THREE.Vector3(),
    get pos() { return n.pos; },
    get yaw() { return n.yaw || 0; },
    get radius() { return n.radius; },
    get height() { return n.height; },
    get alive() { return n.alive && n.hp > 0 && n.state !== 'die' && n.state !== 'leave'; },
    get state() { return this.alive ? 'idle' : 'ko'; },
    chestPos(o = new THREE.Vector3()) { return o.set(n.pos.x, (n.pos.y || 0) + n.height * 0.6, n.pos.z); },
    isInvulnerable: () => false, findBuff: () => null, addBuff: nada, notify: nada, stun: nada, cancelAction: nada,
    hurt(dmg, de) {
      if (!this.alive) return;
      const kind = de.isClone ? 'melee' : 'ability';
      n.hitBy(de.owner, npcDamage(de.owner, dmg, kind), { kind });
    },
  });
}

// sem ninguém ao alcance (ou longe demais): acompanha o dono, sem bater ('downed' = os golpes não saem)
function voltar(n) {
  const dono = n.owner;
  return (n.voltando ||= {
    isPrey: true, volta: true, alive: true, state: 'downed', radius: 0.8, height: 1.8, vel: new THREE.Vector3(),
    get pos() { return dono.pos; },
    chestPos: (o = new THREE.Vector3()) => o.set(dono.pos.x, dono.pos.y + 1.2, dono.pos.z),
    isInvulnerable: () => true, findBuff: () => null, notify() {}, hurt() {},
  });
}

// o alvo deste invocado neste passo (o inimigo do dono quando não é invocado de jogador no PvE)
export function alvoDoInvocado(n, dt) {
  if (!invocadoDoJogador(n)) return n.owner.opponent;
  const w = n.world, dono = n.owner;
  const todos = inimigos(w);
  // voando ou invulnerável: fora de alcance (se só sobrar quem está assim, fica nele)
  const bons = todos.filter((c) => !(c.alt > 0.9) && (c.pos.y || 0) - (n.pos.y || 0) <= 2.2 && !c.isInvulnerable?.());
  const lista = bons.length ? bons : todos;
  const cands = lista.map((c) => ({
    id: c, x: c.pos.x, z: c.pos.z,
    vida: c === w.fighters[1] ? c.health / c.maxHealth : c.hp / (c.maxHp || c.hp),
    chefe: c === w.fighters[1] || !!(c.bossBar || c.noLeave),
    ameaca: c.target === dono,
  }));
  const aliados = w.npcs.filter((o) => o !== n && o.alive && o.alvo && invocadoDoJogador(o)).map((o) => o.alvo);
  n.alvoT = (n.alvoT || 0) - dt;
  const novo = escolherAlvo({ eu: n.pos, dono: dono.pos, cands, aliados, atual: n.alvo, preso: n.alvoT > 0 });
  if (novo !== n.alvo) { n.alvo = novo; n.alvoT = ALVOS.trava; }
  if (!novo) return voltar(n);
  return novo === w.fighters[1] ? novo : comoAlvo(novo);
}
