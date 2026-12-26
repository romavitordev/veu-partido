import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff } from '../core/util.js';
import { ABILITY_TYPES } from './abilities.js';
import { applyHit, npcDamage } from './damage.js';
import { HoloCopy } from './holo.js';
import { inimigos } from './alvos.js';
import { inkTentacle } from '../fx/inkFx.js';
import { knife, glock17 } from '../models/weapons.js';
import { localRandom } from '../core/localRandom.js';

// ------------------------------------------------------------------ DANTE — OLHOS ABERTOS (Calamidade)
// Os rituais que ele usa na Transformação (wiki "Dante", Calamidade):
//   PARADOXO        "faz um movimento de espiral no ar e uma névoa preta sai de seus dedos, criando uma grande espiral
//                   de mesma cor no chão, embaixo das criaturas [...] que começam a definhar e apodrecer" — uma zona
//                   no chão: quem fica em cima definha (dano por segundo) e fica lento; INVOCAÇÕES inimigas apodrecem
//                   rápido (os Zumbis de Sangue do Diabo morreram assim)
//   ECO ESPIRAL     "cria uma silhueta em tom negro do alvo [...] todos os ataques dados no inimigo são 'replicados'
//   "Eco Dolor"     novamente em forma de vulto" — marca o alvo: cada golpe do Dante nele é REPETIDO pelo vulto logo
//                   depois (uma fração do dano; o eco não ecoa de novo)
const seqFrom = (tl, extra = {}) => ({ update: (dt) => tl.update(dt), ...extra });
const foeOf = (world, owner) => (world.opponentOf ? world.opponentOf(owner) : owner.opponent);
const SMOKE = 0x0c0a0e;

// a espiral preta do Paradoxo (pintada uma vez): braços de névoa enrolando para o centro
let spiralTex = null;
function paradoxTexture() {
  if (spiralTex) return spiralTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  for (let arm = 0; arm < 3; arm++) {
    g.beginPath();
    for (let t = 0; t < 1; t += 0.01) {
      const a = arm * (Math.PI * 2 / 3) + t * Math.PI * 3.2;
      const r = 8 + t * 112;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineWidth = 16;
    g.lineCap = 'round';
    g.stroke();
  }
  const fade = g.createRadialGradient(0, 0, 10, 0, 0, 128);
  fade.addColorStop(0, 'rgba(255,255,255,0.5)');
  fade.addColorStop(0.85, 'rgba(255,255,255,0.18)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.beginPath(); g.arc(0, 0, 128, 0, Math.PI * 2); g.fill();
  spiralTex = new THREE.CanvasTexture(c);
  return spiralTex;
}

// PARADOXO no chão: a espiral gira devagar; quem está em cima definha e fica lento; as invocações inimigas apodrecem
export function addParadoxZone(world, owner, x, z, a) {
  const radius = a.radius ?? 3;
  const life = a.life ?? 5;
  const mat = new THREE.MeshBasicMaterial({ map: paradoxTexture(), color: 0x14101a, transparent: true, opacity: 0, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.05, z);
  mesh.renderOrder = 1;
  world.scene.add(mesh);
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 48), new THREE.MeshBasicMaterial({ color: a.color ?? 0x9a94ae, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(x, 0.055, z);
  world.scene.add(rim);
  let t = 0;
  let acc = 0;
  let npcT = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      const k = t / life;
      const grow = Math.min(1, t / 0.35);
      mesh.scale.setScalar(radius * grow);
      rim.scale.setScalar(radius * grow);
      mesh.rotation.z += dt * 0.8;
      const fade = k > 0.8 ? (1 - k) / 0.2 : 1;
      mat.opacity = 0.92 * fade;
      rim.material.opacity = 0.5 * fade;
      // a névoa preta subindo da espiral
      if (Math.random() < dt * 22 * fade) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius * 0.95;
        world.fx.burst(new THREE.Vector3(x + Math.cos(ang) * r, 0.15, z + Math.sin(ang) * r), { count: 1, color: SMOKE, kind: 'smoke', speed: 0.3, up: 1.1, life: 0.9, size: 0.7, grow: 1 });
      }
      const foe = foeOf(world, owner);
      if (foe && foe.state !== 'ko' && !foe.isInvulnerable() && Math.hypot(foe.pos.x - x, foe.pos.z - z) <= radius + foe.radius * 0.3 && foe.pos.y < 1.2) {
        acc += (a.dps ?? 16) * dt;
        const b = foe.findBuff('paradox');
        if (b) b.time = 0.3;
        else foe.addBuff({ type: 'paradox', name: 'PARADOXO', time: 0.3, duration: 0.3, speedMult: a.slow ?? 0.65 });
        if (acc >= 1) {
          const n = Math.floor(acc);
          acc -= n;
          foe.takeDamage(n);
          if (Math.random() < 0.35) world.fx.burst(foe.chestPos(), { count: 3, color: SMOKE, kind: 'smoke', speed: 0.8, up: 1.2, life: 0.5, size: 0.4 });
          world.onHit && world.onHit(owner, foe, n, { kind: 'decay' });
        }
      }
      npcT += dt;
      if (npcT >= 0.25) {
        npcT = 0;
        const c = new THREE.Vector3(x, 0.5, z);
        for (const n of world.npcs || []) {
          if (!n.alive || n.owner === owner || n.illusion || !n.hitTest || !n.hitTest(c, radius)) continue;
          n.hitBy(owner, npcDamage(owner, Math.round((a.npcDps ?? 60) * 0.25), 'ability', a.id), { kind: 'ability' });
          world.fx.burst(new THREE.Vector3(n.pos.x, n.pos.y + 1, n.pos.z), { count: 4, color: SMOKE, kind: 'smoke', speed: 0.8, up: 1, life: 0.5, size: 0.5 });
        }
      }
      return t >= life;
    },
    dispose() {
      world.scene.remove(mesh);
      world.scene.remove(rim);
      mesh.geometry.dispose();
      mat.dispose();
      rim.geometry.dispose();
      rim.material.dispose();
    },
  });
}

