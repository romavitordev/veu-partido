// O SUCC (id: succ) — OUTRO LADO, JOGÁVEL. Pedido do dono (2026-12-18: "pode adicionar os personagens que falei, no modo
// de luta"; o mini chefe das Minas de Santo Berço já estava na lista dele).
// Wiki "Succ" / Livro de Regras: a criatura de Morte (com Energia) das Minas, "ágil e pouco resistente": quatro patas de aranha, o pescoço
// de serpente e a garganta em funil. Escolhe UM alvo, morde (Mordida), puxa o ar feito um aspirador (Sucção), GRUDA no
// rosto e suga o fôlego até alguém tirar ele dali; morreu com um disparo de Cristal Vermelho do Cesar (o calor o mata).
// O kit é o da luta dele no modo Outro Lado (pve/minasFights.js SUCC). Ele não fala: só grunhidos (CREATURE_GRUNTS).
// PROPOSTA: os botões, os nomes dos golpes e todos os números.
// Modelo: tools/blender/char_succ.py → public/models/succ.glb (a MESMA escultura do mini chefe no esqueleto de lutador).
const AIR = 0xcfc8e0; // o ar sugado
const THROAT = 0x8a4ab0; // a garganta roxa
const LODO = 0x5a5668;
const bite = (o) => ({ sound: 'swing', hitSound: 'clawHit', element: 'morte', trail: { color: LODO }, ...o });

