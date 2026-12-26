// MARIANA LARONA (id: mariana) — Ordo Realitas, a EQUIPE KELVIN (pedido do dono, 2026-12-24: "faltou a mariana"). Wiki "Mariana
// Larona" / O Segredo na Floresta e a HQ: 27 anos, 1,80 m, personal trainer, a força da equipe do Miguel e do Kenan. Arsenal:
// a FACA de sobrevivência, as DUAS PISTOLAS (HQ) e a LANÇA comprida que leva nas costas. Fria e profissional com
// estranhos, brincalhona com os dois. PROPOSTA: o elemento, os nomes dos golpes, a mecânica da lança e todos os números.
// Modelo: public/models/mariana.glb (tools/blender/char_mariana.py); armas em models/florestaProps.js.
const GREEN = 0x7fae8a;
const STEEL = 0xc4c8d0;
const SPEAR = { sound: 'swing', hitSound: 'bladeHit' };
const CUT = { sound: 'blade', hitSound: 'bladeHit' };
const BLOW = { sound: 'swing', hitSound: 'heavyPunch' };

export default {
  id: 'mariana',
  name: 'MARIANA LARONA',
  model: 'mariana',
  color: '#7fae8a',
  origin: 'Ordo Realitas',
  element: 'sangue', // PROPOSTA (sem afinidade no cânone): o corpo como ferramenta
  energyColor: GREEN,
  info: {
    weapon: 'Uma lança comprida, uma faca de sobrevivência e duas pistolas',
    style: 'Segura todo mundo na ponta da lança; quando arremessa, luta na faca até buscar a lança de volta',
    identity: 'A personal trainer e a força da Equipe Kelvin, antes de Santo Berço',
    tagline: 'Postura. Respira. Agora tenta de novo.',
  },
  stats: { moveSpeed: 8.0, attackSpeed: 1.03 },
  portrait: { anim: 'vic_mariana' }, // na guarda a ponta da lança cobria a boca
  anims: { idle: 'idle_spear', run: 'run', charge: 'charge', victory: 'vic_mariana', block: 'block_spear' },
  chargeFx: { style: 'default', color: GREEN },
  dodge: { style: 'default', distance: 5.0 },

  melee: {
    name: 'Lança',
    strikes: [
      { name: 'Estocada', anim: 'spear_thrust', dur: 0.32, active: [0.13, 0.21], damage: 24, range: 2.8, arc: 40, knockback: 0.9, lunge: 0.8, ...SPEAR },
      { name: 'Haste na costela', anim: 'spear_sweep', dur: 0.38, active: [0.14, 0.23], damage: 25, range: 2.6, arc: 150, knockback: 1.0, lunge: 0.7, ...BLOW, trail: { color: STEEL, wide: true } },
      { name: 'Joelhada', anim: 'knee', dur: 0.34, active: [0.12, 0.2], damage: 28, range: 1.8, arc: 90, knockback: 0.9, lunge: 1.1, ...BLOW },
      { name: 'Por cima da guarda', anim: 'spear_over', dur: 0.4, active: [0.2, 0.28], damage: 28, range: 2.9, arc: 40, knockback: 1.2, lunge: 0.9, ...SPEAR },
      { name: 'Falha Muscular', anim: 'spear_lunge', dur: 0.62, active: [0.3, 0.44], damage: 56, range: 3.2, arc: 40, lunge: 1.6, finisher: 'launch', hitstop: 0.12, guardCrush: 20, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.7, trail: { color: GREEN, big: true } },
    ],
    up: { name: 'Levantamento', anim: 'spear_low', dur: 0.46, active: [0.22, 0.32], damage: 36, range: 2.6, arc: 100, lunge: 0.7, finisher: 'launchHigh', launcher: true, ...SPEAR, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Agachamento', anim: 'stomp', dur: 0.5, active: [0.2, 0.3], damage: 40, range: 1.9, arc: 130, lunge: 0.7, finisher: 'knockdown', otg: true, sound: 'kick', hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.6 },
    forward: { name: 'Avanço de lança', anim: 'spear_lunge', dur: 0.48, active: [0.2, 0.31], damage: 34, range: 3.0, arc: 45, knockback: 2.6, motion: [{ t: [0, 0.24], fwd: 4.6, stopClose: true }], ...SPEAR },
    back: { name: 'Mantém distância', anim: 'spear_thrust', dur: 0.54, active: [0.3, 0.4], damage: 30, range: 3.0, arc: 40, knockback: 2.4, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.8 }], ...SPEAR },
    side: { name: 'Giro da haste', anim: 'spear_sweep', dur: 0.48, active: [0.15, 0.3], damage: 30, range: 2.8, arc: 280, knockback: 1.7, motion: [{ t: [0, 0.24], side: 2.4 }], ...BLOW, trail: { color: STEEL, wide: true } },
    air: { name: 'Lança do alto', anim: 'spear_air', dur: 0.46, active: [0.2, 0.34], damage: 34, range: 2.6, arc: 80, knockback: 3, slam: 16, vertical: 2.4, ...SPEAR },
  },

  // sem a lança na mão (combat/florestaPowers.js → semLanca): a faca de sobrevivência, mais rápida e mais curta
  faca: {
    name: 'Faca de Sobrevivência',
    strikes: [
      { name: 'Corte de faca', anim: 'knife_1', dur: 0.24, active: [0.08, 0.14], damage: 21, range: 1.75, arc: 115, knockback: 0.6, lunge: 1.3, ...CUT, trail: { color: STEEL } },
      { name: 'Volta da faca', anim: 'knife_2', dur: 0.24, active: [0.08, 0.14], damage: 21, range: 1.75, arc: 115, knockback: 0.6, lunge: 1.2, ...CUT, trail: { color: STEEL, flip: true } },
      { name: 'Cotovelada', anim: 'hook_l', dur: 0.3, active: [0.1, 0.18], damage: 25, range: 1.7, arc: 110, knockback: 0.8, lunge: 1.1, ...BLOW },
      { name: 'Facada baixa', anim: 'knife_3', dur: 0.28, active: [0.09, 0.17], damage: 26, range: 1.8, arc: 80, knockback: 0.8, lunge: 1.2, ...CUT, trail: { color: STEEL } },
      { name: 'Última repetição', anim: 'knife_final', dur: 0.54, active: [0.22, 0.33], damage: 52, range: 2.0, arc: 110, lunge: 1.7, finisher: 'launch', hitstop: 0.1, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.5, trail: { color: GREEN, big: true } },
    ],
    up: { name: 'Corte de baixo', anim: 'slash_up', dur: 0.4, active: [0.14, 0.25], damage: 33, range: 1.85, arc: 110, lunge: 0.9, finisher: 'launchHigh', launcher: true, ...CUT, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Rasteira', anim: 'kick_low', dur: 0.42, active: [0.15, 0.25], damage: 34, range: 1.9, arc: 120, lunge: 0.9, finisher: 'knockdown', otg: true, sound: 'kick', hitSound: 'kick' },
    forward: { name: 'Arrancada', anim: 'dash_slash', dur: 0.4, active: [0.13, 0.24], damage: 31, range: 2.0, arc: 105, knockback: 1.8, motion: [{ t: [0, 0.24], fwd: 5.8, stopClose: true }], ...CUT, trail: { color: STEEL } },
    back: { name: 'Chute de saída', anim: 'kick_front', dur: 0.46, active: [0.19, 0.29], damage: 29, range: 2.1, arc: 80, knockback: 2.8, iframes: [0, 0.18], motion: [{ t: [0, 0.18], back: 2.5 }], sound: 'kick', hitSound: 'kick' },
    side: { name: 'Corte de passagem', anim: 'slash_d', dur: 0.38, active: [0.12, 0.22], damage: 27, range: 1.9, arc: 160, knockback: 1.3, motion: [{ t: [0, 0.22], side: 2.8 }], ...CUT, trail: { color: STEEL, wide: true } },
    air: { name: 'Facada do alto', anim: 'air_slash', dur: 0.42, active: [0.15, 0.3], damage: 32, range: 1.95, arc: 105, knockback: 3, slam: 15, vertical: 2.2, ...CUT, trail: { color: STEEL, tilt: 1.3 } },
  },

  ranged: {
    name: 'Duas Pistolas',
    description: 'Joga a lança nas costas, saca as duas pistolas e dá quatro tiros alternados.',
    type: 'projectile', anim: 'espia_duas', showProp: 'gunR+gunL+spearBack', hideProp: 'spear', origin: 'chest', maos: ['gunR', 'gunL'],
    windup: 0.22, recovery: 0.26, count: 4, interval: 0.1, damage: 10, range: 26, speed: 92, radius: 0.24, spread: 0.035,
    knockback: 0.6, hitstun: 0.24, cooldown: 2.2, energyCost: 0, visual: 'bullet', color: 0xffe08a, sound: 'rifleShot', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ LANÇA CRAVADA: combat/florestaPowers.js
      id: 'lancaCravada', name: 'Lança Cravada', input: 'carga+ranged', type: 'lancaCravada', ritual: false, recast: true,
      description: 'Arremessa a lança: ela atravessa a guarda e fica fincada no chão. Sem a lança, Mariana luta na faca. Passe por cima dela, ou repita o comando para correr até ela, dando um encontrão em quem estiver no caminho.',
      energyCost: 18, cooldown: 7, windup: 0.32, recovery: 0.26, speed: 36, range: 16, damage: 48, knockback: 2.4, guardCrush: 40, bleed: { dps: 6, duration: 3 },
      life: 9, fetchDamage: 30, color: STEEL, ai: { when: 'any' },
    },
    {
      // △ + ○: o corpo inteiro atrás da ponta
      id: 'cargaMaxima', name: 'Carga Máxima', input: 'carga+physical', type: 'heavyBlow',
      description: 'Põe o corpo inteiro atrás do golpe: aguenta um golpe na preparação, quebra a defesa e derruba. Errar deixa ela aberta.',
      energyCost: 24, cooldown: 11, anim: 'arn_lunge', duration: 0.98, armorFrom: 0.2, impact: 0.56, step: 5, range: 2.9, arc: 50, damage: 74, knockback: 4, guardCrush: 55, whiffRecovery: 0.45,
      color: GREEN, ai: { when: 'opening', max: 3 },
    },
    {
      // △ + L2: a preparação física
      id: 'corpoTreinado', name: 'Corpo Treinado', input: 'carga+dodge', type: 'selfBuff', buffType: 'corpoTreinado', label: 'CORPO TREINADO', ritual: false,
      description: 'Solta os ombros e acerta a respiração: as esquivas voltam e, por 7 s, corre mais e ataca mais rápido.',
      energyCost: 18, cooldown: 16, duration: 7, speedMult: 1.14, atkSpeed: 1.12, refillDodges: true, color: GREEN, ai: { when: 'any' },
    },
    {
      // R2 + ×: corrige a postura de quem ataca
      id: 'corrigePostura', name: 'Corrige a Postura', input: 'block+jump', type: 'arenaCounterStance',
      description: 'Espera firme: um golpe físico ou habilidade que chegar de frente é segurado, e ela devolve com a joelhada e o arremesso. Não segura projéteis nem especiais.',
      window: [0.06, 0.72], recovery: 0.4, reach: 2.8, energyCost: 16, cooldown: 9, damage: 46, range: 2.8, color: GREEN, label: 'POSTURA!',
      riposte: { windup: 0.06, range: 2.8, lunge: 4.5, hold: 0.5, blows: 1, blowAnims: ['knee'], blowDamage: 20, final: 'throw', finalDamage: 28, label: 'POSTURA CORRIGIDA!', color: GREEN },
    },
    {
      // R2 + △: fria e profissional (cânone): lê o corpo do outro
      id: 'avaliacaoFisica', name: 'Avaliação Física', input: 'block+carga', type: 'analyze', ritual: false, label: 'JOELHO RUIM',
      description: 'Repara onde o corpo do adversário falha: por 7 s ele recebe 20% a mais de dano dos golpes físicos.',
      energyCost: 16, cooldown: 15, range: 12, duration: 7, takenMult: 1.2, takenKinds: ['melee'], color: GREEN, ai: { when: 'any' },
    },
  ],

  special: {
    name: 'Última Série', banner: 'Três repetições. Sem roubar.', type: 'ultimaSerie', // specials/florestaSpecials.js
    energyCost: 50, cooldown: 14, color: GREEN, sound: 'specialStart',
  },

  awakening: {
    name: 'Equipe Kelvin', banner: 'Kenan na bomba, Miguel na porta. Eu vou na frente.', type: 'awakenMode', // PROPOSTA
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, takenMult: 0.92, speedMult: 1.09, heal: 0.08, aura: 'flame', color: GREEN,
  },

  passives: [
    { type: 'resistant', name: 'Condicionamento', mult: 0.94, kinds: ['melee'] },
    { type: 'revenge', name: 'Mais Uma', label: 'MAIS UMA!', below: 0.28, mult: 1.13, duration: 7, energy: 25 }, // PROPOSTA: a última repetição é a que conta
  ],
};
