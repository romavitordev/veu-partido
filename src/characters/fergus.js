// FERGUS (id: fergus) — A VIGÍLIA (Treb Ciach, Irlanda, 890). Pedido do dono (2026-11-28): "fechar a grade da Vigília
// com 9". Notas de cânone em lore/A-VIGILIA.md.
// Wiki "Fergus": 22 anos, o IRMÃO MAIS NOVO do Bran ("Corvinho", "Pequeno Corvo"); o VIGIA DIURNO de Treb Ciach; salvou
// o Gwayne no ep. 1; morreu no ep. 3 protegendo o Bran de uma Assombração. Ansioso e inseguro, mas sempre tentando tomar
// a frente; sabia LER E ESCREVER (raro em 890). Fala: "CUIDADO, BRAN!". Habilidade da ficha: GUARDIÃO (quando um inimigo
// ataca um aliado perto, vira o alvo do ataque). Arsenal: a ESPADA PEQUENA com bainha de couro e o ESCUDO PEQUENO de
// metal com borda de madeira e umbo.
// Visual (cânone): baixo, RUIVO de cabelo curto e cacheado, muitas SARDAS; o manto preto com franjas e capuz, o broche
// de argola e o remendo xadrez azul no ombro; a túnica escura com barras azuis; as mangas e as faixas das canelas
// brancas e azuis; a espada na bainha na frente do cinto, o escudo pendurado do lado e as penas azuis.
// PROPOSTA de jogo (marcada): o elemento, as sequências de espada e escudo, a pedrada, os números, o especial
// "Cuidado, Bran!" e a Transformação "Assombração de Fergus" (forms/fergus_assombracao.js; a arte é cânone, o kit não).
const STEEL = 0xccc8c2;
const SKY = 0x6a9ac8; // o azul das mangas, das faixas e das penas
const INK = 0x3a4a6a; // a tinta das anotações (ele sabia escrever)

