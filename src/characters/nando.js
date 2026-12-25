// NANDO SALLES (id: nando) — Transtornados + classe Sacrifícios. Wiki "Nando Salles" (lida em 2026-12-25): influenciador de
// finanças, vendia curso, investia em cripto e apostava nas lutas ilegais do Colosso; o sacrifício do ORGULHO, DESPREZO E
// ARROGÂNCIA. Sabe que quem o matar de dia herda o estigma, então provoca todo mundo e bate no rosto do Dalmo pedindo o soco.
// Entrou escondido na mansão e atirou no Henri pelas costas; perdeu o braço e a Kemi o matou com a própria pistola.
// Poder de Sacrifício: ARROGÂNCIA DIABÓLICA (desafia o alvo; recusar custa sanidade). Arsenal: a PISTOLA TRANSTORNADA.
// PROPOSTA: o elemento, os golpes, a Aposta Alta (o gráfico), Cala e Pega, a cena do especial e todos os números.
// Modelo: public/models/nando.glb; a pistola em models/transtornadosProps.js; os poderes em combat/nandoPowers.js.
const GOLD = 0xd6a344;
const BLUE = 0x3f8fd8; // as pontas do cabelo
const BLOOD = 0xb0141a;
const TAPA = { sound: 'swing', hitSound: 'punch' };
const KICK = { sound: 'kick', hitSound: 'kick' };

