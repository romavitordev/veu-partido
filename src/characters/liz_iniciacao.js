// ELIZABETH WEBBER em INICIAÇÃO (id: liz_iniciacao) — versão da Liz com KIT PRÓPRIO (dono, 2026-12-22: "as diferentes skins
// da liz vao ter kits diferentes, veja na wiki"). Wiki "Elizabeth Webber" / A Ordem Paranormal: 28 anos, cientista forense
// e perita, no primeiro caso (a Escola Nostradamus) com o Thiago e o Daniel. Arsenal: a FACA DE COZINHA do refeitório
// (usada uma vez, para ajudar o Daniel contra um Zumbi de Sangue), a PISTOLA padrão e o M16A1 de coronha verde da varredura
// no bunker. Perdeu o Daniel e o Alex e guardou o cantil e os óculos; arrastou o Thiago desmaiado escola afora.
// PROPOSTA: o elemento, os nomes dos golpes, o jeito de cada poder na luta e todos os números.
// Modelo: public/models/liz_iniciacao.glb (tools/blender/char_liz_iniciacao.py); armas em models/lizVersoesProps.js.
const TEAL = 0x2f9a78; // a camiseta
const STEEL = 0xd6dbe0;
const YELLOW = 0xf2c21a; // as placas da perícia
const CUT = { sound: 'blade', hitSound: 'bladeHit' };
const BLOW = { sound: 'swing', hitSound: 'punch' };

