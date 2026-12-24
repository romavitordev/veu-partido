import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit, npcDamage } from './damage.js';
import { inBounds, findSpotBehind } from './positioning.js';
import { lancaKelvin, shuriken } from '../models/florestaProps.js';

// MARIANA (Equipe Kelvin) e o TRIO MAIS NOVO de O Segredo na Floresta (v7.17.0). Cânone: as armas (wiki › Arsenal), o ofício e
// o passado de cada um. A mecânica e os números são PROPOSTA:
//  - LANÇA CRAVADA (Mariana): arremessa a lança, que fica fincada no chão; sem ela a luta é na FACA (mais rápida e curta) até
//    passar por cima da lança, ou correr até ela apertando o mesmo comando (`recast`);
//  - SHURIKENS (Arthur): ficam presas no alvo; o MARTELO enterra todas de uma vez;
//  - SALTO MORTAL (Joui): passa por cima do adversário e cai nas costas dele;
//  - FUNDA (Cesar): pedra; com cristal vermelho no bolso (a passiva `cristais`: um a cada dois cortes), pega fogo.
const STEEL = 0xc4c8d0;
const CRYSTAL = 0xff3a3a;
const DOWN = new THREE.Vector3(0, -1, 0);

const seq = (tl, cancel) => ({ update: (dt) => tl.update(dt), cancel: cancel || (() => {}) });
const floorY = (world, f, x, z) => (world.arena && world.arena.terrain ? world.arena.terrain.groundAt(x, z, f.pos.y + 0.6) : f.groundY || 0);
const label = (f, id, text) => { if ((f.abilityLabel || {})[id] !== text) f.abilityLabel = { ...(f.abilityLabel || {}), [id]: text }; };
const solid = (world, p) => !inBounds(world.arena, p.x, p.z, 0.3) || !!(world.arena.blocksPoint && world.arena.blocksPoint(p, 0.15));

// uma arma atirada em linha reta: acerta o adversário ou um bicho, ou para na parede/no chão → stop(ponto, acertou)
function flyWeapon(world, f, mesh, from, dir, { speed, range, radius, spin = 0, hit, stop }) {
  mesh.position.copy(from);
  world.scene.add(mesh);
  let gone = 0;
  let done = false;
  const finish = (ok) => { done = true; stop(mesh.position.clone(), ok); return true; };
  world.addTicker({
    update(dt) {
      if (done) return true;
      const step = speed * dt;
      gone += step;
      mesh.position.addScaledVector(dir, step);
      if (spin) mesh.rotateZ(spin * dt);
      const opp = f.opponent;
      if (opp && opp.state !== 'ko' && opp.visible && distXZ(opp.pos, mesh.position) < radius + opp.radius && mesh.position.y > opp.pos.y - 0.2 && mesh.position.y < opp.pos.y + 2.1) {
        if (!opp.isInvulnerable()) { hit(opp); return finish(true); }
      }
      for (const n of world.npcs || []) {
        if (!n.alive || n.owner === f || !n.hitTest(mesh.position, radius)) continue;
        hit(null, n);
        return finish(true);
      }
      if (gone >= range || solid(world, mesh.position) || mesh.position.y < floorY(world, f, mesh.position.x, mesh.position.z) + 0.05) return finish(false);
      return false;
    },
    dispose() { if (!done) { done = true; mesh.removeFromParent(); } },
  });
}

const aimFrom = (f, hand = 'handR') => {
  const from = f.rig.sockets[hand].getWorldPosition(new THREE.Vector3());
  from.y = Math.max(from.y, f.pos.y + 1.2);
  const opp = f.opponent;
  const to = opp && opp.state !== 'ko' ? opp.chestPos() : from.clone().addScaledVector(forwardFromYaw(f.yaw), 8);
  return { from, dir: to.sub(from).normalize() };
};

