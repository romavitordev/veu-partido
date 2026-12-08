import * as THREE from 'three';
import { yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';

// RITUAIS DO CALISTO (v6.7.0, characters/calisto_enigma.js). Cânone (wiki "Calisto Besatt", Rituais):
// "EXPLOSÃO": o usuário se concentra para gerar uma poderosa explosão que EMPURRA TUDO PARA LONGE, INCLUSIVE A SI
// MESMO. No jogo: concentra (a.windup), a explosão sai do corpo dele, quem estiver no raio é jogado longe e cai, e ele
// próprio é arremessado para trás (a.selfPush metros) — o preço do ritual. Números: PROPOSTA.

export const CALISTO_TYPES = {
  ritualBlast: {
    start(f, a, world) {
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      const windup = a.windup ?? 0.45;
      const push = a.selfPushTime ?? 0.32;
      const total = windup + push + (a.recovery ?? 0.3);
      f.anim.play(a.anim || 'concentrate', { restart: true, duration: windup + 0.1 });
      world.audio.play('ritual', { volume: 0.7, pitch: 0.8 });
      world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.2, life: windup });
      let t = 0;
      let blown = false;
      let back = null;
      return {
        update(dt) {
          t += dt;
          if (!blown && t >= windup) {
            blown = true;
            const c = new THREE.Vector3(f.pos.x, 0.9, f.pos.z);
            world.fx.play('FX_EXPLOSION', c, { scale: 1.6, color: a.color });
            for (let i = 0; i < 3; i++) world.after(i * 0.07, () => world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: a.radius * (0.45 + i * 0.3), life: 0.4 }));
            world.fx.distort(c, { color: a.color, radius: a.radius, life: 0.4 });
            world.cameraRig.shake(0.9, 0.45);
            world.audio.play('explosion', { volume: 1.0, pitch: 1.1 });
            // ele é jogado para trás, para longe de quem estava olhando
            back = forwardFromYaw(f.yaw).multiplyScalar(-1);
            f.anim.play(a.blownAnim || 'stagger', { restart: true, duration: push + 0.15 });
            if (opp && opp.state !== 'ko' && !opp.isInvulnerable()) {
              const d = distXZ(f.pos, opp.pos) - opp.radius;
              if (d <= a.radius) {
                applyHit(world, f, opp, {
                  damage: a.damage, kind: 'ability', element: a.element || 'conhecimento', knockback: a.knockback ?? 7, hitstun: 0.8,
                  launch: true, guardCrush: true, sound: 'heavyPunch', color: a.color, scale: 1.8,
                  dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize(),
                });
              }
            }
          }
          if (back && t < windup + push) {
            const k = (a.selfPush ?? 3) / push;
            f.pos.x += back.x * k * dt;
            f.pos.z += back.z * k * dt;
          }
          return t >= total;
        },
        cancel() {},
      };
    },
  },
};
