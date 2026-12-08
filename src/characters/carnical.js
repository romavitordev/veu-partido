// O CARNIÇAL (id: carnical) — criatura de Morte do Outro Lado, jogável (pedido do TODO: "O Carniçal como personagem
// jogável"; ele saiu das invocações do Deus da Morte na v3.31.0). Wiki "Carniçal Preto da Morte" (arte do livro de
// regras e miniatura de O Segredo na Floresta): humanoide magro e musculoso de Lodo preto estriado, a caveira rachada
// tomada pelo Lodo, o cérebro vermelho à mostra e o SÍMBOLO ESPIRAL brilhando na testa.
// Kit (Habilidades da wiki, todas confirmadas):
//   Garra da Morte ......... as garras do combo e o especial ("poucos e velozes movimentos")
//   Físico Paranormal ...... o salto da Pancada Poderosa e o Bote
// KIT FRIO (pedido do dono, 2026-11-01; wiki: "calmo e preciso, até mesmo quando prepara um ataque", "assim que é
// atacado, olha para seu agressor e usa sua Hipnose para o controlar"): ele não ataca por impulso — controla. O □ são as
// LÁGRIMAS DE LODO (PROPOSTA a partir do cânone: os controlados choram Lodo Preto) que deixam LENTO, e a Hipnose Espiral
// faz a vítima SE GOLPEAR (a morte de Brúlio). Só no Instinto Mortal ele vira o bicho das garras.
//   Pancada Poderosa ....... △ + L2 (salta e empurra a vítima para longe; o Salto e a Pancada viraram um só)
//   O Bote ................. △ + × (gruda e morde até a vítima se soltar apertando os botões)
//   Hipnose Espiral ........ △ + ○ (o contato visual: a vítima só vê o Símbolo Espiral)
//   Comando ................ R2 + △ (uma ordem simples à criatura próxima)
//   Corpo Fechado .......... passiva: os tiros quase não entram; a fraqueza é o crânio (no jogo: só tiro reduzido)
//   Instinto Mortal ........ a Transformação ("quando ferido, abandona a postura controlada": mais rápido e implacável)
// Reanimar Corpos fica de fora (invocação de mortos-vivos: o Deus da Morte e o Diabo já têm as deles).
// Modelo próprio: tools/blender/char_carnical.py → public/models/carnical.glb (esqueleto de lutador). Garras com os
// clipes de besta do Raziel (db_*).
import raziel from './raziel.js';
import juan from './juan.js';

const LODO = 0x2a2632;
const RED = 0xd8261a;
const BONE = 0xd8cbb0;
const abil = (def, id) => def.abilities.find((a) => a.id === id);
// as garras do Raziel com o dano de Morte e o rastro vermelho do Símbolo
const claw = (s, name) => ({ ...s, name, element: 'morte', bleed: undefined, trail: { ...(s.trail || {}), color: RED } });

