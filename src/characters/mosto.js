// MOSTO (id: mosto) — Transtornados (Hexatombe), o segurança do The Monica Club e o gigante de Giovanni Opspor
// (pedido do dono, 2026-12-12: "comece a fazer personagens da equipe dos Transtornados"). Wiki "Mosto":
//   homem GRANDE e CORPULENTO, cheio de cicatrizes e COSTURAS, a tatuagem do símbolo do DIABO no braço esquerdo; só o
//   AVENTAL DE AÇOUGUEIRO branco manchado de sangue, a calça cinza, os pés descalços, o SACO DE PÃO cobrindo o rosto e
//   ARAMES FARPADOS DOURADOS enrolados pelo corpo todo; carrega o CUTELO. Por baixo do saco: o rosto desfigurado pelo
//   Colosso, o lado direito cheio de feridas mal costuradas, os arames saindo do buraco do OLHO ESQUERDO e o olho que
//   sobrou com a íris VERMELHA.
//   Fala o mínimo (uma palavra, às vezes); leal a Giovanni, melhor amigo do Tarrafa; facilmente enganado (deixou a Kemi
//   entrar). Ex-segurança de creche ("Mosto" era como as crianças falavam "monstro"); fez um PACTO para salvar o emprego
//   e virou lutador do submundo ocultista; perdeu para o COLOSSO e sobreviveu com o rosto destruído. No Hexatombe, o
//   Sino da Coroa de Espinhos inflama o ódio: ignora Giovanni e vai atrás do Dalmo — "COLOSSO... EU VIM TE BUSCAR." —
//   e morre com a cabeça esmagada no chão.
//   Habilidade da ficha: TROCAÇÃO JUSTA (convida o alvo para uma luta à mão em que todo golpe acerta; só depois de tirar
//   o saco de pão).
// PROPOSTA de jogo (marcada): o elemento (Sangue, como os Apóstolos de Sangue da equipe), os números, o arame dourado
// como □ e como puxão, o agarrão de segurança, o Monstro, o especial em cima da fala do ep. 5 e a Transformação SEM
// MÁSCARA (tira o saco de pão; forms/mosto_sem_mascara.js), onde o especial vira a Trocação Justa.
const BLOOD = 0xb0141a;
const GOLD = 0xd8a640; // os arames farpados dourados
const STEEL = 0xc8ccd0;

