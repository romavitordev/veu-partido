// BORIS LUKIC (id: boris) — Escriptas (os Marcados do Kian em Calamidade). Pedido do dono (2026-11-12): os gêmeos Lukic
// entram como DOIS personagens, ligados por equipe (Irmãos Lukic), e com a Artemis fecham os três Escriptas novos.
// Cânone (wiki "Boris Lukic"): sérvio, 41 anos, gêmeo do Damir, ex-trapezista do "Show do Diabo" (filho de Lucas Davo,
// primo do Juan); Combatente de MORTE; sereno, obediente ao irmão e o que mais se importa com os outros — sempre na
// linha de frente com um sorriso meigo. Arma: a GADANHA (foice de cabo longo); com a bengala do Damir encaixada vira a
// FOICE AMALDIÇOADA de Conhecimento ("Nostis omnia perdet omnia" — saber tudo é perder tudo), pesada, de duas mãos.
// Item amaldiçoado: o ELMO SANGRENTO (capacete romano que aguenta tiros e Sangue). Habilidades: Afinidade com Morte,
// Ataque Volátil, Precognição, Ataque Poderoso e Escapar da Morte. Fala: "meu objetivo é matar o Diabo... seja do lado
// do Kian, seja do lado deles." Morreu com a cabeça esmagada pelo Kian.
// PROPOSTA de jogo (marcada): as sequências da gadanha, a Onda de Morte do □, o Salto do Trapézio, o especial, o
// despertar e os números.
const MORTE = 0x8a8494;
const GOLD = 0xf2c230; // a Foice Amaldiçoada com a bengala do Damir
const STEEL = 0xb8bcc4;

