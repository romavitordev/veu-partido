// CAÍTO — ÓDIO SUPRIMIDO (Hexatombe). Não aparece na seleção: o Caíto vira esta forma na Transformação (Barra cheia +
// vida baixa, segurando △) por um tempo e, quando a explosão passa, fica EXAUSTO (combat/specials/maskTransform.js:
// sp.exhaust).
// Cânone (wiki "Caíto Rocha", Poder de Sacrifício): "Ao explodir de raiva, Caíto assume uma forma demoníaca, tentando
// avançar em qualquer pessoa para feri-la [...] ao término da explosão, ele fica exausto." O rosto demoníaco (dentes
// afiados, esclera preta e íris vermelha), os braços abrindo em cortes profundos, o sangue cristalizado no pescoço e nas
// mãos, as orelhas pontudas; perde o senso da realidade, ri e berra com a voz duplicada, curvado, e MORDE (o pescoço do
// Eloy). A arte "Arte Caíto Transformado em Hexatombe".
// PROPOSTA de jogo (marcada): esquece o revólver e as defesas — só garras, mordidas e avanço; mais rápido e mais forte, e
// o especial vira o bote da mordida.
import base from '../caito.js';

const BLOOD = 0xd01818;
const CLAW = { sound: 'blade', hitSound: 'clawHit', trail: { color: BLOOD } };

export default {
  ...base,
  id: 'caito_odio',
  form: true,
  baseId: 'caito',
  name: 'CAÍTO — ÓDIO SUPRIMIDO',
  model: 'caito_odio',
  energyColor: BLOOD,
  info: {
    weapon: 'Garras e dentes',
    style: 'Possuído pelo estigma: avança em qualquer um, rasga e morde — e quando passa, cai exausto',
    identity: 'O Ódio Suprimido do sacrifício da PSIKOLERA',
    tagline: '(ri com duas vozes)',
  },
  stats: { moveSpeed: 9.0, attackSpeed: 1.15 },
  anims: { ...base.anims, idle: 'idle_caito' },
  melee: {
    name: 'Garras e dentes',
    strikes: [
      { name: 'Garra', anim: 'ai_claw_r', dur: 0.3, active: [0.1, 0.18], damage: 30, range: 2.0, arc: 130, knockback: 0.8, lunge: 1.4, ...CLAW },
      { name: 'Outra garra', anim: 'ai_claw_l', dur: 0.3, active: [0.1, 0.18], damage: 30, range: 2.0, arc: 130, knockback: 0.8, lunge: 1.4, ...CLAW, trail: { color: BLOOD, flip: true } },
      { name: 'Rasgo duplo', anim: 'ai_claw_r', dur: 0.34, active: [0.1, 0.2], damage: 34, range: 2.0, arc: 140, knockback: 1.0, lunge: 1.3, bleed: { dps: 4, duration: 2 }, ...CLAW },
      { name: 'Mordida no pescoço', anim: 'raziel_bite', dur: 0.46, active: [0.16, 0.28], damage: 56, range: 1.9, arc: 100, lunge: 1.7, finisher: 'launch', bleed: { dps: 6, duration: 3 }, sound: 'slashFinal', hitSound: 'clawHit', trail: { color: BLOOD, big: true } },
    ],
    up: { name: 'Garra para cima', anim: 'ai_claw_r', dur: 0.4, active: [0.13, 0.22], damage: 40, range: 2.0, arc: 120, lunge: 1.0, finisher: 'launchHigh', launcher: true, ...CLAW },
    down: { name: 'Pula em cima', anim: 'stomp', dur: 0.48, active: [0.2, 0.3], damage: 46, range: 1.9, arc: 120, lunge: 1.2, finisher: 'knockdown', sound: 'swing', hitSound: 'heavyPunch', impactScale: 1.4 },
    forward: { name: 'Bote', anim: 'ai_claw_r', dur: 0.44, active: [0.16, 0.28], damage: 38, range: 2.1, arc: 120, knockback: 2.0, motion: [{ t: [0, 0.28], fwd: 6.4, stopClose: true }], ...CLAW },
    back: { name: 'Recua rosnando', anim: 'ai_claw_l', dur: 0.44, active: [0.24, 0.32], damage: 30, range: 2.0, arc: 120, knockback: 1.6, iframes: [0, 0.2], motion: [{ t: [0, 0.16], back: 2.4 }, { t: [0.18, 0.3], fwd: 2.4, stopClose: true }], ...CLAW },
    side: { name: 'Garra de lado', anim: 'ai_claw_l', dur: 0.34, active: [0.1, 0.2], damage: 32, range: 2.0, arc: 150, knockback: 1.4, motion: [{ t: [0, 0.2], side: 2.8 }], ...CLAW },
    air: { name: 'Salta com as garras', anim: 'air_kick', dur: 0.4, active: [0.14, 0.3], damage: 36, range: 2.0, arc: 120, knockback: 2.6, slam: 15, vertical: 2.4, ...CLAW },
  },
  // o revólver some da mão: o □ vira o salto de bote (dá para fechar a distância)
  ranged: {
    name: 'Salto do Bote',
    type: 'projectile',
    anim: 'ai_frenzy',
    origin: 'chest',
    windup: 0.16,
    recovery: 0.3,
    count: 1,
    interval: 0,
    damage: 26,
    range: 9,
    speed: 30,
    radius: 0.5,
    spread: 0,
    knockback: 0.5,
    hitstun: 0.3,
    cooldown: 2.0,
    energyCost: 0,
    visual: 'bloodSpike',
    color: BLOOD,
    sound: 'whip',
    hitSound: 'clawHit',
    onHit: { pull: { distance: 1.4, time: 0.25, after: 0.4 } },
  },
  // sem Exigência, Globo, Covardia nem tiros: o ódio não negocia — só o Surto de Rancor continua (mais forte)
  abilities: base.abilities.filter((a) => a.id === 'surtoRancor').map((a) => ({ ...a, damageMult: 1.25, cooldown: 14 })),
  special: {
    name: 'Mordida do Rancor',
    banner: 'Mordida do Rancor',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: BLOOD,
    sound: 'specialStart',
    prepare: { anim: 'ai_frenzy', time: 0.3 },
    dash: { speed: 26, maxTime: 0.45, contact: 1.6 },
    standOff: 1.4,
    hits: [
      { t: 0.15, anim: 'ai_claw_r', dur: 0.3, share: 0.15, fx: { kind: 'slash' }, sound: 'clawHit' },
      { t: 0.5, anim: 'ai_claw_l', dur: 0.3, share: 0.15, fx: { kind: 'slash', flip: true }, sound: 'clawHit' },
      { t: 0.95, anim: 'raziel_bite', dur: 0.6, share: 0.7, fx: { kind: 'smash', big: true }, sound: 'slashFinal', final: true, shout: 'HAHAHAHA!' },
    ],
    bannerAt: 0.15,
    length: 2.2,
  },
  awakening: null,
};