// ---------------------------------------------------------------- MARIANA
function plant(world, f, a, at) {
  let x = at.x, z = at.z;
  const F = forwardFromYaw(f.yaw);
  for (let i = 0; i < 12 && solid(world, new THREE.Vector3(x, f.pos.y + 0.6, z)); i++) { x -= F.x * 0.5; z -= F.z * 0.5; } // fincada na parede: cai no chão livre
  const y = floorY(world, f, x, z);
  const mesh = lancaKelvin();
  mesh.quaternion.setFromUnitVectors(DOWN, new THREE.Vector3(F.x * 0.32, -0.95, F.z * 0.32).normalize());
  mesh.position.set(x - F.x * 0.45, y + 1.4, z - F.z * 0.45);
  world.scene.add(mesh);
  const st = { x, y, z };
  f.lancaCaida = st;
  label(f, a.id, 'BUSCAR A LANÇA');
  world.fx.play('FX_DUST', new THREE.Vector3(x, y, z), { scale: 0.6 });
  let t = 0;
  let pulse = 0;
  const busy = () => ['ranged', 'ability', 'special', 'attack'].includes(f.state);
  f.addBuff({
    type: 'semLanca', name: 'DE FACA', time: a.life, duration: a.life, meleeSet: f.def.faca, idleAnim: 'idle_knife', atkSpeed: 1.08, speedMult: 1.06, color: STEEL,
    onTick(dt) {
      t += dt;
      pulse -= dt;
      if (pulse <= 0) { pulse = 0.9; world.fx.ring(new THREE.Vector3(x, y + 0.06, z), { color: 0x9fc0a8, radius: 0.75, life: 0.7, inner: 0.85 }); }
      // o tiro devolve a lança à mão quando acaba (hideProp): aqui ela continua no chão
      const gun = f.state === 'ranged';
      if (f.rig.props.spear.visible && !gun) f.rig.showProp('spear', false);
      if (f.rig.props.spearBack.visible) f.rig.showProp('spearBack', false);
      if (f.rig.props.knife.visible === gun) f.rig.showProp('knife', !gun);
      if (busy()) this.time = Math.max(this.time, 0.1); // a troca de arma espera o golpe acabar
      else if (t > 0.5 && f.onGround && distXZ(f.pos, st) < 1.2) this.time = 0;
    },
    onEnd() {
      mesh.removeFromParent();
      f.lancaCaida = null;
      f.rig.showProp('knife', false);
      f.rig.showProp('spear', true);
      label(f, a.id, null);
      if (f.state !== 'ko') world.audio.play('ready', { volume: 0.6, pitch: 0.8 });
    },
  });
}

// corre até a lança; quem estiver no caminho leva o encontrão da haste
function fetchSpear(f, a, world) {
  const st = f.lancaCaida;
  const buff = f.findBuff('semLanca');
  if (!st || !buff) return null;
  let t = 0;
  let hit = false;
  const max = Math.min(0.75, distXZ(f.pos, st) / 21 + 0.05);
  f.yaw = yawTo(f.pos, st);
  f.anim.play('dash', { restart: true });
  world.audio.play('dash', { volume: 0.7 });
  return {
    update(dt) {
      t += dt;
      const d = distXZ(f.pos, st);
      const F = forwardFromYaw(yawTo(f.pos, st));
      const opp = f.opponent;
      if (!hit && opp && opp.state !== 'ko' && distXZ(f.pos, opp.pos) < 1.5) {
        hit = true;
        applyHit(world, f, opp, { damage: a.fetchDamage, kind: 'ability', knockback: 1.6, hitstun: 0.45, sound: 'heavyPunch', color: STEEL, scale: 1.2, dir: F.clone() });
      }
      if (d > 1 && t < max) { f.vel.x = F.x * 21; f.vel.z = F.z * 21; return false; }
      f.vel.x = 0;
      f.vel.z = 0;
      buff.time = 0.01;
      if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
      return true;
    },
    cancel() { f.vel.x = 0; f.vel.z = 0; },
  };
}

// ---------------------------------------------------------------- ARTHUR
const stuckOn = (v) => (v && v.findBuff && v.findBuff('shurikens')) || null;
function stick(world, f, victim, a) {
  const old = stuckOn(victim);
  const n = Math.min(a.max, (old ? old.n : 0) + 1);
  if (old) { old.n = n; old.time = a.stuck; old.name = `SHURIKENS ${n}`; return; }
  victim.addBuff({ type: 'shurikens', name: `SHURIKENS ${n}`, n, time: a.stuck, duration: a.stuck, color: STEEL });
}

