// MIA — O OUTRO FINAL (Enigma do Medo; wiki "Mia", "Profecia do Desassombrado").
// Não aparece na seleção: a Mia vira esta forma na Transformação ("Eu escolho o outro final.") e fica assim até o
// fim do round. Depois de apagada da Realidade e trazida de volta pelo Lupi na Imersão, volta com as duas MECHAS
// BRANCAS no cabelo e o INTERVENTUS — a espada preta de sombras do Calisto que aparece e some em pleno ar (models/miaProps.js).
import base from '../mia.js';
import { LANTERN_GREEN } from '../../models/miaProps.js';

const SHADOW = 0x6a3a9a;
const CROW = 0xb82a20;
const WHITE = 0xf4f2ee;
const faster = (a) => {
  const out = { ...a, cooldown: Math.round(a.cooldown * 0.85 * 10) / 10 };
  if (a.id === 'nocauteFurtivo') return { ...out, damage: 36, color: SHADOW };
  return out;
};

export default {
  ...base,
  id: 'mia_outro_final',
  form: true,
  baseId: 'mia',
  name: 'MIA — O OUTRO FINAL',
  model: 'mia_outro_final',
  info: {
    weapon: 'O Interventus, o Pé de Cabra, a Pistola, as Lanternas, o Rádio do Déjà Vu e o Lupi',
    style: 'Depois do Outro Final: a lâmina de sombras Interventus se forma na mão em cada golpe, corta mais fundo e as habilidades voltam mais cedo',
    identity: 'Mia depois do Outro Final (com as duas mechas brancas e o Interventus)',
    tagline: 'Eu escolho o outro final.',
  },
  stats: { ...base.stats, moveSpeed: 9.0, attackSpeed: 1.12 },
  chargeFx: { style: 'default', color: WHITE },

  // o INTERVENTUS (a lâmina de sombras do Calisto): cresce das sombras no ataque e some parada; no golpe para baixo
  // ainda puxa o pé de cabra vermelho
  melee: {
    name: 'Interventus',
    strikes: [
      { name: 'Corte de Sombra', anim: 'slash_h', dur: 0.25, active: [0.08, 0.16], damage: 27, range: 2.0, arc: 120, knockback: 0.8, lunge: 1.0, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW } },
      { name: 'Volta da Lâmina', anim: 'slash_h_back', dur: 0.27, active: [0.09, 0.17], damage: 28, range: 2.0, arc: 120, knockback: 0.9, lunge: 0.9, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, flip: true } },
      { name: 'Estocada', anim: 'thrust', dur: 0.29, active: [0.1, 0.18], damage: 31, range: 2.1, arc: 65, knockback: 1.3, lunge: 1.3, sound: 'blade', hitSound: 'bladeHit' },
      { name: 'Chute Perseverante', anim: 'side_kick', dur: 0.32, active: [0.11, 0.2], damage: 30, range: 1.7, arc: 90, knockback: 1.8, lunge: 0.9, guardCrush: 10, sound: 'swing', hitSound: 'kick' },
      { name: 'A Sombra Fecha', anim: 'slash_finisher', dur: 0.54, active: [0.25, 0.37], damage: 58, range: 2.2, arc: 115, lunge: 1.4, finisher: 'launch', hitstop: 0.11, sound: 'slashFinal', hitSound: 'bladeHit', impactScale: 1.4, trail: { color: SHADOW, big: true } },
    ],
    up: { name: 'Sombra para Cima', anim: 'slash_up', dur: 0.4, active: [0.14, 0.25], damage: 38, range: 2.0, arc: 120, lunge: 0.8, finisher: 'launchHigh', launcher: true, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, tilt: -1.3 } },
    down: { name: 'As Tábuas da Mansão', prop: 'crowbar', anim: 'knife_final', dur: 0.48, active: [0.16, 0.28], damage: 45, range: 1.9, arc: 110, lunge: 1, finisher: 'knockdown', otg: true, guardCrush: 14, sound: 'swing', hitSound: 'metalPunch', impactScale: 1.4, trail: { color: CROW, roll: 1.4 } },
    forward: { name: 'Corrida pelo Perímetro', anim: 'thrust', dur: 0.4, active: [0.12, 0.23], damage: 35, range: 2.1, arc: 70, knockback: 2.4, motion: [{ t: [0, 0.22], fwd: 5.2, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW } },
    back: { name: 'Recua e Corta', anim: 'knife_evade', dur: 0.48, active: [0.26, 0.36], damage: 36, range: 2.0, arc: 100, knockback: 2.0, iframes: [0, 0.24], motion: [{ t: [0, 0.15], back: 2.4 }, { t: [0.18, 0.32], fwd: 2.6, stopClose: true }], sound: 'blade', hitSound: 'bladeHit', trail: { color: SHADOW, radius: 1.2, tilt: -0.2 } },
    side: { name: 'Giro de Sombra', anim: 'slash_h', dur: 0.38, active: [0.12, 0.24], damage: 31, range: 2.1, arc: 170, knockback: 1.6, motion: [{ t: [0, 0.22], side: 2.6 }], sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, wide: true } },
    air: { name: 'Sombra do Alto', anim: 'air_knife', dur: 0.4, active: [0.15, 0.29], damage: 35, range: 2.0, arc: 100, knockback: 3, slam: 15, vertical: 2.2, sound: 'swing', hitSound: 'bladeHit', trail: { color: SHADOW, tilt: 1.3 } },
  },

  abilities: base.abilities.map(faster),

  special: {
    ...base.special,
    name: 'Ritual de Imersão',
    banner: 'Eu ainda lembro de tudo.',
    color: LANTERN_GREEN,
    hits: [
      { t: 0.25, anim: 'point', dur: 0.4, share: 0.12, fx: { kind: 'punch' }, sound: 'bark', companion: 'O LUPI SEGUIU O CHEIRO', call: 'PRESO NA MEMÓRIA', victimAnim: 'stagger', push: 0.02 },
      { t: 0.7, anim: 'slash_h', dur: 0.34, share: 0.15, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.06 },
      { t: 1.05, anim: 'slash_h_back', dur: 0.34, share: 0.15, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.06 },
      { t: 1.45, anim: 'point', dur: 0.3, share: 0.14, fx: { kind: 'punch' }, sound: 'rifleShot', props: [['pistol', true]], push: 0.08 },
      { t: 1.75, anim: 'point', dur: 0.3, share: 0.14, fx: { kind: 'punch' }, sound: 'rifleShot', push: 0.08 },
      { t: 2.2, anim: 'slash_finisher', dur: 0.5, share: 0.3, fx: { kind: 'slash', big: true }, sound: 'slashFinal', props: [['pistol', false]], closeIn: true, quake: true, final: true, shout: 'A GENTE NÃO DESISTE!' },
    ],
  },

  awakening: null,
};
