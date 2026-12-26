import { distXZ } from '../core/util.js';
import { COMBAT } from '../config/combat.js';
import { inBounds, blocksPointGeneric } from '../combat/positioning.js';
import { kenanCpuPrior } from '../combat/kenanPowers.js';
import { FLORESTA_CPU, florestaCpuPrior } from '../combat/florestaPowers.js';
import { miguelCpuPrior } from '../combat/miguelPowers.js';
import { CARENTE_CPU, carenteCpuPrior } from '../combat/carentePowers.js';
import { COURACAS_CPU, couracasCpuPrior } from '../combat/couracasPowers.js';
import { Episode, stateKey, choose, observePlayer, observePlayerMove, playerMoveRate, playerTendency, saveLearned, noteGame } from './learner.js';

// Adversário controlado pelo computador. Gera o mesmo tipo de entrada que um jogador
// (nada de atalhos internos) e erra de propósito conforme a dificuldade.
//
// Ele olha: distância, vida, sanidade, recargas, posição e o estado do adversário.
//  - vida baixa → joga mais na defensiva (defende/esquiva mais, mantém distância, transcende);
//  - adversário longe → ataque à distância ou aproxima com dash;
//  - adversário atacando → defende, esquiva ou tenta o perfect block;
//  - adversário caído → reposiciona/carrega (caído não toma dano);
//  - adversário defendendo → agarrão.
export const CPU_LEVELS = {
  easy: { think: [0.45, 0.8], block: 0.025, dodge: 0.02, perfect: 0, subst: 0.006, mistake: 0.3, combo: [1, 3], ability: 0.08, special: 0.12, vertical: 0, tech: 0.1, ranged: 0.35, tactics: 0, adapt: 0 },
  normal: { think: [0.25, 0.45], block: 0.06, dodge: 0.05, perfect: 0, subst: 0.015, mistake: 0.15, combo: [2, 4], ability: 0.18, special: 0.22, vertical: 0.25, tech: 0.35, ranged: 0.45, tactics: 0.2, adapt: 0.25 },
  hard: { think: [0.15, 0.3], block: 0.12, dodge: 0.09, perfect: 0.15, subst: 0.03, mistake: 0.07, combo: [3, 5], ability: 0.24, special: 0.3, vertical: 0.5, tech: 0.6, ranged: 0.5, rush: 0.35, tactics: 0.55, adapt: 0.6 },
  veryhard: { think: [0.1, 0.2], block: 0.2, dodge: 0.14, perfect: 0.35, subst: 0.05, mistake: 0.03, combo: [4, 6], ability: 0.28, special: 0.35, vertical: 0.7, tech: 0.85, ranged: 0.5, rush: 0.6, tactics: 0.8, adapt: 0.85 },
  // SUPER DIFÍCIL: a IA inteligente no máximo (reage rápido, sem erros de propósito, pune aberturas, lê o jogador) e
  // APRENDE (learner.js): escolhe entre as ações possíveis pelo que já deu certo em situações parecidas.
  superhard: { think: [0.05, 0.1], block: 0.42, dodge: 0.3, perfect: 0.75, subst: 0.12, mistake: 0, combo: [5, 7], ability: 0.32, special: 0.45, vertical: 0.9, tech: 1, ranged: 0.55, rush: 0.85, smart: true, learn: true, tactics: 1, adapt: 1, edge: { dealt: 1.15, taken: 0.85 } },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const PATTERN_WINDOW = 12;
const ACTIVE_BUFF_TYPES = {
  weaponState: ['weaponState'],
  curseWeapon: ['curse'],
  demonAxe: ['bloodBlade'],
  heavyProtection: ['heavyProtection'],
  healOverTime: ['healing'],
  agingHeal: ['healing'], // Guizo: Cicatrização
  shuffle: ['shuffle'], // Guizo: não refaz o Embaralhar com cópias em campo
  deadlySpeedTrail: ['deadlySpeed'],
  whisperZone: ['whisperZone'], // Jae: não refaz a Zona dos Sussurros enquanto está dentro de uma
  oPlano: ['oPlano'], // Samantha: um plano de cada vez
  shadowVeil: ['veil'], // Jae: não some de novo enquanto já está escondida
  // Ordo Calamitas (combat/ordoCalamitas.js): não refaz o estado que já está valendo
  helmetOff: ['helmetOff'], riskAll: ['riskAll'], shortFuse: ['shortFuse'], ordoSacrifice: ['ordoSacrifice'], duelRing: ['duel', 'grandDuel'],
};

// INTELIGÊNCIA ÚNICA (pedido de 2026-10-27: "uma IA única que saiba usar qualquer personagem contra qualquer outro"):
// não existe IA por personagem nem por confronto. A CPU LÊ OS DOIS KITS e monta o plano da luta:
//   kitProfile(def)   — o que o lutador é: ATIRADOR (tiro carregado ou arma automática de longe), PERSEGUIDOR (rápido ou
//                       com várias formas de encurtar a distância: investidas longas, botes, puxões, teleporte), velocidade
//   matchupPlan(a, b) — como ESTE kit luta contra AQUELE: a distância que quer manter, quando fugir, se deve pressionar
// Calculado uma vez por definição (e por par de definições).
const KIT_PROFILES = new WeakMap();
const CLOSER_TYPES = new Set(['dashStrike', 'vampireBite', 'tongueLash', 'blink', 'teleport', 'shadowTeleport', 'shadowStep', 'sparkTeleport', 'chainPull', 'hookPull', 'pounce']);
const isCloser = (a) => !!a && (CLOSER_TYPES.has(a.type) || (a.distance ?? 0) >= 6 || (a.step ?? 0) >= 8 || !!(a.onHit && a.onHit.pull));
export function kitProfile(def) {
  if (!def) return { zoner: false, chaser: false, keep: 2, speed: COMBAT.moveSpeed, reach: 0 };
  let p = KIT_PROFILES.get(def);
  if (p) return p;
  const r = def.ranged;
  const shot = r && (r.type === undefined || r.type === 'projectile' || r.type === 'duasMaos');
  const burst = !shot ? 0 : r.chargeShot ? r.chargeShot.maxDamage || 0 : (r.damage || 0) * (r.count || 1);
  const reach = shot ? r.aiRange ?? r.range ?? 0 : 0;
  // atirador de verdade: tiro CARREGADO (sniper) ou arma AUTOMÁTICA de longe (rajada de 3+); def.ai.style força o jeito
  const zoner = def.ai?.style ? def.ai.style === 'zoner' : shot && burst >= 55 && (!!r.chargeShot || (reach >= 30 && (r.count || 1) >= 3));
  const speed = def.stats?.moveSpeed ?? COMBAT.moveSpeed;
  // quantas formas de ENCURTAR a distância o kit tem (habilidades, o □ e o físico para a frente com avanço longo)
  const closers = (def.abilities || []).filter(isCloser).length + (isCloser(r) ? 1 : 0)
    + ((def.melee?.forward?.motion || []).some((m) => (m.fwd ?? 0) >= 5) ? 1 : 0);
  const chaser = !zoner && (speed >= 8 || closers >= 2);
  p = { zoner, chaser, closers, speed, keep: zoner ? 7.5 : 2.0, reach };
  KIT_PROFILES.set(def, p);
  return p;
}

const MATCHUPS = new WeakMap();
export function matchupPlan(me, them) {
  if (!me || !them) return { keep: 2, escapeAt: 0, pressure: false, control: false };
  let row = MATCHUPS.get(me);
  if (!row) MATCHUPS.set(me, (row = new WeakMap()));
  let plan = row.get(them);
  if (plan) return plan;
  const A = kitProfile(me);
  const B = kitProfile(them);
  const faster = B.speed > A.speed + 0.3;
  if (A.zoner) {
    // atirador: contra quem encurta a distância (ou é mais rápido) fica mais longe, foge mais cedo e usa o que trava
    const danger = B.chaser || faster;
    plan = { keep: danger ? 9 : 7.5, escapeAt: danger ? 4.5 : 3.5, pressure: false, control: danger };
  } else if (B.zoner) {
    // contra um atirador: PRESSIONA — encurta rápido, ziguezagueando para não ficar parado na mira
    plan = { keep: 1.8, escapeAt: 0, pressure: true, control: false };
  } else plan = { keep: 2.0, escapeAt: 0, pressure: false, control: false };
  row.set(them, plan);
  return plan;
}

// ATIRADOR FUGINDO PELO CENÁRIO: em vez de recuar em linha reta (e ficar encurralado na parede), testa 16 direções
// e escolhe a melhor — longe do adversário, com espaço livre à frente (nada de parede nem obstáculo em ~3 m) e, quando
// o perseguidor está perto, de preferência PASSANDO ATRÁS DE UM PILAR (o obstáculo entre os dois corta o caminho dele).
export function fleeDirection(arena, me, opp, { cover = false } = {}) {
  const dx = opp.x - me.x, dz = opp.z - me.z;
  const dl = Math.hypot(dx, dz) || 1;
  const ax = -dx / dl, az = -dz / dl; // para longe do adversário
  const P = { x: 0, y: 1, z: 0 };
  const blocked = (x, z) => { P.x = x; P.z = z; return arena.blocksPoint ? arena.blocksPoint(P, 0.45) : blocksPointGeneric(arena, P, 0.45); };
  let best = null, bestScore = -Infinity;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const ux = Math.sin(a), uz = Math.cos(a);
    const away = ux * ax + uz * az;
    if (away < -0.2) continue; // nunca na direção dele
    let score = away * 2;
    // espaço livre à frente: cada passo de 1 m sem bater vale ponto; bater cedo derruba a direção
    let free = 0;
    for (let s = 1; s <= 4; s++) {
      const x = me.x + ux * s, z = me.z + uz * s;
      if (!inBounds(arena, x, z, 0.8) || blocked(x, z)) break;
      free = s;
    }
    score += free * 0.9 - (free < 2 ? 4 : 0);
    // longe das bordas (o canto é onde o atirador morre)
    const fx = me.x + ux * 4, fz = me.z + uz * 4;
    if (!inBounds(arena, fx, fz, 3)) score -= 1.5;
    // COBERTURA: um obstáculo na linha entre o adversário e o ponto de chegada
    if (cover && free >= 2) {
      const tx = me.x + ux * 3, tz = me.z + uz * 3;
      for (let k = 1; k < 6; k++) {
        const x = opp.x + (tx - opp.x) * (k / 6), z = opp.z + (tz - opp.z) * (k / 6);
        if (inBounds(arena, x, z, 0) && blocked(x, z)) { score += 2.5; break; }
      }
    }
    if (score > bestScore) { bestScore = score; best = { x: ux, z: uz }; }
  }
  return best || { x: ax, z: az };
}

