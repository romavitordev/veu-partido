import * as THREE from 'three';
import { yawTo, distXZ, forwardFromYaw } from '../../core/util.js';
import { COMBAT } from '../../config/combat.js';
import { applyHit } from '../damage.js';
import { splitDamage } from './common.js';
import { overShoulder, lowAngle, twoShot, pullBack } from '../../camera/shots.js';

// Especiais dos SACRIFÍCIOS do Hexatombe (a classe nova, 2026-12-12). Os dois seguem o padrão dos especiais próprios
// (mostoSpecials.js): uma fase sem parar o mundo que pode errar e, se pegar, a cinemática. Cenas = PROPOSTA em cima do
// cânone (wiki "Caíto Rocha" e "Damir Lukic", Hexatombe eps. 4, 7 e 8).

const BLOOD = 0xb0141a;
const GOLD = 0xf2c230;

const hand = (f) => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());

function finish(world, f, opp, sp) {
  world.endCinematic();
  if (opp.state !== 'ko') opp.react({ dir: forwardFromYaw(yawTo(f.pos, opp.pos)), knockback: 2.4, hitstun: COMBAT.launchHitstun, launch: true, lowLaunch: true });
  f.anim.play('idle', { blend: 0.2 });
}

// CAÍTO — "EU DITO O FINAL" ("Tudo começa pelo Sangue, e nada realmente termina até que Caíto dite o final"):
//  1. (sem parar o mundo) encosta o revólver na própria cabeça, ri, e vira a arma para o adversário — o tiro sai;
//     ERROU (longe, esquivou): é o CLIQUE do tambor vazio, como na hora de atirar no Henri, e ele fica exposto;
//  2. pegou: chega xingando, duas coronhadas, encosta o cano na testa da presa ("...até que EU dite o final") e
//     descarrega à queima-roupa.
export const caitoFinale = {
  canStart(f, sp) {
    const opp = f.opponent;
    return !!opp && opp.state !== 'ko' && opp.visible && distXZ(f.pos, opp.pos) <= (sp.range ?? 9) + 1;
  },

  start(f, sp, world) {
    const opp = f.opponent;
    const range = sp.range ?? 9;
    f.vel.set(0, 0, 0);
    f.yaw = yawTo(f.pos, opp.pos);
    f.anim.play('gun_head', { restart: true, duration: sp.windup ?? 0.5 });
    f.notify('TUDO COMEÇA PELO SANGUE...', true);
    world.audio.play('reload', { volume: 0.7, pitch: 0.9 });
    let t = 0;
    let shot = false;
    let caught = null;
    let over = false;
    const fire = () => {
      shot = true;
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('shoot_rifle', { restart: true, duration: 0.3 });
      const ok = opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) - opp.radius <= range;
      if (!ok) {
        f.notify('*CLIQUE*', true); // o tambor vazio (cânone)
        world.audio.play('reload', { volume: 0.9, pitch: 1.7 });
        f.stun(sp.missRecovery ?? 0.6, 'breath');
        f.whiffRecovery = true;
        over = true;
        return;
      }
      world.audio.play('sniper', { volume: 0.9, pitch: 1.3 });
      world.fx.flash(hand(f), { color: 0xffe0a0, size: 1.2, life: 0.08 });
      world.fx.tracer(hand(f), opp.chestPos(), { color: 0xffe0a0, life: 0.12, width: 0.03 });
      opp.cancelAction && opp.cancelAction();
      caught = cinematic();
    };
    return {
      update(dt) {
        if (caught) return caught.update(dt);
        if (over) return true;
        t += dt;
        f.yaw = yawTo(f.pos, opp.pos);
        if (!shot && t >= (sp.windup ?? 0.5)) fire();
        return false;
      },
      cancel() { if (caught) caught.cancel(); },
    };

    function cinematic() {
      const parts = splitDamage(sp.damage ?? COMBAT.specialDamage, [0.12, 0.12, 0.12, 0.14, 0.5]);
      world.beginCinematic(f, opp);
      world.specialBanner(f, sp, sp.banner);
      const hit = (dmg, o = {}) => applyHit(world, f, opp, { damage: dmg, kind: 'special', element: 'sangue', knockback: 0, hitstun: 0.6, reaction: false, ignoreInvuln: true, sound: o.sound || 'heavyPunch', color: o.color ?? BLOOD, scale: o.scale ?? 1.2 });
      const blood = (n = 18) => world.fx.burst(opp.chestPos(), { count: n, color: BLOOD, speed: 3.5, life: 0.5, size: 0.14, gravity: 9 });
      const bang = (dmg, big = false) => {
        f.anim.play('shoot_rifle', { restart: true, duration: 0.22 });
        world.audio.play('sniper', { volume: big ? 1 : 0.8, pitch: big ? 0.9 : 1.3 });
        world.fx.flash(hand(f), { color: 0xffe0a0, size: big ? 2 : 1.2, life: 0.08 });
        hit(dmg, { sound: 'bladeHit', scale: big ? 2.2 : 1.2 });
        blood(big ? 50 : 20);
        world.cameraRig.shake(big ? 0.8 : 0.3, big ? 0.4 : 0.15);
      };
      hit(parts[0], { sound: 'bladeHit' });
      blood();
      opp.anim.play('stagger', { restart: true });
      const from = f.pos.clone();
      const F0 = forwardFromYaw(yawTo(f.pos, opp.pos));
      const to = new THREE.Vector3(opp.pos.x - F0.x * 1.2, f.pos.y, opp.pos.z - F0.z * 1.2);
      f.anim.play('run', { restart: true });
      world.cameraRig.playShots([twoShot(f, opp, { dur: 1.0, dist: 4.6, height: 1.7, fov: 46 })]);
      let ct = 0;
      let step = 0;
      return {
        update(dt) {
          ct += dt;
          // 1) chega perto (a bala já entrou)
          if (ct <= 0.4) {
            const k = Math.min(1, ct / 0.4);
            f.pos.lerpVectors(from, to, k * (2 - k));
            f.yaw = yawTo(f.pos, opp.pos);
            opp.yaw = yawTo(opp.pos, f.pos);
          }
          if (step === 0 && ct >= 0.45) { step = 1; f.anim.play('cross', { restart: true, duration: 0.28 }); hit(parts[1]); opp.anim.play('hit', { restart: true }); }
          if (step === 1 && ct >= 0.8) { step = 2; f.anim.play('uppercut', { restart: true, duration: 0.3 }); hit(parts[2]); opp.anim.play('forced_kneel', { restart: true }); }
          // 2) o cano na testa: "...até que EU dite o final"
          if (step === 2 && ct >= 1.15) {
            step = 3;
            f.anim.play('point', { restart: true, duration: 0.9 });
            f.notify('...ATÉ QUE EU DITE O FINAL.', true);
            world.audio.play('reload', { volume: 0.8, pitch: 0.8 });
            world.cameraRig.playShots([overShoulder(opp, f, { dur: 1.1, back: 1.5, side: 0.7, height: 1.3, fov: 40 })]);
          }
          if (step === 3 && ct >= 2.05) { step = 4; bang(parts[3]); world.cameraRig.playShots([lowAngle(f, { dur: 1.3, dist: 3.0, side: 1.4, fov: 46 })]); }
          if (step === 4 && ct >= 2.45) {
            step = 5;
            bang(parts[4], true);
            if (opp.state !== 'ko' && sp.bleed) opp.applyBleed(sp.bleed, f);
            world.screenFlash && world.screenFlash('#5a0008', 0.12);
          }
          if (ct >= (sp.length ?? 3.2)) { finish(world, f, opp, sp); return true; }
          return false;
        },
        cancel() { world.endCinematic(); },
      };
    }
  },
};

