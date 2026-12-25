// SENHOR VERÍSSIMO (id: verissimo) — líder da Ordo Realitas ("Veríssimo" era a designação genérica dos agentes; o
// nome verdadeiro é desconhecido). Manda as equipes em todas as temporadas, treinou vários agentes (inclusive a filha,
// Mia) e liderou os Aniquiladores. Combatente, trilha Comandante de Campo. Usa a ESPADA DO ARNALDO (herdada depois da
// morte dele) — esgrima DISCIPLINADA e econômica, o contrário do estilo teatral do Arnaldo.
// Cânone: Inteligência Estratégica (analisa o inimigo e dá ordens: os aliados ganham um ataque extra), Segredo de
// Veríssimo (sabe como vai morrer — o Kian não consegue matá-lo); bloqueou o golpe do Kian que quase matou o Arthur.
// Em 1997 carregava espingarda e faca na bandoleira (o □ é uma escopeta curta).
// NOMES (pedido do usuário: nada genérico, referência à série/RPG): "Olhos sempre abertos!" (a frase do Arnaldo que ele
// diz ao bloquear o golpe do Gal e salvar o Arthur, com a espada do amigo), "…que também sintam medo. Porque nós
// estaremos em seu caminho" (a fala dele), Varredura (o trabalho das equipes da Ordem), a trilha Comandante de Campo
// do RPG (Brecha na Guarda, Oficial Comandante) e a Ordo Realitas que ele lidera.
// Modelo próprio do Blender (public/models/verissimo.glb, tools/blender/char_verissimo.py) + acessórios (props.js addVerissimoProps).
const BLUE = 0x6ab0e0;
const STEEL = 0xd8dde4;