export function canSpendDodge(f, emergency = false) {
  if (!f || f.dodges <= 0 || f.cooldowns.dodge > 0) return false;
  return emergency || f.dodges > COMBAT.substitution.charges + 1;
}

export function abilityUsePrior(a, f, opp, { distance, lowHp, opening, threat, lastAbility } = {}) {
  const selfTarget = SELF_TYPES.includes(a.type);
  if (!selfTarget && (opp.state === 'downed' || opp.isInvulnerable?.())) return 0;
  if (a.hpCost && f.health - a.hpCost < f.maxHealth * 0.2) return 0;
  if (a.ai?.when === 'never') return 0; // a CPU não usa (ex.: o Luciano devolvendo o corpo ao Fernando)
  if (a.ai?.when === 'opening' && !opening) return 0;
  if (a.ritual && f.buffs?.some((b) => b.noRituals)) return 0; // Templo do Ódio: não conjura rituais
  if (a.ai?.when === 'far' && distance < (a.ai.min || 4)) return 0;
  if (a.ai?.when === 'hurt' && !lowHp && f.health >= f.maxHealth * 0.6) return 0;

  const knownBuffs = ACTIVE_BUFF_TYPES[a.type] || (a.type === 'selfBuff' ? [a.buffType] : []);
  if (knownBuffs.some((type) => type && f.findBuff(type))) return 0;
  if ((a.type === 'healOverTime' || a.type === 'agingHeal') && f.health > f.maxHealth * 0.72) return 0;
  if (a.type === 'heavyProtection' && !threat && !lowHp && f.health > f.maxHealth * 0.6) return 0;
  if (a.type === 'demonAxe' && f.health < f.maxHealth * 0.45) return 0;
  // Desvio Imperturbável (Nubi): é reação — só quando o golpe já vem (janela curta)
  if (a.type === 'calmEvade') return threat ? 1.8 : 0;
  // Aliança Falsa (Celestine): a armadilha só vale com o adversário perto e prestes a atacar (janela longa: um pouco antes)
  if (a.type === 'falseAlliance') return distance < 3.5 && (threat || opp.state === 'attack' || opp.state === 'ability') ? 2 : distance < 2.5 ? 0.25 : 0;
  // Alexia: grampeia uma vez e guarda o Choque para quem já está grampeado (dá curto)
  if (a.type === 'grampo') return opp.findBuff?.('grampeado') ? 0 : 1.5;
  if (a.type === 'choque') return distance > 4.5 ? 0 : opp.findBuff?.('grampeado') ? 1.9 : 1;
  // Queima-Roupa (Rubens): só encostado — de longe a pistola nem sai
  if (a.type === 'pointBlank') return distance < a.range + 0.3 ? 1.6 : 0;
  // Explosão (Calisto, o Obcecado): o círculo em volta dele — só com o alvo dentro do raio (vale mais na guarda: quebra)
  if (a.type === 'ritualBlast') return distance < (a.radius || 3.6) - 0.3 ? (opp.state === 'block' ? 2.2 : 1.5) : 0;
  // GAMBÁ! (Artemis): só com o bicho fora do bolso e o alvo no alcance do bote
  if (a.type === 'gambaCall') return f.companion && f.companion.mode !== 'bolso' && !f.companion.bite && distance < (a.range || 6) ? (opening ? 2.2 : 1.1) : 0;
  // BLACKOUT (Damir): contra quem defende vira FRUSTRADO (drena e atordoa) — vale mais com o alvo na guarda
  if (a.type === 'blackout' && distance > (a.range || 7)) return 0;
  if (a.type === 'blackout' && opp.state === 'block') return 2.4;
  if (a.type === 'orpheuFlight' && f.orpheuOut) return 0; // o Orpheu ainda está voando
  // KITS REFEITOS (v6.5.0): as posturas de reação só valem na hora certa
  if (a.type === 'interceptStance' || a.type === 'rehearsedFall' || a.type === 'nullWindow' || a.type === 'formation') {
    const dx = f.pos.x - opp.pos.x, dz = f.pos.z - opp.pos.z;
    const closing = ((opp.vel?.x || 0) * dx + (opp.vel?.z || 0) * dz) / (Math.hypot(dx, dz) || 1);
    // EM SEU CAMINHO (Veríssimo): o adversário vindo até ele
    if (a.type === 'interceptStance') return distance > 2.2 && distance < 9 && (closing > 4 || opp.state === 'dashing') ? 2.2 : 0;
    // ENSAIO GERAL (Arnaldo): como a Aliança Falsa — perto e prestes a bater
    if (a.type === 'rehearsedFall') return distance < 3.5 && (threat || opp.state === 'attack') ? 2 : 0;
    // ANULAR (Gaius): a habilidade do adversário já saiu
    if (a.type === 'nullWindow') return opp.state === 'ability' && distance < 10 ? 2.4 : 0;
    // FORMAÇÃO (Gaius): só contra quem está atirando de longe
    return opp.state === 'ranged' && distance > 4 ? 2.2 : 0;
  }
  // ATOR ⇄ ANIQUILADOR (Arnaldo): de perto vira Aniquilador; de longe volta a Ator (para a finta)
  if (a.type === 'arnStance') return f.findBuff('annihilator') ? (distance > 6 ? 0.5 : 0) : (distance < 3 ? 0.7 : 0);
  if (a.type === 'flankStep' && distance > 5) return 0; // Estrategista: o passo até o flanco é curto
  if (a.type === 'boaConversa') return miguelCpuPrior(a, f, { distance, threat }); // o Miguel
  if (CARENTE_CPU.has(a.type)) return carenteCpuPrior(a, f, opp, { distance, threat, opening }); // o Carente
  if (COURACAS_CPU.has(a.type)) return couracasCpuPrior(a, f, opp, { distance, threat }); // a Escarlata
  if (FLORESTA_CPU.has(a.type)) return florestaCpuPrior(a, f, { distance, threat }); // a Mariana e o trio da Floresta
  if (a.type === 'demoCharge' || a.type === 'demoDetonate' || a.type === 'demoRetreat') return kenanCpuPrior(a, f, { distance, threat }); // o Kenan: as cargas
  if (a.type === 'scannerMine' && distance > 6) return 0.2; // a mina vale onde o adversário vai pisar
  if (a.type === 'suppressFire' && (distance < 3 || distance > 15)) return 0; // Supressão: meia distância
  // POSTURA DE CONTRA como habilidade (Bran, Fergus, o iai do Joui): só com o golpe vindo e o adversário perto
  if (a.type === 'arenaCounterStance') return distance < (a.reach ?? 3) + 0.5 && (threat || opp.state === 'attack') ? 2 : distance < 3 ? 0.2 : 0;
  // LEITURA DE RITUAIS (Aghata): com cópia guardada, conjura; sem cópia, só lê depois que o adversário usou um ritual
  if (a.type === 'ritualCopy') return f.copiedRitual ? (distance < 9 ? 1.2 : 0.3) : opp.lastAbilityId && !(f.cooldowns[a.id] > 0) ? 0.5 : 0;
  if (a.type === 'latchBite') return distance < (a.range ?? 1.9) + 3 && opp.state !== 'stun' && opp.onGround ? 1.3 : 0; // o bote do Carniçal: de perto
  // SANTO BERÇO (combat/santoBercoPowers.js): cada poder só na distância em que pega — fora dela a CPU ficava aberta à toa
  if (a.type === 'skitter') return threat ? 1.6 : distance > 5 ? 0.25 : 0; // Succ: passa por dentro do golpe que vem
  if (a.type === 'succVacuum') return distance > 2.4 && distance < (a.range || 8) - 1 && !threat ? 1 : 0;
  if (a.type === 'crystalDrag') return distance < (a.range || 1.5) + 1.6 ? (opp.state === 'block' ? 2 : 1.2) : 0;
  if (a.type === 'memoryStone') return f.memoryStone ? 0 : distance < 7 ? 0.9 : 0.4; // a Marca de lápide: uma por vez
  if (a.type === 'alienFlight') return threat && distance < 4 ? 1.8 : distance < (a.range || 9) ? 0.7 : 0;
  if (a.type === 'nightBell') return opp.findBuff?.('noite') || distance > (a.range || 7) - 1 ? 0 : 1;
  if (a.type === 'greenDose') return opp.findBuff?.('tonto') || distance < 2 || distance > (a.range || 12) ? 0 : 1;
  // CÓDIGO (Celestine): troca os botões do adversário — de meia distância, para emendar a traição logo depois
  if (a.type === 'codeWhisper') return opp.findBuff?.('codigo') || distance > (a.range || 10) - 1 ? 0 : distance < 5 ? 1.4 : 0.6;
  // FALA IMPONENTE (Balu): a zona nasce em volta dele — só com o adversário perto (dentro do círculo)
  if (a.type === 'imposingSpeech') return f.findBuff('falaImponente') ? 0 : distance < (a.radius ?? 4.5) - 1 ? 1.5 : 0;
  // REVÓLVER .38 (Kemi): tiro a tiro, de perto/meia distância e só com bala no tambor
  if (a.type === 'revolverDrum') return f.drum && (f.drum.reload > 0 || f.drum.ammo <= 0) ? 0 : distance < 3 ? 1.4 : distance < 12 ? 0.7 : 0;
  // PERITA (Kemi): marca de longe, quando a sniper vai sair logo
  if (a.type === 'peritaMark') return opp.findBuff?.('weakPoint') ? 0 : distance > 5 ? 1.3 : 0.15;
  // A GLÓRIA ERA VICIANTE (Dalmo): gasta a PLATEIA — espera encher bem e o adversário perto
  if (a.type === 'arenaGlory') return f.findBuff('gloria') || (f.crowd || 0) < 50 ? 0 : distance < 4 ? ((f.crowd || 0) >= 90 ? 2.4 : 0.8) : 0.15;

  let prior = a.id === lastAbility ? 0.3 : 0.65;
  if (opening && !selfTarget) prior *= 2.5;
  if (opp.state === 'block' && a.guardCrush) prior *= 2;
  if (threat && ['heavyProtection', 'selfBuff'].includes(a.type)) prior *= 2;
  if (lowHp && (a.type === 'healOverTime' || a.type === 'agingHeal')) prior *= 3;
  if (threat && a.type === 'shuffle') prior *= 2; // Embaralhar: as cópias seguram o golpe que vem
  if (lowHp && a.ai?.when === 'hurt') prior *= 1.5;
  // ATIRADOR encostado (kitProfile): o que PARALISA/ATORDOA à frente (a Dystopia do Arthur) abre espaço para fugir e atirar
  const plan = matchupPlan(f.def, opp.def);
  if (kitProfile(f.def).zoner && distance < plan.escapeAt + 0.5 && !selfTarget && (a.stun || a.type === 'bloodParalysis')) prior *= plan.control ? 4.5 : 3;
  // SEDE INCONTROLÁVEL (O Verdadeiro Raziel): devora quem está morrendo — só quando o alvo está no alcance do bote
  if (a.thirst && opp.health < opp.maxHealth * a.thirst.below && distance < (a.range || 2) + a.thirst.reach + 1.5) prior *= 3;
  if (distance < 2 && a.range > 4 && !selfTarget) prior *= 0.55;
  return prior;
}

