import * as THREE from 'three';
import { yawTo, distXZ, forwardFromYaw } from '../../core/util.js';
import { COMBAT } from '../../config/combat.js';
import { applyHit } from '../damage.js';
import { splitDamage } from './common.js';
import { overShoulder, lowAngle } from '../../camera/shots.js';

// Especial do Mosto — "EU VIM TE BUSCAR" (pedido do dono, 2026-12-12: "Mosto precisa de especial"; antes era o
// cinematicCombo genérico). Base canônica (Hexatombe ep. 5, wiki "Mosto"): o SINO da Coroa de Espinhos toca e inflama o
// ódio — ele ignora o Giovanni e vai atrás do Dalmo, "COLOSSO... EU VIM TE BUSCAR."; os ARAMES FARPADOS DOURADOS saem do
// buraco do olho; o CUTELO de açougueiro; e a morte dele, com a cabeça esmagada no chão. A cena (PROPOSTA, marcada):
//  1. (sem parar o mundo) o sino toca três vezes e os arames disparam do rosto — dá para esquivar ou estar longe demais;
//  2. pegou: a cinemática — os arames puxam a presa até ele, que pega pela gola;
//  3. duas cutiladas segurando (sangram) e ele ESMAGA a cabeça da presa no chão — o que o Colosso fez com ele.
// Errou: os arames voltam vazios e ele fica exposto. Dano: o padrão (250) dividido entre o puxão, os cortes e o chão.
const GOLD = 0xd8a640;
const BLOOD = 0xb0141a;

