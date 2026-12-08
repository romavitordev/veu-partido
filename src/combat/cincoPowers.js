import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff, turnTowards, DEG } from '../core/util.js';
import { applyHit } from './damage.js';
import { isHealer, nearbyAlly } from './healers.js';

// OS CINCO — reformulação dos kits da Dara, do Chico e do Morato (v6.5.0, docs/reanalise-kits-defasados.md, prioridade
// média). Feitos juntos para a equipe continuar coerente. Tudo aqui é PROPOSTA de jogo em cima do cânone de cada um:
//  - DARA, Paramédico (cânone: "cura 2d10 de um aliado"): além de remendar, deixa o paciente (ela ou o amigo no coop)
//    PROTEGIDO — o golpe que o derrubaria o deixa com 1 de vida, uma vez por round;
//  - CHICO, Pulso do Scanner: vira uma MINA (até 2) que solta o pulso de Energia quando alguém pisa perto; Scanner de
//    Energia: lê o adversário — mostra as habilidades prontas dele e marca o PONTO FRACO (o próximo golpe do Chico é
//    crítico e atordoa);
//  - MORATO, Supressão: a metralhadora segurada (como o lança-chamas do Tristan) — os tiros prendem quem está na mira,
//    mas o cano esquenta e trava.

const ENERGY = 0x4ae0ff;
let TYPES = null; // ABILITY_TYPES (ligado por abilities.js: o Paramédico usa o healOverTime de sempre)
export function linkCinco(types) { TYPES = types; }

const foeOf = (world, f) => (world.opponentOf ? world.opponentOf(f) : f.opponent);

// ------------------------------------------------------------------ DARA
// Fighter.takeDamage: o golpe que mataria deixa com 1 de vida (o buff dura poucos segundos; uma vez por round)
export function deathGuardSave(f) {
  const dg = f.findBuff && f.findBuff('deathGuard');
  if (!dg || f.health > 0 || f.sacrificeWin) return false;
  dg.done = true;
  f.deathGuardUsed = true;
  f.health = 1;
  f.invuln = Math.max(f.invuln, 0.8);
  f.notify(dg.saveLabel || 'AINDA NÃO!', true);
  f.world.fx.burst(f.chestPos(), { count: 30, color: dg.color ?? 0x5ae0d0, speed: 3, up: 1.2, life: 0.7, size: 0.18 });
  f.world.fx.ring(f.chestPos(), { color: dg.color ?? 0x5ae0d0, radius: 1.6, life: 0.4 });
  f.world.audio.play('perfectBlock', { volume: 0.8, pitch: 1.3 });
  return true;
}

function armGuard(world, who, a) {
  if (!a.guard || who.deathGuardUsed || who.findBuff('deathGuard')) return false;
  who.addBuff({ type: 'deathGuard', name: a.guardLabel || 'PROTEGIDO', time: a.guard, duration: a.guard, color: a.color, saveLabel: a.saveLabel });
  return true;
}

// ------------------------------------------------------------------ CHICO
const mines = (world, owner) => (world.scannerMines || []).filter((m) => m.owner === owner && !m.dead);

function mineMesh(color) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x2a2e34, roughness: 0.5, metalness: 0.6 }));
  base.position.y = 0.04;
  g.add(base);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.3 }));
  ant.position.set(0.12, 0.22, 0);
  g.add(ant);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color }));
  led.position.set(0.12, 0.39, 0);
  g.add(led);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 20), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.09;
  g.add(ring);
  g.userData.led = led;
  g.userData.ring = ring;
  return g;
}