function projectileApproach(p, f) {
  const dx = f.pos.x - p.pos.x;
  const dz = f.pos.z - p.pos.z;
  const along = dx * p.dir.x + dz * p.dir.z;
  const side = Math.abs(dx * p.dir.z - dz * p.dir.x);
  const radius = (p.ability?.radius || 0.5) + (f.radius || 0.5) + 0.35;
  return along >= -1 && along <= 8 && side <= radius ? along : Infinity;
}

export class OpponentPatternMemory {
  constructor() {
    this.events = new Map();
    this.lastState = null;
    this.lastStateTime = 0;
    this.lastStrike = null;
    this.lastAbilityUse = {};
    this.activeMove = null;
  }

  observe(opp, now) {
    let move = null;
    const strike = opp.state === 'attack' && opp.combo && opp.combo.strike;
    const startedStrike = strike && (
      this.lastState !== 'attack' ||
      strike !== this.lastStrike ||
      opp.stateTime + 0.05 < this.lastStateTime
    );
    if (startedStrike) move = `melee:${opp.def.id}:${strike.name || 'physical'}`;

    let abilityMove = null;
    if (opp.state === 'ability' && opp.lastAbilityUse) {
      let latestId = null;
      let latestTime = -Infinity;
      for (const [id, time] of Object.entries(opp.lastAbilityUse)) {
        if (time > latestTime) { latestId = id; latestTime = time; }
        if (time > (this.lastAbilityUse[id] ?? -Infinity)) move = `ability:${opp.def.id}:${id}`;
      }
      if (latestId) abilityMove = `ability:${opp.def.id}:${latestId}`;
    }
    if (!move && opp.state === 'ranged' && this.lastState !== 'ranged') {
      move = `ranged:${opp.def.id}:${opp.def.ranged?.type || 'main'}`;
    }
    if (!move && opp.state === 'specialStart' && this.lastState !== 'specialStart') {
      move = `special:${opp.def.id}:${opp.def.special?.type || 'main'}`;
    }

    this.activeMove = strike
      ? `melee:${opp.def.id}:${strike.name || 'physical'}`
      : abilityMove
        ? abilityMove
        : opp.state === 'ranged'
          ? `ranged:${opp.def.id}:${opp.def.ranged?.type || 'main'}`
          : ['specialStart', 'special'].includes(opp.state)
            ? `special:${opp.def.id}:${opp.def.special?.type || 'main'}`
            : null;

    if (move) {
      const events = (this.events.get(move) || []).filter((time) => now - time <= PATTERN_WINDOW);
      events.push(now);
      this.events.set(move, events);
    }
    this.lastState = opp.state;
    this.lastStateTime = opp.stateTime;
    this.lastStrike = strike;
    this.lastAbilityUse = { ...(opp.lastAbilityUse || {}) };
    return move;
  }

  count(move, now) {
    if (!move) return 0;
    const events = (this.events.get(move) || []).filter((time) => now - time <= PATTERN_WINDOW);
    this.events.set(move, events);
    return events.length;
  }
}

// especial que mata quem usa (Erin, Em Nome do Caos): só vale se a explosão provavelmente derrubar o adversário
function sacrificeOk(f, opp) {
  const sp = f.def.special;
  return !sp || sp.type !== 'kamikaze' || opp.health <= sp.damage * 0.8;
}

// habilidades por comando (△ + ○/□/L2, R2 + △/× e □ + direção do Anfitrião); △ + × fica com a aproximação
const isModAbility = (a) => a.input.startsWith('block+') || a.input.startsWith('ranged+') || (a.input.startsWith('carga+') && a.input !== 'carga+jump');
// tipos que não precisam do adversário perto (buffs, invocações, regras do jogo...)
const SELF_TYPES = ['memoryStone', 'partnerSwap', 'weaponState', 'blink', 'mistCloud', 'healOverTime', 'hatredTemple', 'shadowClones', 'heavyProtection', 'noiseScreen', 'selfBuff', 'gameRule',
  'chaosRule', 'hostTime', 'hostAudience', 'hostButton', 'orphanGame', 'hostClones', 'whisperZone', 'shadowVeil', 'shuffle', 'deadlySpeedTrail', 'agingHeal', 'calmEvade', 'falseAlliance',
  'ordoSacrifice', 'helmetOff', 'riskAll', 'shortFuse', 'oPlano'];

export class CpuController {
  constructor({ level = 'normal' } = {}) {
    this.fighter = null;
    this.queue = [];
    this.think = 0;
    this.strafe = 1;
    this.holdCharge = 0;
    this.aimHold = 0;
    this.L = CPU_LEVELS[level] || CPU_LEVELS.normal;
    this.episode = null; // aprendizado (Super Difícil)
    this.opponentPatterns = new OpponentPatternMemory();
  }

  attach(fighter) {
    this.fighter = fighter;
    if (this.L.learn && fighter) this.episode = new Episode(fighter.def.id);
    if (fighter) fighter.cpuEdge = this.L.edge || null; // Super Difícil: +15% de dano, −15% de dano recebido
  }

  tap(action, extra = {}, raw) {
    this.queue.push({ t: 0.06, held: { [action]: true, ...extra }, raw }, { t: 0.05, held: {}, raw });
  }

  // aperta o comando de uma habilidade; □ + direção vira a direção em relação ao adversário
  pressAbility(a, toOpp, side) {
    // ocupado (no meio de um golpe): guarda para o primeiro quadro livre
    if (this.fighter && !this.fighter.canAct()) { this.pendingAbility = { a, ttl: 1.6 }; return; } // apanhando o combo inteiro: 0,9 s perdia quase todas
    this.pressAbilityNow(a, toOpp, side);
  }

  pressAbilityNow(a, toOpp, side) {
    const [modKey, btn] = a.input.split('+'); // 'carga' (△), 'block' (R2) ou 'ranged' (□ + direção)
    if (modKey === 'block') this.queue.push({ t: 0.05, held: { block: true } }, { t: 0.06, held: { block: true, [btn]: true } }, { t: 0.05, held: {} });
    else if (modKey === 'ranged') {
      const move = btn === 'forward' ? toOpp : btn === 'back' ? { x: -toOpp.x, z: -toOpp.z } : side;
      this.queue.push({ t: 0.05, held: {}, move }, { t: 0.06, held: { ranged: true }, move }, { t: 0.05, held: {} });
    } else this.queue.push({ t: 0.05, held: { carga: true, [btn]: true } }, { t: 0.05, held: {} });
  }

  // sequência de golpes; às vezes termina com ↑ (lançador + aéreo) ou ↓ (derruba)
  combo() {
    const L = this.L;
    const n = Math.round(rnd(L.combo[0], L.combo[1]));
    for (let i = 0; i < n; i++) this.tap('physical');
    // estilo Storm: rush △+× antes do finalizador e mais uma sequência (às vezes duas)
    if (L.rush && Math.random() < L.rush) {
      const loops = Math.random() < 0.4 ? 2 : 1;
      for (let k = 0; k < loops; k++) {
        this.queue.push({ t: 0.06, held: { carga: true, jump: true } }, { t: 0.18, held: {} });
        for (let i = 0; i < 3; i++) this.tap('physical');
      }
    }
    if (Math.random() < L.vertical) {
      if (Math.random() < 0.6) {
        this.tap('physical', {}, [0, 1]); // ↑ + ○
        this.queue.push({ t: 0.25, held: {} });
        for (let i = 0; i < 4; i++) { this.tap('physical'); this.queue.push({ t: 0.12, held: {} }); }
      } else {
        this.tap('physical', {}, [0, -1]); // ↓ + ○
      }
    }
  }

