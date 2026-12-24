// CESAR OLIVEIRA COHEN em O SEGREDO NA FLORESTA (id: cesar_osnf) — o Kaiser antes de ser o Kaiser, com KIT PRÓPRIO (dono, 2026-12-24).
// Wiki "Kaiser": 30 anos, HACKER, o cabelo preto até o ombro, as olheiras e o colete xadrez sobre a gola alta. Arsenal: a DESERT
// EAGLE, o KARAMBIT de lâmina vermelha e a FUNDA de metal, que atira pedras e os cristais vermelhos que pegam fogo. Pavor de frio.
// Não faz rituais nessa época. PROPOSTA: os nomes dos golpes, os cristais pelos cortes e todos os números.
// Modelo: public/models/cesar_osnf.glb; armas em models/florestaProps.js; poderes em combat/florestaPowers.js.
const CRYSTAL = 0xff3a3a;
const TEAL = 0x6fa8b8; // a luz da tela
const CUT = { sound: 'blade', hitSound: 'bladeHit' };
const BLOW = { sound: 'swing', hitSound: 'punch' };
const EDGE = { color: 0xd84a4a };

export default {
  id: 'cesar_osnf',
  baseId: 'kaiser',
  ownBalance: true,
  name: 'CESAR COHEN (OSNF)',
  model: 'cesar_osnf',
  color: '#6fa8b8',
  origin: 'Ordo Realitas',
  element: 'conhecimento', // PROPOSTA (sem rituais nessa época)
  energyColor: TEAL,
  info: {
    weapon: 'Um karambit de lâmina vermelha, uma Desert Eagle e uma funda de metal',
    style: 'Cada dois cortes rendem um cristal vermelho; a funda atira o cristal, e o alvo pega fogo',
    identity: 'O hacker que saiu de casa pela primeira vez em meses e foi parar numa floresta',
    tagline: 'Eu devia ter ficado em casa.',
  },
  stats: { moveSpeed: 7.9, attackSpeed: 1.07 },
  anims: { idle: 'idle_knife', run: 'run', charge: 'charge', victory: 'vic_cesar_osnf', block: 'block' },
  chargeFx: { style: 'default', color: TEAL },
  dodge: { style: 'default', distance: 4.9 },

  melee: {
    name: 'Karambit',
    strikes: [
      { name: 'Corte de karambit', anim: 'dual_l', dur: 0.27, active: [0.08, 0.16], damage: 22, range: 1.75, arc: 115, knockback: 0.6, lunge: 1.2, cristal: true, ...CUT, trail: EDGE },
      { name: 'Coronhada', anim: 'cross', dur: 0.29, active: [0.09, 0.17], damage: 24, range: 1.8, arc: 90, knockback: 0.8, lunge: 1.1, ...BLOW },
      { name: 'Gancho do karambit', anim: 'dual_l', dur: 0.28, active: [0.09, 0.17], damage: 25, range: 1.75, arc: 120, knockback: 0.7, lunge: 1.1, cristal: true, ...CUT, trail: EDGE },
      { name: 'Chute na canela', anim: 'kick_low', dur: 0.33, active: [0.12, 0.2], damage: 25, range: 1.8, arc: 90, knockback: 0.8, lunge: 1.0, sound: 'kick', hitSound: 'kick' },
      { name: 'Encerrar Processo', anim: 'dual_alt', dur: 0.54, active: [0.21, 0.32], damage: 53, range: 2.0, arc: 130, lunge: 1.6, finisher: 'launch', hitstop: 0.11, guardCrush: 18, cristal: true, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.5, trail: { ...EDGE, big: true } },
    ],
    up: { name: 'Joelhada', anim: 'knee', dur: 0.42, active: [0.15, 0.25], damage: 34, range: 1.8, arc: 100, lunge: 0.9, finisher: 'launchHigh', launcher: true, ...BLOW, hitSound: 'heavyPunch' },
    down: { name: 'Rasteira', anim: 'kick_low', dur: 0.43, active: [0.16, 0.26], damage: 35, range: 1.9, arc: 120, lunge: 0.9, finisher: 'knockdown', otg: true, sound: 'kick', hitSound: 'kick' },
    forward: { name: 'Corte correndo', anim: 'dash_slash', dur: 0.4, active: [0.13, 0.24], damage: 30, range: 1.95, arc: 105, knockback: 1.9, motion: [{ t: [0, 0.24], fwd: 5.4, stopClose: true }], cristal: true, ...CUT, trail: EDGE },
    back: { name: 'Sai de perto', anim: 'kick_front', dur: 0.47, active: [0.21, 0.31], damage: 28, range: 2.1, arc: 80, knockback: 2.8, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.8 }], sound: 'kick', hitSound: 'kick' },
    side: { name: 'Corte de lado', anim: 'dual_l', dur: 0.39, active: [0.12, 0.23], damage: 28, range: 1.9, arc: 160, knockback: 1.3, motion: [{ t: [0, 0.22], side: 2.6 }], cristal: true, ...CUT, trail: EDGE },
    air: { name: 'Corte do alto', anim: 'air_knife', dur: 0.42, active: [0.15, 0.3], damage: 32, range: 1.95, arc: 105, knockback: 3, slam: 15, vertical: 2.2, cristal: true, ...CUT, trail: EDGE },
  },

  ranged: {
    name: 'Desert Eagle',
    description: 'Dois tiros pesados da Desert Eagle, um de cada vez.',
    type: 'projectile', anim: 'point', origin: 'chest',
    windup: 0.24, recovery: 0.28, count: 2, interval: 0.24, damage: 24, range: 30, speed: 92, radius: 0.25, spread: 0.012,
    knockback: 1.4, hitstun: 0.3, cooldown: 2.4, energyCost: 0, visual: 'bullet', color: 0xffe08a, sound: 'sniper', hitSound: 'impact',
  },

  abilities: [
    {
      id: 'fundaCristal', name: 'Funda de Metal', input: 'carga+ranged', type: 'slingShot', ritual: false, piece: { show: 'funda', hide: 'karambit' },
      description: 'Atira uma pedra com a funda. Com um cristal vermelho no bolso (um a cada dois cortes de karambit, até 3), atira o cristal: ele estoura e o alvo pega fogo.',
      energyCost: 12, cooldown: 4, windup: 0.36, recovery: 0.28, color: CRYSTAL, ai: { when: 'any' },
      projectile: { visual: 'slingStone', color: 0x8f8a82, speed: 40, range: 22, radius: 0.3, damage: 30, knockback: 1.4, hitstun: 0.4, hitSound: 'heavyPunch', kind: 'ability' },
      crystal: { color: CRYSTAL, damage: 42, knockback: 2, hitstun: 0.5, impactScale: 1.6, burn: { dps: 14, duration: 4 } },
    },
    {
      id: 'vaiPraCima', name: 'Que Se Dane', input: 'carga+physical', type: 'dashStrike',
      description: 'Cansa de pensar e corre para cima: um corte de karambit que rasga a guarda e deixa sangrando.',
      energyCost: 18, cooldown: 8.5, anim: 'dual_alt', windup: 0.15, distance: 6.2, speed: 24, recovery: 0.32, range: 1.85, damage: 44, knockback: 2.2, guardCrush: 35, bleed: { dps: 6, duration: 3 },
      shout: 'QUE SE DANE!', color: CRYSTAL, ai: { when: 'far', min: 2.5, max: 7 },
    },
    {
      id: 'lanternaCelular', name: 'Lanterna do Celular', input: 'carga+dodge', type: 'photoFlash', from: 'head', color: 0xdff4ff, piece: { show: 'celular', hide: 'karambit' },
      description: 'Acende a lanterna do celular na cara do adversário: quem estiver olhando fica CEGO por 1,1 s.',
      energyCost: 16, cooldown: 12, windup: 0.24, step: 1.5, range: 7.5, arc: 75, lookArc: 110, blind: 1.1, flashStun: 0.55, ai: { when: 'far', min: 2, max: 7 },
    },
    {
      id: 'paranoia', name: 'Eu Sabia', input: 'block+jump', type: 'calmEvade', label: 'EU SABIA!',
      description: 'Ele sempre espera o pior, e às vezes acerta: por um instante, o golpe que chegar é esquivado. Precisa de tempo certo; não vale contra especiais.',
      energyCost: 14, cooldown: 9, window: 0.6, color: TEAL, ai: { when: 'hurt' },
    },
    {
      id: 'puxarFicha', name: 'Puxar a Ficha', input: 'block+carga', type: 'analyze', ritual: false, label: 'FICHA ABERTA',
      description: 'Invade o que o adversário tem na rede: por 7 s ele recebe 18% a mais de dano de tudo.',
      energyCost: 18, cooldown: 15, range: 14, duration: 7, takenMult: 1.18, color: TEAL, ai: { when: 'any' },
    },
  ],

  special: {
    name: 'Apagão', banner: 'Sem luz, sem câmera, sem testemunha.', type: 'apagao',
    energyCost: 50, cooldown: 14, color: CRYSTAL, sound: 'specialStart',
  },

  awakening: {
    name: 'Luzidio', banner: 'Está frio... por que não está mais frio?', type: 'awakenMode', // cânone: virou Luzidio lutando contra o Minerador; o efeito é PROPOSTA
    mult: 1.14, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, takenMult: 0.9, speedMult: 1.07, heal: 0.1, aura: 'smoke', color: 0x9aa4b0,
  },

  passives: [
    { type: 'cristais', name: 'Cristais no Bolso', every: 2, max: 3, ability: 'fundaCristal' }, // combat/passives.js
  ],
};
