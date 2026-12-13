// DAMIR LUKIC NO HEXATOMBE (id: damir_hexatombe) — o SACRIFÍCIO DOS VAMPIROS, o "Sacrifício da Culpa" (pedido do dono,
// 2026-12-12: "adicionar o Caíto e o Damir de Hexatombe como sacrifícios em seus respectivos times do hexatombe, criar
// uma classe só para os Sacrifícios"). É um cartão próprio, na equipe dos Vampiros; o Damir de Calamidade segue nos
// Escriptas (damir.js), e os rituais que ele já sabia vêm de lá.
// Wiki "Damir Lukic" (seção Hexatombe, lida em 2026-12-12) e as artes "Arte Damir Lukic em Hexatombe" e "Arte Completa
// Portrait de Damir em Hexatombe":
//   escolhido pelo Diabo (no corpo do Henri) como sacrifício; materializado na Igreja dos Vampiros e trancado na DAMA DA
//   CULPA (a dama de ferro que é sarcófago e prisão); torturado todo dia — os Vampiros o perfuram para beber o sangue
//   dele; só a Alvira fala com ele, oferece a CONFISSÃO e o próprio SANGUE (no 4º dia, fraco de fome e sede, ele bebe e
//   confessa: "achava que era mais forte e poderoso do que realmente era"); quando o sino toca, a absolvição — é solto e
//   devorado na ceia, e o Estigma da Culpa passa para o Raziel.
//   Aparência: cortes e machucados pelo corpo todo, a grande FERIDA do ESTIGMA DA CULPA no peito, a cicatriz de
//   Calamidade cruzando o rosto, a BOINA do Boris (homenagem ao irmão), o BLAZER ROXO aberto e rasgado sem a camisa, a
//   calça escura em farrapos nas canelas, DESCALÇO, a COLEIRA de ferro cheia de espinhos com a corrente pendurada, o
//   antebraço esquerdo enfaixado e a BENGALA.
// PROPOSTA de jogo (marcada): os números, a bengala cansada, a Dama da Culpa como defesa que perfura, o Sangue da Alvira,
// a Penitência, o especial e a Transformação.
import damir from './damir.js';

const GOLD = 0xf2c230; // os sigilos de Conhecimento
const BLOOD = 0x9a0e18;
const PURPLE = 0x5a3a7a;
const ab = (id, o = {}) => ({ ...damir.abilities.find((a) => a.id === id), ...o });
// a bengala de um homem preso e faminto: os mesmos golpes do Damir, um pouco mais lentos e fracos
const tired = (s) => ({ ...s, damage: Math.round(s.damage * 0.94) });
const M = damir.melee;

