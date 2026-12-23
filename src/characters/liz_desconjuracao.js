// ELIZABETH WEBBER em DESCONJURAÇÃO (id: liz_desconjuracao) — versão da Liz com KIT PRÓPRIO (dono, 2026-12-22). Wiki
// "Elizabeth Webber" / Desconjuração: 50 anos no corpo, depois dos 22 que o Deus da Morte levou. Saiu da Ordem para
// investigar a Desconjuração com o Guto; presa pelos Escriptas no Orfanato Santa Menefreda, com texto tatuado no rosto e no
// pescoço. Mais aberta, "procura mais ajudar e proteger os outros". Arsenal: GLOCK G17 com lanterna, FACA DE SOBREVIVÊNCIA,
// a FACA SANGUINÁRIA que o Joui passou para ela (nunca chegou a usar: no jogo, PROPOSTA) e o SINALIZADOR "E.W.".
// PROPOSTA: o elemento, os nomes dos golpes, o jeito de cada poder na luta e todos os números.
// Modelo: public/models/liz_desconjuracao.glb (tools/blender/char_liz_desconjuracao.py); armas em models/lizVersoesProps.js.
const COAT = 0xb98a5a; // o sobretudo
const STEEL = 0xb8bec2;
const FLARE = 0xff5a2a;
const BLOOD = 0xd0202c;
const CUT = { sound: 'blade', hitSound: 'bladeHit' };

