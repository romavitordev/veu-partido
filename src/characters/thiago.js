// THIAGO FRITZ (id: thiago) — Ordo Realitas, JOGÁVEL. Pedido do dono (2026-12-14: "assim como o minerador e outros
// personagens, ele virá para o modo de luta"; 2026-12-18: "pode adicionar os personagens que falei, no modo de luta").
// Wiki "Thiago Fritz" / O Segredo na Floresta: o jornalista da Equipe E, 1,73 m. LÁBIA CONFIANTE (faz os outros se
// sentirem confiantes), OLHAR AFIADO (repara nos detalhes) e Habilidade com Armas. Em Santo Berço: a armadura de couro
// amarelo do Tecelão, o ESCUDO DE FERRO amarelo e preto nas costas e a ESPADA longa da Ferraria, "servindo de modo para ir
// na frente e proteger a equipe de qualquer perigo"; a bolsa de CRISTAIS VERDES que curam; recebeu o SÍMBOLO nas costas;
// agarrado pelo Deus da Morte, detonou os EXPLOSIVOS no tempo parado para salvar a equipe.
// EQUIPE: a ligação "Equipe E / Força D" dele é a versão jovem (config/teamLinks.js, correção do dono): aqui ele entra
// como lutador da Ordem, sem ligação de equipe. PROPOSTA: o elemento, os nomes dos golpes e todos os números.
// Modelo: public/models/thiago.glb (o mesmo da história), a espada no punho por models/santoBercoProps.js.
const GOLD = 0xe8b830; // o couro amarelo e o escudo
const STEEL = 0xd8dce2;
const GREEN = 0x4ae07a; // os Cristais Verdes

