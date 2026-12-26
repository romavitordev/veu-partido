// ESCARLATA (id: escarlata) — Camila Perez, a líder dos Couraças (Hexatombe), os donos do Ferro Velho. Wiki "Escarlata": ruiva,
// olhos mel, a coroa de espinhos em hastes, a gola de metal, o corselete com a saia-gaiola e as garras longas e douradas. Sedutora e
// mandona: faz os outros se apaixonarem e obedecerem, e se cura com a dor do Torvo pela TRANSFUSÃO VITAL. Morre queimada pelo Labirinto.
// PROPOSTA: o elemento, os nomes dos golpes, a dor vir do adversário (o Torvo não está no jogo), as três ordens da Obediência, o
// Caminho de Espinhos, a fraqueza ao fogo (só a morte dela é do cânone), a cena do especial e todos os números.
// Modelo: public/models/escarlata.glb (as garras, a coroa e a saia vêm no corpo); os poderes em combat/couracasPowers.js.
const GOLD = 0xd6a344;
const BLOOD = 0xa01018;
const CLAW = { sound: 'blade', hitSound: 'clawHit' };

export default {
  id: 'escarlata',
  name: 'ESCARLATA',
  model: 'escarlata',
  color: '#a3202a',
  origin: 'Couraças',
  element: 'sangue', // PROPOSTA
  energyColor: BLOOD,
  info: {
    weapon: 'As garras longas e douradas, a coroa de espinhos e a saia-gaiola',
    style: 'Manda na luta: liga o fio de sangue, dá ordens de meia distância e abre os espinhos em quem chega perto demais',
    identity: 'Camila Perez, a líder dos Couraças',
    tagline: 'Todo mundo obedece. Você só demora mais.',
  },
  stats: { moveSpeed: 7.7, attackSpeed: 1.0 },
  anims: { idle: 'idle_escarlata', run: 'run', charge: 'charge_dual', victory: 'vic_escarlata', block: 'block_weapon' },
  chargeFx: { style: 'default', color: BLOOD },
  dodge: { style: 'default', distance: 4.8 },
  weakTo: { fire: 1.2 }, // PROPOSTA (cânone: ela morre queimada)

  melee: {
    name: 'Garras Douradas',
    strikes: [
      { name: 'Unha direita', anim: 'dual_r', dur: 0.29, active: [0.09, 0.17], damage: 25, range: 2.1, arc: 125, knockback: 0.7, lunge: 1.1, ...CLAW, trail: { color: GOLD, tilt: 0.1 } },
      { name: 'Unha esquerda', anim: 'dual_l', dur: 0.29, active: [0.09, 0.17], damage: 25, range: 2.1, arc: 125, knockback: 0.7, lunge: 1.0, ...CLAW, trail: { color: GOLD, flip: true } },
      { name: 'Tapa de garra', anim: 'dual_alt', dur: 0.34, active: [0.11, 0.2], damage: 30, range: 2.1, arc: 140, knockback: 0.9, lunge: 1.0, ...CLAW, trail: { color: GOLD, roll: 0.8 } },
      { name: 'Dez unhas', anim: 'dual_cross', dur: 0.56, active: [0.2, 0.32], damage: 55, range: 2.2, arc: 130, lunge: 1.5, finisher: 'launch', hitstop: 0.1, guardCrush: 18, bleed: { dps: 3, duration: 2 }, sound: 'slashFinal', hitSound: 'clawHit', impactScale: 1.5, trail: { color: BLOOD, cross: true } },
    ],
    up: { name: 'Levanta essa cabeça', anim: 'dual_both', dur: 0.45, active: [0.15, 0.26], damage: 36, range: 2.1, arc: 120, lunge: 0.9, finisher: 'launchHigh', launcher: true, ...CLAW, trail: { color: GOLD, tilt: -0.6 } },
    down: { name: 'Salto no chão', anim: 'stomp', dur: 0.5, active: [0.2, 0.3], damage: 41, range: 1.9, arc: 120, lunge: 0.8, finisher: 'knockdown', otg: true, sound: 'kick', hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.6 },
    forward: { name: 'Passo de rainha', anim: 'dash_slash', dur: 0.44, active: [0.14, 0.26], damage: 33, range: 2.2, arc: 110, knockback: 2.2, motion: [{ t: [0, 0.24], fwd: 5.2, stopClose: true }], ...CLAW, trail: { color: GOLD } },
    back: { name: 'Não encosta', anim: 'dual_cross', dur: 0.48, active: [0.24, 0.34], damage: 30, range: 2.1, arc: 130, knockback: 2.2, iframes: [0, 0.19], motion: [{ t: [0, 0.19], back: 2.7 }], ...CLAW, trail: { color: GOLD, cross: true } },
    side: { name: 'Roda da saia', anim: 'dual_spin', dur: 0.46, active: [0.14, 0.28], damage: 30, range: 2.1, arc: 200, knockback: 1.5, motion: [{ t: [0, 0.22], side: 2.6 }], ...CLAW, trail: { color: GOLD, spin: true } },
    air: { name: 'Do alto do salto', anim: 'air_dual', dur: 0.44, active: [0.15, 0.3], damage: 35, range: 2.1, arc: 115, knockback: 3, slam: 15, vertical: 2.2, ...CLAW, trail: { color: GOLD, cross: true } },
  },

  ranged: {
    name: 'Hastes da Coroa',
    description: 'Arranca três hastes da coroa e joga uma atrás da outra: curtas de alcance, e cada uma faz sangrar.',
    type: 'projectile', anim: 'throw_r', origin: 'chest',
    windup: 0.24, recovery: 0.3, count: 3, interval: 0.1, damage: 13, range: 13, speed: 34, radius: 0.24, spread: 0.05, onHit: { bleed: { dps: 2, duration: 2 } },
    knockback: 0.5, hitstun: 0.26, cooldown: 2.6, energyCost: 0, visual: 'espinho', color: GOLD, sound: 'knifeThrow', hitSound: 'bladeHit',
  },

  abilities: [
    {
      // △ + □ TRANSFUSÃO VITAL (cânone: ela se cura com a dor dos outros)
      id: 'transfusaoVital', name: 'Transfusão Vital', input: 'carga+ranged', type: 'transfusaoVital',
      description: 'Lança um fio de sangue. Se pegar, por 7 s parte de todo o dano que ela causar volta como vida. O fio rompe se o adversário se afastar bastante.',
      energyCost: 26, cooldown: 17, windup: 0.3, voo: 0.16, range: 8, damage: 18, duration: 7, ratio: 0.3, rompe: 10, color: BLOOD,
    },
    {
      // R2 + △ OBEDIÊNCIA (cânone: ela faz os outros obedecerem)
      id: 'obediencia', name: 'Obediência', input: 'block+carga', type: 'obediencia',
      description: 'Uma coroa de espinhos desce na cabeça do adversário. Se fechar, ele cumpre uma ordem: baixa a guarda se estiver defendendo, vem andando se estiver longe ou ajoelha se estiver perto. Esquivar na hora, sair de perto ou acertar a Escarlata antes desfaz a ordem.',
      energyCost: 24, cooldown: 14, windup: 0.72, range: 8, longe: 3.4, perto: 1.7, passo: 4.2, anda: 1.1, stun: 1, guardCrush: 30, damage: 12, color: BLOOD,
    },
    {
      // △ + L2 SAIA-GAIOLA (cânone: a saia de aros; PROPOSTA: ela abre em espinhos)
      id: 'saiaGaiola', name: 'Saia-Gaiola', input: 'carga+dodge', type: 'saiaGaiola',
      description: 'Bate o salto e a saia se abre em espinhos para todos os lados. Enquanto está aberta, ela recebe metade do dano e quem encostar é furado e jogado para trás.',
      energyCost: 20, cooldown: 11, windup: 0.26, hold: 0.55, radius: 2.5, takenMult: 0.5, damage: 50, knockback: 5, guardCrush: 20, bleed: { dps: 4, duration: 2.5 }, color: BLOOD,
    },
    {
      // △ + ○ (PROPOSTA): a investida das garras
      id: 'unhaNaCarne', name: 'Unha na Carne', input: 'carga+physical', type: 'dashStrike',
      description: 'Desliza até o adversário e crava as dez unhas de uma vez: corta e faz sangrar.',
      energyCost: 18, cooldown: 9, anim: 'dash_slash', windup: 0.18, distance: 6, speed: 23, recovery: 0.34, range: 2.1, damage: 50, knockback: 2.4, bleed: { dps: 4, duration: 2.5 }, xSlash: true, hitSound: 'clawHit', startSound: 'swing', color: GOLD,
      ai: { min: 2, max: 6.5 },
    },
    {
      // R2 + × (PROPOSTA): os espinhos correm pelo chão
      id: 'caminhoEspinhos', name: 'Caminho de Espinhos', input: 'block+jump', type: 'caminhoEspinhos',
      description: 'Crava as garras no chão e os espinhos brotam em linha reta até 9 m. Quem estiver no caminho é furado e derrubado. Dá para pular ou sair de lado.',
      energyCost: 22, cooldown: 10, windup: 0.34, speed: 15, range: 9, largura: 0.55, damage: 52, bleed: { dps: 4, duration: 2.5 }, color: BLOOD,
    },
  ],

  special: {
    name: 'Todo Mundo Me Ama', banner: 'Você já obedeceu.', type: 'todoMundoMeAma', // PROPOSTA
    energyCost: 50, cooldown: 14, color: BLOOD, sound: 'specialStart',
  },
  awakening: {
    name: 'Vontade da Armadura', banner: 'A armadura quer mais.', type: 'awakenMode', // cânone: as armaduras dos Couraças parecem ter vontade própria
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.35, takenMult: 0.92, speedMult: 1.07, heal: 0.08, aura: 'flame', color: BLOOD,
  },
  passives: [
    { type: 'lacerate', name: 'Garras que Abrem', window: 1.6, cooldown: 7, bleed: { dps: 4, duration: 3 } },
    { type: 'bleedingPrey', name: 'A Dor Alimenta', mult: 1.1 },
  ],
};
