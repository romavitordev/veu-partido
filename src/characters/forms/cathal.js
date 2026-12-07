// CATHAL (forma do Aed; id: cathal). Não aparece na seleção: é a SEGUNDA FICHA de "Aed · Cathal · Tadg" — quem está na
// frente passa a vez com R2 + × (o próximo da roda) ou chama o anterior com △ + L2 (characters/aed.js → trioSwaps).
// Cânone (wiki "Cathal"; A Vigília ep. 1–2): soldado do Exército Real em Treb Ciach, de MEIA-IDADE, CARECA, CORPULENTO,
// o CAVANHAQUE RUIVO meio grisalho e o BIGODE de pontas curvadas; simpático e BOM COZINHEIRO — caçou e preparou uma
// COSTELETA DE PORCO a noite inteira para dar à Maedb e o presente não foi escolhido, o que o deixou IRRITADO e
// acusatório (achou que o ritual do Mael não tinha funcionado). Foi arrastado pelos Afogados para o pântano no ep. 2.
// O uniforme do Exército Real (manto amarelo e azul, cota de malha, gambesão), o elmo prateado e a BOLSINHA no cinto.
// PROPOSTA de jogo (marcada): o CUTELO de açougueiro (a arte não mostra arma; ele caçou e carneou o porco), o agarrão, a
// costeleta como cura, o presente recusado como fúria, os golpes, os números e o especial.
import base, { trioSwaps } from '../aed.js';

const RUST = 0xc8603a; // o ruivo do cavanhaque
const STEEL = 0xc8ccd0;
const BONE = 0xe8dcc0;

