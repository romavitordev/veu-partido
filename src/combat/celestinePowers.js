import * as THREE from 'three';
import { Timeline, yawTo, distXZ } from '../core/util.js';

// OS PODERES DA CELESTINE (v6.5.x — reformulação; characters/celestine.js; docs/reanalise-kits-defasados.md).
// Cânone (ficha de Calamidade): CÓDIGO — "sussurra mensagens secretas que só a pessoa ouve"; viciada em endorfina.
// Números e mecânicas de jogo: PROPOSTA.
//  - CÓDIGO: o adversário ouve a mensagem e se confunde — por `swap` s os BOTÕES dele ficam trocados (golpe ↔ tiro,
//    defesa ↔ esquiva; input/InputManager.js lê `swapButtons`). Por `duration` s ele segue distraído: todo golpe dela
//    é traição (Nada Pessoal, passives.js lê o buff 'codigo').
//  - ENDORFINA vira PASSIVA: a dor vira combustível — cada `every` de dano recebido solta a endorfina por alguns
//    segundos (golpes físicos mais rápidos e mais fortes).

export const CELESTINE_TYPES = {
  codeWhisper: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS PARA O CÓDIGO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: 0.5 });
      world.audio.play('fearGaze', { volume: 0.5, pitch: 1.5 });
      tl.add(0.28, () => {
        if (opp.state === 'ko') return;
        world.fx.tracer(f.chestPos(), new THREE.Vector3(opp.pos.x, opp.pos.y + 1.7, opp.pos.z), { color: a.color, life: 0.35, width: 0.02 });
        if (opp.isInvulnerable()) { f.notify('O CÓDIGO NÃO CHEGOU', true); return; }
        for (const b of opp.buffs) if (b.type === 'codigo' || b.type === 'codigoSwap') b.done = true;
        opp.addBuff({ type: 'codigo', name: 'CÓDIGO (CELESTINE)', time: a.duration, duration: a.duration, debuff: true, color: a.color });
        const inp = opp.input;
        if (inp) inp.swapButtons = true;
        opp.addBuff({ type: 'codigoSwap', name: 'COMANDOS TROCADOS', time: a.swap, duration: a.swap, debuff: true, color: a.color, onEnd() { if (inp) inp.swapButtons = false; } });
        opp.notify('COMANDOS TROCADOS!', true);
        f.notify('CÓDIGO', true);
        world.fx.ring(new THREE.Vector3(opp.pos.x, opp.pos.y + 1.75, opp.pos.z), { color: a.color, radius: 0.45, life: 0.6 });
      });
      tl.end(0.5);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};

// passiva 'endorphinRush' (onHitTaken): soma o dano recebido; a cada `every`, a endorfina sobe
export function endorphinOnHit(victim, dealt, p, world) {
  if (!(dealt > 0) || victim.state === 'ko') return;
  victim.painAcc = (victim.painAcc || 0) + dealt;
  if (victim.painAcc < (p.every ?? 180)) return;
  victim.painAcc = 0;
  const old = victim.findBuff('endorphin');
  if (old) { old.time = p.duration; return; }
  victim.addBuff({ type: 'endorphin', name: 'ENDORFINA', time: p.duration, duration: p.duration, mult: p.damageMult ?? 1.15, affects: ['melee'], atkSpeed: p.atkSpeed ?? 1.15, color: p.color });
  if (p.refillDodge !== false) victim.dodges = Math.max(victim.dodges || 0, 1);
  victim.notify('ENDORFINA!', true);
  world.fx.burst(victim.chestPos(), { count: 14, color: p.color ?? 0x8ad8ff, speed: 2.4, up: 1, life: 0.4, size: 0.12 });
}
