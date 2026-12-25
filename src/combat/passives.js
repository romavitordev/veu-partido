// Regras passivas de personagem, acionadas por eventos de combate.
// Funções puras sempre que possível (testáveis sem navegador).

import { startSelfHarmTrance } from './selfHarm.js';
import { transform } from './forms.js';
import { companionStrike } from './companion.js';
import { crowdOnHit, crowdTick } from './dalmoPowers.js';
import { drumTick } from './kemiPowers.js';
import { endorphinOnHit } from './celestinePowers.js';
import { downAttackTick } from './canonPowers.js';
import { LIZ_PASSIVES } from './lizPowers.js';
import { MIGUEL_PASSIVES } from './miguelPowers.js';
import { CARENTE_PASSIVES } from './carentePowers.js';
import { ESPIAS_PASSIVES } from './espiasPowers.js';

/**
 * Regra do Injustiça (determinística, sem aleatoriedade):
 *   1. o golpe tira X de vida do INIMIGO;
 *   2. em seguida o próprio INIMIGO recupera Y de vida (sempre Y < X);
 *   3. e perde Y × energyRatio (1,5) de sanidade (energia).
 * O Injustiça não se cura. Se o golpe causou menos dano que X (inimigo com
 * pouca vida), Y é reduzido na mesma proporção, para nunca devolver mais vida
 * do que o dano realmente causado.
 */
export function computeDrain({ X, Y, dealt, energyRatio = 1.5 }) {
  if (!(X > 0) || !(Y > 0) || !(dealt > 0)) return { heal: 0, energyRemoved: 0 };
  const safeY = Math.min(Y, X * 0.999); // garante Y < X mesmo com configuração errada
  const ratio = Math.min(1, dealt / X);
  const heal = safeY * ratio;
  return { heal, energyRemoved: heal * energyRatio };
}

// também vale a passiva concedida por um estado ativo (buff.passives — ex.: a Precognição do despertar do Gal)
export const hasPassive = (f, type) => !!(f && f.def && ((f.def.passives || []).some((p) => p.type === type)
  || (f.buffs || []).some((b) => b.passives && b.passives.some((p) => p.type === type))));

// NADA PESSOAL (Celestine): soma um "dado" de traição (`n` de uma vez; a Aliança Falsa dá dois). Sem a passiva, nada
export function betray(f, n = 1) {
  const p = f.def && (f.def.passives || []).find((q) => q.type === 'nothingPersonal');
  if (!p) return;
  let b = f.findBuff('nothingPersonal');
  if (!b) { b = { type: 'nothingPersonal', stacks: 0, time: 0 }; f.addBuff(b); }
  b.time = p.time ?? 12;
  b.stacks = Math.min(p.max ?? 4, b.stacks + n);
  f.notify(`NADA PESSOAL ×${b.stacks}`, true);
}

// ATOR (Arnaldo, v6.5.0 — PROPOSTA): a finta ABRE A CENA por alguns segundos (Finta Teatral, Mesura e Estocada, a queda
// do Ensaio Geral). Com a postura de Aniquilador não tem finta nem cena
const actorOf = (f) => f && f.def && (f.def.passives || []).find((p) => p.type === 'actorScene');
export function openScene(f, world) {
  const p = actorOf(f);
  if (!p || f.findBuff('annihilator')) return;
  f.sceneUntil = world.time + (p.window ?? 3.5);
}
// cena cheia: a habilidade que sai agora é o ATO FINAL (dano dobrado enquanto ela durar)
export function tryEncore(f, a, world) {
  const p = actorOf(f);
  if (!p || a.noEncore || !f.marks || (f.marks.cena || 0) < (p.max ?? 4)) return;
  f.marks.cena = 0;
  f.sceneFullFx = false;
  f.encoreUntil = world.time + (p.encoreTime ?? 3);
  f.notify('ATO FINAL!', true);
  world.audio.play('slashFinal', { volume: 0.55, pitch: 1.1 });
  world.fx.burst(f.chestPos(), { count: 24, color: p.color ?? 0xc0141c, speed: 3, up: 1.2, life: 0.6, size: 0.16 });
  world.fx.ring(f.pos.clone().setY(0.06), { color: p.color ?? 0xc0141c, radius: 1.8, life: 0.5 });
}

// MARCADORES (A Vigília): pontos que juntam na luta e gastam no golpe seguinte — ANÁLISE (Zuri) e ÍMPETO (Eileen)
export function addMarks(f, key, n, max, label) {
  f.marks = f.marks || {};
  const was = f.marks[key] || 0;
  f.marks[key] = Math.min(max, was + n);
  if (f.marks[key] !== was && f.notify) f.notify(`${label} ${f.marks[key]}/${max}`, true);
}
const MARKED_KINDS = ['melee', 'ranged', 'ability'];
// o bônus de quem tem marcadores (um por marcador); o golpe que ACERTA gasta todos
const markRule = (key, per) => ({
  damageMod({ attacker, kind, passive }) {
    const n = (attacker.marks && attacker.marks[key]) || 0;
    return n && MARKED_KINDS.includes(kind) ? 1 + n * (passive.per ?? per) : 1;
  },
  onHitDealt({ attacker, kind }) {
    if (attacker.marks && attacker.marks[key] && MARKED_KINDS.includes(kind)) attacker.marks[key] = 0;
  },
});

