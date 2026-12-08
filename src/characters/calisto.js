// CALISTO BESATT (id: calisto) — SINAIS DO OUTRO LADO (1997, ~22 anos). Wiki "Calisto Besatt": agente da Ordo Realitas,
// criptologista e filologista, especialista em linguagens e consultor paranormal; aprendiz do ARNALDO e amigo do MORATO
// (os três num grupo secreto da Ordem para estudar o Outro Lado). Ocultista, trilha Criptologista do Oculto, afinidade
// com CONHECIMENTO. Sereno e calmo, viciado em CAFÉ (horário bagunçado, dorme se não toma), prefere anotar no PAPEL — as
// folhas presas na roupa. Em SDOL ele é o APOIO d'Os Cinco: o Biper que mandou se passando pelo Morato, o escritório
// secreto atrás da fornalha da Café's Pizzaria e a TRADUÇÃO DOS SINAIS dos Alheios. Ele não luta na campanha: o kit é
// PROPOSTA em cima desses fatos (punhos de quem não é lutador, as folhas dos Sinais, o café, a sala secreta).
// Visual (wiki): jovem, olhos AZUIS, cabelo RUIVO longo e ondulado com UMA TRANÇA do lado esquerdo, cavanhaque; camisa
// social bagunçada de gola folgada, BERMUDA e um casaco MARROM grande de pontas brancas, com papéis espalhados.
// A outra versão: calisto_enigma.js (Enigma do Medo, RB/LB na seleção). Fica ao lado do Arnaldo na seleção (dono).
// Modelo próprio do Blender (public/models/calisto.glb, tools/blender/char_calisto.py).
const GOLD = 0xe8b04a; // Conhecimento
const COFFEE = 0x8a5a32;