export default {
  id: 'liz_iniciacao',
  baseId: 'liz', // as ligações de equipe valem para qualquer Liz
  ownBalance: true,
  name: 'LIZ · INICIAÇÃO',
  model: 'liz_iniciacao',
  color: '#4fb096',
  origin: 'Ordo Realitas',
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone)
  energyColor: TEAL,
  info: {
    weapon: 'A faca de cozinha da Escola Nostradamus, a pistola padrão, o M16A1 e a câmera da perícia',
    style: 'Varia o ataque: cada jeito diferente de acertar deixa um vestígio, e com três o caso está resolvido',
    identity: 'A cientista forense no primeiro caso dela para a Ordem',
    tagline: 'Não encosta em nada. Isto aqui é uma cena de crime.',
  },
  stats: { moveSpeed: 8.5, attackSpeed: 1.08 },
  anims: { idle: 'idle_knife', run: 'run', charge: 'charge', victory: 'vic_liz_iniciacao', block: 'block' },
  chargeFx: { style: 'default', color: TEAL },
  dodge: { style: 'default', distance: 5.2 },

  melee: {
    name: 'Faca de Cozinha',
    strikes: [
      { name: 'Corte curto', anim: 'slash_h', dur: 0.28, active: [0.09, 0.16], damage: 22, range: 1.75, arc: 115, knockback: 0.7, lunge: 1.1, ...CUT, trail: { color: STEEL, tilt: 0.05 } },
      { name: 'Corte de volta', anim: 'slash_h_back', dur: 0.28, active: [0.09, 0.16], damage: 22, range: 1.75, arc: 115, knockback: 0.7, lunge: 1.0, ...CUT, trail: { color: STEEL, flip: true } },
      { name: 'Chute no joelho', anim: 'kick_low', dur: 0.34, active: [0.12, 0.2], damage: 26, range: 1.75, arc: 90, knockback: 0.8, lunge: 0.9, ...BLOW, hitSound: 'kick' },
      { name: 'Estocada', anim: 'thrust', dur: 0.32, active: [0.11, 0.19], damage: 29, range: 2.0, arc: 55, knockback: 1.1, lunge: 1.3, ...CUT },
      { name: 'Laudo Final', anim: 'slash_finisher', dur: 0.56, active: [0.24, 0.35], damage: 53, range: 2.1, arc: 120, lunge: 1.5, finisher: 'launch', hitstop: 0.11, guardCrush: 20, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.6, trail: { color: TEAL, big: true } },
    ],
    up: { name: 'Corte de baixo', anim: 'slash_up', dur: 0.42, active: [0.15, 0.26], damage: 33, range: 1.85, arc: 110, lunge: 0.8, finisher: 'launchHigh', launcher: true, ...CUT, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Rasteira', anim: 'kick_low', dur: 0.44, active: [0.16, 0.26], damage: 34, range: 1.85, arc: 120, lunge: 0.9, finisher: 'knockdown', otg: true, ...BLOW, hitSound: 'kick', groundFx: 'dust', groundScale: 0.4 },
    forward: { name: 'Corrida com a faca', anim: 'dash_slash', dur: 0.4, active: [0.13, 0.24], damage: 30, range: 2.0, arc: 105, knockback: 2.0, motion: [{ t: [0, 0.24], fwd: 5.6, stopClose: true }], ...CUT, trail: { color: STEEL, tilt: 0.1 } },
    back: { name: 'Chuta e recua', anim: 'kick_front', dur: 0.46, active: [0.18, 0.28], damage: 27, range: 1.9, arc: 80, knockback: 2.6, iframes: [0, 0.18], motion: [{ t: [0, 0.18], back: 2.4 }], ...BLOW, hitSound: 'kick' },
    side: { name: 'Corte de lado', anim: 'slash_d', dur: 0.4, active: [0.12, 0.23], damage: 27, range: 1.9, arc: 160, knockback: 1.4, motion: [{ t: [0, 0.22], side: 2.6 }], ...CUT, trail: { color: STEEL, wide: true } },
    air: { name: 'Facada do alto', anim: 'air_slash', dur: 0.42, active: [0.15, 0.3], damage: 31, range: 1.95, arc: 105, knockback: 3, slam: 15, vertical: 2.2, ...CUT, trail: { color: STEEL, tilt: 1.3 } },
  },

  ranged: {
    name: 'Pistola padrão',
    description: 'Guarda a faca e dá três tiros rápidos com a pistola da Ordem.',
    type: 'projectile', anim: 'point', showProp: 'pistol', hideProp: 'knife', origin: 'chest',
    windup: 0.2, recovery: 0.24, count: 3, interval: 0.13, damage: 13, range: 28, speed: 90, radius: 0.24, spread: 0.02,
    knockback: 0.6, hitstun: 0.24, cooldown: 2.0, energyCost: 0, visual: 'bullet', color: 0xffe08a, sound: 'rifleShot', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ POR DANIEL (cânone: a única vez que ela usou a faca foi para tirar um Zumbi de Sangue de cima dele)
      id: 'porDaniel', name: 'Sai de Cima Dele', input: 'carga+physical', type: 'dashStrike',
      description: 'Corre até o adversário e crava a faca de cozinha: abre a guarda e afasta.',
      energyCost: 20, cooldown: 9, anim: 'thrust', windup: 0.16, distance: 6.4, speed: 24, recovery: 0.32, range: 1.9, damage: 46, knockback: 3.4, guardBreak: true,
      shout: 'SAI DE CIMA DELE!', color: TEAL, ai: { when: 'far', min: 3, max: 7 },
    },
    {
      // △ + □ M16A1 (cânone: usado por pouco tempo na varredura do bunker)
      id: 'varreduraM16', name: 'Varredura', input: 'carga+ranged', type: 'suppressFire',
      description: 'SEGURE: rajada do M16A1. Quem está na mira anda devagar, e uma rajada longa prende no lugar. O carregador dura 1,3 s.',
      anim: 'shoot_rifle', showProp: 'rifle', hideProp: 'knife',
      energyCost: 22, cooldown: 11, overheatCooldown: 13, minCooldown: 4, windup: 0.28, recovery: 0.3, maxHeat: 1.3, cpuHold: 1.1, minHold: 0.3,
      tick: 0.09, damage: 5, range: 16, arc: 26, slow: 0.6, pinAfter: 9, pin: 0.5, push: 0.2, color: 0xffd27a, ai: { when: 'far', min: 4 },
    },
    {
      // △ + L2 FOTOGRAFAR A CENA (a câmera do pescoço, na arte oficial): cega e conta como vestígio
      id: 'fotografarCena', name: 'Fotografar a Cena', input: 'carga+dodge', type: 'photoFlash', evidence: true, hideProp: 'knife',
      description: 'Dispara o flash da câmera: quem estiver de frente e olhando fica CEGO por 1,2 s, e a foto vale como um vestígio.',
      energyCost: 16, cooldown: 12, windup: 0.25, step: 1.5, range: 8, arc: 75, lookArc: 110, blind: 1.2, flashStun: 0.6, ai: { when: 'far', min: 2, max: 8 },
    },
    {
      // R2 + × LINGUAGEM CORPORAL (cânone): lê o gesto antes do golpe
      id: 'linguagemCorporalIni', name: 'Linguagem Corporal', input: 'block+jump', type: 'calmEvade', label: 'LINGUAGEM CORPORAL',
      description: 'Lê o ombro, o pé, o olhar: por um instante, o golpe que chegar é esquivado. Precisa de tempo certo; não vale contra especiais.',
      energyCost: 14, cooldown: 9, window: 0.6, color: TEAL, ai: { when: 'hurt' },
    },
    {
      // R2 + △ NINGUÉM FICA PARA TRÁS (cânone: a médica de combate, e o Thiago arrastado para fora da escola)
      id: 'arrastarParaFora', name: 'Ninguém Fica Aqui', input: 'block+carga', type: 'paramedic',
      description: 'Primeiros socorros: recupera vida por 2 s e fica PROTEGIDA por 5 s. O golpe que derrubaria deixa com 1 de vida, uma vez por round.',
      energyCost: 26, cooldown: 22, heal: 105, duration: 2.0, guard: 5, guardLabel: 'PROTEGIDA', saveLabel: 'EU TE TIRO DAQUI!', guardShout: 'FICA COMIGO!',
      style: 'mist', color: TEAL, ai: { when: 'hurt' },
    },
  ],

  special: {
    name: 'Varredura no Bunker', banner: 'Ninguém sai. Eu ainda não terminei a perícia.', type: 'varreduraBunker', // specials/lizVersoes.js
    note: 'três fotos numeram os vestígios antes da rajada do M16A1; o alvo sai com o CASO RESOLVIDO (+15% de dano por 4 s)',
    energyCost: 50, cooldown: 14, color: YELLOW, sound: 'specialStart',
  },

  awakening: {
    name: 'Perita Criminal', banner: 'Eu não perco mais ninguém nesse caso.', type: 'awakenMode', // PROPOSTA pelo cânone: a culpa pelo Daniel e pelo Alex
    mult: 1.12, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, takenMult: 0.95, speedMult: 1.1, heal: 0.08, aura: 'flame', color: TEAL,
  },

  passives: [
    { type: 'vestigios', name: 'Análise de Pistas', takenMult: 1.2, duration: 5 }, // combat/lizPowers.js
    { type: 'revenge', name: 'Os Óculos e o Cantil', label: 'POR ALEX E DANIEL', below: 0.28, mult: 1.15, duration: 7, energy: 25 }, // os objetos que ela guardou
  ],
};
