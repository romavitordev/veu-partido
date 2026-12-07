// TADG (forma do Aed; id: tadg). Não aparece na seleção: é a TERCEIRA FICHA de "Aed · Cathal · Tadg" — quem está na frente
// passa a vez com R2 + × (o próximo da roda) ou chama o anterior com △ + L2 (characters/aed.js → trioSwaps).
// Cânone (wiki "Tadg"; A Vigília ep. 1–3): soldado do Exército Real em Treb Ciach, de MEIA-IDADE, a BARBA CHEIA escura e a
// expressão SÉRIA; de POUCAS PALAVRAS, com um ar quase de SUPERIORIDADE sobre os companheiros. Morto por uma Assombração
// na noite do Samhain (ep. 3). O uniforme do Exército Real (o manto amarelo e azul forrado de pele branca, a cota de
// malha, o gambesão), o elmo de metal com abas e a ESPADA NA BAINHA presa ao cinto e ao boldrié.
// PROPOSTA de jogo (marcada): os golpes de espada, a guarda, o olhar de cima, os números e o especial.
import base, { trioSwaps } from '../aed.js';

const SKY = 0x3a8ab8; // o azul do manto
const STEEL = 0xc8ccd0;

export default {
  ...base,
  id: 'tadg',
  form: true,
  baseId: 'aed',
  name: 'TADG',
  cardName: undefined,
  model: 'tadg',
  color: '#3a8ab8',
  element: 'conhecimento', // PROPOSTA: a disciplina do soldado que se acha acima dos outros
  energyColor: SKY,
  info: {
    weapon: 'A espada do Exército Real',
    style: 'O duelista sério: cortes limpos e longos, a guarda que devolve o golpe e o olhar de cima que deixa o adversário exposto',
    identity: 'Tadg, o soldado de poucas palavras do Exército Real (ficha do trio)',
    tagline: 'Hm.',
  },
  stats: { ...base.stats, moveSpeed: 7.7, attackSpeed: 1.0 },
  anims: { ...base.anims, idle: 'idle_fist', victory: 'vic_tadg', block: 'block_weapon' },
  chargeFx: { style: 'default', color: SKY },
  dodge: { style: 'default', distance: 4.6 },

  // a ESPADA DO EXÉRCITO REAL (a bainha é cânone): cortes longos e sem floreio
  melee: {
    name: 'Espada do Exército Real',
    strikes: [
      { name: 'Corte Reto', anim: 'slash_h', dur: 0.3, active: [0.1, 0.18], damage: 27, range: 2.2, arc: 110, knockback: 0.9, lunge: 1.0, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL } },
      { name: 'Corte de Volta', anim: 'slash_h_back', dur: 0.3, active: [0.1, 0.18], damage: 27, range: 2.2, arc: 110, knockback: 1.0, lunge: 0.9, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, flip: true } },
      { name: 'Estocada', anim: 'thrust', dur: 0.32, active: [0.11, 0.19], damage: 30, range: 2.5, arc: 50, knockback: 1.4, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Corte de Cima', anim: 'slash_v', dur: 0.4, active: [0.16, 0.25], damage: 34, range: 2.2, arc: 70, knockback: 1.8, lunge: 1.0, guardCrush: 20, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, roll: 1.55 } },
      { name: 'Golpe do Soldado Real', anim: 'slash_finisher', dur: 0.56, active: [0.24, 0.36], damage: 54, range: 2.3, arc: 100, lunge: 1.4, finisher: 'launch', hitstop: 0.11, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.4, trail: { color: SKY, big: true } },
    ],
    up: { name: 'Espada de Baixo', anim: 'slash_up', dur: 0.42, active: [0.15, 0.27], damage: 34, range: 2.2, arc: 110, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Espada no Chão', anim: 'knife_final', dur: 0.46, active: [0.16, 0.27], damage: 38, range: 2.0, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, roll: 1.4 } },
    forward: { name: 'Avanço Reto', anim: 'thrust', dur: 0.44, active: [0.14, 0.26], damage: 34, range: 2.5, arc: 60, knockback: 2.4, motion: [{ t: [0, 0.24], fwd: 5.2, stopClose: true }], sound: 'blade', hitSound: 'bladeHit' },
    back: { name: 'Recua e Corta', anim: 'slash_v', dur: 0.5, active: [0.26, 0.36], damage: 32, range: 2.2, arc: 80, knockback: 2.0, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.6 }], sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, roll: 1.5 } },
    side: { name: 'Corte de Passagem', anim: 'slash_h', dur: 0.4, active: [0.12, 0.22], damage: 28, range: 2.2, arc: 150, knockback: 1.5, motion: [{ t: [0, 0.24], side: 2.2 }], sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, wide: true } },
    air: { name: 'Espada do Alto', anim: 'air_slash', dur: 0.42, active: [0.16, 0.3], damage: 32, range: 2.1, arc: 100, knockback: 3, slam: 14, vertical: 2.2, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 1.3 } },
  },

  // □ A FACA DO CINTO (PROPOSTA): sem arco, joga a faca curta reto e sem dizer nada
  ranged: {
    name: 'Faca do Cinto',
    type: 'projectile',
    anim: 'throw_r',
    origin: 'chest',
    windup: 0.16,
    recovery: 0.22,
    count: 1,
    interval: 0,
    damage: 19,
    range: 20,
    speed: 38,
    radius: 0.28,
    spread: 0,
    knockback: 0.7,
    hitstun: 0.36,
    cooldown: 0.9,
    energyCost: 0,
    visual: 'knife',
    color: STEEL,
    sound: 'swing',
    hitSound: 'bladeHit',
  },

  abilities: [
    {
      // R2 + △ GUARDA DO EXÉRCITO (PROPOSTA): a espada erguida na frente — o golpe que vier é desviado e ele devolve
      id: 'guardaReal',
      name: 'Guarda do Exército',
      input: 'block+carga',
      type: 'arenaCounterStance',
      description: 'Ergue a espada na guarda do Exército Real: um golpe físico ou habilidade que chegar de frente é desviado e ele devolve com dois cortes e a estocada. Não segura projéteis nem especiais; no vazio, fica aberto.',
      window: [0.06, 0.7],
      recovery: 0.4,
      reach: 2.6,
      energyCost: 16,
      cooldown: 8,
      damage: 46,
      range: 2.6,
      color: SKY,
      label: 'GUARDA!',
      riposte: {
        windup: 0.06,
        range: 2.6,
        lunge: 4,
        hold: 0.45,
        blows: 2,
        blowAnims: ['slash_h', 'slash_h_back'],
        blowDamage: 17,
        final: 'throw',
        finalDamage: 28,
        label: 'DESVIADO.',
        color: SKY,
      },
      ai: { when: 'close' },
    },
    {
      // △ + ○ CORTE DO SOLDADO REAL (PROPOSTA): recua a espada com as duas mãos e desce reto, sem dizer nada
      id: 'corteReal',
      name: 'Corte do Soldado Real',
      input: 'carga+physical',
      type: 'heavyBlow',
      description: 'Recua a espada com as duas mãos e desce reto: alcance longo, quebra a defesa e derruba. Aguenta um golpe pequeno depois de firmar os pés; errar deixa ele aberto.',
      energyCost: 26,
      cooldown: 11,
      anim: 'slash_v',
      duration: 1.0,
      armorFrom: 0.25,
      impact: 0.6,
      step: 5,
      range: 2.6,
      arc: 60,
      damage: 80,
      knockback: 3.8,
      guardCrush: 60,
      whiffRecovery: 0.5,
      color: SKY,
      ai: { when: 'opening', max: 2.6 },
    },
    {
      // △ + □ OLHAR DE CIMA (cânone: o ar quase de superioridade sobre os companheiros) — mede o adversário de cima
      id: 'olharDeCima',
      name: 'Olhar de Cima',
      input: 'carga+ranged',
      type: 'analyze',
      buffType: 'olharTadg',
      label: 'MEDIDO (TADG)',
      description: 'Olha o adversário de cima a baixo, sem dizer nada: por 7 s ele recebe 15% a mais de dano.',
      energyCost: 18,
      cooldown: 15,
      range: 14,
      duration: 7,
      takenMult: 1.15,
      color: SKY,
      ai: { when: 'far', min: 3 },
    },
    ...trioSwaps('tadg'),
  ],

  // POUCAS PALAVRAS (PROPOSTA; specials/cinematicCombo.js): quatro cortes limpos, sem um grito — e a estocada final
  special: {
    name: 'Poucas Palavras',
    banner: 'Hm.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: SKY,
    sound: 'specialStart',
    prepare: { anim: 'block_weapon', time: 0.3 },
    dash: { speed: 26, maxTime: 0.45, contact: 2.0 },
    standOff: 1.5,
    hits: [
      { t: 0.2, anim: 'slash_h', dur: 0.3, share: 0.13, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 0.52, anim: 'slash_h_back', dur: 0.3, share: 0.13, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 0.84, anim: 'slash_v', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', victimAnim: 'stagger', push: 0.06 },
      { t: 1.2, anim: 'slash_up', dur: 0.36, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.06 },
      { t: 1.75, anim: 'thrust', dur: 0.45, share: 0.46, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'Saia da frente.' },
    ],
    bannerAt: 0.15,
    length: 2.5,
  },

  // v6.1.0: cada um do trio vira a SUA Assombração (forms/vigilia_ghosts.js)
  awakening: { name: 'Assombração de Tadg', banner: 'O pântano não me segurou.', type: 'maskTransform', form: 'tadg_assombracao', formBanner: 'A ASSOMBRAÇÃO DE TADG', sound: 'fearGaze', tint: 0x9ad8ff, duration: 0, bonusHealth: 100, color: 0x9ad8ff, chain: true },
  passives: [
    { type: 'resistant', mult: 0.93, kinds: ['melee'] }, // A COTA DE MALHA bem cuidada: um pouco menos de dano físico (PROPOSTA)
  ],
};
