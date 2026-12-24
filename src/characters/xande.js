// XANDE (Alexandre) (id: xande) — Os Cinco (Sinais do Outro Lado). Skatista, teórico da conspiração e
// ocultista da trilha Lâmina Paranormal: taco de baseball com arame farpado preso por corrente ao braço e o
// Skate Caótico. Kit refeito pela ficha da wiki (pedido do dono, 2026-12-12: "Refazer o Xande"): os rituais dele são
// Amaldiçoar Arma (Sangue e Conhecimento), Polarização Caótica, Tela de Ruído, Velocidade Mortal, Cicatrização,
// DESCARNAR (novo, △ + ×), Sopro do Caos (no especial), Tecer Ilusão, Cinerária, Perturbação, Armadura de Sangue e
// Luz; as habilidades Gladiador Paranormal, LÂMINA MALDITA (nova) e EU JÁ SABIA (nova). PROPOSTA de jogo (marcada): os
// números, Descarnar no △ + ×, o especial Por Eles como a cena dos rituais (combat/specials/xandeSpecials.js).
export default {
  id: 'xande',
  name: 'XANDE',
  model: 'xande',
  color: '#f2c230',
  origin: 'Os Cinco',
  element: 'conhecimento',
  energyColor: 0xf2c230,
  info: {
    weapon: 'Taco com arame farpado e o Skate Caótico',
    style: 'Tacadas pesadas, skate que vai e volta e rituais de Energia e Sangue',
    identity: 'Brigão versátil: amaldiçoa o taco, puxa ou repele com magnetismo e se protege com a Tela de Ruído',
    tagline: 'Por eles... Por eles... Por eles...',
  },
  stats: { moveSpeed: 8.6, attackSpeed: 1.1 }, // Tênis Lépidos
  // anda um instante e SOBE no Skate Caótico: bem mais rápido; parar, atacar ou apanhar desce
  mount: { prop: 'skate', after: 0.35, speedMult: 1.4, anim: 'skate_ride', lift: 0.1, height: 0.06, center: 0.3, color: 0x5aff6a },
  portrait: { anim: 'vic_xande' }, // na guarda o skate tapava o rosto
  anims: { idle: 'idle_xande', run: 'run', charge: 'charge', victory: 'vic_xande', block: 'block_skate' },
  // pegada: skate na mão esquerda; ao bater vai para as costas e o taco é seguro com as duas mãos
  grip: { prop: 'skate', reach: 0.42 },
  curseShield: 14, // o skate amaldiçoado na defesa devolve o elemento em quem bate (damage.js cursedShieldBite)
  // o skate de escudo: bloqueio perfeito com janela um pouco maior
  defense: { perfectBlock: { window: 0.14, counterStun: 0.45 } },
  chargeFx: { style: 'default', color: 0xf2c230 },
  dodge: { style: 'default', distance: 5.0 },

  melee: {
    name: 'Taco com arame farpado',
    strikes: [
      { name: 'Tacada', anim: 'slash_h', dur: 0.32, active: [0.1, 0.18], damage: 33, range: 2.0, arc: 130, knockback: 1.0, lunge: 1.2, sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0xf2c230, tilt: 0.05 } },
      { name: 'Tacada de volta', anim: 'slash_h_back', dur: 0.32, active: [0.1, 0.18], damage: 33, range: 2.0, arc: 130, knockback: 1.0, lunge: 1.1, sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0xf2c230, flip: true } },
      { name: 'Skate na cara', anim: 'dual_l', dur: 0.3, active: [0.09, 0.17], damage: 28, range: 1.8, arc: 110, knockback: 1.0, lunge: 1.1, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Tacada por cima', anim: 'slash_v', dur: 0.42, active: [0.16, 0.26], damage: 42, range: 2.0, arc: 70, knockback: 1.6, lunge: 1.0, guardCrush: 20, sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0xf2c230, roll: 1.55 } },
      { name: 'Home run', anim: 'slash_finisher', dur: 0.58, active: [0.28, 0.4], damage: 62, range: 2.1, arc: 100, lunge: 1.8, finisher: 'launch', bleed: { dps: 5, duration: 3 }, sound: 'slashFinal', hitSound: 'heavyPunch', trail: { color: 0xf2c230, roll: 1.5, big: true } },
    ],
    up: { name: 'Tacada para cima', anim: 'slash_up', dur: 0.44, active: [0.15, 0.27], damage: 40, range: 2.0, arc: 120, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0xf2c230, tilt: -1.3 } },
    down: { name: 'Tacada no chão', anim: 'slash_d', dur: 0.5, active: [0.2, 0.3], damage: 46, range: 2.0, arc: 120, lunge: 1, finisher: 'knockdown', sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.4, trail: { color: 0xf2c230, roll: 1.2, big: true } },
    // frente + ○: avança em cima do skate e acerta com o taco
    forward: { name: 'Manobra de skate', anim: 'dash_slash', dur: 0.42, active: [0.14, 0.26], damage: 34, range: 2.0, arc: 120, knockback: 1.8, motion: [{ t: [0, 0.26], fwd: 5.6, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0x5aff6a, tilt: 0.1 } },
    back: { name: 'Recua e rebate', anim: 'knife_evade', dur: 0.5, active: [0.28, 0.38], damage: 34, range: 2.0, arc: 100, knockback: 2.2, iframes: [0, 0.22], motion: [{ t: [0, 0.15], back: 2.4 }, { t: [0.18, 0.32], fwd: 2.4, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0xf2c230, tilt: -0.2 } },
    side: { name: 'Tacada em movimento', anim: 'slash_h', dur: 0.36, active: [0.11, 0.21], damage: 30, range: 2.0, arc: 140, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.6 }], sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0xf2c230, tilt: 0.2 } },
    air: { name: 'Tacada aérea', anim: 'air_slash', dur: 0.42, active: [0.14, 0.3], damage: 36, range: 2.0, arc: 110, knockback: 3, slam: 16, vertical: 2.3, sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0xf2c230, roll: 1.3 } },
  },

  // □: Skate Caótico — arremessa o skate amaldiçoado, que vai e volta para a mão
  ranged: {
    name: 'Skate Caótico',
    type: 'projectile',
    anim: 'throw_r',
    hideProp: 'skate',
    returnsProp: 'skate',
    origin: 'chest',
    windup: 0.24,
    recovery: 0.34,
    count: 1,
    interval: 0,
    damage: 38,
    range: 16,
    speed: 22,
    radius: 0.55,
    spread: 0,
    knockback: 2.0,
    hitstun: 0.45,
    cooldown: 2.2,
    energyCost: 0,
    boomerang: true,
    visual: 'skate',
    color: 0xf2c230,
    sound: 'knifeThrow',
    hitSound: 'heavyPunch',
  },

  abilities: [
    {
      // AMALDIÇOAR ARMA (cânone: o Xande amaldiçoa o taco com Sangue e com Conhecimento em Sinais do Outro Lado): como
      // ocultista que amaldiçoa com vários elementos, escolhe sozinho o que SUPERA o adversário de agora
      id: 'amaldicoarTaco',
      name: 'Amaldiçoar Arma',
      input: 'carga+ranged',
      type: 'curseWeapon',
      adaptive: true,
      description: 'Amaldiçoa o taco e o skate por 8 s com o elemento que SUPERA o adversário (contra Sangue, Morte; contra Morte, Energia; contra Energia, Conhecimento; contra Conhecimento, Sangue). Sangue sangra, Morte apodrece e deixa lento, Conhecimento drena a sanidade, Energia solta choques — e os golpes levam a vantagem do elemento. O skate amaldiçoado também: arremessado, leva o elemento; erguido na defesa, quem bate nele leva o elemento de volta.',
      energyCost: 20,
      cooldown: 18,
      duration: 8,
      props: ['bat', 'skate'], // o taco E o skate (o arremesso e o escudo levam a maldição)
      element: 'sangue',
      bleed: { dps: 4, duration: 3 },
    },
    {
      id: 'polarizacao',
      name: 'Polarização Caótica',
      input: 'carga+physical', // △ + ○ / Y + B
      type: 'polarize',
      description: 'Aura magnética: o inimigo LONGE é atraído até ele; o inimigo PERTO é repelido para longe e cai.',
      energyCost: 30,
      cooldown: 12,
      windup: 0.4,
      recovery: 0.3,
      range: 11,
      near: 3,
      pullDamage: 25,
      pushDamage: 45,
      color: 0x5aff6a,
    },
    {
      id: 'telaRuido',
      name: 'Tela de Ruído',
      input: 'block+carga', // R2 + △ / RT + Y
      type: 'noiseScreen',
      description: 'Película de Energia que absorve até 140 de dano físico e de projétil por alguns segundos.',
      energyCost: 30,
      cooldown: 22,
      duration: 8,
      shield: 140,
      color: 0x7ad0ff,
    },
    {
      id: 'velocidadeMortal',
      name: 'Velocidade Mortal',
      input: 'block+jump',
      type: 'deadlySpeedTrail',
      label: 'VELOCIDADE MORTAL',
      description: 'Distorce o tempo em volta de si: por 6 s fica muito mais rápido, bate mais rápido, recupera as esquivas e deixa rastros dele no ar.',
      energyCost: 25,
      cooldown: 20,
      duration: 6,
      speedMult: 1.35,
      atkSpeed: 1.25,
      refillDodges: 4,
      anim: 'breath',
      animTime: 0.4,
      color: 0xa7a3ad,
    },
    {
      // △ + × DESCARNAR (ritual canônico de Sangue da ficha dele: lacerações na pele e nos órgãos e uma HEMORRAGIA
      // SEVERA que segue machucando): aponta o taco, a carne do alvo se abre em cortes e ele fica sangrando forte
      id: 'descarnar',
      name: 'Descarnar',
      input: 'carga+jump',
      type: 'ritualCuts',
      description: 'Ritual de Sangue: aponta o taco e a carne do alvo se abre em quatro cortes seguidos (até 9 m à frente); no último, a HEMORRAGIA SEVERA — sangra forte por 5 s. Ritual: dá para interromper na preparação.',
      energyCost: 28,
      cooldown: 15,
      windup: 0.5,
      range: 9,
      arc: 50,
      cuts: 4,
      interval: 0.11,
      damage: 58,
      bleed: { dps: 7, duration: 5 },
      label: 'HEMORRAGIA SEVERA',
      element: 'sangue',
      color: 0xc01828,
      ritual: true,
    },
    {
      id: 'cicatrizacao',
      name: 'Cicatrização',
      input: 'carga+dodge',
      type: 'agingHeal',
      description: 'Acelera o tempo nas feridas: recupera vida em instantes.',
      energyCost: 30,
      cooldown: 26,
      heal: 85,
      duration: 2.4,
      style: 'blood',
      color: 0xc01830,
    },
  ],

  // Especial POR ELES (combat/specials/xandeSpecials.js → chaosRide; base canônica: os rituais da ficha dele — Sopro do
  // Caos, Polarização Caótica, Velocidade Mortal e Amaldiçoar Arma com Sangue; a cena é PROPOSTA): bate o pé no skate e o
  // Sopro do Caos corre pelo chão (esquivar ou estar a mais de 10 m escapa), o redemoinho ergue a presa e a Polarização a
  // segura no ar, três passadas de skate com os rastros da Velocidade Mortal e a tacada final com o taco vermelho de Sangue
  special: {
    name: 'Por Eles',
    banner: 'Por eles...',
    type: 'chaosRide',
    energyCost: 50,
    cooldown: 14,
    color: 0xf2c230,
    sound: 'specialStart',
    range: 10,
    windup: 0.55,
    missRecovery: 0.6,
    bleed: { dps: 5, duration: 3 },
    length: 3.4,
  },

  // DESPERTAR (Barra de Transformação cheia + vida baixa, segurando △) — cânone: Gladiador Paranormal — o caçador que aprendeu a lutar com o paranormal; aguenta golpes. Até o fim do round.
  awakening: {
    name: 'Rei do Rolê', // o skatista no auge; o poder é o Gladiador Paranormal do cânone
    banner: 'Rei do Rolê',
    type: 'awakenMode',
    mult: 1.2, affects: ['melee'], takenMult: 0.9, armorEvery: 4, aura: 'flame', color: 0xd0102a, heal: 0.1,
  },

  passives: [
    { type: 'paranormalGladiator', energy: 3 }, // Gladiador Paranormal: +3 de sanidade a cada golpe físico que acerta
    { type: 'cursedBlade', mult: 1.15 }, // Lâmina Maldita (cânone): com o taco amaldiçoado, os golpes físicos +15%
    { type: 'iKnewIt', mult: 0.85 }, // Eu Já Sabia (cânone): resistência mental, −15% de dano de Conhecimento
  ],
};
