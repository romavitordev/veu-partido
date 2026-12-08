import * as THREE from 'three';
import { Timeline, yawTo, distXZ } from '../core/util.js';

// OS PODERES DA KEMI (v6.6 — reformulação do kit; characters/kemi.js; docs/reanalise-kits-defasados.md).
// Cânone de base: o revólver .38 e a Perita (a assassina que estuda o alvo). Números e mecânicas: PROPOSTA.
//  - REVÓLVER .38 — TAMBOR DE 6 BALAS: cada aperto é um tiro rápido. Sem atirar por um tempo, o tambor volta uma bala
//    por vez; esvaziou, ela recarrega o tambor inteiro (alguns segundos) e o revólver não sai até terminar.
//  - PERITA — PONTO FRACO: estuda o alvo e marca o ponto fraco; o próximo tiro da SNIPER que acertar é crítico e atordoa.

let TYPES = null;
export function linkKemi(types) { TYPES = types; }

function drum(f, a) {
  if (!f.drum || f.drum.def !== a) f.drum = { def: a, ammo: a.rounds, idle: 0, regen: 0, reload: 0 };
  return f.drum;
}

export function drumLabel(f, a) {
  const D = drum(f, a);
  if (D.reload > 0) return `.38 RECARREGANDO ${Math.ceil(D.reload)}s`;
  return `.38 ${'●'.repeat(D.ammo)}${'○'.repeat(a.rounds - D.ammo)}`;
}

// passiva 'revolverDrum' (tick do Fighter): recarga do tambor + rótulo da HUD
export function drumTick(f, passive, dt) {
  const a = (f.def.abilities || []).find((x) => x.type === 'revolverDrum');
  if (!a) return;
  const D = drum(f, a);
  if (D.reload > 0) {
    D.reload -= dt;
    if (D.reload <= 0) { D.reload = 0; D.ammo = a.rounds; f.notify('TAMBOR CHEIO'); }
  } else if (D.ammo < a.rounds) {
    D.idle += dt;
    if (D.idle >= a.idleRefill) {
      D.regen += dt;
      if (D.regen >= a.refillEach) { D.regen = 0; D.ammo++; }
    }
  }
  f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: drumLabel(f, a) };
}

// damage.js (weakPointMult): a marca da Perita só é gasta pelo tiro da sniper
export function weakPointAccepts(wp, o) {
  return !wp.sniperOnly || !!o.sniper;
}

export const KEMI_TYPES = {
  revolverDrum: {
    start(f, a, world) {
      const D = drum(f, a);
      if (D.reload > 0 || D.ammo <= 0) { f.notify(`TAMBOR VAZIO — ${Math.ceil(D.reload)}s`); return null; }
      const seq = TYPES.cursedShots.start(f, { ...a, count: 1, spread: 0 }, world);
      if (!seq) return null;
      D.ammo--;
      D.idle = 0;
      D.regen = 0;
      if (D.ammo <= 0) {
        D.reload = a.reload;
        world.after(0.25, () => { f.notify('TAMBOR VAZIO — RECARREGANDO'); world.audio.play('grenadePin', { volume: 0.4, pitch: 0.9 }); });
      }
      f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: drumLabel(f, a) };
      return seq;
    },
  },

  peritaMark: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('ALVO FORA DE VISTA'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: 0.45 });
      world.audio.play('carga', { volume: 0.45, pitch: 1.7 });
      tl.add(0.25, () => {
        if (opp.state === 'ko') return;
        for (const b of opp.buffs) if (b.type === 'weakPoint' && b.by === f) b.done = true;
        opp.addBuff({ type: 'weakPoint', name: 'PONTO FRACO (PERITA)', time: a.duration, duration: a.duration, by: f, mult: a.critMult, stun: a.critStun, color: a.color, debuff: true, sniperOnly: true });
        f.notify('PONTO FRACO: O PRÓXIMO TIRO DA SNIPER É CRÍTICO', true);
        opp.notify('A FANTASMA ACHOU O PONTO FRACO', true);
        world.fx.tracer(f.chestPos(), opp.chestPos(), { color: a.color, life: 0.3, width: 0.02 });
        world.fx.ring(opp.chestPos(), { color: a.color, radius: 0.6, life: 0.6, vertical: true, yaw: yawTo(opp.pos, f.pos) });
        world.fx.flash(new THREE.Vector3(opp.pos.x, opp.pos.y + 1.6, opp.pos.z), { color: a.color, size: 0.7, life: 0.2 });
      });
      tl.end(0.45);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};