// a faca e a Glock não fazem parte do modelo dele: a peça é criada na mão direita na primeira vez (mesma pegada de
// models/props.js) e só aparece durante o golpe
function handProp(f, name, make, tilt, y) {
  if (!f.rig.props[name]) {
    const m = make();
    m.rotation.x = tilt;
    m.position.y += y;
    f.rig.sockets.handR.add(m);
    f.rig.props[name] = m;
  }
  return (on) => f.rig.showProp(name, on);
}

// O INFERNO que o alvo vê: chamas escuras girando em volta dele, da cabeça aos pés (blending normal: aparece também
// em chão claro). Some sozinho quando `alive()` vira falso.
function infernoVision(world, opp, color, alive) {
  const group = new THREE.Group();
  const geo = new THREE.ConeGeometry(0.065, 0.5, 5);
  const mats = [color, 0x0c0a0e, 0xb83a10].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.72, depthWrite: false }));
  const flames = Array.from({ length: 16 }, (_, i) => {
    const m = new THREE.Mesh(geo, mats[i % 3]);
    group.add(m);
    return { m, ang: (i / 16) * Math.PI * 2, ring: i % 2 };
  });
  world.scene.add(group);
  let t = 0;
  let out = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      if (!alive()) out += dt;
      const k = Math.min(1, t / 0.2) * Math.max(0, 1 - out / 0.25);
      group.position.set(opp.pos.x, opp.pos.y, opp.pos.z);
      for (const q of flames) {
        const a = q.ang + t * (q.ring ? 3.2 : -2.4);
        // anel 0: em volta da cabeça; anel 1: labaredas subindo do chão
        const r = (q.ring ? 0.75 : 0.45) * k;
        q.m.position.set(Math.cos(a) * r, q.ring ? 0.3 + ((t * 0.9 + q.ang) % 1) * 0.8 : (opp.height || 1.8) * 0.92 + Math.sin(t * 7 + q.ang) * 0.1, Math.sin(a) * r);
        const flick = Math.abs(Math.sin(t * 11 + q.ang * 3));
        q.m.scale.set(k, k * (0.6 + flick), k); // labareda: estica e encolhe na altura
        q.m.rotation.z = Math.sin(t * 9 + q.ang * 5) * 0.3;
      }
      if (localRandom() < dt * 30 * k) world.fx.burst(new THREE.Vector3(opp.pos.x, opp.pos.y + 0.2, opp.pos.z), { count: 2, color: 0x1a0406, kind: 'smoke', speed: 0.8, up: 1.6, life: 0.6, size: 0.55 });
      return out >= 0.25;
    },
    dispose() {
      world.scene.remove(group);
      geo.dispose();
      for (const m of mats) m.dispose();
    },
  });
}

