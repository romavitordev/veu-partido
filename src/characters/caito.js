// CAÍTO ROCHA (id: caito) — o SACRIFÍCIO da PSIKOLERA no Hexatombe (pedido do dono, 2026-12-12: "adicionar o Caíto e o
// Damir de Hexatombe como sacrifícios em seus respectivos times do hexatombe, criar uma classe só para os Sacrifícios").
// Wiki "Caíto Rocha" (lida em 2026-12-12):
//   19 anos; magro, cabelo liso e escuro na altura dos ombros, ÓCULOS, delineado escorrido, piercings, brincos com uma
//   NAVALHA pendurada, o ESTIGMA DO RANCOR gravado na testa; a camiseta preta oficial da PSIKOLERA (o setlist atrás),
//   pulseiras de espinhos, corrente, cinto de espinhos com os BOTTONS da banda, calça VERDE larga rasgada nos joelhos e o
//   coturno preto e vermelho. Arsenal: um REVÓLVER .38.
//   Estigma do Rancor, Frustração, Ansiedade e Ira; base: o Circo, dentro de um GLOBO DA MORTE com espinhos, num trono,
//   exigindo comida e água e AMEAÇANDO SE MATAR com o revólver na cabeça se não obedecessem. Arrogante e prepotente, mas
//   COVARDE no perigo (manda os outros morrerem por ele); na Guerra de Intenções o Alê o protege no globo com um ritual,
//   e ele tenta atirar no Henri — sem munição. Poder de Sacrifício: ÓDIO SUPRIMIDO — explode de raiva numa forma
//   DEMONÍACA (dentes afiados, esclera preta e íris vermelha, os braços abrindo em cortes, o sangue cristalizando no
//   pescoço, orelhas pontudas), avança em qualquer um, morde (mordeu o pescoço do Eloy) e no fim fica EXAUSTO.
//   Morto pelo Cristino com a peixeira no bunker (ep. 8). "Tudo começa pelo Sangue, e nada realmente termina até que
//   Caíto dite o final."
// PROPOSTA de jogo (marcada): o elemento (Sangue, o do Diabo que o escolheu), os números, a briga desajeitada com o
// revólver e o coturno, a Exigência como defesa, o Globo da Morte como escudo de espinhos, a Covardia, o especial e o
// tempo do Ódio Suprimido.
const BLOOD = 0xb0141a;
const GUN = 0xd8c8a0;
const ACID = 0xc6f03a; // o verde-ácido da PSIKOLERA

