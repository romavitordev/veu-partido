// DANTE — ocultista da Morte (Ordo Realitas): palmas carregadas de Lodo Preto e rituais; a faca e a Glock como apoio.
// Rituais do cânone: Decadência "Decadenza", Embaralhar "Trinitá", Tentáculos de Lodo,
// Cicatrização "Paradiso", Mergulho Mental "Inferno" e Leitura Psíquica.
// (A Destruição Temporal "Rotura" repetia a Decadenza: ficou só na forma de Olhos Abertos.)
export default {
  id: 'dante',
  name: 'DANTE',
  model: 'dante',
  color: '#c4bfd2',
  origin: 'Ordo Realitas', // organização (cânone)
  element: 'morte', // afinidade elemental (ver config/elements.js)
  energyColor: 0x9a94ae, // cinza-cinza do Lodo (o preto puro some no cenário escuro)
  info: {
    weapon: 'Rituais, faca e Glock',
    style: 'Ocultista: palmas com Lodo Preto, chutes e rituais de Morte',
    identity: 'Ocultista da Morte: decadência, cópias, lodo e cura',
    tagline: 'É ironia do destino.',
  },
  stats: { moveSpeed: 7.6, attackSpeed: 1.06 },
  anims: { idle: 'idle_dante', run: 'run', charge: 'charge', victory: 'vic_dante', block: 'block' },
  chargeFx: { style: 'aura', color: 0x9a94ae, smoke: 0x0c0a0e },
  dodge: { style: 'shadow' }, // vira um vulto preto ao esquivar

  melee: {
    name: 'Palmas de Lodo',
    strikes: [
      { name: 'Palma', anim: 'jab', dur: 0.3, active: [0.08, 0.17], damage: 30, range: 1.7, arc: 90, knockback: 1.4, lunge: 1.1, sound: 'swing', hitSound: 'punch', hand: 'L' },
      { name: 'Palma reversa', anim: 'cross', dur: 0.34, active: [0.1, 0.2], damage: 34, range: 1.75, arc: 90, knockback: 1.8, lunge: 1.1, sound: 'swing', hitSound: 'punch', hand: 'R' },
      { name: 'Chute baixo', anim: 'kick_low', dur: 0.38, active: [0.12, 0.22], damage: 38, range: 1.9, arc: 100, knockback: 2.0, lunge: 1.0, sound: 'swing', hitSound: 'kick' },
      { name: 'Empurrão espiral', anim: 'shove', dur: 0.42, active: [0.14, 0.26], damage: 44, range: 1.8, arc: 110, knockback: 2.6, lunge: 1.2, sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0x2a2632, radius: 1.4 } },
      { name: 'Espiral de Lodo', anim: 'wave_punch', dur: 0.56, active: [0.22, 0.36], damage: 58, range: 2.2, arc: 140, lunge: 1.6, finisher: 'push', sound: 'swing', hitSound: 'drain', impactFx: 'sigil', trail: { color: 0x1a161e, spin: true, big: true } },
    ],
    up: { name: 'Espiral ascendente', anim: 'uppercut', dur: 0.46, active: [0.16, 0.28], damage: 38, range: 1.9, arc: 120, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'heavyPunch', trail: { color: 0x1a161e, tilt: -1.2 } },
    down: { name: 'Palma esmagadora', anim: 'shove', dur: 0.52, active: [0.2, 0.32], damage: 46, range: 1.9, arc: 120, lunge: 1, finisher: 'knockdown', sound: 'swing', hitSound: 'drain', impactScale: 1.4, impactFx: 'sigil' },
    forward: { name: 'Avanço do vulto', anim: 'dash_punch', dur: 0.46, active: [0.16, 0.28], damage: 40, range: 1.9, arc: 100, knockback: 3.2, motion: [{ t: [0, 0.28], fwd: 2.8, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Passo da Morte', anim: 'sway_kick', dur: 0.55, active: [0.3, 0.42], damage: 42, range: 1.8, arc: 110, knockback: 3, iframes: [0, 0.22], motion: [{ t: [0, 0.18], back: 1.8 }, { t: [0.2, 0.36], fwd: 2.0, stopClose: true }], sound: 'swing', hitSound: 'kick' },
    side: { name: 'Chute lateral', anim: 'side_kick', dur: 0.45, active: [0.18, 0.3], damage: 38, range: 1.9, arc: 120, knockback: 2.6, motion: [{ t: [0, 0.25], side: 2.2 }], sound: 'swing', hitSound: 'kick' },
    air: { name: 'Pisão espiral', anim: 'air_kick', dur: 0.45, active: [0.15, 0.35], damage: 38, range: 1.9, arc: 110, knockback: 4, slam: 15, vertical: 2.2, sound: 'swing', hitSound: 'heavyPunch' },
  },

  // Decadência "Decadenza": o MESMO ritual Decadência do Guizo (a versão mais nova, v3.16) — espirais de Morte surgem em
  // volta do alvo, apertam e ele DEFINHA. É o □ dele: roda como habilidade (Fighter.tryRanged → ABILITY_TYPES).
  ranged: {
    name: 'Decadenza',
    type: 'decadence',
    description: 'Estende a mão envolta em espirais: elas surgem em volta do alvo, apertam e ele DEFINHA (dano de Morte e uma decadência curta depois). Dá para esquivar quando as espirais fecham.',
    energyCost: 25,
    cooldown: 9,
    cast: 0.62,
    range: 9,
    damage: 62,
    decay: { dps: 4, duration: 3 },
    element: 'morte',
    color: 0x8a8494,
    ai: { max: 8.5 },
  },

  abilities: [
    {
      id: 'trinita',
      name: 'Embaralhar "Trinitá"',
      input: 'carga+ranged',
      type: 'shuffle',
      description: 'Vira um vulto, troca de lugar e deixa 3 cópias de Lodo que ANDAM, cercam o inimigo e batem com as palmas (metade do dano dele). Por 7 s, um golpe (não especial) pode acertar uma cópia no lugar dele — a cópia se desfaz; as cópias também podem ser destruídas.',
      energyCost: 30,
      cooldown: 22,
      duration: 7,
      copies: 3,
      spacing: 1.1,
      perCopy: 0.22,
      fight: true, // só o Dante: as cópias lutam como invocações (DanteClone) — no Guizo elas só imitam
      color: 0x1a161e,
    },
    {
      id: 'tentaculos',
      name: 'Tentáculos de Lodo',
      input: 'carga+physical', // △ + ○ / Y + B
      type: 'lodoTentacles',
      description: 'Põe a mão no chão: tentáculos de Lodo Preto brotam embaixo do inimigo, prendem e comprimem.',
      energyCost: 30,
      cooldown: 11, // era 14 (buff v3.6)
      range: 10,
      radius: 2.0,
      castTime: 0.5,
      hold: 1.0,
      damage: 70, // era 60
      stun: 1.4, // era 1,1: os tentáculos prendem mais
      color: 0x0e0c10,
    },
    {
      id: 'paradiso',
      name: 'Cicatrização "Paradiso"',
      input: 'block+carga',
      type: 'agingHeal',
      description: 'Acelera o tempo nas feridas: recupera vida em instantes. A névoa preta sai em espiral da boca dele.',
      energyCost: 30,
      cooldown: 26,
      heal: 85,
      duration: 2.4,
      style: 'mist',
      color: 0x2a2632,
    },
    {
      // cânone (wiki "Rituais"): Mergulho Mental "Inferno" — ele fura os dedos na testa da pessoa e os dois entram em
      // transe. Os números e a visão do inferno são PROPOSTA. Janela de esquiva: o preparo e o avanço.
      id: 'mergulho',
      name: 'Mergulho Mental "Inferno"',
      input: 'carga+dodge', // △ + L2 / Y + LT
      type: 'mindDive',
      description: 'Avança e crava os dedos na testa do alvo: os dois entram em transe, ele vê o INFERNO, perde sanidade e cai. Atravessa a defesa, mas dá para esquivar no avanço; se errar, Dante fica exposto.',
      energyCost: 30,
      cooldown: 14,
      windup: 0.28,
      distance: 4.5,
      speed: 15,
      reach: 1.1, // folga além do corpo do alvo para os dedos alcançarem
      touch: 18, // dano quando os dedos entram
      damage: 54, // dano quando o transe acaba
      drain: 30, // sanidade tirada do alvo
      trance: 1.1,
      whiff: 0.75, // parado e exposto quando erra
      element: 'morte',
      color: 0x6a0c10,
      ai: { max: 5 },
    },
    {
      // cânone: Leitura Psíquica (prevê a intenção). Como ela vira desvio e resposta é PROPOSTA.
      id: 'leitura',
      name: 'Leitura Psíquica',
      input: 'block+jump', // R2 + × / RT + A
      type: 'psychicRead',
      description: 'Lê a intenção do adversário: por 4 s, o próximo golpe (menos especial e agarrão) é evitado e Dante responde com uma palma de Lodo.',
      energyCost: 25,
      cooldown: 18,
      cast: 0.35,
      window: 4,
      damage: 55, // a resposta
      dashSpeed: 22,
      dashTime: 0.4,
      color: 0xc4bfd2,
      ai: { max: 9 },
    },
    {
      // a Glock do cânone (Desconjuração); o recuo com dois tiros é PROPOSTA
      id: 'glock',
      name: 'Glock',
      input: 'ranged+back', // ← + □
      type: 'danteGlock',
      description: 'Dá um passo para trás, saca a Glock e atira duas vezes.',
      energyCost: 10,
      cooldown: 7,
      windup: 0.2,
      interval: 0.16,
      shots: 2,
      recovery: 0.3,
      step: 1.6, // metros que recua
      projectile: { damage: 22, range: 24, speed: 80, radius: 0.26, knockback: 0.8, hitstun: 0.25, visual: 'bullet', color: 0xffe08a, hitSound: 'impact', kind: 'ability' },
      ai: { when: 'far', min: 3.5 },
    },
    {
      // a faca do cânone (Calamidade); o bote com o corte que sangra é PROPOSTA
      id: 'faca',
      name: 'Faca',
      input: 'ranged+forward', // → + □
      type: 'danteKnife',
      description: 'Puxa a faca e dá o bote: o corte sangra.',
      energyCost: 15,
      cooldown: 8,
      near: 5.5, // longe disso, → + □ é o tiro comum: o bote não sai no vazio
      windup: 0.18,
      distance: 4,
      speed: 20,
      range: 1.7,
      recovery: 0.34,
      damage: 46,
      knockback: 2.4,
      hitstun: 0.6,
      bleed: { dps: 4, duration: 3 },
      color: 0x2a2632,
      anim: 'dash_slash',
      startSound: 'swing',
      hitSound: 'bladeHit',
      ai: { max: 5 },
    },
  ],

  // INVOCAÇÃO: A MARIONETE — um NPC real (vida, IA, ataques próprios) que fica 18 s em campo.
  // Pode ser atacada e destruída. Recarga alta. Às vezes se volta contra o próprio Dante.
  // Com o Dante de OLHOS ABERTOS (a forma dante_aberto: special.ranged) ela ganha os FIOS DO LUTO: lança os fios que a
  // erguem no alvo e o puxa até a foice (npcs.js MARIONETTE.strings) — vale também se ele se transformar com ela em campo.
  special: {
    name: 'Invocação: A Marionete',
    banner: 'A Marionete!',
    type: 'marionette',
    energyCost: 50,
    cooldown: 50,
    duration: 18,
    hp: 350,
    color: 0x8ad8c0,
  },

  // TRANSFORMAÇÃO (Barra cheia + vida baixa, segurando △) — cânone (Calamidade): de olhos fechados desde a cegueira,
  // quando ABRE OS OLHOS a afinidade com a Morte toma o corpo (olhos pretos, as faixas, as tatuagens e as orelhas
  // pontudas, "como um Luzidio"). Vira a forma dante_aberto (kit melhorado) até o fim do round. Substitui o antigo
  // despertar "Afinidade com o Outro Lado" (v3.26.0).
  awakening: {
    name: 'Olhos Abertos',
    banner: 'Olhos Abertos',
    type: 'maskTransform',
    scene: 'eyes',
    form: 'dante_aberto',
    formBanner: 'OLHOS ABERTOS',
    swap: [['eartip_L', true], ['eartip_R', true]],
    sound: 'fearGaze',
    tint: 0xc4bfd2,
    duration: 0, // até o fim do round
    bonusHealth: 100,
    color: 0x6a6478,
  },

  passives: [
    { type: 'ritualFocus', mult: 0.9 }, // Concentração Inquebrável: rituais custam 10% menos sanidade
  ],
};
