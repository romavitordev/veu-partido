// CLARISSA LEÃO (id: clarissa) — Ordo Realitas, a Espiã de Desconjuração. Wiki "Clarissa Leão" (lida em 2026-12-25): 20 e poucos anos,
// loira, macacão vermelho, óculos aviador; alegre e extrovertida, amiga de infância do Tristan, treinada pelo Senhor Veríssimo. Luta com
// duas pistolas silenciadas e em sincronia com a Alexia Grifo e a Samantha Hale; deu à Erin o aparelho que chama as três.
// PROPOSTA: o elemento, os nomes dos golpes, a Cambalhota, a Piscadinha, a cena do especial, o despertar e todos os números.
// A Clarissa de Calamidade é outra versão, com kit próprio (characters/clarissa_calamidade.js).
// Modelo: public/models/clarissa.glb; pistolas, óculos e aparelho em models/espiasProps.js; poderes em combat/espiasPowers.js.
const RED = 0xff4a3c; // a luz do uniforme
const GOLD = 0xffd9a0;
const BOTA = { sound: 'kick', hitSound: 'kick' };

export default {
  id: 'clarissa',
  name: 'CLARISSA LEÃO',
  model: 'clarissa',
  color: '#d8402f',
  origin: 'Ordo Realitas',
  element: 'energia', // PROPOSTA (sem afinidade no cânone)
  energyColor: RED,
  info: {
    weapon: 'Duas pistolas silenciadas e o aparelho que chama as amigas',
    style: 'Atira com as duas mãos, briga com as pernas e nunca chega sozinha',
    identity: 'A espiã da Ordem que entra sorrindo e sai pelo teto',
    tagline: 'Oi! Não precisa levantar, eu já tô de saída.',
  },
  stats: { moveSpeed: 8.4, attackSpeed: 1.08 },
  anims: { idle: 'idle_clarissa', run: 'run', charge: 'charge', victory: 'vic_clarissa', block: 'block' },
  chargeFx: { style: 'default', color: RED },
  dodge: { style: 'default', distance: 5.6 },

  melee: { // as mãos estão ocupadas: ela briga com as pernas
    name: 'Mãos Ocupadas',
    strikes: [
      { name: 'Licença', anim: 'kick_low', dur: 0.29, active: [0.09, 0.17], damage: 26, range: 1.9, arc: 110, knockback: 0.6, lunge: 1.2, ...BOTA },
      { name: 'Opa', anim: 'side_kick', dur: 0.3, active: [0.1, 0.18], damage: 27, range: 2.0, arc: 100, knockback: 0.8, lunge: 1.1, ...BOTA },
      { name: 'Joelhinho', anim: 'knee', dur: 0.3, active: [0.1, 0.18], damage: 28, range: 1.7, arc: 100, knockback: 0.7, lunge: 1.2, ...BOTA },
      { name: 'Meia-volta', anim: 'kick_round', dur: 0.34, active: [0.12, 0.21], damage: 31, range: 2.0, arc: 140, knockback: 1.0, lunge: 1.0, ...BOTA },
      { name: 'Queima-roupa', anim: 'espia_despede', dur: 0.56, active: [0.23, 0.33], damage: 59, range: 2.1, arc: 90, lunge: 1.4, finisher: 'launch', hitstop: 0.11, guardCrush: 16, queima: true, sound: 'swing', hitSound: 'impact', impactScale: 1.6 },
    ],
    up: { name: 'Bicuda no queixo', anim: 'kick_front', dur: 0.42, active: [0.14, 0.25], damage: 36, range: 1.9, arc: 110, lunge: 0.9, finisher: 'launchHigh', launcher: true, ...BOTA, hitSound: 'heavyPunch' },
    down: { name: 'Rasteira', anim: 'kick_low', dur: 0.44, active: [0.14, 0.26], damage: 39, range: 2.0, arc: 140, lunge: 0.9, finisher: 'knockdown', otg: true, ...BOTA },
    forward: { name: 'Dois pés', anim: 'side_kick', dur: 0.42, active: [0.14, 0.26], damage: 33, range: 2.0, arc: 100, knockback: 2.6, motion: [{ t: [0, 0.24], fwd: 5.2, stopClose: true }], ...BOTA, hitSound: 'heavyPunch' },
    back: { name: 'Nem tenta', anim: 'sway_kick', dur: 0.5, active: [0.27, 0.38], damage: 34, range: 1.9, arc: 110, knockback: 3.2, iframes: [0, 0.22], motion: [{ t: [0, 0.2], back: 2.9 }], ...BOTA },
    side: { name: 'Pirueta', anim: 'spin_kick', dur: 0.44, active: [0.16, 0.27], damage: 31, range: 2.0, arc: 170, knockback: 1.8, motion: [{ t: [0, 0.22], side: 2.8 }], ...BOTA },
    air: { name: 'Salto alto', anim: 'air_kick', dur: 0.42, active: [0.14, 0.3], damage: 34, range: 1.9, arc: 110, knockback: 3, slam: 14, vertical: 2.3, ...BOTA },
  },

  ranged: { // cânone: o par de pistolas silenciadas
    name: 'Par de Pistolas',
    description: 'Seis tiros silenciados, uma mão de cada vez. Dá para andar enquanto atira.',
    type: 'duasMaos', anim: 'espia_duas',
    windup: 0.16, recovery: 0.24, count: 6, interval: 0.11, damage: 13, range: 26, speed: 92, radius: 0.25, spread: 0.02, walk: 3.4,
    knockback: 0.35, hitstun: 0.2, cooldown: 3.4, energyCost: 0, visual: 'bullet', color: GOLD, sound: 'pistolaSilenciada', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ (cânone: a caixinha das três luzes)
      id: 'aparelhoChamada', name: 'Aparelho de Chamada', input: 'carga+ranged', type: 'aparelhoChamada',
      description: 'Aperta o botão e uma amiga aparece: a Alexia dá uma rasteira; na vez seguinte, a Samantha corta pelas costas e faz sangrar.',
      energyCost: 24, cooldown: 9, windup: 0.28, stay: 3.2, damage: 44, bleed: { dps: 6, duration: 3 }, color: RED, ai: { max: 12 },
    },
    {
      // △ + ○ (cânone: elas atacam em sincronia)
      id: 'emSincronia', name: 'Em Sincronia', input: 'carga+physical', type: 'emSincronia',
      description: 'Avança com três chutes; o último joga longe. Se uma amiga estiver em campo, ou for da sua equipe, as duas batem no mesmo instante e doem mais.',
      energyCost: 22, cooldown: 9, rush: 21, range: 2.2, damage: [18, 20, 34], sync: 1.35, color: RED, ai: { min: 1.5, max: 6 },
    },
    {
      // R2 + △ (PROPOSTA)
      id: 'cambalhota', name: 'Cambalhota', input: 'carga+dodge', type: 'cambalhota',
      description: 'Mergulha para o lado que o direcional apontar atirando com as duas pistolas. Ninguém a acerta no ar; termina de joelho com um último tiro.',
      energyCost: 18, cooldown: 8, dive: 0.4, roll: 0.3, speed: 9.5, count: 4, damage: 12, last: 30, range: 24, radius: 0.28, spread: 0.02, knockback: 0.4, hitstun: 0.25,
      visual: 'bullet', color: GOLD, sound: 'pistolaSilenciada', hitSound: 'impact', projectileSpeed: 90, ai: { max: 12 },
    },
    {
      // R2 + × (PROPOSTA: o jeito dela)
      id: 'piscadinha', name: 'Piscadinha', input: 'block+jump', type: 'arenaCounterStance',
      description: 'Abre a guarda e pisca. Um golpe físico ou habilidade que chegar de frente é recebido com as duas pistolas no peito. Não segura projéteis nem especiais.',
      energyCost: 16, cooldown: 9, window: [0.08, 0.74], recovery: 0.36, reach: 3, stanceAnim: 'espia_piscada', taunt: 'VEM CÁ', label: 'CAIU!', contra: 'piscadaQueima', riposte: [28, 40], damage: 68, color: RED, ai: { max: 3 },
    },
  ],

  special: {
    name: 'Entrada Sem Convite', banner: 'A porta estava trancada. O teto, não.', type: 'entradaSemConvite',
    energyCost: 50, cooldown: 14, range: 11, color: RED, sound: 'specialStart',
  },
  awakening: {
    name: 'Lente Laranja', banner: 'Agora eu tô vendo tudo.', type: 'awakenMode', // PROPOSTA: os óculos saem da gola e vão para o rosto
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.4, takenMult: 0.92, speedMult: 1.1, heal: 0.08, aura: 'flame', color: RED, props: [['oculos', false], ['oculosRosto', true]],
  },
  passives: [
    { type: 'queimaRoupa', name: 'À Queima-Roupa', near: 5, mult: 1.2 },
    { type: 'nuncaSozinha', name: 'Nunca Sozinha', mult: 0.85 },
  ],
};
