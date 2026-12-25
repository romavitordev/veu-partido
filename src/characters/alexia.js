// ALEXIA GRIFO (id: alexia) — Ordo Realitas, a espiã das plantas. Wiki "Alexia Grifo" (lida em 2026-12-25): pele morena, cabelo curto e
// escuro, macacão amarelo; trabalha com a Clarissa Leão e a Samantha Hale. Era quem estudava as plantas do lugar antes de a equipe entrar.
// Morre baleada pela Clarissa, que estava sob o controle do Gal. A wiki não lista habilidades.
// PROPOSTA: todo o kit (em cima das plantas e dos aparelhos), o elemento, a cena do especial, o despertar e todos os números.
// Modelo: public/models/alexia.glb; escuta, planta e aparelho de choque em models/espiasProps.js; poderes em combat/espiasPowers.js.
const AMBER = 0xffb02e; // a luz do uniforme
const GOLD = 0xffd9a0;
const MAO = { sound: 'swing', hitSound: 'punch' };
const BOTA = { sound: 'kick', hitSound: 'kick' };

export default {
  id: 'alexia',
  name: 'ALEXIA GRIFO',
  model: 'alexia',
  color: '#e0a02a',
  origin: 'Ordo Realitas',
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone)
  energyColor: AMBER,
  info: {
    weapon: 'Escutas, aparelho de choque, a planta do lugar e uma pistola no coldre',
    style: 'Grampeia, espera você usar tudo e pisa onde você ainda vai pisar',
    identity: 'A espiã que decora o prédio antes de entrar',
    tagline: 'Três saídas. Você só conhece uma.',
  },
  stats: { moveSpeed: 8.0, attackSpeed: 1.06 },
  anims: { idle: 'idle_alexia', run: 'run', charge: 'charge', victory: 'vic_alexia', block: 'block' },
  chargeFx: { style: 'default', color: AMBER },
  dodge: { style: 'default', distance: 5.3 },

  melee: { // mãos livres: curtos, precisos e o aparelho de choque no fim
    name: 'Saída de Emergência',
    strikes: [
      { name: 'Porta A', anim: 'jab', dur: 0.25, active: [0.07, 0.14], damage: 25, range: 1.75, arc: 100, knockback: 0.6, lunge: 1.2, hand: 'L', ...MAO },
      { name: 'Porta B', anim: 'cross', dur: 0.28, active: [0.08, 0.16], damage: 27, range: 1.8, arc: 100, knockback: 0.7, lunge: 1.1, hand: 'R', ...MAO },
      { name: 'Escada', anim: 'knee', dur: 0.3, active: [0.1, 0.18], damage: 28, range: 1.7, arc: 100, knockback: 0.7, lunge: 1.2, ...BOTA },
      { name: 'Corredor', anim: 'side_kick', dur: 0.32, active: [0.11, 0.19], damage: 31, range: 2.0, arc: 110, knockback: 1.0, lunge: 1.0, ...BOTA },
      { name: 'Queda de energia', anim: 'espia_choque', dur: 0.54, active: [0.22, 0.32], damage: 58, range: 2.0, arc: 90, lunge: 1.5, finisher: 'launch', hitstop: 0.11, guardCrush: 18, faisca: true, sound: 'swing', hitSound: 'shock', impactScale: 1.5 },
    ],
    up: { name: 'Duto de ar', anim: 'uppercut', dur: 0.41, active: [0.13, 0.24], damage: 36, range: 1.85, arc: 115, lunge: 0.9, finisher: 'launchHigh', launcher: true, hand: 'R', ...MAO, hitSound: 'heavyPunch' },
    down: { name: 'Piso molhado', anim: 'kick_low', dur: 0.44, active: [0.14, 0.26], damage: 39, range: 2.0, arc: 140, lunge: 0.9, finisher: 'knockdown', otg: true, ...BOTA },
    forward: { name: 'Porta dos fundos', anim: 'shoulder_bash', dur: 0.42, active: [0.14, 0.26], damage: 33, range: 1.9, arc: 100, knockback: 2.6, motion: [{ t: [0, 0.24], fwd: 5.0, stopClose: true }], ...MAO, hitSound: 'heavyPunch' },
    back: { name: 'Desvio', anim: 'sway_elbow', dur: 0.5, active: [0.27, 0.38], damage: 34, range: 1.8, arc: 120, knockback: 3.0, iframes: [0, 0.22], motion: [{ t: [0, 0.2], back: 2.8 }], ...MAO },
    side: { name: 'Contorna', anim: 'kick_round', dur: 0.42, active: [0.14, 0.25], damage: 31, range: 2.0, arc: 150, knockback: 1.8, motion: [{ t: [0, 0.22], side: 2.7 }], ...BOTA },
    air: { name: 'Claraboia', anim: 'air_kick', dur: 0.42, active: [0.14, 0.3], damage: 34, range: 1.9, arc: 110, knockback: 3, slam: 14, vertical: 2.2, ...BOTA },
  },

  ranged: { // cânone: a pistola silenciada das três
    name: 'Pistola Silenciada',
    description: 'Saca do coldre e dá três tiros silenciados.',
    type: 'projectile', anim: 'point', showProp: 'pistola', origin: 'muzzle',
    windup: 0.2, recovery: 0.26, count: 3, interval: 0.13, damage: 23, range: 28, speed: 92, radius: 0.25, spread: 0.015,
    knockback: 0.6, hitstun: 0.25, cooldown: 3.0, energyCost: 0, visual: 'bullet', color: GOLD, sound: 'pistolaSilenciada', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ (PROPOSTA)
      id: 'grampo', name: 'Grampo', input: 'carga+ranged', type: 'grampo',
      description: 'Joga uma escuta que gruda no adversário. Cada tiro, habilidade ou especial que ele usar, ela ouve: ganha sanidade e as recargas dela andam.',
      energyCost: 14, cooldown: 12, speed: 24, duration: 12, gain: 9, hurry: 1.6, damage: 0, color: AMBER, ai: { max: 14 },
    },
    {
      // △ + ○ (PROPOSTA)
      id: 'choque', name: 'Choque', input: 'carga+physical', type: 'choque',
      description: 'Entra por baixo da guarda com o aparelho de choque e trava o adversário. Se ele estiver grampeado, a escuta dá curto: dói mais, atravessa a defesa e trava por mais tempo.',
      energyCost: 22, cooldown: 9, rush: 20, range: 2.0, damage: 50, short: 1.45, stun: 0.6, stunShort: 1.25, color: AMBER, ai: { max: 4.5 },
    },
    {
      // △ + L2 (cânone: era ela quem estudava as plantas; as marcas são PROPOSTA)
      id: 'plantaBaixa', name: 'Planta Baixa', input: 'carga+dodge', type: 'plantaBaixa',
      description: 'Risca três marcas no chão: onde o adversário está, para onde ele vai e por onde voltaria. Elas estouram em ordem, e a última joga para o alto.',
      energyCost: 28, cooldown: 13, windup: 0.42, radius: 1.75, delay: 0.62, step: 0.3, damage: [30, 32, 40], color: AMBER, ai: { min: 2, max: 14 },
    },
    {
      // R2 + △ (PROPOSTA)
      id: 'holograma', name: 'Holograma', input: 'block+carga', type: 'holograma',
      description: 'Desliza para o lado que o direcional apontar e deixa uma Alexia de luz no lugar. Quem bater perto dela leva o choque.',
      energyCost: 20, cooldown: 11, distance: 4.2, duration: 4, radius: 2.2, damage: 42, stun: 0.8, time: 0.26, color: AMBER, ai: { max: 5 },
    },
  ],

  special: {
    name: 'Tudo no Papel', banner: 'Eu desenhei esta parte ontem à noite.', type: 'tudoNoPapel',
    energyCost: 50, cooldown: 14, range: 14, color: AMBER, sound: 'specialStart',
  },
  awakening: {
    name: 'Lente Magenta', banner: 'Já decorei este lugar.', type: 'awakenMode', // PROPOSTA: os óculos saem da gola e vão para o rosto
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.5, takenMult: 0.92, speedMult: 1.07, heal: 0.08, aura: 'flame', color: AMBER, props: [['oculos', false], ['oculosRosto', true]],
  },
  passives: [
    { type: 'naEscuta', name: 'Na Escuta', mult: 1.2 },
    { type: 'combatReading', name: 'Decorou o Lugar', max: 3 },
  ],
};
