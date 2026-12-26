// CALISTO BESATT — ENIGMA DO MEDO (id: calisto_enigma, 47 anos) — a outra versão do Calisto (RB/LB na seleção). Wiki
// "Calisto Besatt": em 1998 ele foi ao Perímetro com a EQUIPE ELITE (no lugar do Arnaldo) investigar a família Strach e o
// Surgimento do Desassombrado. Lá todos tiveram a VISÃO de como morreriam — ele se viu morto pela espada do VERÍSSIMO —,
// o Jaser disse "Só o Deus do Medo pode trazer o Outro Final" e ele ficou OBCECADO pelo Enigma do Medo (Besatt =
// "obcecado" em sueco). Com a irmã SOFIA morta e o Veríssimo fugido, passou ~20 anos liderando os agentes presos (o
// CULTO DO MEDO) para realizar o Outro Final e trazê-la de volta. Em 2022 duela com o Veríssimo, ESPADA e PISTOLA, morre e,
// antes, usa um ritual que o deixa desacordado. Depois do Outro Final ele aparentemente volta (manda uma mensagem à Agatha).
// Cânone do kit: afinidade com CONHECIMENTO (conjura rituais de Conhecimento SEM INGREDIENTES); os rituais ESCONDER DOS
// OLHOS (invisível por um tempo), EMBARALHAR (cópias ilusórias que imitam e dão Defesa) e EXPLOSÃO (empurra tudo para
// longe, inclusive ele); o INTERVENTUS (espada de sombras que aparece e some no ar) e a pistola. A Imersão (ver a memória
// de uma lápide do Perímetro) não vira golpe. Números, nomes dos golpes e o especial: PROPOSTA.
// Visual (wiki): rosto cansado, marcas de expressão, olheiras fundas e os olhos AMARELADOS (eram azuis); camisa de
// botões acinzentada, SOBRETUDO MARROM aberto, calça jeans escura com cinto de fivela preta e sapatos pretos; roupas
// surradas e sujas. O Interventus e a pistola são os mesmos da Mia (models/miaProps.js addCalistoEnigmaProps).
// Modelo próprio do Blender (public/models/calisto_enigma.glb, tools/blender/char_calisto_enigma.py).
const GOLD = 0xe8b04a; // Conhecimento
const SHADOW = 0x3a1a5a; // o Interventus
const YELLOW = 0xd8c040; // os olhos dele em 2022

