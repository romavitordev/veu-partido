// THIAGO FRITZ DE INICIAÇÃO (id: thiago_iniciacao) — Ordo Realitas (pedido do dono, 2026-12-24: "futuramente terá o thiago de
// iniciação"). Wiki "Thiago Fritz" / A Ordem Paranormal e a graphic novel Iniciação: o jornalista de 33 anos, camisa vinho,
// colete risca de giz, gravata preta e o cigarro no canto da boca; discípulo do ARNALDO, luta com a PISTOLA e a ESPADA LONGA
// de fitas vermelhas. Kit próprio, diferente do Thiago de O Segredo na Floresta (characters/thiago.js): este é o que provoca,
// pergunta e pega desprevenido; o outro é o que vai na frente. PROPOSTA: os nomes dos golpes, as falas e todos os números.
// Modelo: public/models/thiago_iniciacao.glb (tools/blender/char_thiago_iniciacao.py); armas em models/transtornadosProps.js.
const WINE = 0xb0383e;
const STEEL = 0xd8dce2;
const SMOKE = 0xb8b2a8;
const CUT = { sound: 'blade', hitSound: 'bladeHit' };

export default {
  id: 'thiago_iniciacao',
  baseId: 'thiago',
  name: 'THIAGO · INICIAÇÃO',
  model: 'thiago_iniciacao',
  color: '#8c3a3e',
  origin: 'Ordo Realitas',
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone): o jornalista
  energyColor: WINE,
  info: {
    weapon: 'A espada longa de fitas vermelhas que era do Arnaldo e a pistola',
    style: 'Provoca, pergunta e corta no meio da resposta: rápido, elegante e perigoso contra quem está de guarda baixa',
    identity: 'O jornalista que foi atrás da matéria e achou a Ordem',
    tagline: 'Thiago Fritz, imprensa. Só umas perguntas.',
  },
  stats: { moveSpeed: 8.1, attackSpeed: 1.06 },
  portrait: { anim: 'vic_thiago_iniciacao' },
  anims: { idle: 'idle_arnaldo', run: 'run', charge: 'charge', victory: 'vic_thiago_iniciacao', block: 'block_weapon' },
  chargeFx: { style: 'default', color: WINE },
  dodge: { style: 'default', distance: 5.1 },

  melee: {
    name: 'Espada de Fitas',
    strikes: [
      { name: 'Lide', anim: 'arn_open', dur: 0.32, active: [0.11, 0.19], damage: 28, range: 2.2, arc: 120, knockback: 0.8, lunge: 1.1, ...CUT, trail: { color: STEEL, tilt: 0.05 } },
      { name: 'Segundo parágrafo', anim: 'slash_h_back', dur: 0.3, active: [0.1, 0.18], damage: 28, range: 2.2, arc: 120, knockback: 0.8, lunge: 1.0, ...CUT, trail: { color: STEEL, flip: true } },
      { name: 'Entre aspas', anim: 'arn_lunge', dur: 0.34, active: [0.12, 0.21], damage: 32, range: 2.5, arc: 60, knockback: 1.1, lunge: 1.4, ...CUT },
      { name: 'Corte da redação', anim: 'slash_d', dur: 0.34, active: [0.12, 0.21], damage: 31, range: 2.2, arc: 110, knockback: 1.0, lunge: 1.0, ...CUT, trail: { color: STEEL, roll: 0.8 } },
      { name: 'Ponto final', anim: 'arn_final', dur: 0.6, active: [0.26, 0.38], damage: 60, range: 2.3, arc: 120, lunge: 1.6, finisher: 'launch', hitstop: 0.11, guardCrush: 18, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.6, trail: { color: WINE, big: true } },
    ],
    up: { name: 'Manchete para cima', anim: 'slash_up', dur: 0.43, active: [0.15, 0.26], damage: 35, range: 2.1, arc: 115, lunge: 0.8, finisher: 'launchHigh', launcher: true, ...CUT, trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Rodapé', anim: 'slash_v', dur: 0.5, active: [0.2, 0.3], damage: 40, range: 2.2, arc: 90, lunge: 1, finisher: 'knockdown', otg: true, ...CUT, groundFx: 'dust', groundScale: 0.5, trail: { color: STEEL, roll: 1.5 } },
    forward: { name: 'Pé na porta da fonte', anim: 'dash_slash', dur: 0.41, active: [0.13, 0.25], damage: 32, range: 2.2, arc: 110, knockback: 2.0, motion: [{ t: [0, 0.24], fwd: 5.6, stopClose: true }], ...CUT, trail: { color: WINE, tilt: 0.1 } },
    back: { name: 'Sem comentários', anim: 'arn_bowcut', dur: 0.48, active: [0.25, 0.35], damage: 30, range: 2.2, arc: 130, knockback: 2.0, iframes: [0, 0.2], motion: [{ t: [0, 0.18], back: 2.8 }], ...CUT, trail: { color: STEEL, flip: true } },
    side: { name: 'Outro ângulo', anim: 'arn_flourish', dur: 0.4, active: [0.13, 0.24], damage: 28, range: 2.2, arc: 170, knockback: 1.4, motion: [{ t: [0, 0.22], side: 2.8 }], ...CUT, trail: { color: STEEL, wide: true } },
    air: { name: 'Edição extra', anim: 'air_slash', dur: 0.43, active: [0.15, 0.3], damage: 33, range: 2.1, arc: 105, knockback: 3, slam: 15, vertical: 2.2, ...CUT, trail: { color: STEEL, tilt: 1.3 } },
  },

  ranged: {
    name: 'Pistola',
    description: 'Abaixa a espada, saca a pistola e dá três tiros rápidos.',
    type: 'projectile', anim: 'point', showProp: 'pistol', hideProp: 'sword', origin: 'chest',
    windup: 0.18, recovery: 0.26, count: 3, interval: 0.14, damage: 14, range: 28, speed: 94, radius: 0.25, spread: 0.02,
    knockback: 0.7, hitstun: 0.25, cooldown: 2.1, energyCost: 0, visual: 'bullet', color: 0xffe08a, sound: 'rifleShot', hitSound: 'impact',
  },

  abilities: [
    {
      // R2 + △ LÁBIA (cânone, a ficha dele): a pergunta que ninguém esperava
      id: 'perguntaDificil', name: 'A Pergunta Difícil', input: 'block+carga', type: 'command', ritual: false, orders: ['E A SUA VERSÃO?'],
      description: 'Aponta e faz a pergunta que ninguém queria ouvir: quem estiver perto trava por um instante procurando a resposta.',
      energyCost: 20, cooldown: 12, windup: 0.3, range: 6, stun: 1.4, damage: 22, color: WINE, ai: { max: 5.5 },
    },
    {
      id: 'furoDeReportagem', name: 'Furo de Reportagem', input: 'carga+physical', type: 'dashStrike',
      description: 'Chega antes de todo mundo: atravessa a distância com a espada na frente e joga o adversário para o alto.',
      energyCost: 18, cooldown: 8, anim: 'arn_lunge', windup: 0.14, distance: 7.2, speed: 26, recovery: 0.3, range: 2.3, damage: 56, knockback: 2.6, launch: true, hitSound: 'bladeHit', startSound: 'blade', shout: 'FURO!', color: WINE,
      ai: { when: 'far', min: 3, max: 7.5 },
    },
    {
      id: 'queimaRoupaThiago', name: 'Fora do Ar', input: 'carga+ranged', type: 'pointBlank',
      description: 'Encosta a pistola no adversário e dispara: só funciona colado nele e joga longe.',
      energyCost: 18, cooldown: 9, range: 2.5, windup: 0.14, recovery: 0.3, damage: 58, knockback: 3.4, hitstun: 0.6, anim: 'point', showProp: 'pistol', hideProp: 'sword', color: 0xffe08a,
    },
    {
      // △ + L2 (cânone: o cigarro no canto da boca em toda arte)
      id: 'umTrago', name: 'Um Trago', input: 'carga+dodge', type: 'healOverTime',
      description: 'Para, traga o cigarro e solta a fumaça devagar: recupera um pouco de vida enquanto pensa no próximo parágrafo.',
      energyCost: 26, cooldown: 24, heal: 105, duration: 2.2, style: 'mist', color: SMOKE,
    },
    {
      id: 'fonteConfiavel', name: 'Fonte Confiável', input: 'block+jump', type: 'arenaCounterStance',
      description: 'Abre a guarda de propósito: um golpe físico ou habilidade que chegar de frente é aparado, e ele devolve com a espada. Não segura projéteis nem especiais.',
      window: [0.06, 0.72], recovery: 0.4, reach: 2.8, energyCost: 16, cooldown: 9, damage: 46, range: 2.8, color: WINE, label: 'ANOTADO.',
      riposte: { windup: 0.06, range: 2.8, lunge: 4.5, hold: 0.5, blows: 1, blowAnims: ['slash_h'], blowDamage: 26, final: 'throw', finalDamage: 40, label: 'PUBLICADO!', color: WINE },
    },
  ],

  special: {
    name: 'Manchete dos Jornais', banner: 'Amanhã você é a capa.', type: 'manchete',
    energyCost: 50, cooldown: 14, color: WINE, sound: 'specialStart',
  },
  awakening: {
    name: 'A História da Minha Vida', banner: 'Essa história eu não largo.', type: 'awakenMode', // PROPOSTA
    mult: 1.13, affects: ['melee', 'ranged', 'ability'], cdRate: 1.33, takenMult: 0.92, speedMult: 1.08, heal: 0.08, aura: 'flame', color: WINE,
  },
  passives: [
    { type: 'backstab', name: 'Pegou Sem Resposta', mult: 1.18, kinds: ['melee'] },
    { type: 'fearless', max: 0.16, label: 'JÁ VI PIOR' },
  ],
};
