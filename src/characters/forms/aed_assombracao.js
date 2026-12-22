// AED — A ASSOMBRAÇÃO DE AED (A Vigília). A Transformação do trio "Aed · Cathal · Tadg" (Barra cheia + vida baixa,
// segurando △ — só com o AED na frente) e também uma SKIN na seleção (RB/LB no cartão dos três).
// Cânone (wiki "Aed", galeria "Assombrado"): morto no ep. 3 enquanto se escondia com a Maedb na casa dela, voltou como
// ASSOMBRAÇÃO e tentou matá-la logo em seguida. A arte mostra o rapaz em AZUL-CLARO translúcido, CURVADO e FLUTUANDO, o
// rosto deformado, as mãos em GARRA, o manto rasgado e os cabelos e o corpo se desfazendo em CHAMAS FRIAS; sem o arco.
// Kit (PROPOSTA): as garras frias no lugar do arco, a flecha fria de espírito, o grito do Samhain, o passo da Assombração
// e o chamado na porta ("Maedb... abre a porta..."); sem troca — o Cathal e o Tadg não vêm mais.
import base from '../aed.js';

const GHOST = 0x9ad8ff;
const MIST = 0x8aa8d8;

export default {
  ...base,
  id: 'aed_assombracao',
  form: true,
  baseId: 'aed',
  name: 'AED — A ASSOMBRAÇÃO',
  cardName: undefined,
  model: 'aed_assombracao',
  energyColor: GHOST,
  info: {
    ...base.info,
    weapon: 'As garras frias e as flechas de espírito',
    style: 'A Assombração do Samhain: flutua curvado, rasga de perto com as garras frias e some na névoa para surgir do lado',
    identity: 'A Assombração de Aed (até o fim do round)',
    tagline: 'Maedb... abre a porta...',
  },
  stats: { ...base.stats, maxHealth: 1600, moveSpeed: 8.4 }, // cabe a vida extra da transformação
  anims: { ...base.anims, idle: 'idle_fist', block: 'block' },
  chargeFx: { style: 'aura', color: GHOST, smoke: 0x1a2a3a },
  melee: {
    name: 'Garras Frias',
    strikes: [
      { name: 'Garra', anim: 'slash_h', dur: 0.28, active: [0.09, 0.17], damage: 26, range: 1.9, arc: 120, knockback: 0.8, lunge: 1.1, sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST } },
      { name: 'Garra de Volta', anim: 'slash_h_back', dur: 0.28, active: [0.09, 0.17], damage: 26, range: 1.9, arc: 120, knockback: 0.9, lunge: 1.0, sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST, flip: true } },
      { name: 'Rasgo', anim: 'slash_v', dur: 0.36, active: [0.14, 0.23], damage: 32, range: 1.9, arc: 80, knockback: 1.6, lunge: 1.1, sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST, roll: 1.5 } },
      { name: 'A Porta Arrombada', anim: 'slash_finisher', dur: 0.56, active: [0.24, 0.36], damage: 56, range: 2.1, arc: 110, lunge: 1.6, finisher: 'launch', hitstop: 0.11, sound: 'slashFinal', hitSound: 'bladeHit', element: 'morte', impactScale: 1.5, trail: { color: GHOST, big: true } },
    ],
    up: { name: 'Garra para Cima', anim: 'slash_up', dur: 0.42, active: [0.15, 0.27], damage: 34, range: 1.9, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST, tilt: -1.3 } },
    down: { name: 'Garra no Chão', anim: 'knife_final', dur: 0.44, active: [0.15, 0.26], damage: 38, range: 1.9, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST, roll: 1.4 } },
    forward: { name: 'Flutua e Rasga', anim: 'thrust', dur: 0.44, active: [0.14, 0.26], damage: 34, range: 2.2, arc: 80, knockback: 2.4, motion: [{ t: [0, 0.24], fwd: 5.6, stopClose: true }], sound: 'swing', hitSound: 'bladeHit', element: 'morte' },
    back: { name: 'Recua na Névoa', anim: 'slash_v', dur: 0.5, active: [0.26, 0.36], damage: 32, range: 1.9, arc: 80, knockback: 2.0, iframes: [0, 0.24], motion: [{ t: [0, 0.2], back: 2.8 }], sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST, roll: 1.5 } },
    side: { name: 'Garra de Passagem', anim: 'slash_h', dur: 0.4, active: [0.12, 0.22], damage: 28, range: 1.9, arc: 160, knockback: 1.5, motion: [{ t: [0, 0.24], side: 2.4 }], sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST, wide: true } },
    air: { name: 'Garra do Alto', anim: 'air_slash', dur: 0.42, active: [0.16, 0.3], damage: 32, range: 1.9, arc: 100, knockback: 3, slam: 14, vertical: 2.2, sound: 'swing', hitSound: 'bladeHit', element: 'morte', trail: { color: GHOST, tilt: 1.3 } },
  },
  ranged: { ...base.ranged, name: 'Flecha Fria', visual: 'arrow', color: GHOST, damage: 23, element: 'morte', hold: { ...base.ranged.hold, color: GHOST } },
  abilities: [
    {
      // △ + □ GRITO DO SAMHAIN (PROPOSTA): quem está na frente fica atordoado
      id: 'gritoAed',
      name: 'Grito do Samhain',
      input: 'carga+ranged',
      type: 'fearGaze',
      description: 'O grito frio da Assombração: quem está na frente leva dano e fica ATORDOADO. Quem estiver defendendo tampa os ouvidos e leva menos.',
      energyCost: 24,
      cooldown: 13,
      windup: 0.45,
      recovery: 0.55,
      range: 3.4,
      arc: 100,
      damage: 30,
      stun: 1.0,
      earsCover: 0.4,
      hitLabel: 'GRITO DO SAMHAIN',
      anim: 'concentrate',
      sound: 'scream',
      shout: 'MAEEEDB...',
      element: 'morte',
      color: GHOST,
      ai: { when: 'close' },
    },
    {
      // △ + ○ MÃOS FRIAS (PROPOSTA): a garra no peito — o frio da morte faz o alvo definhar
      id: 'maosFrias',
      name: 'Mãos Frias',
      input: 'carga+physical',
      type: 'deathTouch',
      description: 'Encosta a garra fria no peito do adversário: dano e o alvo definha por um tempo, mais lento e mais fraco.',
      energyCost: 22,
      cooldown: 12,
      range: 2.0,
      damage: 36,
      dps: 7,
      duration: 4,
      weaken: 0.88,
      color: GHOST,
      shout: 'Abre a porta...',
      ai: { when: 'close' },
    },
    { ...base.abilities.find((a) => a.id === 'salvaReal'), name: 'Salva Fria', projectile: { ...base.abilities.find((a) => a.id === 'salvaReal').projectile, color: GHOST, element: 'morte' }, input: 'block+carga' },
    {
      // R2 + × PASSO DA ASSOMBRAÇÃO (PROPOSTA): some na névoa azul e reaparece do lado já com a garra
      id: 'passoAed',
      name: 'Passo da Assombração',
      input: 'block+jump',
      type: 'blink',
      description: 'Some na névoa azul do Samhain e reaparece: na direção do analógico ou, sem direção, do lado do adversário já com a garra.',
      energyCost: 18,
      cooldown: 8,
      distance: 8,
      flankDistance: 1.8,
      vanishTime: 0.25,
      color: MIST,
      residue: 'mist',
      strike: { range: 2.1, damage: 32, anim: 'slash_h' },
    },
  ],
  // A PORTA DA MAEDB (PROPOSTA): sozinho agora — as garras no lugar dos três, e o arrombo da porta no fim
  special: {
    ...base.special,
    name: 'A Porta da Maedb',
    banner: 'Maedb... abre a porta...',
    color: GHOST,
    prepare: { anim: 'concentrate', time: 0.3 },
    type: 'cinematicCombo', // sozinho: as garras, sem os outros dois
    note: undefined,
    dash: { speed: 24, maxTime: 0.5, contact: 1.9 },
    standOff: 1.4,
    hits: [
      { t: 0.2, anim: 'slash_h', dur: 0.34, share: 0.12, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 0.6, anim: 'slash_h_back', dur: 0.36, share: 0.16, fx: { kind: 'slash' }, sound: 'bladeHit', victimAnim: 'stagger', push: 0.08 },
      { t: 1.0, anim: 'slash_v', dur: 0.32, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 1.32, anim: 'slash_up', dur: 0.32, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 1.85, anim: 'slash_finisher', dur: 0.5, share: 0.44, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'ABRE A PORTA!' },
    ],
    bannerAt: 0.15,
    length: 2.6,
  },
  awakening: null,
  passives: [{ type: 'resistant', mult: 0.92, kinds: ['melee'] }], // o corpo de espírito (PROPOSTA)
};
