// O ESTRANGEIRO (id: estrangeiro) — PORTADORES DAS RELÍQUIAS (pedido do usuário: entra no grupo mesmo não sendo um
// portador no cânone). A criatura de Transmissão de Sinais do Outro Lado (wiki "Estrangeiro"): 2,5 m, a máscara cinza
// de olhos verdes com os fios ligados ao corpo, a capa esverdeada até o chão, braços longos de garras enormes. Abduz,
// apaga memórias, comanda as vítimas e "derrete" com um toque. Ligado a um dos Sinos de Tenebris; "O que é pior do
// que a Dor e a Morte?". Elemento: TRANSMISSÃO (verde — o do Sino de Tenebris ligado a ele; pedido do usuário). Fala
// pouco: indiferente, superior.
// Kit (Habilidades da wiki, com os golpes do chefe da Torre — pve/estrangeiro.js e pve/sino.js: A Mentira, A Presença): Rajada Psíquica (□), Comandar, Oblívio (some da mente do alvo), aparece do nada atrás da
// vítima, Toque Sutil (derrete), os HOMENS DE TERNO (os Doppelgangers). Especial: TORTURA MENTAL; a ABDUÇÃO é um ritual comum (R2 + △). Transformação: INCUBAR (a larva — o alvo fica exposto à mente dele).
// Modelo próprio do Blender (public/models/estrangeiro.glb, tools/blender/char_estrangeiro.py).
const GREEN = 0x8aff4a;
const PALE = 0xd8d6c8;