export const FLORESTA_TYPES = {
  // △ + □ da Mariana: arremessa; de novo (mesmo recarregando): corre até ela
  lancaCravada: {
    recast: fetchSpear,
    start(f, a, world) {
      if (f.findBuff('semLanca')) return fetchSpear(f, a, world);
      const opp = f.opponent;
      if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
      f.vel.set(0, 0, 0);
      f.anim.play('spear_throw', { restart: true, duration: a.windup + a.recovery });
      const tl = new Timeline();
      tl.add(a.windup, () => {
        const { from, dir } = aimFrom(f);
        f.rig.showProp('spear', false);
        f.rig.showProp('knife', true);
        const mesh = lancaKelvin();
        mesh.quaternion.setFromUnitVectors(DOWN, dir);
        world.audio.play('knifeThrow', { volume: 1, pitch: 0.7 });
        // a ponta vai 1,7 m à frente da mão
        flyWeapon(world, f, mesh, from.addScaledVector(dir, 0.3), dir, {
          speed: a.speed, range: a.range, radius: 0.45,
          hit(v, npc) {
            if (npc) { npc.hitBy(f, npcDamage(f, a.damage, 'ability', a.id), { kind: 'ability' }); return; }
            const dealt = applyHit(world, f, v, { damage: a.damage, kind: 'ability', knockback: a.knockback, hitstun: 0.7, guardCrush: a.guardCrush, sound: 'bladeHit', color: STEEL, scale: 1.7, dir: dir.clone().setY(0).normalize() });
            if (typeof dealt === 'number' && dealt > 0 && v.state !== 'ko') v.applyBleed(a.bleed, f);
          },
          stop(p) { mesh.removeFromParent(); if (f.state !== 'ko') plant(world, f, a, p); },
        });
      });
      tl.end(a.windup + a.recovery);
      return seq(tl);
    },
  },

  // △ + □ do Arthur: três shurikens; cada uma que acerta fica presa
  shurikenVolley: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      const total = a.windup + a.count * a.interval + a.recovery;
      f.rig.showProp('shuriken', true);
      const hide = () => f.rig.showProp('shuriken', false);
      for (let i = 0; i < a.count; i++) {
        tl.add(i ? a.windup + i * a.interval - 0.1 : 0, () => {
          const opp = f.opponent;
          if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
          f.anim.play(i % 2 ? 'slash_h_back' : 'throw_r', { restart: true, duration: i ? 0.22 : a.windup + 0.12 });
        });
        tl.add(a.windup + i * a.interval, () => {
          const { from, dir } = aimFrom(f);
          const mesh = shuriken(0.1);
          mesh.rotation.x = Math.PI / 2;
          world.audio.play('knifeThrow', { volume: 0.7, pitch: 1.25 + i * 0.08 });
          flyWeapon(world, f, mesh, from, dir, {
            speed: a.speed, range: a.range, radius: 0.32, spin: 30,
            hit(v, npc) {
              if (npc) { npc.hitBy(f, npcDamage(f, a.damage, 'ability', a.id), { kind: 'ability' }); return; }
              const dealt = applyHit(world, f, v, { damage: a.damage, kind: 'ability', knockback: 0.4, hitstun: 0.3, sound: 'bladeHit', color: STEEL, scale: 0.8, dir: dir.clone().setY(0).normalize() });
              if (typeof dealt === 'number' && dealt > 0 && v.state !== 'ko') stick(world, f, v, a);
            },
            stop() { mesh.removeFromParent(); },
          });
        });
      }
      tl.add(total - a.recovery, hide);
      tl.end(total);
      return seq(tl, hide);
    },
  },

  // △ + □ do Cesar: pedra, ou cristal vermelho se tiver no bolso
  slingShot: {
    start(f, a, world) {
      const tl = new Timeline();
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
      const red = (f.cristais || 0) > 0;
      const stone = f.rig.props.funda && f.rig.props.funda.userData.pedra;
      if (stone) stone.material.color.setHex(red ? CRYSTAL : 0x8f8a82);
      f.anim.play('bow_aim', { restart: true, duration: a.windup });
      world.audio.play('carga', { volume: 0.35, pitch: 1.5 });
      tl.add(a.windup, () => {
        const { from, dir } = aimFrom(f, 'handL');
        f.anim.play('bow_shot', { restart: true, duration: a.recovery });
        world.audio.play('knifeThrow', { volume: 0.8, pitch: 1.5 });
        if (red) { f.cristais--; label(f, a.id, f.cristais ? `CRISTAL (${f.cristais})` : null); }
        world.projectiles.spawn(f, red ? { ...a.projectile, ...a.crystal } : a.projectile, from, dir);
      });
      tl.end(a.windup + a.recovery);
      return seq(tl);
    },
  },

  // △ + ○ do Joui: mortal por cima, com o calcanhar no ombro de quem estava embaixo
  saltoMortal: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('LONGE DEMAIS'); return null; }
      const from = f.pos.clone();
      const s = findSpotBehind(world.arena, { x: opp.pos.x, z: opp.pos.z, yaw: yawTo(f.pos, opp.pos) + Math.PI }, { distance: a.behind, radius: f.radius || 0.5 });
      if (!s) { f.notify('SEM ESPAÇO'); return null; }
      const to = new THREE.Vector3(s.x, from.y, s.z);
      let t = 0;
      let hit = false;
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('air_kick', { restart: true, duration: a.time });
      world.audio.play('jump', { volume: 0.9 });
      world.fx.play('FX_DUST', from, { scale: 0.6 });
      const H = 0.95; // gira em volta da cintura, não dos pés
      const flip = (q) => { const b = f.rig.body; if (b) { b.rotation.x = q; b.position.y = H - H * Math.cos(q); b.position.z = -H * Math.sin(q); } };
      const upright = () => flip(0);
      return {
        update(dt) {
          t += dt;
          const u = Math.min(1, t / a.time);
          if (u < 1) {
            f.invuln = Math.max(f.invuln, 0.05);
            f.onGround = false;
            f.vel.set(0, 0, 0);
            f.pos.set(from.x + (to.x - from.x) * u, from.y + Math.sin(u * Math.PI) * a.height, from.z + (to.z - from.z) * u);
            flip(u * Math.PI * 2);
            if (!hit && u >= 0.5) {
              hit = true;
              if (opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) < 2) applyHit(world, f, opp, { damage: a.damage, kind: 'ability', knockback: 0, hitstun: a.hitstun, sound: 'kick', color: a.color, scale: 1.3 });
            }
            return false;
          }
          upright();
          f.pos.copy(to);
          f.onGround = true;
          f.vel.set(0, 0, 0);
          if (opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos);
          world.fx.play('FX_DUST', to, { scale: 0.7 });
          return true;
        },
        cancel: upright,
      };
    },
  },
};

