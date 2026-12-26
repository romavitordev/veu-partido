// A ARANHA ADULTA da Floresta (do tamanho de gente; docs/FLORESTA-DAS-ARANHAS.md) e o corpo de luta da ARACNASITA (quem anda e bate é
// pve/florestaChefe.js). Pedido do dono: "aranhas do tamanho de um humano", que levantam as patas da frente e batem no chão. Os
// avisos no chão são os Golpes do ato (pve/cavernaGolpes.js), iguais aos dos chefes. PROPOSTA: os números e a teia que prende os pés.
import * as THREE from 'three';
import { BloodZombie } from './npcs.js';
import { buildDesovada } from './desovada.js';
import { Passada, aranhaRig, posar } from '../models/aranhaRig.js';

export const ADULTA = {
  name: 'ARANHA ADULTA', hp: 320, duration: 12, speed: 3.5, radius: 0.8, height: 1.5, restY: 0,
  element: 'morte', fxColor: 0x8a8f86, poolColor: 0x0a080c, noPool: true,
  attacks: { bite: { windup: 0.5, active: 0.18, recovery: 0.6, range: 2.7, arc: 120, damage: 17, cd: 2.4, knockback: 2.4 } }, firstCd: { bite: 1.2 },
  slam: { first: 2, every: 5.2, near: 4.6, wind: 0.95, bote: 0.18, mao: 1.25, r: 2.1, ahead: 1.9, dmg: 0.15, stun: 0.6, rest: 0.8 }, // bote: s da investida que põe as mãos no meio do círculo; mao: m do corpo até elas
  web: { first: 4, every: 8.5, from: 3.6, to: 11, wind: 0.85, len: 11, half: 0.7, dmg: 0.03, hold: 1.7, rest: 0.6, vel: 15 },
};

// 0..1 da investida: começa `bote` s antes do dano e acaba nele
export const bote = (t, S) => Math.min(1, Math.max(0, (t - S.wind + S.bote) / S.bote));