export default {
  id: 'fergus',
  name: 'FERGUS',
  model: 'fergus',
  color: '#6a9ac8',
  origin: 'A Vigília',
  element: 'conhecimento', // PROPOSTA (sem afinidade no cânone): o único que sabia ler e escrever
  energyColor: SKY,
  info: {
    weapon: 'A espada pequena, o escudo pequeno de metal e as pedras do caminho',
    style: 'O caçula que se joga na frente: espada curta e rápida, o escudo segura o golpe e devolve, e ele corre para tomar a frente',
    identity: 'O vigia diurno de Treb Ciach, o irmão mais novo do Bran',
    tagline: 'Cuidado, Bran!',
  },
  stats: { moveSpeed: 8.1, attackSpeed: 1.06 }, // baixo e ligeiro (PROPOSTA)
  anims: { idle: 'idle_fist', run: 'run', charge: 'charge', victory: 'vic_fergus', block: 'block' },
  chargeFx: { style: 'default', color: SKY },
  dodge: { style: 'default', distance: 4.8 },

  // A ESPADA PEQUENA na direita e o ESCUDO PEQUENO na esquerda: cortes curtos e rápidos, o umbo de metal de perto
  melee: {
    name: 'Espada e Escudo',
    strikes: [
      { name: 'Corte Curto', anim: 'slash_h', dur: 0.27, active: [0.09, 0.16], damage: 24, range: 1.9, arc: 110, knockback: 0.8, lunge: 1.0, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL } },
      { name: 'Escudada', anim: 'hook_l', dur: 0.32, active: [0.11, 0.19], damage: 26, range: 1.6, arc: 90, knockback: 1.4, lunge: 0.9, guardCrush: 14, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Corte de Volta', anim: 'slash_h_back', dur: 0.29, active: [0.1, 0.18], damage: 26, range: 1.9, arc: 110, knockback: 1.0, lunge: 0.9, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, flip: true } },
      { name: 'Estocada', anim: 'thrust', dur: 0.32, active: [0.11, 0.19], damage: 30, range: 2.1, arc: 50, knockback: 1.4, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Golpe do Vigia', anim: 'slash_finisher', dur: 0.56, active: [0.24, 0.36], damage: 54, range: 2.1, arc: 100, lunge: 1.4, finisher: 'launch', hitstop: 0.11, guardCrush: 22, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.5, trail: { color: SKY, big: true } },
    ],
    up: { name: 'Espada de Baixo', anim: 'slash_up', dur: 0.42, active: [0.15, 0.27], damage: 34, range: 1.9, arc: 110, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Espada no Chão', anim: 'knife_final', dur: 0.46, active: [0.16, 0.27], damage: 38, range: 1.9, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, roll: 1.4 } },
    // "sempre tentando tomar a frente": o corpo inteiro atrás do escudo pequeno
    forward: { name: 'Toma a Frente', anim: 'shoulder_charge', dur: 0.44, active: [0.13, 0.26], damage: 32, range: 1.9, arc: 110, knockback: 2.8, guardCrush: 18, motion: [{ t: [0, 0.24], fwd: 5.4, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Recua e Corta', anim: 'slash_v', dur: 0.5, active: [0.26, 0.36], damage: 32, range: 2.0, arc: 80, knockback: 2.0, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.6 }], sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, roll: 1.5 } },
    side: { name: 'Corte de Passagem', anim: 'slash_h', dur: 0.4, active: [0.12, 0.22], damage: 28, range: 1.9, arc: 150, knockback: 1.5, motion: [{ t: [0, 0.24], side: 2.2 }], sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, wide: true } },
    air: { name: 'Espada do Alto', anim: 'air_slash', dur: 0.42, active: [0.16, 0.3], damage: 32, range: 1.9, arc: 100, knockback: 3, slam: 14, vertical: 2.2, sound: 'swing', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 1.3 } },
  },

  // □ PEDRADA (PROPOSTA): o vigia de dia não tem azagaias como o irmão — pega uma pedra do caminho e joga
  ranged: {
    name: 'Pedrada',
    type: 'projectile',
    anim: 'throw_r',
    origin: 'chest',
    windup: 0.18,
    recovery: 0.22,
    count: 1,
    interval: 0,
    damage: 18,
    range: 18,
    speed: 32,
    radius: 0.3,
    spread: 0,
    knockback: 0.8,
    hitstun: 0.38,
    cooldown: 1.0,
    energyCost: 0,
    visual: 'druidStone',
    color: 0x8a8680,
    sound: 'swing',
    hitSound: 'impact',
  },

  abilities: [
    {
      // R2 + × GUARDIÃO (cânone: vira o alvo do ataque feito a um aliado) — no 1 contra 1: ergue o escudo, se joga na
      // frente do golpe e devolve com a espada
      id: 'guardiao',
      name: 'Guardião',
      input: 'block+jump',
      type: 'arenaCounterStance',
      description: 'Ergue o escudo pequeno e se joga na frente: um golpe físico ou habilidade que chegar de frente é segurado no escudo e ele devolve com dois cortes e agarra e joga o adversário longe. Não segura projéteis nem especiais; no vazio, fica aberto.',
      window: [0.06, 0.75],
      recovery: 0.4,
      reach: 2.6,
      energyCost: 16,
      cooldown: 8,
      damage: 46,
      range: 2.6,
      color: SKY,
      label: 'GUARDIÃO!',
      riposte: {
        windup: 0.06,
        range: 2.6,
        lunge: 4,
        hold: 0.45,
        blows: 2,
        blowAnims: ['slash_h', 'slash_h_back'],
        blowDamage: 16,
        final: 'throw',
        finalDamage: 26,
        label: 'NO ESCUDO!',
        color: SKY,
      },
    },
    {
      // △ + ○ CORRIDA DO VIGIA (PROPOSTA; cânone: o vigia diurno, "sempre tentando tomar a frente"): corre e se joga
      // atrás do escudo, sem pensar duas vezes. Antes se chamava "Cuidado, Bran!", o mesmo nome do especial (dono,
      // 2026-11-29: "tem uma habilidade repetida") — a fala do cânone ficou só no especial
      id: 'corridaVigia',
      name: 'Corrida do Vigia',
      input: 'carga+physical',
      type: 'dashStrike',
      description: 'Desce do posto de vigia correndo e se joga em cima do adversário atrás do escudo: atravessa a distância, quebra a defesa e empurra longe.',
      energyCost: 20,
      cooldown: 9,
      anim: 'shoulder_charge',
      windup: 0.2,
      distance: 7,
      speed: 22,
      recovery: 0.34,
      range: 2.0,
      damage: 46,
      knockback: 3.6,
      guardBreak: true,
      shout: 'EU TOMO A FRENTE!',
      hitSound: 'heavyPunch',
      color: SKY,
      ai: { when: 'far', min: 3, max: 7 },
    },
    {
      // △ + □ ANOTAÇÃO DO VIGIA (PROPOSTA; cânone: ele sabia ler e escrever e deixava lembretes): anota o jeito do
      // adversário — por um tempo ele fica exposto
      id: 'anotacao',
      name: 'Anotação do Vigia',
      input: 'carga+ranged',
      type: 'analyze',
      buffType: 'anotacaoFergus',
      label: 'ANOTADO (FERGUS)',
      description: 'Anota no papel o jeito do adversário: por 7 s ele recebe 15% a mais de dano.',
      energyCost: 18,
      cooldown: 15,
      range: 14,
      duration: 7,
      takenMult: 1.15,
      color: INK,
      ai: { when: 'far', min: 3 },
    },
    {
      // △ + L2 ESCUDO ERGUIDO (cânone: o escudo pequeno de metal): segura a linha atrás do escudo
      id: 'escudoErguido',
      name: 'Escudo Erguido',
      input: 'carga+dodge',
      type: 'heavyProtection',
      label: 'ESCUDO ERGUIDO',
      description: 'Ergue o escudo pequeno e segura: por 5 s recebe 35% menos dano e aguenta 2 golpes sem recuar, um pouco mais lento.',
      energyCost: 20,
      cooldown: 16,
      duration: 5,
      takenMult: 0.65,
      armor: 2,
      speedMult: 0.92,
      ai: { when: 'hurt' },
    },
    {
      // R2 + △ PEQUENO CORVO (o apelido do cânone): o caçula ansioso que corre para tomar a frente
      id: 'pequenoCorvo',
      name: 'Pequeno Corvo',
      input: 'block+carga',
      type: 'selfBuff',
      buffType: 'pequenoCorvo',
      label: 'PEQUENO CORVO',
      anim: 'breath',
      animTime: 0.4,
      sound: 'ritual',
      description: 'Respira fundo e vai: por 7 s corre mais e ataca mais rápido.',
      energyCost: 18,
      cooldown: 16,
      duration: 7,
      speedMult: 1.15,
      atkSpeed: 1.12,
      color: SKY,
      ai: { when: 'close' },
    },
  ],

  // CUIDADO, BRAN! (PROPOSTA; specials/cinematicCombo.js): ergue o escudo e corre na frente, segura o golpe no escudo,
  // devolve com a escudada e os cortes curtos e fecha com a estocada de corpo inteiro
  special: {
    name: 'Cuidado, Bran!',
    banner: 'Cuidado, Bran!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: SKY,
    sound: 'specialStart',
    prepare: { anim: 'block', time: 0.35 },
    dash: { speed: 24, maxTime: 0.5, contact: 1.8 },
    standOff: 1.3,
    hits: [
      { t: 0.2, anim: 'shoulder_bash', dur: 0.36, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', call: 'NO ESCUDO', victimAnim: 'stagger', push: 0.06 },
      { t: 0.6, anim: 'slash_h', dur: 0.32, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 0.92, anim: 'slash_h_back', dur: 0.32, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 1.25, anim: 'hook_l', dur: 0.34, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', push: 0.1 },
      { t: 1.8, anim: 'thrust', dur: 0.45, share: 0.44, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'EU SEGURO, IRMÃO!' },
    ],
    bannerAt: 0.15,
    length: 2.6,
  },

  // A ASSOMBRAÇÃO DE FERGUS (a arte da wiki é cânone; virar Transformação é PROPOSTA): morreu no ep. 3 protegendo o
  // irmão e voltou — o corpo azul translúcido, sem o manto, a espada e o escudo de espírito; fica assim até o fim do round
  awakening: {
    name: 'Assombração de Fergus',
    banner: 'Eu ainda te protejo, Bran.',
    type: 'maskTransform',
    form: 'fergus_assombracao',
    formBanner: 'A ASSOMBRAÇÃO DE FERGUS',
    sound: 'fearGaze',
    tint: 0x9ad8ff,
    duration: 0,
    bonusHealth: 100,
    color: 0x9ad8ff,
  },

  passives: [
    { type: 'thickSkin', knockback: 0.9, chip: 0.6, guard: 0.75 }, // O ESCUDO PEQUENO: a defesa gasta menos (PROPOSTA)
  ],
};
