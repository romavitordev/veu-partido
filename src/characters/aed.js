// AED, CATHAL E TADG (id: aed) — A VIGÍLIA (Treb Ciach, Irlanda, 890). Pedido do dono (2026-11-28/29): "Aed, Cathal e Tadg
// como UM personagem só — dá para intercalar entre os três na luta, como a troca do Fernando/Luciano". O cartão da seleção
// é dos três (cardName); a ficha de entrada é a do AED e as do CATHAL e do TADG são formas (forms/cathal.js, forms/tadg.js).
// Cânone (wiki "Aed", "Cathal", "Tadg"; A Vigília ep. 1–3): os três SOLDADOS DO EXÉRCITO REAL DA IRLANDA que guardam Treb
// Ciach, todos interpretados pelo Cellbit; no Samhain discutiam quem tinha o melhor presente para a MAEDB (os três
// gostavam dela) e o Mael escolheu. Os nomes vêm de reis antigos de Connacht. O uniforme é o mesmo: o MANTO AMARELO E AZUL
// por cima da COTA DE MALHA, o GAMBESÃO branco acolchoado, a calça marrom, os sapatos de couro, o ELMO de metal e o cinto.
// AED ("Ed"): o jovem LOIRO de bigodinho fino, a ALJAVA nas costas; não sabia ler nem escrever e pediu ao Gwayne que
// escrevesse o presente dele para a Maedb; inseguro no amor. Morreu no ep. 3 escondido com a Maedb na casa dela e voltou
// como ASSOMBRAÇÃO (a arte da wiki) — e tentou matá-la.
// PROPOSTA de jogo (marcada): o arco (só a aljava é cânone), os golpes, os números, os elementos, os especiais, a troca
// em roda com o golpe de entrada e a Transformação "Assombração de Aed" (a arte é cânone, o kit não).
//
// A TROCA (PROPOSTA): os três lutam juntos, um de cada vez na frente, e a barra de vida é a do trio. A ordem é uma roda
// — AED → CATHAL → TADG → AED: R2 + × passa a vez para o PRÓXIMO e △ + L2 chama o ANTERIOR (o mesmo botão faz a mesma
// coisa nos três). Não gasta a barra; os dois botões esperam 6 s depois de cada troca, e quem entra já chega golpeando
// se o adversário estiver perto (o golpe de entrada de cada um). Cada um vira a SUA Assombração (v6.1.0; forms/vigilia_ghosts.js).
const GOLD = 0xd8b03a; // o amarelo do manto do Exército Real
const SKY = 0x3a8ab8; // o azul do manto
const STEEL = 0xc8ccd0;
const GHOST = 0x9ad8ff;

// a roda dos três: quem vem depois e quem vem antes de cada um
const ORDER = ['aed', 'cathal', 'tadg'];
const ENTRY = {
  aed: { name: 'Aed', anim: 'bow_swipe', range: 2.4, damage: 26, color: GOLD, shout: 'AED NA FRENTE!' },
  cathal: { name: 'Cathal', anim: 'shoulder_bash', range: 2.2, damage: 34, color: 0xc8603a, shout: 'DEIXA COMIGO!' },
  tadg: { name: 'Tadg', anim: 'slash_h', range: 2.4, damage: 30, color: SKY, shout: 'Saiam da frente.' },
};
// as duas habilidades de troca de quem está na frente (`from`): R2 + × chama o próximo, △ + L2 o anterior
export function trioSwaps(from) {
  const i = ORDER.indexOf(from);
  const call = (to, input, dir) => {
    const e = ENTRY[to];
    return {
      id: 'chamar_' + to,
      name: e.name,
      input,
      type: 'partnerSwap',
      to: to === 'aed' ? null : to, // a ficha do Aed é a base: voltar para ela é desfazer a forma
      syncSwaps: true, // as duas trocas entram em recarga juntas
      description: `${dir} ${e.name} entra na frente e chega golpeando se o adversário estiver perto (a vida é a do trio).`,
      energyCost: 0,
      cooldown: 6,
      color: e.color,
      shout: e.shout,
      grace: 0.3,
      anim: 'concentrate',
      time: 0.36,
      swapAt: 0.18,
      entry: { anim: e.anim, range: e.range, damage: e.damage, at: 0.3, dur: 0.34 },
      ai: input === 'block+jump' ? { when: 'hurt' } : { when: 'close' },
    };
  };
  return [
    call(ORDER[(i + 1) % 3], 'block+jump', 'Passa a vez:'),
    call(ORDER[(i + 2) % 3], 'carga+dodge', 'Chama de volta:'),
  ];
}