  // anda em linha reta até (x, z) pela base de movimento do lutador
  steerTo(out, f, x, z) {
    const dx = x - f.pos.x;
    const dz = z - f.pos.z;
    const l = Math.hypot(dx, dz) || 1;
    const b = f.moveBasis();
    out.moveX = (dx / l) * b.right.x + (dz / l) * b.right.z;
    out.moveY = (dx / l) * b.forward.x + (dz / l) * b.forward.z;
  }

  useFieldProp(out, f, opp, FP) {
    const d = distXZ(f.pos, opp.pos);
    if (f.carryingProp) {
      this.queue.length = 0;
      const range = f.carryingProp.K.proj.range * 0.85;
      if (d > range) { this.steerTo(out, f, opp.pos.x, opp.pos.z); return true; }
      this.propTap = !this.propTap;
      if (this.propTap) out.held.physical = true;
      return true;
    }
    if (d < 9 || !f.onGround || !f.canAct() || opp.state === 'ko') { this.propGoal = null; return false; }
    // o objetivo fica até alguém pegar (não troca de ideia a cada quadro)
    let it = this.propGoal && this.propGoal.state === 'rest' ? this.propGoal : null;
    if (!it) {
      it = FP.nearest(f, 12);
      this.propGoal = it;
    }
    if (!it) return false;
    this.queue.length = 0;
    const dp = Math.hypot(it.home.x - f.pos.x, it.home.z - f.pos.z);
    if (dp > 1.2) { this.steerTo(out, f, it.home.x, it.home.z); return true; }
    out.held.block = true;
    this.propTap = !this.propTap;
    if (this.propTap) out.held.physical = true;
    return true;
  }

  // REGRA DO JOGO (Anfitrião) em vigor: a CPU respeita a regra anunciada (não pula / não defende / não dá dash; parada
  // proibida → anda de lado). O nível mais fácil esquece a regra às vezes.
  produce(dt) {
    const out = this.steerAround(this.produceRaw(dt), dt);
    const f = this.fighter;
    const rule = f && f.world && f.world.activeRule;
    if (rule !== this.lastRule) { this.lastRule = rule; this.ruleForgot = rule && this.L.block < 0.2 && Math.random() < 0.3; }
    if (!rule || this.ruleForgot) return out;
    if (rule === 'jump') out.held.jump = false;
    if (rule === 'block') out.held.block = false;
    if (rule === 'dash' && out.held.carga) out.held.jump = false;
    if ((rule === 'still' || rule === 'move') && !out.moveX && !out.moveY) out.moveX = Math.sin(f.world.time * 1.3 || 0) > 0 ? 0.8 : -0.8;
    if (rule === 'attack') { out.held.physical = false; out.held.ranged = false; }
    if (rule === 'turn' && (out.moveX || out.moveY)) {
      // vira a cada pouco mais de 1 s (gira o vetor 90° nos tempos ímpares)
      if (Math.floor((f.world.time || 0) / 1.2) % 2) { const x = out.moveX; out.moveX = -out.moveY; out.moveY = x; }
    }
    if (rule === 'approach') {
      const opp = f.world.opponentOf(f);
      if (opp && distXZ(f.pos, opp.pos) > 5) {
        const b = f.moveBasis();
        const dx = opp.pos.x - f.pos.x;
        const dz = opp.pos.z - f.pos.z;
        const l = Math.hypot(dx, dz) || 1;
        out.moveX = (dx / l) * b.right.x + (dz / l) * b.right.z;
        out.moveY = (dx / l) * b.forward.x + (dz / l) * b.forward.z;
      }
    }
    return out;
  }

  // CONTORNAR O QUE ESTÁ NO CAMINHO (dono, 2026-11-18: "os cpu x cpu ficam presos na fogueira, eles deveriam identificar
  // se tem algo no caminho deles impedindo de atacar o adversario"): a direção que a CPU quer andar é testada a 0,7, 1,4
  // e 2,1 m; se bate num obstáculo (a fogueira de Treb Ciach, pilares, caixas), gira a direção para o lado livre mais
  // próximo (de 25° em 25°, até 150°) e mantém esse lado por ~0,8 s para não tremer. Se, querendo andar, ficou parada
  // ~0,4 s (empacada numa quina), troca o lado do desvio.
  steerAround(out, dt) {
    const f = this.fighter;
    const arena = f && f.world && f.world.arena;
    const len = Math.hypot(out.moveX || 0, out.moveY || 0);
    // só o ANDAR: com botão apertado a direção escolhe o golpe (Direção + ○), e colado no adversário não há o que contornar
    const opp = arena && f.world.opponentOf(f);
    const pressing = Object.values(out.held || {}).some(Boolean);
    const close = opp && Math.hypot(opp.pos.x - f.pos.x, opp.pos.z - f.pos.z) < 1.6;
    if (!arena || len < 0.2 || f.state === 'ko' || pressing || close) { this.detour = null; this.stuckT = 0; this.lastPos = null; return out; }
    const now = f.world.time || 0;
    const b = f.moveBasis();
    const wx = (out.moveX * b.right.x + out.moveY * b.forward.x) / len;
    const wz = (out.moveX * b.right.z + out.moveY * b.forward.z) / len;
    const P = this.probeP || (this.probeP = { x: 0, y: 1, z: 0 });
    const rad = (f.radius || 0.45) * 0.9;
    const clear = (x, z) => {
      for (const s of [0.7, 1.4, 2.1]) {
        P.x = f.pos.x + x * s; P.z = f.pos.z + z * s;
        if (!inBounds(arena, P.x, P.z, 0)) return s > 0.7; // a borda da arena não é obstáculo a contornar
        if (arena.blocksPoint ? arena.blocksPoint(P, rad) : blocksPointGeneric(arena, P, rad)) return false;
      }
      return true;
    };
    const rot = (a) => [wx * Math.cos(a) - wz * Math.sin(a), wx * Math.sin(a) + wz * Math.cos(a)];
    // empacada: quer andar e não sai do lugar
    const last = this.lastPos;
    if (last) {
      const moved = Math.hypot(f.pos.x - last.x, f.pos.z - last.z);
      this.stuckT = f.state === 'idle' && moved < 0.6 * dt ? (this.stuckT || 0) + dt : 0; // só parada de pé, livre
    }
    this.lastPos = { x: f.pos.x, z: f.pos.z };
    const stuck = this.stuckT > 0.4;
    if (!stuck && clear(wx, wz)) {
      if (this.detour && now > this.detour.until) this.detour = null;
      if (!this.detour) return out;
    }
    if (stuck) { this.stuckT = 0; this.detour = { sign: this.detour ? -this.detour.sign : 1, until: now + 0.8 }; }
    let pick = null;
    const tryAngles = (sign) => {
      for (let k = 1; k <= 6; k++) { const d = rot(sign * k * 0.436); if (clear(d[0], d[1])) return { d, k }; }
      return null;
    };
    if (this.detour && now <= this.detour.until) {
      const r = tryAngles(this.detour.sign);
      if (r) pick = r.d;
    }
    if (!pick) {
      const L = tryAngles(1), R = tryAngles(-1);
      const sign = L && (!R || L.k <= R.k) ? 1 : R ? -1 : 0;
      if (!sign) return out;
      pick = (sign === 1 ? L : R).d;
      this.detour = { sign, until: now + 0.8 };
    }
    out.moveX = (pick[0] * b.right.x + pick[1] * b.right.z) * len;
    out.moveY = (pick[0] * b.forward.x + pick[1] * b.forward.z) * len;
    return out;
  }

  produceRaw(dt) {
    const out = { moveX: 0, moveY: 0, held: {} };
    const f = this.fighter;
    if (!f || !f.world) return out;
    const w = f.world;
    const opp = w.opponentOf(f);
    if (!opp) return out;
    const L = this.L;
    const k = Math.min(2, dt * 60); // probabilidades "por quadro" independentes do fps
    const observedMove = this.opponentPatterns.observe(opp, w.time);
    if (observedMove && opp.input && !opp.input.cpu) observePlayerMove(observedMove);
    if (this.episode) this.learnTick(f, opp, w);

    // BOTÃO DO ANFITRIÃO (pedido de 2026-10-27: a CPU tem que QUERER apertar primeiro): na corrida a CPU larga tudo,
    // corre reto até o botão e, no raio dele, martela o ○ (a reação depende um pouco da dificuldade, mas sempre tenta)
    const race = w.hostButtonGame;
    if (race && race.at && race.controls(f)) {
      this.queue.length = 0;
      this.holdCharge = 0;
      if (race.phase !== 'running') { this.racePress = null; return out; }
      const dx = race.at.x - f.pos.x;
      const dz = race.at.z - f.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist > 0.5) {
        const b = f.moveBasis();
        const mx = dx / dist;
        const mz = dz / dist;
        out.moveX = mx * b.right.x + mz * b.right.z;
        out.moveY = mx * b.forward.x + mz * b.forward.z;
      }
      if (dist <= 1.3) {
        if (this.racePress === null || this.racePress === undefined) this.racePress = L.think[0] * 0.5; // tempo de reação
        this.racePress -= dt;
        if (this.racePress <= 0) { this.raceTap = !this.raceTap; if (this.raceTap) out.held.physical = true; }
      } else this.racePress = null;
      return out;
    }
    // OBJETOS DO MAPA (Santo Berço — Campo, arena/fieldProps.js): longe do adversário, a CPU vai até o barril/caixote/
    // pedra mais perto, pega (DEFESA + ○) e arremessa (○) quando o adversário entra no alcance
    if (w.fieldProps && this.useFieldProp(out, f, opp, w.fieldProps)) return out;

