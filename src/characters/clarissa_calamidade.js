// CLARISSA LEÃO DE CALAMIDADE (id: clarissa_calamidade) — Ordo Realitas. Versão no cartão da Clarissa, com KIT PRÓPRIO (dono, 2026-12-25).
// Wiki "Clarissa Leão" (lida em 2026-12-25): perdeu a Alexia (pela própria mão, controlada pelo Gal), a Samantha e o Tristan. Meia cabeça
// raspada, o casaco que era do Tristan nos ombros, as bandanas amarelas da Alexia, as luvas verdes e a faca da Sam. Duas Uzis, duas
// granadas, fria e impaciente: quer o Gal. Tem no antebraço a tatuagem de Amaldiçoar Tecnologia, que nunca chegou a usar.
// PROPOSTA: os nomes dos golpes, o efeito do casaco, a passiva, a tatuagem acesa no despertar, a cena do especial e todos os números.
// Modelo: public/models/clarissa_calamidade.glb; Uzis, faca e granadas em models/espiasProps.js; poderes em combat/espiasPowers.js.
const COLD_RED = 0xc8382e;
const GOLD = 0xffc070;
const BOTA = { sound: 'kick', hitSound: 'kick' };
const CORONHA = { sound: 'swing', hitSound: 'heavyPunch' };

