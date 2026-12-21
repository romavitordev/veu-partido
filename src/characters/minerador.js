// O MINERADOR (id: minerador) — o Luzidio das Minas de Santo Berço, JOGÁVEL. Pedido do dono (2026-12-14: "assim como o
// minerador e outros personagens, ele virá para o modo de luta"; 2026-12-18).
// Wiki "Minerador" / O Segredo na Floresta: alto e forte, 50 a 60 anos, pele cinza, orelhas pontudas, o capacete com o
// CRISTAL VERMELHO que aquece quem está perto, e a PICARETA enorme. Brincalhão e cheio de piadas até o segredo do santo
// ser ameaçado: aí vira FÚRIA. Arrancou o BRAÇO do Arthur com a picareta, ARRASTOU o Cesar até o Cristal Negro (o transe da
// espiral) e arremessa a PEDRA VERMELHA, que queima. Morreu dizendo "Não... Não... Meu santo...".
// O kit é o da luta dele no modo Outro Lado (pve/minasFights.js MINER): o golpe de cima, o Arrasto, o braço ferido e a
// Fúria. PROPOSTA: os nomes dos golpes, o botão de cada um e todos os números.
// Modelo: public/models/minerador.glb (o mesmo da história), a picareta nas duas mãos por models/santoBercoProps.js.
const RED = 0xe84a2a; // o cristal vermelho do capacete
const IRON = 0x8a8a92;
const ROCK = 0x7a6a5a;
const BLACK = 0x6a4a8a; // a espiral do Cristal Negro

