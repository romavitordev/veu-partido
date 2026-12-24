import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';
import { resolveBody } from './positioning.js';
import { buildModel } from '../models/index.js';
import { Animator } from '../anim/Animator.js';

// O CARENTE no modo de luta (characters/carente.js). Os poderes são do cânone (wiki "O Carente") e a luta de chefe é a de
// pve/hotelCarente.js; aqui a versão de botão. PROPOSTA: os números, o ferrão que prende quando erra, e a regeneração que
// a Energia só interrompe por um tempo (na fase ela acaba de vez).
// f.carenteMood diz aos braços a mais, à cauda e ao ferrão o que fazer (models/carenteProps.js); some sozinho fora do golpe.
const BLOOD = 0xa01a1a;
const PALE = 0xe8b8a8;
const at = (p, y) => new THREE.Vector3(p.x, p.y + y, p.z);
const mood = (f, m = null) => { f.carenteMood = m; };
const sangue = (world, p, n = 18, y = 1) => world.fx.burst(at(p, y), { count: n, color: 0x7a0f12, speed: 3, up: 1.2, life: 0.55, size: 0.16 });

// a FORMA INFANTIL: esconde o corpo grande e põe a criança no lugar (só o desenho; quem luta é o mesmo)
export class Menino {
  constructor(f, world) {
    this.f = f; this.world = world;
    this.rig = buildModel('carente_menino');
    this.anim = new Animator(this.rig, {});
    this.big = f.rig.body;
    this.was = f.radius;
    f.radius = 0.32;
    this.big.visible = false;
    world.scene.add(this.rig.root);
    this.play('idle');
    this.update(0);
    sangue(world, f.pos, 26, 0.9);
    f.menino = this;
  }
  play(name) { if (this.clip !== name) { this.clip = name; this.anim.play(name, { blend: 0.08 }); } }
  update(dt) {
    if (!this.rig) return;
    this.rig.root.position.copy(this.f.pos);
    this.rig.root.rotation.y = this.f.yaw;
    this.anim.update(dt);
  }
  stop() {
    if (!this.rig) return;
    this.rig.root.removeFromParent();
    this.rig = null;
    this.big.visible = true;
    this.f.radius = this.was;
    if (this.f.menino === this) this.f.menino = null;
    sangue(this.world, this.f.pos, 34, 1.2);
  }
}
const cresce = (f, world) => {
  if (f.menino) f.menino.stop();
  world.audio.play('scream', { volume: 0.7, pitch: 0.75 });
};

// a SUGADA MORTAL: parte do dano fecha as feridas dele, e a presa fica fraca e enjoada
export function suga(world, f, opp, dealt, { drain = 0.4, weak } = {}) {
  if (!(dealt > 0)) return;
  if (!f.findBuff('noHeal')) f.health = Math.min(f.maxHealth, f.health + dealt * drain);
  world.audio.play('drain', { volume: 0.8, pitch: 0.8 });
  const a = opp.chestPos(), b = f.chestPos();
  for (let i = 0; i < 5; i++) world.after(i * 0.06, () => world.fx.burst(a.clone().lerp(b, i / 5), { count: 4, color: BLOOD, speed: 0.6, life: 0.4, size: 0.15 }));
  if (!weak || opp.state === 'ko') return;
  const old = opp.findBuff('enjoado');
  if (old) old.time = weak.duration;
  else opp.addBuff({ type: 'enjoado', name: 'ENJOADO', time: weak.duration, duration: weak.duration, mult: weak.mult, affects: ['melee', 'ranged', 'ability'], color: 0x8a9a5a });
  opp.notify('ENJOADO', true);
}

const seq = (f, tl, cancel) => ({ update: (dt) => { const done = tl.update(dt); if (done) mood(f); return done; }, cancel() { mood(f); if (cancel) cancel(); } });

