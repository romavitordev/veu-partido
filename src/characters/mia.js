// MIA (id: mia) — ENIGMA DO MEDO, com o cão LUPI (pedido do dono, 2026-10-31: "MIA + LUPI, a protagonista e o
// cachorro, como dupla"). Notas de cânone em lore/MEMBROS.md (wiki "Mia", "Lupi", "Profecia do Desassombrado" e
// "Enigma do Medo/Conquistas").
// v6.0.0 (dono, 2026-12-06: "a transformação da Mia não está fiel ao cânone, e os poderes estão muito padrões, nada
// realmente fiel ao jogo Enigma do Medo") — o kit refeito pelo que ela FAZ no jogo:
//  - o PÉ DE CABRA vermelho é a arma dela ("uma arma que ela sentia que usaria pela investigação inteira"; a conquista
//    "Pé de Cabra, Jogo Bom"): os golpes são com ele; a PISTOLA ("arma de fogo padrão"; é com ela que salva o pai na
//    Catedral) no □;
//  - NOCAUTE FURTIVO: no jogo ela "se esgueira por trás da criatura" de lanterna apagada e nocauteia com o pé de cabra
//    (conquista "O Grito");
//  - LANTERNA UV: a luz UV ENVELHECE o que toca (a árvore de Lodo e a estante apodrecem e quebram no pé de cabra; o lago
//    de Lodo solidifica) — aqui o adversário envelhece: fica lento e frágil;
//  - LANTERNA DE LUZ PARANORMAL: a luz verde do Cristal que revela os E.C.O.S. e mexe com o Lodo;
//  - RÁDIO DO DÉJÀ VU: volta para onde estava 5 s antes;
//  - o LUPI: medroso, mas late para os monstros e segue o cheiro;
//  - o especial RITUAL DE IMERSÃO (o ritual que ela aprende ao Transcender e que leva ao Outro Final);
//  - a TRANSFORMAÇÃO é O OUTRO FINAL: as duas mãos gigantes do Enigma do Medo a apagam da Realidade, o Lupi — o único
//    que lembra dela — a traz de volta pela Imersão, e ela volta com as MECHAS BRANCAS e o INTERVENTUS (a espada de
//    sombras do Calisto que aparece e some no ar) — forms/mia_outro_final.js.
// Wiki "Lupi": husky siberiano cruzado com vira-lata, branco e marrom, orelhas pontudas; MEDROSO com o paranormal.
// PROPOSTA de jogo (marcada): o elemento, os números, o que cada luz faz NA LUTA (envelhecer = lento e frágil), o
// Déjà Vu devolvendo parte da vida e a coreografia dos especiais.
import { LANTERN_GREEN, RADIO_BLUE } from '../models/miaProps.js';

const CROW = 0xb82a20; // o vermelho do pé de cabra (o rastro do golpe)
const UV = 0x8a4dff; // a luz UV
const LUPI = 0xf2eee6;
const RED = '#d0582a'; // o cabelo ruivo

