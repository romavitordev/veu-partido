// O DOUTOR (id: doutor) — o médico de Santo Berço, JOGÁVEL. Pedido do dono (2026-12-18: "Pode fazer o doutor de santo
// berço também"). Wiki "O Doutor" / O Segredo na Floresta (eps. 9–12 e 16): ~50 anos, Luzidio, pai do Ajudante; cura a vila
// com os CRISTAIS VERDES que leva na bolsa; MAL-HUMORADO, presunçoso e sonolento quando o acordam só para trabalhar, com
// muita calma e pouca preocupação; pergunta "Onde foram os ferimentos?"; abalado com a morte do filho; no fim, numa
// INSANIDADE MOMENTÂNEA, espancou a Enfermeira e morreu queimado com a vila. Visual inspirado num médico da peste.
// PROPOSTA: os nomes dos golpes, como ele luta (as mãos e os cristais) e todos os números.
// Modelo: public/models/doutor.glb (o mesmo da história); o cristal na mão por models/santoBercoProps.js.
const GREEN = 0x4ae07a;
const MOSS = 0x8aa05a;
const PALE = 0xc8ccc4;
const MAD = 0x6a7a3a;

export default {
  id: 'doutor',
  name: 'O DOUTOR',
  model: 'doutor_luta',
  color: '#8aa05a',
  origin: 'Santo Berço',
  element: 'morte',
  energyColor: GREEN,
  info: {
    weapon: 'As mãos pesadas e a bolsa de Cristais Verdes',
    style: 'Calmo e teimoso: acha o ferimento, erra a dose de propósito e se cura melhor que qualquer um da vila',
    identity: 'O médico mal-humorado de Santo Berço',
    tagline: 'Onde foram os ferimentos?',
  },
  stats: { moveSpeed: 7.5, attackSpeed: 0.98 },
  anims: { idle: 'idle_fist', run: 'run', charge: 'charge', victory: 'vic_doutor', block: 'block' },
  portrait: { anim: 'vic_doutor', animTime: 0.01, turn: 0.3 }, // em pé: na guarda as mangas largas cobriam o peito
  chargeFx: { style: 'default', color: GREEN },
  dodge: { style: 'default', distance: 4.9 },

  melee: {
    name: 'Mãos de Médico',
    strikes: [
      { name: 'Exame', anim: 'jab', dur: 0.27, active: [0.08, 0.15], damage: 21, range: 1.7, arc: 90, knockback: 0.5, lunge: 1.0, sound: 'swing', hitSound: 'punch' },
      { name: 'Palpação', anim: 'cross', dur: 0.28, active: [0.08, 0.16], damage: 23, range: 1.75, arc: 90, knockback: 0.5, lunge: 1.0, sound: 'swing', hitSound: 'punch' },
      { name: 'Reflexo', anim: 'hook_l', dur: 0.3, active: [0.1, 0.18], damage: 25, range: 1.75, arc: 120, knockback: 0.8, lunge: 1.0, sound: 'swing', hitSound: 'punch' },
      { name: 'Osso no lugar', anim: 'hook_r', dur: 0.33, active: [0.11, 0.2], damage: 29, range: 1.8, arc: 120, knockback: 1.0, lunge: 1.1, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Alta médica', anim: 'headbutt', dur: 0.54, active: [0.19, 0.3], damage: 55, range: 1.9, arc: 90, lunge: 1.3, finisher: 'launch', hitstop: 0.1, sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.6 },
    ],
    up: { name: 'Levanta daí', anim: 'uppercut', dur: 0.42, active: [0.13, 0.25], damage: 33, range: 1.8, arc: 110, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'heavyPunch' },
    down: { name: 'Teste do joelho', anim: 'kick_low', dur: 0.42, active: [0.14, 0.24], damage: 33, range: 1.9, arc: 130, lunge: 1, finisher: 'knockdown', sound: 'swing', hitSound: 'kick' },
    forward: { name: 'Próximo!', anim: 'shoulder_bash', dur: 0.4, active: [0.12, 0.24], damage: 30, range: 1.9, arc: 100, knockback: 2.2, motion: [{ t: [0, 0.22], fwd: 5.4, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Volta amanhã', anim: 'shove', dur: 0.46, active: [0.2, 0.3], damage: 27, range: 1.9, arc: 120, knockback: 2.4, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.4 }], sound: 'swing', hitSound: 'punch' },
    side: { name: 'Segunda opinião', anim: 'hook_l', dur: 0.37, active: [0.12, 0.22], damage: 26, range: 1.85, arc: 160, knockback: 1.2, motion: [{ t: [0, 0.2], side: 2.6 }], sound: 'swing', hitSound: 'punch' },
    air: { name: 'Plantão noturno', anim: 'air_kick', dur: 0.42, active: [0.14, 0.3], damage: 30, range: 1.9, arc: 110, knockback: 3, slam: 15, vertical: 2.3, sound: 'swing', hitSound: 'heavyPunch' },
  },

  // □ ESTILHAÇO VERDE (PROPOSTA: os cristais da bolsa são dele no cânone; arremessar é do jogo)
  ranged: {
    name: 'Estilhaço Verde',
    type: 'projectile',
    anim: 'throw_l',
    origin: 'handL',
    windup: 0.2,
    recovery: 0.26,
    count: 1,
    interval: 0,
    damage: 25,
    range: 20,
    speed: 30,
    radius: 0.36,
    spread: 0,
    knockback: 0.9,
    hitstun: 0.34,
    cooldown: 2.0,
    energyCost: 0,
    visual: 'druidStone',
    color: GREEN,
    sound: 'swing',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ SEM ANESTESIA (PROPOSTA): pega o adversário no lugar certo, sem pressa nenhuma
      id: 'semAnestesia',
      name: 'Sem Anestesia',
      input: 'carga+physical',
      type: 'heavyBlow',
      description: 'Arma o braço com toda a calma e põe o osso no lugar à força: dano pesado e BRAÇO FERIDO — por 5 s o adversário bate e atira 18% mais fraco. Aguenta um golpe na preparação.',
      energyCost: 24,
      cooldown: 11,
      anim: 'hook_r',
      duration: 0.85,
      armorFrom: 0.06,
      impact: 0.42,
      step: 3.2,
      stepTime: 0.22,
      track: true,
      range: 2.2,
      arc: 110,
      damage: 74,
      knockback: 3.6,
      guardCrush: 26,
      whiffRecovery: 0.35,
      wound: { mult: 0.82, duration: 5 },
      element: 'morte',
      hitSound: 'heavyPunch',
      color: MOSS,
    },
    {
      // △ + □ ANESTESIA DE CRISTAL (cânone, wiki "O Porteiro": os fragmentos de Cristal Verde na boca fazem a pessoa "não
      // sentir nenhuma dor"; o Doutor é quem maneja os Verdes). Estoura o cristal em pó no adversário e o corpo dele
      // adormece. Antes (até 2026-12-21) era a "Dose Demais", que deixava TONTO — um efeito inventado.
      id: 'anestesiaCristal',
      name: 'Anestesia de Cristal',
      input: 'carga+ranged',
      type: 'greenDose',
      label: 'DORMENTE',
      description: 'Arremessa um Cristal Verde que estoura em pó no rosto do adversário: o corpo adormece e, por 6 s, ele fica DORMENTE — anda 25% mais devagar e bate 15% mais fraco. Esquivar na hora do estouro evita.',
      energyCost: 22,
      cooldown: 16,
      windup: 0.26,
      flight: 0.42,
      range: 12,
      stun: 0.45,
      duration: 6,
      damage: 18,
      mult: 0.85,
      speedMult: 0.75,
      color: GREEN,
      ai: { when: 'mid' },
    },
    {
      // △ + L2 ONDE FORAM OS FERIMENTOS? (cânone: a frase dele)
      id: 'ondeFerimentos',
      name: 'Onde Foram os Ferimentos?',
      input: 'carga+dodge',
      type: 'analyze',
      anim: 'point',
      buffType: 'diagnostico',
      label: 'DIAGNÓSTICO',
      description: 'Examina o adversário por cima dos óculos e acha onde dói: por 7 s ele recebe 17% a mais de dano.',
      energyCost: 18,
      cooldown: 15,
      range: 14,
      duration: 7,
      takenMult: 1.17,
      color: PALE,
      ai: { when: 'far', min: 3 },
    },
    {
      // R2 + × ME ACORDARAM PRA ISSO? (cânone: mal-humorado e sonolento quando o acordam para trabalhar)
      id: 'acordaramPraIsso',
      name: 'Me Acordaram pra Isso?',
      input: 'block+jump',
      type: 'heavyProtection',
      label: 'MAU HUMOR',
      description: 'Boceja e nem se abala: por 5 s recebe 33% menos dano e aguenta 2 golpes sem recuar, um pouco mais lento.',
      energyCost: 20,
      cooldown: 18,
      duration: 5,
      takenMult: 0.67,
      armor: 2,
      speedMult: 0.9,
      ai: { when: 'hurt' },
    },
    {
      // R2 + △ PROCEDIMENTO (cânone: ele cura quase qualquer ferimento com os Cristais Verdes)
      id: 'procedimento',
      name: 'Procedimento',
      input: 'block+carga',
      type: 'healOverTime',
      description: 'Encosta um Cristal Verde da bolsa no próprio ferimento, com a calma de quem já fez mil vezes: recupera bastante vida por 3,5 s (mais se ficar parado).',
      energyCost: 26,
      cooldown: 22,
      heal: 165,
      duration: 3.5,
      stillBonus: 1.3,
      showProp: 'crystal',
      style: 'mist',
      color: GREEN,
      ai: { when: 'hurt' },
    },
  ],

  // PROCEDIMENTO DE EMERGÊNCIA (PROPOSTA): o exame completo, sem gentileza, e o cristal estourado no peito
  special: {
    name: 'Procedimento de Emergência',
    banner: 'Fica quieto. Isso vai doer em você.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: GREEN,
    sound: 'specialStart',
    physical: true,
    prepare: { anim: 'point', time: 0.45 },
    dash: { speed: 21, maxTime: 0.52, contact: 1.8 },
    standOff: 1.15,
    hits: [
      { t: 0.45, anim: 'jab', dur: 0.28, share: 0.1, fx: { kind: 'punch' }, sound: 'punch', victimAnim: 'stagger', push: 0.04, shout: 'DÓI AQUI?' },
      { t: 0.8, anim: 'cross', dur: 0.3, share: 0.12, fx: { kind: 'punch' }, sound: 'punch', push: 0.04 },
      { t: 1.15, anim: 'hook_l', dur: 0.32, share: 0.14, fx: { kind: 'punch', flip: true }, sound: 'heavyPunch', push: 0.04, shout: 'E AQUI?' },
      { t: 1.55, anim: 'headbutt', dur: 0.42, share: 0.18, fx: { kind: 'punch', big: true }, sound: 'heavyPunch', victimAnim: 'stagger', push: 0.05 },
      { t: 2.2, anim: 'uppercut', dur: 0.56, share: 0.46, fx: { kind: 'smash', big: true, color: GREEN }, sound: 'slashFinal', closeIn: true, final: true, call: 'ALTA!' },
    ],
    bannerAt: 0.2,
    length: 3.0,
    endReaction: { knockback: 4, lowLaunch: true },
  },

  // INSANIDADE MOMENTÂNEA (cânone, ep. 16: o que o Santo fez com ele no fim)
  awakening: {
    name: 'Insanidade Momentânea',
    banner: '(os óculos caem) Meu filho... quem foi?',
    type: 'awakenMode',
    anim: 'taunt_roar',
    mult: 1.17, affects: ['melee', 'ability'], takenMult: 0.95, speedMult: 1.14, heal: 0.08, aura: 'flame', color: MAD,
  },

  passives: [
    { type: 'resistant', mult: 0.94, kinds: ['melee'] }, // corpo de Luzidio (o mesmo do Ferreiro e do Minerador)
  ],
};
