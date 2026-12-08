import * as THREE from 'three';
import { Timeline } from '../core/util.js';

// A LEITURA DE RITUAIS DA AGHATA (v6.6.0; characters/aghata.js; docs/reanalise-kits-defasados.md).
// Cânone: ela aprendeu a "ler" rituais, entendendo como funcionam sem transcender. Mecânica de jogo: PROPOSTA.
//  1º toque — LÊ: abre o grimório no último ritual que o adversário usou e guarda a cópia (e, enquanto lê, os rituais
//  e especiais doem menos por alguns segundos). 2º toque — CONJURA a cópia uma vez, pagando o custo do ritual original.
//  Só rituais (nada de golpe de arma, postura ou equipamento); a cópia some no fim do round.

let TYPES = null;
let IS_RITUAL = null;
export function linkAghata(types, isRitual) { TYPES = types; IS_RITUAL = isRitual; }

function setLabel(f, a) {
  const c = f.copiedRitual;
  f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: c ? `CONJURAR: ${c.name.toUpperCase()}` : null };
}

export const AGHATA_TYPES = {
  ritualCopy: {
    start(f, a, world) {
      // 2º toque: conjura a cópia guardada
      const c = f.copiedRitual;
      if (c) {
        const impl = TYPES[c.type];
        const cost = Math.round((c.energyCost || 0) * (a.castCostMult ?? 1));
        if (f.energy < cost) { f.notify('SEM SANIDADE PARA O RITUAL LIDO'); return null; }
        let seq = null;
        try { seq = impl ? impl.start(f, c, world) : null; } catch (e) { console.warn('[aghata] ritual copiado falhou', c.type, e); seq = null; }
        if (!seq) { f.notify('O RITUAL LIDO NÃO PEGOU'); return null; }
        f.spendEnergy(cost);
        f.copiedRitual = null;
        setLabel(f, a);
        f.notify(`RITUAL LIDO: ${c.name.toUpperCase()}`, true);
        world.after(0, () => { f.cooldowns[a.id] = a.castCooldown ?? 14; if (f.cooldownMax) f.cooldownMax[a.id] = a.castCooldown ?? 14; });
        return seq;
      }
      // 1º toque: lê o último ritual do adversário
      const opp = f.opponent;
      const last = opp && opp.lastAbilityId && (opp.def.abilities || []).find((x) => x && x.id === opp.lastAbilityId);
      if (!last || !IS_RITUAL(last)) { f.notify('NENHUM RITUAL PARA LER'); return null; }
      if (!f.spendEnergy(a.readCost ?? 15)) { f.notify('SEM SANIDADE'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play(a.anim || 'concentrate', { restart: true, duration: 0.6 });
      if (a.showProp) f.rig.showProp(a.showProp, true);
      world.audio.play('ritual', { volume: 0.5, pitch: 1.3 });
      tl.add(0.35, () => {
        f.copiedRitual = { ...last };
        setLabel(f, a);
        f.notify(`LIDO: ${last.name.toUpperCase()}`, true);
        f.addBuff({ type: 'ritualReading', name: 'LEITURA DE RITUAIS', time: a.duration, duration: a.duration, takenMult: a.takenMult, takenKinds: ['ability', 'special'], color: a.color });
        const runes = world.fx.runes(() => f.chestPos(), { color: a.color, count: 5, radius: 0.6, size: 0.22 });
        world.after(0.8, () => runes.stop());
        world.fx.burst(new THREE.Vector3(f.pos.x, f.pos.y + 1.3, f.pos.z), { count: 12, color: a.color, speed: 1.4, up: 1, life: 0.5, size: 0.1 });
      });
      tl.add(0.58, () => { if (a.showProp) f.rig.showProp(a.showProp, false); });
      tl.end(0.6);
      return { update: (dt) => tl.update(dt), cancel() { if (a.showProp) f.rig.showProp(a.showProp, false); } };
    },
  },
};
