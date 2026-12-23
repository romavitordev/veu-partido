// DARA ALICE VENTURINI (id: dara) — Os Cinco, a MÉDICA DE CAMPO (pedido de 2026-10-31: completar Os Cinco). Wiki "Dara
// Alice Venturini": Especialista / Médica de Campo, sem afinidade paranormal; no cartão do grupo é o SUPORTE MÉDICO,
// "auxiliando e protegendo seus aliados", e uma ótima INVESTIGADORA. Itens da arte: a LANTERNA UV, o RADAR, o ALICATE,
// o WALKIE-TALKIE no braço e a BOLSA ENORME no ombro.
// Do cânone (RPG): Paramédico (cura um aliado), Eclético e Perito (testes de perícia), Dedicação (+PE).
// ARMA do cânone (wiki, Arsenal): a SUBMETRALHADORA vermelha e azul com o chaveiro de carinha sorrindo — ela a segura
// "caso fosse necessário" na caçada ao parasita. É o □.
// PROPOSTA de jogo (marcada): no corpo a corpo ela luta nos punhos, a lanterna UV cega (△ + □), a bolsa vira o especial e
// a Transformação "Ninguém Fica Pra Trás" (o luto dos Cinco pelo Voytek) — nada disso é cena da série.
// Elemento: Transmissão (a classificação anterior como Medo neutro estava errada).
import kian from './kian.js';

const CYAN = 0x2ab8c8;
const UV = 0x9a5aff;
const plain = (s, name) => {
  const { impactFx, ...rest } = s; // sem os sigilos do Kian: soco comum
  return { ...rest, name, damage: Math.round(s.damage * 1.15) };
};