export default {
  id: 'mia',
  name: 'MIA',
  model: 'mia',
  color: RED,
  origin: 'Ordo Realitas', // a filha do líder da Ordem (cânone); protagonista de Enigma do Medo
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone): a investigadora que resolve enigmas
  energyColor: LANTERN_GREEN,
  info: {
    weapon: 'O Pé de Cabra, a Pistola, a Lanterna UV, a Lanterna de Luz Paranormal, o Rádio do Déjà Vu e o Lupi',
    style: 'Investigadora do Perímetro: pé de cabra e pistola, chega por trás para o nocaute, envelhece o adversário com a luz UV e volta 5 s no tempo com o rádio',
    identity: 'A Filha do Veríssimo: a investigadora que entrou no Perímetro atrás do pai, com o cachorro mais medroso da Ordem',
    tagline: 'Vem, Lupi. A gente não desiste.',
  },
  stats: { moveSpeed: 8.6, attackSpeed: 1.04 }, // leve e rápida (PROPOSTA)
  anims: { idle: 'idle_knife', run: 'run', charge: 'charge', victory: 'vic_mia', block: 'block_weapon' },
  chargeFx: { style: 'default', color: LANTERN_GREEN },
  dodge: { style: 'default', distance: 4.8 },
  // o LUPI anda do lado dela a luta inteira (combat/companion.js: ground, o cão não sobe no ombro); scared: quando ela
  // apanha, ele se encolhe e deita as orelhas (cânone: medroso); às vezes morde sozinho (a passiva companionAttack)
  companion: { kind: 'lupi', ground: true, scared: true, damage: 15, bleed: { dps: 2, duration: 1.5 }, element: 'conhecimento' },
  // o rastro dos últimos segundos, para o Déjà Vu (combat/miaPowers.js)
  trail: true,

  // o PÉ DE CABRA (cânone): pancadas secas, mais pesadas que rápidas (PROPOSTA a sequência)
  melee: {
    name: 'Pé de Cabra',
    strikes: [
      { name: 'Pé de Cabra, Jogo Bom', prop: 'crowbar', anim: 'slash_h', dur: 0.28, active: [0.09, 0.17], damage: 25, range: 1.8, arc: 110, knockback: 0.9, lunge: 1.0, sound: 'swing', hitSound: 'metalPunch', trail: { color: CROW } },
      { name: 'Volta da Barra', prop: 'crowbar', anim: 'slash_h_back', dur: 0.3, active: [0.1, 0.18], damage: 26, range: 1.8, arc: 110, knockback: 1.0, lunge: 0.9, sound: 'swing', hitSound: 'metalPunch', trail: { color: CROW, flip: true } },
      { name: 'Ponta na Costela', prop: 'crowbar', anim: 'thrust', dur: 0.3, active: [0.1, 0.18], damage: 27, range: 1.9, arc: 60, knockback: 1.3, lunge: 1.2, guardCrush: 8, sound: 'swing', hitSound: 'punch' },
      { name: 'Chute Perseverante', prop: 'crowbar', anim: 'side_kick', dur: 0.34, active: [0.12, 0.21], damage: 28, range: 1.7, arc: 90, knockback: 1.8, lunge: 0.9, guardCrush: 10, sound: 'swing', hitSound: 'kick' },
      { name: 'Quebra a Tábua', prop: 'crowbar', anim: 'slash_finisher', dur: 0.58, active: [0.27, 0.39], damage: 54, range: 2.0, arc: 110, lunge: 1.4, finisher: 'launch', hitstop: 0.12, guardCrush: 16, sound: 'slashFinal', hitSound: 'metalPunch', impactScale: 1.4, trail: { color: CROW, big: true } },
    ],
    up: { name: 'Alavanca', prop: 'crowbar', anim: 'slash_up', dur: 0.42, active: [0.15, 0.26], damage: 34, range: 1.9, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'metalPunch', trail: { color: CROW, tilt: -1.3 } },
    // de cima para baixo, como nas tábuas da porta da Mansão Strach (derruba)
    down: { name: 'As Tábuas da Mansão', prop: 'crowbar', anim: 'knife_final', dur: 0.48, active: [0.16, 0.28], damage: 42, range: 1.9, arc: 110, lunge: 1, finisher: 'knockdown', otg: true, guardCrush: 14, sound: 'swing', hitSound: 'metalPunch', impactScale: 1.4, trail: { color: CROW, roll: 1.4 } },
    forward: { name: 'Corrida pelo Perímetro', prop: 'crowbar', anim: 'thrust', dur: 0.42, active: [0.13, 0.24], damage: 32, range: 2.0, arc: 70, knockback: 2.4, motion: [{ t: [0, 0.22], fwd: 5.2, stopClose: true }], sound: 'swing', hitSound: 'metalPunch', trail: { color: CROW } },
    back: { name: 'Recua e Bate', prop: 'crowbar', anim: 'knife_evade', dur: 0.5, active: [0.28, 0.38], damage: 34, range: 1.9, arc: 100, knockback: 2.0, iframes: [0, 0.24], motion: [{ t: [0, 0.15], back: 2.4 }, { t: [0.18, 0.32], fwd: 2.6, stopClose: true }], sound: 'swing', hitSound: 'metalPunch', trail: { color: CROW, radius: 1.2, tilt: -0.2 } },
    side: { name: 'Giro da Barra', prop: 'crowbar', anim: 'slash_h', dur: 0.4, active: [0.13, 0.25], damage: 28, range: 2.0, arc: 170, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.6 }], sound: 'swing', hitSound: 'metalPunch', trail: { color: CROW, wide: true } },
    air: { name: 'Pancada do Alto', prop: 'crowbar', anim: 'air_knife', dur: 0.42, active: [0.16, 0.3], damage: 32, range: 1.9, arc: 100, knockback: 3, slam: 15, vertical: 2.2, sound: 'swing', hitSound: 'metalPunch', trail: { color: CROW, tilt: 1.3 } },
  },

  // □ PISTOLA (arsenal da Mia, cânone: "arma de fogo padrão"): o Interventus some, ela saca a pistola e dá dois tiros
  ranged: {
    name: 'Pistola',
    type: 'projectile',
    anim: 'point',
    showProp: 'pistol',
    hideProp: 'crowbar',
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
      // △ + ○ NOCAUTE FURTIVO (cânone: "se esgueira por trás da criatura" de lanterna apagada e a neutraliza com o pé de
      // cabra): some no escuro, sai pelas costas do adversário e desce a barra. Pelas costas de quem não a viu chegar:
      // NOCAUTE (atordoa). PROPOSTA os números.
      id: 'nocauteFurtivo',
      name: 'Nocaute Furtivo',
      input: 'carga+physical',
      type: 'stealthTakedown',
      description: 'Apaga a lanterna, some no escuro e sai pelas costas do adversário (até 9 m) descendo o pé de cabra: 30 de dano e NOCAUTE (atordoado 1,2 s). Se ele estiver defendendo, só bate na guarda.',
      energyCost: 20,
      cooldown: 11,
      range: 9,
      damage: 30,
      stun: 1.2,
      hide: 0.35,
      label: 'NOCAUTE',
      color: CROW,
      element: 'conhecimento',
      ai: { when: 'far', min: 2, max: 9 },
    },
    {
      // △ + □ LANTERNA UV (cânone: a luz UV envelhece o que toca — a madeira apodrece e quebra no pé de cabra, o Lodo
      // solidifica): o feixe roxo ENVELHECE o adversário — mais lento e mais frágil ao pé de cabra (PROPOSTA o efeito)
      id: 'lanternaUV',
      name: 'Lanterna UV',
      input: 'carga+ranged',
      type: 'uvLight',
      description: 'Aponta a Lanterna UV: quem estiver no feixe (até 8 m) ENVELHECE por 5 s — anda 25% mais devagar e leva 20% a mais dos golpes de perto (o pé de cabra quebra o que a luz apodreceu).',
      energyCost: 16,
      cooldown: 12,
      windup: 0.2,
      range: 8,
      arc: 50,
      duration: 5,
      speedMult: 0.75,
      takenMult: 1.2,
      damage: 8,
      color: UV,
      ai: { when: 'mid', min: 2, max: 8 },
    },
    {
      // △ + L2 DÉJÀ VU (cânone: o Rádio de Captação Especial a devolve para onde estava 5 s antes): some na estática azul e
      // reaparece lá; PROPOSTA: volta metade da vida perdida nesses 5 s
      id: 'dejaVu',
      name: 'Déjà Vu',
      input: 'carga+dodge',
      type: 'dejaVu',
      description: 'Liga o Rádio do Déjà Vu: some na estática e volta para onde estava 5 s atrás, intocável no salto, recuperando metade da vida que perdeu nesses 5 s.',
      energyCost: 24,
      cooldown: 14,
      back: 5,
      restore: 0.5,
      time: 0.45,
      shout: 'Já vivi isso...',
      color: RADIO_BLUE,
      ai: { when: 'hurt' },
    },
    {
      // R2 + △ LANTERNA DE LUZ PARANORMAL (cânone: a luz verde do Cristal Paranormal, que revela os E.C.O.S. e mexe com o
      // Lodo): na cara do adversário — quem estiver olhando fica cego e parado; e a luz REVELA quem estava escondido
      id: 'lanternaParanormal',
      name: 'Lanterna de Luz Paranormal',
      input: 'block+carga',
      type: 'photoFlash',
      description: 'Acende a luz verde do Cristal Paranormal na cara do adversário: quem estiver de frente e olhando fica CEGO por 1,4 s e ATORDOADO por 0,8 s.',
      energyCost: 18,
      cooldown: 13,
      windup: 0.25,
      step: 1.2,
      range: 8,
      arc: 80,
      lookArc: 110,
      blind: 1.4,
      flashStun: 0.8,
      color: LANTERN_GREEN,
      ai: { when: 'far', min: 2 },
    },
    {
      // R2 + × LUPI, LATE! (cânone: medroso, mas late para os monstros para proteger a Mia): o Lupi pula na frente dela e
      // late; quem estiver no cone perde o passo e é empurrado
      id: 'lupiLate',
      name: 'Lupi, Late!',
      input: 'block+jump',
      type: 'lupiBark',
      description: 'O Lupi pula na frente dela e late com tudo: quem estiver na frente (até 4,5 m) é empurrado e fica ATORDOADO de medo por 0,6 s. Quem estiver defendendo só é empurrado.',
      energyCost: 18,
      cooldown: 12,
      windup: 0.3,
      range: 4.5,
      arc: 80,
      damage: 10,
      knockback: 2.6,
      stun: 0.6,
      hitLabel: 'AU! AU!',
      shout: 'Late, Lupi!',
      color: LUPI,
      element: 'conhecimento',
      ai: { when: 'close' },
    },
  ],

  // RITUAL DE IMERSÃO (cânone: o ritual que ela aprende ao Transcender, com a Marca do Medo no centro, e que usa nas
  // lápides com a ajuda do Lupi; PROPOSTA a coreografia): o símbolo se acende debaixo do adversário, ele fica preso na
  // memória, o Lupi segue o cheiro e o agarra, ela desce o pé de cabra e fecha com dois tiros da pistola
  special: {
    name: 'Ritual de Imersão',
    banner: 'Apenas você pode fazer isso.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: LANTERN_GREEN,
    sound: 'ritual',
    prepare: { anim: 'concentrate', time: 0.45 },
    dash: { speed: 22, maxTime: 0.5, contact: 2.0 },
    standOff: 1.4,
    hits: [
      { t: 0.25, anim: 'point', dur: 0.4, share: 0.12, fx: { kind: 'punch' }, sound: 'bark', companion: 'O LUPI SEGUIU O CHEIRO', call: 'PRESO NA MEMÓRIA', victimAnim: 'stagger', push: 0.02 },
      { t: 0.7, anim: 'slash_h', dur: 0.34, share: 0.15, fx: { kind: 'smash' }, sound: 'metalPunch', push: 0.06 },
      { t: 1.05, anim: 'slash_h_back', dur: 0.34, share: 0.15, fx: { kind: 'smash' }, sound: 'metalPunch', push: 0.06 },
      { t: 1.45, anim: 'point', dur: 0.3, share: 0.14, fx: { kind: 'punch' }, sound: 'rifleShot', props: [['crowbar', false], ['pistol', true]], push: 0.08 },
      { t: 1.75, anim: 'point', dur: 0.3, share: 0.14, fx: { kind: 'punch' }, sound: 'rifleShot', push: 0.08 },
      { t: 2.2, anim: 'slash_finisher', dur: 0.5, share: 0.3, fx: { kind: 'smash', big: true }, sound: 'slashFinal', props: [['pistol', false], ['crowbar', true]], closeIn: true, quake: true, final: true, shout: 'A GENTE NÃO DESISTE!' },
    ],
    bannerAt: 0.2,
    length: 3.1,
  },

  // A TRANSFORMAÇÃO — O OUTRO FINAL (cânone, "Profecia do Desassombrado"): as duas mãos gigantes do Enigma do Medo a
  // apagam da Realidade, o Lupi — o único que lembra dela — a traz de volta pela Imersão, e ela volta com as duas
  // mechas brancas e o Interventus (forms/mia_outro_final.js; a cena em combat/specials/maskTransform.js, 'outroFinal')
  awakening: {
    name: 'O Outro Final',
    banner: 'Eu escolho o outro final.',
    type: 'maskTransform',
    scene: 'outroFinal',
    form: 'mia_outro_final',
    formBanner: 'O OUTRO FINAL',
    sound: 'powerUp',
    tint: 0xf4f2ee,
    duration: 0, // até o fim do round
    color: 0xf4f2ee,
    redAura: false,
  },

  passives: [
    // o Lupi morde sozinho quando ela acerta de perto (PROPOSTA). v6.8 (dono, 2026-12-12: "melhore o Lupi"): mais presente
    // na luta — de 22% a cada 7 s para 35% a cada 5 s, e a mordida de 12 para 15
    { type: 'companionAttack', chance: 0.35, interval: 5 },
  ],
};