export const CARENTE_TYPES = {
  // FERRÃO: mira, atravessa a distância com o ferrão da boca na frente e, se pega, suga. No vazio, fica preso no chão
  ferraoCarente: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp) return null;
      let t = 0, phase = 'mira', gone = 0, end = 0;
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('db_charge', { restart: true, duration: a.windup });
      mood(f, { ferrao: 0.8, louva: 1, tenta: 1 });
      world.audio.play('fearGaze', { volume: 0.5, pitch: 1.35 });
      return {
        update(dt) {
          t += dt;
          if (phase === 'mira') {
            if (t < a.windup * 0.75) f.yaw = yawTo(f.pos, opp.pos);
            if (t < a.windup) return false;
            phase = 'bote';
            f.anim.play('dash_slash', { restart: true, duration: 0.45 });
            mood(f, { ferrao: 1.4, garra: 1, foice: 0.6 });
            world.audio.play('swing', { volume: 1, pitch: 0.6 });
          }
          if (phase === 'bote') {
            const F = forwardFromYaw(f.yaw);
            f.vel.x = F.x * a.speed; f.vel.z = F.z * a.speed;
            gone += a.speed * dt;
            if (distXZ(f.pos, opp.pos) - opp.radius < a.range && Math.abs(opp.pos.y - f.pos.y) < 1.5 && opp.state !== 'ko' && !opp.isInvulnerable()) {
              f.vel.set(0, 0, 0);
              const dealt = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 0.4, hitstun: a.stun, sound: 'clawHit', color: BLOOD, scale: 1.5, hitstop: 0.1, dir: F });
              suga(world, f, opp, typeof dealt === 'number' && !opp.isGuarding() ? dealt : 0, a);
              phase = 'fim'; end = t + 0.42;
            } else if (gone >= a.distance) {
              f.vel.set(0, 0, 0);
              phase = 'preso'; end = t + a.whiff;
              f.notify('O FERRÃO PRENDEU', true);
              f.anim.play('stagger', { restart: true });
              mood(f, { ferrao: 1 });
              world.fx.play('FX_DUST', f.pos, { scale: 0.8 });
              world.audio.play('metalPunch', { volume: 0.6, pitch: 0.8 });
            }
            return false;
          }
          f.vel.x = 0; f.vel.z = 0;
          if (t < end) return false;
          mood(f);
          return true;
        },
        cancel() { f.vel.set(0, 0, 0); mood(f); },
      };
    },
  },

  // RASTEIRA DE TENTÁCULO: a cauda varre o chão em volta; quem estiver no ar passa por cima
  rasteiraCarente: {
    start(f, a, world) {
      const opp = f.opponent, tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('db_charge', { restart: true, duration: a.windup });
      mood(f, { cauda: -0.8 });
      const c = new THREE.Vector3();
      let hit = false;
      tl.add(a.windup, () => {
        c.set(f.pos.x, f.pos.y + 0.08, f.pos.z);
        f.anim.play('slash_h', { restart: true, duration: 0.4 });
        mood(f, { cauda: 2 });
        world.audio.play('whip', { volume: 1, pitch: 0.65 });
        world.fx.ring(c, { color: 0xc8321e, radius: a.radius, life: a.spread + 0.1, inner: 0.86 });
        world.fx.slash(at(f.pos, 0.25), f.yaw, { color: BLOOD, radius: a.radius * 0.8, arc: 5.6, life: 0.24, width: 0.35 });
        world.cameraRig.shake(0.2, 0.2);
      });
      tl.each((t) => {
        const k = (t - a.windup) / a.spread;
        if (k < 0 || k > 1.15 || hit || !opp || opp.state === 'ko') return;
        const d = distXZ(c, opp.pos) - opp.radius;
        if (d > a.radius * k || d > a.radius || opp.pos.y - f.pos.y > 0.4 || opp.isInvulnerable()) return;
        hit = true;
        applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 2.5, hitstun: 0.7, launch: true, lowLaunch: true, sound: 'whip', color: BLOOD, scale: 1.4, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() });
      });
      tl.end(a.windup + a.spread + a.recovery);
      return seq(f, tl);
    },
  },

  // BRAÇOS DEMAIS: todos os braços em todas as direções; quem chegou perto leva a sequência inteira
  bracosDemais: {
    start(f, a, world) {
      const opp = f.opponent, tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('db_charge', { restart: true, duration: a.windup });
      mood(f, { foice: 1, garra: 1, louva: 1 });
      f.superArmor = { from: world.time, to: world.time + a.windup + 0.1, max: a.armor, hits: 2 };
      world.audio.play('bloodClaw', { volume: 0.7, pitch: 0.7 });
      world.fx.ring(at(f.pos, 0.07), { color: 0xff4a30, radius: a.radius, life: a.windup, inner: 0.92 });
      for (let i = 0; i < a.hits; i++) {
        tl.add(a.windup + i * a.gap, () => {
          const last = i === a.hits - 1;
          f.anim.play(last ? 'db_rend' : i % 2 ? 'db_claw_l' : 'db_claw_r', { restart: true, duration: last ? 0.45 : a.gap + 0.08 });
          mood(f, i % 2 ? { foice: 1.4, louva: -0.6 } : { garra: 1.4, louva: 1.4 });
          world.audio.play('clawHit', { volume: 0.5, pitch: 0.8 + i * 0.08 });
          for (let j = 0; j < 3; j++) world.fx.slash(at(f.pos, 0.7 + j * 0.5), f.yaw + j * 2.1 + i, { color: BLOOD, radius: a.radius * 0.95, arc: 2.2, life: 0.16, width: 0.26, roll: j * 0.3 - 0.3 });
          if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.radius || Math.abs(opp.pos.y - f.pos.y) > 2) return;
          applyHit(world, f, opp, { damage: last ? a.finalDamage : a.damage, kind: 'ability', element: 'sangue', knockback: last ? 5 : 0.2, hitstun: 0.4, launch: last, lowLaunch: last, sound: 'clawHit', color: BLOOD, scale: last ? 1.8 : 1.1, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() });
        });
      }
      tl.end(a.windup + a.hits * a.gap + a.recovery);
      return seq(f, tl);
    },
  },

  // FORMA INFANTIL: encolhe, foge miúdo por baixo dos golpes e, ao crescer de novo, estoura em volta
  formaInfantil: {
    start(f, a, world) {
      const opp = f.opponent, tl = new Timeline(), dir = new THREE.Vector3();
      const M = new Menino(f, world);
      f.invuln = Math.max(f.invuln, a.iframes);
      world.audio.play('whisper', { volume: 0.8, pitch: 1.4 });
      const lado = Math.random() < 0.5 ? 1 : -1;
      let last = 0;
      tl.each((t) => {
        const dt = t - last;
        last = t;
        if (!M.rig) return;
        if (t < a.time) {
          f.moveInputWorld(dir);
          if (dir.lengthSq() < 0.1 && opp) { const y = yawTo(opp.pos, f.pos) + lado * 1.1; dir.set(opp.pos.x + Math.sin(y) * 1.9 - f.pos.x, 0, opp.pos.z + Math.cos(y) * 1.9 - f.pos.z); } // sem direção: dá a volta nele
          if (dir.lengthSq() > 0.02) { dir.normalize(); f.yaw = Math.atan2(dir.x, dir.z); }
          f.vel.x = dir.x * a.speed; f.vel.z = dir.z * a.speed;
          M.play('run');
        } else { f.vel.x = 0; f.vel.z = 0; M.play('idle'); if (opp) f.yaw = yawTo(f.pos, opp.pos); }
        M.update(dt);
      });
      tl.add(a.time, () => { world.fx.ring(at(f.pos, 0.07), { color: 0xff3a2a, radius: a.radius, life: a.grow, inner: 0.9 }); });
      tl.add(a.time + a.grow, () => {
        f.vel.set(0, 0, 0);
        cresce(f, world);
        f.anim.play('taunt_roar', { restart: true, duration: 0.5 });
        mood(f, { foice: 1, garra: 1, louva: 1, tenta: 1 });
        world.fx.ring(at(f.pos, 0.07), { color: 0xff3a2a, radius: a.radius * 1.15, life: 0.35 });
        world.cameraRig.shake(0.45, 0.3);
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.radius) return;
        applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'sangue', knockback: 5, hitstun: 0.7, launch: true, lowLaunch: true, sound: 'heavyPunch', color: BLOOD, scale: 1.9, dir: new THREE.Vector3().subVectors(opp.pos, f.pos).setY(0).normalize() });
      });
      tl.end(a.time + a.grow + 0.45);
      return seq(f, tl, () => M.stop());
    },
  },

  // "VOCÊ É MINHA MAMÃE?": encolhe, corre e abraça. O abraço paralisa; quem se debate sai antes, e quem é de Energia sai
  // na metade do tempo (cânone: só Energia solta). Não saiu: ele cresce abraçado e suga
  minhaMamae: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const M = new Menino(f, world);
      const forte = opp.def.element === 'energia' ? a.energia : 1;
      let t = 0, phase = 'corre', remain = 0, end = 0, beat = 0;
      f.notify('MAMÃE?', true);
      world.audio.play('whisper', { volume: 1, pitch: 1.3 });
      const solta = (livre) => {
        if (phase !== 'abraco') return;
        if (opp.state === 'stun') opp.stunTime = Math.min(opp.stunTime, 0.1);
        if (livre) { opp.notify('SE SOLTOU!', true); opp.invuln = Math.max(opp.invuln, 0.3); }
      };
      const fim = (dur, clip) => { phase = 'fim'; end = t + dur; f.anim.play(clip, { restart: true }); };
      return {
        update(dt) {
          t += dt;
          if (phase === 'corre') {
            f.yaw = yawTo(f.pos, opp.pos);
            if (t < a.shrink) { f.vel.x = 0; f.vel.z = 0; M.update(dt); return false; }
            M.play('run');
            const F = forwardFromYaw(f.yaw);
            f.vel.x = F.x * a.speed; f.vel.z = F.z * a.speed;
            M.update(dt);
            if (opp.state !== 'ko' && distXZ(f.pos, opp.pos) - opp.radius < a.range && opp.pos.y - f.pos.y < 0.7 && !opp.isInvulnerable()) {
              f.vel.set(0, 0, 0);
              phase = 'abraco'; remain = a.hold;
              opp.stun(remain + 0.2, 'stagger');
              opp.notify('ABRAÇADO', true);
              world.audio.play('heartbeat', { volume: 1, pitch: 1.2 });
              M.play('head_hold');
            } else if (t > a.shrink + a.time || opp.state === 'ko') {
              f.vel.set(0, 0, 0);
              cresce(f, world);
              f.notify('ERROU', true);
              fim(a.whiff, 'stagger');
            }
            return false;
          }
          if (phase === 'abraco') {
            f.vel.set(0, 0, 0);
            const F = forwardFromYaw(opp.yaw);
            f.pos.x = opp.pos.x + F.x * 0.42; f.pos.z = opp.pos.z + F.z * 0.42;
            f.yaw = yawTo(f.pos, opp.pos);
            M.update(dt);
            const p = opp.input && opp.input.pressed;
            const press = opp.input && opp.input.cpu ? Math.random() < a.cpuMash * dt : !!p && Object.keys(p).some((k) => p[k]);
            if (press) { remain -= a.struggle * forte; world.fx.burst(opp.chestPos(), { count: 4, color: PALE, speed: 1.5, life: 0.25, size: 0.1 }); }
            beat -= dt;
            if (beat <= 0) { beat = 0.45; world.audio.play('heartbeat', { volume: 0.7, pitch: 1.3 }); world.fx.ring(at(opp.pos, 0.07), { color: BLOOD, radius: 1.1, life: 0.4 }); }
            remain -= dt * forte;
            if (opp.state === 'ko') { cresce(f, world); fim(0.3, 'idle'); return false; }
            if (opp.state !== 'stun') opp.stun(remain + 0.2, 'stagger');
            if (remain <= 0 && (press || forte > 1)) { // a Energia solta sozinha
              solta(true);
              cresce(f, world);
              resolveBody(world.arena, f.pos, f.radius);
              fim(0.7, 'stagger');
            } else if (remain <= 0) {
              cresce(f, world);
              const B = forwardFromYaw(opp.yaw);
              f.pos.x = opp.pos.x + B.x * 1.35; f.pos.z = opp.pos.z + B.z * 1.35;
              resolveBody(world.arena, f.pos, f.radius);
              f.yaw = yawTo(f.pos, opp.pos);
              mood(f, { ferrao: 1.4, foice: 1, garra: 1, tenta: 1 });
              const dealt = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: 'morte', ignoreInvuln: true, unblockable: true, knockback: 4, hitstun: 0.8, launch: true, lowLaunch: true, sound: 'clawHit', color: BLOOD, scale: 2, hitstop: 0.12, dir: forwardFromYaw(f.yaw) });
              suga(world, f, opp, typeof dealt === 'number' ? dealt : 0, a);
              world.cameraRig.shake(0.5, 0.3);
              fim(0.55, 'db_rend');
            }
            return false;
          }
          f.vel.x = 0; f.vel.z = 0;
          if (t < end) return false;
          mood(f);
          return true;
        },
        cancel() { solta(false); M.stop(); f.vel.set(0, 0, 0); mood(f); },
      };
    },
  },
};

