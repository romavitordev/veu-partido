// GIOVANNI OPSPOR (id: giovanni) — Transtornados (Hexatombe), o líder. Wiki "Giovanni Opspor": a GAIOLA dourada na cabeça, o
// casaco vinho em farrapos, o arame farpado dourado pelo corpo e o revólver enrolado nele; dono do The Monica Club, conduz o
// jogo do Hexatombe. Rituais: ESPELHO (cópias dele de carne que derrete) e ESCONDER DOS OLHOS (some da vista).
// PROPOSTA: o elemento, os socos com o arame, a Coleira, o Passarinho na Gaiola, a cena do especial e todos os números.
// Modelo: public/models/giovanni.glb (tools/blender/char_giovanni.py); armas em models/transtornadosProps.js.
const GOLD = 0xd6a344;
const BLOOD = 0xb0141a;
const WIRE = { sound: 'swing', hitSound: 'bladeHit' };
const KICK = { sound: 'kick', hitSound: 'kick' };

export default {
  id: 'giovanni',
  name: 'GIOVANNI OPSPOR',
  model: 'giovanni',
  color: '#8e2634',
  origin: 'Transtornados',
  element: 'sangue', // PROPOSTA: o elemento da equipe
  energyColor: GOLD,
  info: {
    weapon: 'Os punhos enrolados em arame farpado dourado e o revólver',
    style: 'Controla o espaço: prende na gaiola, some da vista, põe as cópias para apanhar no lugar dele e pune de longe',
    identity: 'O líder dos Transtornados, dono do The Monica Club',
    tagline: 'Bem-vindo ao jogo.',
  },
  stats: { moveSpeed: 7.6, attackSpeed: 1.0 },
  anims: { idle: 'idle_guizo', run: 'run', charge: 'charge', victory: 'vic_giovanni', block: 'block' },
  chargeFx: { style: 'default', color: GOLD },
  dodge: { style: 'default', distance: 4.8 },

  melee: {
    name: 'Punhos de Arame',
    strikes: [
      { name: 'Tapa de arame', anim: 'hook_r', dur: 0.3, active: [0.1, 0.18], damage: 25, range: 1.9, arc: 130, knockback: 0.8, lunge: 1.1, hand: 'R', ...WIRE },
      { name: 'Costas da mão', anim: 'hook_l', dur: 0.3, active: [0.1, 0.18], damage: 25, range: 1.9, arc: 130, knockback: 0.8, lunge: 1.0, hand: 'L', ...WIRE },
      { name: 'Joelho no estômago', anim: 'knee', dur: 0.34, active: [0.12, 0.2], damage: 29, range: 1.8, arc: 90, knockback: 0.9, lunge: 1.1, ...KICK },
      { name: 'Farpas na costela', anim: 'body_blow', dur: 0.33, active: [0.1, 0.19], damage: 29, range: 1.8, arc: 100, knockback: 1.0, lunge: 1.0, hand: 'R', ...WIRE },
      { name: 'Coroa de espinhos', anim: 'headbutt', dur: 0.56, active: [0.22, 0.33], damage: 56, range: 1.9, arc: 100, lunge: 1.7, finisher: 'launch', hitstop: 0.11, guardCrush: 18, sound: 'slashFinal', hitSound: 'heavyPunch', impactScale: 1.6 },
    ],
    up: { name: 'Gancho de arame', anim: 'uppercut', dur: 0.42, active: [0.14, 0.24], damage: 36, range: 1.9, arc: 115, lunge: 0.9, finisher: 'launchHigh', launcher: true, hand: 'R', ...WIRE },
    down: { name: 'Pisa na mão', anim: 'stomp', dur: 0.5, active: [0.2, 0.3], damage: 41, range: 1.9, arc: 120, lunge: 0.8, finisher: 'knockdown', otg: true, ...KICK, hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.6 },
    forward: { name: 'Com licença', anim: 'side_kick', dur: 0.44, active: [0.15, 0.26], damage: 33, range: 2.1, arc: 80, knockback: 3.0, motion: [{ t: [0, 0.24], fwd: 4.8, stopClose: true }], ...KICK },
    back: { name: 'Não me toque', anim: 'hook_l', dur: 0.46, active: [0.22, 0.31], damage: 29, range: 1.9, arc: 130, knockback: 2.4, iframes: [0, 0.19], motion: [{ t: [0, 0.19], back: 2.7 }], ...WIRE },
    side: { name: 'Volta do anfitrião', anim: 'hook_r', dur: 0.4, active: [0.12, 0.23], damage: 29, range: 1.9, arc: 160, knockback: 1.5, motion: [{ t: [0, 0.22], side: 2.7 }], ...WIRE },
    air: { name: 'Do alto da gaiola', anim: 'meteor_punch', dur: 0.44, active: [0.15, 0.29], damage: 34, range: 1.95, arc: 110, knockback: 3, slam: 15, vertical: 2.2, ...WIRE },
  },

  ranged: {
    name: 'Revólver de Arame',
    description: 'Saca o revólver enrolado em arame dourado e dá um tiro pesado, que faz sangrar.',
    type: 'projectile', anim: 'point', showProp: 'revolver', origin: 'chest',
    windup: 0.26, recovery: 0.32, count: 1, interval: 0, damage: 35, range: 30, speed: 90, radius: 0.27, spread: 0, onHit: { bleed: { dps: 3, duration: 2 } },
    knockback: 1.6, hitstun: 0.36, cooldown: 2.6, energyCost: 0, visual: 'bullet', color: 0xffd27a, sound: 'sniper', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ ESPELHO (cânone: o ritual das cópias dele, de carne que derrete)
      id: 'espelho', name: 'Espelho', input: 'carga+ranged', type: 'shadowClones', label: 'ESPELHO',
      description: 'O ritual das cópias: dois Giovannis de carne mole saem do lado dele, lutam por alguns segundos e derretem.',
      energyCost: 30, cooldown: 22, clones: 2, duration: 8, sidestep: 1.7, color: BLOOD, ai: { when: 'any' },
    },
    {
      // △ + L2 ESCONDER DOS OLHOS (cânone: o ritual que tira ele da vista)
      id: 'esconderDosOlhos', name: 'Esconder dos Olhos', input: 'carga+dodge', type: 'shadowVeil',
      description: 'Some da vista por até 5 s: anda um pouco mais rápido e o primeiro golpe pega o adversário desprevenido.',
      energyCost: 22, cooldown: 16, duration: 5, opacity: 0.14, speedMult: 1.12, surprise: 0.4, color: GOLD,
    },
    {
      // R2 + △ PASSARINHO NA GAIOLA (PROPOSTA): combat/transtornadosPowers.js
      id: 'passarinhoGaiola', name: 'Passarinho na Gaiola', input: 'block+carga', type: 'gaiolaDourada', label: 'NA GAIOLA',
      description: 'Aponta para o chão embaixo do adversário: um círculo dourado aparece e a gaiola cai ali. Quem não sair do círculo fica preso por um instante.',
      energyCost: 26, cooldown: 14, range: 12, radius: 0.95, delay: 0.62, hold: 1.15, damage: 36, color: GOLD, ai: { when: 'far', min: 2.2 },
    },
    {
      // △ + ○ a COLEIRA (PROPOSTA): o arame dourado puxa
      id: 'coleira', name: 'Coleira', input: 'carga+physical', type: 'tongueLash', rope: true, ropeThick: 0.05, anim: 'chain_pull', label: 'NA COLEIRA',
      description: 'O arame dourado do braço enrola no pescoço da presa e puxa até ele: corta e faz sangrar. Errar deixa ele aberto.',
      energyCost: 22, cooldown: 10, windup: 0.34, pull: 0.4, recovery: 0.46, stun: 0.35, range: 7, damage: 48, bleed: { dps: 4, duration: 2.5 }, color: GOLD,
    },
    {
      // R2 + ×: a palavra de quem manda
      id: 'ajoelha', name: 'Ajoelha', input: 'block+jump', type: 'command', orders: ['AJOELHA.'],
      description: 'Dá uma ordem só, sem levantar a voz: quem estiver perto cai de joelhos e fica parado por um instante.',
      energyCost: 20, cooldown: 13, windup: 0.32, range: 5.5, stun: 0.95, damage: 12, color: BLOOD, ai: { max: 5 },
    },
  ],

  special: {
    name: 'A Gaiola', banner: 'Canta, passarinho.', type: 'aGaiola',
    energyCost: 50, cooldown: 14, color: GOLD, sound: 'specialStart',
  },
  awakening: {
    name: 'O Jogo Continua', banner: 'Ninguém sai antes do fim.', type: 'awakenMode', // PROPOSTA
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.35, takenMult: 0.92, speedMult: 1.07, heal: 0.08, aura: 'flame', color: BLOOD,
  },
  passives: [
    { type: 'lacerate', name: 'Arame Farpado', window: 1.6, cooldown: 7, bleed: { dps: 4, duration: 3 } },
    { type: 'bleedingPrey', name: 'Prato Principal', mult: 1.12 },
  ],
};