    if (this.queue.length) {
      const q = this.queue[0];
      q.t -= dt;
      Object.assign(out.held, q.held);
      if (q.raw) {
        out.moveX = q.raw[0];
        out.moveY = q.raw[1];
      } else if (q.move) {
        const b = f.moveBasis();
        out.moveX = q.move.x * b.right.x + q.move.z * b.right.z;
        out.moveY = q.move.x * b.forward.x + q.move.z * b.forward.z;
      }
      if (q.t <= 0) this.queue.shift();
      return out;
    }
    if (f.state === 'ko' || f.state === 'intro' || opp.state === 'ko') return out;

    // habilidade escolhida no meio de um golpe: o jogo ignora △/R2 + botão enquanto o lutador não está livre, então a
    // escolha fica guardada e sai no primeiro quadro livre (antes, quase todas se perdiam no meio dos combos)
    if (this.pendingAbility) {
      const pend = this.pendingAbility;
      pend.ttl -= dt;
      if (pend.ttl <= 0 || f.cooldowns[pend.a.id] > 0) this.pendingAbility = null;
      else if (f.canAct()) {
        this.pendingAbility = null;
        const dd = distXZ(f.pos, opp.pos);
        const tx = (opp.pos.x - f.pos.x) / (dd || 1);
        const tz = (opp.pos.z - f.pos.z) / (dd || 1);
        this.pressAbilityNow(pend.a, { x: tx, z: tz }, { x: -tz * this.strafe, z: tx * this.strafe });
        return out;
      }
    }

    // Pacto do Diabo: decide uma vez — com pouca vida aceita mais (o presente cura e enche a sanidade)
    if (f.pactOffer) {
      if (!f.pactOffer.cpuDecided) {
        f.pactOffer.cpuDecided = true;
        const accept = Math.random() < 0.25 + 0.55 * (1 - f.health / f.maxHealth);
        this.queue.push({ t: 0.3 + Math.random() * 0.6, held: {} }, { t: 0.08, held: accept ? { physical: true } : { block: true } }, { t: 0.05, held: {} });
      }
      return out;
    }

    // ---- escapes
    // Substituição: guarda uma carga de esquiva, mas num combo que já vai longe (4+ acertos) gasta a última também
    const longCombo = (f.comboHits || 0) >= 4;
    if (f.state === 'hitstun' && (f.dodges > 1 || (longCombo && f.dodges > 0)) && f.cooldowns.substitution <= 0 && Math.random() < L.subst * k * (longCombo ? 2.5 : 1)) {
      this.tap('dodge');
      return out;
    }
    if (f.state === 'grabbed' && Math.random() < 0.15 * k * (L.tech + 0.2)) {
      this.queue.push({ t: 0.05, held: { block: true, physical: true } }, { t: 0.05, held: {} });
      return out;
    }
    if (f.state === 'downed' && f.stateTime > 0.15 && f.stateTime < 0.5 && !this.techTried) {
      this.techTried = true;
      if (Math.random() < L.tech) {
        this.tap('jump');
        return out;
      }
    }
    if (f.state !== 'downed') this.techTried = false;

    // raios e jatos seguráveis (Tempestade Caótica do ???, o lança-chamas do Tristan): a CPU segura até o limite
    if (f.holdChannel) {
      if (f.state === 'ranged') out.held.ranged = true;
      if (f.state === 'ability') { out.held.ranged = true; out.held.carga = true; }
      if (f.state === 'ranged' || f.state === 'ability') return out;
    }
    // Arthur: segurando □ para o tiro carregado (mais tempo de mira = mais dano)
    if (this.aimHold > 0) {
      this.aimHold -= dt;
      if (f.state === 'ranged') out.held.ranged = true;
      return out;
    }

    const d = distXZ(f.pos, opp.pos);
    const toOpp = { x: opp.pos.x - f.pos.x, z: opp.pos.z - f.pos.z };
    const len = Math.hypot(toOpp.x, toOpp.z) || 1;
    toOpp.x /= len;
    toOpp.z /= len;
    const side = { x: -toOpp.z * this.strafe, z: toOpp.x * this.strafe };
    const lowHp = f.health < f.maxHealth * 0.3;
    const defensive = lowHp ? 1.8 : 1;

    // Jae no "Shhh..." (quase invisível) ou a CPU SURDA (Zona das Sombras): perde o rastro dela — anda devagar de lado e
    // às vezes se defende no escuro, até ela atacar ou chegar muito perto
    if (((opp.findBuff && opp.findBuff('veil')) || (f.findBuff && f.findBuff('deaf'))) && d > 2.2 && (f.state === 'idle' || f.state === 'charging')) {
      if (Math.random() < 0.025 * k) {
        this.queue.push({ t: 0.4, held: { block: true } }, { t: 0.04, held: {} });
        return out;
      }
      const b = f.moveBasis();
      out.moveX = 0.35 * (side.x * b.right.x + side.z * b.right.z);
      out.moveY = 0.35 * (side.x * b.forward.x + side.z * b.forward.z);
      return out;
    }

    // adversário preparando o especial: um tiro pode interromper (quanto mais difícil, mais a CPU tenta)
    if (opp.state === 'specialStart' && !this.triedInterrupt && (f.state === 'idle' || f.state === 'charging')) {
      this.triedInterrupt = true;
      if (f.cooldowns.ranged <= 0 && f.getRangedAbility() && f.getRangedAbility().type !== 'counter' && Math.random() < 1 - this.L.mistake * 2.5) { this.tap('ranged'); return out; }
    }
    if (opp.state !== 'specialStart') this.triedInterrupt = false;
    // granada de luz da Supernova (Erin) caindo perto: sai de baixo esquivando, ou cobre os olhos defendendo
    const lob = opp.threatLob;
    if (lob && lob !== this.readLob && lob.dur - lob.t <= 0.3 && Math.hypot(f.pos.x - lob.target.x, f.pos.z - lob.target.z) < 3 && f.onGround && (f.state === 'idle' || f.state === 'charging' || f.state === 'block')) {
      this.readLob = lob;
      if (Math.random() < Math.min(0.92, (L.block + L.dodge) * 2)) {
        if (canSpendDodge(f)) this.queue.push({ t: 0.06, held: { dodge: true }, move: side }, { t: 0.05, held: {} });
        else this.queue.push({ t: 0.6, held: { block: true } }, { t: 0.04, held: {} });
        return out;
      }
    }
    // especial avisado (sigilo no chão / mira): perto do fim do aviso, esquiva para o lado ou defende
    const tg = opp.pendingSpecial && opp.pendingSpecial.tg;
    if (tg && tg !== this.readTelegraph && tg.cfg.time - tg.t <= 0.35 && f.onGround && (f.state === 'idle' || f.state === 'charging' || f.state === 'block')) {
      this.readTelegraph = tg;
      if (Math.random() < Math.min(0.92, (L.block + L.dodge) * 2)) {
        if (canSpendDodge(f)) this.queue.push({ t: 0.06, held: { dodge: true }, move: side }, { t: 0.05, held: {} });
        else this.queue.push({ t: 0.6, held: { block: true } }, { t: 0.04, held: {} });
        return out;
      }
    }

    if (this.holdCharge > 0) {
      this.holdCharge -= dt;
      out.held.carga = true;
      // vida baixa (ou indo para a Transformação): carrega andando para longe
      if (lowHp || f.canTransform()) {
        const b = f.moveBasis();
        out.moveX = -toOpp.x * b.right.x + -toOpp.z * b.right.z;
        out.moveY = -toOpp.x * b.forward.x + -toOpp.z * b.forward.z;
      }
      return out;
    }

    // ---- níveis táticos: punem aberturas e saem do caminho dos projéteis
    if ((L.smart || L.tactics >= 0.45) && (f.state === 'idle' || f.state === 'charging') && f.onGround) {
      const punishChance = L.smart ? 0.55 : Math.max(0, L.tactics - 0.35) * 0.55;
      if (d < 2.4 && this.aiOk({ ai: { when: 'opening' } }, d, opp, lowHp) && opp.state !== 'block' && Math.random() < punishChance * k) {
        this.combo();
        return out;
      }
      const shot = w.projectiles.list.find((p) => p.owner === opp && projectileApproach(p, f) < 4.5);
      const evadeChance = L.smart ? 0.45 : L.tactics * 0.3;
      if (shot && canSpendDodge(f, projectileApproach(shot, f) < 1.5) && Math.random() < evadeChance * k) {
        this.queue.push({ t: 0.06, held: { dodge: true }, move: side }, { t: 0.05, held: {} });
        return out;
      }
    }

