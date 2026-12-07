// MARBAN — TUATHA DÉ DANANN (A Vigília). A Transformação do Marban (Barra cheia + vida baixa, segurando △) e também uma
// SKIN na seleção (RB/LB no cartão do Marban).
// Cânone (wiki "A Vigília - Episódio 2"): o cadáver achado na cabana — ~2,30 m, cinza, apodrecido e carbonizado, o CABELO
// e a BARBA BRANCOS e longos, os dedos alongados, os olhos completamente pretos e a "tatuagem" preta nos olhos (a wiki do
// Marban: um "V" curvo pelo olho esquerdo e uma faixa do lábio ao queixo); as roupas, os cristais e as folhas viraram
// PRETO E CINZA. A carta dizia que ele talvez fosse dos TUATHA DÉ DANANN, "os povos dos montes" (Eileen) — é esse o nome
// usado na Vigília (a wiki associa os Tuatha Dé Danann aos Luzidios).
// Kit (PROPOSTA): o cajado bate mais forte e alcança mais; no lugar do sonho, o SONHO DOS MONTES (o alvo anda em círculos
// até ele); o toque do cadáver pesa mais; no lugar das ervas, o PASSO LONGO.
import base from '../marban.js';

const ASH = 0x9a96a0;
const VOID = 0x2a2830;
const byId = Object.fromEntries(base.abilities.map((a) => [a.id, a]));

export default {
  ...base,
  id: 'marban_tuatha',
  form: true,
  baseId: 'marban',
  name: 'MARBAN — TUATHA DÉ DANANN',
  model: 'marban_tuatha',
  energyColor: ASH,
  info: {
    ...base.info,
    style: 'A forma real, um dos povos dos montes: 2,30 m, tudo desbotado em preto e cinza; o cajado alcança mais longe, o sonho puxa o adversário e os dedos longos tocam de mais longe',
    identity: 'Marban na forma real dos Tuatha Dé Danann (até o fim do round)',
    tagline: 'Marbán quer dizer cadáver.',
  },
  stats: { ...base.stats, maxHealth: 1600, moveSpeed: 7.6, size: 1.2 }, // ~2,30 m (cânone); cabe a vida extra
  chargeFx: { style: 'aura', color: ASH, smoke: 0x14121a },
  ranged: { ...base.ranged, name: 'Raio de Cristal Morto', damage: 24, color: ASH },
  melee: {
    ...base.melee,
    name: 'Cajado dos Montes',
    strikes: base.melee.strikes.map((s) => ({ ...s, damage: Math.round(s.damage * 1.1), range: +(s.range * 1.1).toFixed(2), trail: s.trail ? { ...s.trail, color: ASH } : s.trail })),
  },
  abilities: [
    {
      // △ + □ O SONHO DOS MONTES (PROPOSTA): fora da ordem natural de vez — o alvo anda em círculos até ele, sem defender
      id: 'espiralMontes',
      name: 'O Sonho dos Montes',
      input: 'carga+ranged',
      type: 'hypnoSpiral',
      description: 'Fora da ordem natural de vez: a espiral cinza no chão faz o alvo andar em círculos até o Marban, sem conseguir defender, e ficar parado um instante.',
      energyCost: 26,
      cooldown: 20,
      windup: 0.45,
      recovery: 0.3,
      range: 11,
      arc: 60,
      duration: 2.4,
      offset: 1.9,
      stun: 0.8,
      color: ASH,
    },
    { ...byId.toqueCadaver, range: 2.3, damage: 44, dps: 9, color: VOID },
    { ...byId.raizesDruida, color: ASH, rootColor: 0x3a3840, rootColors: [0x4a4850, 0x3a3840, 0x5a5860], petals: [0xd8d8e0, 0x8a8890, 0xf0f0f4] }, // as raízes também saem cinza (as folhas dele viraram cinza)
    byId.chamaProtecao,
    {
      // △ + L2 PASSO LONGO (PROPOSTA): as pernas compridas cobrem a arena num passo
      id: 'passoLongo',
      name: 'Passo Longo',
      input: 'carga+dodge',
      type: 'blink',
      description: 'Some num passo e reaparece: na direção do analógico ou, sem direção, do lado do adversário já com o cajado.',
      energyCost: 18,
      cooldown: 8,
      distance: 8,
      flankDistance: 2.2,
      vanishTime: 0.25,
      color: ASH,
      residue: 'mist',
      strike: { range: 2.6, damage: 32, anim: 'hammer_h' },
    },
  ],
  special: { ...base.special, name: 'O Cadáver de Treb Ciach', banner: 'Marbán quer dizer cadáver.', color: ASH },
  awakening: null,
  passives: [{ type: 'resistant', mult: 0.9, kinds: ['melee', 'ability'] }], // o corpo dos povos dos montes aguenta mais
};
