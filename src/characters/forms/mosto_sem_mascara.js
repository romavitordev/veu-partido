// MOSTO SEM MÁSCARA (Hexatombe). Não aparece na seleção: o Mosto vira esta forma na Transformação (Barra cheia + vida
// baixa, segurando △) e fica assim até o fim do round.
// Cânone (wiki "Mosto"): sem o saco de pão aparece o rosto que o Colosso destruiu — o lado direito cheio de feridas mal
// costuradas, os arames dourados saindo do buraco do olho esquerdo e o olho vermelho — e só então ele pode usar a
// TROCAÇÃO JUSTA: "convida o alvo para uma luta à mão, onde os dois não precisam realizar testes de ataque, pois todos
// os golpes serão acertos automáticos".
// PROPOSTA de jogo (marcada): a Trocação Justa como especial (larga o cutelo e troca socos — nenhum soco dele erra nem é
// defendido), os golpes um pouco mais pesados, as habilidades voltando mais cedo e o Ódio do Sino mais cedo.
import base from '../mosto.js';

const BLOOD = 0xd01818;
const faster = (a) => ({ ...a, cooldown: Math.round(a.cooldown * 0.85 * 10) / 10 });
const heavier = (s) => ({ ...s, damage: Math.round(s.damage * 1.1) });
const M = base.melee;

export default {
  ...base,
  id: 'mosto_sem_mascara',
  form: true,
  baseId: 'mosto',
  name: 'MOSTO SEM MÁSCARA',
  model: 'mosto_sem_mascara',
  energyColor: BLOOD,
  info: {
    weapon: 'O Cutelo, os Arames Dourados e os punhos',
    style: 'Sem o saco de pão: mais pesado e com o ódio aceso — o especial vira a Trocação Justa, em que todo soco dele entra',
    identity: 'Mosto sem o saco de pão, com o rosto que o Colosso destruiu',
    tagline: 'Trocação justa.',
  },
  melee: {
    ...M,
    strikes: M.strikes.map(heavier),
    up: heavier(M.up), down: heavier(M.down), forward: heavier(M.forward), back: heavier(M.back), side: heavier(M.side), air: heavier(M.air),
  },
  abilities: base.abilities.map(faster),

  // TROCAÇÃO JUSTA (a habilidade da ficha): larga o cutelo, chama para a mão e troca socos — direto, cruzado, gancho no
  // corpo, cabeçada, e o último soco com tudo. Nenhum golpe dele pode ser defendido (o "acerto automático")
  special: {
    name: 'Trocação Justa',
    banner: 'Trocação justa.',
    type: 'cinematicCombo',
    energyCost: 50,
    cooldown: 14,
    color: BLOOD,
    sound: 'specialStart',
    physical: true,
    prepare: { anim: 'taunt_roar', time: 0.45, fx: 'stomp' },
    dash: { speed: 16, maxTime: 0.5, contact: 1.8 },
    hits: [
      { t: 0.6, anim: 'cross', dur: 0.3, share: 0.12, fx: { kind: 'punch' }, sound: 'heavyPunch', props: [['blade', false]], call: 'TROCAÇÃO JUSTA' },
      { t: 0.95, anim: 'hook_l', dur: 0.3, share: 0.12, fx: { kind: 'punch' }, sound: 'heavyPunch' },
      { t: 1.3, anim: 'body_blow', dur: 0.3, share: 0.12, fx: { kind: 'smash' }, sound: 'heavyPunch' },
      { t: 1.7, anim: 'headbutt', dur: 0.38, share: 0.14, fx: { kind: 'punch' }, sound: 'heavyPunch', victimAnim: 'stagger' },
      { t: 2.2, anim: 'heavy_punch', dur: 0.5, share: 0.5, fx: { kind: 'smash', big: true }, sound: 'heavyPunch', final: true, quake: BLOOD, push: 0.4, props: [['blade', true]] },
    ],
    endReaction: { stun: 1.0, knockback: 3 },
    bannerAt: 0.2,
    length: 3.1,
  },
  awakening: undefined,
  passives: [
    ...base.passives.filter((p) => p.type !== 'revenge'),
    { type: 'revenge', below: 0.4, label: 'ÓDIO DO SINO', mult: 1.25, speedMult: 1.1, duration: 8, energy: 30 },
  ],
};
