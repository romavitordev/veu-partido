// MIA (id: mia) — ENIGMA DO MEDO, com o cão LUPI (pedido do dono, 2026-10-31: "MIA + LUPI, a protagonista e o
// cachorro, como dupla"). Notas de cânone em lore/MEMBROS.md (wiki "Mia" e "Lupi").
// Wiki "Mia": investigadora paranormal da Ordo Realitas, filha do Senhor Veríssimo; ESPECIALISTA, trilha Perseverante;
// habilidades ECLÉTICO e PERITO; o ritual IMERSÃO; os itens: a LANTERNA DE LUZ PARANORMAL (o Cristal Paranormal, a luz
// esverdeada que revela o Lodo e os E.C.O.S.), o RÁDIO DE CAPTAÇÃO ESPECIAL ("Rádio do Déjà Vu": volta para a posição
// de cinco segundos antes) e a ESPADA SOMBRIA (a lâmina preta de sombras que foi do Calisto). Depois do Outro Final de
// Enigma do Medo, as duas mechas brancas no cabelo.
// Wiki "Lupi": husky siberiano cruzado com vira-lata, branco e marrom, orelhas pontudas; MEDROSO com o paranormal, mas
// late para os monstros para proteger a Mia.
// PROPOSTA de jogo (marcada): o elemento, os números, o Lupi como companheiro no chão que se encolhe quando ela apanha,
// o latido que faz o adversário perder o passo, o Déjà Vu devolvendo parte da vida, o especial "Enigma do Medo" e o
// Despertar "O Outro Final".
import { LANTERN_GREEN, RADIO_BLUE } from '../models/miaProps.js';