export default {
  id: 'carnical',
  name: 'CARNIÇAL',
  model: 'carnical',
  color: '#8a1a14',
  origin: 'Outro Lado',
  element: 'morte',
  energyColor: RED,
  info: {
    weapon: 'Garras de Lodo que exalam a Morte',
    style: 'Frio e preciso: deixa a vítima lenta com o Lodo, hipnotiza quem olha para o Símbolo e a faz se ferir; ferido, vira bicho',
    identity: 'A criatura de Lodo com o Símbolo Espiral na testa',
    tagline: 'Não olhe para a espiral.',
  },
  stats: { moveSpeed: 7.4, attackSpeed: 1.0 }, // anda calmo, gracioso e arrogante (wiki); o Instinto Mortal acelera
  anims: { idle: 'idle_raziel', run: 'run', charge: 'db_charge', victory: 'taunt_roar', block: 'db_block' },
  chargeFx: { style: 'aura', color: RED, smoke: LODO },
  dodge: { style: 'default', distance: 4.6 },

  // GARRA DA MORTE: o combo inteiro de garras (os clipes de besta do Raziel)
  melee: {
    name: 'Garra da Morte',
    strikes: raziel.melee.strikes.map((s, i) => claw(s, ['Garra da Morte', 'Garra de volta', 'Rasgo cruzado', 'Dilacerar', 'Dilacerar'][i] || s.name)),
    up: claw(raziel.melee.up, 'Garra de baixo'),
    down: claw(raziel.melee.down, 'Esmagar'),
    forward: claw(raziel.melee.forward, 'Avanço da criatura'),
    back: claw(raziel.melee.back, 'Recua e rasga'),
    side: claw(raziel.melee.side, 'Garra em giro'),
    air: claw(raziel.melee.air, 'Cair sobre a vítima'),
  },

  // □ LÁGRIMAS DE LODO (PROPOSTA): um fio de Lodo Preto lançado com um gesto — pesa nas pernas de quem pega (LENTO)
  ranged: {
    name: 'Lágrimas de Lodo',
    type: 'projectile',
    anim: 'point',
    description: 'Com um gesto calmo, lança Lodo Preto: quem pega fica LENTO por 2,5 s.',
    windup: 0.3,
    recovery: 0.32,
    count: 1,
    interval: 0,
    damage: 28,
    range: 16,
    speed: 18,
    radius: 0.45,
    spread: 0,
    knockback: 0.6,
    hitstun: 0.3,
    cooldown: 2.8,
    energyCost: 0,
    visual: 'decay',
    color: LODO,
    element: 'morte',
    sound: 'drain',
    hitSound: 'impact',
    onHit: { slow: { time: 2.5, mult: 0.65 } },
  },

  abilities: [
    {
      // △ + ○ HIPNOSE ESPIRAL (wiki: "assim que é feito o contato visual... as faz atacar a si mesmas, como na morte de
      // Brúlio"; os controlados choram Lodo Preto)
      id: 'hipnoseCarnical',
      name: 'Hipnose Espiral',
      input: 'carga+physical',
      type: 'spiralSelfHarm',
      anim: 'point',
      description: 'O Símbolo Espiral da testa acende: quem estiver OLHANDO para ele entra em transe, chora Lodo e se golpeia duas vezes. Ao acordar, fica LENTO por 3 s.',
      energyCost: 30,
      cooldown: 13,
      windup: 0.45,
      recovery: 0.35,
      range: 11,
      arc: 50,
      lookArc: 120,
      trance: 2.0,
      hits: 2,
      gap: 0.75,
      damage: 32,
      slow: { time: 3, mult: 0.6 },
      color: RED,
      ai: { when: 'far', min: 2 },
    },
    {
      // △ + × O BOTE (v6.7.0, reanálise dos kits — PROPOSTA a partir do cânone: o Físico Paranormal e as garras/presas
      // da criatura). Bote curto: se alcança, GRUDA na vítima e morde de tempos em tempos; ela se solta apertando os
      // botões (combat/carnicalPowers.js). Antes eram dois golpes pesados (o Salto e a Pancada): o salto foi para a Pancada.
      id: 'boteCarnical',
      name: 'O Bote',
      input: 'carga+jump',
      type: 'latchBite',
      description: 'Bote curto: se alcança, gruda na vítima e morde de tempos em tempos (até 6 mordidas). Ela só se solta apertando os botões; cada botão encurta o agarrão. Se errar, fica exposto.',
      energyCost: 28,
      cooldown: 13,
      lunge: 0.28,
      step: 11,
      range: 1.9,
      hold: 3,
      biteEvery: 0.5,
      firstBite: 16,
      biteDamage: 11,
      struggle: 0.15,
      cpuMash: 4,
      whiffRecovery: 0.5,
      element: 'morte',
      color: RED,
    },
    {
      // △ + L2 PANCADA PODEROSA (wiki: "golpes tão intensos que chegam a empurrar suas vítimas para longe") com o SALTO
      // do Físico Paranormal ("pode usar suas musculosas pernas para saltar bons metros"): os dois golpes pesados viraram
      // um só (v6.7.0) — salta sobre a vítima e desce com os dois braços, arremessando-a para longe
      ...abil(raziel, 'boteRetalhador'),
      id: 'pancadaPoderosa',
      name: 'Pancada Poderosa',
      input: 'carga+dodge',
      description: 'Agacha, salta bons metros sobre a vítima e desce com os dois braços: ela é arremessada para longe. Quem esquiva ainda toma metade. Aguenta um golpe na preparação.',
      energyCost: 28,
      cooldown: 12,
      damage: 76,
      knockback: 9,
      element: 'morte',
      bleed: undefined,
      hitSound: 'heavyPunch',
      color: RED,
    },
    {
      // R2 + △ COMANDO (wiki: "com uma simples ordem, obriga uma criatura próxima a obedecer") — a ordem do Juan
      ...abil(juan, 'perturbacao'),
      id: 'comandoCarnical',
      input: 'block+carga',
      name: 'Comando',
      description: 'Uma ordem que entra na cabeça de quem está perto: "PARE!" (paralisa), "VENHA!" (puxa) ou "AJOELHE!" (derruba).',
      color: RED,
    },
  ],

  // ESPECIAL CONTROLE ABSOLUTO (wiki "Carniçal Preto da Morte": "Seu controle sobre suas vítimas é absoluto, as fazendo
  // atacar seus próprios companheiros [...] ou então atacarem a si mesmas, como na morte de Brúlio"; quem é controlado
  // chora Lodo). Frio: não corre — chega devagar, o Símbolo Espiral acende, o alvo trava olhando e se golpeia com os
  // PRÓPRIOS golpes; no fim, UMA Garra da Morte ("golpes precisos e frios [...] em poucos e velozes movimentos") e o
  // alvo sai LENTO. PROPOSTA: o nome (tirado do texto da wiki) e os números. Antes: a sequência de garras do Raziel.
  special: {
    name: 'Controle Absoluto',
    banner: 'Não olhe para a espiral.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: RED,
    sound: 'specialStart',
    prepare: { anim: 'gaze', time: 0.5 },
    dash: { speed: 9, maxTime: 0.9, contact: 3.2 },
    standOff: 2.4,
    hits: [
      { t: 0.1, noHit: true, anim: 'gaze', dur: 0.85, victimAnim: 'stagger', sigil: true, tears: true },
      { t: 0.95, anim: 'gaze', dur: 0.45, share: 0.17, selfStrike: 0, push: 0, fx: { kind: 'punch', color: LODO }, sound: 'punch' },
      { t: 1.42, anim: 'gaze', dur: 0.45, share: 0.19, selfStrike: 1, push: 0, fx: { kind: 'punch', color: LODO }, sound: 'punch' },
      { t: 1.9, anim: 'gaze', dur: 0.5, share: 0.22, selfStrike: 2, push: 0, fx: { kind: 'punch', color: LODO }, sound: 'heavyPunch', call: 'CONTROLADO' },
      { t: 2.55, anim: 'db_rend', dur: 0.4, share: 0.42, closeIn: true, fx: { kind: 'claw', big: true, color: RED, color2: BONE }, sound: 'slashFinal', final: true, call: 'GARRA DA MORTE' },
    ],
    afterBuff: { type: 'curseSlow', name: 'LENTO', duration: 3, speedMult: 0.6 },
    shots: 'control',
    bannerAt: 0.2,
    length: 3.3,
    endReaction: { knockback: 3, lowLaunch: true },
  },

  // INSTINTO MORTAL (wiki: "quando ferido, abandona a postura controlada e revela sua verdadeira natureza: mais agressivo e
  // implacável, recorrendo constantemente à Hipnose Espiral") — mais rápido, mais forte e as habilidades voltam mais cedo
  awakening: {
    name: 'Instinto Mortal',
    banner: 'Instinto Mortal',
    type: 'awakenMode',
    ranged: { ...raziel.ranged, name: 'Investida Mortal', color: RED, element: 'morte', bleed: undefined },
    mult: 1.18, speedMult: 1.15, cdRate: 1.5, aura: 'smoke', color: RED, heal: 0.08,
  },

  passives: [
    // CORPO FECHADO (wiki: "imune a qualquer dano balístico; a única fraqueza é o crânio") — no jogo os tiros entram com
    // 40% (imunidade total anularia os atiradores do elenco)
    { type: 'closedBody', mult: 0.4 },
    // PROPOSTA DE JOGO (valores pedidos): 25% de chance, recarga interna de 12 s e um golpe durante o transe curto.
    { type: 'aggressorGaze', chance: 0.25, cooldown: 12, trance: 0.8, damage: 20 },
    { type: 'elementalAffinity', element: 'morte', mult: 1.1, resist: 0.85 },
  ],
};
