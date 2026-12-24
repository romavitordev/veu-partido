// MIGUEL CARIAD (id: miguel) — Ordo Realitas, a EQUIPE KELVIN (pedido do dono, 2026-12-24: "um personagem separado do ferreiro,
// junto aos outros membros da equipe kelvin"). Wiki "Miguel Cariad" / O Segredo na Floresta e a HQ: 30 anos, alto e forte,
// ex-fisiculturista, aluno do Arnaldo Fritz e da Chizue Akechi; o mais alegre dos três, consegue tudo na conversa. Arsenal: a
// MAGNUM e o MACHADO japonês que a mestra lhe deu. Aqui ele é o de antes de Santo Berço; o FERREIRO continua sendo outro
// personagem (characters/ferreiro.js). PROPOSTA: o elemento, os nomes dos golpes, o DISTRAÍDO e todos os números.
// Modelo: public/models/miguel.glb (tools/blender/char_miguel.py); armas em models/miguelProps.js.
const BRASS = 0xd8b06a;
const STEEL = 0xc4c8d0;
const HAND = { sound: 'swing', hitSound: 'punch' };
const HEAVY = { sound: 'swing', hitSound: 'heavyPunch' };

export default {
  id: 'miguel',
  name: 'MIGUEL CARIAD',
  model: 'miguel',
  color: '#c79a55',
  origin: 'Ordo Realitas',
  element: 'morte', // PROPOSTA: a espiral que o chamou em Santo Berço
  energyColor: BRASS,
  info: {
    weapon: 'Os punhos, uma Magnum e o machado que a mestra lhe deu',
    style: 'Boxe pesado de perto; distrai o adversário na conversa e gasta a distração no golpe mais forte que tiver',
    identity: 'O líder boa-praça da Equipe Kelvin, antes de Santo Berço',
    tagline: 'Opa. Tá perdido aí?',
  },
  stats: { moveSpeed: 7.8, attackSpeed: 1.02 },
  portrait: { anim: 'vic_miguel' },
  anims: { idle: 'idle_fist', run: 'run', charge: 'charge_fists', victory: 'vic_miguel', block: 'block' },
  chargeFx: { style: 'default', color: BRASS },
  dodge: { style: 'default', distance: 4.8 },

  melee: {
    name: 'Punhos de Fisiculturista',
    strikes: [
      { name: 'Jab', anim: 'jab', dur: 0.25, active: [0.07, 0.14], damage: 22, range: 1.85, arc: 100, knockback: 0.7, lunge: 1.2, hand: 'L', ...HAND },
      { name: 'Direto', anim: 'cross', dur: 0.29, active: [0.08, 0.16], damage: 25, range: 1.85, arc: 100, knockback: 0.8, lunge: 1.2, hand: 'R', ...HAND },
      { name: 'Gancho no fígado', anim: 'body_blow', dur: 0.33, active: [0.1, 0.19], damage: 29, range: 1.75, arc: 100, knockback: 0.8, lunge: 1.1, hand: 'R', ...HEAVY },
      { name: 'Cruzado', anim: 'hook_l', dur: 0.33, active: [0.1, 0.19], damage: 30, range: 1.85, arc: 140, knockback: 1.0, lunge: 1.1, hand: 'L', ...HEAVY },
      { name: 'Supino', anim: 'heavy_punch', dur: 0.56, active: [0.22, 0.33], damage: 57, range: 2.0, arc: 100, lunge: 1.8, finisher: 'launch', hitstop: 0.1, guardCrush: 15, hand: 'R', ...HEAVY, impactScale: 1.7 },
    ],
    up: { name: 'Rosca direta', anim: 'uppercut', dur: 0.42, active: [0.13, 0.23], damage: 37, range: 1.9, arc: 115, lunge: 1.0, finisher: 'launchHigh', launcher: true, ...HEAVY },
    down: { name: 'Martelada', anim: 'meteor_punch', dur: 0.5, active: [0.2, 0.3], damage: 41, range: 1.9, arc: 120, lunge: 1.0, finisher: 'knockdown', otg: true, ...HEAVY, groundFx: 'dust', groundScale: 0.6 },
    forward: { name: 'Ombrada', anim: 'shoulder_bash', dur: 0.44, active: [0.14, 0.26], damage: 33, range: 1.85, arc: 100, knockback: 2.4, motion: [{ t: [0, 0.26], fwd: 5.4, stopClose: true }], ...HEAVY },
    back: { name: 'Calma, amigo', anim: 'shove', dur: 0.46, active: [0.18, 0.28], damage: 28, range: 1.8, arc: 100, knockback: 2.8, iframes: [0, 0.17], motion: [{ t: [0, 0.17], back: 2.3 }], ...HEAVY },
    side: { name: 'Passo e cruzado', anim: 'hook_r', dur: 0.38, active: [0.12, 0.22], damage: 29, range: 1.85, arc: 150, knockback: 1.4, motion: [{ t: [0, 0.22], side: 2.6 }], ...HEAVY },
    air: { name: 'Murro do alto', anim: 'meteor_punch', dur: 0.44, active: [0.15, 0.29], damage: 34, range: 1.95, arc: 110, knockback: 3, slam: 15, vertical: 2.3, ...HEAVY },
  },

  ranged: {
    name: 'Magnum',
    description: 'Um tiro só, pesado, que demora a recarregar.',
    type: 'projectile', anim: 'point', showProp: 'magnum', origin: 'chest',
    windup: 0.28, recovery: 0.34, count: 1, interval: 0, damage: 42, range: 30, speed: 92, radius: 0.27, spread: 0,
    knockback: 2.0, hitstun: 0.38, cooldown: 2.7, energyCost: 0, visual: 'bullet', color: 0xffd27a, sound: 'sniper', hitSound: 'impact',
  },

  abilities: [
    {
      // R2 + △ LÁBIA (cânone: arranca o que quer na conversa): combat/miguelPowers.js
      id: 'boaConversa', name: 'Boa Conversa', input: 'block+carga', type: 'boaConversa', ritual: false,
      description: 'Abre os braços e puxa assunto: quem estiver perto para um instante para ouvir e fica DISTRAÍDO por 6 s, batendo 12% mais fraco. O próximo golpe de Miguel nele causa 45% a mais e acaba com a distração.',
      energyCost: 18, cooldown: 12, windup: 0.42, recovery: 0.2, range: 5.5, stun: 0.6, duration: 6, mult: 0.88, color: BRASS, ai: { when: 'any' },
    },
    {
      // △ + ○ o machado japonês da Chizue
      id: 'machadoMestra', name: 'Machado da Mestra', input: 'carga+physical', type: 'heavyBlow', ritual: false,
      description: 'Puxa das costas o machado que a mestra lhe deu e racha de cima para baixo: aguenta um golpe na preparação, quebra a defesa e faz sangrar. Errar deixa ele aberto.',
      energyCost: 24, cooldown: 11, anim: 'hammer_heavy', showProp: 'axe', hideProp: 'axeBack', duration: 1.0, armorFrom: 0.2, impact: 0.58, step: 5, range: 2.6, arc: 65, damage: 76, knockback: 3.6,
      guardCrush: 55, bleed: { dps: 6, duration: 4 }, whiffRecovery: 0.45, color: STEEL, ai: { when: 'opening', max: 3 },
    },
    {
      id: 'tiroNaTesta', name: 'Tiro na Testa', input: 'carga+ranged', type: 'cursedShots', ritual: false,
      description: 'Para, mira com calma e dispara a Magnum na altura da cabeça: um tiro só, muito forte.',
      energyCost: 20, cooldown: 10, anim: 'point', showProp: 'magnum', windup: 0.55, interval: 0.1, count: 1,
      projectile: { visual: 'bullet', color: 0xffd27a, speed: 95, range: 32, radius: 0.32, damage: 66, knockback: 3, hitstun: 0.55, homing: 0.6, kind: 'ability', hitSound: 'impact' },
    },
    {
      id: 'poseCampeao', name: 'Pose de Campeão', input: 'carga+dodge', type: 'selfBuff', buffType: 'flex', label: 'POSE DE CAMPEÃO', ritual: false, anim: 'mig_flex',
      description: 'Lembra os tempos de palco e contrai tudo: por 7 s os golpes físicos causam 22% a mais e ele recebe 10% menos dano.',
      energyCost: 18, cooldown: 16, duration: 7, damageMult: 1.22, affects: ['melee'], takenMult: 0.9, color: BRASS, ai: { when: 'any' },
    },
    {
      // R2 + ×: ergue o adversário como se fosse uma barra
      id: 'levantamentoTerra', name: 'Levantamento Terra', input: 'block+jump', type: 'arenaGrab', ritual: false,
      description: 'Agarra pela cintura, dá duas joelhadas, ergue o adversário acima da cabeça e larga no chão. Não dá para defender: só esquivar.',
      energyCost: 26, cooldown: 12, windup: 0.32, range: 1.8, lunge: 7, hold: 1.0, blows: 2, blowAnims: ['knee', 'knee'], blowDamage: 15, final: 'slam', finalDamage: 40, label: 'AGARRADO!', color: BRASS,
    },
  ],

  // a Mariana e o Kenan entram de verdade na cena (combat/specials/florestaSpecials.js; os modelos vêm por models/needs.js)
  special: {
    name: 'Eu Falo, Vocês Batem', banner: 'Eu falo. Vocês batem.', type: 'euFaloVocesBatem',
    energyCost: 50, cooldown: 14, color: BRASS, sound: 'specialStart',
  },

  awakening: {
    name: 'Voz da Equipe Kelvin', banner: 'Kenan, Mari: atrás de mim.', type: 'awakenMode', // PROPOSTA
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.32, takenMult: 0.92, speedMult: 1.07, heal: 0.09, aura: 'flame', color: BRASS,
  },

  passives: [
    { type: 'distraido', name: 'Prestou Atenção na Pessoa Errada', mult: 1.45 }, // o que a Boa Conversa abre (combat/miguelPowers.js)
    { type: 'thickSkin', name: 'Corpo de Palco', knockback: 0.7, chip: 0.7 },
  ],
};
