// SAMANTHA HALE, a SAM (id: samantha) — Ordo Realitas, a espiã da faca. Wiki "Samantha Hale" (lida em 2026-12-25): ruiva, a mais alta das
// três, macacão verde; trabalha com a Clarissa Leão e a Alexia Grifo. A faca dela, com o nome no cabo, fica com a Clarissa depois que o
// Gal a mata. A wiki não lista habilidades.
// PROPOSTA: todo o kit (em cima da faca e do planejamento), o elemento, a cena do especial, o despertar e todos os números.
// Modelo: public/models/samantha.glb; a faca e os óculos em models/espiasProps.js; poderes em combat/espiasPowers.js.
const GREEN = 0x3dffa8; // a luz do uniforme
const STEEL = 0xd4dcd8;
const GOLD = 0xffd9a0;
const FACA = { sound: 'blade', hitSound: 'bladeHit' };
const BOTA = { sound: 'kick', hitSound: 'kick' };

export default {
  id: 'samantha',
  name: 'SAMANTHA HALE',
  model: 'samantha',
  color: '#2fae78',
  origin: 'Ordo Realitas',
  element: 'sangue', // PROPOSTA (sem afinidade no cânone)
  energyColor: GREEN,
  info: {
    weapon: 'A faca com o nome dela no cabo e uma pistola silenciada no coldre',
    style: 'Some, chega pelas costas e cumpre o plano na ordem',
    identity: 'A espiã que fala pouco e corta certo',
    tagline: 'O plano é simples. Você cai no passo três.',
  },
  stats: { moveSpeed: 8.3, attackSpeed: 1.1 },
  anims: { idle: 'idle_samantha', run: 'run', charge: 'charge', victory: 'vic_samantha', block: 'block' },
  chargeFx: { style: 'default', color: GREEN },
  dodge: { style: 'default', distance: 5.6 },

  melee: { // a faca curta e as pernas
    name: 'Passo a Passo',
    strikes: [
      { name: 'Passo um', anim: 'knife_1', dur: 0.26, active: [0.08, 0.15], damage: 26, range: 1.9, arc: 110, knockback: 0.6, lunge: 1.2, ...FACA, trail: { color: STEEL, tilt: 0.05 } },
      { name: 'Passo dois', anim: 'knife_2', dur: 0.26, active: [0.08, 0.15], damage: 26, range: 1.9, arc: 110, knockback: 0.6, lunge: 1.1, ...FACA, trail: { color: STEEL, flip: true } },
      { name: 'Joelho', anim: 'knee', dur: 0.3, active: [0.1, 0.18], damage: 28, range: 1.7, arc: 100, knockback: 0.7, lunge: 1.2, ...BOTA },
      { name: 'Revisão', anim: 'knife_3', dur: 0.3, active: [0.1, 0.18], damage: 30, range: 1.95, arc: 110, knockback: 0.9, lunge: 1.0, ...FACA, trail: { color: STEEL, roll: 0.8 } },
      { name: 'Execução', anim: 'knife_final', dur: 0.54, active: [0.21, 0.32], damage: 58, range: 2.1, arc: 90, lunge: 1.6, finisher: 'launch', hitstop: 0.11, guardCrush: 16, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.6, trail: { color: GREEN, big: true } },
    ],
    up: { name: 'De baixo para cima', anim: 'slash_up', dur: 0.42, active: [0.14, 0.25], damage: 36, range: 1.95, arc: 115, lunge: 0.9, finisher: 'launchHigh', launcher: true, ...FACA, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Rasteira', anim: 'kick_low', dur: 0.44, active: [0.14, 0.26], damage: 39, range: 2.0, arc: 140, lunge: 0.9, finisher: 'knockdown', otg: true, ...BOTA },
    forward: { name: 'Atalho', anim: 'dash_slash', dur: 0.41, active: [0.13, 0.25], damage: 33, range: 2.0, arc: 110, knockback: 2.0, motion: [{ t: [0, 0.24], fwd: 5.6, stopClose: true }], ...FACA, trail: { color: STEEL } },
    back: { name: 'Recuo calculado', anim: 'knife_evade', dur: 0.48, active: [0.25, 0.36], damage: 33, range: 2.0, arc: 120, knockback: 2.6, iframes: [0, 0.22], motion: [{ t: [0, 0.2], back: 2.9 }], ...FACA, trail: { color: STEEL } },
    side: { name: 'Ponto cego', anim: 'slash_h', dur: 0.4, active: [0.13, 0.24], damage: 30, range: 1.95, arc: 160, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.9 }], ...FACA, trail: { color: STEEL, wide: true } },
    air: { name: 'Do telhado', anim: 'air_knife', dur: 0.42, active: [0.14, 0.3], damage: 35, range: 1.95, arc: 110, knockback: 3, slam: 14, vertical: 2.3, ...FACA, trail: { color: STEEL, tilt: 1.3 } },
  },

  ranged: { // cânone: a pistola silenciada das três
    name: 'Pistola Silenciada',
    description: 'Guarda a faca, saca do coldre e dá dois tiros certeiros.',
    type: 'projectile', anim: 'point', showProp: 'pistola', hideProp: 'faca', origin: 'muzzle',
    windup: 0.22, recovery: 0.28, count: 2, interval: 0.2, damage: 33, range: 28, speed: 94, radius: 0.25, spread: 0.008,
    knockback: 0.9, hitstun: 0.3, cooldown: 3.0, energyCost: 0, visual: 'bullet', color: GOLD, sound: 'pistolaSilenciada', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ (PROPOSTA)
      id: 'facaNoCabo', name: 'Faca no Cabo', input: 'carga+ranged', type: 'facaNoCabo', recast: true,
      description: 'Arremessa uma faca presa num cabo de aço. Se cravar, use de novo: o cabo a puxa até o adversário com os dois pés na frente.',
      energyCost: 20, cooldown: 10, damage: 30, range: 18, speed: 38, radius: 0.32, bleed: { dps: 6, duration: 3 }, window: 3, kick: 42, knockback: 0.4, hitstun: 0.4, color: STEEL, ai: { min: 2.5, max: 13 },
    },
    {
      // △ + ○ (PROPOSTA)
      id: 'chaveDePerna', name: 'Chave de Perna', input: 'carga+physical', type: 'chaveDePerna',
      description: 'Rola por baixo, fecha as pernas no pescoço do adversário, tira o ar e leva os dois ao chão. Não dá para defender; dá para esquivar ou pular.',
      energyCost: 26, cooldown: 12, windup: 0.3, rush: 15, range: 1.7, squeeze: 13, drain: 6, damage: 46, color: GREEN, ai: { max: 3.6 },
    },
    {
      // R2 + △ (PROPOSTA)
      id: 'camuflagem', name: 'Camuflagem', input: 'carga+dodge', type: 'shadowVeil',
      description: 'Apaga as luzes do uniforme e quase some. O primeiro golpe dado assim pega o adversário desprevenido, e bater pelas costas dói mais.',
      energyCost: 24, cooldown: 16, duration: 4.5, dodges: 1, opacity: 0.14, speedMult: 1.18, surprise: 0.6, damage: 0, color: GREEN,
    },
    {
      // R2 + × (PROPOSTA)
      id: 'oPlano', name: 'O Plano É Este', input: 'block+jump', type: 'oPlano',
      description: 'Três passos, nesta ordem: um golpe, um tiro, uma habilidade. Cumprindo antes de o tempo acabar, ela recupera sanidade e fecha com um corte.',
      energyCost: 12, cooldown: 16, duration: 11, refund: 34, damage: 62, color: GREEN,
    },
  ],

  special: {
    name: 'Três Riscos', banner: 'Conta comigo. Um.', type: 'tresRiscos',
    energyCost: 50, cooldown: 14, range: 9, color: GREEN, sound: 'specialStart',
  },
  awakening: {
    name: 'Lente Roxa', banner: 'Passo final.', type: 'awakenMode', // PROPOSTA: os óculos descem da cabeça para o rosto
    mult: 1.14, affects: ['melee', 'ability'], cdRate: 1.35, takenMult: 0.92, speedMult: 1.12, heal: 0.08, aura: 'smoke', color: GREEN, props: [['oculos', false], ['oculosRosto', true]],
  },
  passives: [
    { type: 'planoAndando', name: 'Passo a Passo' },
    { type: 'backstab', name: 'Pelas Costas', kinds: ['melee', 'ability'], mult: 1.2, surprised: true },
  ],
};
