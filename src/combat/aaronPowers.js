import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, smooth } from '../core/util.js';
import { applyHit, npcDamage } from './damage.js';
import { findFreeSpotNear } from './positioning.js';
import { cabo } from '../fx/cabo.js';

// AARON (Ordo Realitas), o atirador que não fala:
//  - TIRO NO BRAÇO (cânone: acertou o braço do Kian no Coliseu): desarma e enfraquece; quem é pego atacando cambaleia mais;
//  - GANCHO (cânone: subiu numa árvore no Orfanato): sobe no cabo e atira de cima; apanhou lá no alto, cai;
//  - MUDANÇA DE POSIÇÃO (o mesmo gancho): voa por cima do alvo, e o próximo tiro sai rápido;
//  - CABO ESTICADO e CÁPSULA DE FUMAÇA são PROPOSTA.
let nevoa = null; // createMistZone (abilities.js entrega em linkAaron: importar de lá fecharia um ciclo)
export const linkAaron = (createMistZone) => { nevoa = createMistZone; };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const chao = (world, x, z, y) => (world.arena && world.arena.terrain ? world.arena.terrain.groundAt(x, z, y + 0.6) : 0);
const vivo = (o) => o && o.state !== 'ko';
const OCUPADO = new Set(['attack', 'dashing', 'ranged', 'ability', 'charging', 'special', 'grab']);
const mostra = (f, on) => { f.rig.showProp('rifle', on); f.rig.showProp('rifleBack', !on); };
const acende = (f, on) => f.rig.showProp('lentes', on || !!f.findBuff('awakened')); // no despertar elas não apagam
const maoL = (f) => () => f.rig.sockets.handL.getWorldPosition(V());

// o disparo silenciado das habilidades: um projétil comum (respeita cobertura, defesa, esquiva e os bichos do Outro Lado)
const tiro = (f, a, extra = {}) => f.fireProjectile({
  visual: 'sniper', suppressed: true, sound: 'silenciador', hitSound: 'impact', kind: 'ability', count: 1, spread: 0,
  damage: a.damage, range: a.range, speed: 95, radius: 0.3, knockback: a.knockback ?? 3, hitstun: a.hitstun ?? 0.45,
  impactScale: a.impactScale ?? 1.6, color: a.color, guardCrush: a.guardCrush, ...extra,
});

// o segmento p→q cruza o segmento a→b? (no chão, x e z)
export function cruza(p, q, a, b) {
  const s = (u, v, w) => (v.x - u.x) * (w.z - u.z) - (v.z - u.z) * (w.x - u.x);
  return s(a, b, p) * s(a, b, q) < 0 && s(p, q, a) * s(p, q, b) < 0;
}