export default {
  id: 'nando',
  name: 'NANDO SALLES',
  model: 'nando',
  color: '#3f8fd8',
  origin: 'Transtornados',
  teams: ['Sacrifícios'],
  sacrifice: { stigma: 'do Orgulho', team: 'Transtornados' },
  element: 'sangue', // PROPOSTA: o elemento da equipe
  energyColor: BLUE,
  info: {
    weapon: 'A Pistola Transtornada, enrolada em arame farpado dourado',
    style: 'Provoca, aposta a própria vida e atira pelas costas: quem ignora o desafio dele paga com a sanidade',
    identity: 'O sacrifício dos Transtornados, do Orgulho, Desprezo e Arrogância',
    tagline: 'Bate. Eu quero ver você ter coragem.',
  },
  stats: { moveSpeed: 7.8, attackSpeed: 1.02 },
  anims: { idle: 'idle_nando', run: 'run', charge: 'charge', victory: 'vic_nando', block: 'block' },
  chargeFx: { style: 'default', color: BLUE },
  dodge: { style: 'default', distance: 5.0 },

  melee: { // briga de quem nunca brigou: tapa, empurrão e sapato
    name: 'Tapa na Cara',
    strikes: [
      { name: 'Tapinha', anim: 'jab', dur: 0.25, active: [0.07, 0.14], damage: 21, range: 1.75, arc: 110, knockback: 0.6, lunge: 1.2, hand: 'L', ...TAPA },
      { name: 'Tapa na cara', anim: 'hook_r', dur: 0.3, active: [0.1, 0.18], damage: 26, range: 1.8, arc: 130, knockback: 0.8, lunge: 1.1, hand: 'R', ...TAPA },
      { name: 'Sai da frente', anim: 'shove', dur: 0.34, active: [0.12, 0.2], damage: 25, range: 1.7, arc: 100, knockback: 1.3, lunge: 1.0, ...TAPA, hitSound: 'heavyPunch' },
      { name: 'Sapato italiano', anim: 'kick_front', dur: 0.36, active: [0.13, 0.22], damage: 30, range: 1.95, arc: 90, knockback: 1.4, lunge: 1.0, ...KICK },
      { name: 'Coronhada dourada', anim: 'cross', dur: 0.5, active: [0.19, 0.29], damage: 54, range: 1.9, arc: 100, lunge: 1.5, finisher: 'launch', hitstop: 0.1, guardCrush: 14, hand: 'R', sound: 'slashFinal', hitSound: 'heavyPunch', impactScale: 1.5 },
    ],
    up: { name: 'Queixo erguido', anim: 'uppercut', dur: 0.4, active: [0.13, 0.23], damage: 35, range: 1.85, arc: 115, lunge: 0.9, finisher: 'launchHigh', launcher: true, hand: 'R', ...TAPA, hitSound: 'heavyPunch' },
    down: { name: 'Pisa no fracassado', anim: 'stomp', dur: 0.5, active: [0.2, 0.3], damage: 40, range: 1.85, arc: 120, lunge: 0.8, finisher: 'knockdown', otg: true, ...KICK, hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.5 },
    forward: { name: 'Abre caminho', anim: 'shoulder_bash', dur: 0.42, active: [0.14, 0.26], damage: 31, range: 1.9, arc: 100, knockback: 2.4, motion: [{ t: [0, 0.24], fwd: 5, stopClose: true }], ...TAPA, hitSound: 'heavyPunch' },
    back: { name: 'Amassou a camisa', anim: 'hook_l', dur: 0.46, active: [0.22, 0.31], damage: 28, range: 1.85, arc: 130, knockback: 2.2, iframes: [0, 0.19], motion: [{ t: [0, 0.19], back: 2.7 }], ...TAPA },
    side: { name: 'De lado', anim: 'side_kick', dur: 0.38, active: [0.12, 0.22], damage: 28, range: 1.95, arc: 130, knockback: 1.5, motion: [{ t: [0, 0.2], side: 2.7 }], ...KICK },
    air: { name: 'De cima, como sempre', anim: 'air_kick', dur: 0.42, active: [0.14, 0.3], damage: 32, range: 1.9, arc: 110, knockback: 2.8, slam: 14, vertical: 2.2, ...KICK },
  },

  ranged: {
    name: 'Pistola Transtornada',
    description: 'A pistola enrolada em arame dourado: dois tiros rápidos. Pelas costas eles doem mais.',
    type: 'projectile', anim: 'point', showProp: 'pistol', origin: 'chest',
    windup: 0.2, recovery: 0.28, count: 2, interval: 0.13, damage: 15, range: 26, speed: 84, radius: 0.27, spread: 0,
    knockback: 0.8, hitstun: 0.28, cooldown: 2.0, energyCost: 0, visual: 'bullet', color: 0xffd27a, sound: 'sniper', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ ARROGÂNCIA DIABÓLICA (cânone: o Poder de Sacrifício)
      id: 'arroganciaDiabolica', name: 'Arrogância Diabólica', input: 'carga+ranged', type: 'desafio', label: 'VEM ME BATER',
      description: 'Desafia o adversário: ele tem 5 s para acertar o Nando. Se não acertar, a vergonha queima e leva um pedaço grande da sanidade dele.',
      energyCost: 24, cooldown: 15, windup: 0.42, range: 14, duration: 5, drain: 34, damage: 26, shame: 0.7, color: BLOOD, ai: { when: 'far', min: 2.6 },
    },
    {
      // △ + L2 BATE AQUI (cânone: quem mata o sacrifício de dia fica com o estigma dele)
      id: 'bateAqui', name: 'Bate Aqui', input: 'carga+dodge', type: 'bateAqui', label: 'AGORA O ESTIGMA É SEU',
      description: 'Oferece o rosto por um instante. O golpe quase não dói e o estigma passa para quem bateu: sangra, perde sanidade e cambaleia.',
      energyCost: 20, cooldown: 13, duration: 1.15, reach: 4.2, takenMult: 0.25, drain: 16, stun: 0.8, damage: 18, bleed: { dps: 6, duration: 4 }, color: BLOOD, ai: { max: 3.4 },
    },
    {
      // R2 + △ APOSTA ALTA (PROPOSTA: ele vivia de aposta e de cripto)
      id: 'apostaAlta', name: 'Aposta Alta', input: 'block+carga', type: 'apostaAlta',
      description: 'Aposta um pouco da própria vida. Se acertar um golpe em 5 s, recebe o dobro de volta e bate mais forte; se não acertar, quebra.',
      energyCost: 16, cooldown: 16, stake: 45, duration: 5, minHit: 12, win: { mult: 1.18, time: 6 }, color: 0x39c878, ai: { max: 4 },
    },
    {
      // △ + ○ PELAS COSTAS (cânone: entrou de fininho na mansão e atirou no Henri por trás)
      id: 'pelasCostas', name: 'Pelas Costas', input: 'carga+physical', type: 'pelasCostas',
      description: 'Joga dinheiro para o alto, some no meio das notas e reaparece atrás do adversário, já atirando.',
      energyCost: 26, cooldown: 12, vanish: 0.16, gone: 0.2, aim: 0.24, distance: 2.4, range: 4.2, damage: 52, color: GOLD,
    },
    {
      // R2 + × CALA E PEGA (PROPOSTA): o maço de notas na cara
      id: 'calaEPega', name: 'Cala e Pega', input: 'block+jump', type: 'calaEPega',
      description: 'Joga um maço de notas na cara de quem está perto: tapa a vista, trava por um instante e abre espaço.',
      energyCost: 16, cooldown: 9, windup: 0.24, range: 3.6, arc: 90, damage: 20, stun: 0.8, back: 2.2, color: 0x7fae6a, ai: { max: 3.2 },
    },
  ],

  special: {
    name: 'Eu Nunca Vou Morrer', banner: 'Bate. Vai. Eu deixo.', type: 'euNuncaVouMorrer',
    energyCost: 50, cooldown: 14, color: GOLD, sound: 'specialStart',
  },
  awakening: {
    name: 'Orgulho, Desprezo e Arrogância', banner: 'Vocês precisam de mim vivo.', type: 'awakenMode', // PROPOSTA: a cena; o estigma sangrando é do cânone
    mult: 1.14, affects: ['melee', 'ranged', 'ability'], cdRate: 1.4, takenMult: 0.9, speedMult: 1.06, heal: 0.08, aura: 'flame', color: BLOOD,
  },
  passives: [
    { type: 'stigma', below: 0.35, mult: 1.15 }, // O ESTIGMA (classe Sacrifício)
    { type: 'backstab', name: 'Traiçoeiro', kinds: ['melee', 'ranged', 'ability'], mult: 1.25 },
  ],
};