export default {
  id: 'caito',
  name: 'CAÍTO ROCHA',
  cardName: 'CAÍTO',
  model: 'caito',
  color: '#c6f03a',
  origin: 'PSIKOLERA', // a equipe do Hexatombe (a base do Circo)
  teams: ['Sacrifícios'], // a classe dos estigmados do Hexatombe (config/teams.js)
  sacrifice: { stigma: 'do Rancor', team: 'PSIKOLERA' },
  element: 'sangue',
  energyColor: BLOOD,
  info: {
    weapon: 'Revólver .38',
    style: 'Briga mal e sabe disso: tiros de longe, coronhadas, chantagem e covardia — até o Ódio Suprimido explodir',
    identity: 'O sacrifício da PSIKOLERA, que dita o final',
    tagline: 'Tudo começa pelo Sangue.',
  },
  stats: { moveSpeed: 7.9, attackSpeed: 1.0 },
  anims: { idle: 'idle_caito', run: 'run', charge: 'charge', victory: 'vic_caito', block: 'block' },
  chargeFx: { style: 'default', color: BLOOD },
  dodge: { style: 'default', distance: 5.2 },

  // o revólver na mão direita e o coturno: golpes curtos, sem técnica (ele nunca lutou de verdade)
  melee: {
    name: 'Coronhada e coturno',
    strikes: [
      { name: 'Tapa', anim: 'jab', dur: 0.24, active: [0.06, 0.13], damage: 20, range: 1.7, arc: 100, knockback: 0.6, lunge: 1.2, sound: 'swing', hitSound: 'punch', hand: 'L' },
      { name: 'Coronhada', anim: 'cross', dur: 0.28, active: [0.08, 0.15], damage: 26, range: 1.7, arc: 100, knockback: 0.9, lunge: 1.1, sound: 'swing', hitSound: 'heavyPunch', hand: 'R' },
      { name: 'Empurrão', anim: 'shove', dur: 0.34, active: [0.12, 0.2], damage: 24, range: 1.6, arc: 100, knockback: 1.4, lunge: 1.0, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Coturnada', anim: 'kick_front', dur: 0.36, active: [0.13, 0.22], damage: 30, range: 1.9, arc: 90, knockback: 1.6, lunge: 1.0, sound: 'swing', hitSound: 'kick' },
      { name: 'Queima-roupa', anim: 'shoot_rifle', dur: 0.46, active: [0.16, 0.24], damage: 50, range: 2.2, arc: 70, lunge: 0.6, finisher: 'launch', hitstop: 0.08, sound: 'sniper', hitSound: 'heavyPunch', impactScale: 1.4 },
    ],
    up: { name: 'Coronhada no queixo', anim: 'uppercut', dur: 0.4, active: [0.12, 0.22], damage: 36, range: 1.8, arc: 110, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'heavyPunch' },
    down: { name: 'Pisão de coturno', anim: 'stomp', dur: 0.48, active: [0.2, 0.3], damage: 40, range: 1.8, arc: 110, lunge: 0.8, finisher: 'knockdown', sound: 'swing', hitSound: 'kick', impactScale: 1.3 },
    forward: { name: 'Avança xingando', anim: 'shoulder_bash', dur: 0.42, active: [0.14, 0.26], damage: 30, range: 1.8, arc: 100, knockback: 1.6, motion: [{ t: [0, 0.24], fwd: 5, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Recua atirando', anim: 'shoot_rifle', dur: 0.46, active: [0.26, 0.34], damage: 26, range: 6, arc: 30, knockback: 1.4, iframes: [0, 0.2], motion: [{ t: [0, 0.22], back: 2.8 }], sound: 'sniper', hitSound: 'bladeHit' },
    side: { name: 'Chute de lado', anim: 'side_kick', dur: 0.36, active: [0.12, 0.22], damage: 28, range: 1.9, arc: 120, knockback: 1.4, motion: [{ t: [0, 0.2], side: 2.6 }], sound: 'swing', hitSound: 'kick' },
    air: { name: 'Pula em cima', anim: 'air_kick', dur: 0.4, active: [0.14, 0.3], damage: 30, range: 1.9, arc: 110, knockback: 2.6, slam: 14, vertical: 2.2, sound: 'swing', hitSound: 'kick' },
  },

  // □ REVÓLVER .38 (o arsenal da wiki): tiro rápido e reto, pouco dano por bala
  ranged: {
    name: 'Revólver .38',
    type: 'projectile',
    anim: 'shoot_rifle',
    origin: 'hand',
    windup: 0.12,
    recovery: 0.26,
    count: 1,
    interval: 0,
    damage: 24,
    range: 24,
    speed: 72,
    radius: 0.28,
    spread: 0,
    knockback: 0.6,
    hitstun: 0.24,
    cooldown: 1.0,
    energyCost: 0,
    visual: 'bullet',
    color: GUN,
    sound: 'sniper',
    hitSound: 'bladeHit',
  },

  abilities: [
    {
      // EXIGÊNCIA (cânone: com o revólver na cabeça, exigia comida e água — "senão eu me mato"; ninguém pode perder o
      // sacrifício): por alguns segundos o adversário segura a mão (Caíto toma bem menos dano) e ele recupera sanidade
      id: 'exigencia',
      name: 'Exigência',
      input: 'carga+ranged', // △ + □ / Y + X
      type: 'selfBuff',
      buffType: 'demand',
      label: 'TRAZ COMIDA E ÁGUA... OU EU ME MATO',
      description: 'Encosta o revólver na própria cabeça e exige: por 4 s toma 45% menos dano (ninguém quer perder o sacrifício) e recupera sanidade.',
      anim: 'gun_head',
      animTime: 0.7,
      takenMult: 0.55,
      duration: 4,
      energy: 18,
      energyCost: 12,
      cooldown: 18,
      color: GUN,
      ai: { when: 'hurt' },
    },
    {
      // GLOBO DA MORTE (cânone: o trono dentro do globo da morte com espinhos, protegido pelo ritual do Alê)
      id: 'globoDaMorte',
      name: 'Globo da Morte',
      input: 'carga+dodge', // △ + L2 / Y + LT
      type: 'deathGlobe',
      description: 'O globo da morte de espinhos fecha em volta dele: por 2,2 s nada o atinge e quem bate no globo se corta e sangra.',
      energyCost: 26,
      cooldown: 20,
      duration: 2.2,
      radius: 1.6,
      thornDamage: 30,
      bleed: { dps: 5, duration: 3 },
      color: 0x9aa0a8,
      ai: { when: 'hurt' },
    },
    {
      // DESCARREGAR (cânone: o .38 tem 6 balas; na hora de atirar no Henri, ficou sem munição): esvazia o tambor —
      // a última é o CLIQUE
      id: 'descarregar',
      name: 'Descarregar o Tambor',
      input: 'carga+physical', // △ + ○ / Y + B
      type: 'cursedShots',
      description: 'Atira as balas que restam no tambor, uma atrás da outra, sem mirar direito; depois vem o CLIQUE de arma vazia.',
      energyCost: 22,
      cooldown: 12,
      windup: 0.14,
      count: 5,
      interval: 0.11,
      spread: 10, // graus, em leque
      emptyClick: true,
      shotSound: 'sniper',
      anim: 'shoot_rifle',
      projectile: { visual: 'bullet', color: GUN, damage: 15, range: 22, speed: 70, radius: 0.28, knockback: 0.4, hitstun: 0.2, hitSound: 'bladeHit' },
    },
    {
      // COVARDIA (cânone: no perigo vira covarde e desesperado, pede ajuda e foge): dispara para trás e some do alcance
      id: 'covardia',
      name: 'Covardia',
      input: 'block+jump', // R2 + × / RT + A
      type: 'blink',
      description: 'Foge correndo para longe do adversário, intocável no caminho.',
      energyCost: 16,
      cooldown: 9,
      distance: 6,
      away: true, // sempre para longe do adversário
      vanishTime: 0.12,
      color: ACID,
    },
    {
      // SURTO DE RANCOR (cânone: o estigma do Rancor, da Frustração e da Ira): o ódio aperta o gatilho
      id: 'surtoRancor',
      name: 'Surto de Rancor',
      input: 'block+carga', // R2 + △ / RT + Y
      type: 'selfBuff',
      buffType: 'rancor',
      label: 'RANCOR',
      description: 'O estigma na testa sangra: por 6 s bate e atira 20% mais forte, mas toma 10% mais dano.',
      anim: 'taunt_roar',
      animTime: 0.5,
      damageMult: 1.2,
      affects: ['melee', 'ranged', 'ability'],
      takenMult: 1.1,
      duration: 6,
      energyCost: 22,
      cooldown: 18,
      redAura: true,
      color: BLOOD,
    },
  ],

  // TUDO COMEÇA PELO SANGUE (a frase da wiki; o especial próprio, combat/specials/sacrificeSpecials.js — PROPOSTA)
  special: {
    name: 'Eu Dito o Final',
    banner: 'Tudo começa pelo Sangue...',
    type: 'caitoFinale',
    energyCost: 50,
    cooldown: 14,
    color: BLOOD,
    sound: 'specialStart',
    range: 9,
    windup: 0.5,
    missRecovery: 0.6,
    bleed: { dps: 5, duration: 3 },
    length: 3.2,
  },

  // ÓDIO SUPRIMIDO (o Poder de Sacrifício da ficha): a forma demoníaca por um tempo — ao acabar, EXAUSTO
  awakening: {
    name: 'Ódio Suprimido',
    banner: 'Ódio Suprimido',
    type: 'maskTransform',
    scene: 'rage',
    form: 'caito_odio',
    formBanner: 'ÓDIO SUPRIMIDO',
    finalAnim: 'taunt_roar',
    sound: 'powerUp',
    tint: 0xd01818,
    duration: 14, // a explosão passa
    exhaust: 1.6, // e ele fica exausto (cânone)
    bonusHealth: 80,
    color: BLOOD,
  },

  passives: [
    { type: 'stigma', below: 0.35, mult: 1.15 }, // O ESTIGMA (classe Sacrifício)
  ],
};