    // ---- reações defensivas
    if ((f.state === 'idle' || f.state === 'charging') && f.onGround) {
      const incoming = w.projectiles.list
        .filter((p) => p.owner === opp)
        .map((p) => projectileApproach(p, f))
        .filter((approach) => approach < 4.5)
        .sort((a, b) => a - b)[0];
      if (incoming !== undefined && canSpendDodge(f, incoming < 1.5) && Math.random() < L.dodge * defensive * k) {
        this.queue.push({ t: 0.06, held: { dodge: true }, move: side }, { t: 0.05, held: {} });
        return out;
      }
      const threat = (opp.state === 'attack' || opp.state === 'dashing') && d < 3;
      // Super Difícil: quem costuma atacar perto faz a CPU defender mais (perfil aprendido dos jogadores)
      const activeMove = this.opponentPatterns.activeMove;
      const repeated = this.opponentPatterns.count(activeMove, w.time);
      const adapt = Math.min(0.75, Math.max((repeated - 1) * 0.18, playerMoveRate(activeMove) * 1.5)) * L.adapt;
      const read = (L.smart ? 0.6 + playerTendency(d, 'atk') * 1.6 : 1) + adapt;
      if (threat) {
        // "PODE VIR!" (Dalmo / Colosso): o golpe vem chegando — se planta para segurar e devolver
        const ctr = f.def.ranged;
        if (ctr && ctr.type === 'counter' && f.cooldowns.ranged <= 0 && Math.random() < Math.min(0.85, (L.block + L.perfect + 0.05) * 2.2 * read * k)) {
          this.tap('ranged');
          return out;
        }
        // perfect block: aperta a defesa bem perto do impacto
        const nearImpact = opp.state === 'attack' && opp.combo && opp.combo.windows && opp.stateTime > opp.combo.windows[0][0] - 0.08 && opp.stateTime < opp.combo.windows[0][0];
        if (nearImpact && Math.random() < Math.min(0.9, L.perfect * read)) {
          this.queue.push({ t: 0.3, held: { block: true } }, { t: 0.04, held: {} });
          return out;
        }
        if (Math.random() < L.block * defensive * read * k) {
          this.queue.push({ t: rnd(0.35, 0.7), held: { block: true } }, { t: 0.04, held: {} });
          return out;
        }
        if (canSpendDodge(f) && Math.random() < L.dodge * 0.6 * defensive * k) {
          this.queue.push({ t: 0.06, held: { dodge: true }, move: side }, { t: 0.05, held: {} });
          return out;
        }
      }
    }

    // ATIRADOR LENDO A INVESTIDA: o perseguidor vem fechando rápido (dash, bote, carga — a distância cai mais de 7 m/s)
    // → esquiva para o LADO no tempo certo (para trás ele alcança: é mais rápido), e o bote passa reto
    const gap = this.lastOpp ? w.time - this.lastOpp.t : 0;
    const closing = gap > 0 && gap < 0.1 ? (this.lastOpp.d - d) / gap : 0; // (lido quadro a quadro: sem saltos entre decisões)
    this.lastOpp = { d, t: w.time };
    const planZ = matchupPlan(f.def, opp.def);
    if (planZ.escapeAt > 0 && closing > 7 && d < 5.5 && d > 1.2 && (f.state === 'idle' || f.state === 'charging' || f.state === 'block') && f.onGround
      && w.time > (this.readRushAt || 0) && canSpendDodge(f, true)) {
      this.readRushAt = w.time + 0.8;
      if (Math.random() < (0.45 + L.tactics * 0.45) * k) {
        this.queue.push({ t: 0.06, held: { dodge: true }, move: side }, { t: 0.05, held: {} });
        return out;
      }
    }

    // ATIRADOR ALCANÇADO: o perseguidor já está colado (mais rápido, a fuga não adianta) — abre ESPAÇO com o golpe que
    // empurra: o de trás se o outro está atacando (tem invencibilidade no começo), senão o de frente; depois foge e atira
    const M = f.def.melee || {};
    if (planZ.control && d < 2.2 && (f.state === 'idle' || f.state === 'charging' || f.state === 'block') && f.onGround
      && opp.state !== 'downed' && opp.state !== 'ko' && w.time > (this.shoveAt || 0) && Math.random() < (0.5 + L.tactics * 0.4) * k) {
      const attacking = opp.state === 'attack' || opp.state === 'ability';
      const pick = attacking && M.back && (M.back.iframes || M.back.counter) ? 'back' : M.forward && (M.forward.knockback ?? 0) >= 2.5 ? 'forward' : M.side && (M.side.knockback ?? 0) >= 2.5 ? 'side' : null;
      if (pick) {
        this.shoveAt = w.time + 1.2;
        const mv = pick === 'back' ? { x: -toOpp.x, z: -toOpp.z } : pick === 'side' ? side : toOpp;
        this.queue.push({ t: 0.04, held: {}, move: mv }, { t: 0.08, held: { physical: true }, move: mv }, { t: 0.05, held: {} });
        return out;
      }
    }

    // JANELA DE FUGA (2026-11-01): o perseguidor caiu, foi atordoado ou está tomando golpe — é a hora de abrir distância
    // de verdade (andando ele alcança: é mais rápido). Dash curto para longe PELO CENÁRIO (fleeDirection) e volta a atirar
    const helpless = opp.state === 'downed' || opp.state === 'stun' || opp.state === 'hitstun' || opp.state === 'grabbed';
    // ...mas se a distância JÁ é segura, a janela é para CONVERTER em dano (o Arthur abria espaço e não atirava: o Raziel
    // levantava e fechava de novo): caído ou atordoado e longe o bastante, atira (o tiro carregado, se for o caso)
    const rangedAbility = f.getRangedAbility();
    if (planZ.escapeAt > 0 && (opp.state === 'downed' || opp.state === 'stun') && d >= planZ.escapeAt + 0.5
      && (f.state === 'idle' || f.state === 'charging') && f.cooldowns.ranged <= 0 && rangedAbility && rangedAbility.type === 'projectile'
      && Math.random() < (0.5 + L.tactics * 0.5) * k) {
      if (rangedAbility.chargeShot) { this.queue.push({ t: 0.06, held: { ranged: true } }); this.aimHold = Math.min(1.2, 0.2 + d / 14); } else this.tap('ranged');
      return out;
    }
    if (planZ.escapeAt > 0 && helpless && d < planZ.keep - 1 && (f.state === 'idle' || f.state === 'charging') && f.onGround
      && f.cooldowns.dash <= 0 && w.time > (this.escapeDashAt || 0) && Math.random() < (0.4 + L.tactics * 0.5) * k) {
      this.escapeDashAt = w.time + 1.5;
      const fl = w.arena ? fleeDirection(w.arena, f.pos, opp.pos, { cover: true }) : { x: -toOpp.x, z: -toOpp.z };
      const away = { x: fl.x, z: fl.z };
      this.queue.push({ t: 0.05, held: { jump: true }, move: away }, { t: 0.05, held: {}, move: away }, { t: 0.05, held: { jump: true }, move: away }, { t: 0.05, held: {}, move: away });
      return out;
    }

    // ATIRADOR ENCURRALADO (matchupPlan — inteligência única): o adversário passou da distância de fuga do confronto
    // (mais cedo contra quem encurta a distância) — antes de qualquer outra escolha (habilidade, especial, combo)
    // esquiva para trás; sem carga, dash para longe
    if (planZ.escapeAt > 0 && (f.state === 'idle' || f.state === 'charging') && f.onGround && d < planZ.escapeAt && opp.state !== 'downed' && opp.state !== 'ko'
      && Math.random() < (0.55 + L.tactics * 0.4) * k) {
      const away = { x: -toOpp.x, z: -toOpp.z };
      if (canSpendDodge(f, true)) {
        this.queue.push({ t: 0.06, held: { dodge: true }, move: away }, { t: 0.05, held: {} });
        return out;
      }
      if (f.cooldowns.dash <= 0) {
        // sem carga de esquiva: dash para longe (dois toques de × andando para trás)
        this.queue.push({ t: 0.05, held: { jump: true }, move: away }, { t: 0.05, held: {}, move: away }, { t: 0.05, held: { jump: true }, move: away }, { t: 0.05, held: {}, move: away });
        return out;
      }
    }

    // invocações FRACAS do adversário por perto (Zumbi fraco, clones do Trinitá): limpa antes de voltar a ele
    // Outro Lado: com o adversário ESCONDIDO na sala (o Devorado `lurking`), os monstros da sala SÃO a luta — qualquer
    // um serve, forte ou fraco, e de mais longe (antes os Zumbis de Sangue da Escola, com mais de 120 de vida, eram
    // ignorados e alguns lutadores ficavam parados no meio deles)
    const hidden = !!(opp.lurking || opp.visible === false);
    if ((f.state === 'idle' || f.state === 'charging') && f.onGround && w.hostileNpcs) {
      let prey = null;
      let best = hidden ? 30 : 5;
      for (const n of w.hostileNpcs(f)) {
        if (!n.alive || n.state === 'rise' || n.state === 'die' || n.state === 'leave' || n.isCloset || !(hidden || n.isClone || n.maxHp <= 120)) continue;
        const dn = distXZ(f.pos, n.pos);
        if (dn < best && (hidden || dn < d - 1 || d > 4)) { best = dn; prey = n; }
      }
      if (prey && Math.random() < (hidden ? 0.9 : 0.5 * k * (1 - L.mistake))) {
        if (best <= 1.9) this.tap('physical');
        else {
          const lx = prey.pos.x - f.pos.x;
          const lz = prey.pos.z - f.pos.z;
          const ln = Math.hypot(lx, lz) || 1;
          this.queue.push({ t: 0.18, held: {}, move: { x: lx / ln, z: lz / ln } });
        }
        return out;
      }
    }

