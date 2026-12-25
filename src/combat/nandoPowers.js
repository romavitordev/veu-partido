import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw } from '../core/util.js';
import { applyHit } from './damage.js';
import { findSpotBehind } from './positioning.js';

// NANDO SALLES, o sacrifício do Orgulho (Transtornados):
//  - ARROGÂNCIA DIABÓLICA: o alvo tem um prazo para acertar o Nando; quem não acerta perde sanidade (cânone);
//  - BATE AQUI: o golpe entra fraco e o estigma passa para quem bateu (cânone: a regra do sacrifício);
//  - APOSTA ALTA, PELAS COSTAS e CALA E PEGA (o gráfico e as notas são PROPOSTA).
const rnd = (i, s = 0) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); }; // só enfeite: não gasta o sorteio da luta

// notas voando: planos que abrem em leque e caem balançando
export function notas(world, at, { count = 26, dir = null, speed = 2.6, life = 1.5 } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.2, 0.09);
  const mats = [0x7fae6a, 0x9cc487].map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true }));
  const list = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mats[i % 2]);
    m.position.copy(at);
    const a = rnd(i, 1) * Math.PI * 2;
    const k = 0.35 + rnd(i, 2);
    const v = dir
      ? new THREE.Vector3(dir.x * speed * 2 * k + Math.cos(a) * 0.9, 0.8 + rnd(i, 3) * 1.8, dir.z * speed * 2 * k + Math.sin(a) * 0.9)
      : new THREE.Vector3(Math.cos(a) * speed * k, 2 + rnd(i, 3) * 2.6, Math.sin(a) * speed * k);
    list.push({ m, v, s: 4 + rnd(i, 4) * 7 });
    g.add(m);
  }
  world.scene.add(g);
  let t = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      for (const { m, v, s } of list) {
        v.multiplyScalar(Math.max(0, 1 - 2.4 * dt));
        v.y -= 3.4 * dt;
        m.position.addScaledVector(v, dt);
        m.position.x += Math.sin(t * s) * 0.5 * dt;
        if (m.position.y < 0.03) { m.position.y = 0.03; v.set(0, 0, 0); m.rotation.set(-Math.PI / 2, 0, s); } else m.rotation.set(t * s, t * s * 0.7, s);
      }
      for (const m of mats) m.opacity = Math.min(1, (life - t) / 0.35);
      return t >= life;
    },
    dispose() { g.removeFromParent(); geo.dispose(); for (const m of mats) m.dispose(); },
  });
}

// o GRÁFICO da aposta, em cima da cabeça: a linha treme enquanto ele espera, dispara (ganhou) ou despenca (quebrou)
export function grafico(world, f) {
  const cv = document.createElement('canvas');
  cv.width = 160; cv.height = 88;
  const g2 = cv.getContext('2d');
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.25, 0.69, 1);
  world.scene.add(sp);
  const pts = Array.from({ length: 18 }, (_, i) => 0.42 + (rnd(i, 7) - 0.5) * 0.16);
  let trend = 0, t = 0, next = 0, n = 0;
  const draw = () => {
    const col = trend > 0 ? '#46e08a' : trend < 0 ? '#ff4b4b' : '#ffd36a';
    g2.clearRect(0, 0, 160, 88);
    g2.fillStyle = 'rgba(10,12,18,.78)';
    g2.fillRect(0, 0, 160, 88);
    g2.strokeStyle = 'rgba(255,255,255,.14)';
    g2.lineWidth = 1;
    for (const y of [22, 44, 66]) { g2.beginPath(); g2.moveTo(6, y); g2.lineTo(154, y); g2.stroke(); }
    g2.strokeStyle = col; g2.lineWidth = 5; g2.lineJoin = 'round';
    g2.beginPath();
    pts.forEach((v, i) => g2[i ? 'lineTo' : 'moveTo'](8 + i * 8.4, 80 - v * 72));
    g2.stroke();
    g2.fillStyle = col;
    g2.beginPath(); g2.arc(8 + 17 * 8.4, 80 - pts[17] * 72, 6, 0, 7); g2.fill();
    map.needsUpdate = true;
  };
  draw();
  return {
    set(v) { trend = v; },
    step(dt) {
      t += dt;
      sp.position.set(f.pos.x, f.pos.y + 2.55, f.pos.z);
      if (t < next) return;
      next = t + (trend ? 0.035 : 0.09);
      const last = pts[17];
      pts.shift();
      pts.push(Math.min(1, Math.max(0, last + (trend ? trend * 0.11 : (rnd(++n, 9) - 0.5) * 0.22 + (0.42 - last) * 0.2))));
      draw();
    },
    fade(k) { mat.opacity = k; },
    stop() { sp.removeFromParent(); map.dispose(); mat.dispose(); },
  };
}

