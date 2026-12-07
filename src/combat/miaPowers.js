import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff, DEG } from '../core/util.js';
import { applyHit, npcDamage } from './damage.js';
import { findFreeSpotNear, findSpotBehind } from './positioning.js';
import { hasPassive } from './passives.js';

// OS PODERES DA MIA (Enigma do Medo; characters/mia.js):
//  - NOCAUTE FURTIVO (cânone: "se esgueira por trás da criatura" de lanterna apagada e neutraliza com o pé de cabra —
//    conquista "O Grito"): apaga a lanterna, some no escuro, sai pelas costas e acerta com o pé de cabra; quem não estava
//    defendendo cai atordoado.
//  - LANTERNA UV (cânone: a luz UV ENVELHECE o que toca): aponta o feixe roxo — quem estiver no cone envelhece (fica mais
//    lento e leva mais dano de golpes de perto).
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

function setHandLantern(f, on, color) {
  const lh = f.rig && f.rig.props && f.rig.props.lanternHand;
  if (!lh) return;
  if (on && color != null && lh.userData && lh.userData.lens) {
    lh.userData.lens.material.color.setHex(color);
  }
  f.rig.showProp('lanternHand', !!on);
}

// feixe cônico de luz (Lanterna UV): sai da lanterna na direção do olhar e desaparece devagar
function lightBeam(world, f, { range = 8, arc = 50, color = 0x8a4dff, life = 0.45 } = {}) {
  const rad = ((arc * DEG) / 2);
  const r = Math.tan(rad) * range;
  const geo = new THREE.ConeGeometry(r, range, 20, 1, true);
  // ConeGeometry tem ponta em +Y e base em -Y; gira para a ponta ficar na origem e abrir para +Z
  geo.translate(0, -range / 2, 0);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  const lh = f.rig && f.rig.props && f.rig.props.lanternHand;
  const origin = lh && lh.userData && lh.userData.lens
    ? lh.userData.lens.getWorldPosition(new THREE.Vector3())
    : f.chestPos().addScaledVector(forwardFromYaw(f.yaw), 0.35);
  mesh.position.copy(origin);
  mesh.rotation.y = f.yaw;
  world.scene.add(mesh);
  let t = 0;
  let gone = false;
  const dispose = () => {
    if (gone) return;
    gone = true;
    world.scene.remove(mesh);
    geo.dispose();
    mat.dispose();
  };
  world.addTicker({
    update(dt) {
      t += dt;
      const k = Math.min(1, t / life);
      mat.opacity = 0.34 * (1 - k);
      if (t >= life) { dispose(); return true; }
      return false;
    },
    dispose,
  });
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
  // NOCAUTE FURTIVO: apaga a lanterna, some no escuro e sai pelas costas do alvo descendo o pé de cabra (ou Interventus)
  stealthTakedown: {
    start(f, a, world) {
      const range = a.range ?? 9;
      const opp0 = f.opponent;
      const oppOk = (o) => o && !o.lurking && o.state !== 'ko' && (o.visible ?? true);
      const hostileNpcs = () => (world.npcs || []).filter((n) => n.alive && n.pos && !n.isCloset && n.owner !== f && !(f.assists || []).some((s) => s === n.owner));
      let target = oppOk(opp0) ? opp0 : null;
      if (!target) {
        target = hostileNpcs().sort((x, y) => distXZ(x.pos, f.pos) - distXZ(y.pos, f.pos))[0] || null;
      }
      if (!target) { f.notify('SEM ALVO'); return null; }
      if (distXZ(f.pos, target.pos) > range) { f.notify('LONGE DEMAIS'); return null; }
      const targetPose = () => ({ x: target.pos.x, z: target.pos.z, yaw: target.yaw ?? yawTo(target.pos, f.pos) });
      const first = findSpotBehind(world.arena, targetPose(), { distance: a.distance ?? 1.25, radius: f.radius })
        || findFreeSpotNear(world.arena, target.pos.x, target.pos.z, { radius: f.radius, others: [{ x: target.pos.x, z: target.pos.z, r: 0.7 }] });
      if (!first) { f.notify('SEM ESPAÇO'); return null; }

      const tl = new Timeline();
      const hide = a.hide ?? 0.35;
      const color = a.color ?? 0xb82a20;
      const belt = (on) => f.rig && f.rig.props && f.rig.props.lanternBelt && f.rig.showProp('lanternBelt', on);
      f.vel.set(0, 0, 0);
      f.invuln = hide + 0.2;
      belt(false); // apaga a lanterna no escuro
      f.anim.play('vanish', { restart: true, duration: hide });
      world.audio.play('teleport', { volume: 0.65, pitch: 1.1 });
      world.fx.shadowDisc(f.pos, { radius: 1.0, life: hide + 0.2, rim: 0x0a0810 });
      world.fx.burst(f.chestPos(), { count: 18, color: 0x0e0c14, kind: 'smoke', speed: 2.0, up: 0.6, life: 0.5, size: 0.55 });
      tl.add(0.08, () => f.setVisible(false));
      tl.add(hide, () => {
        const alive = target === opp0 ? oppOk(opp0) : target.alive;
        const spot = alive ? (findSpotBehind(world.arena, targetPose(), { distance: a.distance ?? 1.25, radius: f.radius }) || first) : first;
        f.pos.set(spot.x, Math.max(0, target.pos.y || 0), spot.z);
        f.yaw = yawTo(f.pos, target.pos);
        f.setVisible(true);
        belt(true);
        if (target === opp0 && !hasPassive(opp0, 'precognition')) opp0.surprised = 0.45;
        world.fx.burst(f.chestPos(), { count: 14, color: 0x16121e, kind: 'smoke', speed: 2.2, life: 0.4, size: 0.45 });
        f.anim.play('knife_final', { restart: true, duration: 0.44 });
        world.audio.play('swing', { volume: 0.85, pitch: 0.95 });
      });
      tl.add(hide + 0.14, () => {
        const alive = target === opp0 ? oppOk(opp0) : target.alive;
        if (!alive) return;
        const rad = target.radius ?? 0.55;
        if (distXZ(f.pos, target.pos) - rad > 2.3) return;
        if (target !== opp0) {
          const dmg = npcDamage(f, a.damage ?? 30, 'ability', a.id);
          if (target.takeDamage) target.takeDamage(dmg);
          target.stunT = Math.max(target.stunT || 0, a.stun ?? 1.2);
          const p = new THREE.Vector3(target.pos.x, (target.pos.y || 0) + 1.1, target.pos.z);
          world.fx.flash(p, { color, size: 2.0, life: 0.18 });
          world.fx.burst(p, { count: 22, color, speed: 4.5, life: 0.45, size: 0.16 });
          world.audio.play(a.hitSound || 'metalPunch', { volume: 0.9 });
          return;
        }
        if (target.isInvulnerable()) { target.notify('DESVIOU', true); return; }
        // "Se ele estiver defendendo, só bate na guarda."
        if (target.isGuarding()) {
          const dmg = a.damage ?? 30;
          const chip = Math.round(dmg * 0.12);
          if (chip > 0) target.takeDamage(chip);
          if (target.state !== 'ko') target.onBlockedHit(dmg, f);
          world.audio.play('block', { pos: target.pos });
          world.fx.flash(target.chestPos(), { color: 0x80c0ff, size: 1.5, life: 0.15 });
          world.cameraRig.shake(0.18, 0.12);
          return;
        }
        const res = applyHit(world, f, target, {
          damage: a.damage ?? 30,
          kind: 'ability',
          ability: a.id,
          element: a.element,
          knockback: 1.3,
          hitstun: 0.45,
          sound: a.hitSound || 'metalPunch',
          color,
          scale: 1.5,
          dir: forwardFromYaw(f.yaw),
        });
        if (typeof res === 'number' && res > 0 && target.state !== 'ko') {
          target.stun(a.stun ?? 1.2, 'stagger');
          target.notify(a.label || 'NOCAUTE', true);
          world.fx.flash(target.chestPos(), { color, size: 2.2, life: 0.18 });
          world.fx.burst(target.chestPos(), { count: 24, color, speed: 5, life: 0.45, size: 0.16 });
          world.cameraRig.shake(0.28, 0.18);
          world.hitstop(0.06);
        }
      });
      tl.end(hide + 0.46);
      return seqFrom(tl, { cancel: () => { f.setVisible(true); belt(true); } });
    },
  },

  // LANTERNA UV: o feixe roxo envelhece o alvo (lento e frágil ao pé de cabra / golpes de perto)
  uvLight: {
    start(f, a, world) {
      const opp0 = f.opponent;
      const oppOk = (o) => o && !o.lurking && o.state !== 'ko' && (o.visible ?? true);
      const hostileNpcs = () => (world.npcs || []).filter((n) => n.alive && n.pos && !n.isCloset && n.owner !== f && !(f.assists || []).some((s) => s === n.owner));
      const near = hostileNpcs().sort((x, y) => distXZ(x.pos, f.pos) - distXZ(y.pos, f.pos))[0];
      const tl = new Timeline();
      const windup = a.windup ?? 0.2;
      const color = a.color ?? 0x8a4dff;
      f.vel.set(0, 0, 0);
      f.yaw = f.aimYaw != null ? f.aimYaw : oppOk(opp0) ? yawTo(f.pos, opp0.pos) : near ? yawTo(f.pos, near.pos) : f.yaw;
      setHandLantern(f, true, color);
      f.anim.play('point', { restart: true, duration: windup + 0.42 });
      world.audio.play('ready', { volume: 0.55, pitch: 1.3 });
      tl.add(windup, () => {
        const range = a.range ?? 8;
        const arc = a.arc ?? 50;
        const dur = a.duration ?? 5;
        world.audio.play('ritual', { volume: 0.7, pitch: 1.5 });
        lightBeam(world, f, { range, arc, color, life: 0.45 });
        const F = forwardFromYaw(f.yaw);
        const startPos = f.chestPos().addScaledVector(F, 0.5);
        for (let i = 1; i <= 4; i++) {
          world.fx.burst(startPos.clone().addScaledVector(F, i * (range / 5)), { count: 6, color, speed: 1.5, life: 0.35, size: 0.14 });
        }
        const inCone = (pos) => distXZ(f.pos, pos) <= range && Math.abs(angleDiff(f.yaw, yawTo(f.pos, pos))) <= (arc * DEG) / 2;
        let hits = 0;
        const opp = f.opponent;
        if (oppOk(opp) && inCone(opp.pos)) {
          const res = applyHit(world, f, opp, {
            damage: a.damage ?? 8,
            kind: 'ability',
            ability: a.id,
            element: a.element || 'morte',
            knockback: 0.4,
            hitstun: 0.2,
            sound: 'hit',
            color,
            scale: 1.1,
            dir: F,
          });
          if (typeof res === 'number' && res > 0 && opp.state !== 'ko') {
            const old = opp.findBuff('aged');
            if (old) old.done = true;
            const dust = world.fx.emitter({
              rate: 12,
              follow: () => opp.chestPos(),
              particle: { color, speed: 0.5, up: 0.6, spread: 0.4, life: 0.45, size: 0.14 },
            });
            opp.addBuff({
              type: 'aged',
              name: 'ENVELHECIDO',
              time: dur,
              duration: dur,
              speedMult: a.speedMult ?? 0.75,
              takenMult: a.takenMult ?? 1.2,
              takenKinds: ['melee'],
              onEnd() { dust.stop(); },
            });
            opp.notify('ENVELHECIDO!', true);
            hits++;
          }
        }
        for (const n of hostileNpcs()) {
          if (!inCone(n.pos)) continue;
          const dmg = npcDamage(f, a.damage ?? 8, 'ability', a.id);
          if (n.takeDamage) n.takeDamage(dmg);
          n.stunT = Math.max(n.stunT || 0, 0.8);
          const p = new THREE.Vector3(n.pos.x, (n.pos.y || 0) + 1.2, n.pos.z);
          world.fx.burst(p, { count: 14, color, speed: 2.2, life: 0.5, size: 0.14 });
          hits++;
        }
        if (!hits) f.notify('FORA DO FEIXE');
      });
      tl.add(windup + 0.4, () => setHandLantern(f, false));
      tl.end(windup + 0.42);
      return seqFrom(tl, { cancel: () => setHandLantern(f, false) });
    },
  },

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
