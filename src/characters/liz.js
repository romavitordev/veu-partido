// ELIZABETH WEBBER, A LIZ (id: liz) — Ordo Realitas, JOGÁVEL (dono, 2026-12-22: "Crie a liz de acordo com o canone").
// Wiki "Elizabeth Webber" / O Segredo na Floresta: cientista forense da Equipe E, 28 anos, 1,70 m. ANÁLISE DE PISTAS (acha
// a pista no vestígio que ninguém viu), CIÊNCIA FORENSE, MEDICINA AVANÇADA (médica de combate), PREPARAÇÃO POLICIAL
// (sempre com o equipamento certo) e LINGUAGEM CORPORAL (lê a pessoa inteira de relance). Rude com quem não conhece e se
// culpa por quem não salvou. Em Santo Berço: a roupa do Tecelão e as DUAS FOICES de espirais no fio, alternativa às armas de
// fogo; Desert Eagle .50 AE de 7 tiros e o SINALIZADOR com "E.W." no cabo. No fim, o Deus da Morte a prendeu num transe
// de VINTE E DOIS ANOS: ela saiu viva, de cabelo branco.
// EQUIPE: Equipe E (config/teamLinks.js, combat/equipeE.js), com qualquer uma das três versões dela. As outras roupas têm
// kit próprio: liz_iniciacao.js e liz_desconjuracao.js. PROPOSTA: o elemento, os nomes dos golpes e todos os números.
// Modelo: public/models/liz.glb (tools/blender/char_liz.py); as armas em models/lizProps.js.
const SAGE = 0x9db8a4; // a túnica
const STEEL = 0xd4dade;
const FLARE = 0xff5a2a; // o sinalizador
const CUT = { sound: 'blade', hitSound: 'bladeHit' };