export default {
  id: 'thiago',
  name: 'THIAGO FRITZ',
  model: 'thiago_luta',
  color: '#e8b830',
  origin: 'Ordo Realitas',
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone): o jornalista que junta as pistas
  energyColor: GOLD,
  info: {
    weapon: 'A espada longa da Ferraria, o escudo de ferro e os explosivos das Minas',
    style: 'O que vai na frente: aguenta de frente, lê o adversário, convence ele a abaixar a guarda e se cura com os Cristais Verdes',
    identity: 'O jornalista da Ordem que ficou para trás em Santo Berço para a equipe voltar',
    tagline: 'Eu vou na frente. Vocês ficam atrás de mim.',
  },
  stats: { moveSpeed: 7.9, attackSpeed: 1.04 },
  anims: { idle: 'idle_verissimo', run: 'run', charge: 'charge', victory: 'vic_thiago', block: 'block_weapon' },
  chargeFx: { style: 'default', color: GOLD },
  dodge: { style: 'default', distance: 4.9 },

  melee: {
    name: 'Espada da Ferraria',
    strikes: [
      { name: 'Corte de abertura', anim: 'slash_h', dur: 0.31, active: [0.1, 0.18], damage: 26, range: 2.1, arc: 120, knockback: 0.9, lunge: 1.1, sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 0.05 } },
      { name: 'Corte de volta', anim: 'slash_h_back', dur: 0.31, active: [0.1, 0.18], damage: 26, range: 2.1, arc: 120, knockback: 0.9, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, flip: true } },
      { name: 'Corte diagonal', anim: 'slash_d', dur: 0.36, active: [0.13, 0.22], damage: 29, range: 2.1, arc: 110, knockback: 1.1, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, roll: 0.8 } },
      { name: 'Estocada', anim: 'thrust', dur: 0.34, active: [0.12, 0.2], damage: 30, range: 2.3, arc: 50, knockback: 1.3, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Atrás de Mim', anim: 'slash_finisher', dur: 0.6, active: [0.26, 0.38], damage: 56, range: 2.3, arc: 120, lunge: 1.5, finisher: 'launch', hitstop: 0.11, guardCrush: 22, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.6, trail: { color: GOLD, big: true } },
    ],
    up: { name: 'Corte ascendente', anim: 'slash_up', dur: 0.44, active: [0.15, 0.27], damage: 36, range: 2.1, arc: 115, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Espada no chão', anim: 'slash_v', dur: 0.5, active: [0.2, 0.3], damage: 40, range: 2.2, arc: 90, lunge: 1, finisher: 'knockdown', otg: true, sound: 'blade', hitSound: 'bladeHit', groundFx: 'dust', groundScale: 0.5, trail: { color: STEEL, roll: 1.5 } },
    forward: { name: 'Ir na Frente', anim: 'dash_slash', dur: 0.42, active: [0.13, 0.25], damage: 33, range: 2.2, arc: 110, knockback: 2.2, motion: [{ t: [0, 0.24], fwd: 5.2, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: GOLD, tilt: 0.1 } },
    back: { name: 'Recua e corta', anim: 'slash_h_back', dur: 0.48, active: [0.26, 0.35], damage: 30, range: 2.1, arc: 130, knockback: 2.0, iframes: [0, 0.2], motion: [{ t: [0, 0.18], back: 2.6 }], sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, flip: true } },
    side: { name: 'Corte de passagem', anim: 'slash_h', dur: 0.4, active: [0.12, 0.22], damage: 28, range: 2.1, arc: 160, knockback: 1.5, motion: [{ t: [0, 0.22], side: 2.5 }], sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, wide: true } },
    air: { name: 'Corte do alto', anim: 'air_slash', dur: 0.43, active: [0.15, 0.3], damage: 33, range: 2.1, arc: 105, knockback: 3, slam: 15, vertical: 2.2, sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 1.3 } },
  },

  // □ DESERT EAGLE (cânone, wiki "Thiago Fritz" › Arsenal de O Segredo na Floresta: duas Desert Eagle .50 AE de 7 tiros; a
  // espada era "a alternativa às armas de fogo" em Santo Berço). A espada desce, ele saca e dá dois tiros pesados.
  // Antes (até 2026-12-21) era um explosivo arremessado, que não é do cânone — o dono: "o kit… ainda não está fiel".
  ranged: {
    name: 'Desert Eagle',
    description: 'Guarda a espada, saca a Desert Eagle e dá dois tiros de calibre .50: lentos de sacar, mas pesados e longe.',
    type: 'projectile',
    anim: 'point',
    showProp: 'pistol',
    hideProp: 'sword',
    origin: 'chest',
    windup: 0.2,
    recovery: 0.3,
    count: 2,
    interval: 0.22,
    damage: 19,
    range: 30,
    speed: 95,
    radius: 0.26,
    spread: 0.015,
    knockback: 1.1,
    hitstun: 0.3,
    cooldown: 2.2,
    energyCost: 0,
    visual: 'bullet',
    color: 0xffe08a,
    impactScale: 1.2,
    sound: 'rifleShot',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ EU VOU NA FRENTE (cânone: ele ia na frente para proteger a equipe): atravessa a distância com a espada
      id: 'vouNaFrente',
      name: 'Eu Vou na Frente',
      input: 'carga+physical',
      type: 'dashStrike',
      description: 'Se joga na frente com a espada: atravessa a distância, quebra a defesa e empurra o adversário para longe da equipe.',
      energyCost: 20,
      cooldown: 9,
      anim: 'dash_slash',
      windup: 0.18,
      distance: 7,
      speed: 23,
      recovery: 0.32,
      range: 2.1,
      damage: 48,
      knockback: 3.8,
      guardBreak: true,
      shout: 'EU VOU NA FRENTE!',
      color: GOLD,
      ai: { when: 'far', min: 3, max: 7 },
    },
    {
      // △ + □ OLHAR AFIADO (cânone): o jornalista repara no detalhe que ninguém viu
      id: 'olharAfiado',
      name: 'Olhar Afiado',
      input: 'carga+ranged',
      type: 'analyze',
      buffType: 'olharAfiado',
      label: 'PONTO FRACO À VISTA',
      description: 'Repara no detalhe que ninguém viu: por 7 s o adversário recebe 18% a mais de dano.',
      energyCost: 18,
      cooldown: 15,
      range: 16,
      duration: 7,
      takenMult: 1.18,
      color: GOLD,
      ai: { when: 'far', min: 3 },
    },
    {
      // △ + L2 ESCUDO DE FERRO (cânone: o escudo amarelo e preto que ele leva nas costas)
      id: 'escudoFerro',
      name: 'Escudo de Ferro',
      input: 'carga+dodge',
      type: 'heavyProtection',
      label: 'ESCUDO DE FERRO',
      description: 'Firma o corpo com o escudo de ferro nas costas: por 5 s recebe 35% menos dano e aguenta 2 golpes sem recuar, um pouco mais lento.',
      energyCost: 20,
      cooldown: 17,
      duration: 5,
      takenMult: 0.65,
      armor: 2,
      speedMult: 0.92,
      ai: { when: 'hurt' },
    },
    {
      // R2 + × LÁBIA CONFIANTE (cânone: a conversa dele deixa qualquer um confiante) — no 1 contra 1, o adversário fica
      // confiante DEMAIS e esquece de se defender
      id: 'labiaConfiante',
      name: 'Lábia Confiante',
      input: 'block+jump',
      type: 'analyze',
      anim: 'point',
      buffType: 'confianteDemais',
      label: 'CONFIANTE DEMAIS',
      description: 'Convence o adversário de que a luta já está ganha: por 4 s ele fica confiante demais e NÃO consegue defender.',
      energyCost: 20,
      cooldown: 18,
      range: 9,
      duration: 4,
      takenMult: 1,
      noBlock: true,
      color: GOLD,
      ai: { when: 'close' },
    },
    {
      // R2 + △ CRISTAL VERDE (cânone: a bolsa de Cristais Verdes de Santo Berço, que curam)
      id: 'cristalVerde',
      name: 'Cristal Verde',
      input: 'block+carga',
      type: 'healOverTime',
      description: 'Quebra um Cristal Verde da bolsa: recupera vida por 3 s (mais se ficar parado).',
      energyCost: 25,
      cooldown: 22,
      heal: 135,
      duration: 3,
      stillBonus: 1.3,
      style: 'mist',
      showProp: 'crystal',
      color: GREEN,
      ai: { when: 'hurt' },
    },
  ],

  // OITENTA E QUATRO ANOS (cânone: o tempo parado do Deus da Morte e os explosivos detonados com ele dentro; a cena de luta
  // é PROPOSTA): corta, segura o adversário com o corpo e detona os explosivos com os dois no meio
  special: {
    name: 'Oitenta e Quatro Anos',
    banner: 'Vão! Eu seguro ele!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: GOLD,
    sound: 'specialStart',
    prepare: { anim: 'charge', time: 0.4 },
    dash: { speed: 24, maxTime: 0.5, contact: 1.9 },
    standOff: 1.4,
    hits: [
      { t: 0.4, anim: 'slash_h', dur: 0.32, share: 0.13, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 0.74, anim: 'slash_h_back', dur: 0.32, share: 0.13, fx: { kind: 'slash', flip: true }, sound: 'bladeHit', push: 0.05 },
      { t: 1.1, anim: 'slash_d', dur: 0.36, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', victimAnim: 'stagger', push: 0.08 },
      { t: 1.55, noHit: true, anim: 'head_hold', dur: 0.5, mine: true, shout: 'EU SEGURO ELE!' },
      { t: 2.25, anim: 'shoulder_bash', dur: 0.45, share: 0.6, fx: { kind: 'punch', big: true }, sound: 'explosion', boom: true, quake: true, final: true, call: '84 ANOS' },
    ],
    bannerAt: 0.15,
    length: 3.1,
    endReaction: { knockback: 6, lowLaunch: true },
  },

  // DESPERTAR: O SÍMBOLO NAS COSTAS (cânone: ele recebeu o Símbolo e passou a sentir o caminho)
  awakening: {
    name: 'O Símbolo nas Costas',
    banner: 'Eu sei o caminho. Confia em mim.',
    type: 'awakenMode',
    mult: 1.12, affects: ['melee', 'ability'], cdRate: 1.25, takenMult: 0.9, speedMult: 1.08, heal: 0.1, aura: 'flame', color: GOLD,
  },

  passives: [
    { type: 'frontLine', mult: 0.9, arc: 70 }, // na frente da equipe: o que vem de frente dói menos
    { type: 'elementalAffinity', element: 'morte', mult: 1, resist: 0.9 }, // atravessou a névoa de Santo Berço
  ],
};