export class AranhaAdulta extends BloodZombie {
  configFor() { return { ...ADULTA, attacks: { bite: { ...ADULTA.attacks.bite } } }; }
  buildModel() {
    this.isMarionette = false; this.strong = true;
    this.slamCd = ADULTA.slam.first + Math.random() * 1.5; this.webCd = ADULTA.web.first + Math.random() * 3;
    const R = aranhaRig('aranha_adulta', 1);
    if (R) return { root: R.root, spider: R, joints: { body: R.J.body } };
    const D = buildDesovada(); // sem o .glb: a pequena, aumentada
    D.root.children[0]?.scale.setScalar(2.4);
    return { root: D.root, joints: { body: D.joints.body } };
  }
  restY() { return 0; }
  bob() { return 0; }
  riseTime() { return 1.0; }
  // desce de uma árvore por um fio
  risePose(k) {
    const y = 6.5 * (1 - k) ** 1.6;
    this.model.root.position.set(this.pos.x, y, this.pos.z);
    this.model.joints.body.rotation.x = 0;
    if (k > 0.93 && !this.landed) { this.landed = true; this.world.audio.at(this.pos, () => this.world.audio.play('impact', { volume: 0.7, pitch: 0.8 })); this.poeira(10); }
  }
  poeira(n) { this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.2, this.pos.z), { count: n, color: 0x4a4236, kind: 'smoke', speed: 2.2, up: 0.8, life: 0.7, size: 0.5, grow: 1 }); }
  vanishPose(k) {
    const r = this.model.root;
    if (this.state !== 'die') { r.position.y = 6 * k; return; } // vai embora: sobe pelo fio
    r.scale.set(1 + k * 0.35, Math.max(0.05, 1 - k * 0.95), 1 + k * 0.35);
    if (this.melted) return;
    this.melted = true;
    this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.4, this.pos.z), { count: 26, color: 0x15121a, speed: 3, up: 2, life: 0.7, size: 0.2, gravity: 8 });
  }
  get awake() { return this.alive && !['rise', 'leave', 'die'].includes(this.state); }
  get semFoco() { return !this.awake; }
  swingFx(a) { this.world.fx.slash(new THREE.Vector3(this.pos.x, 0.9, this.pos.z), this.yaw, { color: 0x2a2c28, radius: a.range, arc: 1.6, life: 0.2, width: 0.3, roll: 0.2 }); }
  attackSound() { return 'bloodClaw'; }
  // sem isto valia a escolha do Zumbi de Sangue, que pede uma garra que ela não tem: dava erro, e a aranha sumia do jogo ao perseguir
  pickAttack(d) { return d < this.cfg.attacks.bite.range - 0.2 && this.cds.bite <= 0 ? 'bite' : null; }

  update(dt) {
    if (!this.alive) return;
    if (!this.awake) this.larga();
    if (!this.awake || this.frozen || !this.act) { super.update(dt); return; }
    this.slamCd -= dt; this.webCd -= dt;
    if (!this.own && this.state === 'chase') this.escolhe();
    if (!this.own) { super.update(dt); return; }
    const px = this.pos.x, pz = this.pos.z;
    this.t += dt;
    if (this.flash > 0) this.flash -= dt;
    this.golpeia(dt);
    this.finishTick(px, pz);
  }
  escolhe() {
    const tg = this.act.preyFor(this), C = ADULTA;
    if (!tg) return;
    const d = Math.hypot(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z), G = this.act.golpes;
    this.yaw = Math.atan2(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z);
    if (this.slamCd <= 0 && d < C.slam.near) {
      const S = C.slam, a = Math.min(d, S.ahead + 1.4);
      this.own = { kind: 'slam', t: 0, end: S.wind + S.rest, vai: Math.max(0, a - S.mao) };
      this.own.o = G.add({ shape: 'circle', ver: 'corpo', x: this.pos.x + Math.sin(this.yaw) * a, z: this.pos.z + Math.cos(this.yaw) * a, r: S.r, wind: S.wind, dmg: S.dmg, stun: S.stun, onFire: () => { this.own.o = null; this.poeira(18); this.world.audio.at(this.pos, () => this.world.audio.play('impact', { volume: 1, pitch: 0.7 })); this.act.tremorPerto(this.pos, 0.3); } });
      this.slamCd = S.every;
      this.world.audio.at(this.pos, () => this.world.audio.play('skitter', { volume: 1, pitch: 0.55 }));
    } else if (this.webCd <= 0 && d > C.web.from && d < C.web.to) {
      const S = C.web;
      this.own = { kind: 'web', t: 0, end: S.wind + S.rest };
      this.own.o = G.add({ shape: 'strip', ver: 'corpo', x: this.pos.x, z: this.pos.z, yaw: this.yaw, len: S.len, half: S.half, wind: S.wind, dmg: S.dmg, stun: 0, color: 0xdfe6e8, ghost: true, onFire: () => { // a faixa só avisa: quem prende é a bola de teia que voa por ela
        this.own.o = null; const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
        this.world.audio.at(this.pos, () => this.world.audio.play('whip', { volume: 0.9, pitch: 1.2 }));
        this.act.bolaDeTeia(new THREE.Vector3(this.pos.x + s * 0.7, 1.3, this.pos.z + c * 0.7), { x: this.pos.x + s * S.len, y: 0.7, z: this.pos.z + c * S.len }, S.vel, S.half, (p) => { this.act.golpes.hurt(p, S.dmg, { stun: 0 }); this.act.prende(p, S.hold); });
      } });
      this.webCd = S.every;
      this.world.audio.at(this.pos, () => this.world.audio.play('whip', { volume: 0.5, pitch: 1.5 }));
    }
  }
  golpeia(dt) {
    const O = this.own, S = ADULTA.slam;
    if (O.kind === 'slam') { // a investida: chega com as mãos no meio da marca na hora do dano
      const d = (bote(O.t + dt, S) - bote(O.t, S)) * O.vai;
      this.pos.x += Math.sin(this.yaw) * d; this.pos.z += Math.cos(this.yaw) * d;
    }
    if ((O.t += dt) >= O.end) { this.own = null; if (this.state !== 'chase') this.setState('chase'); }
  }
  larga() { if (this.own?.o) this.act?.golpes.drop(this.own.o); this.own = null; }
  kill() { this.larga(); super.kill(); }

  pose() {
    this.model.root.rotation.y = this.yaw;
    const S = this.model.spider;
    if (!S) { this.updateFlash(); return; }
    const W = this.state === 'rise' ? null : (this.passada ||= new Passada(S, { alto: 0.26 }));
    W?.update(1 / 60, this.pos, this.yaw);
    const O = this.own, a = this.state === 'attack' ? this.atk : null, rise = this.state === 'rise';
    const slam = O?.kind === 'slam' ? (bote(O.t, ADULTA.slam) > 0.45 ? -0.35 : Math.min(1, O.t / 0.55)) : 0, bite = a ? (this.stateT < a.windup ? this.stateT / a.windup : -0.6) : 0, web = O?.kind === 'web' && O.o;
    posar(S, {
      passada: W, t: this.t + this.seed, ph: this.gait * 3.1, walk: this.state === 'chase' && !O ? 1 : 0, dt: 1 / 60, fast: slam < 0 || bite < 0 ? 30 : 12,
      low: web ? 0.35 : bite < 0 ? 0.25 : 0, tilt: slam > 0 ? -0.34 * slam : slam < 0 ? 0.16 : bite * -0.25, hx: bite > 0 ? -0.3 * bite : bite < 0 ? 0.35 : 0, jaw: bite || web ? 0.85 : 0.35, belly: web ? 0.7 : 0,
      legs: (l) => (rise ? { lift: -0.5, bend: 0.5, k: 1 } : slam && l.i === 0 ? { lift: slam > 0 ? 1.15 * slam : 0.12, bend: slam > 0 ? 0.35 : -0.1, swing: 0.35, k: 1 } : slam > 0 && l.i === 1 ? { lift: 0.35 * slam, k: 0.6 } : bite && l.i === 0 ? { lift: bite > 0 ? 0.5 * bite : 0.05, swing: 0.3, k: 1 } : null),
    });
    this.updateFlash();
  }
}

// a ARACNASITA na luta: o alvo dos golpes e o andar. O corpo que se vê e os golpes são da fase (pve/florestaChefe.js)
export class AracnasitaFoe extends BloodZombie {
  configFor() { return { name: 'A ARACNASITA', hp: 2600, duration: 12, speed: 3.1, radius: 1.7, height: 3.4, restY: 0, element: 'morte', fxColor: 0xc02a20, poolColor: 0x0a080c, noPool: true, attacks: {} }; }
  buildModel() { this.isMarionette = false; this.strong = true; this.noLeave = true; const root = new THREE.Group(), body = new THREE.Group(); root.add(body); return { root, joints: { body } }; }
  restY() { return 0; }
  bob() { return 0; }
  riseTime() { return 0.01; }
  risePose() {}
  vanishPose() {}
  pickAttack() { return null; }
  stepSpeed(d) { return d > 4.6 ? this.cfg.speed * (d > 9 ? 1.5 : 1) : 0; } // as patas da frente alcançam: ela não sobe em cima de ninguém
  pose() {}
}
