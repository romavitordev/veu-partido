import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff, turnTowards, DEG } from '../core/util.js';
import { applyHit } from './damage.js';
import { findFreeSpotNear } from './positioning.js';

// OS PODERES DO SENHOR VERÍSSIMO (v6.5.0 — reformulação do kit; characters/verissimo.js). Cânone de base: ele é o
// estrategista da Ordo Realitas (Inteligência Estratégica: lê o inimigo e dá ordens que rendem um ataque extra aos
// aliados), a trilha Comandante de Campo do RPG (Brecha na Guarda, Estrategista, Oficial Comandante) e a fala
// "…que também sintam medo. Porque nós estaremos em seu caminho". Os NÚMEROS e as mecânicas de jogo são PROPOSTA.
//  - ORDENS (Inteligência Estratégica): cada uso dá a ordem seguinte do ciclo AVANÇAR → SEGURAR → FLANQUEAR. Toda ordem
//    mantém o corte extra do cânone; a HUD mostra a próxima.
//  - BRECHA NA GUARDA: lê a guarda e marca os FLANCOS do adversário por 6 s. Golpe que entra pelo lado ou pelas costas
//    quebra a defesa e dói mais (damage.js lê o estado 'brecha').
//  - EM SEU CAMINHO: finca a espada e espera. Quem avançar até ele (corrida, investida, dash, teleporte para perto)
//    leva o corte primeiro e cai. Golpe parado não aciona: é a APROXIMAÇÃO que ele intercepta.
//  - ESTRATEGISTA: um passo rápido para o flanco do adversário (sem teleporte), já virado para ele.

export const ORDERS = [
  { key: 'avancar', label: 'ORDEM: AVANÇAR!', hud: 'Ordem: Avançar', speedMult: 1.25, atkSpeed: 1.12 },
  { key: 'segurar', label: 'ORDEM: SEGURAR!', hud: 'Ordem: Segurar', takenMult: 0.75, armor: 1 },
  { key: 'flanquear', label: 'ORDEM: FLANQUEAR!', hud: 'Ordem: Flanquear', flankMult: 2 },
];

// o ângulo de onde o atacante vem, visto pela vítima: 0 = de frente, 180 = pelas costas (graus)
export function attackAngle(victim, attacker) {
  return Math.abs(angleDiff(victim.yaw, yawTo(victim.pos, attacker.pos))) / DEG;
}

export function setOrderLabel(f, a) {
  const next = ORDERS[(f.verOrder || 0) % ORDERS.length];
  f.abilityLabel = { ...(f.abilityLabel || {}), [a.id]: next.hud };
}

