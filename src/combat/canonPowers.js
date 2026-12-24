import * as THREE from 'three';
import { Timeline, forwardFromYaw, yawTo, distXZ } from '../core/util.js';
import { applyHit } from './damage.js';
import { buildModel } from '../models/index.js';
import { Animator } from '../anim/Animator.js';
import { buildLapide, asMemory } from '../fx/lapide.js';

// OS PODERES DA WIKI QUE FALTAVAM (TODO "Auditoria do elenco contra a wiki"): Investida Brutal (Quibungo), Voo
// (Estrangeiro) e Imersão (Jaser). O que o poder É vem do cânone; o jeito e os números na luta são PROPOSTA.
// As passivas do mesmo lote (Instintos Bestiais, Apagar Memória, Analítica, Ataque Destruidor, Derrubar e Atacar) estão em
// passives.js e damage.js.
const seqFrom = (tl, extra = {}) => ({ update: (dt) => tl.update(dt), ...extra });
const hittable = (o) => o && o.state !== 'ko' && !o.isInvulnerable();

export const CANON_TYPES = {
  // INVESTIDA BRUTAL (wiki "Quibungo": corre e dá dois golpes): dispara reto (não vira no meio) e, na chegada, as duas
  // garras; a segunda derruba. Quem sai da linha faz ele passar direto e ficar aberto.
  brutalCharge: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      const run = a.distance / a.speed;
      let at = null; // a hora em que alcançou
      let blows = 0;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('taunt_roar', { restart: true, duration: a.windup + 0.1 });
      world.audio.play('carga', { volume: 0.7, pitch: 0.55 });
      f.superArmor = { from: world.time + a.windup * 0.5, to: world.time + a.windup + run, max: a.armorMax ?? 45, hits: 1 };
      let running = false;
      let step = 0;
      tl.each((t) => {
        f.vel.x = 0; f.vel.z = 0;
        if (t < a.windup) { if (opp && opp.state !== 'ko') f.yaw = yawTo(f.pos, opp.pos); return; }
        if (at === null && t < a.windup + run) {
          if (!running) { running = true; f.anim.play('dash', { restart: true }); }
          const F = forwardFromYaw(f.yaw);
          f.vel.x = F.x * a.speed; f.vel.z = F.z * a.speed;
          if (t > step) { step = t + 0.1; world.fx.play('FX_DUST', f.pos, { scale: 0.8 }); world.cameraRig.shake(0.12, 0.1); }
          if (opp && opp.state !== 'ko' && distXZ(f.pos, opp.pos) - opp.radius <= a.range) at = t;
          return;
        }
        if (at === null) { // passou direto
          if (running) { running = false; f.anim.play('breath', { restart: true, duration: a.recovery }); }
          return;
        }
        const due = at + 0.1 + blows * 0.3;
        if (blows < 2 && t >= due) {
          const last = blows === 1;
          f.anim.play(last ? 'db_rend' : 'db_claw_r', { restart: true, duration: last ? 0.45 : 0.28 });
          world.fx.slash(f.chestPos(), f.yaw, { color: a.color, radius: 2.4, arc: 2.6, life: 0.3, width: 0.5, roll: last ? -0.6 : 0.6 });
          if (hittable(opp) && distXZ(f.pos, opp.pos) - opp.radius <= a.range + 0.8) {
            applyHit(world, f, opp, { damage: a.damage[blows], kind: 'ability', element: a.element, knockback: last ? 4 : 0.4, hitstun: 0.45, launch: last, lowLaunch: last, guardCrush: last ? 14 : 0, sound: 'clawHit', color: a.color, scale: last ? 1.6 : 1 });
          }
          blows++;
        }
      });
      tl.end(a.windup + run + a.recovery);
      return seqFrom(tl);
    },
  },

  // VOO (wiki "Estrangeiro"): sobe, flutua fora do alcance dos golpes de perto e desce com as garras em cima da presa.
  // No alto dá para acertá-lo com projétil ou golpe aéreo.
  alienFlight: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      const y0 = f.pos.y;
      let dove = false;
      let hit = false;
      let spot = null;
      f.vel.set(0, 0, 0);
      f.anim.play('est_idle', { restart: true });
      world.audio.play('fearGaze', { volume: 0.6, pitch: 1.5 });
      const mist = world.fx.emitter({ rate: 34, follow: () => f.pos.clone().setY(f.pos.y + 0.2), particle: { color: a.color, speed: 0.6, up: -0.7, spread: 0.35, life: 0.55, size: 0.16 } });
      const diveAt = a.rise + a.hover;
      tl.each((t) => {
        if (!dove && t < diveAt) {
          f.onGround = false;
          f.vel.y = (y0 + a.height + Math.sin(t * 4) * 0.12 - f.pos.y) * 7; // segura no alto, contra a gravidade
          if (opp) {
            f.yaw = yawTo(f.pos, opp.pos);
            const F = forwardFromYaw(f.yaw);
            const go = distXZ(f.pos, opp.pos) > 2.2 ? a.glide : 0; // vai se aproximando por cima
            f.vel.x = F.x * go; f.vel.z = F.z * go;
          }
          // o aviso: o círculo no chão onde ele vai cair (trava 0,3 s antes)
          if (opp && t < diveAt - 0.3) spot = new THREE.Vector3(opp.pos.x, 0.07, opp.pos.z);
          return;
        }
        if (!dove) { dove = true; f.anim.play('db_air', { restart: true, duration: 0.5 }); world.audio.play('jump', { volume: 0.8, pitch: 0.6 }); }
        if (hit) { f.vel.x = 0; f.vel.z = 0; return; }
        const left = Math.max(0.05, diveAt + 0.28 - t);
        if (spot) { f.vel.x = Math.max(-16, Math.min(16, (spot.x - f.pos.x) / left)); f.vel.z = Math.max(-16, Math.min(16, (spot.z - f.pos.z) / left)); }
        f.vel.y = -a.height / 0.24;
        if (f.pos.y <= y0 + 0.15 || t >= diveAt + 0.28) {
          hit = true;
          f.vel.set(0, 0, 0);
          const at = f.pos.clone().setY(0.07);
          world.fx.ring(at, { color: a.color, radius: a.radius * 1.2, life: 0.35 });
          world.fx.play('FX_GROUND_SMASH', at, { scale: 0.9 });
          world.cameraRig.shake(0.35, 0.25);
          if (hittable(opp) && distXZ(f.pos, opp.pos) <= a.radius && opp.pos.y - at.y < 1.4) {
            applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 3, hitstun: 0.5, launch: true, lowLaunch: true, sound: 'clawHit', color: a.color, scale: 1.5 });
          }
        }
      });
      for (let t = a.rise; t < diveAt; t += 0.2) tl.add(t, () => { if (spot) world.fx.ring(spot, { color: a.color, radius: a.radius, life: 0.26, inner: 0.9 }); });
      tl.add(diveAt + 0.28, () => mist.stop());
      tl.end(diveAt + 0.28 + a.recovery);
      return seqFrom(tl, { cancel: () => mist.stop() });
    },
  },

  // A PRESENÇA (Estrangeiro — Sinais do Outro Lado, ep. 7; o golpe do chefe da Torre, pve/sino.js): ele para e irradia uma
  // onda verde que cresce dele. Quem ela pega fica PARALISADO e recebe um COMANDO ("ajoelhe" / "ataque-se"; com ele muito
  // ferido, também "esqueça"). Aqui não há cápsulas: escapa quem DEFENDE (o corpo trava, a mente não), passa pela borda
  // esquivando ou corre para fora do alcance — e quem escapa pega ele aberto.
  alienPresence: {
    start(f, a, world) {
      const tl = new Timeline();
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      f.anim.play('breath', { restart: true });
      f.notify('A PRESENÇA', true);
      world.audio.play('fearGaze', { volume: 0.9, pitch: 0.45 });
      const G = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0.14, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const eMat = new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      const edge = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 56).rotateX(-Math.PI / 2), eMat);
      edge.position.y = 0.06;
      G.add(dome, edge);
      G.position.set(f.pos.x, 0, f.pos.z);
      G.scale.setScalar(0.01);
      let live = true;
      const off = () => { if (!live) return; live = false; world.scene.remove(G); dome.geometry.dispose(); edge.geometry.dispose(); mat.dispose(); eMat.dispose(); };
      world.scene.add(G);
      let met = false;
      let caught = false;
      const command = () => {
        opp.cancelAction && opp.cancelAction();
        opp.stun(a.freeze, 'fear');
        opp.notify('PARALISADO PELA PRESENÇA', true);
        world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
        f.presenceTurn = (f.presenceTurn || 0) + 1;
        const hurt = f.presenceTurn % 2 === 0;
        world.after(a.freeze * 0.6, () => {
          if (opp.state === 'ko' || f.state === 'ko' || world.cinematic) return;
          opp.notify(hurt ? '"ATAQUE-SE"' : '"AJOELHE"', true);
          if (hurt) {
            opp.takeDamage(Math.min(opp.health - 1, a.damage)); // ele se fere sozinho: nunca morre disso
            world.fx.burst(opp.chestPos(), { count: 14, color: 0x8a1a1a, speed: 2.4, life: 0.5, size: 0.1 });
            world.audio.play('punch', { volume: 0.7 });
          } else opp.stun(a.kneel, 'downed');
          if (f.health <= f.maxHealth * a.forgetBelow) {
            for (const x of opp.def.abilities || []) opp.cooldowns[x.id] = Math.max(opp.cooldowns[x.id] || 0, Math.min(6, x.cooldown || 6));
            opp.notify('"ESQUEÇA"', true);
          }
        });
      };
      tl.each((t) => {
        if (t < a.windup || !live) return;
        const k = Math.min(1, (t - a.windup) / a.grow);
        const r = a.radius * (k * 0.75 + k * k * 0.25);
        G.scale.set(Math.max(0.01, r), Math.max(0.01, Math.min(r, 3)), Math.max(0.01, r));
        mat.opacity = 0.1 + 0.06 * Math.sin(t * 9);
        if (!met && opp && opp.state !== 'ko' && distXZ(f.pos, opp.pos) <= r) {
          met = true;
          if (opp.isInvulnerable() || opp.isGuarding()) opp.notify('RESISTIU À PRESENÇA', true);
          else { caught = true; command(); }
        }
        if (k >= 1) off();
      });
      tl.end(a.windup + a.grow + a.recovery);
      // pegou: ele não precisa terminar parado (o Toque Sutil em quem está paralisado, como o chefe)
      return seqFrom(tl, { cancelable: () => caught, cancel: off, finish: off });
    },
  },

  // IMERSÃO (wiki "Jaser", o mesmo ritual da Mia: a memória guardada por uma Marca de lápide): ergue a Marca onde está. Ela
  // guarda ELE ali: quem chegar perto acorda a lembrança, que repete o corte uma vez. Uma Marca por vez.
  memoryStone: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('sniper_kneel', { restart: true, duration: 0.55 });
      world.audio.play('ritual', { volume: 0.5, pitch: 0.8 });
      tl.add(0.35, () => {
        if (f.memoryStone) f.memoryStone.remove();
        const F = forwardFromYaw(f.yaw);
        const pos = new THREE.Vector3(f.pos.x + F.x * 1.1, 0, f.pos.z + F.z * 1.1);
        const L = buildLapide(a.color);
        L.root.position.copy(pos);
        L.root.rotation.y = f.yaw;
        world.scene.add(L.root);
        let t = 0;
        let ring = 0;
        let ghost = null; // { root, anim, mem, t, struck }
        let done = false;
        const self = {
          update(dt) {
            t += dt;
            if (done) return true;
            const opp = f.opponent;
            if (ghost) {
              ghost.t += dt;
              ghost.anim.update(dt);
              ghost.mem.set(Math.min(1, ghost.t / 0.12) * Math.min(1, Math.max(0, (0.95 - ghost.t) / 0.25)));
              if (!ghost.struck && ghost.t >= 0.36) {
                ghost.struck = true;
                world.fx.slash(ghost.root.position.clone().setY(1.2), ghost.root.rotation.y, { color: a.color, radius: 2.2, arc: 2.6, life: 0.3, width: 0.45 });
                if (hittable(opp) && distXZ(ghost.root.position, opp.pos) <= 2.5) {
                  const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 1.2, hitstun: 0.55, sound: 'bladeHit', color: a.color, pos: opp.chestPos() });
                  if (typeof res === 'number' && res > 0 && opp.state !== 'ko') opp.notify('PRESO NA MEMÓRIA', true);
                }
              }
              L.rise(Math.max(0, 1 - ghost.t));
              return (done = ghost.t >= 1);
            }
            L.rise(Math.min(1, t / 0.4));
            L.glow(0.6 + Math.sin(t * 2.4) * 0.25);
            if (t > a.life || f.state === 'ko') return (done = true);
            ring -= dt;
            if (ring <= 0) { ring = 1.2; world.fx.ring(pos.clone().setY(0.06), { color: a.color, radius: a.radius, life: 0.7, inner: 0.95, opacity: 0.35 }); }
            if (t < 0.6 || !hittable(opp) || !opp.visible || distXZ(opp.pos, pos) > a.radius) return false;
            const rig = buildModel(f.def.model);
            const anim = new Animator(rig, f.def.anims || {});
            const mem = asMemory(rig.root, a.color, 0.7);
            const y = yawTo(pos, opp.pos);
            const d = Math.max(0, distXZ(pos, opp.pos) - 1.3);
            rig.root.position.set(pos.x + Math.sin(y) * d, opp.pos.y > 0.3 ? 0 : opp.pos.y, pos.z + Math.cos(y) * d);
            rig.root.rotation.y = y;
            world.scene.add(rig.root);
            anim.play('slash_h', { duration: 0.5, blend: 0 });
            ghost = { root: rig.root, anim, mem, t: 0, struck: false };
            world.audio.play('radioRewind', { volume: 0.6 });
            world.fx.distort(rig.root.position.clone().setY(1.1), { color: a.color, radius: 1.3, life: 0.3 });
            f.notify('ISSO JÁ ACONTECEU', true);
            return false;
          },
          dispose() {
            L.dispose();
            if (ghost) { ghost.root.removeFromParent(); ghost.mem.dispose(); }
            if (f.memoryStone === self) f.memoryStone = null;
          },
          remove() { done = true; },
        };
        f.memoryStone = self;
        world.addTicker(self);
      });
      tl.end(0.6);
      return seqFrom(tl);
    },
  },
};

// DERRUBAR E ATACAR (wiki "Gal"): derrubou com golpe físico, ataca de novo na mesma ação (passives.js: downAttack)
export function downAttackTick(f, p) {
  const world = f.world;
  const opp = f.opponent;
  const down = !!opp && opp.state === 'downed';
  const fell = down && !f.oppWasDown;
  f.oppWasDown = down;
  if (!fell || f.state === 'ko' || world.cinematic || world.time < (f.downReady || 0)) return;
  if (!(world.time - (f.lastMeleeHitAt ?? -9) <= (p.window ?? 1.6)) || distXZ(f.pos, opp.pos) > (p.range ?? 3.2)) return;
  f.downReady = world.time + (p.cooldown ?? 8);
  const from = f.rig.sockets.handR.getWorldPosition(new THREE.Vector3());
  world.fx.tracer(from, opp.pos.clone().setY(0.3), { color: p.color ?? 0xffd070, life: 0.18, width: 0.08 });
  if (applyHit(world, f, opp, { damage: p.damage ?? 16, kind: 'ability', otg: true, sound: 'bladeHit', color: p.color ?? 0xffd070, scale: 1 }) > 0) f.notify('DERRUBAR E ATACAR', true);
}