    this.think -= dt;
    if (this.think <= 0) {
      this.think = rnd(L.think[0], L.think[1]);
      if (Math.random() < 0.15) this.strafe *= -1;
      const r = Math.random();
      const def = f.def;
      if (L.learn) return this.decideLearned(out, f, opp, d, lowHp, side) || this.move(out, f, d, lowHp, toOpp, side);
      // erros de propósito: hesita, pula à toa ou ataca no vazio
      if (Math.random() < L.mistake) {
        const m = Math.random();
        if (m < 0.3 && f.onGround) this.tap('jump');
        else if (m < 0.55 && d > 3) this.tap('physical');
        return out;
      }
      // adversário caído: quem tem golpe no chão (Lírio) aproveita uma vez; os outros reposicionam ou carregam
      const G = def.melee && def.melee.ground;
      if (opp.state === 'downed' && G && !opp.otgTaken && opp.invuln <= 0 && d < G.range + 0.9 && Math.random() < 0.7) {
        this.tap('physical');
        return out;
      }
      if (opp.state === 'downed') {
        if (f.energy < 80 && d > 3) this.holdCharge = rnd(0.4, 0.8);
        return out;
      }
      // batalha em equipe: às vezes TROCA de personagem (vida baixa troca mais)
      if (f.assists && f.cooldowns.switch <= 0 && r < (lowHp ? 0.05 : 0.015)) {
        const k3 = f.assists.findIndex((a) => !a.active);
        if (k3 >= 0) {
          this.queue.push({ t: 0.06, held: { [k3 ? 'switch2' : 'switch1']: true } }, { t: 0.05, held: {} });
          return out;
        }
      }
      // batalha em equipe: chama uma assistência pronta (parado = ataque; andando = apoio)
      if (f.assists && r < L.ability * 0.6) {
        const k2 = f.assists.findIndex((a) => a.ready);
        if (k2 >= 0) {
          const moving = lowHp || Math.random() < 0.4;
          this.queue.push({ t: 0.06, held: { [k2 ? 'assist2' : 'assist1']: true }, move: moving ? side : null }, { t: 0.05, held: {} });
          return out;
        }
      }
      // Barra de Transformação cheia e vida baixa: prioridade — segura △ (andando para longe, ver holdCharge) até encher
      // a sanidade e passar do limite. Antes só tentava a mais de 4 m e depois das habilidades: colada no adversário a
      // CPU quase nunca transformava
      if (f.canTransform() && d > 1.8 && r < 0.6) {
        this.holdCharge = (f.maxEnergy - f.energy) / COMBAT.chargeRate + COMBAT.storm.overcharge + 0.4;
        return out;
      }
      // habilidades secundárias: △ + ○/□/L2 e R2 + △/×
      const opening = this.aiOk({ ai: { when: 'opening' } }, d, opp, lowHp);
      const threat = (opp.state === 'attack' || opp.state === 'dashing') && d < 3;
      let mods = (def.abilities || [])
        .filter((a) => isModAbility(a) && f.cooldowns[a.id] <= 0 && f.energy >= (f.abilityCost ? f.abilityCost(a) : a.energyCost || 0) + 5 && this.aiOk(a, d, opp, lowHp))
        .map((a) => ({ ability: a, prior: abilityUsePrior(a, f, opp, { distance: d, lowHp, opening, threat, lastAbility: this.lastAbility }) }))
        .filter((item) => item.prior > 0);
      // não repetir a mesma habilidade seguida quando houver outra
      if (mods.length > 1 && mods.some((item) => item.ability.id !== this.lastAbility)) {
        mods = mods.filter((item) => item.ability.id !== this.lastAbility);
      }
      // def.ai.abilityRate: personagens que vivem das habilidades (Jae) usam mais
      // sanidade sobrando é sanidade desperdiçada: quanto mais cheia a barra, mais a CPU gasta em habilidades (antes a
      // chance era fixa e baixa — com a barra cheia ela continuava só socando)
      const spend = 1 + 2 * Math.max(0, f.energy / f.maxEnergy - 0.35);
      if (mods.length && r < L.ability * ((def.ai && def.ai.abilityRate) || 1) * spend) {
        const total = mods.reduce((sum, item) => sum + item.prior, 0);
        let roll = Math.random() * total;
        let picked = mods[mods.length - 1];
        for (const item of mods) { roll -= item.prior; if (roll <= 0) { picked = item; break; } }
        const a = picked.ability;
        this.lastAbility = a.id;
        const range = a.range || 10;
        if (d <= range || SELF_TYPES.includes(a.type)) {
          this.pressAbility(a, toOpp, side);
          return out;
        }
      }
      const tele = (def.abilities || []).find((a) => a.input === 'carga+jump');
      if (f.specialAvailable() && sacrificeOk(f, opp) && d < 7 && r < L.special) {
        this.tap('carga');
        this.tap('carga');
        this.tap('physical');
        return out;
      }
      // longe: aproxima com dash longo / teleporte
      const longDashOk = !tele && f.cooldowns.dash <= 0 && f.energy > 25 && d > 9 && !lowHp;
      if ((longDashOk && r < 0.15) || (tele && f.cooldowns[tele.id] <= 0 && f.energy > tele.energyCost + 10 && d > 4 && d < 14 && r < 0.2)) {
        this.queue.push({ t: 0.05, held: { carga: true } }, { t: 0.06, held: { carga: true, jump: true } }, { t: 0.05, held: {} });
        return out;
      }
      // ATIRADOR encurralado (kitProfile): o adversário encostou — esquiva para trás e abre distância em vez de trocar soco
      const KP = kitProfile(def);
      // à distância: principal (sniper do Arthur: segura para carregar — quanto mais longe, mais tempo); o atirador
      // atira mais (e já a partir de 3,5 m)
      if (rangedAbility && rangedAbility.type !== 'counter' && f.cooldowns.ranged <= 0 && d > (KP.zoner ? 3.5 : 5) && d < (rangedAbility.aiRange ?? rangedAbility.range ?? 99) + 0.5 && r < L.ranged * (lowHp ? 1.4 : 1) * (KP.zoner ? 1.8 : 1) && f.energy >= (rangedAbility.energyCost || 0)) {
        if (rangedAbility.chargeShot) {
          this.queue.push({ t: 0.06, held: { ranged: true } });
          // perto (< 6 m) o tiro sai quase sem mirar — antes de o adversário chegar
          this.aimHold = d < 6 ? 0.15 : Math.min(1.6, 0.2 + d / 14);
        } else this.tap('ranged');
        return out;
      }
      // especial que exige sanidade alta (Pacto do Santo: 85%): de longe, carrega até chegar lá
      const spx = def.special;
      if (spx && spx.minEnergy && f.cooldowns.special <= 0 && f.energy < spx.minEnergy * f.maxEnergy && d > 4.5 && r < 0.45) {
        this.holdCharge = rnd(1.0, 1.8);
        return out;
      }
      if (f.energy < 45 && d > 9 && r < 0.3) {
        this.holdCharge = rnd(0.8, 1.6);
        return out;
      }
      // sem sanidade para nenhuma habilidade pronta e com espaço: carrega o que falta. Antes só carregava a mais de 9 m —
      // nas arenas a luta quase nunca se afasta tanto, então a CPU ficava sem sanidade e só socava (com QUALQUER
      // personagem; quem tinha um kit que funciona sem sanidade, como o Gal, parecia "mais esperto")
      const ready = (def.abilities || []).filter((a) => isModAbility(a) && f.cooldowns[a.id] <= 0);
      if (ready.length && d > 4.5 && !threat && opp.state !== 'dashing') {
        const cheapest = Math.min(...ready.map((a) => (f.abilityCost ? f.abilityCost(a) : a.energyCost || 0)));
        if (f.energy < cheapest + 5 && r < 0.55) {
          this.holdCharge = Math.min(1.4, (cheapest + 12 - f.energy) / COMBAT.chargeRate + 0.15);
          return out;
        }
      }
      // contra quem defende: agarrão
      if (d < 1.8 && f.cooldowns.grab <= 0 && (opp.state === 'block' || r < 0.08)) {
        this.queue.push({ t: 0.05, held: { block: true } }, { t: 0.06, held: { block: true, physical: true } }, { t: 0.05, held: {} });
        return out;
      }
      // perto: combo (com ↑/↓ conforme a dificuldade) — o atirador só troca soco quando não deu para sair
      if (d < 2.3 && r < (lowHp ? 0.55 : KP.zoner ? 0.4 : 0.85)) {
        this.combo();
        return out;
      }
      // médio: dash curto para entrar no combo
      // (contra um atirador — matchupPlan.pressure — entra bem mais vezes: não fica parado na mira)
      if (d > 3.5 && d < 8 && f.cooldowns.dash <= 0 && !lowHp && !KP.zoner && r < (matchupPlan(def, opp.def).pressure ? 0.4 : 0.12)) {
        this.queue.push({ t: 0.05, held: { jump: true } }, { t: 0.05, held: {} }, { t: 0.05, held: { jump: true } }, { t: 0.05, held: {} });
        return out;
      }
      if (r > 0.96 && f.onGround) this.tap('jump');
    }

