// O DESASSOMBRADO (Enigma do Medo). O Jaser vira esta forma na Transformação ("Isso Nunca Acontece!": Barra cheia + vida
// baixa, segurando △) e fica assim até o fim do round; também dá para começar já como ela (selectableForms.js).
// Cânone (wiki "Jaser Strach"): ao ver a Mia, o Desassombrado sente MEDO pela primeira vez e o Deus do Medo traz o OUTRO
// FINAL; depois, com o Lupi, ele quebra as CORRENTES do destino e "está livre para escolher" — "não existe sentimento sem
// escolha". PROPOSTA de jogo: sem as algemas, os elos quebrados girando em volta dele (models/jaserProps.js); livre, ele
// corta mais fundo, as habilidades voltam mais cedo e a Visão chega mais vezes; mas agora ele SENTE medo (perde o "Não
// Existe Medo"). O especial vira A ESCOLHA IMPOSSÍVEL.
import base from '../jaser.js';
import { JASER_GREEN } from '../../models/jaserProps.js';

const WHITE = 0xe8fff4;
const sharpen = (s) => ({ ...s, damage: Math.round(s.damage * 1.12), trail: s.trail ? { ...s.trail, color: JASER_GREEN } : s.trail });
const M = base.melee;
const faster = (a) => ({ ...a, cooldown: Math.round(a.cooldown * 0.75 * 10) / 10 });

export default {
  ...base,
  id: 'jaser_desassombrado',
  form: true,
  baseId: 'jaser',
  name: 'O DESASSOMBRADO',
  model: 'jaser_desassombrado',
  info: {
    weapon: 'A Espada da Catedral e as correntes quebradas',
    style: 'Livre das correntes: corta mais fundo, as habilidades voltam mais cedo e a Visão chega mais vezes — mas agora ele sente medo',
    identity: 'O Desassombrado depois do Outro Final (até o fim do round)',
    tagline: 'Eu estou livre para escolher.',
  },
  stats: { ...base.stats, moveSpeed: 8.4 },
  chargeFx: { style: 'default', color: WHITE },
  melee: {
    ...M,
    strikes: M.strikes.map(sharpen),
    up: sharpen(M.up),
    down: sharpen(M.down),
    forward: sharpen(M.forward),
    back: M.back,
    side: sharpen(M.side),
    air: sharpen(M.air),
  },
  ranged: { ...base.ranged, damage: 26, cooldown: 1.9, color: WHITE },
  abilities: base.abilities.map(faster),
  // A ESCOLHA IMPOSSÍVEL (PROPOSTA; cânone: "a escolha que ninguém poderia fazer"): os elos quebrados prendem o
  // adversário um instante e ele fecha com um corte só, limpo
  special: {
    ...base.special,
    name: 'A Escolha Impossível',
    banner: 'Não existe sentimento sem escolha.',
    color: WHITE,
    hits: [
      { t: 0.25, anim: 'point', dur: 0.4, share: 0.14, fx: { kind: 'punch' }, sound: 'chainPull', call: 'PRESO PELOS ELOS', victimAnim: 'stagger', push: 0.02 },
      { t: 0.7, anim: 'slash_h', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.04 },
      { t: 1.05, anim: 'slash_h_back', dur: 0.34, share: 0.14, fx: { kind: 'slash' }, sound: 'bladeHit', push: 0.04 },
      { t: 1.7, anim: 'iai_slash', dur: 0.55, share: 0.58, fx: { kind: 'slash', big: true }, sound: 'slashFinal', closeIn: true, quake: true, final: true, shout: 'Eu escolho.' },
    ],
  },
  awakening: undefined,
  passives: [
    { type: 'chronoSense', cooldown: 10, window: 1.8, mult: 1.25, label: 'A VISÃO', buffName: 'EU ESCOLHO' },
  ],
};