export default {
  id: 'liz_desconjuracao',
  baseId: 'liz', // as ligações de equipe valem para qualquer Liz
  ownBalance: true,
  name: 'LIZ · DESCONJURAÇÃO',
  model: 'liz_desconjuracao',
  color: '#b98a5a',
  origin: 'Ordo Realitas',
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone)
  energyColor: COAT,
  info: {
    weapon: 'A Glock G17 com lanterna, a faca de sobrevivência, a Faca Sanguinária e o último cartucho do sinalizador E.W.',
    style: 'Segura o espaço: corta quem avança, atira colada e deixa o chão em chamas entre ela e o adversário',
    identity: 'A investigadora de cabelo branco que foi atrás da Desconjuração sozinha',
    tagline: 'Eu já perdi vinte e dois anos. Não vou perder mais um minuto com você.',
  },
  stats: { moveSpeed: 7.8, attackSpeed: 1.0 },
  anims: { idle: 'idle_knife', run: 'run', charge: 'charge', victory: 'vic_liz_desconjuracao', block: 'block' },
  chargeFx: { style: 'default', color: COAT },
  dodge: { style: 'default', distance: 4.8 },

  melee: {
    name: 'Faca de Sobrevivência',
    strikes: [
      { name: 'Corte seco', anim: 'slash_d', dur: 0.31, active: [0.1, 0.18], damage: 26, range: 1.8, arc: 110, knockback: 0.8, lunge: 1.0, ...CUT, trail: { color: STEEL, roll: 0.8 } },
      { name: 'Cotovelada', anim: 'sway_elbow', dur: 0.32, active: [0.11, 0.19], damage: 25, range: 1.6, arc: 100, knockback: 0.7, lunge: 1.0, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Corte de volta', anim: 'slash_h_back', dur: 0.31, active: [0.1, 0.18], damage: 27, range: 1.85, arc: 115, knockback: 0.9, lunge: 1.0, ...CUT, trail: { color: STEEL, flip: true } },
      { name: 'Estocada', anim: 'thrust', dur: 0.36, active: [0.13, 0.21], damage: 31, range: 2.05, arc: 55, knockback: 1.2, lunge: 1.3, ...CUT },
      { name: 'Um Ano por Corte', anim: 'slash_finisher', dur: 0.6, active: [0.26, 0.38], damage: 58, range: 2.15, arc: 120, lunge: 1.4, finisher: 'launch', hitstop: 0.11, guardCrush: 22, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.6, trail: { color: COAT, big: true } },
    ],
    up: { name: 'Lâmina para cima', anim: 'slash_up', dur: 0.44, active: [0.16, 0.27], damage: 36, range: 1.9, arc: 110, lunge: 0.8, finisher: 'launchHigh', launcher: true, ...CUT, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Faca no chão', anim: 'slash_v', dur: 0.5, active: [0.2, 0.3], damage: 39, range: 2.0, arc: 90, lunge: 1, finisher: 'knockdown', otg: true, ...CUT, groundFx: 'dust', groundScale: 0.4, trail: { color: STEEL, roll: 1.5 } },
    forward: { name: 'Fecha a distância', anim: 'dash_slash', dur: 0.43, active: [0.14, 0.26], damage: 32, range: 2.05, arc: 105, knockback: 2.2, motion: [{ t: [0, 0.24], fwd: 5.0, stopClose: true }], ...CUT, trail: { color: STEEL, tilt: 0.1 } },
    back: { name: 'Empurra e abre', anim: 'kick_front', dur: 0.48, active: [0.2, 0.3], damage: 29, range: 1.95, arc: 85, knockback: 3.2, iframes: [0, 0.18], motion: [{ t: [0, 0.18], back: 2.2 }], sound: 'swing', hitSound: 'kick' },
    side: { name: 'Corte de passagem', anim: 'slash_h', dur: 0.42, active: [0.13, 0.24], damage: 28, range: 1.95, arc: 160, knockback: 1.4, motion: [{ t: [0, 0.22], side: 2.4 }], ...CUT, trail: { color: STEEL, wide: true } },
    air: { name: 'Lâmina do alto', anim: 'air_slash', dur: 0.43, active: [0.15, 0.3], damage: 33, range: 2.0, arc: 105, knockback: 3, slam: 15, vertical: 2.2, ...CUT, trail: { color: STEEL, tilt: 1.3 } },
  },

  ranged: {
    name: 'Glock G17',
    description: 'Troca a faca pela Glock com a lanterna acesa e dá dois tiros secos.',
    type: 'projectile', anim: 'point', showProp: 'glock', hideProp: 'knife', origin: 'chest',
    windup: 0.22, recovery: 0.26, count: 2, interval: 0.16, damage: 20, range: 30, speed: 95, radius: 0.24, spread: 0.01,
    knockback: 1.0, hitstun: 0.3, cooldown: 2.1, energyCost: 0, visual: 'bullet', color: 0xffe08a, sound: 'rifleShot', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + ○ LUZ NA CARA (PROPOSTA pela arma do cânone: a lanterna embaixo do cano)
      id: 'luzNaCara', name: 'Luz na Cara', input: 'carga+physical', type: 'pointBlank',
      description: 'Encosta a Glock, acende a lanterna e atira: só funciona de perto e joga longe.',
      energyCost: 18, cooldown: 9, range: 2.4, windup: 0.15, recovery: 0.32, damage: 48, knockback: 3.4, hitstun: 0.6,
      anim: 'point', showProp: 'glock', hideProp: 'knife', color: 0xfff0c0, ai: { max: 3 },
    },
    {
      // △ + □ O ÚLTIMO SINALIZADOR (cânone: ela carregou o sinalizador até Desconjuração)
      id: 'ultimoSinalizador', name: 'Último Sinalizador', input: 'carga+ranged', type: 'throwProjectile',
      description: 'Atira o sinalizador para o alto: ele cai onde o adversário está e deixa o CHÃO em chamas por 4 s.',
      energyCost: 24, cooldown: 13, anim: 'point', showProp: 'flareGun', hideProp: 'knife', windup: 0.3, recovery: 0.34, sound: 'rifleShot',
      projectile: {
        name: 'Último Sinalizador', visual: 'flare', color: FLARE, speed: 16, range: 16, radius: 0.45, gravity: 18, damage: 0, lobTo: 'feet',
        explode: { radius: 1.9, damage: 34, knockback: 2.2, color: FLARE, fireZone: { radius: 1.7, life: 4, dps: 11 } },
      },
      color: FLARE, ai: { when: 'far', min: 4 },
    },
    {
      // △ + L2 FACA SANGUINÁRIA (cânone: era do José, passou pelo Dante e pelo Joui até ela)
      id: 'facaSanguinaria', name: 'Faca Sanguinária', input: 'carga+dodge', type: 'curseWeapon', props: ['knife'],
      description: 'Empunha a lâmina amaldiçoada que o Joui entregou: por 7 s, todo golpe físico faz sangrar.',
      energyCost: 22, cooldown: 19, duration: 7, element: 'sangue', bleed: { dps: 4, duration: 2.5 }, color: BLOOD,
    },
    {
      // R2 + × NINGUÉM ENCOSTA NELES (cânone: agora ela procura proteger os outros)
      id: 'ninguemEncosta', name: 'Ninguém Encosta Neles', input: 'block+jump', type: 'interceptStance',
      description: 'Se põe na frente por até 1 s: quem avançar até ela leva o corte primeiro e cai. Não segura golpe parado.',
      energyCost: 15, cooldown: 10, window: [0.12, 1.05], recovery: 0.36, reach: 3.3, minClosing: 5.5, damage: 44, taunt: 'ATRÁS DE MIM', label: 'NINGUÉM ENCOSTA NELES', color: COAT,
    },
    {
      // R2 + △ MÃOS FIRMES (cânone: Médica de Campo)
      id: 'maosFirmes', name: 'Mãos Firmes', input: 'block+carga', type: 'healOverTime', label: 'MÃOS FIRMES',
      description: 'Trata os próprios ferimentos por 2,5 s e limpa os efeitos ruins. Parada, recupera mais.',
      energyCost: 26, cooldown: 22, heal: 110, duration: 2.5, stillBonus: 1.4, cleanse: true, style: 'mist', color: COAT, ai: { when: 'hurt' },
    },
  ],

  special: {
    name: 'Queime Tudo', banner: 'Eles estão chegando. Queima tudo.', type: 'queimeTudo', // specials/lizVersoes.js
    note: 'as páginas da investigação cercam o alvo e o sinalizador acende todas; ele sai QUEIMANDO',
    energyCost: 50, cooldown: 14, color: FLARE, sound: 'specialStart',
  },

  awakening: {
    name: 'Mais Forte que o Ódio', banner: 'O ódio não resolve. Eu fiquei por eles.', type: 'awakenMode', // cânone: o que ela aprendeu e deixou dito
    mult: 1.1, affects: ['melee', 'ranged', 'ability'], cdRate: 1.35, takenMult: 0.9, speedMult: 1.08, heal: 0.1, aura: 'flame', color: COAT,
  },

  passives: [
    { type: 'frontLine', name: 'Na Frente Deles', mult: 0.9, arc: 70 }, // protege: o que vem de frente dói menos
    { type: 'elementalAffinity', element: 'morte', mult: 1, resist: 0.88 }, // os vinte e dois anos do Deus da Morte
  ],
};