// o TERCEIRO OLHO da Leitura Psíquica: um olho desenhado que flutua sobre a cabeça enquanto a leitura vale
function readingEye(world, who, color) {
  const g = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x14101a, transparent: true });
  const pale = new THREE.MeshBasicMaterial({ color, transparent: true });
  const lid = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 24), dark);
  lid.scale.y = 0.55;
  const white = new THREE.Mesh(new THREE.CircleGeometry(0.155, 24), pale);
  white.scale.y = 0.55;
  white.material.side = THREE.DoubleSide;
  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), dark);
  g.add(lid, white, iris);
  g.position.set(who.pos.x, who.pos.y + (who.height || 1.8) + 0.4, who.pos.z);
  world.scene.add(g);
  return {
    g,
    follow() {
      g.position.set(who.pos.x, who.pos.y + (who.height || 1.8) + 0.4, who.pos.z);
      if (world.camera) g.quaternion.copy(world.camera.quaternion);
    },
    remove() {
      world.scene.remove(g);
      for (const m of [lid, white, iris]) m.geometry.dispose();
      dark.dispose();
      pale.dispose();
    },
  };
}

// a RESPOSTA da Leitura: o corpo dele vai até quem atacou (ou até a criatura mais perto, no Outro Lado) e bate
function readingRiposte(f, a, world) {
  const e = f.opponent;
  let target = e && e.state !== 'ko' && e.visible && !e.lurking && !e.standIn ? e : null;
  if (!target) target = inimigos(world).sort((x, y) => distXZ(x.pos, f.pos) - distXZ(y.pos, f.pos))[0];
  if (!target) return;
  f.cancelAction();
  f.setState('ability');
  f.anim.play('dash_punch', { restart: true, duration: a.dashTime + 0.2 });
  world.audio.play('blink', { volume: 0.7 });
  const trail = world.fx.emitter({ rate: 90, follow: () => f.chestPos(), particle: { color: SMOKE, kind: 'smoke', speed: 0.4, spread: 0.3, life: 0.35, size: 0.4 } });
  let t = 0;
  let endAt = a.dashTime + 0.25;
  let hit = false;
  f.seq = {
    update(dt) {
      t += dt;
      f.vel.x = 0;
      f.vel.z = 0;
      if (!hit && t < a.dashTime) {
        f.yaw = yawTo(f.pos, target.pos);
        if (distXZ(f.pos, target.pos) - (target.radius || 0.5) > 0.9) {
          const F = forwardFromYaw(f.yaw, new THREE.Vector3());
          f.vel.x = F.x * a.dashSpeed;
          f.vel.z = F.z * a.dashSpeed;
        } else {
          hit = true;
          endAt = t + 0.25;
          trail.stop();
          if (target === e) applyHit(world, f, e, { damage: a.damage, kind: 'ability', element: 'morte', knockback: 7, hitstun: 0.8, launch: true, lowLaunch: true, unblockable: true, sound: 'drain', color: 0x8a8494, scale: 1.4, dir: forwardFromYaw(f.yaw) });
          else target.hitBy(f, npcDamage(f, a.damage, 'ability', a.id), { kind: 'ability' });
        }
      }
      if (t >= endAt || (!hit && t >= a.dashTime)) { trail.stop(); return true; }
      return false;
    },
    cancel: () => trail.stop(),
  };
}

