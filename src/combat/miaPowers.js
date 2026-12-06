import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff, DEG } from '../core/util.js';
import { applyHit } from './damage.js';
import { findFreeSpotNear } from './positioning.js';

// OS PODERES DA MIA (Enigma do Medo; characters/mia.js):
//  - DÉJÀ VU (cânone: o Rádio de Captação Especial "permite que ele se teletransporte para a posição que ocupava cinco
//    segundos antes"): ela volta para onde estava 5 s atrás. PROPOSTA de jogo: volta também METADE da vida que perdeu
//    nesses 5 s (o rádio desfaz um pouco do que aconteceu) e fica intocável no salto.
//  - LUPI, LATE! (cânone: o Lupi é medroso, mas "late para os monstros" para proteger a Mia): o Lupi pula na frente
//    dela e late; quem estiver no cone dele perde o passo (atordoado curto) e é empurrado. PROPOSTA os números.

const TRAIL_STEP = 0.1; // uma amostra a cada 0,1 s
const TRAIL_KEEP = 6.5; // guarda um pouco mais que os 5 s

function seqFrom(tl, extra = {}) {
  return { update: (dt) => tl.update(dt), ...extra };
}

// o rastro dos últimos segundos (chamado a cada quadro pelo Fighter quando def.trail está ligado)
export function recordTrail(f, dt) {
  const T = f.trail || (f.trail = { acc: 0, t: 0, pts: [] });
  T.t += dt;
  T.acc += dt;
  if (T.acc < TRAIL_STEP) return;
  T.acc = 0;
  T.pts.push({ t: T.t, x: f.pos.x, z: f.pos.z, hp: f.health, ground: f.onGround });
  while (T.pts.length && T.t - T.pts[0].t > TRAIL_KEEP) T.pts.shift();
}

// a amostra de `back` segundos atrás (a mais antiga, se a luta começou há menos tempo)
function pastSample(f, back) {
  const T = f.trail;
  if (!T || !T.pts.length) return null;
  const want = T.t - back;
  let best = T.pts[0];
  for (const p of T.pts) { if (p.t <= want) best = p; else break; }
  return best;
}

export const MIA_TYPES = {
  dejaVu: {
    start(f, a, world) {
      const back = a.back ?? 5;
      const s = pastSample(f, back);
      if (!s || Math.hypot(s.x - f.pos.x, s.z - f.pos.z) < 0.6) { f.notify('O RÁDIO SÓ CHIA'); return null; }
      const opp = f.opponent;
      const others = opp ? [{ x: opp.pos.x, z: opp.pos.z, r: 0.6 }] : [];
      const spot = findFreeSpotNear(world.arena, s.x, s.z, { radius: f.radius, others });
      if (!spot) { f.notify('SEM ESPAÇO'); return null; }
      const tl = new Timeline();
      const color = a.color ?? 0x5ab4ff;
      f.vel.set(0, 0, 0);
      f.invuln = (a.time ?? 0.45) + 0.15;
      f.anim.play('vanish', { restart: true, duration: a.time ?? 0.45 });
      world.audio.play('radioRewind');
      if (a.shout) f.notify(a.shout, true);
      // a estática azul onde ela estava e a linha do tempo puxada até o ponto de 5 s atrás
      const from = f.chestPos();
      const to = new THREE.Vector3(spot.x, from.y, spot.z);
      world.fx.distort(from, { color, radius: 1.6, life: 0.35 });
      for (let i = 0; i < 4; i++) {
        const k = i / 3;
        world.fx.burst(from.clone().lerp(to, k), { count: 8, color, speed: 1.6, up: 0.4, life: 0.45 + k * 0.2, size: 0.1 });
      }
      world.fx.tracer(from, to, { color, life: 0.4, width: 0.05 });
      if (world.screenFlash) world.screenFlash('#5ab4ff', 0.06);
      tl.add((a.time ?? 0.45) * 0.5, () => f.setVisible(false));
      tl.add(a.time ?? 0.45, () => {
        f.pos.set(spot.x, 0, spot.z);
        if (opp) f.yaw = yawTo(f.pos, opp.pos);
        f.setVisible(true);
        world.fx.distort(f.chestPos(), { color, radius: 2.0, life: 0.4 });
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color, radius: 1.8, life: 0.4 });
        f.anim.play('idle', { restart: true, blend: 0.05 });
        // o que o rádio desfaz: parte da vida perdida nesses segundos
        const lost = Math.max(0, (s.hp ?? f.health) - f.health);
        const heal = Math.round(lost * (a.restore ?? 0.5));
        if (heal > 0 && f.state !== 'ko') {
          f.health = Math.min(f.maxHealth, f.health + heal);
          f.notify(`DÉJÀ VU +${heal}`, true);
        }
      });
      tl.end((a.time ?? 0.45) + 0.12);
      return seqFrom(tl, { cancel: () => f.setVisible(true) });
    },
  },

  lupiBark: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: (a.windup ?? 0.3) + 0.35 });
      if (a.shout) f.notify(a.shout, true);
      // o Lupi vai para a frente dela, de boca aberta
      const c = f.companion;
      if (c) c.barkT = (a.windup ?? 0.3) + 0.5;
      tl.add(a.windup ?? 0.3, () => {
        world.audio.play('bark', { pitch: 0.95 + Math.random() * 0.1 });
        const F = forwardFromYaw(f.yaw);
        const base = new THREE.Vector3(f.pos.x, 0.45, f.pos.z).addScaledVector(F, 0.8);
        for (let i = 1; i <= 3; i++) {
          const p = base.clone().addScaledVector(F, i * 1.1);
          world.fx.ring(p, { color: a.color ?? 0xf2eee6, radius: 0.4 + i * 0.35, life: 0.25 + i * 0.05, vertical: true, yaw: f.yaw + Math.PI / 2, inner: 0.9, opacity: 0.8 });
        }
        if (!opp || opp.state === 'ko' || opp.isInvulnerable()) return;
        const d = distXZ(f.pos, opp.pos);
        if (d > a.range || Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) > (a.arc * DEG) / 2) { f.notify('O LUPI LATIU PRO NADA'); return; }
        const dir = new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize();
        const r = applyHit(world, f, opp, { damage: a.damage ?? 0, kind: 'ability', ability: a.id, element: a.element, knockback: a.knockback ?? 2.2, hitstun: 0.3, sound: 'punch', color: a.color ?? 0xf2eee6, scale: 0.7, dir });
        if (r !== false && opp.state !== 'ko' && !opp.isGuarding()) {
          opp.stun(a.stun ?? 0.6, 'fear');
          opp.notify(a.hitLabel || 'AU! AU!', true);
        }
      });
      tl.end((a.windup ?? 0.3) + 0.4);
      return seqFrom(tl);
    },
  },
};
