// MARBAN (id: marban) — A VIGÍLIA (Treb Ciach, Irlanda, 890). Pedido do dono (2026-11-28): "fechar a grade da Vigília
// com 9". Notas de cânone em lore/A-VIGILIA.md.
// Wiki "Marban": o DRUIDA de Treb Ciach, mestre do Mael e antigo guerreiro da Vigília; velho experiente e sem paciência.
// Achado morto na cabana no ep. 2, o cadáver na forma real: ~2,30 m, cinza e carbonizado, o cabelo e a barba BRANCOS,
// os dedos alongados, os olhos todos pretos e as faixas pretas no rosto; as roupas, os cristais e as folhas viraram preto
// e cinza. A carta na mão dele dizia que talvez fosse dos TUATHA DÉ DANANN ("os povos dos montes", diz a Eileen) — o
// nome que a Vigília usa (a wiki associa os Tuatha Dé Danann aos Luzidios). "Marbán" = "cadáver" em gaélico antigo. Falas: "Sonhos são momentos
// fora da ordem natural..." e "Você é um morto que caminha. Você só não sabe disso ainda."
// Visual (cânone): cabelo e barba LONGOS ruivos com mechas grisalhas; o manto VERDE longo com as mangas rasgadas, as
// faixas verde e laranja, a COROA de couro com dois galhos como chifres e o adorno de OLHO, a manta de folhas, o cinto e
// o CAJADO de madeira torcida com a AMETISTA amarrada com corda.
// PROPOSTA de jogo (marcada): o elemento, as sequências de cajado, o raio de ametista, os números, o especial
// "O Círculo Fora da Ordem" e a Transformação "Marban — Tuatha Dé Danann" (forms/marban_tuatha.js; a forma real é cânone, o
// kit não). O ritual da Chama de Proteção é cânone (foi ele quem ensinou ao Mael).
const WOOD = 0x6a4a30;
const MOSS = 0x4a7a3a; // o verde do manto
const AMETHYST = 0x9a5ad0; // a pedra do cajado
const FLAME = 0xffd25a; // a chama amarela da proteção
const DEATH = 0x5a5660;