export default {
  id: 'succ',
  name: 'SUCC',
  model: 'succ',
  color: '#8a4ab0',
  origin: 'Outro Lado',
  element: 'morte',
  energyColor: THROAT,
  info: {
    weapon: 'O pescoço de serpente, a garganta em funil e as patas de aranha',
    style: 'Rápido e frágil: dispara para os lados, puxa a presa pelo ar e gruda no rosto dela para sugar o fôlego',
    identity: 'A criatura que ronda as Minas de Santo Berço, sempre atrás de um só',
    tagline: 'Ele escolhe um. E só para quando não sobra ar.',
  },
  stats: { moveSpeed: 8.8, attackSpeed: 1.08 },
  anims: {
    idle: 'idle_succ', run: 'run_succ', walk: 'walk_succ', walk_back: 'walk_back_succ', strafe_L: 'strafe_L_succ', strafe_R: 'strafe_R_succ', dash: 'dash_succ', dodge: 'dash_succ',
    charge: 'charge_succ', concentrate: 'charge_succ', victory: 'vic_succ', block: 'block_succ', block_hit: 'block_succ', hit: 'hit_succ', stagger: 'stagger_succ',
    throw_r: 'succ_spit', point: 'succ_spit', grab: 'succ_latch',
  },
  portrait: { anim: 'idle_succ', turn: 0.2 },
  chargeFx: { style: 'aura', color: THROAT, smoke: LODO },
  dodge: { style: 'default', distance: 5.6 },
  // o CALOR o mata (cânone, wiki "Succ": morto por um disparo de Cristal Vermelho do Cesar)
  weakTo: { fire: 1.5 },

  melee: {
    name: 'Mordida',
    strikes: [
      bite({ name: 'Mordida', anim: 'succ_bite_l', dur: 0.28, active: [0.09, 0.17], damage: 22, range: 2.1, arc: 100, knockback: 0.6, lunge: 1.2 }),
      bite({ name: 'Mordida de volta', anim: 'succ_bite_r', dur: 0.28, active: [0.09, 0.17], damage: 22, range: 2.1, arc: 100, knockback: 0.6, lunge: 1.1 }),
      bite({ name: 'Chicote do pescoço', anim: 'succ_sweep', dur: 0.36, active: [0.14, 0.24], damage: 26, range: 2.3, arc: 170, knockback: 1.0, lunge: 0.9 }),
      bite({ name: 'Mordida funda', anim: 'succ_bite', dur: 0.32, active: [0.11, 0.19], damage: 28, range: 2.3, arc: 70, knockback: 1.0, lunge: 1.5 }),
      bite({ name: 'Cravar as patas', anim: 'succ_stab', dur: 0.56, active: [0.24, 0.36], damage: 54, range: 2.2, arc: 110, lunge: 1.5, finisher: 'launch', hitstop: 0.1, guardCrush: 20, sound: 'slashFinal', impactScale: 1.6, trail: { color: THROAT, big: true } }),
    ],
    up: bite({ name: 'Bocada para cima', anim: 'succ_up', dur: 0.43, active: [0.15, 0.27], damage: 34, range: 2.1, arc: 110, lunge: 0.9, finisher: 'launchHigh', launcher: true, trail: { color: LODO, tilt: -1.3 } }),
    down: bite({ name: 'Patas no chão', anim: 'succ_stab', dur: 0.48, active: [0.2, 0.3], damage: 37, range: 2.1, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, groundFx: 'dust', groundScale: 0.5 }),
    forward: bite({ name: 'Bote rasteiro', anim: 'succ_bite', dur: 0.4, active: [0.13, 0.25], damage: 30, range: 2.2, arc: 100, knockback: 1.8, motion: [{ t: [0, 0.22], fwd: 6, stopClose: true }] }),
    back: bite({ name: 'Recua e morde', anim: 'succ_bite', dur: 0.48, active: [0.26, 0.35], damage: 28, range: 2.4, arc: 100, knockback: 1.6, iframes: [0, 0.22], motion: [{ t: [0, 0.2], back: 3 }] }),
    side: bite({ name: 'Chicotada de lado', anim: 'succ_sweep', dur: 0.4, active: [0.13, 0.24], damage: 27, range: 2.3, arc: 190, knockback: 1.4, motion: [{ t: [0, 0.22], side: 3 }], trail: { color: LODO, wide: true } }),
    air: bite({ name: 'Cair de boca', anim: 'succ_air', dur: 0.42, active: [0.15, 0.3], damage: 31, range: 2.1, arc: 110, knockback: 3, slam: 15, vertical: 2.2 }),
  },

  // □ MORDIDA PROJETADA (cânone, wiki "Succ" › Habilidades › Mordida: ele "projeta sua estrutura serpentina" na vítima,
  // a boca de seis partes se abre e a SEGUNDA MANDÍBULA, circular, sai na ponta de uma extensão e crava os dentes). A boca
  // interna voa até o alvo, morde e PUXA de volta. Antes (até 2026-12-21) era uma gosma de Lodo, que não é do Succ.
  // Elemento: o Succ é de Morte com complemento de ENERGIA (wiki) — a mordida de longe é a parte de Energia.
  ranged: {
    name: 'Mordida Projetada',
    description: 'Abre a boca de seis partes e projeta a segunda mandíbula: a boca interna crava os dentes de longe e PUXA a vítima para perto.',
    type: 'projectile',
    anim: 'succ_spit',
    origin: 'chest',
    windup: 0.22,
    recovery: 0.3,
    count: 1,
    interval: 0,
    damage: 22,
    range: 9,
    speed: 34,
    radius: 0.42,
    spread: 0,
    knockback: 0,
    hitstun: 0.34,
    cooldown: 2.3,
    energyCost: 0,
    visual: 'decay',
    color: THROAT,
    element: 'energia',
    onHit: { pull: { distance: 1.7, time: 0.3, after: 0.55 } },
    sound: 'drain',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ GRUDAR NO ROSTO (cânone: gruda no rosto e suga o ar; só sai se tirarem ele de lá)
      id: 'grudarRosto',
      name: 'Grudar no Rosto',
      input: 'carga+physical',
      type: 'latchBite',
      description: 'O bote: se alcança, GRUDA no rosto da vítima e suga o ar aos poucos. Ela se solta mais rápido apertando botões. No vazio, fica aberto.',
      energyCost: 24,
      cooldown: 13,
      anim: 'succ_latch',
      lunge: 0.28,
      step: 15,
      range: 1.7,
      hold: 1.9,
      firstBite: 22,
      biteDamage: 13,
      biteEvery: 0.34,
      struggle: 0.13,
      cpuMash: 4,
      gap: 1.75, // o pescoço é comprido: o funil encosta no rosto, o corpo fica atrás
      hopBack: 7,
      element: 'morte',
      color: AIR,
      ai: { when: 'close' },
    },
    {
      // △ + □ SUCÇÃO (cânone: o aspirador que puxa o ar e quem estiver na frente)
      id: 'succao',
      name: 'Sucção',
      input: 'carga+ranged',
      type: 'succVacuum',
      description: 'Finca as patas e puxa o ar pela garganta: arrasta quem estiver na frente até a boca, sugando Sanidade, e termina na mordida. Defender diminui o puxão; sair do cone escapa.',
      energyCost: 22,
      cooldown: 13,
      windup: 0.3,
      time: 1.0,
      range: 8.5,
      arc: 50,
      pull: 7.5,
      gap: 1.5,
      drain: 22,
      bite: { range: 2.2, damage: 44 },
      element: 'morte',
      color: AIR,
      ai: { when: 'mid' },
    },
    {
      // △ + L2 BOTE DO PESCOÇO: encolhe, salta longe e cai em cima (a investida do mini chefe)
      id: 'botePescoco',
      name: 'Bote da Caverna',
      input: 'carga+dodge',
      type: 'heavyBlow',
      description: 'Encolhe as patas e SALTA em cima da presa (até ~7 m), caindo com as quatro patas: derruba e faz sangrar. Quem esquiva ainda toma metade.',
      energyCost: 22,
      cooldown: 11,
      anim: 'succ_pounce',
      duration: 1.05,
      armorFrom: 0.05,
      armorMax: 25,
      impact: 0.74,
      hop: 8.5,
      step: 13,
      track: true,
      range: 2.4,
      arc: 160,
      damage: 66,
      knockback: 3.5,
      grazeOnDodge: 0.5,
      bleed: { dps: 4, duration: 2.5 },
      whiffRecovery: 0.35,
      element: 'morte',
      hitSound: 'clawHit',
      color: LODO,
    },
    {
      // R2 + × DISPARADA DE ARANHA (o chefe corre de lado quando apanha)
      id: 'disparadaAranha',
      name: 'Disparada de Aranha',
      input: 'block+jump',
      type: 'skitter',
      description: 'Dispara nas quatro patas na direção do analógico (ou em volta do adversário): passa pelos golpes e, por 2,5 s, morde 15% mais rápido e mais forte.',
      energyCost: 14,
      cooldown: 7,
      speed: 17,
      time: 0.34,
      iframes: 0.3,
      boost: { time: 2.5, mult: 1.15, atkSpeed: 1.15 },
      color: LODO,
    },
    {
      // R2 + △ PRESA ESCOLHIDA (cânone: ele escolhe UM alvo e não larga)
      id: 'presaEscolhida',
      name: 'Presa Escolhida',
      input: 'block+carga',
      type: 'selfBuff',
      buffType: 'presaEscolhida',
      label: 'PRESA ESCOLHIDA',
      anim: 'charge_succ',
      sound: 'fearGaze',
      description: 'Escolhe a presa e não larga: por 7 s corre 18% mais e os golpes ficam 15% mais fortes.',
      energyCost: 20,
      cooldown: 17,
      duration: 7,
      damageMult: 1.15,
      speedMult: 1.18,
      affects: ['melee', 'ability'],
      color: THROAT,
      ai: { when: 'far', min: 3 },
    },
  ],

  // SEM AR (PROPOSTA): puxa, morde, gruda no rosto e suga tudo; termina cuspindo a presa longe
  special: {
    name: 'Sem Ar',
    banner: 'Não pode ser! É o Succ!', // (a fala do Minerador: dono, a apresentação do mini chefe)
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: THROAT,
    sound: 'specialStart',
    physical: true,
    prepare: { anim: 'succ_suck', time: 0.6 },
    dash: { speed: 24, maxTime: 0.5, contact: 2.4 },
    standOff: 2.1,
    hits: [
      { t: 0.6, anim: 'succ_bite_l', dur: 0.28, share: 0.12, fx: { kind: 'claw', color: LODO }, sound: 'clawHit' },
      { t: 0.88, anim: 'succ_bite_r', dur: 0.28, share: 0.12, fx: { kind: 'claw', flip: true, color: LODO }, sound: 'clawHit' },
      { t: 1.3, anim: 'succ_latch', dur: 0.5, share: 0.14, fx: { kind: 'punch', color: AIR }, sound: 'drain', victimAnim: 'stagger', drain: 0.3, consume: 8, call: 'SEM AR' },
      { t: 1.75, anim: 'succ_latch', dur: 0.5, share: 0.14, fx: { kind: 'punch', color: AIR }, sound: 'drain', victimAnim: 'stagger', drain: 0.3, consume: 8 },
      { t: 2.4, anim: 'succ_stab', dur: 0.55, share: 0.48, fx: { kind: 'cross', big: true, color: THROAT, color2: AIR }, sound: 'slashFinal', final: true },
    ],
    bannerAt: 0.2,
    length: 3.2,
    endReaction: { knockback: 6, lowLaunch: true },
  },

  // DESPERTAR (PROPOSTA): engoliu ar demais — a garganta incha e ele não para mais
  awakening: {
    name: 'Fome de Ar',
    banner: 'Fome de Ar',
    type: 'awakenMode',
    anim: 'vic_succ',
    mult: 1.12, affects: ['melee', 'ability'], regen: 3, speedMult: 1.15, heal: 0.1, aura: 'flame', color: THROAT,
  },

  passives: [
    { type: 'lifesteal', ratio: 0.04 }, // o fôlego roubado
    { type: 'elementalAffinity', element: 'morte', mult: 1.1, resist: 0.85 },
  ],
};
