// JASER (id: jaser) — ENIGMA DO MEDO, O DESASSOMBRADO (pedido do dono, 2026-10-31: "JASER, com a versão melhorada O
// DESASSOMBRADO"). Notas de cânone em lore/MEMBROS.md (wiki "Jaser Strach").
// Wiki: o antagonista de Enigma do Medo (e personagem jogável); o Ídolo do Culto do Medo, da Família Strach. Tem a VISÃO:
// lembra de tudo o que vai acontecer ("afinal, já aconteceu") e por isso é INCAPAZ DE SENTIR MEDO; vê as CORRENTES que
// prendem todos no Perímetro. A arma: a ESPADA da luta contra o Veríssimo na Catedral, "em todas as vezes". Aos 12 anos
// o Abraão o acorrentou na Catedral. A voz calma e fria, a expressão sempre parada. No fim, ao ver a Mia, sente medo pela
// primeira vez ("ISSO NUNCA ACONTECE!") e o Deus do Medo traz o Outro Final: livre, ele pode ESCOLHER.
// PROPOSTA de jogo (marcada): o elemento Medo, os números, as habilidades em cima da Visão e das correntes, o contra-ataque
// "Eu Já Sabia", o especial e a Transformação em O DESASSOMBRADO (forms/jaser_desassombrado.js).
import { JASER_GREEN } from '../models/jaserProps.js';

const GREEN = JASER_GREEN; // os olhos todos verdes
const DARK = 0x2a1a24; // o rastro escuro da espada
const COL = '#3ad8a0';

