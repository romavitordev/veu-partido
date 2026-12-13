import * as THREE from 'three';
import { yawTo, distXZ, forwardFromYaw } from '../../core/util.js';
import { COMBAT } from '../../config/combat.js';
import { applyHit } from '../damage.js';
import { splitDamage } from './common.js';
import { orbit, pullBack } from '../../camera/shots.js';
import { HoloCopy } from '../holo.js';

// Especial do Xande — "POR ELES" (pedido do dono, 2026-12-12: "Refazer o Xande"; antes era o cinematicCombo genérico).
// Base canônica: os RITUAIS da ficha dele (wiki) — Sopro do Caos (mexe nas massas de ar), Polarização Caótica (levita
// pessoas), Velocidade Mortal (distorce o tempo) e Amaldiçoar Arma com Sangue (o taco) — e o "Por eles..." do grupo. A
// ordem dos rituais e os números são PROPOSTA:
//  1. (sem parar o mundo) bate o pé no Skate Caótico e o SOPRO DO CAOS corre pelo chão — esquivar ou estar longe escapa;
//  2. pegou: o redemoinho ergue a presa e a POLARIZAÇÃO a segura no ar, nos anéis verdes;
//  3. VELOCIDADE MORTAL: três passadas no skate atravessando a presa, cada uma deixando um rastro dele no ar;
//  4. AMALDIÇOAR ARMA: o taco fica vermelho de Sangue e a última tacada manda a presa longe, sangrando.
const GREEN = 0x5aff6a;
const GREY = 0xa7a3ad;
const BLOOD = 0xc01830;