export default {
  id: 'clarissa_calamidade',
  baseId: 'clarissa', // as ligações de equipe valem para qualquer Clarissa
  ownBalance: true,
  name: 'CLARISSA · CALAMIDADE',
  model: 'clarissa_calamidade',
  color: '#7c8a54',
  origin: 'Ordo Realitas',
  element: 'energia', // PROPOSTA (a tatuagem é um ritual de Energia)
  energyColor: COLD_RED,
  info: {
    weapon: 'Duas Uzis, duas granadas e a faca que era da Samantha',
    style: 'Descarrega tudo de perto e não recua: quanto pior ela está, pior para você',
    identity: 'A espiã que sobrou, atrás de um nome só',
    tagline: 'Fala onde ele está. Depois a gente vê se você sai andando.',
  },
  stats: { moveSpeed: 7.8, attackSpeed: 1.0 },
  anims: { idle: 'idle_calamidade', run: 'run', charge: 'charge', victory: 'vic_clarissa_calamidade', block: 'block' },
  chargeFx: { style: 'default', color: COLD_RED },
  dodge: { style: 'default', distance: 5.0 },

  melee: { // coturno e coronhada
    name: 'Sem Paciência',
    strikes: [
      { name: 'Coturno', anim: 'kick_low', dur: 0.3, active: [0.09, 0.18], damage: 28, range: 1.9, arc: 110, knockback: 0.7, lunge: 1.2, ...BOTA },
      { name: 'Coronhada', anim: 'hook_r', dur: 0.32, active: [0.11, 0.19], damage: 30, range: 1.8, arc: 120, knockback: 0.8, lunge: 1.0, hand: 'R', ...CORONHA },
      { name: 'Outra', anim: 'hook_l', dur: 0.32, active: [0.11, 0.19], damage: 30, range: 1.8, arc: 120, knockback: 0.8, lunge: 1.0, hand: 'L', ...CORONHA },
      { name: 'Joelho', anim: 'knee', dur: 0.33, active: [0.11, 0.2], damage: 32, range: 1.7, arc: 100, knockback: 1.0, lunge: 1.2, ...BOTA },
      { name: 'Descarga', anim: 'espia_despede', dur: 0.58, active: [0.24, 0.35], damage: 62, range: 2.1, arc: 90, lunge: 1.4, finisher: 'launch', hitstop: 0.12, guardCrush: 20, queima: true, sound: 'swing', hitSound: 'impact', impactScale: 1.8 },
    ],
    up: { name: 'Coronha no queixo', anim: 'uppercut', dur: 0.42, active: [0.14, 0.25], damage: 38, range: 1.85, arc: 115, lunge: 0.9, finisher: 'launchHigh', launcher: true, hand: 'R', ...CORONHA },
    down: { name: 'Fica no chão', anim: 'stomp', dur: 0.48, active: [0.18, 0.3], damage: 42, range: 1.8, arc: 120, lunge: 0.9, finisher: 'knockdown', otg: true, ...BOTA, hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.5 },
    forward: { name: 'Arromba', anim: 'kick_front', dur: 0.43, active: [0.14, 0.27], damage: 35, range: 2.0, arc: 100, knockback: 3.0, motion: [{ t: [0, 0.24], fwd: 5.0, stopClose: true }], ...BOTA, hitSound: 'heavyPunch' },
    back: { name: 'Não encosta', anim: 'sway_kick', dur: 0.52, active: [0.28, 0.39], damage: 36, range: 1.9, arc: 110, knockback: 3.6, iframes: [0, 0.22], motion: [{ t: [0, 0.2], back: 2.7 }], ...BOTA },
    side: { name: 'Sai da frente', anim: 'kick_round', dur: 0.42, active: [0.14, 0.25], damage: 33, range: 2.0, arc: 150, knockback: 2.0, motion: [{ t: [0, 0.22], side: 2.5 }], ...BOTA },
    air: { name: 'Peso morto', anim: 'air_kick', dur: 0.43, active: [0.14, 0.3], damage: 36, range: 1.9, arc: 110, knockback: 3, slam: 16, vertical: 2.2, ...BOTA },
  },

  ranged: { // cânone: o par de Uzis de cabo verde
    name: 'Par de Uzis',
    description: 'Uma rajada longa com as duas Uzis. Quanto mais atira, mais abre: de perto quase tudo acerta.',
    type: 'duasMaos', anim: 'calam_rajada',
    windup: 0.2, recovery: 0.34, count: 16, interval: 0.055, damage: 6.5, range: 22, speed: 90, radius: 0.24, spread: 0.045, bloom: 2.6, walk: 1.9,
    knockback: 0.16, hitstun: 0.16, cooldown: 4.2, energyCost: 0, visual: 'bullet', color: GOLD, sound: 'uzi', hitSound: 'impact', impactScale: 0.55,
  },

  abilities: [
    {
      // △ + □ (cânone: foi o que ela fez com o Gal)
      id: 'tiroPernas', name: 'Tiro nas Pernas', input: 'carga+ranged', type: 'tiroPernas',
      description: 'Uma rajada baixa. Quem leva sangra, manca e não consegue correr por alguns segundos.',
      energyCost: 22, cooldown: 11, windup: 0.26, count: 6, damage: 8, range: 22, slow: { time: 3.5, mult: 0.62 }, bleed: { dps: 7, duration: 3 }, knockback: 0.2, hitstun: 0.25, color: GOLD, ai: { min: 2, max: 16 },
    },
    {
      // △ + ○ (cânone: a faca é da Samantha)
      id: 'facaDaSam', name: 'A Faca da Sam', input: 'carga+physical', type: 'facaDaSam',
      description: 'Avança, crava a faca que era da Samantha e a arranca com um chute. Sangra.',
      energyCost: 22, cooldown: 10, rush: 20, range: 2.0, damage: [30, 40], bleed: { dps: 8, duration: 3 }, color: 0x3dffa8, ai: { max: 4.5 },
    },
    {
      // △ + L2 (cânone: a redonda e a cilíndrica)
      id: 'duasGranadas', name: 'Duas Granadas', input: 'carga+dodge', type: 'duasGranadas',
      description: 'A primeira cega quem estiver olhando para ela; a segunda explode logo atrás. Vire o rosto da primeira e saia de perto da outra.',
      energyCost: 28, cooldown: 14, range: 11, flight: 0.42, sight: 6, blind: 1.8, radius: 2.6, damage: 74, color: 0xff8a3a, ai: { min: 3, max: 12 },
    },
    {
      // R2 + × (cânone: o casaco era do Tristan; o efeito é PROPOSTA)
      id: 'casacoTristan', name: 'O Casaco do Tristan', input: 'block+jump', type: 'heavyProtection', label: 'O CASACO DO TRISTAN',
      description: 'Fecha o casaco que era do Tristan: por alguns segundos os golpes doem menos e os três primeiros não a fazem parar.',
      energyCost: 24, cooldown: 18, duration: 7, armor: 3, takenMult: 0.72, speedMult: 0.96, damage: 0, color: 0x6e7f8c,
    },
  ],

  special: {
    name: 'Você Tirou Tudo de Mim', banner: 'Isso é por elas.', type: 'tirouTudo',
    energyCost: 50, cooldown: 15, range: 12, color: COLD_RED, sound: 'specialStart',
  },
  awakening: {
    name: 'Amaldiçoar Tecnologia', banner: 'Eu jurei que não ia usar isso.', type: 'awakenMode', // a tatuagem é do cânone; acender é PROPOSTA
    mult: 1.16, affects: ['ranged', 'ability'], cdRate: 1.45, takenMult: 0.92, speedMult: 1.06, heal: 0.06, aura: 'flame', color: 0xb04aff, glowMat: 'tatu_clarissa',
  },
  passives: [
    { type: 'porElas', name: 'Por Elas', from: 0.75, max: 0.24 },
    { type: 'queimaRoupa', name: 'À Queima-Roupa', near: 4.5, mult: 1.15 },
  ],
};