export default {
  id: 'liz',
  name: 'ELIZABETH WEBBER (OSNF)',
  model: 'liz',
  color: '#8fae9a',
  origin: 'Ordo Realitas',
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone): a investigadora
  energyColor: SAGE,
  info: {
    weapon: 'As duas foices da Ferraria, a Desert Eagle e o sinalizador com as iniciais E.W.',
    style: 'Lê o adversário antes de bater: junta pistas, marca o ponto fraco, queima de longe com o sinalizador e fecha as próprias feridas',
    identity: 'A cientista forense da Ordem que passou vinte e dois anos presa em um instante',
    tagline: 'Todo mundo deixa vestígio. Você acabou de deixar três.',
  },
  stats: { moveSpeed: 8.3, attackSpeed: 1.06 },
  anims: { idle: 'idle_verissimo', run: 'run', charge: 'charge', victory: 'vic_liz', block: 'block_weapon' },
  chargeFx: { style: 'default', color: SAGE },
  dodge: { style: 'default', distance: 5.1 },

  melee: {
    name: 'Foices da Ferraria',
    strikes: [
      { name: 'Foice direita', anim: 'dual_r', dur: 0.28, active: [0.09, 0.16], damage: 24, range: 1.9, arc: 120, knockback: 0.7, lunge: 1.1, ...CUT, trail: { color: STEEL, tilt: 0.05 } },
      { name: 'Foice esquerda', anim: 'dual_l', dur: 0.28, active: [0.09, 0.16], damage: 24, range: 1.9, arc: 120, knockback: 0.7, lunge: 1.0, ...CUT, trail: { color: STEEL, flip: true } },
      { name: 'Incisão dupla', anim: 'dual_cross', dur: 0.36, actives: [[0.1, 0.16], [0.2, 0.26]], damage: 16, range: 1.9, arc: 120, knockback: 0.8, lunge: 1.0, ...CUT, trail: { color: STEEL, roll: 0.8 } },
      { name: 'Alternada', anim: 'dual_alt', dur: 0.32, active: [0.1, 0.19], damage: 28, range: 1.9, arc: 120, knockback: 1.1, lunge: 1.0, ...CUT, trail: { color: STEEL, tilt: -0.6 } },
      { name: 'Causa da Morte', anim: 'dual_both', dur: 0.58, active: [0.23, 0.35], damage: 55, range: 2.2, arc: 140, lunge: 1.4, finisher: 'launch', hitstop: 0.11, guardCrush: 20, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.6, trail: { color: SAGE, big: true } },
    ],
    up: { name: 'Gancho das Foices', anim: 'slash_up', dur: 0.42, active: [0.15, 0.27], damage: 34, range: 1.9, arc: 115, lunge: 0.8, finisher: 'launchHigh', launcher: true, ...CUT, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Foice no tornozelo', anim: 'slash_v', dur: 0.48, active: [0.19, 0.29], damage: 37, range: 2.0, arc: 90, lunge: 1, finisher: 'knockdown', otg: true, ...CUT, groundFx: 'dust', groundScale: 0.4, trail: { color: STEEL, roll: 1.5 } },
    forward: { name: 'Avanço em corte', anim: 'dash_slash', dur: 0.42, active: [0.13, 0.25], damage: 31, range: 2.1, arc: 110, knockback: 2.1, motion: [{ t: [0, 0.24], fwd: 5.4, stopClose: true }], ...CUT, trail: { color: STEEL, tilt: 0.1 } },
    back: { name: 'Recua e abre', anim: 'dual_l', dur: 0.46, active: [0.25, 0.34], damage: 28, range: 2.0, arc: 130, knockback: 2.0, iframes: [0, 0.2], motion: [{ t: [0, 0.18], back: 2.8 }], ...CUT, trail: { color: STEEL, flip: true } },
    side: { name: 'Giro das foices', anim: 'dual_spin', dur: 0.4, active: [0.1, 0.24], damage: 27, range: 2.0, arc: 200, knockback: 1.4, motion: [{ t: [0, 0.22], side: 2.5 }], ...CUT, trail: { color: STEEL, wide: true } },
    air: { name: 'Foices do alto', anim: 'air_slash', dur: 0.42, active: [0.15, 0.3], damage: 32, range: 2.0, arc: 105, knockback: 3, slam: 15, vertical: 2.2, ...CUT, trail: { color: STEEL, tilt: 1.3 } },
  },

  // □ DESERT EAGLE (cânone: 7 tiros de .50 AE): um disparo só, mirado, que pega onde dói
  ranged: {
    name: 'Desert Eagle',
    description: 'Guarda a foice, saca a Desert Eagle e dá UM tiro mirado de calibre .50: demora a sair, mas empurra e pesa.',
    type: 'projectile',
    anim: 'point',
    showProp: 'pistol',
    hideProp: 'foiceR',
    origin: 'chest',
    windup: 0.3,
    recovery: 0.3,
    count: 1,
    interval: 0,
    damage: 38,
    range: 32,
    speed: 98,
    radius: 0.26,
    spread: 0.006,
    knockback: 1.8,
    hitstun: 0.38,
    cooldown: 2.3,
    energyCost: 0,
    visual: 'bullet',
    color: 0xffe08a,
    impactScale: 1.4,
    sound: 'rifleShot',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ (PROPOSTA pela arma): entra com as duas foices em tesoura e abre a guarda
      id: 'autopsia',
      name: 'Autópsia',
      input: 'carga+physical',
      type: 'dashStrike',
      description: 'Avança com as duas foices em tesoura: abre a guarda e corta fundo.',
      energyCost: 20,
      cooldown: 9,
      anim: 'dual_cross',
      windup: 0.18,
      distance: 6.2,
      speed: 23,
      recovery: 0.32,
      range: 2.0,
      damage: 50,
      knockback: 2.8,
      guardBreak: true,
      shout: 'AQUI. E AQUI.',
      color: SAGE,
      ai: { when: 'far', min: 3, max: 7 },
    },
    {
      // △ + □ SINALIZADOR (cânone: a pistola sinalizadora com "E.W." cravado no cabo)
      id: 'sinalizador',
      name: 'Sinalizador E.W.',
      input: 'carga+ranged',
      type: 'throwProjectile',
      description: 'Dispara o sinalizador: o cartucho aceso gruda no adversário e deixa ele QUEIMANDO.',
      energyCost: 20,
      cooldown: 11,
      anim: 'point',
      showProp: 'flareGun',
      hideProp: 'foiceR',
      windup: 0.3,
      recovery: 0.32,
      sound: 'rifleShot',
      projectile: { name: 'Sinalizador E.W.', type: 'projectile', kind: 'ability', visual: 'flare', color: FLARE, damage: 30, range: 26, speed: 30, radius: 0.42, knockback: 1.6, hitstun: 0.45, burn: { dps: 9, duration: 3 }, hitSound: 'impact', impactScale: 1.4 },
      color: FLARE,
      ai: { when: 'far', min: 4 },
    },
    {
      // △ + L2 ANÁLISE DE PISTAS (cânone): o vestígio que ninguém viu vira o ponto fraco — e uma pista a mais para ela
      id: 'analisePistas',
      name: 'Análise de Pistas',
      input: 'carga+dodge',
      type: 'analyze',
      anim: 'point',
      buffType: 'analisePistas',
      label: 'VESTÍGIO ENCONTRADO',
      description: 'Lê os vestígios no adversário: por 7 s ele recebe 16% a mais de dano, e ela ganha 1 marcador de Análise (o próximo golpe dela sai mais forte).',
      energyCost: 18,
      cooldown: 15,
      range: 16,
      duration: 7,
      takenMult: 1.16,
      analysisMarks: 1,
      color: SAGE,
      ai: { when: 'far', min: 3 },
    },
    {
      // R2 + × LINGUAGEM CORPORAL (cânone): lê o gesto antes do golpe
      id: 'linguagemCorporal',
      name: 'Linguagem Corporal',
      input: 'block+jump',
      type: 'calmEvade',
      label: 'LINGUAGEM CORPORAL',
      description: 'Lê o ombro, o pé, o olhar: por um instante, o golpe que chegar é esquivado. Precisa de tempo certo; não vale contra especiais.',
      energyCost: 14,
      cooldown: 9,
      window: 0.6,
      color: SAGE,
      ai: { when: 'hurt' },
    },
    {
      // R2 + △ MEDICINA AVANÇADA (cânone: a médica de combate da equipe, com a maleta)
      id: 'medicinaAvancada',
      name: 'Medicina Avançada',
      input: 'block+carga',
      type: 'healOverTime',
      label: 'MEDICINA AVANÇADA',
      description: 'Fecha os próprios ferimentos com as ataduras: recupera vida por 3 s (mais se ficar parada) e estanca sangramento e queimadura.',
      energyCost: 25,
      cooldown: 21,
      heal: 130,
      duration: 3,
      stillBonus: 1.3,
      style: 'mist',
      color: SAGE,
      ai: { when: 'hurt' },
    },
  ],

  // VINTE E DOIS ANOS (cânone: o transe do Deus da Morte, que durou 22 anos para ela; a cena de luta é PROPOSTA): cada corte
  // marca um ano; no último ela já não é a mesma — e o tempo volta de uma vez
  special: {
    name: 'Vinte e Dois Anos',
    banner: 'Eu contei. Cada dia.',
    type: 'vinteDoisAnos', // specials/proprios.js
    note: 'o sinalizador cega antes dos cortes; o alvo sai CEGO por 1,2 s',
    energyCost: 50,
    cooldown: 14,
    color: SAGE,
    sound: 'specialStart',
  },

  // DESPERTAR: A OBSTINADA (cânone: é como o Anthony a chama)
  awakening: {
    name: 'A Obstinada',
    banner: 'Ninguém mais morre no meu caso.',
    type: 'awakenMode',
    mult: 1.12, affects: ['melee', 'ability'], cdRate: 1.3, takenMult: 0.94, speedMult: 1.1, heal: 0.08, aura: 'flame', color: SAGE,
  },

  passives: [
    { type: 'combatReading', max: 3, per: 0.12 }, // cada golpe defendido é uma pista (marcador de Análise)
    { type: 'elementalAffinity', element: 'morte', mult: 1, resist: 0.9 }, // vinte e dois anos no transe do Deus da Morte
  ],
};