export const chaosRide = {
  canStart(f, sp) {
    const opp = f.opponent;
    return !!opp && opp.state !== 'ko' && opp.visible && distXZ(f.pos, opp.pos) <= (sp.range ?? 10) + 1; // longe demais: nem começa (antes a CPU gastava o especial no vazio)
  },

  start(f, sp, world) {
    const opp = f.opponent;
    const range = sp.range ?? 10;
    f.vel.set(0, 0, 0);
    f.yaw = yawTo(f.pos, opp.pos);
    f.anim.play('hammer_ground', { restart: true, duration: 0.5 });
    world.audio.play('wind', { volume: 0.8 });
    let t = 0;
    let gust = 0; // o sopro andando pelo chão
    let caught = null;
    let over = false;
    const start = new THREE.Vector3(f.pos.x, 0.3, f.pos.z);
    const dir = forwardFromYaw(f.yaw);

    const fire = () => {
      const ok = opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) - opp.radius <= range;
      if (!ok) {
        f.notify('O VENTO PASSOU', true);
        f.stun(sp.missRecovery ?? 0.6, 'breath');
        f.whiffRecovery = true;
        over = true;
        return;
      }
      opp.cancelAction && opp.cancelAction();
      opp.notify('SOPRO DO CAOS', true);
      caught = cinematic();
    };

    return {
      update(dt) {
        if (caught) return caught.update(dt);
        if (over) return true;
        t += dt;
        // o SOPRO DO CAOS: poeira cinza e verde correndo do skate até onde a presa está
        const reach = Math.min(range, distXZ(f.pos, opp.pos));
        while (gust < 8 && t >= 0.12 + gust * 0.05) {
          const p = start.clone().addScaledVector(dir, (reach * (gust + 1)) / 8);
          world.fx.burst(p, { count: 8, color: gust % 2 ? GREEN : GREY, kind: 'smoke', speed: 2.2, up: 1.5, life: 0.5, size: 0.5, grow: 1 });
          gust++;
        }
        if (t >= (sp.windup ?? 0.55)) fire();
        return false;
      },
      cancel() {
        if (caught) caught.cancel();
      },
    };

    function cinematic() {
      const total = sp.damage ?? COMBAT.specialDamage;
      const parts = splitDamage(total, [0.1, 0.15, 0.15, 0.15, 0.45]);
      world.beginCinematic(f, opp);
      world.specialBanner(f, sp, sp.banner || 'Por Eles');
      f.vel.set(0, 0, 0);
      opp.vel.set(0, 0, 0);
      const ground = opp.pos.y;
      const center = new THREE.Vector3(opp.pos.x, 0, opp.pos.z);
      const fromX = f.pos.clone();
      const ghosts = [];
      let glow = null;
      const hit = (dmg, o = {}) => applyHit(world, f, opp, { damage: dmg, kind: 'special', element: o.element || 'conhecimento', knockback: 0, hitstun: 0.6, reaction: false, ignoreInvuln: true, sound: o.sound || 'heavyPunch', color: o.color ?? GREEN, scale: o.scale ?? 1.4 });
      const ring = (h) => world.fx.ring(new THREE.Vector3(center.x, ground + h, center.z), { color: GREEN, radius: 1.3, life: 0.5, inner: 0.82 });
      const ghost = () => {
        const g = new HoloCopy(f, world, { mode: 'ghost', pos: f.pos, yaw: f.yaw, life: 0.6, color: GREY, opacity: 0.45, fadeIn: 0.01, fadeOut: 0.55 });
        world.addNpc(g);
        ghosts.push(g);
      };
      // as três passadas: de um lado da presa para o outro, girando 120° a cada uma
      const a0 = Math.atan2(fromX.x - center.x, fromX.z - center.z);
      const passes = [0, 1, 2].map((i) => {
        const a = a0 + i * ((Math.PI * 2) / 3);
        return { from: new THREE.Vector3(center.x + Math.sin(a) * 3, fromX.y, center.z + Math.cos(a) * 3), to: new THREE.Vector3(center.x - Math.sin(a) * 3, fromX.y, center.z - Math.cos(a) * 3) };
      });
      world.cameraRig.playShots([orbit(opp, { dur: 2.3, radius: 5.4, height: 0.7, a0: -1.0, a1: 0.9, lookH: 0.2, fov: 54 }) /* segue a presa enquanto sobe */, pullBack(f, opp, { dur: 1.1, from: 4, to: 7, height: 2.4 })]);
      opp.anim.play('launched', { restart: true });
      let ct = 0;
      let step = 0;
      let lastGhost = 0;
      const started = [false, false, false];
      const struck = [false, false, false];
      const end = () => {
        if (glow) { glow.stop(); glow = null; }
        f.glowTint = null;
        for (const g of ghosts) g.kill && g.kill();
        if (opp.state !== 'ko') opp.pos.y = Math.max(ground, opp.pos.y);
      };
      return {
        update(dt) {
          ct += dt;
          // 1) o redemoinho ergue a presa e a Polarização segura no ar
          const lift = Math.min(1, ct / 0.55);
          if (ct < 2.4) {
            opp.pos.set(center.x, ground + 1.6 * (1 - (1 - lift) * (1 - lift)) + Math.sin(ct * 6) * 0.05, center.z);
            opp.vel.set(0, 0, 0);
          }
          if (step === 0) {
            step = 1;
            hit(parts[0], { sound: 'whip', color: GREY, scale: 1 });
            world.fx.burst(new THREE.Vector3(center.x, ground + 0.4, center.z), { count: 40, color: GREY, kind: 'smoke', speed: 3, up: 3, life: 0.8, size: 0.8, grow: 1 });
            world.audio.play('wind', { volume: 1 });
          }
          if (step === 1 && ct >= 0.45) { step = 2; ring(1.2); ring(1.9); ring(2.6); f.notify('POLARIZAÇÃO CAÓTICA', true); }
          // 2) VELOCIDADE MORTAL: três passadas atravessando por baixo da presa, com o rastro dele no ar
          const P0 = 0.75;
          const PD = 0.38;
          for (let i = 0; i < 3; i++) {
            const s0 = P0 + i * PD;
            if (ct < s0 || ct >= s0 + PD) continue;
            const k = (ct - s0) / PD;
            const pa = passes[i];
            f.pos.lerpVectors(pa.from, pa.to, k);
            f.yaw = Math.atan2(pa.to.x - pa.from.x, pa.to.z - pa.from.z);
            if (!started[i]) {
              started[i] = true;
              f.anim.play(i === 1 ? 'slash_h_back' : 'slash_up', { restart: true, duration: 0.3 });
              if (i === 0) f.notify('VELOCIDADE MORTAL', true);
              world.audio.play('swing', { volume: 0.9, pitch: 1.1 + i * 0.1 });
            }
            if (ct - lastGhost > 0.07) { lastGhost = ct; ghost(); }
            if (k >= 0.5 && !struck[i]) {
              struck[i] = true;
              hit(parts[1 + i], { scale: 1.6 });
              world.fx.burst(opp.chestPos(), { count: 16, color: GREEN, speed: 4, life: 0.35, size: 0.12 });
              world.cameraRig.shake(0.3, 0.12);
            }
          }
          // 3) Amaldiçoar Arma com Sangue: volta para a frente da presa e o taco fica vermelho
          if (step === 2 && ct >= P0 + 3 * PD + 0.05) {
            for (let i = 0; i < 3; i++) if (!struck[i]) { struck[i] = true; hit(parts[1 + i], { scale: 1.2 }); } // quadro lento: nenhuma passada fica sem bater
            step = 6;
            const back = forwardFromYaw(yawTo(center, fromX));
            f.pos.set(center.x + back.x * 1.6, fromX.y, center.z + back.z * 1.6);
            f.yaw = yawTo(f.pos, center);
            f.anim.play('charge', { restart: true, duration: 0.45 });
            const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
            glow = world.fx.emitter({ rate: 90, follow: hand, particle: { color: BLOOD, speed: 1.2, spread: 0.5, life: 0.35, size: 0.18, jitter: 0.1 } });
            f.glowTint = { color: BLOOD, base: 0.2 };
            world.audio.play('ritual', { volume: 0.8 });
            f.notify('POR ELES!', true);
          }
          if (step === 6 && ct >= P0 + 3 * PD + 0.5) {
            step = 7;
            f.anim.play('slash_finisher', { restart: true, duration: 0.5 });
          }
          if (step === 7 && ct >= P0 + 3 * PD + 0.72) {
            step = 8;
            hit(parts[4], { element: 'sangue', color: BLOOD, sound: 'slashFinal', scale: 2.6 });
            if (opp.state !== 'ko' && sp.bleed) opp.applyBleed(sp.bleed, f);
            world.fx.burst(opp.chestPos(), { count: 50, color: BLOOD, speed: 7, life: 0.6, size: 0.18, gravity: 9 });
            world.cameraRig.shake(0.8, 0.35);
            world.screenFlash && world.screenFlash('#ffe6a0', 0.1);
            if (glow) { glow.stop(); glow = null; }
            f.glowTint = null;
          }
          if (ct >= (sp.length ?? 3.4)) {
            end();
            world.endCinematic();
            if (opp.state !== 'ko') opp.react({ dir: forwardFromYaw(yawTo(f.pos, opp.pos)), knockback: 7, hitstun: COMBAT.launchHitstun, launch: true });
            f.anim.play('idle', { blend: 0.2 });
            return true;
          }
          return false;
        },
        cancel() {
          end();
          world.endCinematic();
        },
      };
    }
  },
};