export default {
  id: 'calisto',
  name: 'CALISTO BESATT',
  model: 'calisto',
  color: '#d8873a',
  origin: 'Ordo Realitas',
  element: 'conhecimento',
  energyColor: GOLD,
  info: {
    weapon: 'As folhas com os Sinais traduzidos, os punhos e muito café',
    style: 'Apoio que estuda o adversário: decifra a guarda dele, atira os Sinais e some pela passagem secreta antes de apanhar',
    identity: 'Criptologista da Ordo Realitas, aprendiz do Arnaldo: quem traduziu os Sinais do Outro Lado para Os Cinco',
    tagline: 'Eu realmente não devia ter tomado tanto café.',
  },
  // não é lutador: um pouco mais lento e os golpes de perto mais fracos; compensa nos rituais e na leitura
  stats: { moveSpeed: 7.6, attackSpeed: 1.0 },
  anims: { idle: 'idle_fist', run: 'run', charge: 'charge', victory: 'vic_calisto', block: 'block' },
  chargeFx: { style: 'default', color: GOLD },
  dodge: { style: 'default', distance: 4.8 },

  // PROPOSTA: briga de quem passou a noite traduzindo — socos curtos e um empurrão para abrir espaço
  melee: {
    name: 'Punhos de Plantão',
    strikes: [
      { name: 'Soco Sonolento', anim: 'jab', dur: 0.28, active: [0.09, 0.16], damage: 20, range: 1.7, arc: 80, knockback: 0.8, lunge: 0.9, sound: 'punch', hitSound: 'punch' },
      { name: 'Direto', anim: 'cross', dur: 0.3, active: [0.1, 0.18], damage: 23, range: 1.8, arc: 80, knockback: 1.0, lunge: 0.9, sound: 'punch', hitSound: 'punch' },
      { name: 'Gancho Desajeitado', anim: 'hook_l', dur: 0.36, active: [0.13, 0.22], damage: 27, range: 1.8, arc: 110, knockback: 1.3, lunge: 0.8, sound: 'punch', hitSound: 'heavyPunch' },
      { name: 'Cafeína', anim: 'heavy_punch', dur: 0.58, active: [0.26, 0.36], damage: 52, range: 2.0, arc: 90, lunge: 1.3, finisher: 'launch', hitstop: 0.1, sound: 'heavyPunch', hitSound: 'heavyPunch', impactScale: 1.6 },
    ],
    up: { name: 'Uppercut', anim: 'uppercut', dur: 0.44, active: [0.15, 0.25], damage: 34, range: 1.8, arc: 100, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'punch', hitSound: 'heavyPunch' },
    down: { name: 'Pisão', anim: 'stomp', dur: 0.48, active: [0.2, 0.3], damage: 40, range: 1.9, arc: 130, lunge: 0.6, finisher: 'knockdown', sound: 'heavyPunch', hitSound: 'heavyPunch' },
    forward: { name: 'Empurrão', anim: 'shoulder_charge', dur: 0.44, active: [0.13, 0.25], damage: 32, range: 2.0, arc: 110, knockback: 3.2, motion: [{ t: [0, 0.22], fwd: 4.8, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Recuo e Cruzado', anim: 'cross', dur: 0.5, active: [0.28, 0.36], damage: 30, range: 1.9, arc: 80, knockback: 2.2, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.6 }], sound: 'punch', hitSound: 'heavyPunch' },
    side: { name: 'Gancho Largo', anim: 'hook_r', dur: 0.44, active: [0.14, 0.28], damage: 30, range: 2.0, arc: 220, knockback: 1.8, motion: [{ t: [0, 0.24], side: 2.4 }], sound: 'punch', hitSound: 'heavyPunch' },
    air: { name: 'Queda', anim: 'air_kick', dur: 0.44, active: [0.16, 0.32], damage: 34, range: 2.0, arc: 100, knockback: 3.2, slam: 16, vertical: 2.4, sound: 'swing', hitSound: 'heavyPunch' },
  },

  // □: os SINAIS DOS ALHEIOS (cânone: os símbolos que o Morato anotou e o Calisto traduziu). PROPOSTA: ele lê um em voz
  // alta e o Sinal voa como um sigilo de Conhecimento; dois seguidos
  ranged: {
    name: 'Sinais Traduzidos',
    type: 'projectile',
    anim: 'wave_punch',
    origin: 'handR',
    windup: 0.2,
    recovery: 0.28,
    count: 2,
    interval: 0.18,
    damage: 15,
    range: 18,
    speed: 30,
    radius: 0.4,
    spread: 0.04,
    knockback: 0.6,
    hitstun: 0.28,
    cooldown: 2.0,
    energyCost: 0,
    visual: 'mindSigil',
    color: GOLD,
    element: 'conhecimento',
    sound: 'ritual',
    hitSound: 'impact',
  },

  abilities: [
    {
      // cânone: passou a madrugada TRADUZINDO os Sinais que o Morato anotou. PROPOSTA: decifra o adversário como um código
      id: 'traducaoSinais',
      name: 'Tradução dos Sinais',
      input: 'carga+dodge', // △ + L2 / Y + LT
      type: 'analyze',
      buffType: 'decifrado',
      label: 'DECIFRADO (CALISTO)',
      description: 'Lê o adversário como os Sinais que traduziu: por 7 s ele recebe 25% a mais de dano dos golpes físicos e dos Sinais (□).',
      energyCost: 20,
      cooldown: 15,
      range: 16,
      duration: 7,
      takenMult: 1.25,
      takenKinds: ['melee', 'ranged'],
      color: GOLD,
    },
    {
      // cânone: o vício em café (dorme se não toma). PROPOSTA: uma xícara e o corpo acorda
      id: 'cafeForte',
      name: 'Café Forte',
      input: 'block+carga', // R2 + △ / RT + Y
      type: 'selfBuff',
      buffType: 'cafeForte',
      label: 'CAFÉ FORTE',
      anim: 'breath',
      animTime: 0.4,
      sound: 'ritual',
      description: 'Vira mais uma xícara: por 8 s ataca mais rápido, os Sinais (□) saem mais fortes e as esquivas voltam.',
      energyCost: 18,
      cooldown: 16,
      duration: 8,
      atkSpeed: 1.15,
      refillDodges: 2,
      rangedPatch: { damageMult: 1.2 },
      color: COFFEE,
      ai: { when: 'far', min: 4 },
    },
    {
      // cânone: o escritório SECRETO atrás da fornalha da Café's Pizzaria. PROPOSTA: some por uma passagem e reaparece
      id: 'passagemSecreta',
      name: 'Passagem Secreta',
      input: 'carga+jump', // △ + × / Y + A
      type: 'blink',
      description: 'Some por uma passagem secreta e reaparece: na direção do analógico ou, sem direção, ao lado do adversário já socando. Deixa papéis no ar onde estava.',
      energyCost: 18,
      cooldown: 8,
      distance: 6.5,
      flankDistance: 2.2,
      vanishTime: 0.18,
      color: GOLD,
      residue: 'sigil',
      strike: { range: 2.4, damage: 30, anim: 'dash_punch' },
    },
    {
      // cânone: o BIPER que ele mandou para Os Cinco se passando pelo Morato. PROPOSTA: o recado falso faz o adversário
      // atacar a hora errada — se ele bater na janela, o Calisto escapa e devolve pelas costas
      id: 'biperFalso',
      name: 'Biper Falso',
      input: 'block+jump', // R2 + × / RT + A
      type: 'falseAlliance',
      description: 'Ergue o Biper com um recado "do Morato". Se o adversário atacar nesse instante, ele escapa e aparece nas costas com um soco que não dá para defender. Se ninguém morder a isca, fica aberto.',
      energyCost: 18,
      cooldown: 12,
      window: [0.12, 1.0],
      recovery: 0.35,
      offerAnim: 'point',
      strikeAnim: 'heavy_punch',
      damage: 56,
      knockback: 2.4,
      hitstun: 0.7,
      stacks: 0,
      offerLabel: 'MENSAGEM DO MORATO',
      color: GOLD,
    },
  ],

  // SINAIS DECIFRADOS (PROPOSTA): termina a tradução no meio da luta e acha o ponto fraco escrito no próprio adversário
  special: {
    name: 'Sinais Decifrados',
    banner: 'Eu traduzi. Agora eu sei onde dói.',
    type: 'weakPoint',
    energyCost: 50,
    cooldown: 14,
    range: 9,
    damage: 250,
    heal: 0.15,
    color: GOLD,
    release: 'TRADUZIDO',
    sound: 'specialStart',
  },

  // a Barra de Transformação (PROPOSTA: o cânone não dá um poder de despertar ao Calisto de SDOL): CAFÉ DEMAIS — o
  // terceiro café da noite deixa tudo mais rápido, os rituais voltam antes e a leitura do combate não para
  awakening: {
    name: 'Café Demais',
    banner: 'Eu realmente não devia ter tomado tanto café.',
    type: 'awakenMode',
    anim: 'breath',
    mult: 1.1, affects: ['melee', 'ranged', 'ability'], cdRate: 1.35, speedMult: 1.12, takenMult: 0.92, heal: 0.1, aura: 'sigil', color: GOLD,
  },
  passives: [
    // Afinidade com Conhecimento (cânone): os rituais e os Sinais de Conhecimento batem mais
    { type: 'elementalAffinity', element: 'conhecimento', mult: 1.1 },
    // Criptologista do Oculto (cânone: a trilha) — PROPOSTA: cada golpe que ele DEFENDE vira uma marca de análise no
    // adversário (até 3), e o próximo golpe nele entra mais forte (a Leitura de Combate da Zuri)
    { type: 'combatReading', max: 3, per: 0.1 },
  ],
};