const DANTE_TYPES = {
  // MERGULHO MENTAL "Inferno": preparo → avanço (janela de esquiva) → dedos na testa → os dois parados em transe → cai
  mindDive: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      const dashTime = a.distance / a.speed;
      f.anim.play('dash_punch', { restart: true, duration: a.windup + dashTime + 0.1 });
      world.audio.play('ritual', { volume: 0.6, pitch: 0.55 });
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      const smoke = world.fx.emitter({ rate: 70, follow: hand, particle: { color: SMOKE, kind: 'smoke', speed: 0.4, spread: 0.2, life: 0.35, size: 0.25 } });
      let t = 0;
      let phase = 'go';
      let end = 0;
      const stop = () => { smoke.stop(); if (phase === 'trance') phase = 'broken'; };
      const miss = () => {
        phase = 'miss';
        end = t + a.whiff;
        smoke.stop();
        f.anim.play('idle', { restart: true, blend: 0.15 });
        f.notify('ERROU', true);
      };
      const enter = () => {
        const res = applyHit(world, f, opp, { damage: a.touch, kind: 'ability', element: a.element, knockback: 0, hitstun: 0.3, unblockable: true, reaction: false, sound: 'drain', color: a.color, scale: 0.9 });
        if (typeof res !== 'number' || res <= 0 || opp.state === 'ko') return miss();
        phase = 'trance';
        end = t + a.trance;
        smoke.stop();
        opp.cancelAction();
        opp.stun(a.trance + 0.1, 'stagger');
        if (opp.drainEnergy) opp.drainEnergy(a.drain);
        const away = new THREE.Vector3().subVectors(f.pos, opp.pos).setY(0).normalize();
        f.pos.x = opp.pos.x + away.x * (opp.radius + 0.55);
        f.pos.z = opp.pos.z + away.z * (opp.radius + 0.55);
        f.anim.play('point', { restart: true, duration: a.trance + 0.2 });
        world.audio.play('fearGaze', { volume: 0.9, pitch: 0.5 });
        opp.notify(a.name.toUpperCase(), true);
        infernoVision(world, opp, a.color, () => phase === 'trance' && opp.state !== 'ko');
        // mãos do inferno saindo do chão e puxando o alvo
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + 0.4;
          const from = new THREE.Vector3(opp.pos.x + Math.sin(ang) * 1.1, 0.02, opp.pos.z + Math.cos(ang) * 1.1);
          inkTentacle(world, from, () => new THREE.Vector3(opp.pos.x, opp.pos.y + 0.4 + i * 0.25, opp.pos.z), { grow: 0.25, hold: a.trance - 0.35, retract: 0.2, coil: true, radius: 0.07, arc: 0.5, color: a.color, emissive: 0x200204 });
        }
      };
      const seq = {
        update(dt) {
          t += dt;
          f.vel.x = 0;
          f.vel.z = 0;
          if (phase === 'go') {
            if (t < a.windup) { f.yaw = yawTo(f.pos, opp.pos); return false; }
            const close = distXZ(f.pos, opp.pos) - opp.radius <= a.reach && Math.abs(opp.pos.y - f.pos.y) < 1.2
              && Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) < 1.1;
            if (close && !opp.isInvulnerable()) enter();
            else if (close || t >= a.windup + dashTime) miss(); // esquivou na hora: os dedos passam no vazio
            else {
              const F = forwardFromYaw(f.yaw, new THREE.Vector3());
              f.vel.x = F.x * a.speed;
              f.vel.z = F.z * a.speed;
            }
            return false;
          }
          if (phase === 'trance' && (t >= end || opp.state === 'ko')) {
            phase = 'done';
            end = t + 0.3;
            if (opp.state !== 'ko') {
              world.fx.burst(opp.chestPos(), { count: 26, color: a.color, kind: 'smoke', speed: 3, up: 1, life: 0.6, size: 0.6 });
              world.cameraRig.shake(0.25, 0.25);
              applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 3, launch: true, lowLaunch: true, hitstun: 1.0, unblockable: true, ignoreInvuln: true, sound: 'heavyPunch', color: a.color, scale: 1.4, dir: forwardFromYaw(f.yaw) });
            }
          }
          return phase !== 'trance' && t >= end;
        },
        cancel: stop,
      };
      return seq;
    },
  },

  // LEITURA PSÍQUICA: a janela é o desvio que já existe no jogo (damage.js, victim.calmEvade); quando ele gasta, sai a
  // resposta. Ele fica livre para andar e bater enquanto lê.
  psychicRead: {
    start(f, a, world) {
      if (f.findBuff('leitura')) { f.notify('LEITURA PSÍQUICA'); return null; }
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('concentrate', { restart: true, duration: a.cast + 0.15 });
      world.audio.play('fearGaze', { volume: 0.5, pitch: 1.3 });
      tl.add(a.cast, () => {
        const token = (f.calmEvade = { until: world.time + a.window, label: 'LEITURA PSÍQUICA' });
        const buff = { type: 'leitura', name: 'LEITURA PSÍQUICA', time: a.window, duration: a.window };
        f.addBuff(buff);
        f.notify('LEITURA PSÍQUICA', true);
        const eye = readingEye(world, f, a.color);
        let t = 0;
        let flash = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            eye.follow();
            if (!flash) {
              // o fio do olhar até a cabeça de quem está sendo lido
              if (opp && opp.visible && !opp.lurking && localRandom() < dt * 6) world.fx.tracer(eye.g.position.clone(), opp.chestPos(), { color: 0x6a6478, life: 0.18, width: 0.025 });
              if (f.calmEvade === null && world.time <= token.until) {
                flash = t;
                buff.time = 0;
                eye.g.scale.setScalar(2);
                world.fx.ring(f.chestPos(), { color: a.color, radius: 1.6, life: 0.35 });
                world.after(0.12, () => { if (f.state !== 'ko') readingRiposte(f, a, world); });
              } else if (f.calmEvade !== token || world.time > token.until || f.state === 'ko') {
                if (f.calmEvade === token) f.calmEvade = null;
                buff.time = 0;
                return true;
              }
              return false;
            }
            return t - flash > 0.35;
          },
          dispose() {
            if (f.calmEvade === token) f.calmEvade = null;
            eye.remove();
          },
        });
      });
      tl.end(a.cast + 0.15);
      return seqFrom(tl);
    },
  },

  // GLOCK: passo atrás e dois tiros
  danteGlock: {
    start(f, a, world) {
      const opp = f.opponent;
      const show = handProp(f, 'danteGlock', () => glock17(), -0.1, -0.03);
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      const total = a.windup + (a.shots - 1) * a.interval + a.recovery;
      f.anim.play('point', { restart: true, duration: total });
      show(true);
      const volley = (f.volleySeq = (f.volleySeq || 0) + 1);
      tl.each((t) => {
        const F = forwardFromYaw(f.yaw, new THREE.Vector3());
        const v = t < a.windup ? a.step / a.windup : 0;
        f.vel.x = -F.x * v;
        f.vel.z = -F.z * v;
      });
      for (let i = 0; i < a.shots; i++) {
        tl.add(a.windup + i * a.interval, () => {
          const origin = f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
          const target = opp && opp.state !== 'ko' ? opp.chestPos() : origin.clone().add(forwardFromYaw(f.yaw, new THREE.Vector3()).multiplyScalar(10));
          world.projectiles.spawn(f, { ...a.projectile, id: a.id, volley }, origin, target.sub(origin).normalize());
          world.fx.burst(origin, { count: 4, color: 0x999999, speed: 1.5, life: 0.5, size: 0.3, kind: 'smoke' });
          world.audio.play('rifleShot', { volume: 0.55, pitch: 1.5 });
          f.anim.recoil = 1;
        });
      }
      tl.end(total);
      return { update: (dt) => { const done = tl.update(dt); if (done) show(false); return done; }, cancel: () => show(false) };
    },
  },

  // FACA: o bote é o avanço que o jogo já tem (dashStrike), com a lâmina na mão
  danteKnife: {
    start(f, a, world) {
      const show = handProp(f, 'danteKnife', () => knife(), -1.35, -0.06);
      const dash = ABILITY_TYPES.dashStrike.start(f, a, world);
      show(true);
      return { update: (dt) => { const done = dash.update(dt); if (done) show(false); return done; }, cancel: () => { dash.cancel(); show(false); } };
    },
  },

  paradox: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('concentrate', { restart: true, duration: a.cast + 0.2 });
      world.audio.play('ritual', { volume: 0.8, pitch: 0.65 });
      // a mão gira no ar: a névoa preta sai dos dedos em espiral
      const hand = () => f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
      const swirl = world.fx.emitter({ rate: 60, follow: hand, particle: { color: SMOKE, kind: 'smoke', speed: 0.5, spread: 0.3, life: 0.5, size: 0.3 } });
      tl.add(a.cast, () => {
        swirl.stop();
        // embaixo do adversário (ao alcance) ou à frente
        let x, z;
        if (opp && distXZ(f.pos, opp.pos) <= a.range) { x = opp.pos.x; z = opp.pos.z; } else {
          const F = forwardFromYaw(f.yaw, new THREE.Vector3());
          x = f.pos.x + F.x * Math.min(4, a.range); z = f.pos.z + F.z * Math.min(4, a.range);
        }
        addParadoxZone(world, f, x, z, a);
        world.audio.play('drain', { volume: 0.9, pitch: 0.7 });
        world.cameraRig.shake(0.2, 0.25);
        f.notify('PARADOXO', true);
      });
      tl.end(a.cast + 0.3);
      return seqFrom(tl, { cancel: () => swirl.stop() });
    },
  },

  echoPain: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('FORA DE ALCANCE'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      // as mãos uma sobre a outra na frente do rosto e o sopro
      f.anim.play('concentrate', { restart: true, duration: a.cast + 0.2 });
      world.audio.play('fearGaze', { volume: 0.7, pitch: 0.6 });
      const mouth = () => f.rig.sockets.mouth.getWorldPosition(new THREE.Vector3());
      const breath = world.fx.emitter({ rate: 50, follow: mouth, particle: { color: SMOKE, kind: 'smoke', speed: 1.6, spread: 0.25, life: 0.45, size: 0.25 } });
      tl.add(a.cast, () => {
        breath.stop();
        if (opp.state === 'ko' || opp.isInvulnerable()) { f.notify('ERROU', true); return; }
        world.fx.tracer(mouth(), opp.chestPos(), { color: 0x2a2632, life: 0.35, width: 0.08 });
        // a silhueta preta do alvo, colada nele enquanto o ritual dura
        const shade = new HoloCopy(opp, world, { mode: 'mimic', offset: new THREE.Vector3(0.12, 0, -0.18), life: a.duration, color: SMOKE, opacity: 0.55 });
        world.addNpc(shade);
        const old = opp.findBuff('ecoDolor');
        if (old) old.onEnd && old.onEnd();
        if (old) opp.buffs.splice(opp.buffs.indexOf(old), 1);
        opp.addBuff({
          type: 'ecoDolor', name: 'ECO ESPIRAL', time: a.duration, duration: a.duration, owner: f,
          // lido em damage.js: cada golpe do Dante neste alvo volta como vulto
          queue(dealt) {
            const dmg = Math.max(1, Math.round(dealt * (a.echo ?? 0.4)));
            world.after(a.delay ?? 0.35, () => {
              if (!opp || opp.state === 'ko' || !shade.alive) return;
              const ghost = new HoloCopy(f, world, { mode: 'ghost', pos: opp.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8)), yaw: yawTo(opp.pos, f.pos) + Math.PI, life: 0.4, color: SMOKE, opacity: 0.5, fadeIn: 0.02, fadeOut: 0.3 });
              world.addNpc(ghost);
              applyHit(world, f, opp, { damage: dmg, kind: 'ability', element: 'morte', echo: true, reaction: false, knockback: 0, hitstun: 0.12, sound: 'drain', color: 0x8a8494, scale: 0.7 });
            });
          },
          onEnd() { shade.alive && shade.kill(); },
        });
        opp.notify('ECO ESPIRAL', true);
      });
      tl.end(a.cast + 0.3);
      return seqFrom(tl, { cancel: () => breath.stop() });
    },
  },
};

Object.assign(ABILITY_TYPES, DANTE_TYPES);