export default {
  id: 'boris',
  name: 'BORIS LUKIC',
  model: 'boris',
  color: '#8aa08a', // o sobretudo cinza-esverdeado
  origin: 'Escriptas', // os Marcados do Kian (cânone)
  element: 'morte',
  energyColor: MORTE,
  info: {
    weapon: 'A foice dos Lukic (com o cabo da bengala do Damir) e o Elmo Sangrento',
    style: 'Linha de frente: gadanha que engancha de longe, o golpe carregado que dobra de força, o salto do trapézio e o elmo que vira cabeçada',
    identity: 'O gêmeo grandão e sereno dos Lukic, que segue o irmão sem perguntar',
    tagline: 'Meu objetivo é matar o Diabo. Seja do lado de quem for.',
  },
  stats: { moveSpeed: 7.2, attackSpeed: 0.96 }, // grande e pesado (PROPOSTA; a vida é a mesma do elenco)
  anims: { idle: 'idle_hammer', run: 'run', charge: 'charge', victory: 'vic_boris', block: 'block_hammer', blockHeavy: 'block_heavy', dash: 'dash_heavy' },
  // a gadanha nas duas mãos (a pegada do machado do Balu); andando leva no ombro
  grip: {
    twoHand: true,
    reach: 0.46,
    carry: { sR: [-0.55, 0.35, -0.35], eR: [-1.6, 0, 0] },
    freeLeft: ['taunt_roar', 'throw_r', 'charge', 'shoulder_charge', 'defeat', 'dash_heavy', 'hit', 'launched', 'fall', 'getup', 'concentrate', 'point'],
  },
  chargeFx: { style: 'default', color: MORTE },
  dodge: { style: 'default', distance: 5.2 },

  // A GADANHA: varridas largas de duas mãos (PROPOSTA; as animações do martelo, que já têm o peso certo)
  melee: {
    name: 'Gadanha',
    strikes: [
      { name: 'Varrida baixa', anim: 'hammer_h', dur: 0.4, active: [0.13, 0.22], damage: 30, range: 2.7, arc: 160, knockback: 1.0, lunge: 0.9, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 0.05, wide: true } },
      { name: 'Volta da lâmina', anim: 'hammer_diag', dur: 0.44, active: [0.17, 0.27], damage: 32, range: 2.7, arc: 140, knockback: 1.1, lunge: 0.9, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, roll: 0.8 } },
      { name: 'Ceifa por cima', anim: 'hammer_v', dur: 0.5, active: [0.22, 0.32], damage: 40, range: 2.8, arc: 80, knockback: 1.5, lunge: 1.0, guardCrush: 18, sound: 'swing', hitSound: 'bladeHit', impactFx: 'smash', impactScale: 1.3, hitstop: 0.08, trail: { color: STEEL, roll: 1.55 } },
      { name: 'Colheita', anim: 'hammer_finisher', dur: 0.72, active: [0.3, 0.46], damage: 60, range: 2.9, arc: 200, lunge: 1.4, finisher: 'launch', element: 'morte', sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.7, hitstop: 0.11, trail: { color: MORTE, roll: 1.4, big: true } },
    ],
    up: { name: 'Gancho da gadanha', anim: 'hammer_up', dur: 0.48, active: [0.17, 0.27], damage: 38, range: 2.6, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Lâmina no chão', anim: 'hammer_ground', dur: 0.56, active: [0.22, 0.34], damage: 42, range: 2.6, arc: 100, lunge: 0.9, finisher: 'knockdown', sound: 'swing', hitSound: 'bladeHit', impactFx: 'smash', impactScale: 1.3, groundFx: 'dust', groundScale: 0.7, hitstop: 0.09 },
    forward: { name: 'Investida do grandão', anim: 'hammer_charge', dur: 0.54, active: [0.24, 0.34], damage: 36, range: 2.7, arc: 120, knockback: 2.2, motion: [{ t: [0, 0.26], fwd: 6.2, stopClose: true }], sound: 'swing', hitSound: 'bladeHit', groundFx: 'dust', groundScale: 0.5, trail: { color: STEEL, tilt: -0.6 } },
    back: { name: 'Recua e ceifa', anim: 'hammer_h', dur: 0.48, active: [0.22, 0.3], damage: 32, range: 2.7, arc: 150, knockback: 2.4, motion: [{ t: [0, 0.13], back: 1.8 }, { t: [0.16, 0.28], fwd: 1.6, stopClose: true }], sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 0.05 } },
    side: { name: 'Giro da gadanha', anim: 'hammer_h', dur: 0.46, active: [0.15, 0.27], damage: 30, range: 2.8, arc: 300, knockback: 1.8, motion: [{ t: [0, 0.22], side: 2.6 }], sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, wide: true } },
    // SALTO DO TRAPÉZIO (PROPOSTA; base canônica: os gêmeos foram trapezistas no circo do pai)
    air: { name: 'Salto do Trapézio', anim: 'hammer_air', dur: 0.48, active: [0.17, 0.33], damage: 36, range: 2.6, arc: 110, knockback: 3, slam: 16, vertical: 2.4, sound: 'swing', hitSound: 'bladeHit', impactFx: 'smash', impactScale: 1.3, trail: { color: STEEL, roll: 1.4 } },
  },

  // □ ONDA DE MORTE (PROPOSTA; Afinidade com Morte): crava a gadanha no chão e o Lodo corre até o alvo, que fica lento
  ranged: {
    name: 'Onda de Morte',
    description: 'Crava a gadanha no chão: uma onda de Lodo corre pelo chão até o alvo e o deixa LENTO.',
    type: 'projectile',
    anim: 'hammer_ground',
    windup: 0.36,
    recovery: 0.36,
    count: 1,
    interval: 0,
    damage: 42,
    range: 16,
    speed: 18,
    radius: 0.9,
    spread: 0,
    knockback: 1.2,
    hitstun: 0.35,
    cooldown: 3.4,
    energyCost: 0,
    visual: 'decay',
    element: 'morte',
    color: MORTE,
    onHit: { slow: { time: 2.2, mult: 0.7 } },
    sound: 'shockwave',
    hitSound: 'heavyPunch',
  },

  // v6.5.0 — KIT REFORMULADO (docs/reanalise-kits-defasados.md §2; combat/borisPowers.js): o Ataque Volátil e o Ataque
  // Poderoso viraram UM golpe carregado; a gadanha ganhou alcance de verdade (a Puxada); o trapézio virou mobilidade e
  // o Elmo Sangrento virou forma (cabeçadas e ombradas)
  abilities: [
    {
      // △ + ○ ATAQUE VOLÁTIL (cânone: gasta PE para DOBRAR a força; o Ataque Poderoso: +5 no acerto) — segure o ○
      id: 'ataqueVolatil',
      name: 'Ataque Volátil',
      input: 'carga+physical',
      type: 'chargedBlow',
      holdKey: 'physical',
      description: 'SEGURE o ○ para carregar e solte para descer a gadanha. Solto cedo sai rápido e fraco; carregado até o fim (o brilho estala) DOBRA a força: atravessa a defesa e derruba. Aguenta um golpe pequeno enquanto carrega.',
      energyCost: 25,
      cooldown: 10,
      charge: { max: 1.1, min: 0.08, ai: 0.85, damage: [34, 96], impact: [0.22, 0.42], breakAt: 0.98 },
      range: 2.9,
      arc: 110,
      knockback: 4.5,
      step: 6,
      whiffRecovery: 0.5,
      element: 'morte',
      color: MORTE,
      fullLabel: 'ATAQUE VOLÁTIL!',
      ai: { when: 'opening', max: 3 },
    },
    {
      // R2 + △ PUXADA DA GADANHA (PROPOSTA pela arma: a foice de cabo longo engancha e traz)
      id: 'puxadaGadanha',
      name: 'Puxada da Gadanha',
      input: 'block+carga',
      type: 'khopeshHook',
      ritual: false,
      anim: 'hammer_h',
      description: 'Estica a gadanha e engancha o adversário pela lâmina de até 6 m: puxa para a frente dele e, por 1,5 s, o alvo não consegue defender. Lenta para sair: dá para esquivar.',
      energyCost: 20,
      cooldown: 11,
      windup: 0.42,
      recovery: 0.36,
      lunge: 2,
      range: 6,
      damage: 32,
      noGuard: 1.5,
      color: MORTE,
      ai: { when: 'far', min: 3, max: 6 },
    },
    {
      // R2 + × ELMO SANGRENTO (cânone: o capacete romano que resiste a tiros e a Sangue) — agora uma FORMA
      id: 'elmoSangrento',
      name: 'Elmo Sangrento',
      input: 'block+jump',
      type: 'helmetForm',
      label: 'ELMO SANGRENTO',
      description: 'Veste o Elmo Sangrento por 8 s: os golpes físicos viram CABEÇADAS e OMBRADAS que empurram, aguenta 2 golpes sem recuar, recebe 20% menos dano (tiros quase não passam) e a Onda de Morte do □ sai 40% mais forte e mais larga.',
      energyCost: 25,
      cooldown: 20,
      duration: 8,
      takenMult: 0.8,
      rangedTakenMult: 0.5,
      armor: 2,
      rangedPatch: { damageMult: 1.4, radius: 1.3 },
      melee: {
        strikes: [
          { name: 'Ombrada', anim: 'shoulder_bash', dur: 0.4, active: [0.12, 0.22], damage: 30, range: 1.9, arc: 110, knockback: 2.0, lunge: 1.4, sound: 'swing', hitSound: 'heavyPunch', hitstop: 0.07 },
          { name: 'Cabeçada do Elmo', anim: 'headbutt', dur: 0.44, active: [0.16, 0.26], damage: 34, range: 1.7, arc: 90, knockback: 1.4, lunge: 1.0, guardCrush: 14, sound: 'swing', hitSound: 'heavyPunch', impactFx: 'smash', hitstop: 0.08 },
          { name: 'Ombrada pesada', anim: 'shoulder_bash', dur: 0.46, active: [0.16, 0.27], damage: 36, range: 1.9, arc: 110, knockback: 2.4, lunge: 1.6, sound: 'swing', hitSound: 'heavyPunch', hitstop: 0.08 },
          { name: 'Elmo contra o crânio', anim: 'headbutt', dur: 0.62, active: [0.26, 0.38], damage: 58, range: 1.8, arc: 100, lunge: 1.4, finisher: 'launch', guardCrush: 30, sound: 'slashFinal', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.6, hitstop: 0.12 },
        ],
        forward: { name: 'Aríete', anim: 'shoulder_bash', dur: 0.54, active: [0.2, 0.34], damage: 40, range: 2.0, arc: 110, knockback: 3.4, motion: [{ t: [0, 0.3], fwd: 6.5, stopClose: true }], guardCrush: 24, sound: 'swing', hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.5 },
      },
      ai: { when: 'near' },
    },
    {
      // △ + L2 SALTO DO TRAPEZISTA (PROPOSTA; base canônica: os gêmeos trapezistas do circo do pai)
      id: 'trapezio',
      name: 'Salto do Trapezista',
      input: 'carga+dodge',
      type: 'trapezeVault',
      description: 'Crava a gadanha, gira no cabo como no trapézio e cai até 7 m para onde o analógico aponta (sem direção: em cima do adversário). Intocável no giro; a queda derruba quem estiver perto.',
      energyCost: 15,
      cooldown: 7,
      distance: 7,
      height: 2.4,
      time: 0.5,
      plant: 0.14,
      recovery: 0.2,
      landRadius: 1.8,
      damage: 30,
      knockback: 3,
      element: 'morte',
      color: MORTE,
      ai: { when: 'far', min: 3, max: 9 },
    },
  ],

  // PELA FAMÍLIA LUKIC (PROPOSTA; o broche dos Lukic no sobretudo): ceifa, gira, e o Damir aparece para amaldiçoar a
  // bengala — a gadanha vira a FOICE AMALDIÇOADA dourada ("Saber tudo é perder tudo") e o golpe final escreve os
  // sigilos na pele do alvo (cânone do corte da foice)
  special: {
    name: 'Pela Família Lukic',
    banner: 'Por Lucas.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: GOLD,
    sound: 'specialStart',
    prepare: { anim: 'hammer_h', time: 0.35 },
    dash: { speed: 22, maxTime: 0.45, contact: 2.4 },
    standOff: 2.4,
    hits: [
      { t: 0.2, anim: 'hammer_h', dur: 0.4, share: 0.18, fx: { kind: 'slash', wide: true }, sound: 'bladeHit', shout: 'GRANDÃO TÁ AQUI.' },
      { t: 0.7, anim: 'hammer_diag', dur: 0.4, share: 0.18, fx: { kind: 'slash', flip: true }, sound: 'bladeHit' },
      // o DAMIR entra na cena (dono, 2026-11-21: "o damir deve aparecer na cutscene para amaldiçoar a arma para o boris"):
      // sai da fumaça ao lado do irmão, esfrega a bengala de prata e os sigilos dourados correm até a gadanha
      { t: 1.2, noHit: true, anim: 'concentrate', dur: 0.75, shout: 'IRMÃO. A FOICE.', ally: { model: 'damir', anims: { idle: 'idle_nubi' }, props: ['cane'], anim: 'concentrate', animTime: 0.8, curse: { from: 0.2, to: 0.7 }, color: GOLD } },
      { t: 1.95, noHit: true, anim: 'concentrate', dur: 0.4, shout: 'A FOICE AMALDIÇOADA', props: [['scythe', false], ['foice', true]] },
      { t: 2.45, anim: 'hammer_finisher', dur: 0.7, share: 0.64, fx: { kind: 'slash', big: true }, sound: 'slashFinal', final: true, shout: 'SABER TUDO É PERDER TUDO' },
    ],
    bannerAt: 0.2,
    length: 3.55,
  },

  // DESPERTAR (PROPOSTA, pelo Escapar da Morte do cânone): ele se recusa a cair — ainda de pé, bate e aguenta mais até o
  // fim do round, e se cura aos poucos
  awakening: {
    name: 'Ainda de Pé',
    banner: 'Eu ainda tô de pé, irmão.',
    type: 'awakenMode',
    mult: 1.12, affects: ['melee', 'ranged', 'ability'], cdRate: 1.2, regen: 3, heal: 0.12, takenMult: 0.85, speedMult: 1.04, aura: 'flame', color: MORTE,
  },

  passives: [
    { type: 'elementalAffinity', element: 'morte', mult: 1.1 }, // Afinidade com Morte
    { type: 'precognition' }, // Precognição (cânone: o sexto sentido contra perigos de perto)
    { type: 'resistant', kinds: ['melee'], mult: 0.92 }, // +5 de defesa contra ataques em alcance curto
    { type: 'escapeDeath' }, // Escapar da Morte (cânone): uma vez por round fica com 1 de vida
  ],
};