// DAMIR (HEXATOMBE) — "CONFISSÃO" (ep. 8: bebe o sangue da Alvira, confessa a arrogância e espera o sino da absolvição):
//  1. (sem parar o mundo) abre o caderninho e atira a Carta do Destino — dá para esquivar;
//  2. pegou: a presa fica PASMA; "SENTA." e ela ajoelha; o SINO toca três vezes — a cada badalada a ferida do estigma
//     no peito dele acende e um sigilo de Conhecimento racha a mente da presa; ele confessa e fecha com a bengala.
export const damirConfession = {
  canStart(f, sp) {
    const opp = f.opponent;
    return !!opp && opp.state !== 'ko' && opp.visible && distXZ(f.pos, opp.pos) <= (sp.range ?? 9) + 1;
  },

  start(f, sp, world) {
    const opp = f.opponent;
    const range = sp.range ?? 9;
    f.vel.set(0, 0, 0);
    f.yaw = yawTo(f.pos, opp.pos);
    f.anim.play('cast_up', { restart: true, duration: sp.windup ?? 0.55 });
    if (f.rig.props.notebook) f.rig.showProp('notebook', true);
    world.audio.play('ritual', { volume: 0.7, pitch: 0.8 });
    const glow = world.fx.emitter({ rate: 70, follow: () => hand(f), particle: { color: GOLD, speed: 1, spread: 0.6, life: 0.4, size: 0.18, jitter: 0.1 } });
    let t = 0;
    let shot = false;
    let caught = null;
    let over = false;
    const hideBook = () => { if (f.rig.props.notebook) f.rig.showProp('notebook', false); };
    const fire = () => {
      shot = true;
      glow.stop();
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('throw_r', { restart: true, duration: 0.3 });
      const ok = opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) - opp.radius <= range;
      world.fx.tracer(hand(f), ok ? opp.chestPos() : hand(f).addScaledVector(forwardFromYaw(f.yaw), range), { color: GOLD, life: 0.2, width: 0.05 });
      world.audio.play('knifeThrow', { volume: 0.8 });
      if (!ok) {
        f.notify('A CARTA PASSOU', true);
        hideBook();
        f.stun(sp.missRecovery ?? 0.6, 'breath');
        f.whiffRecovery = true;
        over = true;
        return;
      }
      opp.cancelAction && opp.cancelAction();
      caught = cinematic();
    };
    return {
      update(dt) {
        if (caught) return caught.update(dt);
        if (over) return true;
        t += dt;
        f.yaw = yawTo(f.pos, opp.pos);
        if (!shot && t >= (sp.windup ?? 0.55)) fire();
        return false;
      },
      cancel() { glow.stop(); hideBook(); if (caught) caught.cancel(); },
    };

    function cinematic() {
      const parts = splitDamage(sp.damage ?? COMBAT.specialDamage, [0.1, 0.13, 0.13, 0.14, 0.5]);
      world.beginCinematic(f, opp);
      const hit = (dmg, o = {}) => applyHit(world, f, opp, { damage: dmg, kind: 'special', element: 'conhecimento', knockback: 0, hitstun: 0.6, reaction: false, ignoreInvuln: true, sound: o.sound || 'impact', color: o.color ?? GOLD, scale: o.scale ?? 1.2 });
      hit(parts[0]);
      opp.notify('PASMO', true);
      opp.anim.play('stagger', { restart: true });
      f.anim.play('point', { restart: true, duration: 0.6 });
      world.cameraRig.playShots([twoShot(f, opp, { dur: 0.9, dist: 5, height: 1.7, fov: 46 })]);
      let ct = 0;
      let step = 0;
      const toll = (i) => {
        world.audio.play('bellToll', { volume: 0.8 + i * 0.1, pitch: 0.8 - i * 0.07 });
        world.fx.ring(new THREE.Vector3(opp.pos.x, 0.08, opp.pos.z), { color: i === 2 ? BLOOD : GOLD, radius: 2.4 + i * 0.6, life: 0.6 });
        world.fx.flash(f.chestPos(), { color: BLOOD, size: 1.2, life: 0.2 }); // a ferida do estigma acende
        const head = opp.rig.joints.hd.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0));
        world.fx.burst(head, { count: 22, color: GOLD, speed: 2.6, life: 0.5, size: 0.14 });
        hit(parts[1 + i], { scale: 1.1 + i * 0.2 });
        world.cameraRig.shake(0.2 + i * 0.1, 0.15);
      };
      return {
        update(dt) {
          ct += dt;
          if (step === 0 && ct >= 0.55) {
            step = 1;
            f.notify('SENTA.', true);
            opp.anim.play('forced_kneel', { restart: true });
            world.audio.play('fearGaze', { volume: 0.7, pitch: 1.2 });
            world.specialBanner(f, sp, sp.banner);
            world.cameraRig.playShots([lowAngle(f, { dur: 1.6, dist: 3.2, side: 1.2, fov: 44 })]);
          }
          if (step === 1 && ct >= 1.0) { step = 2; toll(0); }
          if (step === 2 && ct >= 1.45) { step = 3; toll(1); }
          if (step === 3 && ct >= 1.9) {
            step = 4;
            toll(2);
            f.notify('A VERDADE É QUE EU NÃO TINHA NADA.', true);
            world.cameraRig.playShots([pullBack(f, opp, { dur: 1.3, from: 3.5, to: 6, height: 2.2 })]);
          }
          if (step === 4 && ct >= 2.5) {
            step = 5;
            f.anim.play('slash_up', { restart: true, duration: 0.4 });
            hit(parts[4], { sound: 'heavyPunch', scale: 2.2 });
            world.fx.burst(opp.chestPos(), { count: 50, color: GOLD, speed: 5, up: 1.5, life: 0.7, size: 0.18 });
            world.cameraRig.shake(0.7, 0.35);
            world.screenFlash && world.screenFlash('#3a2a08', 0.12);
          }
          if (ct >= (sp.length ?? 3.4)) { hideBook(); finish(world, f, opp, sp); return true; }
          return false;
        },
        cancel() { hideBook(); world.endCinematic(); },
      };
    }
  },
};
