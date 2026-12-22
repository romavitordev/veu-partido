import * as THREE from 'three';
import { yawTo, distXZ, forwardFromYaw } from '../../core/util.js';
import { COMBAT } from '../../config/combat.js';
import { applyHit } from '../damage.js';
import { findFreeSpotNear } from '../positioning.js';
import { splitDamage, specialHitFx, trySpecialBlock } from './common.js';
import { TELEGRAPH } from './telegraph.js';
import { buildModel } from '../../models/index.js';
import { Animator } from '../../anim/Animator.js';
import { twoShot } from '../../camera/shots.js';

// A BASE dos especiais próprios de proprios.js e propriosVigilia.js: uma ABERTURA sem parar o mundo, que pode errar, e,
// se pegar, a CENA (o mundo para, os passos têm hora marcada). Cada especial só descreve a abertura e os passos:
//   cena({ shares, length, open, steps: [[t, (c) => ...]], during(c, dt), after(c) })
// `c` é o contexto da vez: { f, opp, sp, world, t } e os atalhos de makeContext.

export const jointPos = (fi, name) => {
  const n = (fi.rig.sockets && fi.rig.sockets[name]) || fi.rig.joints[name];
  return n ? n.getWorldPosition(new THREE.Vector3()) : fi.chestPos();
};
export const floorAt = (p, y = 0.07) => new THREE.Vector3(p.x, y, p.z);

function makeContext(f, sp, world, shares) {
  const opp = f.opponent;
  const parts = splitDamage(sp.damage ?? COMBAT.specialDamage, shares);
  const live = []; // o que a cena pôs no mundo: { update?(dt), stop() }
  const c = {
    f, opp, sp, world, t: 0,
    color: sp.color ?? f.def.energyColor ?? 0xffffff,
    // guarda para limpar no fim (aceita emissores/correntes com stop() e malhas soltas)
    keep(o) {
      live.push(o.isObject3D ? { stop: () => o.removeFromParent() } : o);
      return o;
    },
    tick(dt) { for (const o of live) if (o.update) o.update(dt); },
    clear() {
      for (const o of live.splice(0)) o.stop();
      if (opp && opp.rig.body) opp.rig.body.position.y = 0;
      f.setVisible(true);
    },
    face() { f.yaw = yawTo(f.pos, opp.pos); opp.yaw = yawTo(opp.pos, f.pos); },
    anim: (name, duration) => f.anim.play(name, { restart: true, blend: 0.04, ...(duration ? { duration } : {}) }),
    pose: (name) => { if (opp.state !== 'ko') opp.anim.play(name, { restart: true, blend: 0.05 }); },
    say: (text) => f.notify(text, true),
    call: (text) => { if (opp.state !== 'ko') opp.notify(text, true); },
    play: (name, volume = 0.8, pitch = 1) => world.audio.play(name, { volume, pitch }),
    shots: (...list) => world.cameraRig.playShots(list),
    // o golpe `i` das partes do dano; pose = a reação do alvo; fx = specialHitFx
    hit(i, { sound = 'bladeHit', fx = { kind: 'slash' }, pose = 'hit', scale = 1.2, push = 0.05, shake = 0 } = {}) {
      const dealt = applyHit(world, f, opp, { damage: parts[i], kind: 'special', reaction: false, ignoreInvuln: true, sound, color: c.color, scale });
      if (fx) specialHitFx(world, f, opp, fx, c.color);
      if (pose) c.pose(pose);
      f.poseHold = scale > 1.8 ? 0.085 : 0.05;
      if (push) {
        const F = forwardFromYaw(f.yaw);
        opp.pos.addScaledVector(F, push);
        f.pos.addScaledVector(F, push * 0.8);
      }
      if (shake) world.cameraRig.shake(shake, 0.3);
      return typeof dealt === 'number' ? dealt : 0;
    },
    // põe quem usa a `r` metros do alvo, no ângulo `a` em volta dele (0 = onde já está), sempre em lugar livre
    around(a, r = 1.4) {
      const y = yawTo(opp.pos, f.pos) + a;
      const s = findFreeSpotNear(world.arena, opp.pos.x + Math.sin(y) * r, opp.pos.z + Math.cos(y) * r, { radius: f.radius ?? 0.5, others: [{ x: opp.pos.x, z: opp.pos.z, r: 0.7 }] });
      if (s) f.pos.set(s.x, opp.pos.y, s.z);
      f.yaw = yawTo(f.pos, opp.pos);
    },
    puff(p, color = 0x9a8a72, count = 14) { world.fx.burst(p, { count, color, kind: 'smoke', speed: 2, up: 0.6, life: 0.5, size: 0.6, grow: 1 }); },
    debuff(b) { if (opp.state !== 'ko') { opp.addBuff({ ...b, time: b.duration }); opp.notify(b.name, true); } },
  };
  return c;
}