export default {
  id: 'dara',
  name: 'DARA',
  model: 'dara',
  portrait: { anim: 'vic_dara', turn: 0.3 }, // na guarda as mangas dobradas cobriam a gola e a jaqueta caída
  color: '#2ab8c8',
  origin: 'Os Cinco',
  element: 'transmissao',
  energyColor: CYAN,
  info: {
    weapon: 'A submetralhadora vermelha e azul, os punhos, a lanterna UV e a bolsa enorme de primeiros socorros',
    style: 'Suporte que aguenta: cega com a lanterna, se cura no meio da luta e acha a brecha do adversário',
    identity: 'A médica de campo dos Cinco, a faixa ciano e as meias de cores diferentes',
    tagline: 'Fica parado que eu já te remendo.',
  },
  stats: { moveSpeed: 7.9, attackSpeed: 1.08 }, // leve e rápida (1,57 m)
  anims: { idle: 'idle_fist', run: 'run', charge: 'charge_fists', victory: 'vic_dara', block: 'block' },

  melee: {
    name: 'Punhos',
    strikes: kian.melee.strikes.map((s, i) => plain(s, ['Jab', 'Direto', 'Sequência rápida', 'Soco no corpo', 'Cruzado', 'Soco de bolsa'][i] || s.name)),
    up: plain(kian.melee.up, 'Gancho'),
    down: plain(kian.melee.down, 'Soco no chão'),
    forward: plain(kian.melee.forward, 'Avanço'),
    back: plain(kian.melee.back, 'Empurrão'),
    side: plain(kian.melee.side, 'Gancho em movimento'),
    air: plain(kian.melee.air, 'Soco aéreo'),
  },

  // □ SUBMETRALHADORA (cânone): rajada curta e espalhada — mais fraca que a metralhadora do Morato
  ranged: {
    name: 'Submetralhadora',
    description: 'A submetralhadora vermelha e azul do chaveiro de carinha sorrindo: rajada curta de 5 tiros.',
    type: 'projectile',
    anim: 'shoot_rifle',
    showProp: 'smg',
    windup: 0.22,
    recovery: 0.3,
    count: 5,
    interval: 0.075,
    damage: 8, // por tiro (rajada = 40)
    range: 24,
    speed: 80,
    radius: 0.22,
    spread: 0.06,
    knockback: 0.5,
    hitstun: 0.14,
    cooldown: 2.6,
    energyCost: 0,
    visual: 'bullet',
    color: 0xffd27a,
    sound: 'm4',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ LANTERNA UV (o item da arte): o facho na cara — cego quem estiver de frente e olhando
      id: 'lanternaUV',
      name: 'Lanterna UV',
      input: 'carga+ranged',
      type: 'photoFlash',
      description: 'Acende a lanterna UV na cara do adversário: quem estiver à frente e olhando para ela fica CEGO por 1,4 s (a guarda cai) e ATORDOADO por 0,8 s, e todo inimigo menor no facho fica parado. De costas ou esquivando na hora, escapa.',
      energyCost: 10,
      cooldown: 7,
      windup: 0.26,
      step: 1.5,
      range: 8,
      arc: 70,
      lookArc: 110,
      blind: 1.4,
      color: UV,
      ai: { when: 'far', min: 2 },
    },
    {
      // △ + ○ PARAMÉDICO (cânone: "cura 2d10 pontos de vida de um aliado") — na luta, nela mesma (no coop, no amigo perto).
      // PROPOSTA (v6.5.0): além da cura, deixa o paciente PROTEGIDO — o golpe que o derrubaria o deixa com 1 de vida
      id: 'paramedico',
      name: 'Paramédico',
      input: 'carga+physical',
      type: 'paramedic',
      description: 'Abre a bolsa e remenda o paciente (ela mesma; no coop, o amigo perto): recupera vida por 2 s e fica PROTEGIDO por 6 s — o golpe que o derrubaria o deixa com 1 de vida (uma vez por round). Apanhar no meio não cancela.',
      energyCost: 25,
      cooldown: 20,
      heal: 150,
      duration: 2.0,
      guard: 6,
      guardLabel: 'PROTEGIDA (PARAMÉDICO)',
      saveLabel: 'NINGUÉM CAI HOJE!',
      guardShout: 'TÔ AQUI!',
      style: 'mist',
      color: CYAN,
      ai: { when: 'hurt' },
    },
    {
      // △ + L2 OLHO DE INVESTIGADORA (cânone: "uma ótima investigadora"; Perito/Eclético) — acha a brecha
      id: 'olhoInvestigadora',
      name: 'Olho de Investigadora',
      input: 'carga+dodge',
      type: 'analyze',
      buffType: 'investigada',
      label: 'INVESTIGADA (DARA)',
      description: 'Liga o radar, observa e acha onde dói: por 7 s o adversário recebe 30% a mais de dano dos golpes físicos e do especial.',
      energyCost: 20,
      cooldown: 16,
      range: 14,
      duration: 7,
      takenMult: 1.3,
      takenKinds: ['melee', 'special'],
      color: CYAN,
    },
  ],

  // ESPECIAL RACHA (wiki "Dara Alice Venturini": a motorista fixa dos Cinco; segura a van quando a van preta bate neles
  // na estrada e ganha um racha contra um rapaz de carro). Ela pega o volante da van: atropela, faz o cavalo de pau e
  // volta na segunda passada; no fim pula da cabine (specials/racha.js). PROPOSTA: a cena e os números. Antes: Bolsa de
  // Emergência (socos e chutes).
  special: {
    name: 'Racha',
    banner: 'Segura o volante!',
    type: 'racha',
    energyCost: 50,
    cooldown: 14,
    color: CYAN,
    loop: 6.5, // o raio máximo dos laços (encolhe até caber entre as paredes)
    speed: 24,
    shares: [0.3, 0.3, 0.4], // as três passadas por cima do alvo
  },

  // TRANSFORMAÇÃO NINGUÉM FICA PRA TRÁS (proposta): a médica que não larga mais ninguém — mais rápida, as habilidades
  // voltam mais cedo e ela se recupera aos poucos enquanto dura
  awakening: {
    name: 'Ninguém Fica Pra Trás',
    banner: 'Ninguém Fica Pra Trás',
    type: 'awakenMode',
    anim: 'charge_fists',
    mult: 1.12, speedMult: 1.12, cdRate: 1.6, aura: 'smoke', color: CYAN, heal: 0.12,
  },

  passives: [
    // PROPOSTA (balanço): Médica de Campo — sabe cair e se proteger; segura 14% do dano físico e de tiro
    { type: 'resistant', kinds: ['melee', 'ranged'], mult: 0.86 },
    // DEDICAÇÃO (cânone do RPG: "+PE e o limite de PE por turno aumenta"; PROPOSTA v6.5.0: virou passiva — antes era
    // um buff que repetia a Linha de Frente): a sanidade volta 30% mais rápido
    { type: 'dedicacao', name: 'Dedicação', energyRegen: 1.3 },
  ],
};