export default {
  id: 'estrangeiro',
  name: 'O ESTRANGEIRO',
  model: 'estrangeiro',
  color: '#8acf4a',
  origin: 'Outro Lado', // os Sinos de Tenebris (Transmissão)
  element: 'transmissao',
  hpBar: { style: 'signal' }, // barra de vida de Portador (Transmissão), sem número
  energyColor: GREEN,
  info: {
    weapon: 'Cinco garras enormes em cada mão',
    style: 'Garradas lentas e longas, a Rajada Psíquica de longe, comandos na mente e o toque que derrete',
    identity: 'A criatura de Transmissão: ninguém lembra de tê-lo visto — até ser tarde',
    tagline: 'O que é pior do que a Dor e a Morte?',
  },
  // A MENTIRA (o chefe da Torre): a luta começa com o Oblívio — ninguém lembrava que ele existia
  opening: { type: 'veil', duration: 4, dodges: 1, opacity: 0.12, speedMult: 1.1, surprise: 0.6, text: 'VOCÊ NÃO SE LEMBRAVA DELE' },
  // alto e de braços longos: alcança mais, mas é mais lento
  stats: { moveSpeed: 7.2, attackSpeed: 0.95, size: 1.1, maxHealth: 1800 }, // Portador das Relíquias: aguenta mais que o elenco (o número não aparece na tela)
  anims: { idle: 'est_idle', run: 'run', charge: 'charge', victory: 'vic_estrangeiro', block: 'db_block', block_hit: 'db_block_hit' },
  chargeFx: { style: 'default', color: GREEN },
  dodge: { style: 'default', distance: 5 },

  melee: {
    name: 'Garras do Estrangeiro',
    strikes: [
      { name: 'Garra longa', anim: 'db_claw_r', dur: 0.32, active: [0.1, 0.18], damage: 26, range: 2.5, arc: 120, knockback: 1.0, lunge: 1.1, sound: 'blade', hitSound: 'clawHit', trail: { color: PALE, tilt: 0.05 } },
      { name: 'Garra de volta', anim: 'db_claw_l', dur: 0.32, active: [0.1, 0.18], damage: 26, range: 2.5, arc: 120, knockback: 1.0, lunge: 1.0, sound: 'blade', hitSound: 'clawHit', trail: { color: PALE, flip: true } },
      // a mão aberta solta um pulso de Transmissão: empurra de longe sem encostar
      { name: 'Pulso de Sinal', anim: 'wave_punch', dur: 0.42, active: [0.15, 0.25], damage: 32, range: 3.6, arc: 60, knockback: 2.4, lunge: 0.3, element: 'transmissao', sound: 'fearGaze', hitSound: 'impact', impactFx: 'sigil', impactScale: 1.3, trail: { color: GREEN, wide: true } },
      { name: 'Dez garras', anim: 'db_cross', dur: 0.44, actives: [[0.12, 0.19], [0.24, 0.32]], damage: 40, range: 2.5, arc: 130, knockback: 1.2, lunge: 1.0, sound: 'blade', hitSound: 'clawHit', trail: { color: GREEN, roll: 0.8 } },
      { name: 'Rasgar a mente', anim: 'db_rend', dur: 0.6, active: [0.24, 0.36], damage: 62, range: 2.6, arc: 140, lunge: 1.6, finisher: 'launch', hitstop: 0.1, sound: 'slashFinal', hitSound: 'clawHit', impactFx: 'sigil', impactScale: 1.7, trail: { color: GREEN, roll: 1.4, big: true } },
    ],
    up: { name: 'Erguer pela garganta', anim: 'db_up', dur: 0.42, active: [0.13, 0.24], damage: 40, range: 2.4, arc: 120, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'blade', hitSound: 'clawHit' },
    down: { name: 'Cravar as garras', anim: 'db_down', dur: 0.48, active: [0.18, 0.28], damage: 46, range: 2.4, arc: 120, lunge: 1, finisher: 'knockdown', sound: 'blade', hitSound: 'clawHit', impactScale: 1.4 },
    forward: { name: 'Flutuar até a vítima', anim: 'db_claw_r', dur: 0.46, active: [0.18, 0.3], damage: 36, range: 2.5, arc: 110, knockback: 1.8, motion: [{ t: [0, 0.28], fwd: 5.4, stopClose: true }], sound: 'blade', hitSound: 'clawHit', trail: { color: GREEN, tilt: 0.1 } },
    back: { name: 'Recuar flutuando', anim: 'db_cross', dur: 0.52, actives: [[0.28, 0.34], [0.38, 0.44]], damage: 32, range: 2.4, arc: 120, knockback: 1.8, iframes: [0, 0.22], motion: [{ t: [0, 0.18], back: 2.8 }, { t: [0.22, 0.36], fwd: 2.4, stopClose: true }], sound: 'blade', hitSound: 'clawHit' },
    side: { name: 'Garra em arco', anim: 'db_claw_l', dur: 0.36, active: [0.12, 0.21], damage: 30, range: 2.5, arc: 160, knockback: 1.4, motion: [{ t: [0, 0.22], side: 2.6 }], sound: 'blade', hitSound: 'clawHit', trail: { color: PALE, flip: true } },
    air: { name: 'Descida das garras', anim: 'db_air', dur: 0.44, active: [0.14, 0.3], damage: 36, range: 2.4, arc: 120, knockback: 3, slam: 16, vertical: 2.4, sound: 'blade', hitSound: 'clawHit' },
  },

  // □: RAJADA PSÍQUICA — "uma onda psíquica a uma distância absurda, com fragmentos de Conhecimento incompreensível"
  ranged: {
    name: 'Rajada Psíquica',
    type: 'projectile',
    anim: 'point',
    origin: 'chest',
    windup: 0.26,
    recovery: 0.3,
    count: 1,
    interval: 0,
    damage: 32,
    range: 22,
    speed: 24,
    radius: 0.6,
    spread: 0,
    knockback: 0.8,
    hitstun: 0.5,
    cooldown: 2.8,
    energyCost: 0,
    visual: 'mindSigil',
    color: GREEN,
    element: 'transmissao',
    sound: 'fearGaze',
    hitSound: 'impact',
    onHit: { label: 'SINAL PERDIDO', distort: true },
  },

  abilities: [
    {
      id: 'comandar',
      name: 'Comandar',
      input: 'carga+physical', // △ + ○
      type: 'mindControl',
      description: 'Entra na mente do alvo (um anel verde fecha no chão em volta dele antes — dá para esquivar): por alguns segundos ele anda sozinho até o Estrangeiro e não consegue se defender. Quem é controlado pode RESISTIR: cada botão apertado encurta o controle.',
      energyCost: 35,
      cooldown: 18,
      windup: 0.45,
      recovery: 0.3,
      range: 11,
      arc: 60,
      duration: 2.5,
      walkTo: true,
      noBlock: true,
      struggle: 0.12, // cada botão apertado pela vítima tira 0,12 s do controle
      color: GREEN,
    },
    {
      id: 'oblivio',
      name: 'Oblívio',
      input: 'carga+ranged', // △ → □
      type: 'shadowVeil',
      description: 'O alvo ESQUECE que ele está ali (até 6 s): quase invisível e mais rápido. FURTIVO: desvia dos 2 próximos ataques — ou de um especial, que gasta a furtividade inteira. O primeiro ataque pega o alvo desprevenido.',
      energyCost: 22,
      cooldown: 14,
      duration: 6,
      opacity: 0.12,
      speedMult: 1.12,
      surprise: 0.6,
      color: GREEN,
    },
    {
      id: 'abducao',
      name: 'Aparição',
      input: 'carga+jump', // △ + ×
      spamWindow: 8,
      spamMult: 1.6,
      type: 'teleportBehind',
      description: 'Some numa interferência de sinal e reaparece atrás do alvo, como nas abduções.',
      energyCost: 22,
      cooldown: 7,
      distance: 1.6,
      vanishTime: 0.2,
      vanishFx: 'signal', // interferência de sinal verde
      color: GREEN,
    },
    {
      // a abdução das histórias (wiki: "suas aparições são sempre relatadas como abduções") — aqui um ritual comum, fraco
      id: 'abducao_luz',
      name: 'Abdução',
      input: 'block+carga', // R2 + △
      type: 'abductBeam',
      description: 'O FEIXE DE LUZ verde desce do céu sobre o adversário e o segue devagar: se ele não sair a tempo, é ABDUZIDO — flutua girando no meio da luz, entre a interferência de sinal, e é cravado de volta no chão. Volta sem lembrar de nada: perde 15 de sanidade e fica DESORIENTADO (movimento invertido) por 1,8 s.',
      energyCost: 25,
      cooldown: 14,
      windup: 0.7,
      range: 14,
      radius: 1.4,
      damage: 40,
      follow: 2.2, // o feixe anda atrás do alvo no aviso (devagar: correndo, ele escapa)
      hover: 2.6, // a vítima flutua girando no meio da luz...
      lift: 1.25,
      drop: 1.0, // ...por 1 s antes de ser cravada no chão
      forget: { sanity: 15, time: 1.8 }, // a volta: não lembra de nada — perde sanidade e fica desorientada
      element: 'transmissao',
      color: GREEN,
    },
    {
      // os DOPPELGANGERS (wiki "Doppelganger", apelido "Homens de Terno"): os Alheios gerados pelas larvas do
      // Estrangeiro, de terno e chapéu, a cara rachada ao meio, com os Fuzis Alheios de plasma verde
      id: 'homensDeTerno',
      name: 'Homens de Terno',
      input: 'block+jump', // R2 + × / RT + A
      type: 'summonDoppels',
      description: 'Três DOPPELGANGERS (os Homens de Terno: Alheios de terno e chapéu, a cara rachada ao meio) aparecem numa interferência de sinal em volta do adversário por 10 s: dois ficam longe atirando o plasma verde do Fuzil Alheio e o terceiro chega perto e bate. "Somos Todos Um": quando um cai, os outros atiram mais rápido.',
      energyCost: 35,
      cooldown: 24,
      count: 3,
      brawlers: 1,
      duration: 10,
      hp: 70,
      strikes: [
        { anim: 'jab', dur: 0.36, active: [0.14, 0.22], range: 1.6, damage: 12 },
        { anim: 'cross', dur: 0.4, active: [0.16, 0.24], range: 1.7, damage: 14 },
      ],
      gun: {
        keep: 6.5,
        range: 16,
        cd: 2.2,
        windup: 0.4,
        anim: 'point',
        sound: 'sniper',
        pitch: 1.8,
        flash: GREEN,
        projectile: { name: 'Fuzil Alheio', type: 'projectile', damage: 9, range: 18, speed: 30, radius: 0.3, spread: 0, knockback: 0.5, hitstun: 0.22, visual: 'bullet', color: GREEN, element: 'transmissao', hitSound: 'impact' },
      },
      color: GREEN,
    },
    {
      // o NINHO DE INTERFLORADOS (pedido do dono, 2026-11-06): o Interflorado é um Alheio parasita de Transmissão, como
      // ele (wiki "Interflorado"); o ninho, os números e o comando são PROPOSTA
      id: 'ninhoInterflorados',
      name: 'Ninho de Interflorados',
      input: 'ranged+back', // ← + □
      type: 'interfloradoNest',
      description: 'Abre aos pés do adversário um NINHO de Interflorados (o limo verde com raízes e olhos). Por 40 s, enquanto ele estiver dentro do anel, um INTERFLORADO aflorado brota dele — corpo de gente comum, a cabeça estourada em dedos verdes cheios de olhos: fraco e com pouca vida, mas atrapalha. Até 3 em campo; o ninho pode ser destruído.',
      energyCost: 30,
      cooldown: 30,
      range: 9,
      ahead: 3,
      life: 40,
      near: 4, // o raio de "perto" (o anel verde no chão): o ninho abre aos pés do adversário
      every: 3.5, // intervalo entre os que brotam
      max: 3,
      nestHp: 60,
      brood: {
        hp: 40,
        duration: 12,
        strikes: [
          { anim: 'db_claw_r', dur: 0.4, active: [0.16, 0.26], range: 1.7, damage: 8 },
          { anim: 'db_claw_l', dur: 0.4, active: [0.16, 0.26], range: 1.7, damage: 8 },
          { anim: 'db_cross', dur: 0.5, active: [0.2, 0.32], range: 2.0, damage: 12 },
        ],
      },
      color: GREEN,
    },
    {
      id: 'toqueSutil',
      name: 'Toque Sutil',
      input: 'carga+dodge', // △ + L2
      type: 'deathTouch',
      description: 'Um toque de um dedo: o sangue do alvo borbulha e ele derrete por dentro — dano contínuo, lento e mais fraco por alguns segundos. Curtíssimo alcance; dá para esquivar. Em quem está PARALISADO ele chega de mais longe e dói mais.',
      energyCost: 35,
      cooldown: 30,
      windup: 0.4,
      recovery: 0.35,
      range: 1.6,
      onFrozen: { reach: 4.5, mult: 1.5 }, // em quem está PARALISADO (a Presença): ele chega de mais longe e dói mais
      damage: 40,
      duration: 5,
      dps: 8,
      slow: 0.85,
      color: GREEN,
    },
    {
      // → + □ A PRESENÇA: o golpe do chefe da Torre (Sinais do Outro Lado, ep. 7; combat/canonPowers.js)
      id: 'presencaEstrangeiro',
      name: 'A Presença',
      input: 'ranged+forward',
      type: 'alienPresence',
      description: 'Ele para e irradia uma ONDA VERDE que cresce em volta. Quem ela alcança fica PARALISADO e recebe um comando: "AJOELHE" ou "ATAQUE-SE" (com ele abaixo de um terço da vida, também "ESQUEÇA": as habilidades voltam a recarregar). Resiste quem DEFENDE, esquiva pela borda ou corre para longe.',
      energyCost: 35,
      cooldown: 20,
      windup: 0.45,
      grow: 1.5,
      recovery: 0.45,
      radius: 8.5,
      range: 7.5,
      freeze: 1.1,
      kneel: 0.9,
      damage: 60,
      forgetBelow: 1 / 3,
      element: 'transmissao',
      color: GREEN,
    },
    {
      // de lado + □ VOO (cânone, wiki "Estrangeiro"; combat/canonPowers.js)
      id: 'vooEstrangeiro',
      name: 'Voo',
      input: 'ranged+side',
      type: 'alienFlight',
      description: 'Sobe e flutua por cima dos golpes de perto; um círculo no chão mostra onde ele vai cair, e ele desce com as garras. No alto, projéteis e golpes aéreos ainda acertam.',
      energyCost: 24,
      cooldown: 18,
      rise: 0.35,
      hover: 0.8,
      height: 2.6,
      glide: 5,
      range: 9,
      radius: 1.9,
      damage: 58,
      recovery: 0.45,
      element: 'transmissao',
      color: GREEN,
    },
  ],

  // TORTURA MENTAL — a cena do fim de Sinais do Outro Lado (o Xande se sacrifica pelos Cinco): o Estrangeiro entra
  // na mente dele, o PARALISA, CONTROLA os movimentos e o faz se BATER três vezes, o força a AJOELHAR, APAGA as memórias
  // (o alvo esquece os rituais — recargas no máximo — e perde a sanidade) e o derrete com o TOQUE SUTIL
  // (specials/mindTorture.js)
  special: {
    name: 'Tortura Mental',
    banner: 'O que é pior do que a Dor e a Morte?',
    type: 'mindTorture',
    energyCost: 50,
    cooldown: 16,
    range: 14,
    forget: 1, // fração da recarga máxima que cada ritual do alvo recebe ao esquecer
    color: GREEN,
  },


  // TRANSFORMAÇÃO (Barra cheia + vida baixa, segurando △): INCUBAR — a habilidade da wiki ("Estrangeiro"): ele não muda
  // de forma; põe a LARVA na cabeça do adversário. O hospedeiro fica EXPOSTO (a mente aberta: toma mais dano), a
  // sanidade NÃO VOLTA e escoa; quando zera, a larva ECLODE — um golpe pesado e um Alheio (um Doppelganger) sai dela —
  // e outra larva entra logo depois. Ele mesmo, com a mente do outro aberta, bate um pouco mais e recarrega mais rápido.
  awakening: {
    name: 'Incubar',
    banner: 'Incubar',
    type: 'awakenMode',
    mult: 1.08, cdRate: 1.2, aura: 'smoke', color: GREEN, heal: 0.1,
    // os PODERES DO OUTRO LADO (feedback do dono): transformado, ele age como o chefe da Torre — chama sozinho os Homens
    // de Terno, abre o Ninho de Interflorados aos pés do adversário e manda a Abdução, em rodízio (PROPOSTA: os tempos)
    bossPowers: { order: ['homensDeTerno', 'ninhoInterflorados', 'abducao_luz', 'comandar'], gap: [6.5, 9], first: 2 },
    larva: {
      drain: 3, // sanidade por segundo
      takenMult: 1.12,
      regrow: 8,
      hatch: {
        damage: 90,
        summon: { model: 'doppel', hp: 70, duration: 8, strikes: [{ anim: 'jab', dur: 0.36, active: [0.14, 0.22], range: 1.6, damage: 12 }, { anim: 'cross', dur: 0.4, active: [0.16, 0.24], range: 1.7, damage: 14 }] },
      },
    },
  },

  passives: [
    { type: 'eraseMemory', name: 'Apagar Memória', add: 2, cooldown: 14 }, // APAGAR MEMÓRIA (wiki): a habilidade que acerta faz esquecer a última usada
    // a larva: acertar com as garras deixa o alvo exposto à mente dele (recebe um pouco mais de dano por instantes)
    { type: 'mindRead', takenMult: 1.08, time: 3, color: GREEN },
  ],
};