// um ALIADO de verdade na cena (o modelo inteiro, com a arma dele): entra no ângulo `a` em volta do alvo
export function allyIn(c, model, { a = 1, r = 1.9, props = [], anims = {} } = {}) {
  const { world, opp, f } = c;
  const rig = buildModel(model);
  const anim = new Animator(rig, anims);
  for (const p of props) rig.showProp(p, true);
  const y = yawTo(opp.pos, f.pos) + a;
  const root = rig.root;
  root.position.set(opp.pos.x + Math.sin(y) * r, opp.pos.y, opp.pos.z + Math.cos(y) * r);
  root.rotation.y = yawTo(root.position, opp.pos);
  world.scene.add(root);
  anim.play('idle', { blend: 0 });
  c.puff(root.position.clone().setY(root.position.y + 0.8), 0x8a94a4, 18);
  c.play('blink', 0.5);
  return c.keep({
    root, rig,
    act: (name, duration) => anim.play(name, { restart: true, duration, blend: 0.05 }),
    update: (dt) => anim.update(dt),
    stop() { c.puff(root.position.clone().setY(root.position.y + 0.8), 0x8a94a4, 18); root.removeFromParent(); },
  });
}

// o alvo escapou? (o mesmo critério da investida do cinematicCombo e do aviso do telegraph.js)
function escaped(c, since) {
  const { opp, world } = c;
  if (opp.state === 'ko' || !opp.visible) return true;
  if (opp.state === 'grabbed' || opp.state === 'downed') return false;
  const ev = opp.lastEvadeAt;
  const out = opp.invuln > 0 || opp.state === 'dodge' || (ev !== undefined && (ev >= since || world.inputTime - ev <= TELEGRAPH.evadeWindow));
  if (out && opp.state === 'dodge' && opp.dodge) opp.dodge.threat = true;
  return out;
}

// ---------------------------------------------------------------- as aberturas
// Cada uma devolve step(dt) → null (continua) | 'hit' | 'miss' | 'blocked'.

// INVESTIDA: prepara, corre atrás e pega no contato. weave = o ziguezague (m) para os lados
export const rush = ({ wind = 0.35, windAnim = 'charge', anim = 'dash', speed = 23, maxTime = 0.55, contact = 1.9, weave = 0, trail } = {}) => (c) => {
  const { f, opp, world } = c;
  let t = 0;
  let since = null;
  c.anim(windAnim, wind);
  return (dt) => {
    t += dt;
    f.yaw = yawTo(f.pos, opp.pos);
    if (since === null) {
      if (t < wind) return null;
      since = world.inputTime;
      t = 0;
      c.anim(anim);
    }
    const F = forwardFromYaw(f.yaw);
    const side = weave ? Math.cos(t * 22) * weave * 22 : 0;
    f.vel.x = F.x * speed + F.z * side;
    f.vel.z = F.z * speed - F.x * side;
    c.puff(new THREE.Vector3(f.pos.x, 0.2, f.pos.z), trail ?? 0x9a8a72, 2);
    if (distXZ(f.pos, opp.pos) <= contact && Math.abs(opp.pos.y - f.pos.y) < 1.8) {
      f.vel.set(0, 0, 0);
      if (escaped(c, since)) return 'miss';
      return trySpecialBlock(world, f, opp, c.sp) ? 'blocked' : 'hit';
    }
    if (t < maxTime) return null;
    f.vel.set(0, 0, 0);
    return 'miss';
  };
};

// DISPARO: mira parado e, na hora marcada, sai de uma vez (o alcance é o de sp.range)
export const cast = ({ time = 0.55, anim = 'cast_up', shoot, fire } = {}) => (c) => {
  const { f, opp, world, sp } = c;
  let t = 0;
  const since = world.inputTime;
  c.anim(anim, time);
  return (dt) => {
    t += dt;
    f.yaw = yawTo(f.pos, opp.pos);
    if (t < time) return null;
    if (shoot) c.anim(shoot, 0.3);
    const near = distXZ(f.pos, opp.pos) - opp.radius <= (sp.range ?? 9);
    const ok = near && !escaped(c, Math.max(since, world.inputTime - TELEGRAPH.evadeWindow));
    const to = ok ? opp.chestPos() : f.chestPos().addScaledVector(forwardFromYaw(f.yaw), sp.range ?? 9);
    if (fire) fire(c, to, ok);
    if (!ok) return 'miss';
    return trySpecialBlock(world, f, opp, sp) ? 'blocked' : 'hit';
  };
};

