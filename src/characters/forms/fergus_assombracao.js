// FERGUS — A ASSOMBRAÇÃO DE FERGUS (A Vigília). A Transformação do Fergus (Barra cheia + vida baixa, segurando △) e
// também uma SKIN na seleção (RB/LB no cartão do Fergus).
// Cânone (wiki "Fergus"): morreu no ep. 3 protegendo o Bran de uma Assombração; a arte "Assombrado" mostra o mesmo
// rapaz em AZUL-CLARO translúcido, SEM O MANTO (só a túnica, a espada na bainha e o escudo), os olhos brancos e os
// cabelos, as mãos e os pés se desfazendo em chamas frias.
// Kit (PROPOSTA): a espada e o escudo de espírito batem mais forte; o Guardião continua (ele morreu protegendo o irmão),
// e no lugar da Anotação o GRITO DA ASSOMBRAÇÃO; no lugar do Pequeno Corvo, o PASSO DA ASSOMBRAÇÃO.
import base from '../fergus.js';

const GHOST = 0x9ad8ff;
const MIST = 0x8aa8d8;
const byId = Object.fromEntries(base.abilities.map((a) => [a.id, a]));

export default {
  ...base,
  id: 'fergus_assombracao',
  form: true,
  baseId: 'fergus',
  name: 'FERGUS — A ASSOMBRAÇÃO',
  model: 'fergus_assombracao',
  energyColor: GHOST,
  info: {
    ...base.info,
    style: 'A Assombração do Samhain: o escudo de espírito ainda se joga na frente, a espada fria bate mais forte e ele some na névoa para surgir do lado',
    identity: 'A Assombração de Fergus (até o fim do round)',
    tagline: 'Eu ainda te protejo, Bran.',
  },
  stats: { ...base.stats, maxHealth: 1600, moveSpeed: 8.3 }, // cabe a vida extra da transformação
  chargeFx: { style: 'aura', color: GHOST, smoke: 0x1a2a3a },
  ranged: { ...base.ranged, name: 'Pedra Fria', color: GHOST, damage: 22, element: 'morte' },
  melee: {
    ...base.melee,
    name: 'Espada e Escudo de Espírito',
    strikes: base.melee.strikes.map((s) => ({ ...s, damage: Math.round(s.damage * 1.1), trail: s.trail ? { ...s.trail, color: GHOST } : s.trail })),
  },
  abilities: [
    { ...byId.guardiao, color: GHOST, riposte: { ...byId.guardiao.riposte, blowDamage: 18, finalDamage: 30, color: GHOST } },
    { ...byId.corridaVigia, damage: 52, color: GHOST },
    {
      // △ + □ GRITO DA ASSOMBRAÇÃO (PROPOSTA): o grito do Samhain — quem está na frente fica com MEDO e trava
      id: 'gritoAssombracao',
      name: 'Grito da Assombração',
      input: 'carga+ranged',
      type: 'fearGaze',
      description: 'O grito frio da Assombração: quem está na frente leva dano e fica ATORDOADO. Quem estiver defendendo tampa os ouvidos e leva menos.',
      energyCost: 24,
      cooldown: 13,
      windup: 0.45,
      recovery: 0.55,
      range: 3.4,
      arc: 100,
      damage: 30,
      stun: 1.0,
      earsCover: 0.4,
      hitLabel: 'GRITO DO SAMHAIN',
      anim: 'concentrate',
      sound: 'scream',
      shout: 'BRAAAN...',
      element: 'morte',
      color: GHOST,
      ai: { when: 'close' },
    },
    { ...byId.escudoErguido, color: GHOST },
    {
      // R2 + △ PASSO DA ASSOMBRAÇÃO (PROPOSTA): some na névoa azul e reaparece do lado do adversário com a espada
      id: 'passoAssombracao',
      name: 'Passo da Assombração',
      input: 'block+carga',
      type: 'blink',
      description: 'Some na névoa azul do Samhain e reaparece: na direção do analógico ou, sem direção, do lado do adversário já com a espada.',
      energyCost: 18,
      cooldown: 8,
      distance: 8,
      flankDistance: 1.8,
      vanishTime: 0.25,
      color: MIST,
      residue: 'mist',
      strike: { range: 2.1, damage: 32, anim: 'slash_h' },
    },
  ],
  special: { ...base.special, name: 'O Último Escudo', banner: 'Eu ainda te protejo, Bran.', color: GHOST, sozinho: true, note: 'levanta o escudo: quem atacar tem o golpe devolvido; o irmão não vem' },
  awakening: null,
  passives: [{ type: 'thickSkin', knockback: 0.85, chip: 0.5, guard: 0.7 }],
};
