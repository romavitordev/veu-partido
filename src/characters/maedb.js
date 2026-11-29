// MAEDB (id: maedb) — A VIGÍLIA (Treb Ciach, Irlanda, 890). Pedido do dono (2026-11-28): "fechar a grade da Vigília
// com 9" — a "Maeve" do pedido se escreve MAEDB na wiki (pronúncia "Mêiv"). Notas de cânone em lore/A-VIGILIA.md.
// Wiki "Maedb": personagem do mestre (Cellbit); CAÇADORA e LENHADORA do vilarejo; caça só com o fiel cão de caça, o
// DIN (border collie marrom-escuro com as faixas brancas; depois da morte dela, adotado pela Eileen e pela Zuri). Matou a
// Assombração do Aed que tentou matá-la em casa; morreu no ep. 3 diante da Árvore Anciã e virou ASSOMBRAÇÃO.
// Visual (cânone): musculosa, loira de cabelo longo ondulado, olhos azuis, cicatrizes de corte; a camisa sem manga de
// RETALHOS coloridos, o cinto com a argola, a calça vinho larga presa nas canelas, as luvas de couro, o curativo no
// antebraço, os dois cordões dourados e a MACHADINHA no cinto.
// PROPOSTA de jogo (marcada): o elemento, o MACHADO DE LENHADORA (ela racha lenha; a arte só mostra a machadinha),
// os números, o Din como companheiro que pastoreia, o especial "A Caçada de Samhain" e a Transformação
// "Assombração de Maedb" (forms/maedb_assombracao.js; a arte da Assombração é cânone, o kit não).
const STEEL = 0xc8c4bc;
const WOOD = 0x9a7448;
const GOLD = 0xd8b860; // os cordões dourados e o cabelo loiro
const DIN = 0x4a3426;