export const MOSTO_KIT = {
  stats: { moveSpeed: 7.0, attackSpeed: 0.92 }, // lento e pesado, mas o Lírio segue o mais lento do elenco (PROPOSTA)
  anims: { idle: 'idle_dalmo', run: 'run', charge: 'charge', victory: 'vic_mosto', block: 'block_weapon' },
  chargeFx: { style: 'default', color: GOLD },
  dodge: { style: 'default', distance: 3.9 }, // pesado: a esquiva mais curta

  // o CUTELO de açougueiro (cânone): cutiladas curtas que pesam, a cabeça ensacada no meio e o golpe de carneiro no fim
  melee: {
    name: 'Cutelo',
    strikes: [
      { name: 'Cutilada', anim: 'slash_h', dur: 0.36, active: [0.12, 0.21], damage: 32, range: 1.9, arc: 120, knockback: 1.4, lunge: 0.9, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL } },
      { name: 'Volta do Cutelo', anim: 'slash_h_back', dur: 0.36, active: [0.12, 0.21], damage: 32, range: 1.9, arc: 120, knockback: 1.4, lunge: 0.8, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, flip: true } },
      { name: 'Cabeça no Saco', anim: 'headbutt', dur: 0.4, active: [0.16, 0.26], damage: 34, range: 1.5, arc: 90, knockback: 1.5, lunge: 0.9, guardCrush: 14, sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.3 },
      { name: 'Carneada', anim: 'slash_v', dur: 0.6, active: [0.26, 0.38], damage: 60, range: 2.0, arc: 90, lunge: 1.4, finisher: 'launch', hitstop: 0.12, sound: 'slashFinal', hitSound: 'axeHit', impactScale: 1.6, trail: { color: BLOOD, big: true } },
    ],
    up: { name: 'Cutelo de Baixo', anim: 'slash_up', dur: 0.46, active: [0.16, 0.28], damage: 40, range: 1.9, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, tilt: -1.3 } },
    down: { name: 'Na Tábua de Carne', anim: 'slash_d', dur: 0.52, active: [0.21, 0.32], damage: 46, range: 1.9, arc: 120, lunge: 1, finisher: 'knockdown', otg: true, sound: 'swing', hitSound: 'axeHit', impactScale: 1.4, trail: { color: BLOOD, roll: 1.2 } },
    forward: { name: 'Segurança na Porta', anim: 'shoulder_charge', dur: 0.48, active: [0.15, 0.28], damage: 38, range: 1.9, arc: 110, knockback: 3.4, guardCrush: 24, motion: [{ t: [0, 0.26], fwd: 5.0, stopClose: true }], sound: 'swing', hitSound: 'heavyPunch' },
    back: { name: 'Recua e Corta', anim: 'slash_v', dur: 0.54, active: [0.3, 0.4], damage: 36, range: 1.9, arc: 80, knockback: 2.2, iframes: [0, 0.2], motion: [{ t: [0, 0.2], back: 2.0 }], sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, roll: 1.5 } },
    side: { name: 'Cutilada Larga', anim: 'slash_h', dur: 0.46, active: [0.15, 0.27], damage: 32, range: 2.0, arc: 170, knockback: 2.0, motion: [{ t: [0, 0.22], side: 2.0 }], sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, wide: true } },
    air: { name: 'Cutelo do Alto', anim: 'air_slash', dur: 0.46, active: [0.16, 0.31], damage: 38, range: 1.9, arc: 110, knockback: 3, slam: 18, vertical: 2.0, sound: 'swing', hitSound: 'axeHit', trail: { color: STEEL, roll: 1.4 } },
  },

  // □ ARAME DOURADO (PROPOSTA; cânone: os arames farpados dourados enrolados pelo corpo): solta um laço do arame e chicoteia
  // à frente — corta e faz SANGRAR; devagar e curto, mas pesa
  ranged: {
    name: 'Arame Dourado',
    type: 'projectile',
    anim: 'chain_throw',
    origin: 'chest',
    windup: 0.22,
    recovery: 0.34,
    count: 1,
    interval: 0,
    damage: 26,
    range: 14,
    speed: 40,
    radius: 0.34,
    knockback: 0.7,
    hitstun: 0.3,
    cooldown: 2.4,
    energyCost: 0,
    visual: 'barbed',
    color: GOLD,
    onHit: { bleed: { dps: 3, duration: 2 } },
    sound: 'whip',
    hitSound: 'bladeHit',
  },

  abilities: [
    {
      // △ + L2 SEM INGRESSO, NÃO ENTRA (cânone: o segurança da porta do The Monica Club, barrando quem não tinha ingresso):
      // avança, agarra pela gola, duas cabeçadas com o saco de pão e joga longe, como quem tira alguém da fila
      id: 'semIngresso',
      name: 'Sem Ingresso, Não Entra',
      input: 'carga+dodge', // △ + L2 / Y + LT
      type: 'arenaGrab',
      description: 'Avança e agarra pela gola: duas cabeçadas segurando e joga o adversário longe, como quem tira alguém da porta. Não dá para defender — só esquivar.',
      energyCost: 28,
      cooldown: 12,
      windup: 0.34,
      range: 1.8,
      lunge: 7,
      hold: 1.0,
      blows: 2,
      blowAnims: ['headbutt', 'headbutt'],
      blowDamage: 18,
      final: 'throw',
      finalDamage: 40,
      label: 'SEM INGRESSO!',
      color: BLOOD,
    },
    {
      // △ → □ VEM (PROPOSTA; cânone: os arames dourados saem do buraco do olho esquerdo): o arame enrola a presa, PUXA até
      // ele e o cutelo desce — "Vem." (uma palavra, como ele fala)
      id: 'vemMosto',
      name: 'Vem.',
      input: 'carga+ranged', // △ + □ / Y + X
      type: 'tongueLash',
      description: 'O arame dourado dispara do rosto e enrola a presa (até ~7 m à frente): PUXA até ele e o cutelo desce — sangra. Não dá para defender depois de pego; esquivar o arame escapa, e errar deixa ele aberto.',
      anim: 'chain_pull',
      rope: true,
      ropeThick: 0.05,
      label: 'PUXADO PELO ARAME',
      color: GOLD,
      energyCost: 22,
      cooldown: 10,
      windup: 0.36,
      pull: 0.42,
      recovery: 0.5,
      stun: 0.35,
      range: 7,
      damage: 52,
      bleed: { dps: 4, duration: 2.5 },
    },
    {
      // R2 + △ CARNEAR (PROPOSTA): ergue o cutelo com as duas mãos e desce sem parar no golpe de ninguém (aguenta
      // apanhando); em quem está no chão, atordoado ou agarrado, corta mais fundo
      id: 'carnear',
      name: 'Carnear',
      input: 'block+carga', // R2 + △ / RT + Y
      type: 'heavyBlow',
      description: 'Ergue o cutelo e desce com tudo: não recua apanhando enquanto prepara, quebra a defesa e faz SANGRAR. Em quem está atordoado, agarrado ou caído, corta 50% mais fundo.',
      energyCost: 25,
      cooldown: 12,
      anim: 'slash_finisher',
      duration: 0.9,
      armorFrom: 0.05,
      impact: 0.4,
      step: 5,
      stepTime: 0.3,
      track: true,
      range: 2.4,
      arc: 140,
      damage: 64,
      knockback: 2.4,
      guardBreak: true,
      bleed: { dps: 5, duration: 3 },
      downBonus: 1.5,
      downLabel: 'CARNEOU!',
      whiffRecovery: 0.4,
      hitSound: 'axeHit',
      color: BLOOD,
    },
    {
      // R2 + × MONSTRO (cânone: "Mosto" era o jeito das crianças da creche dizerem "monstro"): urra e se fecha — por 6 s
      // os golpes de perto pesam mais e fazem sangrar, e ele aguenta 3 golpes sem recuar
      id: 'monstro',
      name: 'Monstro',
      input: 'block+jump', // R2 + × / RT + A
      type: 'selfBuff',
      buffType: 'monstroMosto',
      label: 'MONSTRO',
      anim: 'taunt_roar',
      animTime: 0.55,
      sound: 'powerUp',
      description: 'Urra como o monstro que as crianças viam: por 6 s os golpes físicos ficam 15% mais fortes e fazem sangrar, e ele aguenta 3 golpes sem recuar.',
      energyCost: 20,
      cooldown: 16,
      duration: 6,
      damageMult: 1.15,
      affects: ['melee'],
      meleeBleed: { dps: 3, duration: 2 },
      armor: 3,
      redAura: BLOOD,
      color: BLOOD,
    },
  ],

  // COLOSSO... EU VIM TE BUSCAR. (a fala dele no ep. 4 de Hexatombe, indo atrás do Dalmo): atravessa a arena, cutiladas,
  // agarra pelo pescoço e esmaga a cara do alvo no chão — o que ele queria fazer com o Colosso (PROPOSTA: a coreografia)
  // EU VIM TE BUSCAR (combat/specials/mostoSpecials.js → bellHunt; base canônica: o Sino da Coroa inflama o ódio, os
  // arames do olho, o cutelo e a cabeça esmagada no chão do ep. 5 — a cena e os números são PROPOSTA): o sino toca, os
  // arames disparam do rosto (esquivar ou estar a mais de 11 m escapa), puxam a presa, duas cutiladas segurando pela
  // gola (sangram) e a cabeça dela no chão
  special: {
    name: 'Eu Vim Te Buscar',
    banner: 'COLOSSO... EU VIM TE BUSCAR.',
    type: 'bellHunt',
    energyCost: 50,
    cooldown: 14,
    color: BLOOD,
    sound: 'specialStart',
    range: 11,
    windup: 0.62,
    missRecovery: 0.7,
    bleed: { dps: 5, duration: 3 },
    length: 3.2,
  },

  passives: [
    { type: 'thickSkin', knockback: 0.8, chip: 0.6, guard: 0.75 }, // o corpanzil de cicatrizes e costuras
    { type: 'heavyHand', knockback: 1.2, hitstun: 0.04 },
    // ÓDIO DO SINO (cânone: o Sino da Coroa de Espinhos inflama o ódio e ele ignora até o Giovanni): com pouca vida, bate
    // mais forte e mais rápido
    { type: 'revenge', below: 0.3, label: 'ÓDIO DO SINO', mult: 1.25, speedMult: 1.1, duration: 8, energy: 30 },
    // COLOSSO... (cânone: o rancor contra quem desfigurou o rosto dele): bate mais forte no Dalmo e no Colosso
    { type: 'rivalry', ids: ['dalmo', 'colosso'], mult: 1.15, label: 'COLOSSO...' },
  ],
};