export const bellHunt = {
  canStart(f, sp) {
    const opp = f.opponent;
    return !!opp && opp.state !== 'ko' && opp.visible && distXZ(f.pos, opp.pos) <= (sp.range ?? 11) + 1; // longe demais: nem começa (antes a CPU gastava o especial no vazio)
  },

  start(f, sp, world) {
    const opp = f.opponent;
    const range = sp.range ?? 11;
    // os arames saem do rosto (o buraco do olho esquerdo, debaixo do saco ou não)
    const eye = () => {
      const p = f.rig.joints.hd ? f.rig.joints.hd.getWorldPosition(new THREE.Vector3()) : f.chestPos();
      const F = forwardFromYaw(f.yaw);
      return p.addScaledVector(F, 0.18).add(new THREE.Vector3(F.z * 0.06, 0.02, -F.x * 0.06));
    };
    f.vel.set(0, 0, 0);
    f.yaw = yawTo(f.pos, opp.pos);
    f.anim.play('taunt_roar', { restart: true, duration: 0.9 });
    world.audio.play('bellToll', { volume: 0.9, pitch: 0.75 });
    world.fx.ring(new THREE.Vector3(f.pos.x, 0.08, f.pos.z), { color: BLOOD, radius: 3.2, life: 0.55 });
    f.notify('O SINO TOCOU', true);
    let t = 0;
    let tolls = 1;
    let shot = false;
    let wires = [];
    let caught = null;
    let over = false;
    const dropWires = () => { for (const w of wires) w.stop(); wires = []; };

    const fire = () => {
      shot = true;
      f.yaw = yawTo(f.pos, opp.pos);
      const ok = opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) - opp.radius <= range;
      const miss = eye().addScaledVector(forwardFromYaw(f.yaw), range);
      // três arames, um pouco abertos entre si (a arte: vários fios saindo do olho)
      for (let i = 0; i < 3; i++) {
        const off = new THREE.Vector3((i - 1) * 0.16, (i === 1 ? 0.12 : -0.05), 0);
        const to = ok ? () => opp.chestPos().add(off) : () => miss.clone().add(off.clone().multiplyScalar(4));
        if (world.fx.chain) wires.push(world.fx.chain(eye, to, { links: 26, sag: 0.06, rope: true, color: GOLD, glow: 0x3a2808, thick: 0.035 }));
      }
      world.audio.play('whip', { volume: 0.9, pitch: 0.6 });
      if (!ok) {
        f.notify('ESCAPOU DO ARAME', true);
        world.after(0.3, dropWires);
        f.stun(sp.missRecovery ?? 0.7, 'breath');
        f.whiffRecovery = true;
        over = true;
        return;
      }
      opp.cancelAction && opp.cancelAction();
      opp.notify('PRESO NO ARAME', true);
      world.fx.burst(opp.chestPos(), { count: 18, color: BLOOD, speed: 3, life: 0.45, size: 0.13, gravity: 8 });
      caught = cinematic();
    };

    return {
      update(dt) {
        if (caught) return caught.update(dt);
        if (over) return true;
        t += dt;
        f.yaw = yawTo(f.pos, opp.pos);
        // o sino da Coroa: três badaladas, cada uma mais grave, e o ódio pulsa em volta dele
        if (tolls < 3 && t >= tolls * 0.24) {
          world.audio.play('bellToll', { volume: 0.8 + tolls * 0.15, pitch: 0.75 - tolls * 0.08 });
          world.fx.ring(new THREE.Vector3(f.pos.x, 0.08, f.pos.z), { color: BLOOD, radius: 3.2 + tolls, life: 0.55 });
          tolls++;
        }
        if (!shot && t >= (sp.windup ?? 0.62)) fire();
        return false;
      },
      cancel() {
        if (caught) caught.cancel();
        dropWires();
      },
    };

    function cinematic() {
      const total = sp.damage ?? COMBAT.specialDamage;
      const parts = splitDamage(total, [0.12, 0.17, 0.17, 0.54]);
      world.beginCinematic(f, opp);
      world.specialBanner(f, sp, sp.banner || 'Eu Vim Te Buscar');
      f.vel.set(0, 0, 0);
      opp.vel.set(0, 0, 0);
      const from = opp.pos.clone();
      const F0 = forwardFromYaw(f.yaw);
      const to = new THREE.Vector3(f.pos.x + F0.x * 1.15, opp.pos.y, f.pos.z + F0.z * 1.15);
      f.anim.play('chain_pull', { restart: true, duration: 0.7 });
      opp.anim.play('stagger', { restart: true });
      world.cameraRig.playShots([overShoulder(f, opp, { dur: 0.75, back: 2.2, side: 0.8, height: 1.9, fov: 42 })]);
      let ct = 0;
      let step = 0;
      const hit = (dmg, o = {}) => applyHit(world, f, opp, { damage: dmg, kind: 'special', element: 'sangue', knockback: 0, hitstun: 0.6, reaction: false, ignoreInvuln: true, sound: o.sound || 'axeHit', color: o.color ?? BLOOD, scale: o.scale ?? 1.4 });
      const chop = (dmg) => {
        f.anim.play('slash_v', { restart: true, duration: 0.32 });
        hit(dmg);
        world.fx.burst(opp.chestPos(), { count: 26, color: BLOOD, speed: 4, life: 0.5, size: 0.15, gravity: 9 });
        world.cameraRig.shake(0.35, 0.18);
        if (opp.state !== 'ko' && sp.bleed) opp.applyBleed(sp.bleed, f);
      };
      const end = () => { dropWires(); };
      return {
        update(dt) {
          ct += dt;
          // 1) o arame puxa a presa até ele (aperta no fim)
          if (ct <= 0.7) {
            const k = Math.min(1, ct / 0.7);
            opp.pos.lerpVectors(from, to, k * k);
            f.yaw = yawTo(f.pos, opp.pos);
            opp.yaw = yawTo(opp.pos, f.pos);
          }
          if (step === 0 && ct >= 0.7) {
            step = 1;
            dropWires();
            hit(parts[0], { sound: 'whip', color: GOLD, scale: 1.1 });
            // 2) a gola: segura a presa de joelhos na frente dele
            f.anim.play('head_hold', { restart: true, duration: 0.6 });
            opp.anim.play('forced_kneel', { restart: true });
            f.notify('COLOSSO...', true);
            world.cameraRig.playShots([overShoulder(opp, f, { dur: 1.0, back: 1.6, side: 0.9, height: 1.5, fov: 44 })]); // pelo ombro da presa: o saco e o cutelo erguido
          }
          if (step === 1 && ct >= 1.15) { step = 2; chop(parts[1]); }
          if (step === 2 && ct >= 1.55) {
            step = 3;
            chop(parts[2]);
            world.cameraRig.playShots([lowAngle(f, { dur: 1.4, dist: 3.0, side: 1.6, fov: 46 })]);
          }
          // 3) a cabeça no chão — o que o Colosso fez com ele
          if (step === 3 && ct >= 1.95) {
            step = 4;
            f.anim.play('hammer_ground', { restart: true, duration: 0.6 });
            opp.anim.play('downed', { restart: true });
          }
          if (step === 4 && ct >= 2.25) {
            step = 5;
            hit(parts[3], { sound: 'heavyPunch', scale: 2.4 });
            const g = new THREE.Vector3(opp.pos.x, 0.1, opp.pos.z);
            world.fx.ring(g, { color: BLOOD, radius: 3.4, life: 0.6 });
            world.fx.burst(g.clone().setY(0.4), { count: 60, color: BLOOD, speed: 6, up: 2, life: 0.7, size: 0.2, gravity: 10 });
            world.fx.burst(g.clone().setY(0.3), { count: 20, color: 0x3a3028, kind: 'smoke', speed: 2.5, life: 1, size: 0.9, grow: 1 });
            world.audio.play('explosion', { volume: 0.6, pitch: 0.6 });
            world.cameraRig.shake(0.9, 0.45);
            world.screenFlash && world.screenFlash('#5a0008', 0.12);
          }
          if (ct >= (sp.length ?? 3.2)) {
            end();
            world.endCinematic();
            if (opp.state !== 'ko') opp.react({ dir: forwardFromYaw(yawTo(f.pos, opp.pos)), knockback: 1.2, hitstun: COMBAT.launchHitstun, launch: true, lowLaunch: true }); // fica no chão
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
