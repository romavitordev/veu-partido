import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff, DEG } from '../core/util.js';
import { applyHit } from './damage.js';

// OS PODERES DO BORIS LUKIC (v6.5.0 — reformulação do kit; characters/boris.js; docs/reanalise-kits-defasados.md §2).
// Cânone de base (wiki "Boris Lukic"): Ataque Volátil (gasta PE para DOBRAR a força do golpe) e Ataque Poderoso (+5 no
// acerto), o ELMO SANGRENTO (capacete romano que aguenta tiros e Sangue) e o passado de TRAPEZISTA no circo do pai. Os
// números e as mecânicas de jogo são PROPOSTA.
//  - ATAQUE VOLÁTIL (os dois poderes viraram um): segura o botão para carregar. Solto cedo sai rápido e fraco; carregado
//    até o fim (o "dobrar a força") atravessa a defesa e derruba.
//  - SALTO DO TRAPEZISTA: crava a gadanha, gira no cabo e cai onde o analógico manda (sem direção: em cima do alvo).
//    Intocável no giro; a queda empurra quem estiver perto.
//  - ELMO SANGRENTO (forma): por alguns segundos veste o elmo — os golpes viram cabeçadas e ombradas, aguenta golpes
//    sem recuar e a Onda de Morte do □ sai mais forte.

const lerp = (a, b, k) => a + (b - a) * k;
// o heavyBlow vem do abilities.js (que importa este arquivo): ligado lá por linkBoris
let TYPES = null;
export function linkBoris(types) { TYPES = types; }

