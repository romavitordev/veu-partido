import * as THREE from 'three';
import { Timeline, yawTo, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';

// O IAI DO JOUI (v6.6.0 — Tomado pelo Ódio; characters/joui.js; docs/reanalise-kits-defasados.md).
// Cânone: a postura de saque do espadachim mascarado. Números e mecânica de jogo: PROPOSTA.
// A postura é a `arenaCounterStance` (abilities.js) com `iai`: parado, katana na bainha; o golpe físico ou habilidade
// que chegar de frente não entra — ele saca primeiro (Fighter.arenaRiposte chama este corte). O ódio acende depois do
// corte: alguns segundos mais forte e mais rápido, cada corte sangrando (o buff 'maskIntent' de antes).

export const JOUI_TYPES = {
  iaiRiposte: {
    start(f, a, world, attacker) {
      const I = a.iai;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('iai_slash', { restart: true, duration: 0.45 });
      world.audio.play('slashFinal', { volume: 0.9 });
      tl.add(0.04, () => {
        const opp = attacker || f.opponent;
        if (!opp || opp.state === 'ko') return;
        // o passo do saque: atravessa até a frente do alvo
        const F = forwardFromYaw(f.yaw);
        const c = new THREE.Vector3(f.pos.x, f.pos.y + 1.1, f.pos.z);
        world.fx.slash(c, f.yaw, { color: a.color, radius: 2.6, arc: 2.8, life: 0.25, width: 0.5 });
        f.pos.x += F.x * (I.step ?? 0.8);
        f.pos.z += F.z * (I.step ?? 0.8);
        applyHit(world, f, opp, {
          damage: I.damage, kind: 'ability', unblockable: true, ignoreInvuln: true, knockback: I.knockback ?? 3, hitstun: I.hitstun ?? 0.7,
          launch: !!I.launch, lowLaunch: !!I.launch, sound: 'bladeHit', color: a.color, scale: 1.8, dir: F.clone(),
        });
        if (I.bleed && opp.state !== 'ko') opp.applyBleed(I.bleed, f);
        world.hitstop && world.hitstop(0.1);
        world.cameraRig && world.cameraRig.shake(0.18, 0.18);
      });
      tl.add(0.2, () => {
        // o ódio acende: o mesmo estado de antes (maskIntent), mais curto
        const R = a.rage;
        if (!R || f.state === 'ko') return;
        for (const b of f.buffs) if (b.type === 'maskIntent') b.done = true;
        f.addBuff({ type: 'maskIntent', name: 'TOMADO PELO ÓDIO', time: R.duration, duration: R.duration, mult: R.damageMult, affects: ['melee', 'ability'], speedMult: R.speedMult, atkSpeed: R.atkSpeed, meleeBleed: R.meleeBleed, color: a.color });
        f.notify('TOMADO PELO ÓDIO', true);
      });
      tl.end(0.45);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};
