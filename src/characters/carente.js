// O CARENTE (id: carente) — OUTRO LADO, JOGÁVEL (dono, 2026-12-24: "Carente e Aranha Gigante serão novos personagens do modo de
// luta na classe Outro Lado"). O Segredo na Floresta: a criatura do Hotel de Santo Berço, que bate na porta com a forma de
// uma criança procurando a mãe. Cânone (wiki "O Carente"): Sangue com Morte, ~3 m, ágil, salta longe; Garras de Sangue, o
// Ferrão da boca e a Sugada Mortal, o Tentáculo e a Rasteira, Braços Demais, a Forma Infantil, o abraço de "Você é Minha
// Mamãe?" que só Energia solta, e a Regeneração abaixo de metade da vida. A luta de chefe: pve/hotelCarente.js.
// PROPOSTA: os botões, os nomes dos golpes comuns, a Carência como velocidade, o especial, o despertar e todos os números.
// Modelo: tools/blender/char_carente.py e char_carente_menino.py (a MESMA escultura do chefe).
const BLOOD = 0xa01a1a;
const RED = 0xe02a22;
const cut = (o) => ({ sound: 'swing', hitSound: 'clawHit', element: 'sangue', trail: { color: BLOOD }, ...o });

export default {
  id: 'carente',
  name: 'O CARENTE',
  model: 'carente',
  color: '#b0241e',
  origin: 'Outro Lado',
  element: 'sangue',
  energyColor: BLOOD,
  info: {
    weapon: 'Oito braços, a cauda de tentáculo e o ferrão da boca',
    style: 'Grande e rápido: corre atrás de quem foge, abraça como criança e cresce por cima; ferido, a carne se fecha sozinha',
    identity: 'A coisa que bate de noite nas portas do Hotel de Santo Berço',
    tagline: 'Mamãe?',
  },
  stats: { moveSpeed: 7.6, attackSpeed: 1.0, size: 1.15 },
  anims: { idle: 'idle_carente', run: 'run_carente', charge: 'db_charge', victory: 'vic_carente', block: 'db_block' },
  portrait: { anim: 'idle_carente', turn: 0.35, fit: true, close: 0.62 },
  chargeFx: { style: 'aura', color: BLOOD, smoke: 0x3a1214 },
  hpBar: { style: 'flesh' },
  dodge: { style: 'default', distance: 5.2 },

  melee: {
    name: 'Garras de Sangue',
    strikes: [
      cut({ name: 'Garra', anim: 'db_claw_r', dur: 0.29, active: [0.1, 0.18], damage: 23, range: 2.3, arc: 120, knockback: 0.6, lunge: 1.1, mood: { garra: 1 } }),
      cut({ name: 'Garra de volta', anim: 'db_claw_l', dur: 0.29, active: [0.1, 0.18], damage: 23, range: 2.3, arc: 120, knockback: 0.6, lunge: 1.1, mood: { garra: 1, louva: 0.8 } }),
      cut({ name: 'Louva-a-deus', anim: 'db_claw_r', dur: 0.32, active: [0.11, 0.2], damage: 27, range: 2.4, arc: 100, knockback: 0.8, lunge: 1.2, mood: { louva: 1.5 } }),
      cut({ name: 'Foices cruzadas', anim: 'db_claw_l', dur: 0.34, active: [0.12, 0.22], damage: 30, range: 2.5, arc: 160, knockback: 1.0, lunge: 1.0, mood: { foice: 1.3 }, trail: { color: BLOOD, wide: true } }),
      cut({ name: 'Todas de uma vez', anim: 'db_rend', dur: 0.58, active: [0.24, 0.36], damage: 56, range: 2.5, arc: 130, lunge: 1.6, finisher: 'launch', hitstop: 0.1, guardCrush: 18, sound: 'slashFinal', impactScale: 1.7, mood: { foice: 1.4, garra: 1.4, louva: 1.4 }, trail: { color: RED, big: true } }),
    ],
    up: cut({ name: 'Foices para cima', anim: 'db_rend', dur: 0.46, active: [0.16, 0.28], damage: 35, range: 2.3, arc: 120, lunge: 0.9, finisher: 'launchHigh', launcher: true, mood: { foice: -0.8, garra: -0.6 }, trail: { color: BLOOD, tilt: -1.3 } }),
    down: cut({ name: 'Cravar no chão', anim: 'db_rend', dur: 0.52, active: [0.22, 0.32], damage: 39, range: 2.2, arc: 130, lunge: 1, finisher: 'knockdown', otg: true, groundFx: 'dust', groundScale: 0.7, mood: { foice: 1.6 } }),
    forward: cut({ name: 'Correria', anim: 'dash_slash', dur: 0.42, active: [0.14, 0.27], damage: 31, range: 2.3, arc: 110, knockback: 2.0, motion: [{ t: [0, 0.24], fwd: 6.4, stopClose: true }], mood: { garra: 1.3, tenta: 1 } }),
    back: cut({ name: 'Encolhe e fere', anim: 'db_claw_r', dur: 0.48, active: [0.24, 0.34], damage: 28, range: 2.5, arc: 120, knockback: 1.8, iframes: [0, 0.18], motion: [{ t: [0, 0.18], back: 2.8 }], mood: { foice: 1 } }),
    side: cut({ name: 'Cauda de lado', anim: 'slash_h', dur: 0.42, active: [0.14, 0.26], damage: 29, range: 2.6, arc: 200, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.8 }], mood: { cauda: 1.4 }, trail: { color: BLOOD, wide: true } }),
    air: cut({ name: 'Cair em cima', anim: 'slash_v', dur: 0.45, active: [0.16, 0.3], damage: 34, range: 2.3, arc: 120, knockback: 3, slam: 15, vertical: 2.4, mood: { foice: 1.5, garra: 1 } }),
  },

  // □ o TENTÁCULO (cânone: chicoteia de longe)
  ranged: {
    name: 'Tentáculo',
    description: 'A cauda estala por cima do corpo e chicoteia longe, empurrando quem estiver na frente.',
    type: 'projectile', anim: 'db_claw_r', origin: 'back', chain: true, rope: true, ropeColor: 0x8a1a1a, ropeThick: 0.09,
    windup: 0.34, recovery: 0.36, count: 1, interval: 0, damage: 33, range: 10, speed: 30, radius: 0.5, spread: 0, homing: 1.1,
    knockback: 3.2, hitstun: 0.32, cooldown: 3.0, energyCost: 6, visual: 'none', color: BLOOD, element: 'sangue', sound: 'whip', hitSound: 'clawHit',
    mood: { cauda: 1.8, tenta: 1 },
  },

  abilities: [
    {
      id: 'ferraoSugada', name: 'Ferrão e Sugada Mortal', input: 'carga+physical', type: 'ferraoCarente', ritual: false,
      description: 'A boca se abre e ele atravessa até 7 m com o ferrão na frente. Se crava, suga: cura 45% do dano e deixa a presa ENJOADA (bate 12% mais fraco) por 5 s. Se erra, o ferrão prende no chão e ele fica aberto.',
      energyCost: 24, cooldown: 11, windup: 0.4, distance: 7.2, speed: 24, range: 1.2, damage: 64, stun: 0.6, drain: 0.45, weak: { mult: 0.88, duration: 5 }, whiff: 0.75, color: BLOOD,
    },
    {
      id: 'rasteiraTentaculo', name: 'Rasteira de Tentáculo', input: 'carga+ranged', type: 'rasteiraCarente', ritual: false,
      description: 'A cauda varre o chão em volta até 4,5 m e derruba. Quem pula passa por cima.',
      energyCost: 18, cooldown: 9, windup: 0.4, spread: 0.3, recovery: 0.32, radius: 4.5, damage: 48, color: BLOOD,
    },
    {
      id: 'bracosDemais', name: 'Braços Demais', input: 'carga+dodge', type: 'bracosDemais', ritual: false,
      description: 'Todos os braços de uma vez, em todas as direções: quatro golpes em volta dele, e o último joga longe. Aguenta dois golpes na preparação; depois fica ofegante.',
      energyCost: 26, cooldown: 13, windup: 0.46, hits: 4, gap: 0.17, recovery: 0.5, radius: 2.9, damage: 17, finalDamage: 36, armor: 60, color: BLOOD,
    },
    {
      id: 'formaInfantil', name: 'Forma Infantil', input: 'block+jump', type: 'formaInfantil', ritual: false,
      description: 'Encolhe até virar criança e foge por baixo dos golpes na direção do analógico. Ao crescer de novo, estoura e fere quem estiver a até 2,8 m.',
      energyCost: 20, cooldown: 12, iframes: 0.35, time: 0.75, grow: 0.28, speed: 10.5, radius: 2.8, damage: 44, color: RED,
    },
    {
      id: 'minhaMamae', name: 'Você é Minha Mamãe?', input: 'block+carga', type: 'minhaMamae', ritual: false,
      description: 'Vira criança, corre e abraça: a presa não se mexe. Apertar botões solta antes, e quem é de Energia se solta na metade do tempo. Se ninguém o solta, ele cresce no abraço e suga. Bater nele durante a corrida interrompe.',
      energyCost: 28, cooldown: 16, shrink: 0.3, time: 1.7, speed: 9, range: 0.75, hold: 1.7, struggle: 0.13, cpuMash: 4, energia: 2, damage: 68, drain: 0.4, weak: { mult: 0.88, duration: 4 }, whiff: 0.6, color: RED,
    },
  ],

  // a criança some no abraço e o que sobra é grande demais (combat/specials/carenteSpecial.js)
  special: { name: 'Não Vai Embora', banner: 'Mamãe... não vai embora.', type: 'naoVaiEmbora', energyCost: 50, cooldown: 14, color: BLOOD, sound: 'specialStart' },

  awakening: {
    name: 'Carência Sem Fim', banner: 'MAMÃE.', type: 'awakenMode', anim: 'taunt_roar', // PROPOSTA
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, takenMult: 0.92, speedMult: 1.1, heal: 0.1, aura: 'flame', color: RED,
  },

  passives: [
    { type: 'carneFecha', name: 'Regeneração', below: 0.5, delay: 2.6, energia: 9, perSecond: 6 },
    { type: 'carencia', name: 'Carência', min: 5.5, speed: 1.18, linger: 0.5 },
    { type: 'thickSkin', knockback: 0.75, chip: 0.8, guard: 0.85 },
    { type: 'elementalAffinity', element: 'sangue', mult: 1.05, resist: 0.9 },
  ],
};
