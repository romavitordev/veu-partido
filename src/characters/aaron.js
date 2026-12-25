// AARON (id: aaron) — Ordo Realitas, atirador de elite. Wiki "Aaron" (lida em 2026-12-25): mais de 40 anos, foi da antiga equipe
// Aniquiladores com o Senhor Veríssimo, o Arnaldo e a Chizue Akechi, ensinou o Arthur Cervero a atirar, trabalha sozinho e NUNCA fala
// (as "falas" dele são gestos entre parênteses). Entende Libras. O rosto nunca apareceu: capuz e máscara de gás de lentes vermelhas.
// Arsenal: o rifle de precisão e o gancho. No Coliseu acertou o braço do Kian da arquibancada e tirou a Agatha de lá.
// PROPOSTA: o elemento, o corpo a corpo, o Cabo Esticado, a Cápsula de Fumaça, a cena do especial e todos os números.
// Modelo: public/models/aaron.glb; rifle e gancho em models/aaronProps.js; poderes em combat/aaronPowers.js.
const RED = 0xd8322a; // as lentes
const COLD = 0xc9d2da;
const BOTA = { sound: 'kick', hitSound: 'kick' };
const MAO = { sound: 'swing', hitSound: 'punch' };

export default {
  id: 'aaron',
  name: 'AARON',
  model: 'aaron',
  color: '#b8433c',
  origin: 'Ordo Realitas',
  element: 'morte', // PROPOSTA (sem afinidade no cânone)
  energyColor: RED,
  info: {
    weapon: 'Rifle de precisão silenciado e um gancho de escalar',
    style: 'Atira de onde ninguém olha, muda de lugar no cabo e não diz uma palavra',
    identity: 'O atirador veterano da Ordem, mestre do Arthur Cervero',
    tagline: '(Ergue um dedo na frente da máscara.)',
  },
  stats: { moveSpeed: 7.3, attackSpeed: 1.0 },
  anims: { idle: 'idle_aaron', run: 'run', charge: 'charge', victory: 'vic_aaron', block: 'block' },
  chargeFx: { style: 'default', color: RED },
  dodge: { style: 'default', distance: 5.0 },

  melee: { // curto e econômico: cotovelo, joelho e coturno
    name: 'Sem Barulho',
    strikes: [
      { name: 'Palma no queixo', anim: 'jab', dur: 0.25, active: [0.07, 0.14], damage: 24, range: 1.7, arc: 100, knockback: 0.6, lunge: 1.2, hand: 'L', ...MAO },
      { name: 'Cotovelo curto', anim: 'aaron_cotovelo', dur: 0.29, active: [0.09, 0.17], damage: 29, range: 1.6, arc: 110, knockback: 0.7, lunge: 1.1, ...MAO, hitSound: 'heavyPunch' },
      { name: 'Joelho nas costelas', anim: 'knee', dur: 0.32, active: [0.1, 0.19], damage: 31, range: 1.7, arc: 100, knockback: 0.9, lunge: 1.2, ...BOTA },
      { name: 'Coturno no joelho', anim: 'kick_low', dur: 0.32, active: [0.1, 0.19], damage: 31, range: 1.9, arc: 100, knockback: 1.0, lunge: 1.1, ...BOTA },
      { name: 'Afasta', anim: 'kick_front', dur: 0.5, active: [0.18, 0.29], damage: 58, range: 2.05, arc: 100, lunge: 1.4, finisher: 'launch', hitstop: 0.1, guardCrush: 14, ...BOTA, hitSound: 'heavyPunch', impactScale: 1.5 },
    ],
    up: { name: 'Cotovelo de baixo', anim: 'uppercut', dur: 0.4, active: [0.13, 0.23], damage: 36, range: 1.8, arc: 115, lunge: 0.9, finisher: 'launchHigh', launcher: true, hand: 'R', ...MAO, hitSound: 'heavyPunch' },
    down: { name: 'Rasteira', anim: 'kick_low', dur: 0.44, active: [0.14, 0.26], damage: 40, range: 1.9, arc: 130, lunge: 0.9, finisher: 'knockdown', otg: true, ...BOTA, hitSound: 'heavyPunch' },
    forward: { name: 'Ombro', anim: 'shoulder_bash', dur: 0.42, active: [0.14, 0.26], damage: 33, range: 1.9, arc: 100, knockback: 2.8, motion: [{ t: [0, 0.24], fwd: 4.6, stopClose: true }], ...MAO, hitSound: 'heavyPunch' },
    back: { name: 'Recua e chuta', anim: 'sway_kick', dur: 0.52, active: [0.28, 0.39], damage: 36, range: 1.9, arc: 110, knockback: 3.6, iframes: [0, 0.22], motion: [{ t: [0, 0.2], back: 2.8 }], ...BOTA },
    side: { name: 'Chute de lado', anim: 'side_kick', dur: 0.4, active: [0.14, 0.24], damage: 32, range: 1.95, arc: 130, knockback: 2, motion: [{ t: [0, 0.22], side: 2.6 }], ...BOTA },
    air: { name: 'Coturno de cima', anim: 'air_kick', dur: 0.42, active: [0.14, 0.3], damage: 35, range: 1.9, arc: 110, knockback: 3, slam: 14, vertical: 2.2, ...BOTA },
  },

  ranged: {
    name: 'Rifle de Precisão',
    description: 'O tiro silenciado. Segure para mirar: as lentes acendem e um ponto vermelho segue o alvo. Com a mira cheia, a bala quebra a defesa.',
    type: 'projectile', anim: 'shoot_sniper', showProp: 'rifle', hideProp: 'rifleBack',
    windup: 0.42, recovery: 0.45, count: 1, interval: 0, damage: 95, range: 70, speed: 95, radius: 0.3, spread: 0,
    knockback: 4.5, hitstun: 0.45, cooldown: 4.4, energyCost: 0, visual: 'sniper', suppressed: true, color: COLD, sound: 'silenciador', hitSound: 'heavyPunch', impactScale: 1.8,
    // lentes: em vez do laser, o brilho das lentes e um ponto vermelho no alvo; quebra: a mira cheia gasta a defesa inteira;
    // rapido: o estado deixado pela Mudança de Posição encurta a mira
    chargeShot: { draw: 0.3, maxAim: 1.25, minDamage: 62, maxDamage: 142, recovery: 0.42, track: 5.2, lockWarn: 0.35, lentes: true, quebra: 200, rapido: { buff: 'posicaoNova', mult: 0.4 } },
  },

  abilities: [
    {
      // △ + □ TIRO NO BRAÇO (cânone: o tiro que parou o Kian no Coliseu)
      id: 'tiroNoBraco', name: 'Tiro no Braço', input: 'carga+ranged', type: 'tiroNoBraco',
      description: 'Mira no braço: o adversário fica sem o ataque à distância e bate mais fraco por alguns segundos. Se ele estava no meio de um golpe, cambaleia por mais tempo.',
      energyCost: 24, cooldown: 11, windup: 0.42, range: 34, damage: 44, knockback: 1.2, hitstun: 0.3, stun: 0.45, stunBusy: 1.15, disarm: 4, weak: { mult: 0.78, time: 5 }, color: COLD, ai: { when: 'far', min: 3 },
    },
    {
      // △ + ○ GANCHO (cânone: subiu na árvore do Orfanato e atirou de lá)
      id: 'ganchoAlto', name: 'Gancho', input: 'carga+physical', type: 'ganchoAlto',
      description: 'Lança o gancho, sobe no cabo e atira de cima: derruba. Se levar um golpe lá no alto, o cabo solta e ele cai.',
      energyCost: 26, cooldown: 12, windup: 0.2, rise: 0.3, aim: 0.38, height: 3.6, range: 40, damage: 66, knockback: 4, color: COLD,
    },
    {
      // R2 + △ MUDANÇA DE POSIÇÃO (o gancho é do cânone)
      id: 'mudaPosicao', name: 'Mudança de Posição', input: 'block+carga', type: 'mudaPosicao',
      description: 'Atravessa a arena no cabo, por cima do adversário ou para onde o direcional apontar. Logo depois, o rifle mira muito mais rápido.',
      energyCost: 18, cooldown: 10, windup: 0.16, time: 0.55, height: 3.2, distance: 8.5, beyond: 7, ready: 3.5, color: COLD, ai: { max: 4.5 },
    },
    {
      // △ + L2 CABO ESTICADO (PROPOSTA)
      id: 'caboEsticado', name: 'Cabo Esticado', input: 'carga+dodge', type: 'caboEsticado',
      description: 'Estica um cabo de aço na altura da canela. O primeiro que cruzar cai. Dá para ver o brilho e pular por cima.',
      energyCost: 18, cooldown: 12, windup: 0.4, ahead: 1.5, width: 4.2, duration: 10, max: 2, damage: 40, color: COLD, ai: { when: 'far', min: 4 },
    },
    {
      // R2 + × CÁPSULA DE FUMAÇA (PROPOSTA: a máscara de gás)
      id: 'capsulaFumaca', name: 'Cápsula de Fumaça', input: 'block+jump', type: 'capsulaFumaca',
      description: 'Joga uma cápsula de fumaça. Lá dentro o adversário anda devagar e bate mais fraco. O Aaron enxerga pelas lentes e atira mais forte em quem está nela.',
      energyCost: 24, cooldown: 16, windup: 0.22, flight: 0.36, range: 9, radius: 3.1, duration: 6, slow: 0.72, thermal: 1.25, blur: 0.86, color: 0x8a9096, ai: { when: 'far', min: 3, max: 10 },
    },
  ],

  special: {
    name: 'Silêncio', banner: '(Ergue um dedo na frente da máscara.)', type: 'silencio',
    energyCost: 50, cooldown: 15, range: 26, color: RED, sound: 'smoke',
  },
  awakening: {
    name: 'Transcendido', banner: '(As lentes acendem.)', type: 'awakenMode', // cânone: já transcendeu uma vez; a cena é PROPOSTA
    mult: 1.14, affects: ['ranged', 'ability'], cdRate: 1.5, takenMult: 0.9, speedMult: 1.08, heal: 0.08, aura: 'flame', color: RED, props: [['lentes', true]],
  },
  passives: [
    { type: 'longShot', name: 'Atirador de Elite', kinds: ['ranged', 'ability'], minDist: 9, mult: 1.18 },
    { type: 'backstab', name: 'Ninguém Viu de Onde', kinds: ['ranged', 'ability'], mult: 1.2 },
  ],
};
