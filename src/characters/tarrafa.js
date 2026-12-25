// TARRAFA (id: tarrafa) — Transtornados (Hexatombe). Wiki "Tarrafa": magro, sem camisa, descalço, o cabelo raspado dos lados com a
// franja comprida; o arame farpado dourado pelo corpo e a rede cravada na barriga; o ARPÃO DO PESCADOR e a faca curva. O melhor
// amigo do Mosto. PROPOSTA: o elemento, os golpes, a Tarrafada, a cena do especial e todos os números.
// Modelo: public/models/tarrafa.glb (tools/blender/char_tarrafa.py); armas em models/transtornadosProps.js.
const ROPE = 0xcdbb94;
const BLOOD = 0xb0141a;
const STEEL = 0xaab0b8;
const SPEAR = { sound: 'blade', hitSound: 'bladeHit' };
const BLOW = { sound: 'swing', hitSound: 'heavyPunch' };

export default {
  id: 'tarrafa',
  name: 'TARRAFA',
  model: 'tarrafa',
  color: '#5f6a48',
  origin: 'Transtornados',
  element: 'sangue', // PROPOSTA: o elemento da equipe
  energyColor: ROPE,
  info: {
    weapon: 'O Arpão do Pescador, a rede e a faca curva',
    style: 'Pescador: mantém a presa na ponta do arpão, joga a rede, fisga quem foge e fica mais forte quanto mais o arame corta',
    identity: 'O pescador dos Transtornados, o melhor amigo do Mosto',
    tagline: 'Fica quieto que machuca menos.',
  },
  stats: { moveSpeed: 8.0, attackSpeed: 1.02 },
  portrait: { anim: 'vic_tarrafa' },
  anims: { idle: 'idle_spear', run: 'run', charge: 'charge', victory: 'vic_tarrafa', block: 'block_spear' },
  chargeFx: { style: 'default', color: BLOOD },
  dodge: { style: 'default', distance: 5.0 },

  melee: {
    name: 'Arpão do Pescador',
    strikes: [
      { name: 'Cutucada', anim: 'spear_thrust', dur: 0.32, active: [0.13, 0.21], damage: 24, range: 2.7, arc: 40, knockback: 0.8, lunge: 0.8, ...SPEAR },
      { name: 'Cabo na orelha', anim: 'spear_sweep', dur: 0.38, active: [0.14, 0.23], damage: 25, range: 2.5, arc: 150, knockback: 0.9, lunge: 0.7, ...BLOW, trail: { color: STEEL, wide: true } },
      { name: 'Faca de limpar peixe', anim: 'slash_h_L', dur: 0.3, active: [0.1, 0.18], damage: 26, range: 1.8, arc: 110, knockback: 0.7, lunge: 1.2, ...SPEAR, trail: { color: BLOOD } },
      { name: 'Por cima da água', anim: 'spear_over', dur: 0.4, active: [0.2, 0.28], damage: 28, range: 2.8, arc: 40, knockback: 1.1, lunge: 0.9, ...SPEAR },
      { name: 'Fisgou', anim: 'spear_lunge', dur: 0.62, active: [0.3, 0.44], damage: 55, range: 3.1, arc: 40, lunge: 1.6, finisher: 'launch', hitstop: 0.12, guardCrush: 18, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.7, trail: { color: BLOOD, big: true } },
    ],
    up: { name: 'Tira da água', anim: 'spear_low', dur: 0.46, active: [0.22, 0.32], damage: 36, range: 2.5, arc: 100, lunge: 0.7, finisher: 'launchHigh', launcher: true, ...SPEAR, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Prega no barco', anim: 'spear_over', dur: 0.52, active: [0.24, 0.34], damage: 41, range: 2.5, arc: 80, lunge: 0.8, finisher: 'knockdown', otg: true, ...SPEAR, groundFx: 'dust', groundScale: 0.5 },
    forward: { name: 'Contra a maré', anim: 'spear_lunge', dur: 0.48, active: [0.2, 0.31], damage: 33, range: 2.9, arc: 45, knockback: 2.4, motion: [{ t: [0, 0.24], fwd: 4.8, stopClose: true }], ...SPEAR },
    back: { name: 'Dá linha', anim: 'spear_thrust', dur: 0.54, active: [0.3, 0.4], damage: 29, range: 2.9, arc: 40, knockback: 2.2, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.8 }], ...SPEAR },
    side: { name: 'Vira o remo', anim: 'spear_sweep', dur: 0.48, active: [0.15, 0.3], damage: 29, range: 2.7, arc: 270, knockback: 1.6, motion: [{ t: [0, 0.24], side: 2.4 }], ...BLOW, trail: { color: STEEL, wide: true } },
    air: { name: 'Mergulho', anim: 'spear_air', dur: 0.46, active: [0.2, 0.34], damage: 34, range: 2.5, arc: 80, knockback: 3, slam: 16, vertical: 2.4, ...SPEAR },
  },

  ranged: {
    name: 'Arremesso do Arpão',
    description: 'Arremessa o arpão numa linha reta: acerta longe, faz sangrar e volta puxado pela corda.',
    type: 'projectile', anim: 'spear_throw', hideProp: 'spear', origin: 'chest',
    windup: 0.3, recovery: 0.34, count: 1, interval: 0, damage: 33, range: 24, speed: 46, radius: 0.32, spread: 0, onHit: { bleed: { dps: 3, duration: 2.5 } },
    knockback: 1.4, hitstun: 0.34, cooldown: 2.5, energyCost: 0, visual: 'arpao', color: STEEL, sound: 'knifeThrow', hitSound: 'bladeHit',
  },

  abilities: [
    {
      // △ + □ a TARRAFADA (o nome dele é o da rede redonda de arremesso)
      id: 'tarrafada', name: 'Tarrafada', input: 'carga+ranged', type: 'throwProjectile', anim: 'throw_l', hand: 'L', hideProp: 'knife',
      description: 'Gira e joga a rede aberta: quem é pego fica enrolado, sem poder se mexer, por quase um segundo.',
      windup: 0.3, recovery: 0.32, sound: 'whip', energyCost: 22, cooldown: 12, color: ROPE,
      projectile: { damage: 18, range: 13, speed: 21, radius: 0.72, knockback: 0, hitstun: 0.3, visual: 'rede', color: ROPE, hitSound: 'whip', kind: 'ability', onHit: { stun: 0.95, label: 'PRESO NA REDE!' } }, ai: { when: 'far', min: 2.5 },
    },
    {
      id: 'fisgada', name: 'Fisgada', input: 'carga+physical', type: 'tongueLash', rope: true, ropeThick: 0.03, anim: 'chain_pull', label: 'FISGADO!',
      description: 'O arpão voa preso na corda, fisga a presa e puxa até ele: faz sangrar. Errar deixa ele aberto.',
      energyCost: 22, cooldown: 10, windup: 0.34, pull: 0.4, recovery: 0.48, stun: 0.35, range: 7.5, damage: 48, bleed: { dps: 5, duration: 2.5 }, color: ROPE,
    },
    {
      id: 'redemoinho', name: 'Redemoinho', input: 'block+jump', type: 'sweepStrike', ritual: false, anim: 'spear_sweep', startSound: 'swing', hitSound: 'heavyPunch',
      description: 'Gira o arpão em volta do corpo: três voltas que abrem espaço, a última joga longe.',
      energyCost: 20, cooldown: 10, windup: 0.12, hits: 3, interval: 0.18, recovery: 0.32, radius: 2.8, damage: 54, knockback: 3.4, launch: true, color: STEEL, ai: { when: 'close' },
    },
    {
      // R2 + △ (PROPOSTA; cânone: o arame farpado enrolado no corpo): aperta e a dor acorda ele
      id: 'apertaOArame', name: 'Aperta o Arame', input: 'block+carga', type: 'selfBuff', buffType: 'apertaArame', label: 'APERTA O ARAME', anim: 'breath', ritual: false,
      description: 'Puxa o arame farpado contra a própria pele: por 7 s os golpes físicos causam 18% a mais e fazem sangrar, e ele corre mais.',
      energyCost: 18, cooldown: 16, duration: 7, damageMult: 1.18, speedMult: 1.08, affects: ['melee'], meleeBleed: { dps: 3, duration: 2 }, redAura: BLOOD, color: BLOOD, ai: { when: 'any' },
    },
    {
      id: 'mareAlta', name: 'Maré Alta', input: 'carga+dodge', type: 'dashStrike',
      description: 'Corre com o arpão na frente: atravessa a distância, quebra a defesa e derruba.',
      energyCost: 18, cooldown: 9, anim: 'spear_lunge', windup: 0.16, distance: 7, speed: 24, recovery: 0.34, range: 2.7, damage: 42, knockback: 3.2, guardBreak: true, launch: true, hitSound: 'bladeHit', startSound: 'swing', color: STEEL,
      ai: { when: 'far', min: 3, max: 7.5 },
    },
  ],

  special: {
    name: 'O Que a Rede Trouxe', banner: 'Olha o que a rede trouxe.', type: 'oQueARedeTrouxe',
    energyCost: 50, cooldown: 14, color: ROPE, sound: 'specialStart',
  },
  awakening: {
    name: 'Sangue na Água', banner: 'Dói. Ótimo.', type: 'awakenMode', // PROPOSTA
    mult: 1.14, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, takenMult: 0.93, speedMult: 1.09, heal: 0.08, aura: 'flame', color: BLOOD,
  },
  passives: [
    { type: 'masochist', name: 'Acostumado com Farpa', ratio: 0.08 },
    { type: 'bleedingPrey', name: 'Cheiro de Sangue na Água', mult: 1.14 },
  ],
};