export const CARENTE_PASSIVES = {
  // REGENERAÇÃO: abaixo de metade da vida a carne se fecha quando ninguém bate; dano de Energia para isso por um tempo
  carneFecha: {
    onHitTaken({ victim, attacker, dealt, passive: p, world, o }) {
      if (!(dealt > 0)) return;
      const el = (o && o.element) || (o && (o.kind === 'ability' || o.kind === 'special') && attacker && attacker.def.element);
      const en = el === 'energia';
      if (en && !(victim.regenAt > world.time + p.delay) && victim.health < victim.maxHealth * p.below) victim.notify('A CARNE PAROU DE FECHAR', true);
      victim.regenAt = Math.max(victim.regenAt || 0, world.time + (en ? p.energia : p.delay));
    },
    tick(f, p, dt) {
      if (f.state === 'ko' || f.health <= 0 || f.health >= f.maxHealth * p.below || f.world.time < (f.regenAt || 0) || f.findBuff('noHeal') || f.findBuff('burn')) return;
      f.health = Math.min(f.maxHealth * p.below, f.health + p.perSecond * dt);
      f.regenFx = (f.regenFx || 0) - dt;
      if (f.regenFx <= 0) { f.regenFx = 0.5; f.world.fx.burst(f.chestPos(), { count: 5, color: 0xb0201c, speed: 0.6, up: 0.6, life: 0.7, size: 0.14 }); }
    },
  },
  // CARÊNCIA: não suporta distância — longe da presa, corre mais
  carencia: {
    tick(f, p) {
      const o = f.opponent;
      if (!o || o.state === 'ko' || f.state === 'ko' || distXZ(f.pos, o.pos) < p.min) return;
      const b = f.findBuff('carencia');
      if (b) b.time = p.linger;
      else f.addBuff({ type: 'carencia', name: 'CARÊNCIA', time: p.linger, duration: p.linger, speedMult: p.speed, color: BLOOD });
    },
  },
};

export const CARENTE_CPU = new Set(Object.keys(CARENTE_TYPES));
export function carenteCpuPrior(a, f, opp, { distance, threat, opening }) {
  if (a.type === 'ferraoCarente') return distance > 2 && distance < a.distance - 0.5 && opp.state !== 'block' ? (opening ? 2 : 0.9) : 0;
  if (a.type === 'rasteiraCarente') return distance < a.radius - 0.4 && opp.onGround ? (opp.state === 'block' ? 0.4 : 1) : 0;
  if (a.type === 'bracosDemais') return distance < a.radius - 0.2 ? (opp.state === 'attack' ? 1.6 : 1) : 0;
  if (a.type === 'formaInfantil') return threat && distance < 3 ? 1.5 : distance < 2.2 ? 0.3 : 0;
  return distance < 7 && !threat && opp.onGround ? (opening ? 1.8 : 0.7) : 0; // o abraço
}