// △ + ○ do Arthur: o golpe pesado do jogo (heavyBlow); cada shuriken presa entra mais fundo. Recebe a tabela para não
// importar em círculo
export const marteloFloresta = (types) => ({
  start(f, a, world) {
    const b = stuckOn(f.opponent);
    const n = b ? b.n : 0;
    const s = types.heavyBlow.start(f, n ? { ...a, damage: Math.round(a.damage * (1 + a.perShuriken * n)), bleed: a.bleed } : { ...a, bleed: undefined }, world);
    if (b) world.addTicker({ t: 0, update(dt) { this.t += dt; if (this.t < a.impact + 0.05) return false; if (f.opponent.state !== 'attack') b.time = Math.min(b.time, 0.01); return true; } });
    if (n) f.notify(`MARTELA AS ${n}!`, true);
    return s;
  },
});

export const FLORESTA_CPU = new Set(['lancaCravada', 'shurikenVolley', 'marteloFloresta', 'slingShot', 'saltoMortal']);
export function florestaCpuPrior(a, f, { distance, threat }) {
  const opp = f.opponent;
  if (a.type === 'lancaCravada') {
    if (f.lancaCaida) return distXZ(f.pos, f.lancaCaida) > 2.5 && (threat || distance > 4) ? 1.4 : 0.25;
    return distance > 3.5 && distance < a.range - 1 ? 1.1 : 0;
  }
  if (a.type === 'shurikenVolley') { const b = stuckOn(opp); return distance < 2.2 || distance > a.range ? 0 : b && b.n >= a.max ? 0.2 : 1.2; }
  if (a.type === 'marteloFloresta') { const b = stuckOn(opp); return distance > a.range + 1.4 ? 0 : 0.7 + (b ? b.n * 0.6 : 0); }
  if (a.type === 'slingShot') return distance < 2 ? 0 : (f.cristais || 0) > 0 ? 1.7 : 0.8;
  if (a.type === 'saltoMortal') return distance > a.range ? 0 : threat || opp.state === 'block' ? 1.8 : 0.7;
  return 0;
}