export default {
  ...base,
  id: 'cathal',
  form: true,
  baseId: 'aed',
  name: 'CATHAL',
  cardName: undefined,
  model: 'cathal',
  color: '#c8603a',
  element: 'sangue', // PROPOSTA: a força bruta e o sangue do porco carneado
  energyColor: RUST,
  info: {
    weapon: 'O cutelo de açougueiro e as mãos grandes',
    style: 'O soldado corpulento: cutiladas pesadas, o agarrão de urso e a costeleta de porco no meio da luta; aguenta mais que os outros dois',
    identity: 'Cathal, o soldado cozinheiro do Exército Real (ficha do trio)',
    tagline: 'Passei a noite inteira nessa costeleta!',
  },
  stats: { ...base.stats, moveSpeed: 7.0, attackSpeed: 0.92 }, // pesado (PROPOSTA)
  anims: { ...base.anims, idle: 'idle_aguiar', victory: 'vic_cathal', block: 'block_weapon' },
  chargeFx: { style: 'default', color: RUST },
  dodge: { style: 'default', distance: 4.2 },

  // o CUTELO DE AÇOUGUEIRO (PROPOSTA): cutiladas curtas e pesadas, a barriga e o ombro no meio
  melee: {
    name: 'Cutelo do Cozinheiro',
    strikes: [
      { name: 'Cutilada', anim: 'slash_h', dur: 0.38, active: [0.13, 0.22], damage: 32, range: 1.9, arc: 120, knockback: 1.5, lunge: 0.9, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL } },
      { name: 'Volta do Cutelo', anim: 'slash_h_back', dur: 0.38, active: [0.13, 0.22], damage: 32, range: 1.9, arc: 120, knockback: 1.5, lunge: 0.8, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, flip: true } },
      { name: 'Barrigada', anim: 'shoulder_bash', dur: 0.36, active: [0.12, 0.21], damage: 30, range: 1.6, arc: 100, knockback: 2.2, lunge: 1.0, guardCrush: 16, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Carneia', anim: 'slash_finisher', dur: 0.62, active: [0.28, 0.4], damage: 58, range: 2.0, arc: 100, lunge: 1.4, finisher: 'launch', hitstop: 0.11, sound: 'slashFinal', hitSound: 'axeHit', impactScale: 1.4, trail: { color: STEEL, big: true } },
    ],
    up: { name: 'Cutelo para Cima', anim: 'slash_up', dur: 0.46, active: [0.16, 0.28], damage: 38, range: 1.9, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Na Tábua', anim: 'slash_d', dur: 0.5, active: [0.2, 0.31], damage: 44, range: 1.9, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'axeHit', impactScale: 1.3, trail: { color: STEEL, roll: 1.2 } },
    forward: { name: 'Avalanche', anim: 'shoulder_charge', dur: 0.46, active: [0.14, 0.27], damage: 36, range: 1.9, arc: 110, knockback: 3.2, guardCrush: 24, motion: [{ t: [0, 0.24], fwd: 5.0, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Recua e Corta', anim: 'slash_v', dur: 0.52, active: [0.28, 0.38], damage: 36, range: 1.9, arc: 80, knockback: 2.2, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.2 }], sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, roll: 1.5 } },
    side: { name: 'Cutilada Larga', anim: 'slash_h', dur: 0.44, active: [0.14, 0.26], damage: 30, range: 2.0, arc: 160, knockback: 1.9, motion: [{ t: [0, 0.22], side: 2.0 }], sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, wide: true } },
    air: { name: 'Cutelo do Alto', anim: 'air_slash', dur: 0.44, active: [0.15, 0.3], damage: 36, range: 1.9, arc: 110, knockback: 3, slam: 16, vertical: 2.0, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, roll: 1.4 } },
  },

  // □ O OSSO DA COSTELETA (PROPOSTA): o que sobrou do presente recusado, arremessado com raiva
  ranged: {
    name: 'Osso da Costeleta',
    type: 'projectile',
    anim: 'throw_r',
    origin: 'chest',
    windup: 0.2,
    recovery: 0.26,
    count: 1,
    interval: 0,
    damage: 22,
    range: 16,
    speed: 28,
    radius: 0.32,
    spread: 0,
    knockback: 1.2,
    hitstun: 0.42,
    cooldown: 1.1,
    energyCost: 0,
    visual: 'druidStone',
    color: BONE,
    sound: 'swing',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ ABRAÇO DO COZINHEIRO (PROPOSTA): o soldado corpulento agarra pela cintura, aperta duas vezes e joga no chão
      id: 'abracoCozinheiro',
      name: 'Abraço do Cozinheiro',
      input: 'carga+physical',
      type: 'arenaGrab',
      description: 'Avança e agarra o adversário num abraço de urso: duas cabeçadas apertando e o joga de costas no chão. Não dá para defender, só esquivar.',
      energyCost: 28,
      cooldown: 12,
      windup: 0.32,
      range: 1.8,
      lunge: 6.5,
      hold: 1.0,
      blows: 2,
      blowAnims: ['headbutt', 'headbutt'],
      blowDamage: 16,
      final: 'slam',
      finalDamage: 48,
      label: 'ABRAÇO DE URSO!',
      color: RUST,
      ai: { when: 'close', max: 2.2 },
    },
    {
      // R2 + △ A COSTELETA DE PORCO (cânone: ele caçou e preparou a noite inteira para dar à Maedb) — já que não foi
      // escolhida, ele mesmo come
      id: 'costeleta',
      name: 'A Costeleta de Porco',
      input: 'block+carga',
      type: 'healOverTime',
      description: 'O presente não foi escolhido, então ele mesmo come: tira a costeleta da bolsinha e recupera vida por 3 s.',
      energyCost: 24,
      cooldown: 20,
      heal: 110,
      duration: 3,
      style: 'mist',
      color: RUST,
      ai: { when: 'hurt' },
    },
    {
      // △ + □ O PRESENTE RECUSADO (cânone: ficou irritado e acusatório quando o presente não foi escolhido)
      id: 'presenteRecusado',
      name: 'O Presente Recusado',
      input: 'carga+ranged',
      type: 'selfBuff',
      buffType: 'presenteRecusado',
      label: 'IRRITADO',
      anim: 'breath',
      animTime: 0.45,
      sound: 'ritual',
      description: '"O ritual não funcionou!" Fica irritado de verdade: por 7 s bate 20% mais forte e não é interrompido pelos golpes pequenos.',
      energyCost: 20,
      cooldown: 16,
      duration: 7,
      damageMult: 1.2,
      armor: 2,
      redAura: true,
      color: RUST,
      ai: { when: 'close' },
    },
    ...trioSwaps('cathal'),
  ],

  // A COSTELETA DO SAMHAIN (PROPOSTA; specials/cinematicCombo.js): carneia o adversário como carneou o porco — a
  // barrigada, as cutiladas na tábua e a última, de cima, com as duas mãos
  special: {
    name: 'A Costeleta do Samhain',
    banner: 'Passei a noite inteira nessa costeleta!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: RUST,
    sound: 'specialStart',
    prepare: { anim: 'breath', time: 0.35 },
    dash: { speed: 20, maxTime: 0.55, contact: 1.8 },
    standOff: 1.3,
    hits: [
      { t: 0.2, anim: 'shoulder_bash', dur: 0.36, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', victimAnim: 'stagger', push: 0.08 },
      { t: 0.6, anim: 'slash_h', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'axeHit', push: 0.05 },
      { t: 0.95, anim: 'slash_h_back', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'axeHit', push: 0.05 },
      { t: 1.3, anim: 'slash_d', dur: 0.4, share: 0.14, fx: { kind: 'slash' }, sound: 'axeHit', push: 0.08 },
      { t: 1.85, anim: 'slash_v', dur: 0.5, share: 0.44, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'E NINGUÉM ESCOLHEU A MINHA!' },
    ],
    bannerAt: 0.15,
    length: 2.6,
  },

  // v6.1.0: cada um do trio vira a SUA Assombração (forms/vigilia_ghosts.js)
  awakening: { name: 'Assombração de Cathal', banner: 'Ninguém escolheu a minha costeleta...', type: 'maskTransform', form: 'cathal_assombracao', formBanner: 'A ASSOMBRAÇÃO DE CATHAL', sound: 'fearGaze', tint: 0x9ad8ff, duration: 0, bonusHealth: 100, color: 0x9ad8ff, chain: true },
  passives: [
    { type: 'thickSkin', knockback: 0.75, chip: 0.7, guard: 0.8 }, // CORPULENTO: empurra menos e a defesa gasta menos (PROPOSTA)
  ],
};
