// THIAGO LUZIDIO (O Segredo na Floresta). Dono, 2026-12-26: "a transformação dele de OSNF ser ele luzidio". O Thiago vira esta
// forma na Transformação ("O Símbolo nas Costas": Barra cheia + vida baixa, segurando △) e fica assim até o fim do round.
// Cânone: em Santo Berço ele recebe o Símbolo nas costas e se liga ao Santo — pele cinza, cabelo branco, orelhas pontudas,
// olhos pretos. O modelo é o da história (pve/thiago.js becomeLuzidio). PROPOSTA: os números; o kit é o dele, mais forte.
import base from '../thiago.js';

const SANTO = 0x2fd862; // o verde do Santo
const forte = (s) => ({ ...s, damage: Math.round(s.damage * 1.12), trail: s.trail ? { ...s.trail, color: SANTO } : s.trail });
const M = base.melee;

export default {
  ...base,
  id: 'thiago_luzidio',
  form: true,
  baseId: 'thiago',
  name: 'THIAGO LUZIDIO',
  model: 'thiago_luzidio_luta',
  energyColor: SANTO,
  info: {
    ...base.info,
    style: 'Ligado ao Santo pelo Símbolo: os cortes pesam mais e as habilidades voltam mais cedo',
    identity: 'O Thiago com o Símbolo nas costas (até o fim do round)',
  },
  stats: { ...base.stats, moveSpeed: 8.4 },
  chargeFx: { style: 'default', color: SANTO },
  melee: { ...M, strikes: M.strikes.map(forte), ...Object.fromEntries(['up', 'down', 'forward', 'back', 'side', 'air'].map((k) => [k, forte(M[k])])) },
  abilities: base.abilities.map((a) => ({ ...a, cooldown: Math.round(a.cooldown * 0.8 * 10) / 10 })),
  awakening: null,
};
