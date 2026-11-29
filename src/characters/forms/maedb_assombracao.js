// MAEDB — A ASSOMBRAÇÃO DE MAEDB (A Vigília). A Transformação da Maedb (Barra cheia + vida baixa, segurando △) e também
// uma SKIN na seleção (RB/LB no cartão da Maedb), como as fantasias do Samhain dos outros cinco.
// Cânone (wiki "Maedb"): morreu no ep. 3 diante da Árvore Anciã e virou ASSOMBRAÇÃO — a arte mostra a mesma silhueta em
// AZUL-CLARO translúcido, os cabelos e as mãos se desfazendo em chamas frias; a cinemática "O Ataque de Maedb" é a
// Assombração dela ferindo o Bran gravemente. O DIN não vai junto: ele sobreviveu e foi adotado pela Eileen e pela Zuri.
// Kit (PROPOSTA): o machado e as machadinhas de espírito, mais fortes; no lugar do Din, o GRITO DA ASSOMBRAÇÃO (o medo do
// Samhain) e o PASSO DA ASSOMBRAÇÃO (some na névoa azul e surge do lado já com o machado).
import base from '../maedb.js';

const GHOST = 0x9ad8ff;
const MIST = 0x8aa8d8;
const byId = Object.fromEntries(base.abilities.map((a) => [a.id, a]));

export default {
  ...base,
  id: 'maedb_assombracao',
  form: true,
  baseId: 'maedb',
  name: 'MAEDB — A ASSOMBRAÇÃO',
  model: 'maedb_assombracao',
  energyColor: GHOST,
  companion: null, // o Din ficou com os vivos
  info: {
    ...base.info,
    style: 'A Assombração do Samhain: o machado de espírito bate mais forte, o grito gela e ela some na névoa para surgir do lado',
    identity: 'A Assombração de Maedb (até o fim do round)',
    tagline: 'O Samhain me levou. Eu voltei.',
  },
  stats: { ...base.stats, maxHealth: 1600, moveSpeed: 7.9 }, // cabe a vida extra da transformação
  chargeFx: { style: 'aura', color: GHOST, smoke: 0x1a2a3a },
  ranged: { ...base.ranged, name: 'Machadinha de Espírito', color: GHOST, damage: 32, element: 'morte' },
  melee: {
    ...base.melee,
    name: 'Machado de Espírito',
    strikes: base.melee.strikes.map((s) => ({ ...s, damage: Math.round(s.damage * 1.1), trail: s.trail ? { ...s.trail, color: GHOST } : s.trail })),
  },
  abilities: [
    {
      // △ + ○ GRITO DA ASSOMBRAÇÃO (PROPOSTA): o grito do Samhain — quem está perto fica com MEDO e trava
      id: 'gritoAssombracao',
      name: 'Grito da Assombração',
      input: 'carga+physical',
      type: 'fearGaze',
      description: 'O grito frio da Assombração: quem está na frente leva dano e fica ATORDOADO. Quem estiver defendendo tampa os ouvidos e leva menos.',
      energyCost: 24,
      cooldown: 13,
      windup: 0.45,
      recovery: 0.55,
      range: 3.4,
      arc: 100,
      damage: 32,
      stun: 1.0,
      earsCover: 0.4,
      hitLabel: 'GRITO DO SAMHAIN',
      anim: 'concentrate',
      sound: 'scream',
      shout: 'HAAAAAAH...',
      element: 'morte',
      color: GHOST,
      ai: { when: 'close' },
    },
    { ...byId.duasMachadinhas, projectile: { ...byId.duasMachadinhas.projectile, color: GHOST, damage: 34 } },
    { ...byId.rachaLenha, damage: 96 },
    { ...byId.cicatrizes, color: GHOST },
    {
      // R2 + × PASSO DA ASSOMBRAÇÃO (PROPOSTA): some na névoa azul e reaparece do lado do adversário com o machado
      id: 'passoAssombracao',
      name: 'Passo da Assombração',
      input: 'block+jump',
      type: 'blink',
      description: 'Some na névoa azul do Samhain e reaparece: na direção do analógico ou, sem direção, do lado do adversário já com o machado.',
      energyCost: 18,
      cooldown: 8,
      distance: 8,
      flankDistance: 1.9,
      vanishTime: 0.25,
      color: MIST,
      residue: 'mist',
      strike: { range: 2.3, damage: 36, anim: 'slash_h' },
    },
  ],
  // a Caçada sem o Din: o primeiro passo vira o grito frio da Assombração
  special: {
    ...base.special,
    name: 'A Caçada da Assombração',
    banner: 'O Samhain me levou.',
    hits: base.special.hits.map((h) => (h.companion ? { ...h, companion: undefined, call: 'GELADO PELO GRITO', sound: 'scream' } : h)),
  },
  awakening: null,
  passives: [{ type: 'heavyHand', knockback: 1.3, hitstun: 0.06 }],
};
