// KENAN THOMAS (id: kenan_thomas) — Ordo Realitas, a EQUIPE KELVIN. Pedido do dono (2026-12-23: "kenan e outros membros da
// equipe kelvin virão para o modo de luta"). O id não é `kenan` porque esse já é o NPC da cela (retrato e falas do modo
// Outro Lado). Wiki "Kenan Thomas" / O Segredo na Floresta, ep. 15 e 16: o técnico em DETONAÇÃO e cérebro da equipe do
// Miguel (o Ferreiro) e da Mariana; mochila de explosivos, coquetéis molotov, claustrofobia; 36 anos na cela branca.
// Aqui ele é o JOVEM, com a roupa da arte da Equipe Kelvin; o velho da cela é a skin KENAN — O PRISIONEIRO
// (selectableForms.js), com o mesmo kit. PROPOSTA: a Glock, o elemento, os nomes dos golpes e todos os números.
// Modelos: kenan_jovem.glb (tools/blender/char_kenan_jovem.py) e kenan.glb; as peças da mão em models/kenanProps.js.
const OLIVE = 0xb8a050;
const FIRE = 0xff8a30;

export default {
  id: 'kenan_thomas',
  name: 'KENAN THOMAS',
  model: 'kenan_jovem',
  color: '#b8a050',
  origin: 'Ordo Realitas',
  element: 'energia', // PROPOSTA (sem afinidade no cânone): os explosivos
  energyColor: FIRE,
  info: {
    weapon: 'Cargas de demolição com detonador, coquetéis molotov e uma pistola',
    style: 'Monta o terreno: planta cargas, conduz o adversário para cima delas e aperta o botão na hora certa',
    identity: 'O técnico em detonação e cérebro da Equipe Kelvin, antes de Santo Berço',
    tagline: 'Três cargas, um botão. Agora é só você dar o passo errado.',
  },
  stats: { moveSpeed: 7.6 },
  anims: { idle: 'idle_fist', run: 'run', charge: 'concentrate', victory: 'vic_kenan', block: 'block' },
  chargeFx: { style: 'default', color: OLIVE },
  dodge: { style: 'default', distance: 4.6 },

  melee: {
    name: 'Punhos de Demolidor',
    strikes: [
      { name: 'Direto curto', anim: 'jab', dur: 0.28, active: [0.08, 0.15], damage: 23, range: 1.9, arc: 90, knockback: 0.8, lunge: 1.0, sound: 'swing', hitSound: 'punch' },
      { name: 'Cruzado', anim: 'cross', dur: 0.31, active: [0.1, 0.18], damage: 26, range: 1.95, arc: 90, knockback: 0.9, lunge: 1.0, sound: 'swing', hitSound: 'punch' },
      { name: 'Gancho', anim: 'hook_r', dur: 0.36, active: [0.13, 0.22], damage: 29, range: 1.9, arc: 120, knockback: 1.1, lunge: 0.9, sound: 'swing', hitSound: 'punch' },
      { name: 'Joelhada', anim: 'knee', dur: 0.36, active: [0.13, 0.22], damage: 30, range: 1.8, arc: 80, knockback: 1.0, lunge: 1.0, sound: 'swing', hitSound: 'heavyPunch' },
      { name: 'Derrubar a Parede', anim: 'kick_front', dur: 0.6, active: [0.24, 0.36], damage: 58, range: 2.3, arc: 80, lunge: 1.4, finisher: 'launch', hitstop: 0.11, guardCrush: 24, sound: 'kick', hitSound: 'heavyPunch', impactFx: 'smash', impactScale: 1.6 },
    ],
    up: { name: 'Gancho de baixo', anim: 'uppercut', dur: 0.45, active: [0.16, 0.27], damage: 36, range: 1.9, arc: 100, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.4 },
    down: { name: 'Pisão', anim: 'stomp', dur: 0.52, active: [0.22, 0.32], damage: 39, range: 2.0, arc: 110, lunge: 0.8, finisher: 'knockdown', otg: true, sound: 'kick', hitSound: 'heavyPunch', groundFx: 'dust', groundScale: 0.7 },
    forward: { name: 'Ombrada', anim: 'shoulder_bash', dur: 0.44, active: [0.14, 0.26], damage: 34, range: 2.0, arc: 100, knockback: 2.4, motion: [{ t: [0, 0.24], fwd: 4.8, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Recua e chuta', anim: 'kick_front', dur: 0.5, active: [0.27, 0.37], damage: 31, range: 2.3, arc: 80, knockback: 2.8, iframes: [0, 0.2], motion: [{ t: [0, 0.18], back: 2.4 }], sound: 'kick', hitSound: 'kick' },
    side: { name: 'Chute de passagem', anim: 'kick_round', dur: 0.44, active: [0.15, 0.26], damage: 29, range: 2.1, arc: 160, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.3 }], sound: 'kick', hitSound: 'kick' },
    air: { name: 'Chute do alto', anim: 'air_kick', dur: 0.43, active: [0.14, 0.3], damage: 33, range: 2.0, arc: 105, knockback: 3, slam: 15, vertical: 2.2, sound: 'kick', hitSound: 'heavyPunch' },
  },

  // □ PISTOLA (PROPOSTA; agente da Ordem em campo): três tiros leves, para empurrar o alvo para cima da carga
  ranged: {
    name: 'Pistola',
    description: 'Saca a pistola e dá três tiros rápidos: pouco dano, mas empurra o adversário para onde a carga está.',
    type: 'projectile', anim: 'point', showProp: 'glock', origin: 'chest',
    windup: 0.2, recovery: 0.26, count: 3, interval: 0.13, damage: 13, range: 28, speed: 95, radius: 0.24, spread: 0.015,
    knockback: 1.2, hitstun: 0.26, cooldown: 2.1, energyCost: 0, visual: 'bullet', color: 0xffe08a, sound: 'rifleShot', hitSound: 'impact',
  },

  abilities: [
    {
      // △ + □ CARGA DE DEMOLIÇÃO (cânone: a mochila de explosivos): não estoura sozinha — quem manda é o detonador
      id: 'cargaDemolicao',
      name: 'Carga de Demolição',
      input: 'carga+ranged',
      type: 'demoCharge',
      ritual: false,
      description: 'Planta uma carga no chão (até 3). Com o analógico para a frente, joga ela aos pés do adversário. A carga só estoura com o Detonador.',
      energyCost: 10,
      cooldown: 2.6,
      max: 3,
      life: 25,
      range: 10,
      radius: 2.4,
      damage: 44,
      knockback: 3,
      launch: true,
      guardCrush: 18,
      color: FIRE,
      ai: { when: 'any' },
    },
    {
      // R2 + × DETONADOR (cânone): o botão
      id: 'detonador',
      name: 'Detonador',
      input: 'block+jump',
      type: 'demoDetonate',
      ritual: false,
      description: 'Estoura todas as cargas em cascata, da mais perto para a mais longe. No mesmo alvo, cada carga seguinte dói menos. Sem carga no chão, não gasta nada.',
      energyCost: 10,
      cooldown: 4,
      windup: 0.18,
      gap: 0.13,
      cold: { mult: 1.35, grow: 0.6 },
      shout: 'FOGO NO BURACO!',
      color: FIRE,
      ai: { when: 'any' },
    },
    {
      // △ + ○ COQUETEL MOLOTOV (cânone: ele distribui molotovs na fuga da caverna)
      id: 'molotovKenan',
      name: 'Coquetel Molotov',
      input: 'carga+physical',
      type: 'lanternThrow',
      lob: 'molotov',
      ritual: false,
      description: 'Arremessa um coquetel molotov: a garrafa estoura e deixa o chão queimando, fechando a passagem.',
      energyCost: 18,
      cooldown: 9,
      windup: 0.3,
      recovery: 0.3,
      flight: 0.5,
      range: 13,
      radius: 1.9,
      damage: 36,
      knockback: 2,
      fire: { radius: 2.1, life: 5.5, dps: 15 },
      showProp: 'molotov',
      color: FIRE,
      ai: { when: 'far', min: 3 },
    },
    {
      // △ + L2 RECUO MINADO: sai de perto e deixa o presente
      id: 'recuoMinado',
      name: 'Recuo Minado',
      input: 'carga+dodge',
      type: 'demoRetreat',
      ritual: false,
      description: 'Pula para trás, protegido no começo do salto, e deixa uma carga de pavio curto onde estava. Essa estoura sozinha.',
      energyCost: 18,
      cooldown: 10,
      time: 0.42,
      distance: 4.6,
      iframes: 0.3,
      fuse: 0.75,
      radius: 2.2,
      damage: 40,
      shout: 'PAVIO CURTO!',
      color: FIRE,
      ai: { when: 'close' },
    },
    {
      // R2 + △ CABEÇA FRIA (cânone: o cérebro da equipe, o que pensa antes de agir)
      id: 'cabecaFria',
      name: 'Cabeça Fria',
      input: 'block+carga',
      type: 'selfBuff',
      buffType: 'cabecaFria',
      label: 'CABEÇA FRIA',
      ritual: false,
      description: 'Respira e calcula: por 8 s recebe 20% menos dano, e a próxima detonação nesse tempo sai 35% mais forte e mais larga.',
      energyCost: 18,
      cooldown: 16,
      duration: 8,
      takenMult: 0.8,
      color: OLIVE,
      ai: { when: 'any' },
    },
  ],

  // DEMOLIÇÃO CONTROLADA (PROPOSTA, em cima do ofício dele): cinco cargas em volta do alvo e o botão, de costas
  special: {
    name: 'Demolição Controlada',
    banner: 'Ninguém olha para trás.',
    type: 'demolicaoControlada', // specials/proprios.js
    energyCost: 50,
    cooldown: 14,
    color: FIRE,
    sound: 'specialStart',
  },

  // DESPERTAR: a EQUIPE KELVIN (cânone: ele, a Mariana e o Miguel). PROPOSTA o efeito
  awakening: {
    name: 'Pela Equipe Kelvin',
    banner: 'Mariana. Miguel. Essa é por nós três.',
    type: 'awakenMode',
    mult: 1.13, affects: ['melee', 'ability'], cdRate: 1.35, takenMult: 0.92, speedMult: 1.06, heal: 0.1, aura: 'flame', color: FIRE,
  },

  passives: [
    { type: 'blastProof', name: 'Longe do Estilhaço', mult: 0.8 }, // técnico em detonação: sabe onde ficar quando estoura
    { type: 'elementalAffinity', element: 'morte', mult: 1, resist: 0.9 }, // atravessou a névoa de Santo Berço
  ],
};