export default {
  id: 'maedb',
  name: 'MAEDB',
  model: 'maedb',
  color: '#d8b860',
  origin: 'A Vigília',
  element: 'sangue', // PROPOSTA (sem afinidade no cânone): a força bruta da lenhadora
  energyColor: GOLD,
  info: {
    weapon: 'O machado de lenhadora, as machadinhas do cinto e o Din, o cão de caça',
    style: 'Lenhadora de força bruta: machadadas largas, a machadinha arremessada e o Din pastoreando o adversário de volta para ela',
    identity: 'A Caçadora: a lenhadora de Treb Ciach, que caça sozinha com o fiel Din',
    tagline: 'Din, comigo.',
  },
  stats: { moveSpeed: 7.6, attackSpeed: 0.96 }, // pesada, musculosa (PROPOSTA)
  anims: { idle: 'idle_aguiar', run: 'run', charge: 'charge', victory: 'vic_maedb', block: 'block_weapon' },
  chargeFx: { style: 'default', color: GOLD },
  dodge: { style: 'default', distance: 4.4 },
  // o DIN anda do lado dela a luta inteira (combat/companion.js, ground: o cão não sobe no ombro nem se esconde) e às
  // vezes dá o bote sozinho (a passiva companionAttack)
  companion: { kind: 'din', ground: true, damage: 16, bleed: { dps: 3, duration: 2 }, element: 'sangue' },

  // o MACHADO DE LENHADORA: machadadas largas e pesadas, como quem racha tora
  melee: {
    name: 'Machado de Lenhadora',
    strikes: [
      { name: 'Machadada', anim: 'slash_h', dur: 0.4, active: [0.14, 0.23], damage: 34, range: 2.2, arc: 130, knockback: 1.6, lunge: 1.0, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, tilt: 0.05 } },
      { name: 'Volta do Machado', anim: 'slash_h_back', dur: 0.4, active: [0.14, 0.23], damage: 34, range: 2.2, arc: 130, knockback: 1.6, lunge: 0.9, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, tilt: 0.15, flip: true } },
      { name: 'Ombrada', anim: 'shoulder_bash', dur: 0.36, active: [0.12, 0.21], damage: 28, range: 1.6, arc: 100, knockback: 2.0, lunge: 1.0, guardCrush: 14, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Racha-Tora', anim: 'slash_v', dur: 0.48, active: [0.19, 0.29], damage: 44, range: 2.2, arc: 70, knockback: 2.2, lunge: 1.0, guardCrush: 28, hitstop: 0.08, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, roll: 1.55 } },
      { name: 'Derrubada', anim: 'slash_finisher', dur: 0.64, active: [0.3, 0.42], damage: 58, range: 2.3, arc: 100, lunge: 1.6, finisher: 'launch', hitstop: 0.11, sound: 'slashFinal', hitSound: 'axeHit', impactScale: 1.4, trail: { color: STEEL, roll: 1.5, big: true } },
    ],
    up: { name: 'Machado para Cima', anim: 'slash_up', dur: 0.46, active: [0.16, 0.28], damage: 38, range: 2.2, arc: 120, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Machado no Toco', anim: 'slash_d', dur: 0.52, active: [0.2, 0.32], damage: 46, range: 2.2, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'axeHit', impactScale: 1.4, trail: { color: STEEL, roll: 1.2, big: true } },
    forward: { name: 'Investida da Caçadora', anim: 'shoulder_bash', dur: 0.45, active: [0.14, 0.26], damage: 36, range: 1.8, arc: 110, knockback: 3.0, guardCrush: 22, motion: [{ t: [0, 0.24], fwd: 5.0, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Recua e Racha', anim: 'sway_elbow', dur: 0.55, active: [0.32, 0.44], damage: 38, range: 1.7, arc: 100, knockback: 2.4, iframes: [0, 0.22], motion: [{ t: [0, 0.16], back: 2.0 }, { t: [0.2, 0.34], fwd: 2.2, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    side: { name: 'Machadada Larga', anim: 'slash_h', dur: 0.42, active: [0.13, 0.25], damage: 30, range: 2.3, arc: 160, knockback: 1.9, motion: [{ t: [0, 0.22], side: 2.4 }], sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, tilt: 0.2, wide: true } },
    air: { name: 'Machado do Alto', anim: 'air_slash', dur: 0.42, active: [0.14, 0.3], damage: 38, range: 2.1, arc: 110, knockback: 3, slam: 16, vertical: 2.2, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, roll: 1.4 } },
  },

  // □ MACHADINHA (cânone: a do cinto): arremessada girando; a do cinto some até voltar
  ranged: {
    name: 'Machadinha',
    type: 'projectile',
    anim: 'throw_r',
    origin: 'chest',
    hideProp: 'hatchetBelt',
    windup: 0.24,
    recovery: 0.3,
    count: 1,
    interval: 0,
    damage: 28,
    range: 18,
    speed: 30,
    radius: 0.45,
    spread: 0,
    knockback: 1.4,
    hitstun: 0.42,
    cooldown: 1.6,
    energyCost: 0,
    visual: 'maedbHatchet',
    color: STEEL,
    sound: 'knifeThrow',
    hitSound: 'axeHit',
  },

  abilities: [
    {
      // △ + ○ DIN, PEGA! (PROPOSTA; o Din e o pastoreio são cânone): ela aponta e o Din salta e morde — e, como um
      // collie com o rebanho, ARRASTA o adversário de volta até a frente dela
      id: 'dinPega',
      name: 'Din, Pega!',
      input: 'carga+physical',
      type: 'gambaCall',
      description: 'O Din salta no adversário, morde (faz sangrar) e o arrasta até a frente dela, como um collie com o rebanho. Precisa do adversário a até 9 m.',
      energyCost: 18,
      cooldown: 9,
      range: 9,
      damage: 30,
      stun: 0.35,
      herd: 1.4,
      bleed: { dps: 4, duration: 2.5 },
      label: 'O DIN TE PEGOU',
      shout: 'DIN, PEGA!',
      busy: 'O DIN JÁ ESTÁ NO BOTE',
      element: 'sangue',
      ai: { when: 'far', min: 3, max: 9 },
    },
    {
      // △ + □ DUAS MACHADINHAS (PROPOSTA): as duas do cinto, uma atrás da outra, em leque
      id: 'duasMachadinhas',
      name: 'Duas Machadinhas',
      input: 'carga+ranged',
      type: 'cursedShots',
      description: 'Arremessa duas machadinhas girando, uma atrás da outra, em leque: pesam na defesa de quem segura.',
      energyCost: 20,
      cooldown: 9,
      windup: 0.18,
      count: 2,
      interval: 0.16,
      spread: 10,
      anim: 'throw_r',
      projectile: { visual: 'maedbHatchet', color: STEEL, damage: 30, range: 20, speed: 30, radius: 0.45, knockback: 1.6, hitstun: 0.45, guardCrush: 14, hitSound: 'axeHit' },
      ai: { when: 'far', min: 4 },
    },
    {
      // △ + L2 RACHA-LENHA (PROPOSTA): ergue o machado com as duas mãos e desce por cima com tudo
      id: 'rachaLenha',
      name: 'Racha-Lenha',
      input: 'carga+dodge',
      type: 'heavyBlow',
      description: 'Ergue o machado de lenhadora com as duas mãos e desce por cima com tudo: quebra a defesa e derruba. Aguenta um golpe pequeno depois de firmar os pés; errar deixa ela aberta.',
      energyCost: 28,
      cooldown: 11,
      anim: 'slash_v',
      duration: 1.15,
      armorFrom: 0.28,
      impact: 0.7,
      step: 4.5,
      range: 2.3,
      arc: 90,
      damage: 86,
      knockback: 4,
      guardCrush: 60,
      whiffRecovery: 0.5,
      ai: { when: 'opening', max: 2.5 },
    },
    {
      // R2 + △ CICATRIZES (PROPOSTA; as cicatrizes de corte pelo corpo são cânone): quem já apanhou tanto não recua —
      // por um tempo leva menos dano e não é interrompida pelos golpes pequenos
      id: 'cicatrizes',
      name: 'Cicatrizes',
      input: 'block+carga',
      type: 'selfBuff',
      buffType: 'cicatrizes',
      label: 'CICATRIZES',
      anim: 'breath',
      animTime: 0.45,
      sound: 'ritual',
      description: 'Firma o corpo marcado de cicatrizes: por 6 s leva 25% menos dano, quase não é empurrada e aguenta três golpes sem recuar.',
      energyCost: 22,
      cooldown: 17,
      duration: 6,
      takenMult: 0.75,
      armor: 3, // aguenta 3 golpes sem recuar
      knockbackTakenMult: 0.6,
      color: GOLD,
      ai: { when: 'close' },
    },
    {
      // R2 + × RASTRO DO DIN (PROPOSTA): o Din fareja o rastro — o adversário fica MARCADO e a caçadora corre atrás
      id: 'rastroDin',
      name: 'Rastro do Din',
      input: 'block+jump',
      type: 'predatorScent',
      description: 'O Din fareja o rastro do adversário: por 7 s ela corre mais e cada golpe nele sai mais forte.',
      energyCost: 18,
      cooldown: 18,
      duration: 7,
      damageMult: 1.12,
      speedMult: 1.1,
      color: DIN,
    },
  ],

  // A CAÇADA DE SAMHAIN (PROPOSTA; specials/cinematicCombo.js): ela assobia, o DIN salta no adversário e o segura pela
  // perna, ela vem colada com o machado de lenhadora e fecha com o Racha-Tora por cima
  special: {
    name: 'A Caçada de Samhain',
    banner: 'Din! Pega!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: GOLD,
    sound: 'specialStart',
    prepare: { anim: 'point', time: 0.4 },
    dash: { speed: 22, maxTime: 0.5, contact: 2.0 },
    standOff: 1.4,
    hits: [
      { t: 0.25, anim: 'point', dur: 0.4, share: 0.14, fx: { kind: 'punch' }, sound: 'swing', companion: 'O DIN TE PEGOU', call: 'PRESO PELO DIN', victimAnim: 'stagger', push: 0.02 },
      { t: 0.7, anim: 'slash_h', dur: 0.4, share: 0.16, fx: { kind: 'slash' }, sound: 'axeHit', push: 0.08 },
      { t: 1.1, anim: 'slash_h_back', dur: 0.4, share: 0.18, fx: { kind: 'slash' }, sound: 'axeHit', push: 0.08 },
      { t: 1.55, anim: 'shoulder_bash', dur: 0.4, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', push: 0.12 },
      { t: 2.1, anim: 'slash_v', dur: 0.5, share: 0.38, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'RACHA-TORA!' },
    ],
    bannerAt: 0.2,
    length: 3.0,
  },

  // A ASSOMBRAÇÃO DE MAEDB (a arte da wiki é cânone; virar Transformação é PROPOSTA): no ep. 3 ela morre diante da
  // Árvore Anciã e volta como Assombração — o corpo azul translúcido, as chamas frias; fica assim até o fim do round
  awakening: {
    name: 'Assombração de Maedb',
    banner: 'O Samhain me levou. Eu voltei.',
    type: 'maskTransform',
    form: 'maedb_assombracao',
    formBanner: 'A ASSOMBRAÇÃO DE MAEDB',
    sound: 'fearGaze',
    tint: 0x9ad8ff,
    duration: 0, // até o fim do round
    bonusHealth: 100,
    color: 0x9ad8ff,
  },

  passives: [
    { type: 'heavyHand', knockback: 1.25, hitstun: 0.05 }, // LENHADORA: o machado empurra e atordoa mais (PROPOSTA)
    { type: 'companionAttack', chance: 0.25, interval: 7 }, // o Din dá o bote sozinho às vezes (PROPOSTA)
  ],
};