export const BORIS_TYPES = {
  chargedBlow: {
    start(f, a, world) {
      const opp = f.opponent;
      const C = a.charge;
      let t = 0;
      let k = 0;
      let blow = null;
      let aura = null;
      let fullFx = false;
      const cpu = f.input ? !!f.input.cpu : f.cpuEdge !== undefined; // a CPU só "toca" o botão: carrega até C.ai
      f.vel.set(0, 0, 0);
      if (opp && distXZ(f.pos, opp.pos) < 8) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(C.anim || 'charge', { restart: true, duration: C.max + 0.2 });
      world.audio.play('carga', { volume: 0.6, pitch: 0.6 });
      f.superArmor = { from: world.time + 0.1, to: world.time + C.max + 0.6, max: 40, hits: 1 };
      const tip = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      aura = world.fx.emitter({ rate: 26, follow: tip, particle: { color: a.color, speed: 0.6, up: 0.8, spread: 0.3, life: 0.4, size: 0.14 } });
      const release = () => {
        if (aura) { aura.stop(); aura = null; }
        const full = k >= 0.98;
        if (full) {
          f.notify(a.fullLabel || 'ATAQUE VOLÁTIL!', true);
          world.fx.flash(f.chestPos(), { color: a.color, size: 2.4, life: 0.18 });
          world.audio.play('powerUp', { volume: 0.6, pitch: 0.7 });
        }
        const impact = lerp(C.impact[0], C.impact[1], k);
        const blowDef = {
          ...a,
          anim: a.blowAnim || 'hammer_heavy',
          damage: Math.round(lerp(C.damage[0], C.damage[1], k)),
          guardCrush: k >= C.breakAt ? 200 : Math.round(lerp(10, 40, k)),
          guardBreak: k >= C.breakAt, // carregado até o fim: atravessa a defesa
          knockback: lerp(2, a.knockback ?? 4.5, k),
          stun: undefined,
          armorFrom: 0.02,
          impact,
          duration: impact + lerp(0.3, 0.5, k),
          whiffRecovery: lerp(0.15, a.whiffRecovery ?? 0.5, k),
          step: lerp(3, a.step ?? 6, k),
        };
        blow = TYPES.heavyBlow.start(f, blowDef, world);
        f.superArmor = null;
      };
      return {
        update(dt) {
          if (blow) return blow.update(dt);
          t += dt;
          k = Math.min(1, t / C.max);
          if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
          f.vel.x = 0;
          f.vel.z = 0;
          // o brilho da gadanha cresce com a carga; o estalo quando enche
          if (k >= 1 && !fullFx) {
            fullFx = true;
            world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.6, life: 0.4 });
            world.audio.play('ready', { volume: 0.7, pitch: 0.7 });
          }
          const held = cpu ? k < (C.ai ?? 0.8) : !!(f.input && f.input.held && f.input.held[a.holdKey || 'physical']);
          if ((!held && t >= (C.min ?? 0.08)) || t >= C.max + 0.25) release();
          return false;
        },
        cancel() {
          if (aura) aura.stop();
          f.superArmor = null;
          if (blow && blow.cancel) blow.cancel();
        },
      };
    },
  },

  trapezeVault: {
    start(f, a, world) {
      const opp = f.opponent;
      const dir = f.moveInputWorld(new THREE.Vector3());
      const free = dir.lengthSq() > 0.09;
      let goal;
      if (free) {
        dir.setY(0).normalize();
        goal = f.pos.clone().addScaledVector(dir, a.distance);
      } else if (opp && opp.state !== 'ko') {
        const d = distXZ(f.pos, opp.pos);
        const toward = forwardFromYaw(yawTo(f.pos, opp.pos));
        goal = f.pos.clone().addScaledVector(toward, Math.max(0, Math.min(a.distance, d - 1.2)));
      } else goal = f.pos.clone().addScaledVector(forwardFromYaw(f.yaw), a.distance);
      // dentro da arena
      const R = (world.arena && world.arena.radius ? world.arena.radius - 1 : 30);
      if (!(world.arena && world.arena.bounds) && Math.hypot(goal.x, goal.z) > R) goal.multiplyScalar(R / Math.hypot(goal.x, goal.z));
      if (world.arena && world.arena.clampPos) world.arena.clampPos(goal, f.radius);
      goal.y = f.pos.y;
      const from = f.pos.clone();
      const plant = a.plant ?? 0.14;
      const fly = a.time ?? 0.5;
      let t = 0;
      let landed = false;
      let flying = false;
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(from, goal.distanceToSquared(from) > 0.01 ? goal : from.clone().add(forwardFromYaw(f.yaw)));
      f.anim.play('hammer_ground', { restart: true, duration: plant + 0.05 });
      world.audio.play('swing', { volume: 0.6, pitch: 0.7 });
      const trail = world.fx.emitter({ rate: 36, follow: () => f.chestPos(), particle: { color: a.color, speed: 0.2, spread: 0.3, life: 0.3, size: 0.13 } });
      return {
        update(dt) {
          t += dt;
          if (t < plant) { f.vel.set(0, 0, 0); return false; }
          const u = Math.min(1, (t - plant) / fly);
          if (u < 1) {
            if (!flying) { flying = true; f.anim.play('hammer_air', { restart: true, duration: fly + 0.1 }); world.fx.play('FX_DUST', from, { scale: 0.7 }); }
            f.invuln = Math.max(f.invuln || 0, 0.06);
            // o arco do trapézio: sobe girando no cabo e desce
            f.pos.x = from.x + (goal.x - from.x) * u;
            f.pos.z = from.z + (goal.z - from.z) * u;
            f.pos.y = from.y + Math.sin(u * Math.PI) * (a.height ?? 2.4);
            f.vel.set(0, 0, 0);
            f.onGround = false;
            if (opp && opp.state !== 'ko' && u > 0.5) f.yaw = yawTo(f.pos, opp.pos);
            return false;
          }
          if (!landed) {
            landed = true;
            trail.stop();
            f.pos.y = from.y;
            f.onGround = true;
            world.fx.play('FX_GROUND_SMASH', f.pos, { scale: 0.8 });
            world.cameraRig.shake(0.25, 0.2);
            world.audio.play('heavyPunch', { volume: 0.8, pitch: 0.7 });
            if (opp && opp.state !== 'ko' && distXZ(f.pos, opp.pos) - opp.radius <= (a.landRadius ?? 1.8) && Math.abs(opp.pos.y - f.pos.y) < 1.5) {
              applyHit(world, f, opp, { damage: a.damage, kind: 'ability', ability: a.id, element: a.element, knockback: a.knockback ?? 3, hitstun: 0.6, launch: true, lowLaunch: true, sound: 'bladeHit', color: a.color, dir: forwardFromYaw(yawTo(f.pos, opp.pos)) });
            }
          }
          return t >= plant + fly + (a.recovery ?? 0.2);
        },
        cancel() { trail.stop(); if (!f.onGround) f.pos.y = from.y; },
      };
    },
  },

  helmetForm: {
    start(f, a, world) {
      if (f.findBuff('elmoForm')) { f.notify('ELMO JÁ VESTIDO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('concentrate', { restart: true, duration: 0.6 });
      world.audio.play('blockHit', { volume: 0.8, pitch: 0.6 });
      tl.add(0.35, () => {
        const hasHelm = f.rig.props && f.rig.props.helmet;
        if (hasHelm) { f.rig.showProp('helmet', true); f.rig.showProp('boina', false); } // a boina sai da cabeça antes do elmo
        const head = () => f.rig.joints.hd.getWorldPosition(new THREE.Vector3());
        world.fx.burst(head(), { count: 26, color: 0xb01020, speed: 2.6, life: 0.5, size: 0.16, gravity: 6 });
        world.fx.flash(head(), { color: 0xd01a1a, size: 1.6, life: 0.15 });
        world.cameraRig.shake(0.2, 0.2);
        f.armorHits = (f.armorHits || 0) + a.armor;
        const prevTint = f.buffTint;
        f.buffTint = { color: 0x8a1010, base: 0.08 };
        f.addBuff({
          type: 'elmoForm', name: a.label || 'ELMO SANGRENTO', time: a.duration, duration: a.duration,
          takenMult: a.takenMult, takenKinds: undefined, meleeSet: a.melee, rangedPatch: a.rangedPatch,
          // tiros e Sangue quase não passam (cânone do elmo)
          rangedTakenMult: a.rangedTakenMult,
          onEnd() {
            if (hasHelm && !f.findBuff('awakened')?.keepProps?.includes('helmet')) { f.rig.showProp('helmet', false); f.rig.showProp('boina', true); }
            f.armorHits = Math.max(0, (f.armorHits || 0) - a.armor);
            if (f.buffTint && f.buffTint.color === 0x8a1010) f.buffTint = prevTint || null;
          },
        });
        f.notify(a.label || 'ELMO SANGRENTO', true);
      });
      tl.end(0.6);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};