// acompanha uma vida quadro a quadro e avisa quando ela cai de uma vez (`min`): sangramento e fogo não contam
const queda = (who, min) => { let prev = who.health; return () => { const d = prev - who.health; prev = who.health; return d >= min; }; };

export const NANDO_TYPES = {
  desafio: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko' || distXZ(f.pos, opp.pos) > a.range) { f.notify('ALVO LONGE DEMAIS'); return null; }
      if (opp.findBuff('desafiado')) { f.notify('JÁ ATIVO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('nando_chama', { restart: true, duration: a.windup + 0.2 });
      f.notify(a.label, true);
      tl.add(a.windup, () => {
        if (opp.state === 'ko') return;
        world.audio.play('fearGaze', { volume: 0.6, pitch: 1.2 });
        const buff = { type: 'desafiado', name: 'DESAFIADO', time: a.duration, duration: a.duration };
        opp.addBuff(buff);
        const levou = queda(f, 5);
        let t = 0, pulse = 0;
        world.addTicker({
          update(dt) {
            if (f.state === 'ko' || opp.state === 'ko') return true;
            if (levou()) { f.notify('ACEITOU, ENTÃO', true); return true; }
            if (world.cinematic) return false; // o prazo para no meio de uma cena
            t += dt;
            pulse -= dt;
            if (pulse <= 0) { // o cerco fecha em volta do alvo conforme o prazo acaba
              pulse = 0.45 - 0.3 * (t / a.duration);
              world.fx.ring(new THREE.Vector3(opp.pos.x, 0.06, opp.pos.z), { color: a.color, radius: 1.5 - 0.8 * (t / a.duration), life: 0.35, inner: 0.88 });
            }
            if (t < a.duration) return false;
            applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 0, hitstun: 0.3, reaction: false, ignoreInvuln: opp.state !== 'dodge', color: a.color, sound: 'fearGaze' });
            opp.drainEnergy(a.drain);
            if (opp.state !== 'ko') { opp.notify('FUGIU DO DESAFIO', true); if (opp.canAct() || opp.state === 'block') opp.stun(a.shame, 'stagger'); }
            world.fx.burst(opp.chestPos(), { count: 26, color: a.color, speed: 2.4, up: 1.4, life: 0.6, size: 0.18 });
            return true;
          },
          dispose() { opp.buffs = opp.buffs.filter((b) => b !== buff); },
        });
      });
      tl.end(a.windup + 0.2);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  bateAqui: {
    start(f, a, world) {
      const opp = f.opponent;
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('nando_bate', { restart: true, duration: 0.3 });
      f.notify('BATE AQUI', true);
      const buff = { type: 'bateAqui', takenMult: a.takenMult, time: a.duration, duration: a.duration };
      f.addBuff(buff);
      f.armorHits = (f.armorHits || 0) + 1; // o golpe entra, mas não tira ele da pose
      const levou = queda(f, 1.5);
      let t = 0, over = false;
      const end = () => { if (over) return; over = true; f.buffs = f.buffs.filter((b) => b !== buff); f.armorHits = 0; };
      return {
        update(dt) {
          t += dt;
          if (opp) f.yaw = yawTo(f.pos, opp.pos);
          if (over) return t >= 0.35;
          if (opp && opp.state !== 'ko' && levou() && distXZ(f.pos, opp.pos) <= a.reach) {
            end();
            t = 0;
            f.anim.play('host_laugh', { restart: true, duration: 0.5 });
            f.notify(a.label, true);
            const p = opp.chestPos();
            world.fx.tracer(f.chestPos(), p, { color: a.color, life: 0.25, width: 0.07 });
            world.fx.burst(p, { count: 34, color: a.color, speed: 3.6, up: 1, life: 0.6, size: 0.17, gravity: 5 });
            applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 0.4, hitstun: 0.4, reaction: false, ignoreInvuln: true, color: a.color, sound: 'bladeHit' });
            opp.drainEnergy(a.drain);
            if (opp.state !== 'ko') { opp.applyBleed(a.bleed, f); opp.cancelAction && opp.cancelAction(); opp.stun(a.stun, 'stagger'); }
            return false;
          }
          if (t < a.duration) return false;
          end();
          t = 0;
          f.notify('NINGUÉM TEVE CORAGEM', true);
          return false;
        },
        cancel: end,
      };
    },
  },

  apostaAlta: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      if (f.health <= a.stake + 5) { f.notify('SEM SALDO'); return null; }
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('nando_celular', { restart: true, duration: 0.45 });
      tl.add(0.25, () => {
        f.health -= a.stake;
        f.notify('APOSTEI TUDO', true);
        world.audio.play('ready', { volume: 0.6, pitch: 1.6 });
        world.fx.burst(f.chestPos(), { count: 14, color: 0xb0141a, speed: 2, life: 0.4, size: 0.14 });
        const g = grafico(world, f);
        const acertou = queda(opp, a.minHit);
        let t = 0, done = 0;
        world.addTicker({
          update(dt) {
            g.step(dt);
            if (done) { done += dt; g.fade(Math.min(1, (1.5 - done) / 0.4)); return done >= 1.5; }
            if (f.state === 'ko') return true;
            if (acertou()) {
              done = 1e-6; g.set(1);
              f.heal(a.stake * 2);
              f.addBuff({ type: 'emAlta', name: 'EM ALTA', mult: a.win.mult, affects: ['melee', 'ranged', 'ability'], time: a.win.time, duration: a.win.time });
              f.notify('LUCRO!', true);
              world.audio.play('powerUp', { volume: 0.5, pitch: 1.5 });
              notas(world, f.chestPos(), { count: 18 });
              return false;
            }
            if (world.cinematic) return false;
            t += dt;
            if (t < a.duration) return false;
            done = 1e-6; g.set(-1);
            f.notify('QUEBROU');
            return false;
          },
          dispose() { g.stop(); },
        });
      });
      tl.end(0.45);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  pelasCostas: {
    start(f, a, world) {
      const opp = f.opponent;
      if (!opp || opp.state === 'ko') return null;
      const spot = () => findSpotBehind(world.arena, { x: opp.pos.x, z: opp.pos.z, yaw: opp.yaw }, { distance: a.distance, radius: f.radius });
      const first = spot();
      if (!first) { f.notify('SEM ESPAÇO'); return null; }
      const tl = new Timeline();
      const back = a.vanish + a.gone;
      f.vel.set(0, 0, 0);
      f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('cast_up', { restart: true, duration: a.vanish + 0.1 });
      world.audio.play('swing', { volume: 0.6, pitch: 0.7 });
      notas(world, f.chestPos().setY(f.pos.y + 1.7), { count: 34 });
      tl.add(a.vanish, () => { f.setVisible(false); f.invuln = a.gone + 0.05; });
      tl.add(back, () => {
        const s = spot() || first;
        f.pos.set(s.x, Math.max(0, opp.pos.y), s.z);
        f.yaw = yawTo(f.pos, opp.pos);
        f.setVisible(true);
        if (f.rig.props.pistol) f.rig.showProp('pistol', true);
        f.anim.play('point', { restart: true, blend: 0.03, duration: a.aim + 0.4 });
        world.audio.play('reload', { volume: 0.5, pitch: 1.3 });
      });
      tl.add(back + a.aim, () => {
        const m = f.rig.muzzle;
        const from = m ? m.getWorldPosition(new THREE.Vector3()) : f.chestPos();
        const near = opp.state !== 'ko' && !opp.isInvulnerable() && distXZ(f.pos, opp.pos) - opp.radius <= a.range;
        const to = near ? opp.chestPos() : f.chestPos().addScaledVector(forwardFromYaw(f.yaw), a.range + 3);
        world.fx.flash(from, { color: 0xffd27a, size: 1.1, life: 0.07 });
        world.fx.tracer(from, to, { color: 0xffd27a, life: 0.11, width: 0.045 });
        world.audio.play('sniper', { volume: 0.8, pitch: 1.1 });
        if (near) applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 2.2, hitstun: 0.5, color: a.color, sound: 'impact', scale: 1.6, dir: forwardFromYaw(f.yaw) });
      });
      const guarda = () => { if (f.rig.props.pistol) f.rig.showProp('pistol', false); f.setVisible(true); };
      tl.add(back + a.aim + 0.3, guarda);
      tl.end(back + a.aim + 0.34);
      return { update: (dt) => tl.update(dt), cancel: guarda };
    },
  },

  calaEPega: {
    start(f, a, world) {
      const opp = f.opponent;
      const tl = new Timeline();
      f.vel.set(0, 0, 0);
      if (opp) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('throw_l', { restart: true, duration: a.windup + 0.26 });
      tl.add(a.windup, () => {
        const F = forwardFromYaw(f.yaw);
        notas(world, f.chestPos().addScaledVector(F, 0.6), { count: 30, dir: F });
        world.audio.play('swing', { volume: 0.8, pitch: 1.4 });
        f.vel.set(-F.x * a.back * 3, 0, -F.z * a.back * 3); // abre espaço
        if (!opp || opp.state === 'ko' || opp.isInvulnerable() || distXZ(f.pos, opp.pos) - opp.radius > a.range) return;
        const to = forwardFromYaw(yawTo(f.pos, opp.pos));
        if (F.x * to.x + F.z * to.z < Math.cos((a.arc / 2) * Math.PI / 180)) return;
        const res = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, knockback: 0.4, hitstun: 0.3, reaction: false, color: a.color, sound: 'punch' });
        if (typeof res === 'number' && res > 0 && opp.state !== 'ko') opp.stun(a.stun, 'stagger');
      });
      tl.end(a.windup + 0.26);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },
};