    return this.move(out, f, d, lowHp, toOpp, side);
  }

  // movimento: a distância vem do PLANO DO CONFRONTO (matchupPlan — os dois kits): o atirador fica longe (mais longe
  // contra quem encurta a distância); contra um atirador, pressiona ziguezagueando; com vida baixa abre espaço
  move(out, f, d, lowHp, toOpp, side) {
    const opp = f.world.opponentOf(f);
    const P = kitProfile(f.def);
    const plan = matchupPlan(f.def, opp && opp.def);
    const keep = P.zoner ? (lowHp ? plan.keep + 1 : plan.keep) : plan.pressure ? plan.keep : lowHp ? 5 : plan.keep;
    const wantClose = d > keep;
    const away = !wantClose && (lowHp && !plan.pressure || (P.zoner && d < keep - 1.5));
    // pressionando um atirador: o passo de lado troca de sentido a cada ~0,6 s (ziguezague) e pesa mais
    const weave = plan.pressure && wantClose ? (Math.floor(f.world.time / 0.6) % 2 ? 1 : -1) * 0.75 : 0.45;
    let mx = (wantClose ? toOpp.x : away ? -toOpp.x : -toOpp.x * 0.3) + side.x * weave;
    let mz = (wantClose ? toOpp.z : away ? -toOpp.z : -toOpp.z * 0.3) + side.z * weave;
    // o atirador foge PELO CENÁRIO (fleeDirection): sem se encurralar e, com o perseguidor perto, atrás dos pilares;
    // a direção é revista a cada 0,3 s (sem tremer)
    if (P.zoner && away && opp && f.world.arena) {
      const now = f.world.time;
      if (!this.flee || now > this.fleeAt) {
        this.flee = fleeDirection(f.world.arena, f.pos, opp.pos, { cover: d < plan.escapeAt + 2.5 });
        this.fleeAt = now + 0.3;
      }
      mx = this.flee.x;
      mz = this.flee.z;
    } else this.flee = null;
    const b = f.moveBasis();
    out.moveX = mx * b.right.x + mz * b.right.z;
    out.moveY = mx * b.forward.x + mz * b.forward.z;
    return out;
  }

  // ---- APRENDIZADO (Super Difícil)
  learnTick(f, opp, w) {
    const now = w.time;
    this.episode.update(f, opp, now);
    // perfil do jogador: só observa HUMANOS (o adversário sem controlador de IA)
    if (opp.input && !opp.input.cpu && opp.state !== 'intro' && opp.state !== 'ko') {
      this.obsClock = (this.obsClock || 0) + 1;
      if (this.obsClock % 6 === 0) observePlayer(opp, distXZ(f.pos, opp.pos));
    }
    // fim do round (alguém caiu ou o round mudou): fecha o que está pendente e salva
    const roundOver = f.state === 'ko' || opp.state === 'ko' || this.round !== w.roundNo;
    if (roundOver && !this.closed) {
      this.closed = true;
      this.episode.update(f, opp, now, true);
      noteGame(); // um round aprendido
      saveLearned(performance.now(), true);
    }
    if (this.round !== w.roundNo) { this.round = w.roundNo; this.closed = false; }
    else if (f.state !== 'ko' && opp.state !== 'ko') this.closed = false;
    if (Math.random() < 0.002) saveLearned();
  }

  // as ações possíveis agora, cada uma com uma preferência "de fábrica" (prior) e como executar
  options(f, opp, d, lowHp, side) {
    const def = f.def;
    const tl0 = Math.hypot(opp.pos.x - f.pos.x, opp.pos.z - f.pos.z) || 1;
    const toOpp = { x: (opp.pos.x - f.pos.x) / tl0, z: (opp.pos.z - f.pos.z) / tl0 };
    const L = this.L;
    const opts = [];
    const add = (id, prior, run) => { if (prior > 0) opts.push({ id, prior, run }); };
    const open = this.aiOk({ ai: { when: 'opening' } }, d, opp, lowHp);
    const blockerRate = playerTendency(d, 'blk');
    const KP = kitProfile(def); // inteligência única: o jeito de lutar vem do kit
    // perto
    if (d < 2.3) {
      add('combo', (open ? 4 : lowHp ? 1.2 : 2.8) * (KP.zoner && !open ? 0.45 : 1), () => this.combo());
      if (f.cooldowns.grab <= 0) add('grab', opp.state === 'block' ? 3 : 0.3 + blockerRate * 3, () => this.queue.push({ t: 0.05, held: { block: true } }, { t: 0.06, held: { block: true, physical: true } }, { t: 0.05, held: {} }));
      if (!open) add('guard', opp.state === 'attack' ? 1.6 : 0.4, () => this.queue.push({ t: rnd(0.3, 0.6), held: { block: true } }, { t: 0.04, held: {} }));
      // o atirador encostado ESCAPA para trás (o resto só desvia de lado)
      if (canSpendDodge(f, KP.zoner)) add('backstep', KP.zoner ? 2.2 : lowHp ? 1 : 0.25, () => this.queue.push({ t: 0.06, held: { dodge: true }, move: KP.zoner ? { x: -toOpp.x, z: -toOpp.z } : { x: -side.z, z: side.x } }, { t: 0.05, held: {} }));
    }
    // médio: entra com dash curto
    if (d > 3.5 && d < 8 && f.cooldowns.dash <= 0 && !KP.zoner) add('dashIn', (lowHp ? 0.2 : open ? 1.4 : 0.6) * (matchupPlan(def, opp.def).pressure ? 2.5 : 1), () => this.queue.push({ t: 0.05, held: { jump: true } }, { t: 0.05, held: {} }, { t: 0.05, held: { jump: true } }, { t: 0.05, held: {} }));
    // à distância
    const r = f.getRangedAbility();
    if (r && r.type !== 'counter' && f.cooldowns.ranged <= 0 && d > 3 && d < (r.aiRange ?? r.range ?? 99) + 0.5 && f.energy >= (r.energyCost || 0)) {
      add('ranged', (d > 5 ? 1.4 : 0.5) * (KP.zoner ? 2.2 : 1), () => {
        if (r.chargeShot) { this.queue.push({ t: 0.06, held: { ranged: true } }); this.aimHold = Math.min(1.6, 0.2 + d / 14); } else this.tap('ranged');
      });
    }
    // habilidades
    for (const a of def.abilities || []) {
      if (!isModAbility(a)) continue;
      if (f.cooldowns[a.id] > 0 || f.energy < (f.abilityCost ? f.abilityCost(a) : a.energyCost || 0) + 5 || !this.aiOk(a, d, opp, lowHp)) continue;
      const range = a.range || 10;
      const self = SELF_TYPES.includes(a.type);
      if (!self && d > range) continue;
      const prior = abilityUsePrior(a, f, opp, { distance: d, lowHp, opening: open, threat: (opp.state === 'attack' || opp.state === 'dashing') && d < 3, lastAbility: this.lastAbility });
      add('ab:' + a.id, prior, () => {
        this.lastAbility = a.id;
        this.pressAbility(a, toOpp, side);
      });
    }
    // especial
    // Barra de Equipe cheia: o Especial em Equipe (△ △ △ ○) vale mais que o especial normal
    if (f.teamReady && f.teamReady() && f.specialAvailable() && sacrificeOk(f, opp) && d < 7) add('teamSpecial', open ? 3 : 1.6, () => { this.tap('carga'); this.tap('carga'); this.tap('carga'); this.tap('physical'); });
    if (f.specialAvailable() && sacrificeOk(f, opp) && d < 7) add('special', open ? 2.2 : 1.1, () => { this.tap('carga'); this.tap('carga'); this.tap('physical'); });
    // longe: aproxima (teleporte ou dash longo)
    const tele = (def.abilities || []).find((a) => a.input === 'carga+jump');
    if (tele && f.cooldowns[tele.id] <= 0 && f.energy > tele.energyCost + 10 && d > 4 && d < 14) add('teleport', 0.8, () => this.queue.push({ t: 0.05, held: { carga: true } }, { t: 0.06, held: { carga: true, jump: true } }, { t: 0.05, held: {} }));
    else if (!tele && f.cooldowns.dash <= 0 && f.energy > 25 && d > 9 && !lowHp) add('longDash', 0.8, () => this.queue.push({ t: 0.05, held: { carga: true } }, { t: 0.06, held: { carga: true, jump: true } }, { t: 0.05, held: {} }));
    // carregar sanidade (longe, ou adversário caído)
    if (f.energy < 80 && (d > 6 || opp.state === 'downed')) add('charge', f.energy < 40 ? 1.2 : 0.5, () => { this.holdCharge = rnd(0.5, 1.1); });
    // esperar / rodear (às vezes não fazer nada é a melhor resposta)
    add('wait', 0.2, () => {});
    return opts;
  }

  decideLearned(out, f, opp, d, lowHp, side) {
    // regras que não se aprendem (sempre certas): transformar quando der, não bater em quem está caído
    if (f.canTransform() && d > 1.8) {
      this.holdCharge = (f.maxEnergy - f.energy) / COMBAT.chargeRate + COMBAT.storm.overcharge + 0.4;
      return out;
    }
    const G = f.def.melee && f.def.melee.ground;
    if (opp.state === 'downed' && G && !opp.otgTaken && opp.invuln <= 0 && d < G.range + 0.9) { this.tap('physical'); return out; }
    if (opp.state === 'downed' && opp.invuln > 0) return null;
    const opts = this.options(f, opp, d, lowHp, side);
    const key = stateKey(f, opp, d);
    const pick = choose(f.def.id, key, opts);
    if (!pick) return null;
    pick.run();
    this.episode.record(key, pick.id, f, opp, f.world.time);
    return this.queue.length || this.holdCharge > 0 || this.aimHold > 0 ? out : null;
  }

  // dicas de uso por habilidade (a.ai): when 'opening' (só com o inimigo aberto), 'far' (de longe), 'hurt' (vida baixa);
  // min/max limitam a distância. Sem dica: usa como antes.
  aiOk(a, d, opp, lowHp) {
    const h = a.ai;
    if (!h) return true;
    if (h.max && d > h.max) return false;
    if (h.min && d < h.min) return false;
    const f = this.fighter;
    if (h.when === 'hurt') return lowHp || f.health < f.maxHealth * 0.6;
    if (h.when === 'far') return d >= (h.min || 4);
    if (h.when === 'opening') {
      // defendendo também é abertura para golpes que gastam a defesa (guardCrush)
      if (['stun', 'hitstun', 'ability', 'ranged', 'specialStart', 'dashing'].includes(opp.state)) return true;
      if (opp.state === 'block' && a.guardCrush) return true;
      const c = opp.combo;
      // recuperação de um golpe (já passou da janela de acerto)
      return opp.state === 'attack' && c && c.windows && opp.stateTime > c.windows[c.windows.length - 1][1];
    }
    return true;
  }
}
