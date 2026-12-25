// CLEO BRISA (id: cleo) — Transtornados (Hexatombe). Wiki "Cleo Brisa": 23 anos, investigadora da polícia; a jaqueta verde com o
// emblema no braço, o laço verde, a bolsa de couro a tiracolo, a 9 mm prateada e o PÉ DE CABRA.
// PROPOSTA: o elemento, os nomes dos golpes, a cena do especial, as falas e todos os números.
// Modelo: public/models/cleo.glb (tools/blender/char_cleo.py); armas em models/transtornadosProps.js.
const GREEN = 0x9db04a;
const STEEL = 0xc4c8d0;
const BAR = { sound: 'swing', hitSound: 'heavyPunch' };
const KICK = { sound: 'kick', hitSound: 'kick' };

export default {
  id: 'cleo',
  name: 'CLEO BRISA',
  model: 'cleo',
  color: '#8b9c42',
  origin: 'Transtornados',
  element: 'conhecimento', // PROPOSTA: a investigadora
  energyColor: GREEN,
  info: {
    weapon: 'O pé de cabra e a 9 mm de serviço',
    style: 'Aborda, imobiliza e atira: abre a guarda no pé de cabra, algema quem defende demais e não deixa ninguém fugir',
    identity: 'A investigadora da polícia no meio dos Transtornados',
    tagline: 'Parado. Mão onde eu possa ver.',
  },
  stats: { moveSpeed: 8.1, attackSpeed: 1.04 },
  portrait: { anim: 'vic_cleo' },
  anims: { idle: 'idle_cristopher', run: 'run', charge: 'charge', victory: 'vic_cleo', block: 'block_weapon' },
  chargeFx: { style: 'default', color: GREEN },
  dodge: { style: 'default', distance: 5.1 },

  melee: {
    name: 'Pé de Cabra',
    strikes: [
      { name: 'Primeiro aviso', anim: 'mace_side', dur: 0.32, active: [0.11, 0.19], damage: 25, range: 2.0, arc: 120, knockback: 0.9, lunge: 1.1, ...BAR, trail: { color: STEEL } },
      { name: 'Segundo aviso', anim: 'mace_back', dur: 0.32, active: [0.11, 0.19], damage: 25, range: 2.0, arc: 120, knockback: 0.9, lunge: 1.0, ...BAR, trail: { color: STEEL, flip: true } },
      { name: 'Chute na canela', anim: 'kick_low', dur: 0.32, active: [0.11, 0.2], damage: 27, range: 1.9, arc: 100, knockback: 0.8, lunge: 1.0, ...KICK },
      { name: 'Coronhada', anim: 'sway_elbow', dur: 0.32, active: [0.11, 0.19], damage: 27, range: 1.8, arc: 100, knockback: 0.9, lunge: 1.0, ...BAR },
      { name: 'Resistiu à prisão', anim: 'mace_final', dur: 0.58, active: [0.24, 0.35], damage: 56, range: 2.1, arc: 110, lunge: 1.6, finisher: 'launch', hitstop: 0.11, guardCrush: 24, sound: 'slashFinal', hitSound: 'heavyPunch', impactScale: 1.6, trail: { color: GREEN, big: true } },
    ],
    up: { name: 'Alavanca', anim: 'mace_up', dur: 0.44, active: [0.15, 0.26], damage: 36, range: 2.0, arc: 115, lunge: 0.8, finisher: 'launchHigh', launcher: true, ...BAR, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'No chão, agora', anim: 'mace_over', dur: 0.5, active: [0.2, 0.3], damage: 40, range: 2.1, arc: 100, lunge: 0.9, finisher: 'knockdown', otg: true, ...BAR, groundFx: 'dust', groundScale: 0.5, trail: { color: STEEL, roll: 1.3 } },
    forward: { name: 'Pé na porta', anim: 'kick_front', dur: 0.44, active: [0.15, 0.26], damage: 33, range: 2.1, arc: 80, knockback: 3.0, guardCrush: 12, motion: [{ t: [0, 0.24], fwd: 5.2, stopClose: true }], ...KICK },
    back: { name: 'Abre distância', anim: 'mace_back', dur: 0.48, active: [0.25, 0.34], damage: 29, range: 2.0, arc: 130, knockback: 2.2, iframes: [0, 0.2], motion: [{ t: [0, 0.19], back: 2.8 }], ...BAR, trail: { color: STEEL, flip: true } },
    side: { name: 'Contorna o suspeito', anim: 'mace_side', dur: 0.4, active: [0.12, 0.23], damage: 28, range: 2.0, arc: 160, knockback: 1.4, motion: [{ t: [0, 0.22], side: 2.8 }], ...BAR, trail: { color: STEEL, wide: true } },
    air: { name: 'Do telhado', anim: 'hammer_air', dur: 0.44, active: [0.16, 0.3], damage: 34, range: 2.0, arc: 105, knockback: 3, slam: 15, vertical: 2.2, ...BAR, trail: { color: STEEL, tilt: 1.3 } },
  },

  ranged: {
    name: '9 mm de Serviço',
    description: 'Troca o pé de cabra pela 9 mm prateada e dá três tiros rápidos.',
    type: 'projectile', anim: 'point', showProp: 'pistol', hideProp: 'crowbar', origin: 'chest',
    windup: 0.2, recovery: 0.26, count: 3, interval: 0.13, damage: 12, range: 28, speed: 94, radius: 0.25, spread: 0.02,
    knockback: 0.7, hitstun: 0.25, cooldown: 2.1, energyCost: 0, visual: 'bullet', color: 0xffe08a, sound: 'rifleShot', hitSound: 'impact',
  },

  abilities: [
    {
      id: 'arrombar', name: 'Arrombar', input: 'carga+physical', type: 'heavyBlow', ritual: false,
      description: 'Enfia o pé de cabra na guarda do adversário e força até abrir: quebra a defesa. Errar deixa ela aberta.',
      energyCost: 22, cooldown: 10, anim: 'hammer_v', duration: 0.86, armorFrom: 0.16, impact: 0.44, step: 5, stepTime: 0.25, track: true, range: 2.4, arc: 90, damage: 62, knockback: 3,
      guardBreak: true, whiffRecovery: 0.4, color: STEEL, ai: { when: 'opening', max: 3 },
    },
    {
      id: 'vozDePrisao', name: 'Voz de Prisão', input: 'block+jump', type: 'arenaGrab', ritual: false,
      description: 'Agarra o braço do adversário, dobra para trás com duas joelhadas e derruba. Não dá para defender: só esquivar.',
      energyCost: 25, cooldown: 12, windup: 0.32, range: 1.8, lunge: 7, hold: 1.0, blows: 2, blowAnims: ['knee', 'knee'], blowDamage: 15, final: 'slam', finalDamage: 40, label: 'MÃOS PARA TRÁS!', color: GREEN,
    },
    {
      id: 'perseguicao', name: 'Perseguição a Pé', input: 'carga+dodge', type: 'dashStrike',
      description: 'Dispara atrás de quem tentou fugir e chega com o ombro: derruba e quebra a defesa.',
      energyCost: 18, cooldown: 9, anim: 'shoulder_bash', windup: 0.14, distance: 7.2, speed: 25, recovery: 0.3, range: 1.9, damage: 42, knockback: 3.4, launch: true, hitSound: 'heavyPunch', startSound: 'swing', shout: 'PARADO! POLÍCIA!', color: GREEN,
      ai: { when: 'far', min: 3, max: 7.5 },
    },
    {
      id: 'pericia', name: 'Perícia', input: 'block+carga', type: 'analyze', ritual: false, label: 'PERÍCIA',
      description: 'Junta as pistas do jeito que o adversário luta: por 7 s ele recebe 20% a mais de dano dos golpes físicos e dos tiros.',
      energyCost: 18, cooldown: 16, range: 13, duration: 7, takenMult: 1.2, takenKinds: ['melee', 'ranged'], color: GREEN, ai: { when: 'any' },
    },
    {
      id: 'tiroDeParada', name: 'Tiro de Parada', input: 'carga+ranged', type: 'cursedShots', ritual: false,
      description: 'Firma as duas mãos na 9 mm e atira no joelho: um tiro forte, que segura quem estava correndo.',
      energyCost: 20, cooldown: 10, anim: 'point', showProp: 'pistol', hideProp: 'crowbar', windup: 0.46, interval: 0.1, count: 1,
      projectile: { visual: 'bullet', color: 0xffe08a, speed: 95, range: 32, radius: 0.3, damage: 54, knockback: 1.2, hitstun: 0.75, homing: 0.6, kind: 'ability', hitSound: 'impact' },
    },
  ],

  special: {
    name: 'Caso Encerrado', banner: 'Caso encerrado.', type: 'casoEncerrado',
    energyCost: 50, cooldown: 14, color: GREEN, sound: 'specialStart',
  },
  awakening: {
    name: 'Mandado de Busca', banner: 'Eu ainda sou da polícia.', type: 'awakenMode', // PROPOSTA
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.32, takenMult: 0.92, speedMult: 1.09, heal: 0.08, aura: 'flame', color: GREEN,
  },
  passives: [
    { type: 'combatReading', name: 'Faro de Investigadora', max: 3, per: 0.1 },
    { type: 'athleticRise', name: 'Teste Físico', mult: 0.6 },
  ],
};
