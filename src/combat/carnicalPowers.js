import * as THREE from 'three';
import { yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';

// O BOTE DO CARNIÇAL (v6.7.0 — reanálise dos kits, prioridade média; characters/carnical.js;
// docs/reanalise-kits-defasados.md). Cânone (wiki "Carniçal Preto da Morte"): o Físico Paranormal ("pode usar suas
// musculosas pernas para saltar bons metros") e a Garra da Morte. Mecânica e números: PROPOSTA.
// O bote curto: se alcança, ele GRUDA na vítima e morde de tempos em tempos até ela se soltar. Cada botão que a vítima
// aperta encurta o agarrão (`struggle`); a CPU vítima também se debate, num ritmo menor que o de um jogador.

const LODO = 0x2a2632;

export const CARNICAL_TYPES = {
  latchBite: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'raziel_bite', { restart: true, duration: a.lunge + 0.2 });
      world.audio.play('fearGaze', { volume: 0.5, pitch: 1.6 });
      let t = 0;
      let phase = 'lunge'; // lunge → latch → done (ou whiff)
      let remain = 0;
      let nextBite = 0;
      let bites = 0;
      let endAt = 0;
      let side = null; // de que lado ele fica grudado (fixo desde o bote)
      let escaped = false;
      const neck = () => (opp.rig.joints.hd ? opp.rig.joints.hd.getWorldPosition(new THREE.Vector3()) : opp.chestPos());

      const release = () => {
        if (phase !== 'latch') return;
        phase = 'done';
        if (opp.state === 'stun') opp.stunTime = Math.min(opp.stunTime, 0.12);
        // salta para trás, solto
        const B = forwardFromYaw(f.yaw).multiplyScalar(-(a.hopBack ?? 6));
        f.vel.x = B.x;
        f.vel.z = B.z;
        f.anim.play('db_charge', { restart: true, duration: 0.3 });
        if (escaped) opp.notify('SE SOLTOU!', true);
        endAt = t + (escaped ? a.escapeRecovery ?? 0.4 : 0.3);
      };

      const bite = () => {
        bites += 1;
        f.anim.play(a.anim || 'raziel_bite', { restart: true, duration: 0.42 });
        const res = applyHit(world, f, opp, {
          damage: bites === 1 ? a.firstBite ?? a.biteDamage : a.biteDamage, kind: 'ability', element: a.element || 'morte',
          knockback: 0, hitstun: 0.1, reaction: false, ignoreInvuln: true, unblockable: true,
          sound: 'clawHit', color: a.color, scale: 1.1, dir: forwardFromYaw(f.yaw),
        });
        if (typeof res === 'number' && res > 0) {
          world.fx.burst(neck(), { count: 16, color: a.color, speed: 2.6, life: 0.4, size: 0.12, gravity: 8 });
          world.fx.burst(neck(), { count: 8, color: LODO, speed: 1.2, life: 0.6, size: 0.14, gravity: 4 });
        }
      };

      const update = (dt) => {
        t += dt;
        if (phase === 'lunge') {
          if (t > 0.06 && t < a.lunge && distXZ(f.pos, opp.pos) > opp.radius + 0.9) {
            const F = forwardFromYaw(f.yaw);
            f.vel.x = F.x * a.step;
            f.vel.z = F.z * a.step;
          } else { f.vel.x = 0; f.vel.z = 0; }
          if (t >= a.lunge) {
            f.vel.set(0, 0, 0);
            const reach = distXZ(f.pos, opp.pos) - opp.radius;
            if (opp.state === 'ko' || opp.isInvulnerable() || reach > a.range) {
              f.notify('ERROU', true);
              phase = 'whiff';
              endAt = t + (a.whiffRecovery ?? 0.45);
              return;
            }
            // GRUDOU
            phase = 'latch';
            remain = a.hold;
            nextBite = 0;
            side = new THREE.Vector3(f.pos.x - opp.pos.x, 0, f.pos.z - opp.pos.z);
            if (side.lengthSq() < 1e-4) side.copy(forwardFromYaw(opp.yaw));
            side.normalize();
            opp.stun(remain + 0.2, 'stagger');
            opp.notify('AGARRADO', true);
            f.notify('GRUDOU', true);
            world.audio.play('drain', { volume: 0.7, pitch: 0.8 });
            world.cameraRig && world.cameraRig.shake(0.12, 0.15);
          }
          return;
        }
        if (phase === 'latch') {
          if (opp.state === 'ko') { release(); return; }
          // grudado no corpo dela: na frente, olhando para o pescoço
          const d = opp.radius + (a.gap ?? 0.55);
          f.pos.x = opp.pos.x + side.x * d;
          f.pos.z = opp.pos.z + side.z * d;
          f.vel.set(0, 0, 0);
          f.yaw = yawTo(f.pos, opp.pos);
          // a vítima se debate: cada botão (ou o ritmo da CPU) tira um pedaço do agarrão
          const p = opp.input && opp.input.pressed;
          let presses = p ? Object.keys(p).filter((k) => p[k]).length > 0 ? 1 : 0 : 0;
          if (opp.input && opp.input.cpu) presses = Math.random() < (a.cpuMash ?? 4) * dt ? 1 : 0;
          if (presses) {
            remain -= a.struggle;
            world.fx.burst(opp.chestPos(), { count: 4, color: LODO, speed: 1.6, life: 0.25, size: 0.1 });
          }
          remain -= dt;
          nextBite -= dt;
          if (nextBite <= 0 && remain > 0) {
            bite();
            nextBite = a.biteEvery;
            if (opp.state !== 'ko') opp.stun(remain + 0.2, 'stagger');
          } else if (opp.state !== 'stun' && opp.state !== 'ko') {
            // um golpe de outro lugar tirou o estado — segura de novo enquanto o agarrão durar
            opp.stun(remain + 0.2, 'stagger');
          }
          if (remain <= 0) {
            escaped = bites < Math.ceil(a.hold / a.biteEvery);
            release();
          }
          return;
        }
        // whiff/done: termina parado
        f.vel.x *= 0.8;
        f.vel.z *= 0.8;
        if (t >= endAt) return true;
      };

      return {
        update: (dt) => update(dt) === true,
        cancel() { release(); f.vel.set(0, 0, 0); },
      };
    },
  },
};