export const AARON_TYPES = {
  // △ + □
  tiroNoBraco: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('shoot_rifle', { restart: true, duration: a.windup + 0.45 });
      mostra(f, true);
      acende(f, true);
      const guarda = () => { mostra(f, false); acende(f, false); };
      let antes = opp ? opp.state : 'idle'; // o que o alvo fazia quando a bala chegou
      let voando = 0;
      tl.add(a.windup, () => {
        voando = 1;
        world.addTicker({ update(dt) { voando += dt; if (opp && voando) antes = opp.state === 'hitstun' ? antes : opp.state; return !voando || voando > 1.6; } });
        tiro(f, a, {
          hitFn(w, dono, alvo) {
            const pego = OCUPADO.has(antes);
            voando = 0;
            if (alvo.cooldowns) alvo.cooldowns.ranged = Math.max(alvo.cooldowns.ranged || 0, a.disarm);
            const old = alvo.findBuff('bracoFerido');
            if (old) old.time = a.weak.time;
            else alvo.addBuff({ type: 'bracoFerido', name: 'BRAÇO FERIDO', mult: a.weak.mult, affects: ['melee', 'ranged', 'ability'], time: a.weak.time, duration: a.weak.time });
            alvo.notify('BRAÇO FERIDO', true);
            alvo.stun(pego ? a.stunBusy : a.stun, 'stagger');
            if (pego) { dono.notify('NO MEIO DO GOLPE', true); w.fx.burst(alvo.chestPos(), { count: 24, color: 0xa81a1a, speed: 4, life: 0.5, size: 0.16, gravity: 7 }); }
          },
        });
      });
      tl.add(a.windup + 0.38, guarda);
      tl.end(a.windup + 0.42);
      return {
        update(dt) { if (opp && vivo(opp) && tl.time < a.windup) f.yaw = yawTo(f.pos, opp.pos); return tl.update(dt); },
        cancel: guarda,
      };
    },
  },

  // △ + ○
  ganchoAlto: {
    start(f, a, world) {
      const opp = f.opponent;
      const y0 = f.pos.y;
      const topo = V(f.pos.x, y0 + a.height + 5, f.pos.z);
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('aaron_gancho', { restart: true, duration: a.windup });
      f.rig.showProp('hook', false);
      const fio = cabo(world, maoL(f), () => topo);
      world.audio.play('chainThrow', { volume: 0.7, pitch: 1.3 });
      let t = 0, atirou = false, fim = false;
      const tSobe = a.windup + a.rise, tTiro = tSobe + a.aim, tDesce = tTiro + 0.32, total = tDesce + a.rise;
      const solta = () => { if (fim) return; fim = true; fio.stop(); mostra(f, false); f.rig.showProp('hook', true); acende(f, false); f.anim.aimPitch = 0; };
      return {
        update(dt) {
          const t0 = t;
          t += dt;
          const passou = (x) => t0 < x && t >= x;
          fio.sai(Math.min(1, t / a.windup));
          if (opp && vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
          f.vel.set(0, 0, 0);
          if (t >= a.windup) {
            const u = t < tSobe ? smooth((t - a.windup) / a.rise) : t < tDesce ? 1 : 1 - smooth(Math.min(1, (t - tDesce) / a.rise));
            f.pos.y = y0 + a.height * u;
            f.onGround = false;
          }
          if (passou(a.windup)) { f.anim.play('aaron_pendura', { restart: true }); world.audio.play('chainPull', { volume: 0.6, pitch: 1.5 }); mostra(f, true); acende(f, true); }
          if (t >= a.windup && opp) f.anim.aimPitch = Math.atan2(f.pos.y - opp.pos.y, Math.max(0.6, distXZ(f.pos, opp.pos)));
          if (!atirou && t >= tTiro) {
            atirou = true;
            tiro(f, a, { hitFn(w, dono, alvo) { alvo.react && alvo.react({ dir: forwardFromYaw(dono.yaw), knockback: a.knockback ?? 3, hitstun: 0.7, launch: true, lowLaunch: true }); } });
          }
          fio.update();
          if (t < total) return false;
          f.pos.y = y0;
          solta();
          return true;
        },
        cancel() { // apanhou lá em cima (ou no meio da subida): o cabo solta e a gravidade faz o resto
          if (!fim && f.pos.y - y0 > 0.6) f.notify('O CABO SOLTOU', true);
          solta();
        },
      };
    },
  },

  // R2 + △
  mudaPosicao: {
    start(f, a, world) {
      const opp = f.opponent;
      const dir = f.moveInputWorld(V());
      const alvo = vivo(opp) && distXZ(f.pos, opp.pos) < 26;
      let p;
      if (dir.lengthSq() > 0.09) p = f.pos.clone().addScaledVector(dir.setY(0).normalize(), a.distance);
      else if (alvo) p = V(opp.pos.x, 0, opp.pos.z).addScaledVector(forwardFromYaw(yawTo(f.pos, opp.pos)), a.beyond);
      else p = f.pos.clone().addScaledVector(forwardFromYaw(f.yaw), a.distance);
      if (world.arena && world.arena.clampPos) world.arena.clampPos(p, f.radius);
      const s = findFreeSpotNear(world.arena, p.x, p.z, { radius: f.radius ?? 0.5, others: opp ? [{ x: opp.pos.x, z: opp.pos.z, r: 1.6 }] : [] });
      if (!s) { f.notify('SEM ESPAÇO'); return null; }
      const de = f.pos.clone();
      const para = V(s.x, chao(world, s.x, s.z, f.pos.y), s.z);
      const ancora = de.clone().lerp(para, 0.55).setY(Math.max(de.y, para.y) + a.height + 5.5);
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, para);
      f.anim.play('aaron_gancho', { restart: true, duration: a.windup });
      f.rig.showProp('hook', false);
      const fio = cabo(world, maoL(f), () => ancora);
      world.audio.play('chainThrow', { volume: 0.7, pitch: 1.4 });
      let t = 0, voando = false, fim = false;
      const solta = () => { if (fim) return; fim = true; fio.stop(); f.rig.showProp('hook', true); };
      return {
        update(dt) {
          t += dt;
          f.vel.set(0, 0, 0);
          fio.sai(Math.min(1, t / a.windup));
          if (t >= a.windup) {
            if (!voando) { voando = true; f.anim.play('aaron_voa', { restart: true, duration: a.time }); world.audio.play('chainPull', { volume: 0.6, pitch: 1.6 }); }
            const u = Math.min(1, (t - a.windup) / a.time), e = smooth(u);
            f.pos.set(de.x + (para.x - de.x) * e, de.y + (para.y - de.y) * e + Math.sin(u * Math.PI) * a.height, de.z + (para.z - de.z) * e);
            f.onGround = u >= 1;
            f.invuln = Math.max(f.invuln || 0, 0.05);
            if (u >= 1) {
              solta();
              if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
              world.audio.play('land', { volume: 0.5 });
              const b = f.findBuff('posicaoNova');
              if (b) b.time = a.ready;
              else f.addBuff({ type: 'posicaoNova', name: 'POSIÇÃO NOVA', time: a.ready, duration: a.ready });
              return true;
            }
          }
          fio.update();
          return false;
        },
        cancel: solta,
      };
    },
  },

  // △ + L2
  caboEsticado: {
    start(f, a, world) {
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      const opp = f.opponent;
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('aaron_estica', { restart: true, duration: a.windup + 0.2 });
      world.audio.play('reload', { volume: 0.5, pitch: 0.8 });
      tl.add(a.windup, () => {
        const F = forwardFromYaw(f.yaw);
        const R = V(F.z, 0, -F.x);
        const m = f.pos.clone().addScaledVector(F, a.ahead);
        const ponta = (l) => { const p = m.clone().addScaledVector(R, l * a.width / 2); p.y = chao(world, p.x, p.z, f.pos.y); return p; };
        const A = ponta(-1), B = ponta(1);
        const lista = (world.cabosAaron ||= []);
        const meus = lista.filter((c) => c.dono === f && !c.morto);
        if (meus.length >= a.max) meus[0].morto = true;
        const g = new THREE.Group();
        const estaca = new THREE.CylinderGeometry(0.018, 0.026, 0.5, 6), ferro = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.6, metalness: 0.4 });
        for (const p of [A, B]) { const e = new THREE.Mesh(estaca, ferro); e.position.copy(p).setY(p.y + 0.22); g.add(e); }
        world.scene.add(g);
        const alto = (p) => () => p.clone().setY(p.y + 0.34);
        const fio = cabo(world, alto(A), alto(B), { garra: false, r: 0.011, color: 0x9aa2aa });
        fio.sai(1); fio.update();
        const C = { dono: f, morto: false };
        lista.push(C);
        world.audio.play('trapSnap', { volume: 0.4, pitch: 1.6 });
        const pes = new Map(); // onde cada um estava no quadro anterior
        let t = 0, brilho = 0;
        const pega = (o) => {
          const de = pes.get(o);
          const x = o.pos.x, z = o.pos.z, y = o.pos.y || 0;
          pes.set(o, { x, z });
          return de && y - A.y < 0.55 && Math.hypot(x - de.x, z - de.z) < 3 && cruza(de, { x, z }, A, B);
        };
        world.addTicker({
          update(dt) {
            t += dt;
            brilho -= dt;
            if (brilho <= 0) { brilho = 1.1; world.fx.flash(m.clone().setY(A.y + 0.36), { color: 0xffffff, size: 0.28, life: 0.12 }); } // o reflexo no cabo: dá para ver e pular
            const o = f.opponent;
            if (vivo(o) && !o.isInvulnerable() && !world.cinematic && pega(o)) {
              applyHit(world, f, o, { damage: a.damage, kind: 'ability', element: a.element, knockback: 1.6, hitstun: 0.8, launch: true, lowLaunch: true, unblockable: true, sound: 'trapSnap', color: a.color, scale: 1.4, dir: forwardFromYaw(o.yaw) });
              o.notify('TROPEÇOU NO CABO', true);
              return true;
            }
            for (const n of world.npcs || []) if (n.alive && n.owner !== f && !n.isCloset && n.pos && pega(n)) {
              n.hitBy(f, npcDamage(f, a.damage, 'ability', a.id), { kind: 'ability' });
              n.stunT = Math.max(n.stunT || 0, 1.4);
              return true;
            }
            return C.morto || t >= a.duration || f.state === 'ko';
          },
          dispose() { C.morto = true; fio.stop(); g.removeFromParent(); estaca.dispose(); ferro.dispose(); const i = lista.indexOf(C); if (i >= 0) lista.splice(i, 1); },
        });
      });
      tl.end(a.windup + 0.2);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  // R2 + ×
  capsulaFumaca: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      const F = () => forwardFromYaw(f.yaw);
      if (vivo(opp)) f.yaw = yawTo(f.pos, opp.pos);
      const d = Math.min(a.range, vivo(opp) ? distXZ(f.pos, opp.pos) : a.range * 0.6);
      f.anim.play('throw_l', { restart: true, duration: a.windup + 0.28 });
      tl.add(a.windup, () => {
        const de = maoL(f)();
        const para = f.pos.clone().addScaledVector(F(), d);
        para.y = chao(world, para.x, para.z, f.pos.y);
        const lata = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 10), new THREE.MeshStandardMaterial({ color: 0x4b5148, roughness: 0.7 }));
        world.scene.add(lata);
        world.audio.play('grenadePin', { volume: 0.6, pitch: 1.1 });
        let t = 0;
        world.addTicker({
          update(dt) {
            t += dt;
            const u = Math.min(1, t / a.flight);
            lata.position.lerpVectors(de, para, u);
            lata.position.y += Math.sin(u * Math.PI) * 1.2 + 0.06;
            lata.rotation.set(t * 13, 0, t * 5);
            if (u < 1) return false;
            world.audio.play('smoke', { volume: 0.9, pitch: 0.9 });
            const c = para.clone();
            nevoa(world, f, { center: () => c, radius: a.radius, duration: a.duration, slow: a.slow, enemyRegen: 0, color: a.color, density: 1.5 });
            const dentro = (o) => vivo(o) && distXZ(o.pos, c) < a.radius + 0.3;
            f.addBuff({ type: 'visaoTermica', name: 'VISÃO TÉRMICA', time: a.duration, duration: a.duration, mult: a.thermal, affects: ['ranged', 'ability'], when: () => dentro(f.opponent) });
            let fim = 0, passo = 0;
            world.addTicker({
              update(k) { // quem está lá dentro enxerga mal: bate mais fraco e a silhueta dele acende para o Aaron
                fim += k; passo -= k;
                const o = f.opponent;
                if (passo <= 0 && dentro(o)) {
                  passo = 0.3;
                  const b = o.findBuff('naFumaca');
                  if (b) b.time = 0.45;
                  else o.addBuff({ type: 'naFumaca', name: 'NA FUMAÇA', time: 0.45, duration: 0.45, mult: a.blur, affects: ['melee', 'ranged'] });
                  world.fx.burst(o.chestPos(), { count: 3, color: 0xff4a2c, speed: 0.5, up: 0.5, life: 0.4, size: 0.12 });
                }
                return fim >= a.duration;
              },
            });
            return true;
          },
          dispose() { lata.removeFromParent(); lata.geometry.dispose(); lata.material.dispose(); },
        });
      });
      tl.end(a.windup + 0.28);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};