export default {
  id: 'aed',
  name: 'AED',
  cardName: 'AED · CATHAL · TADG', // o cartão da seleção é dos três
  model: 'aed',
  color: '#d8b03a',
  origin: 'A Vigília',
  element: 'morte', // PROPOSTA (sem afinidade no cânone): o soldado que voltou como Assombração
  energyColor: GOLD,
  info: {
    weapon: 'O arco curto e a aljava do Exército Real (e o Cathal e o Tadg na troca)',
    style: 'Os três soldados de Treb Ciach num só lutador: o Aed atira de longe, o Cathal agarra e aguenta, o Tadg duela de espada — R2 + × passa a vez para o próximo e △ + L2 chama o anterior',
    identity: 'Os três soldados do Exército Real que guardam Treb Ciach — Aed, Cathal e Tadg',
    tagline: 'Quem tem o melhor presente para a Maedb?',
  },
  stats: { moveSpeed: 8.2, attackSpeed: 1.05 }, // o mais novo e o mais ligeiro dos três (PROPOSTA)
  anims: { idle: 'bow_idle', run: 'run', charge: 'charge', victory: 'vic_aed', block: 'block_weapon' },
  chargeFx: { style: 'default', color: GOLD },
  dodge: { style: 'default', distance: 4.8 },

  // o ARCO CURTO de soldado (a aljava nas costas é cânone): o arco bate de perto, o pé empurra e a flecha à queima-roupa
  melee: {
    name: 'Arco do Soldado',
    strikes: [
      { name: 'Golpe do Arco', anim: 'bow_swipe', dur: 0.3, active: [0.11, 0.19], damage: 24, range: 2.0, arc: 120, knockback: 1.0, lunge: 1.0, sound: 'swing', hitSound: 'punch', trail: { color: GOLD, tilt: 0.05, flip: true } },
      { name: 'Volta do Arco', anim: 'bow_spin', dur: 0.34, active: [0.12, 0.22], damage: 26, range: 2.1, arc: 160, knockback: 1.2, lunge: 0.9, sound: 'swing', hitSound: 'punch', trail: { color: GOLD, wide: true } },
      { name: 'Chute de Recruta', anim: 'side_kick', dur: 0.34, active: [0.12, 0.21], damage: 26, range: 1.8, arc: 90, knockback: 1.8, lunge: 0.9, sound: 'swing', hitSound: 'kick' },
      { name: 'Flecha à Queima-Roupa', anim: 'bow_shot', dur: 0.56, active: [0.3, 0.4], damage: 50, range: 3.2, arc: 60, lunge: 0.3, finisher: 'launch', hitstop: 0.1, sound: 'sniper', hitSound: 'impact', impactScale: 1.4, trail: { color: STEEL, wide: true } },
    ],
    up: { name: 'Arco para Cima', anim: 'bow_rise', dur: 0.44, active: [0.16, 0.28], damage: 34, range: 2.0, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'punch', trail: { color: GOLD, tilt: -1.3 } },
    down: { name: 'Pisão', anim: 'stomp', dur: 0.44, active: [0.17, 0.27], damage: 36, range: 1.7, arc: 120, lunge: 0.8, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'heavyPunch' },
    forward: { name: 'Corre e Chuta', anim: 'side_kick', dur: 0.42, active: [0.13, 0.24], damage: 32, range: 2.1, arc: 100, knockback: 2.6, motion: [{ t: [0, 0.2], fwd: 4.8, stopClose: true }], sound: 'swing', hitSound: 'kick' },
    back: { name: 'Recua e Atira', anim: 'bow_shot', dur: 0.5, active: [0.28, 0.38], damage: 32, range: 3.0, arc: 60, knockback: 2.0, iframes: [0, 0.22], motion: [{ t: [0, 0.18], back: 2.8 }], sound: 'sniper', hitSound: 'impact', trail: { color: STEEL } },
    side: { name: 'Giro do Arco', anim: 'bow_spin', dur: 0.46, active: [0.17, 0.34], damage: 28, range: 2.2, arc: 280, knockback: 1.6, motion: [{ t: [0, 0.25], side: 2.4 }], sound: 'swing', hitSound: 'punch', trail: { color: GOLD, wide: true } },
    air: { name: 'Arco do Alto', anim: 'bow_rise', dur: 0.42, active: [0.16, 0.3], damage: 30, range: 2.0, arc: 110, knockback: 3, slam: 14, vertical: 2.2, sound: 'swing', hitSound: 'punch', trail: { color: GOLD, tilt: 1.3 } },
  },

  // □ FLECHA DO EXÉRCITO: segure □ e a corda estica (a barra é a recarga), como o arco do Gwayne
  ranged: {
    name: 'Flecha do Exército',
    type: 'projectile',
    anim: 'bow_shot',
    origin: 'chest',
    windup: 0.2,
    recovery: 0.18,
    count: 1,
    interval: 0,
    damage: 21,
    range: 28,
    speed: 46,
    radius: 0.3,
    spread: 0,
    knockback: 0.8,
    hold: { max: 0.5, mustFill: true, anim: 'bow_aim', release: 'bow_shot', releaseWindup: 0.06, damage: 1, speed: 1, knockback: 1, radius: 1, fullHitstun: 1, auto: 0.8, color: STEEL, label: false },
    hitstun: 0.4,
    cooldown: 0,
    energyCost: 0,
    visual: 'arrow',
    color: STEEL,
    sound: 'sniper',
    hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ SALVA DO EXÉRCITO REAL (PROPOSTA): cinco flechas em leque, uma atrás da outra, como na muralha
      id: 'salvaReal',
      name: 'Salva do Exército',
      input: 'carga+ranged',
      type: 'cursedShots',
      description: 'Cinco flechas em leque, uma atrás da outra, como os arqueiros na muralha: fecha o caminho de quem vem.',
      energyCost: 20,
      cooldown: 9,
      windup: 0.16,
      count: 5,
      interval: 0.08,
      spread: 26,
      anim: 'bow_shot',
      projectile: { visual: 'arrow', color: STEEL, damage: 17, range: 26, speed: 44, radius: 0.3, knockback: 0.6, hitstun: 0.3, hitSound: 'impact' },
      ai: { when: 'far', min: 4 },
    },
    {
      // △ + ○ FLECHA NA MURALHA (PROPOSTA): a mira calma da guarita — a flecha pesada que derruba
      id: 'flechaMuralha',
      name: 'Flecha da Guarita',
      input: 'carga+physical',
      type: 'deathShot',
      description: 'Mira da guarita e solta a flecha pesada: atravessa o campo e derruba. A mira deixa ele parado um instante.',
      energyCost: 24,
      cooldown: 12,
      windup: 0.75,
      recovery: 0.3,
      aimAnim: 'bow_aim',
      fireAnim: 'bow_shot',
      aimColor: GOLD,
      projectile: { name: 'Flecha da Guarita', type: 'projectile', visual: 'arrow', color: STEEL, damage: 72, range: 36, speed: 60, radius: 0.34, knockback: 2.4, hitstun: 0.7, launch: true, hitSound: 'heavyPunch', impactScale: 1.4 },
      ai: { when: 'far', min: 6 },
    },
    {
      // R2 + △ O BILHETE DA MAEDB (cânone: ele não sabia escrever e pediu ao Gwayne que escrevesse o presente dele):
      // lê — ou finge que lê — o bilhete guardado e cria coragem
      id: 'bilheteMaedb',
      name: 'O Bilhete da Maedb',
      input: 'block+carga',
      type: 'selfBuff',
      buffType: 'bilheteMaedb',
      label: 'POR ELA',
      anim: 'breath',
      animTime: 0.4,
      sound: 'ritual',
      description: 'Tira do cinto o bilhete que o Gwayne escreveu para ele dar à Maedb e cria coragem: por 8 s atira e ataca mais rápido, as esquivas voltam e o □ sai mais forte.',
      energyCost: 18,
      cooldown: 16,
      duration: 8,
      atkSpeed: 1.15,
      refillDodges: 2,
      rangedPatch: { damageMult: 1.2 },
      color: GOLD,
      ai: { when: 'far', min: 4 },
    },
    ...trioSwaps('aed'),
  ],

  // O PRESENTE DO SAMHAIN (PROPOSTA; specials/cinematicCombo.js): o Aed abre a distância com o arco, o Cathal entra
  // agarrando, o Tadg corta — e o Aed fecha com a flecha à queima-roupa. Os três num golpe só.
  special: {
    name: 'Os Três Soldados',
    banner: 'Os três soldados de Treb Ciach!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: GOLD,
    sound: 'specialStart',
    prepare: { anim: 'bow_aim', time: 0.3 },
    dash: { speed: 24, maxTime: 0.5, contact: 1.9 },
    standOff: 1.4,
    hits: [
      { t: 0.2, anim: 'bow_swipe', dur: 0.34, share: 0.12, fx: { kind: 'punch' }, sound: 'punch', call: 'AED!', push: 0.05 },
      { t: 0.6, anim: 'shoulder_bash', dur: 0.36, share: 0.16, fx: { kind: 'punch' }, sound: 'heavyPunch', call: 'CATHAL!', victimAnim: 'stagger', push: 0.08 },
      { t: 1.0, anim: 'slash_h', dur: 0.32, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', call: 'TADG.', push: 0.05 },
      { t: 1.32, anim: 'slash_h_back', dur: 0.32, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.05 },
      { t: 1.85, anim: 'bow_shot', dur: 0.5, share: 0.44, fx: { kind: 'slash', big: true }, sound: 'sniper', closeIn: true, quake: true, final: true, shout: 'PELO REI E POR TREB CIACH!' },
    ],
    bannerAt: 0.15,
    length: 2.6,
  },

  // A ASSOMBRAÇÃO DE AED (a arte da wiki é cânone; virar Transformação é PROPOSTA): morto no ep. 3, escondido com a Maedb,
  // voltou como Assombração — azul-claro translúcido, curvado e flutuando, as mãos em garra e as chamas frias. Só o Aed
  // se transforma (nas fichas do Cathal e do Tadg a transformação não sai); fica assim até o fim do round
  awakening: {
    name: 'Assombração de Aed',
    banner: 'Maedb... abre a porta...',
    type: 'maskTransform',
    form: 'aed_assombracao',
    formBanner: 'A ASSOMBRAÇÃO DE AED',
    sound: 'fearGaze',
    tint: GHOST,
    duration: 0,
    bonusHealth: 100,
    color: GHOST,
  },

  passives: [
    { type: 'longShot', minDist: 10, mult: 1.06 }, // o arqueiro da guarita: de longe, um pouco mais de dano (PROPOSTA)
  ],
};