export default {
  id: 'minerador',
  name: 'MINERADOR',
  model: 'minerador_luta',
  color: '#e84a2a',
  origin: 'Santo Berço',
  element: 'morte',
  energyColor: RED,
  info: {
    weapon: 'A enorme picareta e as pedras vermelhas das Minas',
    style: 'Gigante bem-humorado: pancadas pesadas que ferem o braço, arrasta a presa até o Cristal Negro e perde a graça quando fica com raiva',
    identity: 'O Luzidio que guarda as Minas de Santo Berço e o segredo do santo',
    tagline: 'Conhece a da toupeira? Não? Melhor assim.',
  },
  stats: { moveSpeed: 7.0, attackSpeed: 0.98 },
  anims: { idle: 'idle_hammer', run: 'run', charge: 'charge', victory: 'vic_minerador', block: 'block_hammer', blockHeavy: 'block_heavy' },
  grip: {
    twoHand: true,
    reach: 0.42,
    carry: { sR: [-0.55, 0.35, -0.35], eR: [-1.6, 0, 0] },
    freeLeft: ['point', 'victory', 'throw_l', 'charge', 'defeat', 'hit', 'launched', 'fall', 'getup', 'concentrate', 'grab', 'shove', 'breath', 'arena_wall', 'taunt_roar'],
  },
  portrait: { anim: 'vic_minerador' }, // a picareta ao lado: na guarda o cabo cortava o rosto
  chargeFx: { style: 'default', color: RED },
  dodge: { style: 'default', distance: 4.4 },

  melee: {
    name: 'Picareta',
    strikes: [
      { name: 'Picaretada lateral', anim: 'hammer_h', dur: 0.42, active: [0.13, 0.23], damage: 33, range: 2.5, arc: 140, knockback: 1.3, lunge: 1.0, sound: 'swing', hitSound: 'axeHit', impactScale: 1.2, trail: { color: IRON, tilt: 0.05 } },
      { name: 'Picaretada cruzada', anim: 'hammer_diag', dur: 0.48, active: [0.18, 0.29], damage: 36, range: 2.5, arc: 120, knockback: 1.4, lunge: 1.0, sound: 'swing', hitSound: 'axeHit', impactScale: 1.3, trail: { color: IRON, roll: 0.8 } },
      { name: 'Quebrar a rocha', anim: 'hammer_v', dur: 0.54, active: [0.24, 0.35], damage: 43, range: 2.6, arc: 80, knockback: 1.7, lunge: 1.1, guardCrush: 22, sound: 'swing', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.5, groundFx: 'dust', groundScale: 0.8, hitstop: 0.09, trail: { color: IRON, roll: 1.55 } },
      { name: 'Fim do Veio', anim: 'hammer_finisher', dur: 0.78, active: [0.34, 0.49], damage: 64, range: 2.6, arc: 170, lunge: 1.5, finisher: 'launch', armor: { from: 0.12, to: 0.34, max: 35 }, sound: 'slashFinal', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.9, hitstop: 0.12, trail: { color: RED, roll: 1.4, big: true } },
    ],
    up: { name: 'Picareta de baixo', anim: 'hammer_up', dur: 0.5, active: [0.18, 0.29], damage: 42, range: 2.5, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'axeHit', impactScale: 1.4, trail: { color: IRON, tilt: -1.3 } },
    down: { name: 'Cravar no chão', anim: 'hammer_ground', dur: 0.58, active: [0.23, 0.36], damage: 48, range: 2.5, arc: 100, lunge: 0.9, finisher: 'knockdown', sound: 'swing', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.5, groundFx: 'smash', groundScale: 0.9, hitstop: 0.1 },
    forward: { name: 'Ombrada do Mineiro', anim: 'shoulder_charge', dur: 0.5, active: [0.16, 0.3], damage: 38, range: 2.1, arc: 110, knockback: 3.0, guardCrush: 16, motion: [{ t: [0, 0.28], fwd: 5.6, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.4 },
    back: { name: 'Recua e crava', anim: 'hammer_h', dur: 0.52, active: [0.25, 0.34], damage: 36, range: 2.5, arc: 130, knockback: 2.6, motion: [{ t: [0, 0.15], back: 1.7 }, { t: [0.18, 0.32], fwd: 1.9, stopClose: true }], sound: 'swing', hitSound: 'axeHit', impactScale: 1.3, trail: { color: IRON, tilt: 0.05 } },
    side: { name: 'Varrer a galeria', anim: 'hammer_h', dur: 0.48, active: [0.18, 0.28], damage: 34, range: 2.5, arc: 165, knockback: 1.9, motion: [{ t: [0, 0.24], side: 2.4 }], sound: 'swing', hitSound: 'axeHit', impactScale: 1.2, trail: { color: IRON, tilt: 0.2 } },
    air: { name: 'Desabamento', anim: 'hammer_air', dur: 0.5, active: [0.18, 0.34], damage: 40, range: 2.5, arc: 110, knockback: 3.2, slam: 17, vertical: 2.1, sound: 'swing', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.4, trail: { color: IRON, roll: 1.4 } },
  },

  // □ PEDRA VERMELHA (cânone: ele arremessa a pedra vermelha, e ela queima)
  ranged: {
    name: 'Pedra Vermelha',
    description: 'Arremessa uma pedra vermelha das Minas, quente como brasa: acerta e queima por alguns segundos.',
    type: 'projectile',
    anim: 'throw_l',
    origin: 'handL',
    windup: 0.28,
    recovery: 0.3,
    count: 1,
    interval: 0,
    damage: 26,
    range: 18,
    speed: 25,
    radius: 0.42,
    spread: 0,
    knockback: 1.4,
    hitstun: 0.36,
    cooldown: 2.6,
    energyCost: 0,
    visual: 'druidStone',
    color: RED,
    burn: { dps: 5, duration: 2.5 },
    sound: 'swing',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ ARRANCAR O BRAÇO (cânone: o braço do Arthur): a picaretada de cima que fere o braço
      id: 'arrancarBraco',
      name: 'Arrancar o Braço',
      input: 'carga+physical',
      type: 'heavyBlow',
      description: 'Ergue a picareta e desce no braço do adversário: dano pesado e BRAÇO FERIDO — por 6 s ele bate e atira 22% mais fraco. Aguenta um golpe na preparação; no vazio, a picareta fica cravada.',
      energyCost: 25,
      cooldown: 11,
      anim: 'hammer_heavy',
      duration: 0.95,
      armorFrom: 0.08,
      impact: 0.5,
      step: 3.2,
      stepTime: 0.22,
      track: true,
      range: 2.9,
      arc: 110,
      damage: 82,
      knockback: 4,
      guardCrush: 30,
      whiffRecovery: 0.4,
      wound: { mult: 0.78, duration: 6 },
      element: 'morte',
      hitSound: 'axeHit',
      color: RED,
    },
    {
      // △ + □ ARRASTO AO CRISTAL NEGRO (cânone: ele arrastou o Cesar até o cristal; o transe não fere)
      id: 'arrastoCristal',
      name: 'Arrasto ao Cristal Negro',
      input: 'carga+ranged',
      type: 'crystalDrag',
      description: 'Agarra pela roupa e ARRASTA o adversário; o Cristal Negro brota do chão e a espiral o deixa em TRANSE: parado e perdendo muita Sanidade. Não tira vida. Esquivar o agarrão evita tudo.',
      energyCost: 22,
      cooldown: 16,
      windup: 0.3,
      lunge: 6,
      range: 1.5,
      drag: 0.7,
      speed: 6.5,
      trance: 1.25,
      recovery: 0.35,
      drain: 35,
      color: BLACK,
      ai: { when: 'close' },
    },
    {
      // △ + L2 DERRUBAR O TETO (PROPOSTA: o chefe faz as pedras tremerem): a picareta no chão racha a pedra em volta
      id: 'derrubarTeto',
      name: 'Derrubar o Teto',
      input: 'carga+dodge',
      type: 'stompQuake',
      anim: 'hammer_ground',
      description: 'Crava a picareta no chão: a rocha racha em volta e derruba quem estiver perto.',
      energyCost: 22,
      cooldown: 12,
      duration: 0.8,
      impact: 0.42,
      radius: 3.6,
      damage: 48,
      armorMax: 60,
      color: ROCK,
    },
    {
      // R2 + × A DA TOUPEIRA (cânone: cheio de piadas): provoca com uma piada; quem vem bater leva a resposta
      id: 'piadaToupeira',
      name: 'Conhece a da Toupeira?',
      input: 'block+jump',
      type: 'arenaCounterStance',
      description: 'Conta uma piada de braços abertos: um golpe físico ou habilidade que chegar de frente é segurado e ele devolve a risada com duas pancadas e um arremesso. Não segura projéteis nem especiais; no vazio, fica aberto.',
      window: [0.08, 0.8],
      recovery: 0.42,
      reach: 2.6,
      energyCost: 16,
      cooldown: 10,
      damage: 50,
      range: 2.6,
      color: RED,
      taunt: 'CONHECE A DA TOUPEIRA?',
      label: 'HAHAHA!',
      riposte: {
        windup: 0.06,
        range: 2.7,
        lunge: 4,
        hold: 0.5,
        blows: 2,
        blowAnims: ['headbutt', 'hook_r'],
        blowDamage: 16,
        final: 'throw',
        finalDamage: 28,
        label: 'NÃO ENTENDEU?',
        color: RED,
      },
    },
    {
      // R2 + △ LUZ DO CAPACETE (cânone, wiki "O Minerador": o capacete com o Cristal Vermelho "usado para iluminar o
      // caminho" nas Minas escuras). Antes (até 2026-12-21) era uma cura, o "Capacete Quente" — o cristal não cura no
      // cânone (quem cura são os Verdes). Agora ele vira o capacete para o adversário e o clarão vermelho ofusca.
      id: 'luzCapacete',
      name: 'Luz do Capacete',
      input: 'block+carga',
      type: 'photoFlash',
      description: 'Abaixa a cabeça e acende o Cristal Vermelho do capacete na cara do adversário: quem estiver à frente e olhando fica CEGO por 1,6 s e ATORDOADO por um instante. De costas ou esquivando na hora, escapa.',
      energyCost: 20,
      cooldown: 15,
      windup: 0.36,
      step: 0,
      range: 7,
      arc: 70,
      lookArc: 110,
      blind: 1.6,
      from: 'head',
      color: RED,
      ai: { when: 'mid' },
    },
  ],

  // O SEGREDO DAS MINAS (PROPOSTA, pela luta do cânone): a risada some, três picaretadas e a última racha a rocha
  special: {
    name: 'O Segredo das Minas',
    banner: 'Ninguém sai daqui contando do meu santo.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: RED,
    sound: 'specialStart',
    physical: true,
    prepare: { anim: 'taunt_roar', time: 0.5 },
    dash: { speed: 19, maxTime: 0.55, contact: 2.2 },
    standOff: 1.7,
    hits: [
      { t: 0.6, anim: 'shoulder_bash', dur: 0.36, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', victimAnim: 'stagger', push: 0.08 },
      { t: 1.05, anim: 'hammer_h', dur: 0.42, share: 0.18, fx: { kind: 'smash' }, sound: 'axeHit', push: 0.08 },
      { t: 1.5, anim: 'hammer_diag', dur: 0.46, share: 0.2, fx: { kind: 'smash', flip: true }, sound: 'axeHit', push: 0.08, shout: 'CADÊ A GRAÇA AGORA?' },
      { t: 2.2, anim: 'hammer_heavy', dur: 0.7, share: 0.48, fx: { kind: 'smash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, call: 'MEU SANTO!' },
    ],
    bannerAt: 0.2,
    length: 3.2,
    endReaction: { knockback: 5, lowLaunch: true },
  },

  // FÚRIA (cânone: some a graça e vem a fúria quando o segredo é ameaçado)
  awakening: {
    name: 'Fúria do Minerador',
    banner: 'Não... Não... Meu santo...', // (cânone: as últimas palavras dele)
    type: 'awakenMode',
    anim: 'taunt_roar',
    mult: 1.16, affects: ['melee', 'ability'], takenMult: 0.9, speedMult: 1.12, heal: 0.08, aura: 'flame', color: RED,
  },

  passives: [
    { type: 'resistant', mult: 0.94, kinds: ['melee'] }, // corpo de Luzidio: aguenta melhor golpes físicos (o mesmo do Ferreiro)
  ],
};
