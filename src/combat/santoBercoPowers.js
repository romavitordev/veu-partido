import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';

// OS PODERES DE SANTO BERÇO no modo de luta (2026-12-18; characters/{thiago,minerador,porteiro,succ,doutor}.js). O cânone é o de
// O Segredo na Floresta (docs/SANTO-BERCO-FASE.md); a mecânica e os números são PROPOSTA.
const seqFrom = (tl, extra = {}) => ({ update: (dt) => tl.update(dt), ...extra });
const LODO = 0x2a2632;

export const SANTO_BERCO_TYPES = {
  // ARRASTO (Minerador): agarra pela roupa e ARRASTA até o Cristal Negro, que sobe do chão — a vítima fica no TRANSE
  // (a espiral), perdendo Sanidade e sem perder vida (cânone: ele arrastou o Cesar até o cristal; o transe não fere)
  crystalDrag: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('grab', { restart: true, duration: a.windup + 0.12 });
      world.audio.play('swing', { volume: 0.7, pitch: 0.7 });
      let caught = false;
      let stone = null;
      const dropStone = () => { if (stone) { world.scene.remove(stone); stone.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); stone = null; } };
      const end = a.windup + a.drag;
      tl.each((t) => {
        const F = forwardFromYaw(f.yaw);
        if (t < a.windup) {
          const go = distXZ(f.pos, opp.pos) > a.range * 0.7 ? a.lunge : 0;
          f.vel.x = F.x * go;
          f.vel.z = F.z * go;
          return;
        }
        if (!caught || t >= end || opp.state === 'ko') { f.vel.x = 0; f.vel.z = 0; return; }
        // andando de costas para a saída, com a vítima presa na frente (a parede da arena para os dois)
        f.vel.x = F.x * a.speed;
        f.vel.z = F.z * a.speed;
        opp.pos.set(f.pos.x + F.x * 1.1, opp.pos.y, f.pos.z + F.z * 1.1);
        opp.vel.set(0, 0, 0);
        opp.yaw = yawTo(opp.pos, f.pos);
      });
      tl.add(a.windup, () => {
        if (opp.state === 'ko' || opp.isInvulnerable() || opp.state === 'dodge' || distXZ(f.pos, opp.pos) - opp.radius > a.range) { f.notify('ERROU', true); return; }
        caught = true;
        opp.cancelAction && opp.cancelAction();
        opp.stun(a.drag + a.trance, 'stagger');
        opp.notify('ARRASTADO', true);
        f.anim.play('run', { restart: true });
        world.audio.play('chainPull', { volume: 0.7, pitch: 0.7 });
      });
      tl.add(end, () => {
        if (!caught || opp.state === 'ko') return;
        const F = forwardFromYaw(f.yaw);
        f.anim.play('shove', { restart: true, duration: 0.4 });
        // o CRISTAL NEGRO brota atrás dela
        stone = new THREE.Group();
        for (const [x, h, r] of [[0, 2.3, 0.3], [0.45, 1.5, 0.22], [-0.42, 1.2, 0.2]]) {
          const c = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshToonMaterial({ color: 0x14121a, emissive: 0x2a1030, emissiveIntensity: 0.6 }));
          c.scale.set(r, h / 2, r);
          c.position.set(x, h * 0.36, 0);
          c.rotation.z = -x * 0.35;
          c.castShadow = true;
          stone.add(c);
        }
        stone.position.set(opp.pos.x + F.x * 0.8, 0, opp.pos.z + F.z * 0.8);
        stone.rotation.y = f.yaw;
        world.scene.add(stone);
        const mine = stone;
        let t = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            mine.scale.setScalar(Math.max(0.01, Math.min(1, t * 7) * Math.min(1, Math.max(0, (a.trance + 0.4 - t) * 4))));
            return t > a.trance + 0.4;
          },
          dispose() { if (stone === mine) dropStone(); },
        });
        for (let i = 0; i < 4; i++) world.after(i * 0.16, () => world.fx.ring(opp.chestPos(), { color: a.color, radius: 1.5 - i * 0.3, life: 0.5, vertical: true, yaw: f.yaw }));
        world.audio.play('ritual', { volume: 0.7, pitch: 0.6 });
        opp.stun(a.trance, 'stagger');
        opp.notify('TRANSE', true);
        const got = opp.drainEnergy ? opp.drainEnergy(a.drain) : 0;
        if (got > 0) f.addEnergy(got * 0.5);
        world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
      });
      tl.end(end + a.recovery);
      return seqFrom(tl);
    },
  },

  // O SINO DA TORRE (Porteiro): ele toca o sino que avisa a noite — a onda passa, quem está perto fica ATORDOADO um
  // instante e a noite pesa: mais lento e batendo menos; o Porteiro enxerga no escuro e corre mais
  nightBell: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.anim.play('cast_up', { restart: true, duration: a.windup + 0.4 });
      const toll = (i) => {
        world.audio.play('bellToll', { volume: 0.9 - i * 0.2, pitch: 0.7 });
        world.fx.ring(new THREE.Vector3(f.pos.x, 0.08, f.pos.z), { color: a.color, radius: a.range, life: 0.7 });
        world.fx.distort(f.chestPos(), { color: a.color, radius: 2.6, life: 0.5 });
        world.cameraRig.shake(0.2, 0.2);
      };
      tl.add(a.windup, () => {
        toll(0);
        f.notify('A NOITE CHEGOU', true);
        if (!f.findBuff('noiteProp')) f.addBuff({ type: 'noiteProp', name: 'NOITE (PORTEIRO)', time: a.duration, duration: a.duration, speedMult: a.selfSpeed });
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range) return;
        const old = opp.findBuff('noite');
        if (old) old.time = a.duration;
        else opp.addBuff({ type: 'noite', name: 'NOITE DE SANTO BERÇO', time: a.duration, duration: a.duration, mult: a.mult, affects: ['melee', 'ranged', 'ability'], speedMult: a.speedMult });
        opp.stun(a.stun, 'stagger');
        opp.notify('NOITE DE SANTO BERÇO', true);
        world.fx.burst(opp.chestPos(), { count: 24, color: 0x14121a, kind: 'smoke', speed: 1.6, life: 0.9, size: 0.6, grow: 1 });
        world.onHit && world.onHit(f, opp, 0, { kind: 'ability', ability: a.id });
      });
      tl.add(a.windup + 0.35, () => toll(1));
      tl.end(a.windup + 0.4);
      return seqFrom(tl);
    },
  },

  // ANESTESIA DE CRISTAL (Doutor): o Cristal Verde voa em arco e estoura em pó — quem respira fica DORMENTE (cânone: os
  // fragmentos de Cristal Verde tiram a dor). Esquivar ou estar longe na hora do estouro evita
  greenDose: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('throw_l', { restart: true, duration: a.windup + 0.3 });
      tl.add(a.windup, () => {
        const from = f.chestPos().clone();
        from.y += 0.4;
        // o alvo é onde ele ESTÁ no arremesso, até o alcance: sair dali também salva
        const to = opp.pos.clone();
        const d = distXZ(f.pos, to);
        if (d > a.range) to.lerpVectors(f.pos, opp.pos, a.range / d);
        to.y = opp.pos.y + 1.1;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshToonMaterial({ color: a.color, emissive: a.color, emissiveIntensity: 0.5 }));
        gem.scale.y = 1.7;
        gem.position.copy(from);
        world.scene.add(gem);
        world.audio.play('swing', { volume: 0.6, pitch: 1.3 });
        const drop = () => { world.scene.remove(gem); gem.geometry.dispose(); gem.material.dispose(); };
        let t = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            const k = Math.min(1, t / a.flight);
            gem.position.lerpVectors(from, to, k);
            gem.position.y += Math.sin(k * Math.PI) * 1.1;
            gem.rotation.x += dt * 14;
            if (k < 1) return false;
            world.fx.burst(to, { count: 30, color: a.color, kind: 'smoke', speed: 1.8, life: 0.9, size: 0.6, grow: 1 });
            world.fx.burst(to, { count: 14, color: a.color, speed: 4, life: 0.4, size: 0.12 });
            world.audio.play('impact', { volume: 0.7, pitch: 1.2 });
            if (opp.state === 'ko' || opp.isInvulnerable() || opp.state === 'dodge' || distXZ(to, opp.pos) - opp.radius > 1.6) return true;
            const got = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', ability: a.id, element: 'morte', knockback: 0.4, hitstun: a.stun, color: a.color });
            if (!got || opp.state === 'ko') return true; // desviou (furtivo, percepção…): não respirou o pó
            const old = opp.findBuff('tonto');
            if (old) old.time = a.duration;
            else opp.addBuff({ type: 'tonto', name: a.label || 'DORMENTE', time: a.duration, duration: a.duration, mult: a.mult, affects: ['melee', 'ranged', 'ability'], speedMult: a.speedMult });
            opp.notify(a.label || 'DORMENTE', true);
            return true;
          },
          dispose: drop,
        });
      });
      tl.end(a.windup + 0.34);
      return seqFrom(tl);
    },
  },

  // A SUCÇÃO (Succ): finca as patas e PUXA O AR pela garganta em funil — quem estiver no cone é arrastado até a boca,
  // perdendo Sanidade (o fôlego); esquivar para o lado tira do cone. No fim, se chegou perto, leva a mordida
  succVacuum: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp) return null;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('succ_suck', { restart: true, duration: a.windup + a.time + 0.3 });
      world.audio.play('drain', { volume: 0.8, pitch: 0.55 });
      const inside = () => opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) - opp.radius <= a.range
        && Math.abs(Math.atan2(Math.sin(yawTo(f.pos, opp.pos) - f.yaw), Math.cos(yawTo(f.pos, opp.pos) - f.yaw))) < (a.arc * Math.PI) / 360;
      const mouth = () => f.rig.sockets.mouth.getWorldPosition(new THREE.Vector3());
      let last = 0;
      let warned = false;
      let tick = 0;
      tl.each((t) => {
        const dt = Math.max(0, t - last);
        last = t;
        f.vel.x = 0;
        f.vel.z = 0;
        if (t < a.windup || t > a.windup + a.time) return;
        tick -= dt;
        if (tick <= 0) {
          tick = 0.06;
          // o ar correndo para dentro do funil
          const F = forwardFromYaw(f.yaw);
          const m = mouth();
          for (let i = 0; i < 2; i++) {
            const d = 1.5 + Math.random() * a.range;
            const s = (Math.random() - 0.5) * d * 0.8;
            const from = new THREE.Vector3(f.pos.x + F.x * d + F.z * s, 0.3 + Math.random() * 1.8, f.pos.z + F.z * d - F.x * s);
            world.fx.tracer(from, from.clone().lerp(m, 0.35), { color: a.color, life: 0.16, width: 0.02 });
          }
        }
        if (!inside()) return;
        if (!warned) { warned = true; opp.notify('SEM AR', true); }
        if (opp.drainEnergy) opp.drainEnergy((a.drain / a.time) * dt);
        // o vento arrasta; quem se defende finca o pé e é puxado pela metade
        const gap = distXZ(f.pos, opp.pos) - opp.radius - a.gap;
        if (gap <= 0) return;
        const step = Math.min(gap, a.pull * (opp.isGuarding() ? 0.5 : 1) * dt);
        const yaw = yawTo(opp.pos, f.pos);
        opp.pos.x += Math.sin(yaw) * step;
        opp.pos.z += Math.cos(yaw) * step;
      });
      tl.add(a.windup + a.time, () => {
        f.anim.play('succ_bite', { restart: true, duration: 0.34 });
        if (!inside() || distXZ(f.pos, opp.pos) - opp.radius > a.bite.range) return;
        applyHit(world, f, opp, { damage: a.bite.damage, kind: 'ability', ability: a.id, element: a.element, knockback: 1.2, hitstun: 0.6, sound: 'clawHit', color: a.color, scale: 1.4, dir: forwardFromYaw(f.yaw) });
      });
      tl.end(a.windup + a.time + 0.34);
      return seqFrom(tl);
    },
  },

  // DISPARADA DE ARANHA (Succ): corre de lado nas quatro patas e some do lugar — direção do analógico ou, sem direção,
  // em volta do adversário (ele é "ágil e pouco resistente", cânone)
  skitter: {
    start(f, a, world) {
      const opp = f.opponent;
      const dir = f.moveInputWorld(new THREE.Vector3());
      if (dir.length() < 0.3 && opp) {
        const s = Math.random() < 0.5 ? 1 : -1;
        const y = yawTo(f.pos, opp.pos) + s * 1.25;
        dir.set(Math.sin(y), 0, Math.cos(y));
      } else if (dir.length() < 0.3) dir.copy(forwardFromYaw(f.yaw));
      dir.normalize();
      const tl = new Timeline();
      f.anim.play('run_succ', { restart: true, duration: 0.18 });
      world.audio.play('steps', { volume: 0.7, pitch: 1.4 });
      f.invuln = Math.max(f.invuln, a.iframes);
      tl.each((t) => {
        const on = t < a.time ? a.speed : 0;
        f.vel.x = dir.x * on;
        f.vel.z = dir.z * on;
        if (opp) f.yaw = yawTo(f.pos, opp.pos);
        if (on && Math.random() < 0.5) world.fx.burst(f.pos.clone().setY(0.1), { count: 1, color: LODO, kind: 'smoke', speed: 0.6, life: 0.4, size: 0.3 });
      });
      tl.add(a.time, () => {
        const old = f.findBuff('disparada');
        if (old) old.time = a.boost.time;
        else f.addBuff({ type: 'disparada', name: 'DISPARADA', time: a.boost.time, duration: a.boost.time, mult: a.boost.mult, affects: ['melee'], atkSpeed: a.boost.atkSpeed });
      });
      tl.end(a.time + 0.08);
      return seqFrom(tl);
    },
  },
};
