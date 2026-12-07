// CATHAL e TADG — AS ASSOMBRAÇÕES (A Vigília). Pedido do dono (revisão pós-lançamento, 2026-12-07): "os três do trio com
// a Assombração", não só o Aed. Cânone: os dois também morreram no Samhain (o Cathal arrastado pelos Afogados para o
// pântano no ep. 2); o jeito de cada um como Assombração é PROPOSTA — o mesmo espírito azul-claro translúcido da
// Assombração de Aed (as chamas frias nas mãos e na cabeça), cada um com a SUA arma virada espírito e o próprio kit.
// Sem troca do trio depois de transformado (como a do Aed); os golpes viram Morte e o rastro fica azul-frio.
import cathal from './cathal.js';
import tadg from './tadg.js';

const GHOST = 0x9ad8ff;

function ghostOf(src, { id, name, tagline, banner }) {
  const strike = (s) => s && ({ ...s, element: 'morte', ...(s.trail ? { trail: { ...s.trail, color: GHOST } } : {}) });
  const m = src.melee || {};
  const melee = { ...m };
  if (m.strikes) melee.strikes = m.strikes.map(strike);
  for (const k of ['up', 'down', 'forward', 'back', 'side', 'air']) if (m[k]) melee[k] = strike(m[k]);
  return {
    ...src,
    id,
    name,
    model: id,
    energyColor: GHOST,
    element: 'morte',
    info: { ...src.info, identity: `${name} (até o fim do round)`, tagline },
    stats: { ...src.stats, maxHealth: 1600, moveSpeed: (src.stats?.moveSpeed ?? 7.5) + 0.5 },
    chargeFx: { style: 'aura', color: GHOST, smoke: 0x1a2a3a },
    melee,
    abilities: (src.abilities || []).filter((a) => a.type !== 'partnerSwap'),
    special: src.special && { ...src.special, color: GHOST, banner },
    awakening: null,
    passives: [...(src.passives || []), { type: 'resistant', mult: 0.92, kinds: ['melee'] }], // o corpo de espírito (PROPOSTA)
  };
}

export const cathalAssombracao = ghostOf(cathal, { id: 'cathal_assombracao', name: 'CATHAL — A ASSOMBRAÇÃO', tagline: 'A costeleta... ninguém escolheu...', banner: 'Vocês nem provaram...' });
export const tadgAssombracao = ghostOf(tadg, { id: 'tadg_assombracao', name: 'TADG — A ASSOMBRAÇÃO', tagline: 'Saiam da frente. De novo.', banner: 'O pântano não me segurou.' });