export const PASSIVES = {
  // CESAR (O Segredo na Floresta) — a cada `every` cortes de karambit (strike.cristal), um cristal vermelho para a funda
  cristais: {
    onMeleeHit({ attacker: f, strike, dealt, passive: p, world }) {
      if (!(dealt > 0) || !strike || !strike.cristal || (f.cristais || 0) >= p.max) return;
      f.cortes = (f.cortes || 0) + 1;
      if (f.cortes % p.every) return;
      f.cristais = (f.cristais || 0) + 1;
      f.abilityLabel = { ...(f.abilityLabel || {}), [p.ability]: `CRISTAL (${f.cristais})` };
      world.fx.burst(f.chestPos(), { count: 8, color: 0xff3a3a, speed: 1.6, life: 0.4, size: 0.1 });
    },
  },
  // KENAN — LONGE DO ESTILHAÇO (PROPOSTA; o técnico em detonação): explosão e fogo doem menos
  blastProof: { damageTakenMod: ({ o, passive }) => (o && o.fire ? passive.mult ?? 0.8 : 1) },
  // DARA — DEDICAÇÃO (cânone: +PE): a sanidade volta mais rápido (Fighter lê `energyRegen` da passiva)
  dedicacao: {},
  // MORATO — LINHA DE FRENTE (PROPOSTA pelo cânone: avançou contra o Estrangeiro para proteger o grupo): o que vem de
  // FRENTE dói menos — ele encara
  ...MIGUEL_PASSIVES, // o adversário distraído (miguelPowers.js)
  ...CARENTE_PASSIVES, // a Regeneração e a Carência (carentePowers.js)
  ...ESPIAS_PASSIVES, // as três Espiãs e a Clarissa de Calamidade (espiasPowers.js)
  ...LIZ_PASSIVES, // Vestígios (Liz de Iniciação): lizPowers.js
  frontLine: {
    damageTakenMod({ attacker, victim, kind, passive }) {
      if (!attacker || attacker === victim || kind === 'status' || kind === 'burn') return 1;
      const toA = Math.atan2(attacker.pos.x - victim.pos.x, attacker.pos.z - victim.pos.z);
      let d = toA - victim.yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return Math.abs(d) <= ((passive.arc ?? 70) * Math.PI) / 180 ? passive.mult ?? 0.85 : 1;
    },
  },
  // GAIUS — VETERANO (PROPOSTA, v6.5.0): abaixo de 30% de vida bate mais forte; o "não recua" fica em damage.js
  // (gaiusPowers.js veteranHolds)
  veteranGrit: {
    damageMod({ attacker, kind, passive }) {
      if (kind !== 'melee' && kind !== 'ability') return 1;
      return attacker.health <= attacker.maxHealth * (passive.below ?? 0.3) ? passive.mult ?? 1.2 : 1;
    },
  },
  // ARNALDO — ATOR: cada golpe que entra com a cena aberta enche o medidor de CENA; o Ato Final dobra o dano da habilidade
  // PLATEIA (Dalmo, v6.6.0): agarrões, quedas e golpes que entram enchem o medidor; A Glória Era Viciante gasta
  stuntFall: { tick(f, passive, dt) { if (f.stuntFallCd > 0) f.stuntFallCd -= dt; } }, // Cristopher: Levanta, Grandão! (queda ensaiada, Fighter.updateDowned)
  endorphinRush: { onHitTaken({ victim, dealt, passive, world }) { endorphinOnHit(victim, dealt, passive, world); } }, // Celestine: a dor vira endorfina
  revolverDrum: { tick(f, passive, dt) { drumTick(f, passive, dt); } }, // Kemi: o tambor do .38 recarrega
  arenaCrowd: {
    onHitDealt({ attacker, kind, world, passive, o }) { crowdOnHit(attacker, kind, o, world, passive); },
    tick(f, passive, dt) { crowdTick(f, passive, dt); },
  },
  actorScene: {
    damageMod({ attacker, kind, world, passive }) {
      return kind === 'ability' && attacker.encoreUntil > world.time ? passive.encoreMult ?? 2 : 1;
    },
    onHitDealt({ attacker, kind, world, passive }) {
      if (!(attacker.sceneUntil > world.time) || attacker.encoreUntil > world.time || attacker.findBuff('annihilator')) return;
      if (!['melee', 'ability', 'ranged'].includes(kind)) return;
      const max = passive.max ?? 4;
      addMarks(attacker, 'cena', 1, max, 'CENA');
      if (attacker.marks.cena >= max && !attacker.sceneFullFx) {
        attacker.sceneFullFx = true;
        attacker.notify('CENA PRONTA — ATO FINAL NA PRÓXIMA HABILIDADE', true);
        world.fx.burst(attacker.chestPos(), { count: 14, color: passive.color ?? 0xc0141c, speed: 1.6, up: 1.4, life: 0.5, size: 0.12 });
      }
      if (attacker.marks.cena < max) attacker.sceneFullFx = false;
    },
  },
  // ZURI — LEITURA DE COMBATE (cânone: "quando Zuri gasta uma ação para se defender de um ataque, ela recebe 1 marcador de
  // Análise"): cada golpe que ela DEFENDE dá um marcador (até 3); cada marcador deixa o próximo golpe dela 12% mais forte
  // e o golpe que acerta gasta todos. PROPOSTA: os números
  combatReading: {
    ...markRule('analise', 0.12),
    onBlock({ victim, passive }) { addMarks(victim, 'analise', 1, passive.max ?? 3, 'ANÁLISE'); },
  },
  // EILEEN — ÍMPETO (cânone: "quando Eileen falha em um teste, ela ganha um ponto de Ímpeto", usado para somar um bônus):
  // no jogo, FALHAR é ter o golpe defendido ou aparado, ou levar uma pancada forte; cada ponto (até 3) deixa o próximo
  // golpe dela 15% mais forte. PROPOSTA: os números
  impeto: {
    ...markRule('impeto', 0.15),
    onBlocked({ attacker, passive }) { addMarks(attacker, 'impeto', 1, passive.max ?? 3, 'ÍMPETO'); },
    onHitTaken({ victim, dealt, passive }) { if (dealt >= (passive.bigHit ?? 60)) addMarks(victim, 'impeto', 1, passive.max ?? 3, 'ÍMPETO'); },
  },
  // ZURI — CURANDEIRA (cânone): as curas dela rendem 25% mais (abilities.js → healOverTime)
  curandeira: {},
  // Tristan — PIROMANIA (cânone: a mania dele, wiki "Tristan Monteiro"; o número é PROPOSTA): bate mais forte em quem
  // está QUEIMANDO (o lança-chamas, o molotov, o fogo no chão)
  pyromania: {
    damageMod({ victim, kind, passive }) {
      if (kind === 'status' || kind === 'burn') return 1;
      return victim.findBuff && victim.findBuff('burn') ? passive.mult ?? 1.15 : 1;
    },
  },
  // Sabara — a Espada (cânone: "mais letal contra quem está sangrando"): os golpes físicos entram mais fundo em quem sangra
  bleedingPrey: {
    damageMod({ victim, kind, passive }) {
      if (!(passive.kinds || ['melee']).includes(kind)) return 1;
      return victim.findBuff && victim.findBuff('bleed') ? passive.mult ?? 1.2 : 1;
    },
  },
  // Joui: golpes vindos pelas costas do inimigo causam mais dano
  backstab: {
    damageMod({ attacker, victim, kind, passive }) {
      if (kind === 'special' || !(passive.kinds || ['melee']).includes(kind)) return 1;
      if (hasPassive(victim, 'precognition')) return 1; // Precognição: não é pego desprevenido
      const fx = Math.sin(victim.yaw);
      const fz = Math.cos(victim.yaw);
      const dx = attacker.pos.x - victim.pos.x;
      const dz = attacker.pos.z - victim.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      const dot = (fx * dx + fz * dz) / len; // -1 = atacante exatamente atrás
      // Jae (surprised): também vale em quem está desprevenido ou cego — "Assassinato Furtivo" do RPG
      // e na Zona dos Sussurros: lá dentro todo golpe dela entra como assassinato
      const offGuard = passive.surprised && ((victim.surprised || 0) > 0 || (victim.findBuff && (victim.findBuff('blind') || victim.findBuff('deaf'))) || (attacker.findBuff && attacker.findBuff('whisperZone')));
      return dot < -0.5 || offGuard ? passive.mult ?? 1.25 : 1;
    },
  },
  // Joui — Decepar: o finalizador corta mais fundo quem já está "morrendo"
  decepar: {
    damageMod({ victim, kind, passive, o }) {
      if (kind !== 'melee' || !o || !o.strike || !o.strike.finisher) return 1;
      return victim.health <= victim.maxHealth * (passive.threshold ?? 0.2) ? passive.mult ?? 1.3 : 1;
    },
  },
  // O Verdadeiro Raziel — Predador: a fera pune quem está vulnerável (atordoado, caído, tomando golpe ou morrendo)
  predator: {
    damageMod({ victim, kind, passive }) {
      if (!(passive.kinds || ['melee', 'ability']).includes(kind)) return 1;
      const weak = ['stun', 'hitstun', 'downed', 'grabbed'].includes(victim.state) || victim.health <= victim.maxHealth * (passive.threshold ?? 0.3);
      return weak ? passive.mult ?? 1.2 : 1;
    },
  },
  // Joui — Um por Um: derrubou ou lançou um, já parte pro próximo — o finalizador que entra devolve sanidade
  oneByOne: {
    onMeleeHit({ attacker, strike, dealt, passive }) {
      if (dealt > 0 && strike && strike.finisher && attacker.addEnergy) attacker.addEnergy(passive.energy ?? 8);
    },
  },
  // Joui (despertar) — Técnica Secreta "Desarmar": o finalizador arranca a arma da mão; o alvo fica sem o ataque à
  // distância por alguns segundos (precisa "recuperar a arma", como no cânone)
  disarmStrike: {
    onMeleeHit({ victim, strike, dealt, passive }) {
      if (!(dealt > 0) || !strike || !strike.finisher || victim.state === 'ko' || !victim.cooldowns) return;
      victim.cooldowns.ranged = Math.max(victim.cooldowns.ranged || 0, passive.time ?? 4);
      victim.notify('DESARMADO', true);
    },
  },
  // O Diabo — Decepar Máscara: odeia o Conhecimento e jurou destruí-lo; bate mais forte em quem é desse elemento
  // AMALDIÇOAR ARMA (O Diabo): os golpes que entram alimentam as veias das garras; em cada marca de `hits`, elas ficam
  // mais fortes até o fim do round (Fighter.curse volta a zero no reset)
  cursedClaws: {
    damageMod({ attacker, kind, passive }) { return kind === 'melee' ? 1 + (attacker.curse?.stage || 0) * passive.mult : 1; },
    onHitDealt({ attacker, kind, passive, world }) {
      if (kind !== 'melee') return;
      const c = attacker.curse || (attacker.curse = { hits: 0, stage: 0 });
      c.hits += 1;
      if (c.stage >= passive.hits.length || c.hits < passive.hits[c.stage]) return;
      c.stage += 1;
      attacker.notify(`AMALDIÇOAR ARMA ${'I'.repeat(c.stage)}`, true);
      world.fx.burst(attacker.chestPos(), { count: 30, color: passive.color, speed: 3, up: 1.4, life: 0.6, size: 0.17, gravity: 5 });
      world.audio.play('bloodClaw', { volume: 0.7, pitch: 0.6 });
    },
  },
  hatesElement: {
    damageMod({ victim, passive }) {
      return victim && victim.def && victim.def.element === passive.element ? passive.mult ?? 1.15 : 1;
    },
  },
  // Arthur — Golpe de Sorte (Calamidade): a margem de crítico dobra; o tiro pode sair CRÍTICO
  luckyStrike: {
    damageMod({ attacker, kind, passive }) {
      if (!(passive.kinds || ['ranged']).includes(kind) || Math.random() >= (passive.chance ?? 0.25)) return 1;
      attacker.notify('CRÍTICO!', true);
      return passive.mult ?? 1.5;
    },
  },
  // Arthur — Furtivo e letal (Calamidade): com o rifle, de longe, o tiro furtivo causa mais dano
  // Amalia — CAÓTICA (wiki: "após atacar 2 oponentes, Amalia pode conceder 1 ponto de existência a qualquer aliado"): a
  // cada `every` flechas que acertam, a existência volta — cura `heal` da vida máxima (na equipe, a vida é de todos)
  chaotic: {
    onHitDealt({ attacker, kind, passive, world }) {
      if (!(passive.kinds || ['ranged']).includes(kind)) return;
      attacker.chaoticHits = (attacker.chaoticHits || 0) + 1;
      if (attacker.chaoticHits < (passive.every ?? 2)) return;
      attacker.chaoticHits = 0;
      attacker.health = Math.min(attacker.maxHealth, attacker.health + Math.round(attacker.maxHealth * (passive.heal ?? 0.02)));
      world.fx.burst(attacker.chestPos(), { count: 10, color: passive.color ?? 0x3affd0, speed: 1.2, up: 1.4, life: 0.5, size: 0.12 });
      attacker.notify && attacker.notify('CAÓTICA');
    },
  },
  longShot: {
    damageMod({ attacker, victim, kind, passive }) {
      if (!(passive.kinds || ['ranged']).includes(kind) || !victim) return 1;
      return Math.hypot(attacker.pos.x - victim.pos.x, attacker.pos.z - victim.pos.z) >= (passive.minDist ?? 10) ? passive.mult ?? 1.2 : 1;
    },
  },
  // Arthur — Preço de Sangue: sem sanidade, paga rituais e a Arma de Sangue com a própria vida (lido no Fighter)
  bloodPrice: {},
  // Dante (Olhos Abertos) — Marcado pela Morte: vantagem contra rituais e ataques de Morte (recebe menos dano de Morte)
  deathMarked: {
    damageTakenMod({ element, passive }) {
      return element === 'morte' ? passive.mult ?? 0.8 : 1;
    },
  },
  // Kaiser — Resistente: armadura natural contra dano físico
  resistant: {
    damageTakenMod({ kind, passive }) {
      return (passive.kinds || ['melee']).includes(kind) ? passive.mult ?? 0.95 : 1;
    },
  },
  // Agatha — Colar Banhado em Sangue (cânone): alta resistência a dano de Sangue e os RITUAIS de Sangue dela mais
  // danosos; o sangramento que ela causa também dói mais (Fighter.applyBleed)
  bloodNecklace: {
    damageMod({ attacker, kind, passive, o }) {
      const ritual = kind === 'ability' || kind === 'special';
      return ritual && (o.element || attacker.def.element) === 'sangue' ? passive.ritualMult ?? 1.1 : 1;
    },
    damageTakenMod({ element, passive }) {
      return element === 'sangue' ? passive.resist ?? 0.8 : 1;
    },
  },
  // Kian — Precognição: imune a bônus de costas e a ficar "surpreso" (lido em abilities/passives)
  precognition: {},
  // Franco — Fogo em Geral (cânone: o bônus de aliado que deixa o alvo "Em chamas"): o golpe de perto acende (lido em damage.js)
  fogoEmGeral: {},
  // Aghata — Identificação Macabra: acha o verdadeiro (furtivo, clones e ilusões); lido no Fighter (lostTrack, untrackable, updateMacabreMark)
  macabreId: {},
  // Gal — Desviar de Balas: esquivar de projéteis não gasta carga de esquiva (lido no Fighter)
  bulletDodge: {},
  // Celestine — NADA PESSOAL (ficha de Calamidade: "ganha mais um dado toda vez que trai alguém"): cada TRAIÇÃO —
  // acertar o adversário pelas costas ou no meio do ataque dele (quando ele confiou que ia acertar) — soma um "dado":
  // +mult de dano físico por dado, até `max` dados; os dados duram `time` s e cada nova traição renova
  nothingPersonal: {
    damageMod({ attacker, victim, kind, passive }) {
      if (kind !== 'melee') return 1;
      const fx = Math.sin(victim.yaw);
      const fz = Math.cos(victim.yaw);
      const dx = attacker.pos.x - victim.pos.x;
      const dz = attacker.pos.z - victim.pos.z;
      const behind = (fx * dx + fz * dz) / (Math.hypot(dx, dz) || 1) < -0.5 && !hasPassive(victim, 'precognition');
      // o CÓDIGO sussurrado deixa o alvo distraído: enquanto dura, todo golpe dela é traição
      const coded = !!(victim.findBuff && victim.findBuff('codigo'));
      attacker.betrayal = behind || coded || victim.state === 'attack' || victim.state === 'ability'; // lido no onMeleeHit
      const b = attacker.findBuff && attacker.findBuff('nothingPersonal');
      return 1 + (b ? b.stacks * (passive.mult ?? 0.07) : 0);
    },
    onMeleeHit({ attacker, dealt }) {
      if (!attacker.betrayal || !(dealt > 0)) return;
      attacker.betrayal = false;
      betray(attacker);
    },
  },
  // Dante — Concentração Inquebrável: rituais (habilidades) custam menos sanidade (lido no Fighter)
  ritualFocus: {},
  // Erin — Amuleto Elétrico: quem a acerta com golpe físico leva um choque (dano de Energia)
  electricAmulet: {
    onHitTaken({ attacker, victim, kind, passive, world }) {
      if (kind !== 'melee' || !attacker || attacker === victim || attacker.state === 'ko' || !attacker.takeDamage) return;
      if (attacker.def && attacker.def.element === 'energia') return; // criatura de Energia não sente
      attacker.takeDamage(passive.damage ?? 6);
      const a = attacker.chestPos();
      world.fx.lightning(victim.chestPos(), a, { color: passive.color ?? 0x5ae8ff, life: 0.12 });
      world.fx.burst(a, { count: 6, color: passive.color ?? 0x5ae8ff, speed: 3, life: 0.2, size: 0.1 });
    },
  },
  // Aguiar — Filho da Dor: quando apanha várias vezes seguidas, abraça a dor e resiste mais
  sonOfPain: {
    damageTakenMod({ victim, passive }) {
      return (victim.comboHits || 0) >= (passive.after ?? 3) ? passive.mult ?? 0.75 : 1;
    },
  },
  // Juan — Faca Predadora: a faca absorve o sangue do golpe e o devolve ao Juan (cura uma parte do dano físico)
  lifesteal: {
    onMeleeHit({ attacker, dealt, passive, world }) {
      if (!(dealt > 0) || attacker.state === 'ko') return;
      const heal = Math.round(dealt * (passive.ratio ?? 0.15));
      attacker.health = Math.min(attacker.maxHealth, attacker.health + heal);
      if (heal > 0 && Math.random() < 0.5) world.fx.burst(attacker.chestPos(), { count: 4, color: 0xc01828, speed: 1, life: 0.4, size: 0.12 });
    },
  },
  // Henri — DESEJO DIABÓLICO (cânone, Poder de Intenção do Hexatombe: escolhe um teste da cena que vira sucesso ou crítico):
  // uma vez por round, a primeira habilidade ou especial que ACERTA é crítico (v7.7.0; o multiplicador é PROPOSTA)
  devilWish: {
    damageMod({ attacker, victim, kind, passive, o }) {
      if (kind !== 'ability' && kind !== 'special') return 1;
      if (attacker.wishUsed || !(o && o.damage > 0) || o.reflected || victim.state === 'ko' || (victim.isGuarding && victim.isGuarding())) return 1;
      attacker.wishUsed = true;
      attacker.notify('DESEJO DIABÓLICO: CRÍTICO!', true);
      return passive.mult ?? 1.5;
    },
  },
  // Quibungo — REGENERAÇÃO ACELERADA (cânone: fecha as feridas rápido, mas não cura dano de Morte): alguns segundos sem
  // apanhar e a carne se fecha; um golpe de Morte segura a regeneração por mais tempo
  fastRegen: {
    onHitTaken({ victim, attacker, dealt, passive, world, o }) {
      if (!(dealt > 0)) return;
      const element = (o && o.element) || (o && (o.kind === 'ability' || o.kind === 'special') && attacker && attacker.def.element);
      victim.regenAt = Math.max(victim.regenAt || 0, world.time + (element === 'morte' ? passive.deathDelay ?? 9 : passive.delay ?? 4));
    },
    tick(f, passive, dt) {
      if (f.state === 'ko' || f.health <= 0 || f.health >= f.maxHealth || f.world.time < (f.regenAt || 0)) return;
      if (f.findBuff('noHeal') || f.findBuff('bleed') || f.findBuff('burn')) return;
      f.health = Math.min(f.maxHealth, f.health + (passive.perSecond ?? 5) * dt);
      f.regenFx = (f.regenFx || 0) - dt;
      if (f.regenFx <= 0) { f.regenFx = 0.6; f.world.fx.burst(f.chestPos(), { count: 5, color: 0xb01020, speed: 0.6, up: 0.4, life: 0.7, size: 0.12 }); }
    },
  },
  // Quibungo — DILACERAR (cânone): a segunda garrada seguida no mesmo alvo abre o corte fundo (sangra mais)
  lacerate: {
    onMeleeHit({ attacker, victim, dealt, passive, world }) {
      if (!(dealt > 0) || victim.state === 'ko') return;
      const again = attacker.clawAt != null && world.time - attacker.clawAt <= (passive.window ?? 1.6) && world.time >= (attacker.lacerateReady || 0);
      attacker.clawAt = world.time;
      if (!again) return;
      attacker.clawAt = null;
      attacker.lacerateReady = world.time + (passive.cooldown ?? 5);
      victim.applyBleed(passive.bleed, attacker);
      const j = victim.rig && victim.rig.joints && victim.rig.joints.sp;
      if (j) world.fx.cutMark(j, { color: 0x8a0010, life: passive.bleed.duration, size: 0.4 });
      victim.notify('DILACERADO', true);
    },
  },
  // Quibungo — INSTINTOS BESTIAIS (cânone: esquiva de tiros): de tempos em tempos sai da frente de um projétil (damage.js)
  beastInstinct: {},
  // Estrangeiro — APAGAR MEMÓRIA (cânone): a habilidade que acerta faz o alvo esquecer a última que ele usou (a recarga
  // dela sobe). Os números são PROPOSTA
  eraseMemory: {
    onHitDealt({ attacker, victim, kind, dealt, passive, world }) {
      if (kind !== 'ability' || !(dealt > 0) || !victim.cooldowns || world.time < (attacker.eraseReady || 0)) return;
      const last = victim.lastAbilityId && (victim.def.abilities || []).find((x) => x.id === victim.lastAbilityId);
      if (!last) return;
      attacker.eraseReady = world.time + (passive.cooldown ?? 10);
      victim.cooldowns[last.id] = Math.max(0, victim.cooldowns[last.id] || 0) + (passive.add ?? 3);
      victim.notify(`ESQUECEU: ${last.name.toUpperCase()}`, true);
    },
  },
  // Kemi — ANALÍTICA (cânone: gasta PD para somar um dado na perícia treinada): cada tiro que acerta gasta um pouco de
  // sanidade e bate mais; sem sanidade, o tiro é o de sempre
  analytic: {
    damageMod({ attacker, kind, passive }) {
      return kind === 'ranged' && attacker.energy >= (passive.cost ?? 4) ? passive.mult ?? 1.12 : 1;
    },
    onHitDealt({ attacker, kind, dealt, passive }) {
      if (kind === 'ranged' && dealt > 0 && attacker.energy >= (passive.cost ?? 4)) attacker.energy -= passive.cost ?? 4;
    },
  },
  // Joui — ATAQUE DESTRUIDOR (cânone: põe PE no Ataque Poderoso e ganha dados de dano): o golpe final do combo gasta
  // sanidade e bate mais forte
  destroyerBlow: {
    damageMod({ attacker, kind, passive, o }) {
      return kind === 'melee' && o && o.strike && o.strike.finisher && attacker.energy >= (passive.cost ?? 8) ? passive.mult ?? 1.2 : 1;
    },
    onMeleeHit({ attacker, strike, dealt, passive }) {
      if (!(dealt > 0) || !strike || !strike.finisher || attacker.energy < (passive.cost ?? 8)) return;
      attacker.energy -= passive.cost ?? 8;
      attacker.notify('ATAQUE DESTRUIDOR', true);
    },
  },
  // Gal — DERRUBAR E ATACAR (cânone): derrubou com golpe físico, ataca mais uma vez na mesma ação
  downAttack: {
    onMeleeHit({ attacker, dealt, world }) { if (dealt > 0) attacker.lastMeleeHitAt = world.time; },
    tick(f, passive) { downAttackTick(f, passive); },
  },
  // Juan — Masoquista: gosta da dor; cada golpe recebido devolve sanidade
  masochist: {
    onHitTaken({ victim, dealt, passive }) {
      if (dealt > 0) victim.energy = Math.min(victim.maxEnergy, victim.energy + dealt * (passive.ratio ?? 0.12));
    },
  },
  // Juan — Sangue que Endurece (cânone: "após sangrar o suficiente, seu sangue começa a formar uma armadura"): o dano
  // recebido acumula; ao passar do limite, a Armadura de Sangue Diabólica nasce sozinha (o Fighter ativa: autoArmor)
  bloodHardens: {
    onHitTaken({ victim, dealt, passive }) {
      if (!(dealt > 0) || victim.findBuff('heavyProtection')) return;
      victim.bloodLost = (victim.bloodLost || 0) + dealt;
      if (victim.bloodLost >= (passive.threshold ?? 220)) {
        victim.bloodLost = 0;
        victim.autoArmor = passive.ability;
      }
    },
  },
  // Lírio — Sangue de Ferro: marca do cânone (sem vida extra: a vida é a mesma para todo o elenco)
  ironBlood: {},
  // Lírio — Casca Grossa: aguenta melhor os impactos — é empurrado menos (lançamentos ainda lançam) e, defendendo,
  // a defesa gasta menos e passa menos dano
  thickSkin: {
    knockbackTakenMod({ passive, o }) {
      return o.launch ? 1 : passive.knockback ?? 0.65;
    },
    blockChipMod({ passive }) {
      return passive.chip ?? 0.6;
    },
    guardDamageMod({ passive }) {
      return passive.guard ?? 0.7;
    },
  },
  // Lírio — Mão Pesada: golpes físicos empurram mais e deixam o alvo atordoado um pouco mais (não mexe no dano)
  // Damir — Força Paranormal (cânone): os golpes físicos (a bengala) batem mais forte
  forcaParanormal: {
    damageMod({ kind, passive }) {
      return kind === 'melee' ? passive.mult ?? 1.1 : 1;
    },
  },
  heavyHand: {
    knockbackMod({ kind, passive }) {
      return kind === 'melee' ? passive.knockback ?? 1.3 : 1;
    },
    hitstunBonus({ kind, passive }) {
      return kind === 'melee' ? passive.hitstun ?? 0.06 : 0;
    },
  },
  // Kaiser — Afinidade Elemental: conectado à Energia, os rituais dele (habilidades e especial) batem mais forte.
  // passive.element: só os rituais DESSE elemento (Raziel: Sangue); passive.resist: resiste a esse elemento (a criatura
  // de Sangue aguenta o próprio elemento; a fraqueza a Morte já vem do ciclo)
  elementalAffinity: {
    damageMod({ attacker, kind, passive, o }) {
      if (kind !== 'ability' && kind !== 'special') return 1;
      if (passive.element && (o?.element || attacker.def.element) !== passive.element) return 1;
      return passive.mult ?? 1.15;
    },
    damageTakenMod({ element, passive }) {
      return passive.resist && element && element === passive.element ? passive.resist : 1;
    },
  },
  // Labirinto — Mente Labiríntica: atordoamentos duram menos (lido em Fighter.stun)
  mentalMaze: {},
  // Arthur (Olhos Sempre Abertos) — Afinidade com Sangue: rituais de Sangue sem gastar o próprio sangue (lido em payHealth)
  bloodAffinity: {},
  // A Magistrada — Conjuração Verdadeira: os rituais custam menos (lido em Fighter.abilityCost)
  trueConjuring: {},
  // A Magistrada — Destronar o Anfitrião (cânone: a única capaz de solucionar o Enigma de Medo e dizimar o Anfitrião):
  // bate mais forte nele — no Anfitrião selecionável e no Anfitrião que sai do Arnaldo
  dethroneHost: {
    damageMod({ victim, passive }) {
      return victim && victim.def && (victim.def.id === 'anfitriao' || victim.def.id === 'amphitruo') ? passive.mult ?? 1.3 : 1;
    },
  },
  // RIVALIDADE (genérica, v6.8): bate mais forte em ids específicos — as rixas do cânone (Calisto, o Obcecado, contra o
  // Desassombrado da profecia que perseguiu por vinte anos; o Mosto contra o Colosso que desfigurou o rosto dele)
  rivalry: {
    damageMod({ victim, passive }) {
      return victim && victim.def && (passive.ids || []).includes(victim.def.id) ? passive.mult ?? 1.15 : 1;
    },
  },
  // Raziel — Turno Extra: o finalizador abre a janela da ação extra (lido no acerto e em useAbility, Fighter.js)
  extraTurn: {},
  // Rubens — Surto Temporal: a 1ª habilidade do round abre a janela do Turno Extra (Fighter.useAbility)
  surtoTemporal: {},
  // Rubens — Relógio de Arnaldo: uma vez por round o tiro que erra devolve a habilidade (Projectiles.rerollMiss)
  arnaldoWatch: {},
  // Rubens — Salto Fantasma como reação: sem carga de esquiva, a Substituição vira o ritual (Fighter.trySubstitution)
  phantomReaction: {},
  // Fernando — quando ele se apavora, o LUCIANO ASSUME (cânone de Desconjuração): a primeira vez no round que a vida cai
  // abaixo de passive.below, os olhos ficam amarelos e o corpo troca para a forma passive.to (um instante depois do golpe,
  // fora do cálculo do dano). Já no Luciano, nada acontece.
  panicSwap: {
    onHitTaken({ victim, dealt, passive, world }) {
      if (!(dealt > 0) || victim.panicSwapped || victim.form || victim.health <= 0) return;
      if (victim.health > victim.maxHealth * (passive.below ?? 0.3)) return;
      victim.panicSwapped = true;
      world.after(0.3, () => {
        if (victim.state === 'ko' || victim.form || world.cinematic) return;
        const hp = victim.health;
        transform(victim, passive.to, { health: hp });
        const head = victim.chestPos().add({ x: 0, y: 0.55, z: 0 });
        world.fx.flash(head, { color: passive.color ?? 0xe8b818, size: 1.2, life: 0.3 });
        world.cameraRig && world.cameraRig.shake(0.15, 0.2);
        victim.notify('O LUCIANO ASSUMIU', true);
      });
    },
  },
  // Beatrice — Merintofobia: amarras (stun com bind) duram passive.mult vezes mais (Fighter.stun)
  merintofobia: {},
  // Carina — Mercenária: igual ao Surto Temporal (a 1ª habilidade do round abre o Turno Extra; Fighter.useAbility)
  mercenaria: {},
  // Carina — Treinada em Atletismo: o tempo no chão e o de levantar × passive.mult (Fighter.updateDowned)
  athleticRise: {},
  // Beatrice Existida — Acesa: apanhar acende os olhos e a boca e dá passive.mult de dano (Fighter.takeDamage)
  litWhenHit: {},
  // Erin (Em Nome do Caos) — Sem Sanidade: barra zerada e travada; os custos saem da vida (Fighter.addEnergy/spendEnergy)
  noSanity: {},
  // O Anfitrião — Percepção Anacrônica: sabe o que ainda vai acontecer; de tempos em tempos desvia sozinho de um golpe
  // (cooldown em passive.cooldown; lido em damage.applyHit → Fighter.trySubstitution({ free }))
  chronoSense: {},
  // Jaser — NÃO EXISTE MEDO QUANDO SE SABE (cânone: o Desassombrado é incapaz de sentir medo): os atordoamentos de MEDO
  // quase não o seguram (lido em Fighter.stun)
  fearless: {},
  // Senhor Veríssimo — Segredo de Veríssimo: sabe como vai morrer; uma vez por partida um golpe fatal o deixa com 1 de
  // vida (contra o Kian, uma vez por round; lido em Fighter.takeDamage)
  verissimoSecret: {},
  verissimoJacket: {}, // damage.js: o primeiro golpe que o derrubaria em cada round não derruba
  escapeDeath: {}, // Boris (Fighter.takeDamage): uma vez por round fica com 1 de vida
  // Artemis — O GAMBÁ LUTA JUNTO (pedido do dono, 2026-11-12): nem todo golpe — uma chance por golpe físico que acerta,
  // com intervalo mínimo; ele salta do ombro ou do chão, morde e volta (combat/companion.js)
  // Cindy — TIROS DE AVISO (cânone, bônus de aliado: quando o aliado ataca, ela atira junto no mesmo alvo — dano extra
  // mesmo se o aliado errar): no jogo, os golpes físicos dela têm passive.chance de puxar um tiro do Fuzil Baixo logo
  // depois (passive.damage, sem defesa: é o tiro de aviso), com intervalo mínimo passive.interval
  warningShots: {
    onMeleeHit({ attacker, victim, dealt, passive, world }) {
      if (!(dealt > 0) || !victim || victim.state === 'ko' || !world) return;
      const now = world.time;
      const chance = (passive.chance ?? 0.35) * (attacker.findBuff && attacker.findBuff('mask') ? 1.6 : 1); // com a máscara, dançando, atira mais
      if (now < (attacker._warnShotAt ?? -99) || Math.random() > chance) return;
      attacker._warnShotAt = now + (passive.interval ?? 1.2);
      world.after(passive.delay ?? 0.14, () => {
        if (victim.state === 'ko' || attacker.state === 'ko') return;
        const from = attacker.rig && attacker.rig.muzzle ? attacker.rig.muzzle.getWorldPosition(victim.chestPos().clone()) : attacker.chestPos();
        world.fx.tracer(from, victim.chestPos(), { color: 0xffe0b0, life: 0.1, width: 0.04 });
        world.audio.play('rifleShot', { volume: 0.55, pitch: 1.25 });
        const n = passive.damage ?? 8;
        victim.takeDamage(n);
        world.fx.burst(victim.chestPos(), { count: 5, color: 0xc01828, speed: 1.6, life: 0.3, size: 0.1 });
        world.onHit && world.onHit(attacker, victim, n, { kind: 'ranged', passive: 'warningShots' });
      });
    },
  },
  companionAttack: {
    onMeleeHit({ attacker, victim, dealt, passive }) {
      if (dealt > 0 && victim && victim.state !== 'ko') companionStrike(attacker, victim, passive);
    },
  },
  // Artemis — DEVORAR (cânone: termina uma vítima que está morrendo e ganha vida temporária): o golpe físico em quem já
  // está com pouca vida (passive.below) a cura de uma parte do dano (o número é PROPOSTA)
  devour: {
    onMeleeHit({ attacker, victim, dealt, passive, world }) {
      if (!(dealt > 0) || attacker.state === 'ko' || !victim || victim.health > victim.maxHealth * (passive.below ?? 0.3)) return;
      const heal = Math.round(dealt * (passive.ratio ?? 0.5));
      attacker.health = Math.min(attacker.maxHealth, attacker.health + heal);
      world.fx.burst(attacker.chestPos(), { count: 8, color: 0xc01828, speed: 1.4, life: 0.45, size: 0.14 });
      if (!attacker.devourTold || world.time - attacker.devourTold > 4) { attacker.devourTold = world.time; attacker.notify(passive.label || 'DEVORAR', true); }
    },
  },
  // Kemi — Sede de Vingança (o poder de intenção da Lena no corpo dela): ao cair abaixo de passive.below de vida pela
  // primeira vez no round, revida com tudo — mais dano e velocidade por um tempo e sanidade de volta
  revenge: {
    onHitTaken({ victim, dealt, passive, world }) {
      if (!(dealt > 0) || victim.state === 'ko' || victim.health <= 0 || victim.revengeUsed) return;
      if (victim.health / victim.maxHealth > (passive.below ?? 0.3)) return;
      victim.revengeUsed = true;
      const d = passive.duration ?? 8;
      victim.addBuff({ type: 'revenge', name: passive.label ?? 'SEDE DE VINGANÇA', time: d, duration: d, mult: passive.mult ?? 1.3, affects: ['melee', 'ranged', 'ability'], speedMult: passive.speedMult ?? 1.1 });
      victim.energy = Math.min(victim.maxEnergy, victim.energy + (passive.energy ?? 35));
      victim.notify(passive.label ?? 'SEDE DE VINGANÇA', true);
      world.fx.burst(victim.chestPos(), { count: 26, color: 0xe8c070, speed: 4, life: 0.5, size: 0.18 });
      world.fx.ring(victim.pos.clone().setY(0.06), { color: 0xe8c070, radius: 2, life: 0.5 });
    },
  },
  // Xande — Gladiador Paranormal: cada golpe físico que acerta devolve um pouco de sanidade
  paranormalGladiator: {
    onMeleeHit({ attacker, passive }) {
      attacker.addEnergy && attacker.addEnergy(passive.energy ?? 2);
    },
  },
  // Dalmo — Golpes de Arena: o finalizador que entra emenda uma cabeçada (lido em Fighter, no acerto do golpe físico)
  // Guizo — Desacelerar Impacto: o tempo em volta dele desacelera o que vem voando (projéteis doem menos)
  slowImpact: {
    damageTakenMod({ kind, passive }) {
      return kind === 'ranged' ? passive.mult ?? 0.85 : 1;
    },
  },
  // Carniçal — Corpo Fechado (wiki: "imune a qualquer dano balístico"): bala comum mal entra (o.ballistic, projectiles.js)
  closedBody: {
    damageTakenMod({ passive, o }) {
      return o && o.ballistic ? passive.mult ?? 0.4 : 1;
    },
  },
  // Carniçal — Olhar ao Agressor (wiki "Carniçal Preto da Morte"): encara quem o feriu e o controla por um instante
  aggressorGaze: {
    onHitTaken({ attacker, victim, kind, dealt, passive, world, applyHit }) {
      if (kind !== 'melee' || !(dealt > 0) || !attacker || attacker.state === 'ko' || victim.state === 'ko') return;
      if (world.time < (victim.aggressorGazeReadyAt || 0) || Math.random() >= (passive.chance ?? 0.25)) return;
      victim.aggressorGazeReadyAt = world.time + (passive.cooldown ?? 12);
      startSelfHarmTrance(world, victim, attacker, {
        id: 'aggressorGaze',
        label: 'OLHAR AO AGRESSOR',
        color: victim.def.energyColor,
        element: 'morte',
        trance: passive.trance ?? 0.8,
        hits: 1,
        damage: passive.damage ?? 20,
      }, applyHit);
    },
  },
  // Guizo — Eu Já Sabia: resistência mental (rituais e golpes de Conhecimento doem menos)
  // Xande — LÂMINA MALDITA (cânone: com Amaldiçoar Arma, ataca com a arma usando o Ocultismo): com a arma amaldiçoada,
  // os golpes físicos pesam mais (PROPOSTA: o número)
  cursedBlade: {
    damageMod({ attacker, kind, passive }) {
      return attacker && kind === 'melee' && attacker.findBuff && attacker.findBuff('curse') ? passive.mult ?? 1.15 : 1;
    },
  },
  // BÊNÇÃO MALDITA DISCENTE (Gal Sal, cânone: conhece o resultado das 5 próximas tentativas e reorganiza os sucessos):
  // os passive.hits primeiros golpes físicos que acertam em cada round já "sabiam" que iam acertar — crítico (×mult)
  cursedBlessing: {
    damageMod({ attacker, victim, kind, passive }) {
      const max = passive.hits ?? 5;
      if (kind !== 'melee' || !attacker || !victim || victim.state === 'block' || (attacker.blessingUsed || 0) >= max) return 1;
      attacker.blessingUsed = (attacker.blessingUsed || 0) + 1;
      attacker.notify(`BÊNÇÃO MALDITA ${attacker.blessingUsed}/${max}`, true);
      return passive.mult ?? 1.3;
    },
  },
  // IMORTALIDADE (Kian, cânone: virou uma entidade de Conhecimento; a Lâmina de Sangue na testa só o desacordou):
  // uma vez por PARTIDA o golpe que o mataria o derruba e ele levanta com passive.hp da vida (Fighter.takeDamage)
  immortality: {},
  // O ESTIGMA (classe SACRIFÍCIO — dono, 2026-12-12; PROPOSTA a partir do Hexatombe: cada sacrifício carrega na pele o
  // estigma das emoções que o Diabo escolheu, e o poder dele aflora no desespero): com a vida abaixo de passive.below o
  // estigma ACENDE e todo o dano dele sobe passive.mult enquanto a vida estiver baixa (o aviso sai cada vez que acende)
  stigma: {
    damageMod({ attacker, passive, world }) {
      if (!attacker || attacker.health > attacker.maxHealth * (passive.below ?? 0.35)) return 1;
      if (!attacker.stigmaLit) {
        attacker.stigmaLit = true;
        const name = attacker.def.sacrifice && attacker.def.sacrifice.stigma;
        attacker.notify(name ? `ESTIGMA ${name.toUpperCase()}` : 'O ESTIGMA ACENDE', true);
        if (world) world.fx.burst(attacker.chestPos(), { count: 26, color: 0xb01020, speed: 2.6, up: 1.2, life: 0.7, size: 0.2 });
      }
      return passive.mult ?? 1.15;
    },
    // curou (ou começou outro round com a vida cheia): o estigma apaga e o aviso volta a valer
    tick(f, passive) { if (f.stigmaLit && f.health > f.maxHealth * (passive.below ?? 0.35)) f.stigmaLit = false; },
  },
  iKnewIt: {
    damageTakenMod({ element, passive, o }) {
      return element === 'conhecimento' || (o && o.element === 'conhecimento') ? passive.mult ?? 0.85 : 1;
    },
  },
  // Guizo (disfarce alienígena) — Leitura: a faca de Conhecimento LÊ o alvo a cada golpe (recebe mais dano por pouco
  // tempo); lido no Fighter
  mindRead: {},
  // Kian — A Escrita (kianPowers.js): lido no Fighter e nos projéteis/rituais dele
  kianScript: {},
  arenaBlows: {},
  // Colosso — Pressão Atmosférica das Manoplas: onda de pressão em todo soco; finalizador atordoa (lido em Fighter)
  atmosphericPressure: {},
  meleeDrain: {
    onMeleeHit({ attacker, victim, strike, dealt, attempted, passive, world }) {
      // passive.whileBuff: só vale com o estado ligado (Gal: Ativar Ereshkigal liga a cura que cobra sanidade por alguns s)
      if (passive.whileBuff && !(attacker.findBuff && attacker.findBuff(passive.whileBuff))) return;
      const { heal, energyRemoved } = computeDrain({
        X: attempted ?? strike.damage,
        Y: strike.heal ?? passive.heal ?? 0,
        dealt,
        energyRatio: passive.energyRatio ?? 1.5,
      });
      // inimigo nocauteado pelo golpe não se recupera
      if (heal <= 0 || victim.state === 'ko' || victim.health <= 0) return;
      victim.heal(heal); // a cura é NO INIMIGO...
      const removed = victim.drainEnergy(energyRemoved); // ...que paga com sanidade
      if (passive.giveEnergyToAttacker) attacker.addEnergy(removed);
      world.onDrain && world.onDrain(attacker, victim, heal, removed);
    },
  },
};

// Valida a configuração no carregamento (avisa no console).
export function validatePassives(def) {
  const problems = [];
  for (const p of def.passives || []) {
    if (!PASSIVES[p.type]) problems.push(`${def.id}: passiva desconhecida "${p.type}"`);
    if (p.type === 'meleeDrain') {
      def.melee.strikes.forEach((s, i) => {
        if (!(s.heal < s.damage)) problems.push(`${def.id}: golpe ${i + 1} tem Y (${s.heal}) >= X (${s.damage})`);
      });
    }
  }
  return problems;
}