export const VERISSIMO_TYPES = {
  verOrders: {
    start(f, a, world) {
      const idx = (f.verOrder || 0) % ORDERS.length;
      const O = ORDERS[idx];
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (f.opponent) f.yaw = yawTo(f.pos, f.opponent.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: 0.45 });
      world.audio.play('ready', { volume: 0.6, pitch: 0.8 });
      tl.add(0.22, () => {
        // uma ordem por vez: a nova substitui a anterior
        for (const b of f.buffs) if (b.type === 'verOrder') b.time = 0;
        f.verOrder = idx + 1;
        setOrderLabel(f, a);
        if (O.armor) f.armorHits = (f.armorHits || 0) + O.armor;
        const trail = world.fx.emitter({ rate: 18, follow: () => f.chestPos(), particle: { color: a.color, speed: 0.4, spread: 0.4, life: 0.4, size: 0.14 } });
        f.addBuff({
          type: 'verOrder', order: O.key, name: O.label.replace('!', ''), time: a.duration, duration: a.duration,
          speedMult: O.speedMult, atkSpeed: O.atkSpeed, takenMult: O.takenMult, flankMult: O.flankMult,
          extraHit: a.extraHit, color: a.color,
          onEnd() { trail.stop(); if (O.armor) f.armorHits = Math.max(0, (f.armorHits || 0) - O.armor); },
        });
        f.notify(O.label, true);
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: 1.4, life: 0.45 });
        // na batalha em equipe os agentes ouvem a ordem: as assistências ficam prontas
        if (a.orderAllies && f.assists) {
          let ready = 0;
          for (const as of f.assists) if (as && !as.active && as.cooldown > 0) { as.cooldown = 0; ready++; }
          if (ready) f.notify('AGENTES, AGORA!', true);
        }
      });
      tl.end(0.45);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  guardBreach: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('turn_look', { restart: true, duration: 0.5 });
      world.audio.play('ritual', { volume: 0.45, pitch: 1.5 });
      tl.add(a.windup ?? 0.3, () => {
        if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS', true); return; }
        const old = opp.findBuff('brecha');
        if (old) { old.stop && old.stop(); old.time = 0; }
        // as duas marcas nos flancos acompanham o corpo dele
        const marks = [-1, 1].map((s) => {
          const m = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0.9, depthWrite: false }));
          m.userData.side = s;
          world.scene.add(m);
          return m;
        });
        const R = new THREE.Vector3();
        let ended = false;
        world.addTicker({
          update() {
            if (ended) return true;
            const ch = opp.chestPos();
            const yaw = opp.yaw;
            const t = world.time;
            for (const m of marks) {
              const s = m.userData.side;
              R.set(Math.cos(yaw) * s * 0.42, 0.05 * Math.sin(t * 6 + s), -Math.sin(yaw) * s * 0.42);
              m.position.copy(ch).add(R);
              m.rotation.set(0, yaw + Math.PI / 2, 0);
              m.scale.setScalar(1 + 0.12 * Math.sin(t * 9));
              m.visible = opp.visible;
            }
            return false;
          },
          dispose() { for (const m of marks) { world.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } },
        });
        const stop = () => { ended = true; };
        opp.addBuff({ type: 'brecha', name: a.label || 'BRECHA NA GUARDA', time: a.duration, duration: a.duration, flankTaken: a.flankTaken, minAngle: a.minAngle, by: f, stop, onEnd: stop });
        world.fx.ring(opp.chestPos(), { color: a.color, radius: 0.9, life: 0.5, vertical: true, yaw: f.yaw });
        opp.notify('BRECHA NA GUARDA', true);
      });
      tl.end(0.5);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  interceptStance: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      const [w0, w1] = a.window;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('counter_stance', { restart: true, duration: w1 + a.recovery });
      world.audio.play('blade', { volume: 0.7, pitch: 0.7 });
      let prev = opp ? distXZ(f.pos, opp.pos) : 99;
      let cut = null; // o corte depois de interceptar
      let glow = null;
      tl.add(w0, () => {
        f.notify(a.taunt || 'EM SEU CAMINHO', true);
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.06, f.pos.z), { color: a.color, radius: a.reach, life: 0.5 });
        glow = world.fx.emitter({ rate: 20, follow: () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3()), particle: { color: a.color, speed: 0.3, spread: 0.2, life: 0.35, size: 0.1 } });
      });
      tl.end(w1 + a.recovery);
      const stopGlow = () => { if (glow) { glow.stop(); glow = null; } };
      const intercept = () => {
        stopGlow();
        world.hitstop(0.1);
        world.audio.play('perfectBlock', { volume: 0.8 });
        world.fx.flash(f.chestPos(), { color: a.color, size: 2.6, life: 0.16 });
        f.notify(a.label || 'NÓS ESTAREMOS EM SEU CAMINHO', true);
        f.yaw = yawTo(f.pos, opp.pos);
        f.anim.play(a.cutAnim || 'iai_slash', { restart: true, duration: 0.5 });
        f.invuln = Math.max(f.invuln || 0, 0.25);
        const to = opp.pos.clone().add(forwardFromYaw(yawTo(opp.pos, f.pos)).multiplyScalar(1.2));
        cut = { t: 0, from: f.pos.clone(), to, hit: false };
      };
      return {
        update(dt) {
          if (cut) {
            cut.t += dt;
            const k = Math.min(1, cut.t / 0.12);
            f.pos.x = cut.from.x + (cut.to.x - cut.from.x) * k;
            f.pos.z = cut.from.z + (cut.to.z - cut.from.z) * k;
            f.vel.set(0, 0, 0);
            if (!cut.hit && cut.t >= 0.12) {
              cut.hit = true;
              if (opp.state !== 'ko') {
                const fin = { knockback: 3, launch: true, lowLaunch: true, hitstun: 1.0 };
                applyHit(world, f, opp, { damage: a.damage, kind: 'ability', ability: a.id, element: f.def.element, unblockable: true, ignoreInvuln: true, ...fin, dir: forwardFromYaw(f.yaw), color: a.color, sound: 'slashFinal', scale: 1.5 });
                // quem vinha no dash / teleporte para de vez
                if (opp.dash) opp.dash = null;
              }
              world.fx.slash(new THREE.Vector3(f.pos.x, f.pos.y + 1.15, f.pos.z), f.yaw, { color: a.color, radius: 2, roll: 0.3, arc: 2.6, life: 0.28, width: 0.45 });
            }
            return cut.t >= 0.5;
          }
          const done = tl.update(dt);
          const t = tl.time;
          f.vel.x = 0;
          f.vel.z = 0;
          if (opp && opp.state !== 'ko') {
            const d = distXZ(f.pos, opp.pos);
            if (t < w1) f.yaw = turnTowards(f.yaw, yawTo(f.pos, opp.pos), 0.14);
            // a APROXIMAÇÃO: chegou perto vindo rápido (corrida, investida, dash) ou "pulou" para perto (teleporte)
            const closing = (prev - d) / Math.max(dt, 1e-3);
            if (t >= w0 && t <= w1 && opp.visible && d <= a.reach && (closing >= a.minClosing || prev - d >= 1.5)) {
              prev = d;
              intercept();
              return false;
            }
            prev = d;
          }
          if (done || t > w1) stopGlow();
          return done;
        },
        cancel: stopGlow,
      };
    },
  },

  flankStep: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS'); return null; }
      // para que lado: o flanco mais perto do lado em que ele já está (anda em volta, não atravessa)
      const rel = angleDiff(opp.yaw, yawTo(opp.pos, f.pos));
      const side = rel >= 0 ? 1 : -1;
      const yaw = opp.yaw + side * (a.angle ?? 110) * DEG;
      const goal = opp.pos.clone().add(forwardFromYaw(yaw).multiplyScalar(a.distance ?? 2));
      const free = findFreeSpotNear(world.arena, goal.x, goal.z, { radius: f.radius, others: [{ x: opp.pos.x, z: opp.pos.z, r: 0.7 }] });
      const spot = free ? new THREE.Vector3(free.x, 0, free.z) : goal;
      const from = f.pos.clone();
      const center = opp.pos.clone();
      const r0 = Math.max(0.8, distXZ(from, center));
      const y0 = yawTo(center, from);
      const y1 = yawTo(center, spot);
      const dy = angleDiff(y0, y1);
      const r1 = distXZ(spot, center);
      const dur = a.time ?? 0.28;
      let t = 0;
      f.anim.play(a.anim || 'dash', { restart: true, duration: dur + 0.1 });
      world.audio.play('swing', { volume: 0.5, pitch: 1.2 });
      f.invuln = Math.max(f.invuln || 0, dur * 0.7);
      const tr = world.fx.emitter({ rate: 40, follow: () => f.chestPos(), particle: { color: a.color, speed: 0.2, spread: 0.3, life: 0.25, size: 0.12 } });
      return {
        update(dt) {
          t += dt;
          const k = Math.min(1, t / dur);
          const e = 1 - (1 - k) * (1 - k);
          // arco em volta do adversário
          const yy = y0 + dy * e;
          const r = r0 + (r1 - r0) * e;
          f.pos.x = center.x + Math.sin(yy) * r;
          f.pos.z = center.z + Math.cos(yy) * r;
          f.vel.set(0, 0, 0);
          if (opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
          if (k >= 1) {
            tr.stop();
            if (a.notify !== false) f.notify('ESTRATEGISTA', true);
            return t >= dur + (a.recovery ?? 0.08);
          }
          return false;
        },
        cancel() { tr.stop(); },
      };
    },
  },
};