function placeMine(world, f, pos, a) {
  if (!world.scannerMines) world.scannerMines = [];
  const mine = mines(world, f);
  if (mine.length >= (a.max ?? 2)) mine[0].dead = true; // a mais velha desliga
  const mesh = mineMesh(a.color);
  mesh.position.set(pos.x, Math.max(0, pos.y || 0), pos.z);
  world.scene.add(mesh);
  const M = { owner: f, pos: mesh.position.clone(), mesh, t: 0, dead: false };
  world.scannerMines.push(M);
  world.addTicker({
    update(dt) {
      if (M.dead) return true;
      M.t += dt;
      const armed = M.t >= (a.armTime ?? 0.6);
      mesh.userData.led.visible = !armed || Math.sin(M.t * 9) > 0;
      mesh.userData.ring.scale.setScalar(armed ? 1 + ((M.t * 1.5) % 1) * 2.5 : 1);
      mesh.userData.ring.material.opacity = armed ? 0.8 * (1 - ((M.t * 1.5) % 1)) : 0.3;
      if (M.t > (a.life ?? 20)) { M.dead = true; return true; }
      const foe = foeOf(world, f);
      if (armed && foe && foe.state !== 'ko' && !foe.isInvulnerable() && foe.pos.y - M.pos.y < 1.2
        && Math.hypot(foe.pos.x - M.pos.x, foe.pos.z - M.pos.z) <= (a.trigger ?? 1.2) + foe.radius) {
        M.dead = true;
        // o pulso de Energia: o anel abre pelo chão e empurra
        const c = new THREE.Vector3(M.pos.x, M.pos.y + 0.1, M.pos.z);
        world.fx.ring(c, { color: a.color, radius: a.blast ?? 2.2, life: 0.35 });
        world.fx.burst(c, { count: 24, color: a.color, speed: 4, up: 1, life: 0.4, size: 0.14 });
        world.audio.play('shockwave', { volume: 0.7 });
        if (Math.hypot(foe.pos.x - M.pos.x, foe.pos.z - M.pos.z) <= (a.blast ?? 2.2) + foe.radius) {
          const dir = new THREE.Vector3(foe.pos.x - M.pos.x, 0, foe.pos.z - M.pos.z).normalize();
          const res = applyHit(world, f, foe, { damage: a.damage, kind: 'ability', element: a.element, knockback: a.knockback ?? 2, hitstun: a.hitstun ?? 0.5, color: a.color, sound: 'impact', dir, pos: c });
          if (typeof res === 'number' && res > 0 && a.stun) foe.stun(a.stun, 'stagger');
        }
        return true;
      }
      return false;
    },
    dispose() {
      M.dead = true;
      world.scene.remove(mesh);
      mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      const i = world.scannerMines.indexOf(M);
      if (i >= 0) world.scannerMines.splice(i, 1);
    },
  });
}

// damage.js: o PONTO FRACO marcado pelo Scanner — o próximo golpe do Chico nele é crítico e atordoa
export function weakPointMult(world, attacker, victim, o) {
  const wp = victim.findBuff && victim.findBuff('weakPoint');
  if (!wp || wp.by !== attacker || wp.used || o.kind === 'status' || o.kind === 'burn') return 1;
  if (wp.sniperOnly && !o.sniper) return 1; // Perita (Kemi): só o tiro da sniper gasta a marca
  wp.used = true;
  wp.done = true;
  attacker.notify('PONTO FRACO!', true);
  world.fx.flash(victim.chestPos(), { color: wp.color ?? ENERGY, size: 1.6, life: 0.15 });
  world.after(0.02, () => { if (victim.state !== 'ko') victim.stun(wp.stun ?? 0.5, 'stagger'); });
  return wp.mult ?? 1.6;
}