export default {
  id: 'marban',
  name: 'MARBAN',
  model: 'marban',
  color: '#9a5ad0',
  origin: 'A Vigília',
  element: 'morte', // PROPOSTA: "Marbán" é "cadáver", e o corpo era de um dos Tuatha Dé Danann
  energyColor: AMETHYST,
  info: {
    weapon: 'O cajado de madeira torcida com a ametista amarrada',
    style: 'O druida velho e sem paciência: varridas longas de cajado, raios de ametista de longe, sonhos que tiram o adversário da ordem natural e as raízes de Treb Ciach',
    identity: 'O druida de Treb Ciach, mestre do Mael',
    tagline: 'Sonhos são momentos fora da ordem natural...',
  },
  stats: { moveSpeed: 7.4, attackSpeed: 0.96 }, // velho, mas o cajado é comprido (PROPOSTA)
  anims: { idle: 'idle_nubi', run: 'run', charge: 'charge', victory: 'vic_marban', block: 'block_hammer', blockHeavy: 'block_heavy' },
  chargeFx: { style: 'aura', color: AMETHYST, smoke: 0x1e1a24 },
  dodge: { style: 'default', distance: 4.4 },

  // O CAJADO de madeira torcida: varridas longas, a ponta com a ametista e a batida no chão
  melee: {
    name: 'Cajado do Druida',
    strikes: [
      { name: 'Varrida do Cajado', anim: 'hammer_h', dur: 0.4, active: [0.13, 0.22], damage: 27, range: 2.8, arc: 150, knockback: 0.9, lunge: 0.7, sound: 'swing', hitSound: 'impact', trail: { color: WOOD, tilt: 0.05, wide: true } },
      { name: 'Volta do Cajado', anim: 'hammer_diag', dur: 0.42, active: [0.16, 0.26], damage: 29, range: 2.8, arc: 140, knockback: 1.0, lunge: 0.7, sound: 'swing', hitSound: 'impact', trail: { color: WOOD, roll: 0.8 } },
      { name: 'Paciência Curta', anim: 'hammer_v', dur: 0.5, active: [0.22, 0.32], damage: 35, range: 2.9, arc: 80, knockback: 1.4, lunge: 0.8, guardCrush: 14, sound: 'swing', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.1, hitstop: 0.07, trail: { color: AMETHYST, roll: 1.55 } },
      { name: 'A Ponta da Ametista', anim: 'thrust', dur: 0.6, active: [0.22, 0.34], damage: 54, range: 3.0, arc: 70, lunge: 1.1, finisher: 'launch', element: 'morte', sound: 'slashFinal', hitSound: 'heavyPunch', impactScale: 1.4, hitstop: 0.1, trail: { color: AMETHYST, big: true } },
    ],
    up: { name: 'O Cajado Ergue', anim: 'hammer_up', dur: 0.48, active: [0.17, 0.27], damage: 35, range: 2.7, arc: 120, lunge: 0.6, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'impact', trail: { color: WOOD, tilt: -1.3 } },
    down: { name: 'Cajado na Terra', anim: 'hammer_ground', dur: 0.56, active: [0.22, 0.34], damage: 39, range: 2.7, arc: 100, lunge: 0.7, finisher: 'knockdown', sound: 'swing', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.1, groundFx: 'dust', groundScale: 0.6, hitstop: 0.08 },
    forward: { name: 'Estocada do Velho', anim: 'thrust', dur: 0.5, active: [0.2, 0.3], damage: 31, range: 3.1, arc: 60, knockback: 2.0, motion: [{ t: [0, 0.22], fwd: 4.6, stopClose: true }], sound: 'swing', hitSound: 'impact', trail: { color: WOOD } },
    back: { name: 'Sai da Minha Frente', anim: 'hammer_h', dur: 0.48, active: [0.22, 0.3], damage: 29, range: 2.8, arc: 150, knockback: 2.6, motion: [{ t: [0, 0.14], back: 2.2 }], sound: 'swing', hitSound: 'impact', trail: { color: WOOD, tilt: 0.05 } },
    side: { name: 'Giro do Druida', anim: 'hammer_h', dur: 0.46, active: [0.15, 0.27], damage: 27, range: 2.9, arc: 300, knockback: 1.7, motion: [{ t: [0, 0.22], side: 2.2 }], sound: 'swing', hitSound: 'impact', trail: { color: MOSS, wide: true } },
    air: { name: 'O Cajado Desce', anim: 'hammer_air', dur: 0.48, active: [0.17, 0.33], damage: 33, range: 2.7, arc: 110, knockback: 3, slam: 15, vertical: 2.2, sound: 'swing', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.1, trail: { color: WOOD, roll: 1.4 } },
  },

  // □ RAIO DE AMETISTA (PROPOSTA): a pedra amarrada no cajado acende e solta o raio roxo
  ranged: {
    name: 'Raio de Ametista',
    type: 'projectile',
    anim: 'point',
    origin: 'chest',
    windup: 0.22,
    recovery: 0.24,
    count: 1,
    interval: 0,
    damage: 20,
    range: 20,
    speed: 30,
    radius: 0.34,
    spread: 0,
    knockback: 0.8,
    hitstun: 0.4,
    cooldown: 1.05,
    energyCost: 0,
    visual: 'mindSigil',
    element: 'morte',
    color: AMETHYST,
    sound: 'ritual',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ FORA DA ORDEM NATURAL (a fala é cânone: "Sonhos são momentos fora da ordem natural..."): põe o alvo num
      // sonho acordado — por um tempo ele anda para onde não quer
      id: 'sonhos',
      name: 'Fora da Ordem Natural',
      input: 'carga+ranged',
      type: 'mentalMaze',
      description: '"Sonhos são momentos fora da ordem natural...": o alvo na frente entra num sonho acordado e, por alguns segundos, anda numa direção que muda sozinha.',
      energyCost: 28,
      cooldown: 18,
      windup: 0.45,
      recovery: 0.3,
      range: 11,
      arc: 60,
      duration: 2.3,
      color: AMETHYST,
      ai: { when: 'far', min: 3 },
    },
    {
      // △ + ○ TOQUE DO CADÁVER (PROPOSTA; cânone: "Você é um morto que caminha. Você só não sabe disso ainda." e
      // "Marbán" = "cadáver"): um dedo no peito e o alvo começa a definhar
      id: 'toqueCadaver',
      name: 'Toque do Cadáver',
      input: 'carga+physical',
      type: 'deathTouch',
      shout: 'Você é um morto que caminha.',
      description: '"Você só não sabe disso ainda.": um dedo no peito e o alvo definha — dano contínuo, mais lento e mais fraco por alguns segundos. Curtíssimo alcance; dá para esquivar.',
      energyCost: 32,
      cooldown: 20, // v6.1.0 (PROPOSTA): 24 → 20 — o Toque do Cadáver quase não aparecia na luta
      windup: 0.42,
      recovery: 0.35,
      range: 1.7,
      damage: 36,
      duration: 5,
      dps: 7,
      slow: 0.85,
      weaken: 0.88,
      color: DEATH,
      ai: { when: 'close' },
    },
    {
      // R2 + △ RAÍZES DO DRUIDA (PROPOSTA; o mesmo saber que ele ensinou ao Mael): o cajado bate e a floresta segura
      id: 'raizesDruida',
      name: 'Raízes do Druida',
      input: 'block+carga',
      type: 'rootTrap',
      description: 'Bate o cajado no chão: as raízes da floresta de Treb Ciach sobem sob o adversário e o prendem por um instante.',
      energyCost: 24,
      cooldown: 11, // v6.1.0 (revisão do kit, PROPOSTA): 13 → 11, raio 1,4 → 1,7, dano 40 → 42
      range: 15,
      radius: 1.7,
      delay: 0.5,
      hold: 1.2,
      damage: 42,
      color: MOSS,
      rootColor: 0x4a3420,
      flower: false,
      organic: true, // v6.1.0: as raízes vivas (tentáculos verdes que enrolam no alvo) e as flores do druida
      ai: { when: 'far', min: 2.5 },
    },
    {
      // R2 + × CHAMA DE PROTEÇÃO (cânone: o ritual que o Marban ensinou ao Mael; o fogo amarelo que guarda a vila)
      id: 'chamaProtecao',
      name: 'Chama de Proteção',
      input: 'block+jump',
      type: 'selfBuff',
      buffType: 'chamaProtecao',
      label: 'CHAMA DE PROTEÇÃO',
      anim: 'cast_up',
      animTime: 0.5,
      sound: 'ritual',
      description: 'O ritual que ele ensinou ao Mael: a chama amarela envolve o corpo e por 6 s recebe 35% menos dano e aguenta 2 golpes sem recuar.',
      energyCost: 22,
      cooldown: 20,
      duration: 6,
      takenMult: 0.65,
      armor: 2,
      castFx: 'protectionFlame',
      trail: false,
      color: FLAME,
      ai: { when: 'hurt' },
    },
    {
      // △ + L2 ERVAS DO DRUIDA (PROPOSTA): o velho mastiga as ervas da bolsa e o corpo se refaz
      id: 'ervasDruida',
      name: 'Ervas do Druida',
      input: 'carga+dodge',
      type: 'healOverTime',
      description: 'Mastiga as ervas da bolsa do druida: recupera vida por 2,5 s e limpa os efeitos.',
      energyCost: 26,
      cooldown: 22,
      heal: 90,
      duration: 2.5,
      cleanse: true,
      style: 'mist',
      color: MOSS,
      ai: { when: 'hurt' },
    },
  ],

  // O CÍRCULO FORA DA ORDEM (PROPOSTA; specials/cinematicCombo.js): o druida perde a paciência — varre, bate, ergue com
  // o cajado e crava a ametista no chão
  special: {
    name: 'O Círculo Fora da Ordem',
    banner: 'Você só não sabe disso ainda.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: AMETHYST,
    sound: 'specialStart',
    prepare: { anim: 'cast_up', time: 0.35 },
    dash: { speed: 20, maxTime: 0.55, contact: 2.2 },
    standOff: 1.7,
    hits: [
      { t: 0.2, anim: 'hammer_h', dur: 0.4, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', call: 'SEM PACIÊNCIA', victimAnim: 'stagger', push: 0.06 },
      { t: 0.65, anim: 'hammer_diag', dur: 0.4, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', push: 0.05 },
      { t: 1.05, anim: 'hammer_v', dur: 0.45, share: 0.16, fx: { kind: 'punch' }, sound: 'heavyPunch', push: 0.08 },
      { t: 1.5, anim: 'hammer_up', dur: 0.4, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', push: 0.1 },
      { t: 2.0, anim: 'hammer_ground', dur: 0.55, share: 0.42, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'VOCÊ É UM MORTO QUE CAMINHA.' },
    ],
    bannerAt: 0.15,
    length: 2.8,
  },

  // MARBAN — TUATHA DÉ DANANN (a forma real é cânone, o cadáver do ep. 2; virar Transformação é PROPOSTA): o velho se desfaz e
  // aparece o que sempre esteve ali — mais alto, esguio, a pele cinza, os dedos compridos e as faixas pretas no rosto
  awakening: {
    name: 'A Forma Real',
    banner: 'Marbán quer dizer cadáver.',
    type: 'maskTransform',
    form: 'marban_tuatha',
    formBanner: 'MARBAN — TUATHA DÉ DANANN',
    sound: 'fearGaze',
    tint: 0x8a8690,
    duration: 0,
    bonusHealth: 100,
    color: 0x8a8690,
  },

  passives: [
    { type: 'resistant', mult: 0.94, kinds: ['ability'] }, // o druida velho já viu de tudo (PROPOSTA)
  ],
};