export default {
  id: 'calisto_enigma',
  baseId: 'calisto',
  name: 'CALISTO, O OBCECADO',
  model: 'calisto_enigma',
  color: '#b8902a',
  origin: 'Ordo Realitas', // fica ao lado do Calisto de SDOL na seleção; o Culto do Medo vai como 2ª equipe
  teams: ['Culto do Medo'],
  element: 'conhecimento',
  energyColor: GOLD,
  info: {
    weapon: 'O Interventus, a pistola e os rituais de Conhecimento sem ingredientes',
    style: 'Duelista ocultista: a espada de sombras que aparece no golpe, some dos olhos, embaralha cópias e explode para abrir distância',
    identity: 'Líder do Culto do Medo: vinte anos no Perímetro, obcecado pelo Enigma do Medo e pelo Outro Final',
    tagline: 'Qual é o maior medo de todos?',
  },
  stats: { moveSpeed: 8.0, attackSpeed: 1.04 },
  anims: { idle: 'idle_knife', run: 'run', charge: 'charge', victory: 'vic_calisto_enigma', block: 'block_weapon' },
  chargeFx: { style: 'default', color: SHADOW },
  dodge: { style: 'default', distance: 4.8 },

  // o INTERVENTUS: a lâmina se forma das sombras quando ele entra no golpe (miaProps.js swordTicker)
  melee: {
    name: 'Interventus',
    strikes: [
      { name: 'Lâmina que Aparece', anim: 'thrust', dur: 0.28, active: [0.09, 0.17], damage: 25, range: 2.4, arc: 50, knockback: 1.0, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW } },
      { name: 'Corte de Sombra', anim: 'slash_h', dur: 0.3, active: [0.09, 0.18], damage: 27, range: 2.1, arc: 120, knockback: 1.2, lunge: 1.1, sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW } },
      { name: 'Revés', anim: 'slash_h_back', dur: 0.3, active: [0.09, 0.18], damage: 27, range: 2.1, arc: 120, knockback: 1.2, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW, flip: true } },
      { name: 'Vinte Anos', anim: 'slash_v', dur: 0.46, active: [0.18, 0.28], damage: 56, range: 2.3, arc: 80, lunge: 1.5, finisher: 'launch', sound: 'slashFinal', hitSound: 'heavyPunch', impactScale: 1.5, trail: { color: GOLD, roll: 1.55, big: true } },
    ],
    up: { name: 'Corte Ascendente', anim: 'slash_up', dur: 0.44, active: [0.15, 0.27], damage: 38, range: 2.2, arc: 110, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, tilt: -1.3 } },
    down: { name: 'Lâmina Caindo', anim: 'slash_v', dur: 0.5, active: [0.19, 0.3], damage: 46, range: 2.2, arc: 110, lunge: 1, finisher: 'knockdown', sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.4, trail: { color: SHADOW, roll: 1.5 } },
    forward: { name: 'Avanço do Obcecado', anim: 'dash_slash', dur: 0.42, active: [0.12, 0.24], damage: 36, range: 2.2, arc: 120, knockback: 2.4, motion: [{ t: [0, 0.22], fwd: 4.6, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW, tilt: 0.1 } },
    back: { name: 'Recuo e Estocada', anim: 'thrust', dur: 0.55, active: [0.32, 0.42], damage: 38, range: 2.5, arc: 60, knockback: 2.2, iframes: [0, 0.22], motion: [{ t: [0, 0.18], back: 2.4 }, { t: [0.24, 0.38], fwd: 2.6, stopClose: true }], sound: 'blade', hitSound: 'bladeHit' },
    side: { name: 'Corte de Flanco', anim: 'slash_h', dur: 0.34, active: [0.1, 0.2], damage: 30, range: 2.1, arc: 130, knockback: 1.8, motion: [{ t: [0, 0.22], side: 2.4 }], sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW, tilt: 0.2 } },
    air: { name: 'Queda de Sombra', anim: 'air_slash', dur: 0.42, active: [0.15, 0.32], damage: 36, range: 2.2, arc: 100, knockback: 3.2, slam: 16, vertical: 2.4, sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW, roll: 1.5 } },
  },

  // □ PISTOLA (cânone: "arma de fogo padrão"; no duelo com o Veríssimo os dois usam espada e pistola): o Interventus
  // some, ele saca e dá dois tiros
  ranged: {
    name: 'Pistola',
    type: 'projectile',
    anim: 'point',
    showProp: 'pistol',
    origin: 'chest',
    windup: 0.14,
    recovery: 0.26,
    count: 2,
    interval: 0.16,
    damage: 14,
    range: 26,
    speed: 80,
    radius: 0.26,
    spread: 0.02,
    knockback: 0.6,
    hitstun: 0.26,
    cooldown: 1.6,
    energyCost: 0,
    visual: 'bullet',
    color: 0xffe08a,
    sound: 'rifleShot',
    hitSound: 'impact',
  },

  abilities: [
    {
      // cânone: ESCONDER DOS OLHOS — "o usuário se torna invisível aos olhos comuns por determinado tempo"
      id: 'esconderOlhos',
      name: 'Esconder dos Olhos',
      input: 'carga+dodge', // △ + L2 / Y + LT
      type: 'shadowVeil',
      description: 'Some dos olhos do adversário (até 5 s): quase invisível e um pouco mais rápido. Desvia dos 2 próximos ataques — ou de um especial, que gasta o ritual inteiro. O primeiro golpe pega o alvo desprevenido.',
      energyCost: 22,
      cooldown: 15,
      duration: 5,
      opacity: 0.12,
      speedMult: 1.1,
      surprise: 0.5,
      color: GOLD,
    },
    {
      // cânone: EMBARALHAR — cópias ilusórias que ficam ao redor, imitam as ações e dão bônus de Defesa
      id: 'embaralharCalisto',
      name: 'Embaralhar',
      input: 'block+carga', // R2 + △ / RT + Y
      type: 'shuffle',
      description: 'Some num clarão dourado, troca de lugar e deixa 3 cópias ilusórias que imitam cada movimento. Por 7 s, um golpe (não especial) pode acertar uma cópia no lugar dele.',
      energyCost: 26,
      cooldown: 20,
      duration: 7,
      copies: 3,
      spacing: 1.1,
      perCopy: 0.22,
      color: GOLD,
    },
    {
      // cânone: "EXPLOSÃO" — empurra tudo para longe, inclusive o conjurador (combat/calistoPowers.js)
      id: 'explosaoCalisto',
      name: 'Explosão',
      input: 'block+jump', // R2 + × / RT + A
      type: 'ritualBlast',
      description: 'Concentra e explode: quem estiver perto é jogado longe e cai, mesmo defendendo — e o próprio Calisto é arremessado para trás. Bom para fugir de um canto.',
      energyCost: 22,
      cooldown: 12,
      windup: 0.42,
      radius: 3.6,
      damage: 48,
      knockback: 8,
      selfPush: 3.2,
      selfPushTime: 0.32,
      recovery: 0.28,
      color: GOLD,
    },
    {
      // cânone: o Interventus "aparece e desaparece em pleno ar". PROPOSTA: a lâmina surge já no meio do avanço e o corte
      // entra pela guarda
      id: 'interventus',
      name: 'Interventus',
      input: 'carga+physical', // △ + ○ / Y + B
      type: 'dashStrike',
      description: 'Avança de mãos vazias e o Interventus se forma no ar já no corte: entra pela guarda (quebra a defesa).',
      energyCost: 20,
      cooldown: 10,
      anim: 'dash_slash',
      windup: 0.2,
      distance: 6,
      speed: 24,
      recovery: 0.3,
      range: 2.3,
      damage: 52,
      knockback: 3,
      guardBreak: true,
      hitSound: 'bladeHit',
      color: SHADOW,
    },
  ],

  // ATÉ O OUTRO FINAL (PROPOSTA; base canônica: o duelo com o Veríssimo — espada e pistola — e o ritual com que ele o
  // deixa desacordado no fim, "vou te esperar no Outro Final")
  special: {
    name: 'Até o Outro Final',
    banner: 'Eu vou te esperar no Outro Final.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: GOLD,
    sound: 'specialStart',
    prepare: { anim: 'concentrate', time: 0.5, fx: 'bladeGlow' },
    dash: { speed: 20, maxTime: 0.5, contact: 2.0 },
    hits: [
      { t: 0.7, anim: 'slash_h', dur: 0.34, share: 0.15, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 1.05, anim: 'slash_h_back', dur: 0.34, share: 0.15, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 1.45, anim: 'point', dur: 0.3, share: 0.14, fx: { kind: 'punch' }, sound: 'rifleShot', props: [['pistol', true]], push: 0.08 },
      { t: 1.75, anim: 'point', dur: 0.3, share: 0.14, fx: { kind: 'punch' }, sound: 'rifleShot', push: 0.08, call: 'QUAL É O MAIOR MEDO?' },
      { t: 2.2, anim: 'slash_v', dur: 0.5, share: 0.42, fx: { kind: 'cross', big: true }, sound: 'slashFinal', props: [['pistol', false]], closeIn: true, quake: true, final: true },
    ],
    // o ritual do fim: o adversário fica TONTO (recebe mais dano por 5 s)
    afterBuff: { type: 'analyzed', name: 'DESACORDANDO', duration: 5, takenMult: 1.2 },
    bannerAt: 0.2,
    length: 3.1, // sem isto a cena não acabava e a luta travava
  },

  // a Barra de Transformação: IMERSÃO (o 4º ritual dele em Enigma do Medo, cânone; o efeito é PROPOSTA) — ele mergulha no
  // Conhecimento que viu no Perímetro: os golpes e os rituais pesam mais e ele aguenta mais, com os olhos AMARELOS acesos
  awakening: {
    name: 'Imersão',
    banner: 'Qual é o seu maior medo?',
    type: 'awakenMode',
    anim: 'concentrate',
    mult: 1.15, affects: ['melee', 'ability', 'special'], cdRate: 1.3, takenMult: 0.88, heal: 0.1, aura: 'shadow', color: 0xd8a810,
  },
  passives: [
    // Afinidade com Conhecimento (cânone)
    { type: 'elementalAffinity', element: 'conhecimento', mult: 1.12 },
    // rituais de Conhecimento SEM INGREDIENTES (cânone): os rituais custam menos (a Conjuração Verdadeira da Magistrada)
    { type: 'trueConjuring', mult: 0.85 },
    // OBCECADO (v6.8; cânone: vinte anos atrás da Profecia do Desassombrado — "eu vou te esperar no Outro Final"): bate
    // mais forte no Jaser e no Desassombrado (PROPOSTA: o número)
    { type: 'rivalry', ids: ['jaser', 'jaser_desassombrado'], mult: 1.15, label: 'VINTE ANOS DE OBSESSÃO' },
  ],
};