export const CINCO_TYPES = {
  // DARA — Paramédico: remenda (healOverTime de sempre, que no coop cura o amigo perto) e protege o paciente
  paramedic: {
    start(f, a, world) {
      // no coop, perto do amigo, o paciente é ele (o healOverTime já cura o amigo nesse caso)
      const ally = isHealer(f.def) ? nearbyAlly(world, f) : null;
      const heal = TYPES && TYPES.healOverTime;
      let seq = heal ? heal.start(f, a, world) : null;
      // a cura pode não sair (vida cheia): a proteção sozinha ainda vale
      const target = ally || f;
      const armed = armGuard(world, target, a);
      if (!seq && !armed) {
        if (target.deathGuardUsed) f.notify('A PROTEÇÃO JÁ FOI USADA NESTE ROUND');
        return null;
      }
      if (armed) f.notify(a.guardShout || 'NINGUÉM CAI HOJE!', true);
      if (!seq) {
        f.vel.set(0, 0, 0);
        f.anim.play('breath', { restart: true, duration: 0.45 });
        world.audio.play('ritual', { volume: 0.5, pitch: 1.4 });
        world.fx.ring(f.chestPos(), { color: a.color, radius: 1.2, life: 0.4 });
        let t = 0;
        seq = { update: (dt) => (t += dt) >= 0.45, cancel() {} };
      }
      return seq;
    },
  },

  // CHICO — a mina do scanner
  scannerMine: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play(a.anim || 'sniper_kneel', { restart: true, duration: 0.5 });
      tl.add(0.3, () => {
        const F = forwardFromYaw(f.yaw);
        const p = new THREE.Vector3(f.pos.x + F.x * 1.1, f.groundY || 0, f.pos.z + F.z * 1.1);
        if (world.arena.blocksPoint && world.arena.blocksPoint(new THREE.Vector3(p.x, p.y + 0.5, p.z), 0.3)) p.set(f.pos.x, f.groundY || 0, f.pos.z);
        placeMine(world, f, p, a);
        world.audio.play('grenadePin', { volume: 0.6, pitch: 1.3 });
        world.fx.burst(new THREE.Vector3(p.x, p.y + 0.2, p.z), { count: 8, color: a.color, speed: 1.2, up: 1, life: 0.35, size: 0.1 });
        f.notify(`MINA ${mines(world, f).length}/${a.max ?? 2}`);
      });
      tl.end(0.5);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  // CHICO — Scanner de Energia: lê o adversário e marca o ponto fraco
  energyScan: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('FORA DO ALCANCE DO SCANNER'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play(a.anim || 'point', { restart: true, duration: 0.55 });
      world.audio.play('carga', { volume: 0.5, pitch: 1.6 });
      tl.add(0.3, () => {
        world.fx.tracer(f.chestPos(), opp.chestPos(), { color: a.color, life: 0.3, width: 0.03 });
        if (opp.state === 'ko' || opp.isInvulnerable()) { f.notify('O SCANNER NÃO PEGOU', true); return; }
        // o que o adversário tem pronto agora (o mostrador do scanner)
        const ready = (opp.def.abilities || []).filter((x) => x && x.id && !(opp.cooldowns[x.id] > 0));
        const names = ready.slice(0, 3).map((x) => x.name.toUpperCase());
        f.notify(names.length ? `PRONTO: ${names.join(' · ')}` : 'NADA PRONTO — ATACA!', true);
        for (const b of opp.buffs) if (b.type === 'weakPoint' && b.by === f) b.done = true;
        opp.addBuff({ type: 'weakPoint', name: 'PONTO FRACO (CHICO)', time: a.duration, duration: a.duration, by: f, mult: a.critMult, stun: a.critStun, color: a.color, debuff: true, takenMult: a.takenMult });
        opp.notify('PONTO FRACO ACHADO', true);
        world.fx.ring(opp.chestPos(), { color: a.color, radius: 0.7, life: 0.5, vertical: true, yaw: yawTo(opp.pos, f.pos) });
      });
      tl.end(0.55);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  // MORATO — Supressão: a metralhadora segurada; o cano esquenta
  suppressFire: {
    start(f, a, world) {
      f.vel.set(0, 0, 0);
      const opp0 = foeOf(world, f);
      if (opp0 && opp0.state !== 'ko') f.yaw = yawTo(f.pos, opp0.pos);
      if (a.showProp) f.rig.showProp(a.showProp, true);
      if (a.hideProp) f.rig.showProp(a.hideProp, false);
      const props = () => { if (a.showProp) f.rig.showProp(a.showProp, false); if (a.hideProp) f.rig.showProp(a.hideProp, true); };
      const cpu = f.input ? !!f.input.cpu : f.cpuEdge !== undefined;
      const maxFire = cpu ? a.cpuHold ?? 1.4 : a.maxHeat;
      let stopAt = a.windup + maxFire;
      let total = stopAt + a.recovery;
      f.anim.play(a.anim || 'shoot_rifle', { restart: true, duration: total });
      f.holdChannel = true;
      let t = 0;
      let tick = 0;
      let streak = 0;
      let pinned = false;
      let overheated = false;
      const finish = () => {
        f.holdChannel = false;
        props();
        // a recarga acompanha o quanto o cano esquentou; superaquecido, trava de vez
        const fired = Math.max(0, Math.min(stopAt, t) - a.windup);
        f.cooldowns[a.id] = overheated ? a.overheatCooldown : Math.max(a.minCooldown ?? 2, a.cooldown * (fired / a.maxHeat));
      };
      return {
        update(dt) {
          t += dt;
          f.vel.x = 0;
          f.vel.z = 0;
          const opp = foeOf(world, f);
          if (opp && opp.state !== 'ko') f.yaw = turnTowards(f.yaw, yawTo(f.pos, opp.pos), dt * (a.turn ?? 2.6));
          const held = !cpu && f.input && f.input.held && (f.input.held.block || f.input.held.carga);
          if (!cpu && f.holdChannel && t >= a.windup + (a.minHold ?? 0.3) && t < stopAt && !held) { stopAt = t; total = stopAt + a.recovery; }
          if (!cpu && !overheated && t >= a.windup + a.maxHeat && stopAt >= a.windup + a.maxHeat) {
            overheated = true;
            f.notify('SUPERAQUECEU!', true);
            world.fx.burst(f.rig.sockets.handR.getWorldPosition(new THREE.Vector3()), { count: 14, color: 0x5a5a5a, kind: 'smoke', speed: 1, up: 1.5, life: 0.8, size: 0.4 });
            world.audio.play('smoke', { volume: 0.6, pitch: 1.4 });
          }
          if (t >= stopAt) f.holdChannel = false;
          const firing = t >= a.windup && t < stopAt;
          if (firing) {
            tick -= dt;
            if (tick <= 0) {
              tick = a.tick;
              const from = f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
              from.y = Math.max(from.y, 1.2);
              const F = forwardFromYaw(f.yaw);
              const inCone = opp && opp.state !== 'ko' && distXZ(f.pos, opp.pos) <= a.range && Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) <= (a.arc * DEG) / 2;
              const end = inCone ? opp.chestPos() : from.clone().addScaledVector(F, a.range);
              end.x += (Math.random() - 0.5) * 0.4;
              end.y += (Math.random() - 0.5) * 0.3;
              world.fx.tracer(from, end, { color: 0xffd27a, life: 0.06, width: 0.03 });
              world.fx.flash(from, { color: 0xffd27a, size: 0.4, life: 0.05 });
              world.audio.play('m4', { volume: 0.35, pitch: 0.9 + Math.random() * 0.2 });
              if (inCone && !opp.isInvulnerable()) {
                const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', reaction: false, knockback: a.push ?? 0.25, hitstun: 0, color: 0xffd27a, sound: 'impact', scale: 0.5, dir: new THREE.Vector3(F.x, 0, F.z) });
                if (typeof res === 'number' && res > 0) {
                  streak++;
                  // preso na mira: anda devagar; a rajada inteira na mesma pessoa a prende no lugar
                  let sl = opp.findBuff('suppressed');
                  if (!sl) { sl = { type: 'suppressed', name: 'SUPRIMIDO', speedMult: a.slow, time: 0.35, duration: 0.35, debuff: true }; opp.addBuff(sl); }
                  sl.time = 0.35;
                  if (!pinned && streak >= (a.pinAfter ?? 8)) {
                    pinned = true;
                    opp.stun(a.pin ?? 0.7, 'stagger');
                    opp.notify('PRESO NA MIRA', true);
                    f.notify('NÃO LEVANTA A CABEÇA!', true);
                  }
                } else streak = 0;
              } else streak = 0;
            }
          }
          if (t >= total) { finish(); return true; }
          return false;
        },
        cancel() { finish(); },
      };
    },
  },
};