export default {
  id: 'damir_hexatombe',
  name: 'DAMIR LUKIC',
  cardName: 'DAMIR (HEXATOMBE)',
  model: 'damir_hexatombe',
  color: '#8a3a9a',
  origin: 'Vampiros', // a equipe do Hexatombe que o guardava (a Igreja Antiga)
  teams: ['Sacrifícios'], // a classe dos estigmados do Hexatombe (config/teams.js)
  sacrifice: { stigma: 'da Culpa', team: 'Vampiros' },
  element: 'conhecimento',
  energyColor: GOLD,
  info: {
    weapon: 'A bengala de castão de prata e os rituais que sobraram',
    style: 'Ocultista ferido: bengala cansada, ordens que derrubam, a Dama da Culpa como abrigo e o sangue da Alvira para aguentar',
    identity: 'O sacrifício dos Vampiros, preso na Dama da Culpa',
    tagline: 'Eu achava que eu era forte.',
  },
  stats: { moveSpeed: 7.2, attackSpeed: 1.0 },
  anims: { idle: 'idle_damir_hex', run: 'run', charge: 'charge', victory: 'vic_damir_hex', block: 'block_weapon' },
  chargeFx: { style: 'default', color: GOLD },
  dodge: { style: 'default', distance: 4.4 },

  melee: {
    ...M,
    name: 'Bengala de Prata',
    strikes: M.strikes.map(tired),
    up: tired(M.up), down: tired(M.down), forward: { ...tired(M.forward), name: 'Tropeço para a frente' }, back: tired(M.back), side: { ...tired(M.side), name: 'Giro do blazer rasgado' }, air: tired(M.air),
  },

  ranged: { ...damir.ranged }, // Cartas do Destino (o ritual que ele já sabia)

  abilities: [
    ab('perturbacao', { id: 'perturbacaoHex', input: 'carga+ranged', description: 'A voz rouca ainda manda: "SENTA!". O alvo perto ajoelha na hora e fica parado por um instante.' }),
    ab('blackout', { id: 'blackoutHex', input: 'carga+physical' }),
    {
      // A DAMA DA CULPA (cânone: a dama de ferro dos Vampiros, sarcófago e prisão do sacrifício; os Vampiros o perfuravam
      // para beber): a dama fecha em volta dele — nada o atinge — e ao abrir, os espinhos de dentro furam quem estiver
      // perto; ele também sangra um pouco
      id: 'damaDaCulpa',
      name: 'Dama da Culpa',
      input: 'carga+dodge', // △ + L2 / Y + LT
      type: 'ironMaiden',
      description: 'A dama de ferro fecha em volta dele: 1,6 s intocável. Ao abrir, os espinhos de dentro furam quem estiver perto (e um pouco ele mesmo).',
      energyCost: 26,
      cooldown: 18,
      duration: 1.6,
      radius: 2.6,
      damage: 70,
      selfCost: 20,
      bleed: { dps: 6, duration: 3 },
      color: 0x6a6460,
      ai: { when: 'hurt' },
    },
    {
      // O SANGUE DA ALVIRA (cânone: fraco de fome e sede, bebe o sangue que ela oferecia): cura e o sangue fecha os cortes
      id: 'sangueAlvira',
      name: 'Sangue da Alvira',
      input: 'block+jump', // R2 + × / RT + A
      type: 'agingHeal',
      description: 'Bebe o sangue que a Alvira oferecia: recupera vida em instantes e o sangue para de escorrer.',
      energyCost: 28,
      cooldown: 24,
      heal: 95,
      duration: 2.2,
      style: 'mist',
      cleanse: true, // o sangue para de escorrer
      color: BLOOD,
      ai: { when: 'hurt' },
    },
    ab('embaralharDamir', { id: 'embaralharHex', input: 'block+carga' }),
  ],

  // A CONFISSÃO (o ep. 8: ele confessa à Alvira e espera o sino): o especial próprio, combat/specials/sacrificeSpecials.js
  special: {
    name: 'Confissão',
    banner: 'Eu achava que eu era forte... que eu era poderoso.',
    type: 'damirConfession',
    energyCost: 50,
    cooldown: 14,
    color: GOLD,
    sound: 'specialStart',
    range: 9,
    windup: 0.55,
    missRecovery: 0.6,
    length: 3.4,
  },

  // O ESTIGMA DA CULPA (a ferida no peito abre e brilha dourada e vermelha): mais forte até o fim do round (PROPOSTA)
  awakening: {
    name: 'Sacrifício da Culpa',
    banner: 'A verdade é que eu não tinha nada.',
    type: 'awakenMode',
    mult: 1.14, affects: ['melee', 'ability', 'special', 'ranged'], cdRate: 1.35, energyRegenMult: 1.3, aura: 'blood', color: BLOOD, heal: 0.12,
  },

  passives: [
    { type: 'stigma', below: 0.35, mult: 1.15 }, // O ESTIGMA (classe Sacrifício)
    { type: 'precognition' }, // da ficha
    // PENITÊNCIA (cânone: torturado todo dia, perfurado para beberem o sangue): apanhar devolve um pouco de sanidade
    { type: 'masochist', name: 'Penitência', ratio: 0.12 },
  ],
};
