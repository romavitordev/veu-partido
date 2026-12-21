// O PORTEIRO (id: porteiro) — o Luzidio do portão de Santo Berço, JOGÁVEL. Pedido do dono (2026-12-14 e 2026-12-18).
// Wiki "Porteiro" / O Segredo na Floresta: magro, ~1,78 m, filho do Ferreiro e EX-MANANCIAL; toca o SINO DA TORRE que avisa
// a noite, conhece os SIGILOS das portas, matou o Ajudante e o Coletor com a FACA "para libertá-los", entalhou o SÍMBOLO
// ESPIRAL no Cristal Negro para acabar com a hipnose, joga o CRISTAL VERDE que cura, esconde uma mordida debaixo das
// LUVAS marrons sem dedos e morreu distraindo os Luzidios para o grupo fugir.
// PROPOSTA: os nomes dos golpes, o despertar e todos os números.
// Modelo: public/models/porteiro.glb (o mesmo da história), a faca por models/santoBercoProps.js.
const GREEN = 0x4ae07a;
const PALE = 0xc8ccd4; // a pele cinza e a lâmina
const NIGHT = 0x8a9ad8; // a noite de Santo Berço
const SIGIL = 0x9a8ac8; // os sigilos das portas

export default {
  id: 'porteiro',
  name: 'PORTEIRO',
  model: 'porteiro_luta',
  color: '#8a9ad8',
  origin: 'Santo Berço',
  element: 'morte',
  energyColor: NIGHT,
  info: {
    weapon: 'A faca, o sino da torre e os Cristais Verdes',
    style: 'Rápido e calado: chama a noite com o sino, tranca o adversário com o sigilo das portas e aparece nas costas com a faca',
    identity: 'O Luzidio que foi Manancial e ajudou quem veio de fora',
    tagline: 'Quando o sino tocar, não fique na rua.',
  },
  stats: { moveSpeed: 8.4, attackSpeed: 1.1 },
  anims: { idle: 'idle_knife', run: 'run', charge: 'charge', victory: 'vic_porteiro', block: 'block' },
  chargeFx: { style: 'default', color: NIGHT },
  dodge: { style: 'default', distance: 5.6 },

  melee: {
    name: 'Faca',
    strikes: [
      { name: 'Corte', anim: 'knife_1', dur: 0.25, active: [0.07, 0.14], damage: 20, range: 1.7, arc: 100, knockback: 0.5, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit', trail: { color: PALE, tilt: 0.1 } },
      { name: 'Corte de volta', anim: 'knife_2', dur: 0.25, active: [0.07, 0.14], damage: 20, range: 1.7, arc: 100, knockback: 0.5, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit', trail: { color: PALE, flip: true } },
      { name: 'Corte fundo', anim: 'knife_3', dur: 0.29, active: [0.09, 0.17], damage: 24, range: 1.8, arc: 120, knockback: 0.8, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Estocada', anim: 'thrust', dur: 0.31, active: [0.11, 0.18], damage: 27, range: 1.9, arc: 60, knockback: 1.0, lunge: 1.2, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Descansa', anim: 'knife_final', dur: 0.52, active: [0.18, 0.29], damage: 52, range: 2.0, arc: 90, lunge: 1.4, finisher: 'launch', hitstop: 0.1, bleed: { dps: 3, duration: 2 }, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.6, trail: { color: NIGHT, big: true } },
    ],
    up: { name: 'Faca para cima', anim: 'slash_up', dur: 0.41, active: [0.13, 0.25], damage: 32, range: 1.9, arc: 120, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'blade', hitSound: 'bladeHit', trail: { color: PALE, tilt: -1.3 } },
    down: { name: 'Rasteira', anim: 'kick_low', dur: 0.41, active: [0.14, 0.24], damage: 33, range: 1.9, arc: 130, lunge: 1, finisher: 'knockdown', sound: 'swing', hitSound: 'kick' },
    forward: { name: 'Passo e faca', anim: 'dash_slash', dur: 0.39, active: [0.12, 0.22], damage: 29, range: 2.0, arc: 110, knockback: 1.8, motion: [{ t: [0, 0.21], fwd: 5.8, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: PALE } },
    back: { name: 'Recua e corta', anim: 'knife_evade', dur: 0.48, active: [0.26, 0.34], damage: 27, range: 1.9, arc: 140, knockback: 1.4, iframes: [0, 0.25], motion: [{ t: [0, 0.22], back: 3.1 }], sound: 'blade', hitSound: 'bladeHit' },
    side: { name: 'Corte de lado', anim: 'knife_3', dur: 0.36, active: [0.1, 0.2], damage: 25, range: 1.9, arc: 170, knockback: 1.2, motion: [{ t: [0, 0.2], side: 2.9 }], sound: 'blade', hitSound: 'bladeHit', trail: { color: PALE, wide: true } },
    air: { name: 'Do alto da torre', anim: 'air_knife', dur: 0.4, active: [0.14, 0.3], damage: 29, range: 1.9, arc: 110, knockback: 3, slam: 15, vertical: 2.3, sound: 'blade', hitSound: 'bladeHit', trail: { color: PALE } },
  },

  // □ FACA ARREMESSADA (PROPOSTA: a faca é dele no cânone; arremessar é do jogo)
  ranged: {
    name: 'Faca Arremessada',
    type: 'projectile',
    anim: 'throw_r',
    origin: 'hand',
    hideProp: 'knife',
    windup: 0.15,
    recovery: 0.24,
    count: 1,
    interval: 0,
    damage: 25,
    range: 22,
    speed: 42,
    radius: 0.3,
    spread: 0,
    knockback: 0.7,
    hitstun: 0.32,
    cooldown: 1.7,
    energyCost: 0,
    visual: 'knife',
    color: PALE,
    sound: 'knifeThrow',
    hitSound: 'bladeHit',
  },

  abilities: [
    {
      // △ + ○ LIBERTAR (cânone: matou o Ajudante e o Coletor para libertá-los): passa pelo alvo e fica nas costas dele
      id: 'libertar',
      name: 'Libertar',
      input: 'carga+physical',
      type: 'dashStrike',
      description: 'Avança com a faca, corta e rola para as costas do adversário, que fica desprevenido e sangrando.',
      energyCost: 20,
      cooldown: 9,
      anim: 'dash_slash',
      windup: 0.14,
      distance: 7,
      speed: 25,
      recovery: 0.26,
      range: 1.9,
      damage: 42,
      knockback: 0.4,
      hitstun: 0.55,
      reposition: 1.3,
      bleed: { dps: 4, duration: 3 },
      color: NIGHT,
      ai: { when: 'far', min: 2.5, max: 7 },
    },
    {
      // △ + □ O SINO DA TORRE (cânone: o sino que avisa a noite)
      id: 'sinoTorre',
      name: 'O Sino da Torre',
      input: 'carga+ranged',
      type: 'nightBell',
      description: 'Toca o sino que avisa a noite: quem estiver perto trava por um instante e, por 6 s, anda mais devagar e bate 15% mais fraco. O Porteiro conhece o escuro e corre mais.',
      energyCost: 24,
      cooldown: 17,
      windup: 0.45,
      range: 7,
      stun: 0.5,
      duration: 6,
      mult: 0.85,
      speedMult: 0.8,
      selfSpeed: 1.12,
      color: NIGHT,
    },
    {
      // △ + L2 ESPIRAL NA PEDRA (cânone, wiki "O Porteiro": nas Minas ele foi achado "desenhando na pedra com uma faca
      // manchada de sangue o Símbolo Espiral" — a espiral do Cristal Preto é a que hipnotiza os Luzidios). Antes (até
      // 2026-12-21) era o "Sigilo da Porta", sem base no cânone. A mecânica (prender quem não sai de cima) ficou.
      id: 'espiralPedra',
      name: 'Espiral na Pedra',
      input: 'carga+dodge',
      type: 'rootTrap',
      description: 'Risca com a faca a espiral na pedra debaixo do adversário: se ele não sair de cima a tempo, fica PRESO olhando a espiral.',
      energyCost: 22,
      cooldown: 14,
      delay: 0.55,
      range: 11,
      radius: 1.5,
      hold: 1.2,
      damage: 22,
      rootColor: 0x2a2632,
      flower: false,
      label: 'HIPNOTIZADO',
      color: SIGIL,
      ai: { when: 'mid' },
    },
    {
      // R2 + × SÍMBOLO ESPIRAL (cânone: "O Símbolo era tudo pra mim" — longe dele, desenhava o Símbolo até se sentir
      // aliviado; o mesmo símbolo que ele entalhou no Cristal Preto para acabar com a hipnose)
      id: 'simboloEspiral',
      name: 'Símbolo Espiral',
      input: 'block+jump',
      type: 'selfBuff',
      buffType: 'simboloEspiral',
      label: 'SÍMBOLO ESPIRAL',
      anim: 'concentrate',
      description: 'Desenha o Símbolo Espiral na palma da luva até se acalmar: por 5 s recebe 40% menos dano.',
      energyCost: 20,
      cooldown: 20,
      duration: 5,
      takenMult: 0.6,
      color: SIGIL,
      ai: { when: 'hurt' },
    },
    {
      // R2 + △ CRISTAL VERDE (cânone: ele joga o cristal verde que cura)
      id: 'cristalVerdePorteiro',
      name: 'Cristal Verde',
      input: 'block+carga',
      type: 'healOverTime',
      description: 'Aperta um Cristal Verde na mão: recupera vida por 3 s (mais se ficar parado).',
      energyCost: 25,
      cooldown: 21,
      heal: 145,
      duration: 3,
      stillBonus: 1.3,
      style: 'mist',
      color: GREEN,
      ai: { when: 'hurt' },
    },
  ],

  // SILÊNCIO NO CRISTAL (PROPOSTA, pelo cânone: entalhou o símbolo no Cristal Negro e distraiu os Luzidios): some na noite,
  // volta nas costas, três cortes e o último risca a espiral no adversário
  special: {
    name: 'Silêncio no Cristal',
    banner: 'Corram! Eu distraio eles!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: NIGHT,
    sound: 'bellToll',
    prepare: { anim: 'cast_up', time: 0.45 },
    dash: { speed: 27, maxTime: 0.45, contact: 1.8 },
    standOff: 1.2,
    hits: [
      { t: 0.25, noHit: true, anim: 'vanish', dur: 0.3, vanish: 0.4, shout: 'POR AQUI!' },
      { t: 0.8, anim: 'knife_1', dur: 0.28, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', behind: true, push: 0.04 },
      { t: 1.1, anim: 'knife_2', dur: 0.28, share: 0.14, fx: { kind: 'slash', flip: true }, sound: 'bladeHit', push: 0.04 },
      { t: 1.42, anim: 'thrust', dur: 0.34, share: 0.2, fx: { kind: 'stab' }, sound: 'bladeHit', victimAnim: 'stagger', bleed: { dps: 4, duration: 3 } },
      { t: 2.05, anim: 'knife_final', dur: 0.52, share: 0.52, fx: { kind: 'cross', big: true, color: NIGHT, color2: PALE }, sound: 'slashFinal', closeIn: true, final: true, call: 'DESCANSA' },
    ],
    bannerAt: 0.2,
    length: 2.9,
  },

  // DESPERTAR: SEM AS LUVAS (cânone: a mordida que ele esconde e o passado de Manancial; acordar isso na luta é PROPOSTA)
  awakening: {
    name: 'Sem as Luvas',
    banner: 'Eu já fui um Manancial. Eu sei o que o santo faz.',
    type: 'awakenMode',
    mult: 1.12, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, regen: 3, speedMult: 1.1, heal: 0.1, aura: 'flame', color: NIGHT,
  },

  passives: [
    { type: 'backstab', mult: 1.15 }, // quem chega calado: pelas costas a faca entra mais fundo
    { type: 'elementalAffinity', element: 'morte', mult: 1, resist: 0.85 }, // o ex-Manancial: o Lodo já passou por ele
  ],
};
