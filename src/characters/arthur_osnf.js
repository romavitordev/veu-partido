// ARTHUR CERVERO em O SEGREDO NA FLORESTA (id: arthur_osnf) — a versão mais nova, com KIT PRÓPRIO (dono, 2026-12-24). Wiki "Arthur
// Cervero": ainda com os DOIS braços, o colete dos Gaudérios Abutres, a barba comprida e um olho de cada cor. Arsenal: a
// MAGNUM .44 que o pai, Brúlio, deu; as SHURIKENS; e o MARTELO feito de galho espiral em Santo Berço. Não faz rituais nessa época e
// tem pavor de vermelho. PROPOSTA: os nomes dos golpes, o jeito de cada poder e todos os números.
// Modelo: public/models/arthur_osnf.glb; armas em models/florestaProps.js; poderes em combat/florestaPowers.js.
const AMBER = 0xc98a4a;
const STEEL = 0xc4c8d0;
const BLOW = { sound: 'swing', hitSound: 'punch' };
const HEAVY = { sound: 'swing', hitSound: 'heavyPunch' };

export default {
  id: 'arthur_osnf',
  baseId: 'arthur',
  ownBalance: true,
  name: 'ARTHUR CERVERO (OSNF)',
  model: 'arthur_osnf',
  color: '#c98a4a',
  origin: 'Ordo Realitas',
  element: 'sangue',
  energyColor: AMBER,
  info: {
    weapon: 'A Magnum .44 do pai, shurikens e um martelo de galho espiral',
    style: 'Briga de bar com os dois braços: prende shurikens no alvo e enterra todas com o martelo',
    identity: 'O motoqueiro dos Gaudérios Abutres, antes de perder o braço',
    tagline: 'Meu velho me ensinou a atirar. O resto eu aprendi no bar.',
  },
  stats: { moveSpeed: 7.7, attackSpeed: 1.04 },
  anims: { idle: 'idle_fist', run: 'run', charge: 'charge', victory: 'vic_arthur_osnf', block: 'block' },
  chargeFx: { style: 'default', color: AMBER },
  dodge: { style: 'default', distance: 4.7 },

  melee: {
    name: 'Briga de Bar',
    strikes: [
      { name: 'Direto', anim: 'jab', dur: 0.27, active: [0.08, 0.15], damage: 24, range: 1.85, arc: 90, knockback: 0.7, lunge: 1.1, ...BLOW },
      { name: 'Cruzado de esquerda', anim: 'hook_l', dur: 0.31, active: [0.11, 0.19], damage: 27, range: 1.85, arc: 115, knockback: 0.9, lunge: 1.1, ...BLOW },
      { name: 'Soco no estômago', anim: 'body_blow', dur: 0.32, active: [0.11, 0.2], damage: 28, range: 1.8, arc: 90, knockback: 0.8, lunge: 1.1, ...HEAVY },
      { name: 'Cabeçada', anim: 'headbutt', dur: 0.36, active: [0.14, 0.22], damage: 31, range: 1.7, arc: 80, knockback: 1.0, lunge: 1.1, ...HEAVY },
      { name: 'Saideira', anim: 'heavy_punch', dur: 0.58, active: [0.24, 0.35], damage: 58, range: 2.1, arc: 90, lunge: 1.6, finisher: 'launch', hitstop: 0.12, guardCrush: 22, ...HEAVY, impactFx: 'smash', impactScale: 1.7 },
    ],
    up: { name: 'Gancho', anim: 'uppercut', dur: 0.44, active: [0.15, 0.26], damage: 37, range: 1.85, arc: 100, lunge: 0.9, finisher: 'launchHigh', launcher: true, ...HEAVY, impactScale: 1.4 },
    down: { name: 'Pisão de bota', anim: 'stomp', dur: 0.5, active: [0.21, 0.31], damage: 40, range: 1.95, arc: 110, lunge: 0.8, finisher: 'knockdown', otg: true, sound: 'kick', hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.6 },
    forward: { name: 'Ombro na porta', anim: 'shoulder_bash', dur: 0.43, active: [0.13, 0.25], damage: 35, range: 1.95, arc: 100, knockback: 2.5, motion: [{ t: [0, 0.24], fwd: 5, stopClose: true }], ...HEAVY },
    back: { name: 'Empurra com a bota', anim: 'kick_front', dur: 0.5, active: [0.26, 0.36], damage: 32, range: 2.2, arc: 80, knockback: 3, iframes: [0, 0.2], motion: [{ t: [0, 0.18], back: 2.3 }], sound: 'kick', hitSound: 'kick' },
    side: { name: 'Gancho de lado', anim: 'hook_r', dur: 0.42, active: [0.14, 0.25], damage: 30, range: 1.95, arc: 150, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.3 }], ...BLOW },
    air: { name: 'Voadora', anim: 'air_kick', dur: 0.43, active: [0.14, 0.3], damage: 34, range: 2.0, arc: 105, knockback: 3, slam: 15, vertical: 2.2, sound: 'kick', hitSound: 'heavyPunch' },
  },

  ranged: {
    name: 'Magnum .44',
    description: 'Um tiro só da Magnum que o pai deu: pesado, empurra longe.',
    type: 'projectile', anim: 'point', showProp: 'magnum', origin: 'chest',
    windup: 0.32, recovery: 0.36, count: 1, interval: 0, damage: 50, range: 32, speed: 90, radius: 0.28, spread: 0,
    knockback: 3.2, hitstun: 0.42, cooldown: 2.8, energyCost: 0, visual: 'bullet', color: 0xffd27a, sound: 'sniper', hitSound: 'heavyPunch', impactScale: 1.4,
  },

  abilities: [
    {
      id: 'shurikens', name: 'Shurikens', input: 'carga+ranged', type: 'shurikenVolley', ritual: false,
      description: 'Atira três shurikens. Cada uma que acerta fica presa no adversário por 9 s, esperando o martelo.',
      energyCost: 16, cooldown: 7, windup: 0.18, count: 3, interval: 0.2, recovery: 0.24, speed: 34, range: 13, damage: 13, max: 3, stuck: 9, color: STEEL, ai: { when: 'any' },
    },
    {
      id: 'marteloEspiral', name: 'Martelo de Galho Espiral', input: 'carga+physical', type: 'marteloFloresta', ritual: false, piece: { show: 'martelo' },
      description: 'Desce o martelo de Santo Berço com as duas mãos e quebra a guarda. Cada shuriken presa entra mais fundo: +22% de dano por shuriken, e o alvo sangra.',
      energyCost: 24, cooldown: 10, anim: 'hammer_heavy', duration: 0.95, armorFrom: 0.22, impact: 0.52, step: 4.5, range: 2.5, arc: 90, damage: 62, knockback: 3.4, guardCrush: 50, whiffRecovery: 0.45,
      perShuriken: 0.22, bleed: { dps: 7, duration: 3 }, color: AMBER, ai: { when: 'any' },
    },
    {
      // PROPOSTA: a pressa de quem abre caminho na moto
      id: 'abrirCaminho', name: 'Abre Caminho', input: 'carga+dodge', type: 'dashStrike',
      description: 'Abaixa a cabeça e vai: atropela o adversário com o ombro e quebra a defesa.',
      energyCost: 18, cooldown: 9, anim: 'shoulder_charge', windup: 0.14, distance: 6.6, speed: 24, recovery: 0.32, range: 1.8, damage: 44, knockback: 4, guardBreak: true, launch: true, hitSound: 'heavyPunch', startSound: 'swing',
      shout: 'SAI DA FRENTE!', color: AMBER, ai: { when: 'far', min: 3, max: 7 },
    },
    {
      // R2 + ×: a cabeçada de quem já apanhou em balcão
      id: 'encara', name: 'Encara', input: 'block+jump', type: 'arenaCounterStance',
      description: 'Abre os braços e chama: um golpe físico ou habilidade de frente é segurado, e ele devolve com duas cabeçadas e o arremesso. Não segura projéteis nem especiais.',
      window: [0.08, 0.74], recovery: 0.42, reach: 2.7, energyCost: 16, cooldown: 9, damage: 48, range: 2.7, color: AMBER, label: 'VEM, ENTÃO!',
      riposte: { windup: 0.06, range: 2.7, lunge: 4, hold: 0.6, blows: 2, blowAnims: ['headbutt'], blowDamage: 13, final: 'throw', finalDamage: 26, label: 'PEGUEI!', color: AMBER },
    },
    {
      // R2 + △ O PRESENTE DO BRÚLIO (cânone: a Magnum veio do pai)
      id: 'presenteBrulio', name: 'Presente do Brúlio', input: 'block+carga', type: 'selfBuff', buffType: 'presenteBrulio', label: 'PRESENTE DO BRÚLIO', ritual: false,
      description: 'Confere o tambor da Magnum e lembra do pai: por 7 s os tiros saem 35% mais fortes e ele recebe 12% menos dano.',
      energyCost: 18, cooldown: 16, duration: 7, takenMult: 0.88, rangedPatch: { damageMult: 1.35 }, color: AMBER, ai: { when: 'any' },
    },
  ],

  special: {
    name: 'Seis Balas do Brúlio', banner: 'Essa é pelo meu velho.', type: 'seisBalas',
    energyCost: 50, cooldown: 14, color: AMBER, sound: 'specialStart',
  },

  awakening: {
    name: 'Sangue de Abutre', banner: 'Abutre não larga a carcaça.', type: 'awakenMode', // PROPOSTA pelos Gaudérios Abutres
    mult: 1.14, affects: ['melee', 'ranged', 'ability'], cdRate: 1.25, takenMult: 0.92, speedMult: 1.07, heal: 0.08, aura: 'flame', color: AMBER,
  },

  passives: [
    { type: 'revenge', name: 'Pavor de Vermelho', label: 'TIRA ISSO DE MIM!', below: 0.3, mult: 1.16, duration: 7, energy: 25 }, // cânone: o pavor de vermelho; o efeito é PROPOSTA
  ],
};