export default {
  id: 'verissimo',
  name: 'SENHOR VERÍSSIMO',
  model: 'verissimo',
  color: '#6ab0e0',
  origin: 'Ordo Realitas',
  vaga: 1, // na seleção, deixa um lugar vazio ao lado dele (era da Mia; dono, 2026-12-25)
  element: 'medo',
  energyColor: BLUE,
  info: {
    weapon: 'A espada do Arnaldo e uma escopeta curta',
    style: 'Esgrima disciplinada e posicionamento: dá ordens em ciclo, marca a brecha no flanco, contorna o adversário e intercepta quem avança',
    identity: 'Líder da Ordo Realitas: Inteligência Estratégica e o Segredo de Veríssimo',
    tagline: 'Olhos sempre abertos.',
  },
  stats: { moveSpeed: 7.8 },
  anims: { idle: 'idle_verissimo', run: 'run', charge: 'charge', victory: 'vic_verissimo', block: 'block_weapon' },
  chargeFx: { style: 'default', color: BLUE },
  dodge: { style: 'default', distance: 4.4 },
  // defesa de veterano (bloqueou o Kian): janela de Bloqueio Perfeito maior e o atacante fica mais tempo aberto
  defense: { perfectBlock: { window: 0.16, counterStun: 0.6 } },

  melee: {
    name: 'Espada do Arnaldo',
    strikes: [
      { name: 'Estocada do Veterano', anim: 'thrust', dur: 0.28, active: [0.09, 0.17], damage: 26, range: 2.4, arc: 50, knockback: 1.1, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Corte de Varredura', anim: 'slash_h', dur: 0.3, active: [0.09, 0.18], damage: 28, range: 2.1, arc: 120, knockback: 1.2, lunge: 1.1, sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL } },
      { name: 'Revés do Comandante', anim: 'slash_h_back', dur: 0.3, active: [0.09, 0.18], damage: 28, range: 2.1, arc: 120, knockback: 1.2, lunge: 1.0, sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, flip: true } },
      { name: 'Pela Ordo Realitas', anim: 'slash_v', dur: 0.46, active: [0.18, 0.28], damage: 56, range: 2.3, arc: 80, lunge: 1.5, finisher: 'launch', guardCrush: 20, sound: 'slashFinal', hitSound: 'heavyPunch', impactScale: 1.5, trail: { color: BLUE, roll: 1.55, big: true } },
    ],
    up: { name: 'Ergam-se, Agentes', anim: 'slash_up', dur: 0.44, active: [0.15, 0.27], damage: 38, range: 2.2, arc: 110, lunge: 0.9, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: BLUE, tilt: -1.3 } },
    down: { name: 'Fim da Varredura', anim: 'slash_v', dur: 0.5, active: [0.19, 0.3], damage: 46, range: 2.2, arc: 110, lunge: 1, finisher: 'knockdown', sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.4, trail: { color: BLUE, roll: 1.5 } },
    forward: { name: 'Interceptação', anim: 'dash_slash', dur: 0.42, active: [0.12, 0.24], damage: 36, range: 2.2, arc: 120, knockback: 2.4, motion: [{ t: [0, 0.22], fwd: 4.4, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 0.1 } },
    // OLHOS SEMPRE ABERTOS!: postura de guarda — se for atacado no físico na janela, bloqueia e revida (como quando parou o
    // golpe do Gal que ia matar o Arthur)
    back: {
      name: 'Olhos Sempre Abertos!', anim: 'counter_stance', dur: 0.62, active: [0.62, 0.62], damage: 0, range: 0, arc: 0, knockback: 0,
      counter: { window: [0.05, 0.5], riposte: { damage: 55, finisher: 'launch', anim: 'iai_slash', sound: 'slashFinal' } },
      sound: 'blade',
    },
    side: { name: 'Flanco da Ordem', anim: 'slash_h', dur: 0.34, active: [0.1, 0.2], damage: 30, range: 2.1, arc: 130, knockback: 1.8, motion: [{ t: [0, 0.22], side: 2.4 }], sound: 'blade', hitSound: 'bladeHit', trail: { color: STEEL, tilt: 0.2 } },
    air: { name: 'Salto do Veterano', anim: 'air_slash', dur: 0.42, active: [0.15, 0.32], damage: 36, range: 2.2, arc: 100, knockback: 3.2, slam: 16, vertical: 2.4, sound: 'blade', hitSound: 'bladeHit', trail: { color: BLUE, roll: 1.5 } },
  },

  // □: escopeta curta (o Veríssimo de 1997): leque forte de perto, fraco de longe
  ranged: {
    name: 'Escopeta de Varredura',
    type: 'projectile',
    anim: 'shoot_rifle',
    showProp: 'shotgun',
    windup: 0.24,
    recovery: 0.42,
    count: 5,
    interval: 0,
    damage: 11,
    range: 10,
    speed: 55,
    radius: 0.3,
    spread: 0.36,
    knockback: 2.2,
    hitstun: 0.3,
    cooldown: 2.2,
    energyCost: 0,
    visual: 'pellet',
    color: 0xffd27a,
    sound: 'shotgun',
    hitSound: 'impact',
  },

  // v6.5.0 — KIT REFORMULADO (docs/reanalise-kits-defasados.md §1): os quatro poderes saíram dos tipos genéricos
  // (selfBuff/analyze/dashStrike/heavyProtection) para os dele (combat/verissimoPowers.js). A jaqueta virou passiva.
  abilities: [
    {
      // cânone: analisa o inimigo e dá ordens — os aliados ganham um ataque extra. Cada uso dá a próxima ordem do ciclo
      id: 'inteligenciaEstrategica',
      name: 'Inteligência Estratégica',
      input: 'carga+physical', // △ + ○ / Y + B
      type: 'verOrders',
      anim: 'point',
      description: 'Dá a próxima ORDEM do ciclo (a HUD mostra qual): AVANÇAR (mais rápido e golpes mais ligeiros), SEGURAR (leva 25% menos e aguenta 1 golpe sem recuar) ou FLANQUEAR (o próximo golpe pelo lado ou pelas costas dobra). Toda ordem dura 7 s e rende um corte extra a cada golpe; na batalha em equipe as assistências ficam prontas na hora.',
      energyCost: 20,
      cooldown: 12,
      duration: 7,
      extraHit: { damage: 9, delay: 0.1, color: BLUE },
      orderAllies: true,
      color: BLUE,
    },
    {
      // trilha Comandante de Campo (RPG): Brecha na Guarda — ele lê a guarda e mostra por onde entrar
      id: 'analiseTatica',
      name: 'Brecha na Guarda',
      input: 'carga+ranged', // △ + □ / Y + X
      type: 'guardBreach',
      description: 'Lê a guarda do adversário e marca os FLANCOS dele por 6 s: golpe que entra pelo lado ou pelas costas quebra a defesa e causa 30% a mais. Combina com o Estrategista e com o Flanco da Ordem (← ○).',
      energyCost: 20,
      cooldown: 15,
      windup: 0.3,
      range: 14,
      duration: 6,
      flankTaken: 1.3,
      minAngle: 50,
      color: BLUE,
    },
    {
      // "…Porque nós estaremos em seu caminho": finca a espada e corta quem vier
      id: 'investida',
      name: 'Em Seu Caminho',
      input: 'block+jump', // R2 + × / RT + A
      type: 'interceptStance',
      description: '"Nós estaremos em seu caminho." Finca a espada e espera por até 1 s: quem avançar até ele (corrida, investida, dash ou teleporte para perto) leva o corte primeiro e cai. Não segura golpe parado nem tiro: é a aproximação que ele intercepta.',
      energyCost: 15,
      cooldown: 9,
      window: [0.12, 1.1],
      recovery: 0.35,
      reach: 3.6,
      minClosing: 5.5,
      damage: 48,
      taunt: 'EM SEU CAMINHO',
      label: 'NÓS ESTAREMOS EM SEU CAMINHO',
      color: BLUE,
    },
    {
      // trilha Comandante de Campo (RPG): Estrategista — ele se posiciona onde a brecha está
      id: 'estrategista',
      name: 'Estrategista',
      input: 'carga+dodge', // △ + L2 / Y + LT
      type: 'flankStep',
      description: 'Contorna o adversário num passo rápido e para no FLANCO dele, já virado para atacar (intocável no começo do passo). Abre a Brecha na Guarda e a Ordem: Flanquear.',
      energyCost: 10,
      cooldown: 6,
      range: 7,
      distance: 1.9,
      angle: 110,
      time: 0.28,
      recovery: 0.08,
      color: BLUE,
    },
  ],

  // OFICIAL COMANDANTE (o último poder da trilha Comandante de Campo, RPG): comanda o ataque — avança (dá para esquivar do
  // avanço), uma série de estocadas e cortes e finaliza com a espada do Arnaldo
  special: {
    // OFICIAL COMANDANTE: a Inteligência Estratégica — ele aponta, lê o adversário e entra exatamente nas brechas (o
    // lampejo azul marca onde a espada do Arnaldo vai entrar). O alvo sai ANALISADO (leva mais dano) e, na batalha em
    // equipe, os agentes recebem a ordem: as assistências ficam prontas na hora.
    name: 'Oficial Comandante',
    banner: 'Que também sintam medo!',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: BLUE,
    sound: 'specialStart',
    prepare: { anim: 'ver_command', time: 0.5, fx: 'bladeGlow' },
    dash: { speed: 20, maxTime: 0.5, contact: 2.0 },
    hits: [
      { t: 0.75, anim: 'ver_thrust', dur: 0.3, share: 0.14, fx: { kind: 'stab' }, sound: 'bladeHit', foresee: true },
      { t: 1.15, anim: 'ver_thrust', dur: 0.3, share: 0.14, fx: { kind: 'stab' }, sound: 'bladeHit', foresee: true },
      { t: 1.55, anim: 'ver_thrust', dur: 0.3, share: 0.16, fx: { kind: 'stab' }, sound: 'bladeHit', foresee: true, call: 'BRECHA NA GUARDA' },
      { t: 2.15, anim: 'ver_cut', dur: 0.5, share: 0.56, fx: { kind: 'cross', big: true }, sound: 'slashFinal', final: true },
    ],
    afterBuff: { type: 'analyzed', name: 'ANALISADO', duration: 5, takenMult: 1.2 },
    orderAllies: true,
    bannerAt: 0.2,
    length: 3.1,
  },


  // DESPERTAR: Líder da Ordo Realitas (sem forma própria) — até o fim do round
  awakening: {
    name: 'Líder da Ordo Realitas',
    banner: 'Líder da Ordo Realitas',
    type: 'awakenMode',
    anim: 'point',
    mult: 1.15, affects: ['melee', 'ranged', 'ability'], takenMult: 0.85, cdRate: 1.3, aura: 'sigil', color: BLUE, heal: 0.1,
    // veste a Jaqueta de Veríssimo até o fim do round, numa versão melhor: as costuras acendem no azul da Ordo
    // (PROPOSTA visual, pedido do dono: "como a barba da Calamidade do Kian")
    props: [['jacket', true], ['ordoSeams', true]],
  },

  passives: [
    { type: 'verissimoSecret' }, // Segredo de Veríssimo: uma vez por partida, o golpe fatal o deixa com 1 de vida
    // JAQUETA DE VERÍSSIMO (a jaqueta de couro passada entre os agentes, item amaldiçoado da wiki): o primeiro golpe que o
    // derrubaria em cada round não derruba — a jaqueta aparece no corpo e ele recua de pé (damage.js)
    { type: 'verissimoJacket' },
  ],
};