export default {
  id: 'mosto',
  name: 'MOSTO',
  model: 'mosto',
  color: '#c8a050',
  origin: 'Transtornados', // Hexatombe (o The Monica Club, sob Giovanni Opspor)
  element: 'sangue', // PROPOSTA: os Transtornados são os Apóstolos de Sangue do Hexatombe
  energyColor: GOLD,
  info: {
    weapon: 'O Cutelo e os Arames Farpados Dourados',
    style: 'Gigante lento: cutiladas pesadas, o arame que puxa, o agarrão de segurança e não recua apanhando',
    identity: 'O segurança ensacado do The Monica Club — tirando o saco de pão, vira o Mosto Sem Máscara',
    tagline: 'Vem.',
  },
  ...MOSTO_KIT,
  ai: { abilityRate: 1.25 },

  // TRANSFORMAÇÃO (Barra cheia + vida baixa, segurando △): SEM MÁSCARA — segura o saco de pão pelas bordas e arranca:
  // aparece o rosto desfigurado pelo Colosso, o arame saindo do olho e o olho vermelho; urra — até o fim do round.
  // Cânone: a Trocação Justa só existe depois de tirar o saco (o especial da forma).
  awakening: {
    name: 'Sem Máscara',
    banner: 'Sem Máscara',
    type: 'maskTransform',
    scene: 'unbag',
    form: 'mosto_sem_mascara',
    formBanner: 'MOSTO SEM MÁSCARA',
    swap: [['bag', false], ['unmasked', true]],
    finalAnim: 'taunt_roar',
    sound: 'powerUp',
    tint: 0xd01818,
    duration: 0, // até o fim do round
    bonusHealth: 100,
    color: BLOOD,
  },
};
