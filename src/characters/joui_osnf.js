// JOUI JOUKI em O SEGREDO NA FLORESTA (id: joui_osnf) — a versão mais nova, com KIT PRÓPRIO (dono, 2026-12-24). Wiki "Joui Jouki":
// 23 anos, EX-GINASTA, a camisa vermelha de gola alta e a pulseira das três bandeiras. Arsenal: a SOQUEIRA, a ESPINGARDA que era
// do Rodolfo e a KATANA de cabo preto em espiral. Os amigos que perdeu: Rodolfo, Mateo e Taka. Não faz rituais nessa época.
// PROPOSTA: os nomes dos golpes, o jeito de cada poder e todos os números.
// Modelo: public/models/joui_osnf.glb; armas em models/florestaProps.js; poderes em combat/florestaPowers.js.
const RED = 0xc8323a;
const BLOW = { sound: 'swing', hitSound: 'punch' };
const KICK = { sound: 'kick', hitSound: 'kick' };

export default {
  id: 'joui_osnf',
  baseId: 'joui',
  ownBalance: true,
  name: 'JOUI JOUKI (OSNF)',
  model: 'joui_osnf',
  color: '#c8323a',
  origin: 'Ordo Realitas',
  element: 'energia', // PROPOSTA (sem rituais nessa época): o corpo em movimento
  energyColor: RED,
  info: {
    weapon: 'A soqueira, a espingarda do Rodolfo e uma katana de cabo preto',
    style: 'Ginasta: salta por cima da guarda, cai nas costas e bate mais forte por trás',
    identity: 'O ex-ginasta que entrou na Ordem pelos três amigos que perdeu',
    tagline: 'Rodolfo, Mateo, Taka. Olhem isso aqui.',
  },
  stats: { moveSpeed: 8.7, attackSpeed: 1.1 },
  anims: { idle: 'idle_fist', run: 'run', charge: 'charge', victory: 'vic_joui_osnf', block: 'block' },
  chargeFx: { style: 'default', color: RED },
  dodge: { style: 'default', distance: 5.6 },

  melee: {
    name: 'Soqueira e Ginástica',
    strikes: [
      { name: 'Soqueira', anim: 'jab', dur: 0.25, active: [0.07, 0.14], damage: 21, range: 1.8, arc: 90, knockback: 0.6, lunge: 1.3, ...BLOW },
      { name: 'Direto de soqueira', anim: 'cross', dur: 0.27, active: [0.08, 0.16], damage: 23, range: 1.85, arc: 90, knockback: 0.7, lunge: 1.2, ...BLOW },
      { name: 'Chute lateral', anim: 'side_kick', dur: 0.33, active: [0.11, 0.2], damage: 26, range: 2.1, arc: 90, knockback: 0.9, lunge: 1.1, ...KICK },
      { name: 'Chute rodado', anim: 'kick_round', dur: 0.34, active: [0.12, 0.21], damage: 27, range: 2.0, arc: 140, knockback: 0.9, lunge: 1.0, ...KICK },
      { name: 'Saída da Barra', anim: 'spin_kick', dur: 0.56, active: [0.21, 0.34], damage: 54, range: 2.2, arc: 170, lunge: 1.7, finisher: 'launch', hitstop: 0.11, guardCrush: 18, sound: 'kick', hitSound: 'heavyPunch', impactScale: 1.6 },
    ],
    up: { name: 'Chute para o alto', anim: 'kick_front', dur: 0.42, active: [0.15, 0.25], damage: 34, range: 2.0, arc: 100, lunge: 0.9, finisher: 'launchHigh', launcher: true, ...KICK },
    down: { name: 'Espacate', anim: 'kick_low', dur: 0.42, active: [0.15, 0.25], damage: 35, range: 2.1, arc: 150, lunge: 0.9, finisher: 'knockdown', otg: true, ...KICK, groundFx: 'dust', groundScale: 0.4 },
    forward: { name: 'Corrida e soco', anim: 'dash_punch', dur: 0.4, active: [0.13, 0.24], damage: 31, range: 1.95, arc: 95, knockback: 2.0, motion: [{ t: [0, 0.24], fwd: 6, stopClose: true }], ...BLOW, hitSound: 'heavyPunch' },
    back: { name: 'Chuta e recua', anim: 'kick_front', dur: 0.46, active: [0.2, 0.3], damage: 28, range: 2.1, arc: 80, knockback: 2.6, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 3 }], ...KICK },
    side: { name: 'Estrela', anim: 'kick_round', dur: 0.4, active: [0.13, 0.24], damage: 28, range: 2.0, arc: 170, knockback: 1.4, motion: [{ t: [0, 0.22], side: 3 }], ...KICK },
    air: { name: 'Pouso na nuca', anim: 'air_kick', dur: 0.42, active: [0.14, 0.3], damage: 33, range: 2.0, arc: 105, knockback: 3, slam: 16, vertical: 2.4, sound: 'kick', hitSound: 'heavyPunch' },
  },

  ranged: {
    name: 'Espingarda do Rodolfo',
    description: 'Tira a espingarda das costas e dá um disparo: devastador de perto, fraco de longe.',
    type: 'projectile', anim: 'shoot_rifle', showProp: 'shotgun', hideProp: 'shotgunBack+soqueiraR+soqueiraL', origin: 'chest',
    windup: 0.3, recovery: 0.36, count: 7, interval: 0, damage: 9, range: 10, speed: 55, radius: 0.3, spread: 0.3,
    knockback: 2.4, hitstun: 0.36, cooldown: 3, energyCost: 0, visual: 'pellet', color: 0xffc27a, sound: 'shotgun', hitSound: 'impact',
  },

  abilities: [
    {
      id: 'katanaSaque', name: 'Saque da Katana', input: 'carga+ranged', type: 'dashStrike', piece: { show: 'katana', hide: 'soqueiraR+soqueiraL' },
      description: 'Saca a katana no meio da corrida e corta de passagem: o alvo sangra, e ele guarda a lâmina.',
      energyCost: 20, cooldown: 9, anim: 'iai_slash', windup: 0.2, distance: 7, speed: 28, recovery: 0.34, range: 2.1, damage: 50, knockback: 2.4, guardCrush: 25, bleed: { dps: 7, duration: 3 },
      startSound: 'blade', color: 0xd8dde4, ai: { when: 'far', min: 2.5, max: 7.5 },
    },
    {
      id: 'saltoMortal', name: 'Salto Mortal', input: 'carga+physical', type: 'saltoMortal', ritual: false,
      description: 'Dá um mortal por cima do adversário, acerta o ombro dele com o calcanhar e cai nas costas, pronto para continuar.',
      energyCost: 18, cooldown: 7.5, range: 5.5, behind: 1.35, time: 0.46, height: 2.5, damage: 34, hitstun: 0.65, color: RED, ai: { when: 'any' },
    },
    {
      id: 'reflexoGinasta', name: 'Reflexo de Ginasta', input: 'carga+dodge', type: 'calmEvade', label: 'REFLEXO!',
      description: 'O corpo responde antes: por um instante, o golpe que chegar é esquivado. Precisa de tempo certo; não vale contra especiais.',
      energyCost: 14, cooldown: 9, window: 0.6, color: RED, ai: { when: 'hurt' },
    },
    {
      id: 'sequenciaSolo', name: 'Sequência de Solo', input: 'block+jump', type: 'sweepStrike', ritual: false,
      description: 'Gira apoiado nas mãos com as pernas abertas: três chutes em volta dele, o último joga longe.',
      energyCost: 20, cooldown: 10, anim: 'spin_kick', startSound: 'swing', hitSound: 'kick', windup: 0.12, hits: 3, interval: 0.17, recovery: 0.3, radius: 2.5, damage: 56, knockback: 3.4, launch: true, color: RED, ai: { when: 'close' },
    },
    {
      id: 'tresBandeiras', name: 'As Três Bandeiras', input: 'block+carga', type: 'selfBuff', buffType: 'tresBandeiras', label: 'AS TRÊS BANDEIRAS', ritual: false,
      description: 'Aperta a pulseira dos três amigos: as esquivas voltam e, por 7 s, bate 12% mais forte e corre mais.',
      energyCost: 18, cooldown: 16, duration: 7, damageMult: 1.12, affects: ['melee', 'ability'], speedMult: 1.12, refillDodges: true, color: RED, ai: { when: 'any' },
    },
  ],

  special: {
    name: 'Rodolfo, Mateo, Taka', banner: 'Vocês três lutam comigo.', type: 'nomeDosTres',
    energyCost: 50, cooldown: 14, color: RED, sound: 'specialStart',
  },

  awakening: {
    name: 'Promessa aos Três', banner: 'Eu não vou perder mais ninguém.', type: 'awakenMode', // PROPOSTA pelo cânone: os amigos que perdeu
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, takenMult: 0.95, speedMult: 1.12, heal: 0.08, aura: 'flame', color: RED,
  },

  passives: [
    { type: 'backstab', name: 'Aterrissagem', mult: 1.18, kinds: ['melee'] },
  ],
};