const SHADOW = 0x6a3a9a; // a borda roxo-escura da Espada Sombria (o rastro do golpe)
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
    weapon: 'A Espada Sombria, a Lanterna de Luz Paranormal, o Rádio do Déjà Vu e o Lupi',
    style: 'Especialista ágil: cortes rápidos com a lâmina de sombras, a luz verde que ofusca, o rádio que a devolve para onde estava 5 s atrás e o Lupi latindo para proteger',
    identity: 'A Filha do Veríssimo: a investigadora que entrou no Perímetro atrás do pai, com o cachorro mais medroso da Ordem',
    tagline: 'Vem, Lupi. A gente não desiste.',
  },
  stats: { moveSpeed: 8.6, attackSpeed: 1.08 }, // leve e rápida (PROPOSTA)
  anims: { idle: 'idle_knife', run: 'run', charge: 'charge', victory: 'vic_mia', block: 'block_weapon' },
  chargeFx: { style: 'default', color: LANTERN_GREEN },
  dodge: { style: 'default', distance: 4.8 },
  // o LUPI anda do lado dela a luta inteira (combat/companion.js: ground, o cão não sobe no ombro); scared: quando ela
  // apanha, ele se encolhe e deita as orelhas (cânone: medroso); às vezes morde sozinho (a passiva companionAttack)
  companion: { kind: 'lupi', ground: true, scared: true, damage: 12, bleed: { dps: 2, duration: 1.5 }, element: 'conhecimento' },
  // o rastro dos últimos segundos, para o Déjà Vu (combat/miaPowers.js)
  trail: true,

  // a ESPADA SOMBRIA: cortes curtos e rápidos de uma mão (PROPOSTA a sequência)
  melee: {
    name: 'Espada Sombria',
    strikes: [
      { name: 'Corte de Sombra', anim: 'slash_h', dur: 0.26, active: [0.08, 0.16], damage: 24, range: 1.9, arc: 120, knockback: 0.8, lunge: 1.0, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW } },
      { name: 'Volta da Lâmina', anim: 'slash_h_back', dur: 0.28, active: [0.09, 0.17], damage: 25, range: 1.9, arc: 120, knockback: 0.9, lunge: 0.9, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, flip: true } },
      { name: 'Estocada', anim: 'thrust', dur: 0.3, active: [0.1, 0.18], damage: 28, range: 2.0, arc: 60, knockback: 1.3, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Chute Perseverante', anim: 'side_kick', dur: 0.34, active: [0.12, 0.21], damage: 28, range: 1.7, arc: 90, knockback: 1.8, lunge: 0.9, guardCrush: 10, sound: 'swing', hitSound: 'kick' },
      { name: 'A Sombra Fecha', anim: 'slash_finisher', dur: 0.56, active: [0.26, 0.38], damage: 52, range: 2.1, arc: 110, lunge: 1.4, finisher: 'launch', hitstop: 0.1, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.3, trail: { color: SHADOW, big: true } },
    ],
    up: { name: 'Sombra para Cima', anim: 'slash_up', dur: 0.42, active: [0.15, 0.26], damage: 34, range: 2.0, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, tilt: -1.3 } },
    down: { name: 'Lâmina no Chão', anim: 'knife_final', dur: 0.44, active: [0.15, 0.26], damage: 40, range: 1.9, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'bladeHit', impactScale: 1.3, trail: { color: SHADOW, roll: 1.4 } },
    forward: { name: 'Corrida pelo Perímetro', anim: 'thrust', dur: 0.42, active: [0.13, 0.24], damage: 32, range: 2.1, arc: 70, knockback: 2.4, motion: [{ t: [0, 0.22], fwd: 5.2, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW } },
    back: { name: 'Recua e Corta', anim: 'knife_evade', dur: 0.5, active: [0.28, 0.38], damage: 34, range: 1.9, arc: 100, knockback: 2.0, iframes: [0, 0.24], motion: [{ t: [0, 0.15], back: 2.4 }, { t: [0.18, 0.32], fwd: 2.6, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW, radius: 1.2, tilt: -0.2 } },
    side: { name: 'Giro de Sombra', anim: 'slash_h', dur: 0.4, active: [0.13, 0.25], damage: 28, range: 2.1, arc: 170, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.6 }], sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, wide: true } },
    air: { name: 'Sombra do Alto', anim: 'air_knife', dur: 0.42, active: [0.16, 0.3], damage: 32, range: 2.0, arc: 100, knockback: 3, slam: 15, vertical: 2.2, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, tilt: 1.3 } },
  },

  // □ LUZ PARANORMAL (cânone: a lanterna com o Cristal Paranormal, a luz esverdeada): um feixe curto de luz verde que
  // atravessa o ar e queima o que é paranormal (PROPOSTA o tiro)
  ranged: {
    name: 'Luz Paranormal',
    type: 'projectile',
    anim: 'point',
    origin: 'chest',
    windup: 0.2,
    recovery: 0.28,
    count: 1,
    interval: 0,
    damage: 22,
    range: 14,
    speed: 26,
    radius: 0.5,
    spread: 0,
    knockback: 0.8,
    hitstun: 0.38,
    cooldown: 1.2,
    energyCost: 0,
    visual: 'paranormalLight',
    color: LANTERN_GREEN,
    sound: 'blink',
    hitSound: 'drain',
  },

  abilities: [
    {
      // △ + ○ LUPI, PEGA! (PROPOSTA; o Lupi é cânone): ela aponta, o Lupi toma coragem, salta e morde
      id: 'lupiPega',
      name: 'Lupi, Pega!',
      input: 'carga+physical',
      type: 'gambaCall',
      description: 'O Lupi toma coragem, salta no adversário e morde (faz sangrar e para o adversário um instante). Precisa do adversário a até 8 m.',
      energyCost: 16,
      cooldown: 9,
      range: 8,
      damage: 26,
      stun: 0.3,
      bleed: { dps: 3, duration: 2 },
      label: 'O LUPI TE MORDEU',
      shout: 'LUPI, PEGA!',
      busy: 'O LUPI JÁ PULOU',
      element: 'conhecimento',
      ai: { when: 'far', min: 3, max: 8 },
    },
    {
      // △ + □ LANTERNA DE LUZ PARANORMAL (cânone: a luz verde do Cristal): ergue a lanterna na cara do adversário — quem
      // estiver olhando fica CEGO e parado um instante
      id: 'lanternaParanormal',
      name: 'Lanterna de Luz Paranormal',
      input: 'carga+ranged',
      type: 'photoFlash',
      description: 'Acende a Lanterna de Luz Paranormal na cara do adversário: quem estiver de frente e olhando fica CEGO por 1,4 s e ATORDOADO por 0,8 s.',
      energyCost: 18,
      cooldown: 12,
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
      // R2 + △ PERITO (cânone: +1d6 nos testes das perícias treinadas, gastando PE): por um tempo os golpes da lâmina e a
      // luz batem mais forte e saem mais rápido
      id: 'perito',
      name: 'Perito',
      input: 'block+carga',
      type: 'selfBuff',
      buffType: 'perito',
      label: 'PERITO',
      anim: 'breath',
      animTime: 0.4,
      sound: 'ritual',
      description: 'Concentra no que treinou: por 6 s a Espada Sombria e a Luz Paranormal batem 18% mais forte e ela ataca 10% mais rápido.',
      energyCost: 20,
      cooldown: 16,
      duration: 6,
      damageMult: 1.18,
      affects: ['melee', 'ranged'],
      atkSpeed: 1.1,
      color: LANTERN_GREEN,
      ai: { when: 'close' },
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

  // ENIGMA DO MEDO (PROPOSTA; specials/cinematicCombo.js): ela acende a lanterna, o LUPI agarra a perna do adversário e
  // ela fecha com a Espada Sombria
  special: {
    name: 'Enigma do Medo',
    banner: 'Lupi, comigo!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: LANTERN_GREEN,
    sound: 'specialStart',
    prepare: { anim: 'point', time: 0.4 },
    dash: { speed: 22, maxTime: 0.5, contact: 2.0 },
    standOff: 1.4,
    hits: [
      { t: 0.25, anim: 'point', dur: 0.4, share: 0.12, fx: { kind: 'punch' }, sound: 'blink', companion: 'O LUPI TE PEGOU', call: 'PRESO PELO LUPI', victimAnim: 'stagger', push: 0.02 },
      { t: 0.7, anim: 'slash_h', dur: 0.34, share: 0.16, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.06 },
      { t: 1.05, anim: 'slash_h_back', dur: 0.34, share: 0.16, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.06 },
      { t: 1.4, anim: 'thrust', dur: 0.34, share: 0.16, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.1 },
      { t: 1.95, anim: 'slash_finisher', dur: 0.5, share: 0.4, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'A GENTE NÃO DESISTE!' },
    ],
    bannerAt: 0.2,
    length: 2.9,
  },

  // O OUTRO FINAL (PROPOSTA; o Outro Final de Enigma do Medo e as mechas brancas são cânone): a Realidade se ajeita em
  // volta dela — tudo recarrega mais rápido, ela se cura aos poucos e bate mais forte até o fim do round
  awakening: {
    name: 'O Outro Final',
    banner: 'Eu escolho o outro final.',
    type: 'awakenMode',
    mult: 1.12, affects: ['melee', 'ranged', 'ability'], cdRate: 1.3, regen: 3, heal: 0.1, takenMult: 0.9, speedMult: 1.06, aura: 'flame', color: LANTERN_GREEN,
  },

  passives: [
    { type: 'companionAttack', chance: 0.22, interval: 7 }, // o Lupi morde sozinho às vezes (PROPOSTA)
  ],
};