export default {
  id: 'jaser',
  name: 'JASER',
  model: 'jaser',
  color: COL,
  origin: 'Culto do Medo', // o Ídolo do Culto do Medo (cânone); antagonista de Enigma do Medo
  element: 'medo', // PROPOSTA (o Desassombrado do Deus do Medo, a cicatriz no símbolo do Medo)
  energyColor: GREEN,
  info: {
    weapon: 'A Espada da Catedral e as correntes que só ele vê',
    style: 'Frio e exato: corta onde o adversário vai estar, prende com as correntes do Perímetro, desvia do que já viu acontecer e não sente medo',
    identity: 'O Desassombrado: o Ídolo do Culto do Medo, que se lembra de todas as vezes',
    tagline: 'Não existe medo quando se sabe.',
  },
  stats: { moveSpeed: 8.0, attackSpeed: 1.0 }, // magro e calmo, sem pressa (PROPOSTA)
  anims: { idle: 'idle_jaser', run: 'run', charge: 'charge', victory: 'vic_jaser', block: 'block_weapon' },
  chargeFx: { style: 'default', color: GREEN },
  dodge: { style: 'default', distance: 4.4 },

  // a ESPADA: cortes limpos, sem desperdício (PROPOSTA a sequência)
  melee: {
    name: 'Espada da Catedral',
    strikes: [
      { name: 'Corte Previsto', anim: 'slash_h', dur: 0.28, active: [0.09, 0.17], damage: 25, range: 2.1, arc: 110, knockback: 0.9, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit', trail: { color: DARK } },
      { name: 'Volta Exata', anim: 'slash_h_back', dur: 0.3, active: [0.1, 0.18], damage: 26, range: 2.1, arc: 110, knockback: 1.0, lunge: 0.9, sound: 'blade', hitSound: 'bladeHit', trail: { color: DARK, flip: true } },
      { name: 'Estocada Fria', anim: 'thrust', dur: 0.32, active: [0.11, 0.19], damage: 30, range: 2.3, arc: 50, knockback: 1.4, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Já Aconteceu', anim: 'slash_finisher', dur: 0.58, active: [0.27, 0.39], damage: 54, range: 2.2, arc: 110, lunge: 1.4, finisher: 'launch', hitstop: 0.1, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.3, trail: { color: GREEN, big: true } },
    ],
    up: { name: 'Corte para o Alto', anim: 'slash_up', dur: 0.42, active: [0.15, 0.26], damage: 34, range: 2.1, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'blade', hitSound: 'bladeHit', trail: { color: DARK, tilt: -1.3 } },
    down: { name: 'Corte no Chão', anim: 'knife_final', dur: 0.44, active: [0.15, 0.26], damage: 40, range: 2.0, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'blade', hitSound: 'bladeHit', impactScale: 1.3, trail: { color: DARK, roll: 1.4 } },
    forward: { name: 'Passo Inevitável', anim: 'dash_slash', dur: 0.42, active: [0.12, 0.24], damage: 34, range: 2.2, arc: 110, knockback: 2.4, motion: [{ t: [0, 0.22], fwd: 4.6, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: DARK, tilt: 0.1 } },
    // trás + ○ EU JÁ SABIA (PROPOSTA, espelho do "Olhos Sempre Abertos!" do Veríssimo, a luta de todas as vezes): para,
    // espera o golpe e devolve
    back: {
      name: 'Eu Já Sabia', anim: 'counter_stance', dur: 0.62, active: [0.62, 0.62], damage: 0, range: 0, arc: 0, knockback: 0,
      counter: { window: [0.05, 0.5], riposte: { damage: 52, finisher: 'launch', anim: 'iai_slash', sound: 'slashFinal' } },
      sound: 'blade',
    },
    side: { name: 'Corte de Lado', anim: 'slash_h', dur: 0.36, active: [0.11, 0.22], damage: 28, range: 2.1, arc: 150, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.4 }], sound: 'blade', hitSound: 'bladeHit', trail: { color: DARK, wide: true } },
    air: { name: 'Queda Prevista', anim: 'air_slash', dur: 0.42, active: [0.15, 0.32], damage: 34, range: 2.1, arc: 100, knockback: 3, slam: 15, vertical: 2.2, sound: 'blade', hitSound: 'bladeHit', trail: { color: GREEN, roll: 1.5 } },
  },

  // □ A CORRENTE DO DESTINO (PROPOSTA; cânone: ele vê as correntes que prendem todos no Perímetro): lança a corrente e
  // puxa o adversário para o lugar onde ele "já estava"
  ranged: {
    name: 'Corrente do Destino',
    type: 'projectile',
    anim: 'point',
    origin: 'chest',
    windup: 0.24,
    recovery: 0.45,
    count: 1,
    interval: 0,
    damage: 22,
    range: 12,
    speed: 26,
    radius: 0.5,
    spread: 0,
    knockback: 0,
    hitstun: 0.45,
    cooldown: 2.4,
    energyCost: 0,
    chain: true,
    rope: true,
    visual: 'chainHook',
    color: GREEN,
    sound: 'chainPull',
    hitSound: 'chainPull',
    onHit: { pull: { distance: 1.7, time: 0.3, after: 0.55 } },
  },

  abilities: [
    {
      // △ + ○ JÁ ACONTECEU (PROPOSTA): ele sabe onde vai estar — some e aparece atrás do adversário
      id: 'jaAconteceu',
      name: 'Já Aconteceu',
      input: 'carga+physical',
      type: 'teleportBehind',
      description: 'Ele já sabe onde vai estar: some e aparece atrás do adversário, pronto para cortar. Não causa dano.',
      energyCost: 20,
      cooldown: 7,
      distance: 1.5,
      vanishTime: 0.18,
      color: GREEN,
      ai: { when: 'far', min: 3 },
    },
    {
      // △ + □ CORRENTES DO PERÍMETRO (PROPOSTA; cânone: as correntes que só ele vê): as correntes saem do chão e prendem
      // o adversário no lugar
      id: 'correntesPerimetro',
      name: 'Correntes do Perímetro',
      input: 'carga+ranged',
      type: 'veinChains',
      description: 'As correntes que prendem todos no Perímetro aparecem em volta do adversário: dano e PRESO no lugar por 1,3 s. Precisa dele à frente, a até 7 m.',
      energyCost: 24,
      cooldown: 13,
      windup: 0.35,
      range: 7,
      arc: 70,
      damage: 24,
      hold: 1.3,
      chains: 4,
      palette: { el: 'medo', hit: GREEN, burst: 0x1a2a22, chain: 0x3a3a40, glow: 0x1a6a4a, drip: 0x2a3a30, miss: 'AS CORRENTES (ERROU)', held: 'PRESO PELAS CORRENTES' },
      ai: { when: 'far', min: 2, max: 7 },
    },
    {
      // △ + L2 EU ME LEMBRO DE TODAS AS VEZES (cânone: a frase dele): para por um instante; o golpe que chegar nessa
      // janela, ele já viu — desvia com um passo
      id: 'todasAsVezes',
      name: 'Eu Me Lembro de Todas as Vezes',
      input: 'carga+dodge',
      type: 'calmEvade',
      label: 'TODAS AS VEZES',
      description: 'Fica parado, olhando: o golpe ou tiro que chegar nessa janela ele já viu — desvia com um passo calmo, sem gastar esquiva. Não vale contra especiais.',
      energyCost: 15,
      cooldown: 11,
      window: 0.55,
      ai: { when: 'hurt' },
    },
    {
      // R2 + △ QUAL O MAIOR MEDO DE TODOS? (cânone: a pergunta dele; PROPOSTA o golpe): os olhos verdes encaram o
      // adversário, que perde o passo e, por 5 s, bate mais fraco
      id: 'maiorMedo',
      name: 'Qual o Maior Medo de Todos?',
      input: 'block+carga',
      type: 'fearGaze',
      description: 'Encara com os olhos verdes e pergunta: quem estiver à frente (até 6 m) leva dano, fica ATORDOADO por 0,7 s e, por 5 s, bate 20% mais fraco.',
      energyCost: 22,
      cooldown: 14,
      windup: 0.4,
      recovery: 0.35,
      range: 6,
      arc: 70,
      damage: 24,
      stun: 0.7,
      wither: { duration: 5, mult: 0.8 },
      hitLabel: 'QUAL O MAIOR MEDO?',
      shout: 'Qual o maior medo de todos?',
      element: 'medo',
      color: GREEN,
      ai: { when: 'close' },
    },
    {
      // R2 + × A MARCA DO MEDO (cânone do Enigma do Medo: o Jaser criança desenha a Marca do Medo com o próprio sangue):
      // ajoelha, corta a mão e risca a Marca no chão à frente; quem pisa toma dano de Medo e fica paralisado de pavor.
      // PROPOSTA os números e o custo de vida (o sangue é dele)
      id: 'marcaDoMedo',
      name: 'A Marca do Medo',
      input: 'block+jump',
      type: 'shadowTrap',
      blood: true,
      selfCost: 30,
      description: 'Corta a própria mão e risca a Marca do Medo com sangue no chão à frente (custa um pouco de vida). Quem pisar nela toma dano de Medo e fica PARALISADO de pavor por 1 s. Uma Marca por vez.',
      energyCost: 18,
      cooldown: 13,
      radius: 1.5,
      damage: 28,
      stun: 1.0,
      label: 'A MARCA DO MEDO',
      life: 14,
      element: 'medo',
      color: 0x9a1020,
      ai: { when: 'close' },
    },
  ],

  // ESSE FINAL... MAIS UMA VEZ (PROPOSTA; cânone: a frase e a luta que se repete na Catedral): ele avança como em todas
  // as vezes — cada corte cai exatamente onde ele sabia que cairia, e o último fecha o ciclo
  special: {
    name: 'Esse Final... Mais Uma Vez',
    banner: 'Esse final... mais uma vez...',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: GREEN,
    sound: 'specialStart',
    prepare: { anim: 'counter_stance', time: 0.45 },
    dash: { speed: 24, maxTime: 0.5, contact: 2.0 },
    standOff: 1.5,
    hits: [
      { t: 0.25, anim: 'slash_h', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.04 },
      { t: 0.6, anim: 'slash_h_back', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.04 },
      { t: 0.95, anim: 'slash_h', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.04, call: 'DE NOVO' },
      { t: 1.3, anim: 'thrust', dur: 0.34, share: 0.16, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.08 },
      { t: 1.9, anim: 'iai_slash', dur: 0.5, share: 0.42, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'E eu me lembro de todas as vezes.' },
    ],
    bannerAt: 0.2,
    length: 2.9,
  },

  // ISSO NUNCA ACONTECE! (cânone: o medo que ele sente pela primeira vez ao ver a Mia e o Outro Final que vem dele):
  // vira O DESASSOMBRADO até o fim do round (forms/jaser_desassombrado.js) — PROPOSTA a forma no jogo
  awakening: {
    name: 'Isso Nunca Acontece!',
    banner: 'ISSO NUNCA ACONTECE!',
    type: 'maskTransform',
    form: 'jaser_desassombrado',
    formBanner: 'O DESASSOMBRADO',
    anim: 'cast_up',
    startSound: 'ritual',
    sound: 'powerUp',
    tint: GREEN,
    duration: 0, // até o fim do round
    color: GREEN,
  },

  passives: [
    // A VISÃO (cânone: lembra de tudo o que vai acontecer): de tempos em tempos desvia sozinho de um golpe e o próximo
    // golpe dele vem mais forte (o chronoSense do Anfitrião, com o nome dele)
    // (v6.8: a cada 13 s, era 16 — o Jaser estava em 37% na bateria)
    { type: 'chronoSense', cooldown: 13, window: 1.5, mult: 1.2, label: 'A VISÃO', buffName: 'JÁ ACONTECEU' },
    // NÃO EXISTE MEDO QUANDO SE SABE (cânone: incapaz de sentir medo): os atordoamentos de medo quase não o seguram
    { type: 'fearless', max: 0.15, label: 'NÃO EXISTE MEDO', except: ['mia', 'mia_outro_final'], exceptLabel: 'ISSO NUNCA ACONTECE!' }, // v6.8: menos contra a Mia (cânone)
  ],
};