// ÁREA: marca o chão onde o alvo está; quem sair do círculo antes do fim escapa
export const zone = ({ time = 0.95, radius = 2.4, anim = 'cast_up', mark } = {}) => (c) => {
  const { f, opp, world } = c;
  let t = 0;
  let pulse = 0;
  const at = floorAt(opp.pos);
  c.spot = at;
  c.anim(anim, time);
  if (mark) mark(c, at, radius);
  return (dt) => {
    t += dt;
    pulse -= dt;
    if (pulse <= 0) {
      pulse = 0.2 - 0.12 * (t / time);
      world.fx.ring(at, { color: c.color, radius: radius * 1.1, life: 0.3, inner: 0.9 });
    }
    if (t < time) return null;
    if (distXZ(opp.pos, at) > radius || opp.pos.y - at.y > 1.4 || escaped(c, world.inputTime - 0.2)) return 'miss';
    return trySpecialBlock(world, f, opp, c.sp) ? 'blocked' : 'hit';
  };
};

// POSTURA: espera o golpe. Atacou de perto → é pego na hora (c.countered); não atacou → segue a abertura `then`
export const stance = ({ time = 0.8, anim = 'counter_stance', reach = 3.4, then } = {}) => (c) => {
  const { f, opp } = c;
  let t = 0;
  let next = null;
  c.anim(anim);
  return (dt) => {
    if (next) return next(dt);
    t += dt;
    f.yaw = yawTo(f.pos, opp.pos);
    if ((opp.state === 'attack' || opp.state === 'dashing') && opp.visible && distXZ(f.pos, opp.pos) <= reach) { c.countered = true; return 'hit'; }
    if (t >= time) next = then(c);
    return null;
  };
};

// ---------------------------------------------------------------- a cena
export function cena(cfg) {
  return {
    canStart(f, sp) {
      const opp = f.opponent;
      return !!opp && opp.state !== 'ko' && opp.visible && distXZ(f.pos, opp.pos) <= (sp.range ?? cfg.range ?? 12) + 1;
    },
    start(f, sp, world) {
      const c = makeContext(f, sp, world, cfg.shares);
      const { opp } = c;
      f.vel.set(0, 0, 0);
      world.audio.play(sp.sound || 'specialStart');
      if (cfg.before) cfg.before(c);
      const open = cfg.open(c);
      let inScene = false;
      let next = 0;
      const begin = () => {
        inScene = true;
        world.beginCinematic(f, opp);
        c.face();
        world.specialBanner(f, sp, f.def.name);
        c.shots(twoShot(f, opp, { dur: 1.2, dist: 4.8, height: 1.7, fov: 46 }));
      };
      return {
        update(dt) {
          c.tick(dt);
          if (!inScene) {
            const r = open(dt);
            if (r === 'hit') begin();
            else if (r === 'blocked') { c.clear(); return true; }
            else if (r === 'miss') {
              c.clear();
              f.notify(cfg.miss || 'ERROU', true);
              f.stun(sp.missRecovery ?? TELEGRAPH.missRecovery, 'breath');
              f.whiffRecovery = true; // errar o especial não se cancela com a Substituição
              return true;
            }
            return false;
          }
          c.t += dt;
          while (next < cfg.steps.length && c.t >= cfg.steps[next][0]) cfg.steps[next++][1](c);
          if (cfg.during) cfg.during(c, dt);
          if (c.t < cfg.length) return false;
          c.clear();
          world.endCinematic();
          f.yaw = yawTo(f.pos, opp.pos);
          if (opp.state !== 'ko') {
            opp.react({ dir: forwardFromYaw(f.yaw), knockback: cfg.knockback ?? 5, hitstun: COMBAT.launchHitstun, launch: true, lowLaunch: true });
            if (cfg.after) cfg.after(c);
          }
          f.anim.play('idle', { blend: 0.15 });
          return true;
        },
        cancel() {
          c.clear();
          if (inScene) world.endCinematic();
        },
      };
    },
  };
}
