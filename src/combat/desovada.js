// A ARANHA DESOVADA, a pequena da Floresta das Aranhas (pve/floresta.js; docs/FLORESTA-DAS-ARANHAS.md). Cânone: saltam em grupo,
// agarram numa parte do corpo e esperam as outras; as patas acabam em mãozinhas. PROPOSTA: a luz da lanterna as afasta, os números.
// Ronda por fora da luz → arma o bote → salta → agarra (quem arranca é o FlorestaAct) ou cai de costas e fica exposta.
// O modelo é do Blender (tools/blender/npc_desovada.py; as juntas em models/aranhaRig.js); sem ele, o de blocos daqui.
import * as THREE from 'three';
import { BloodZombie } from './npcs.js';
import { aranhaRig, posar } from '../models/aranhaRig.js';

export const DESOVADA = {
  name: 'ARANHA DESOVADA', hp: 45, duration: 12, speed: 3.6, radius: 0.42, height: 0.6, restY: 0,
  element: 'morte', fxColor: 0x8a8f86, poolColor: 0x0a080c, noPool: true, attacks: {},
  flee: 6.2, fear: 1.1,         // foge da luz a tantos m/s, por tantos s depois de sair dela
  reach: 3.4, crouch: 0.55,     // de onde salta e o aviso (o chiado) antes do salto
  leap: 0.4, hop: 0.9,          // o salto: s no ar e altura
  dazed: 1.3, again: 2.4,       // de costas no chão depois de errar; s até poder saltar de novo
};
// onde ela se prende: [lado, altura, frente] no corpo de quem ela agarrou
export const PEGAS = [[0.05, 1.28, -0.26], [0.2, 0.62, 0.12], [-0.24, 1.36, 0.02], [0, 0.98, 0.3], [-0.2, 0.42, -0.1], [0.26, 1.1, -0.05]];

let geo = null;
function pecas() {
  if (geo) return geo;
  const ball = (r, sx, sy, sz) => new THREE.SphereGeometry(r, 9, 7).scale(sx, sy, sz);
  const leg = new THREE.BufferGeometry(), parts = [];
  // a pata: sobe até o joelho, desce até o chão e acaba na mãozinha (palma e três dedos)
  const seg = (a, b, r0, r1) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); parts.push(g.toNonIndexed()); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  seg(V(0.08, 0.02, 0), V(0.3, 0.2, 0), 0.028, 0.022); seg(V(0.3, 0.2, 0), V(0.47, -0.16, 0), 0.022, 0.014);
  for (const z of [-0.045, 0, 0.045]) seg(V(0.46, -0.155, 0), V(0.56, -0.17, z), 0.012, 0.006);
  const pos = [], nor = [];
  for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose(); }
  leg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return (geo = { body: ball(0.13, 1, 0.75, 1.15), belly: ball(0.21, 1, 0.85, 1.2), eye: new THREE.SphereGeometry(0.017, 6, 5), leg });
}

export function buildDesovada() {
  const R = aranhaRig('desovada', 0.4, 0);
  if (R) return { root: R.root, spider: R, joints: { body: R.J.body, legs: null } };
  const G = pecas(), root = new THREE.Group(), body = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x5b5a55, roughness: 0.62 });
  const eye = new THREE.MeshBasicMaterial({ color: 0xd02838 });
  eye.userData.glow = true;
  const put = (g, m, x, y, z, to = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.userData.sharedGeometry = true; to.add(o); return o; };
  body.position.y = 0.18;
  root.add(body);
  put(G.body, skin, 0, 0, 0.12).castShadow = true;
  put(G.belly, skin, 0, 0.05, -0.2).castShadow = true;
  for (const [x, y, z] of [[-0.035, 0.03, 0.26], [0.035, 0.03, 0.26], [-0.075, 0.05, 0.235], [0.075, 0.05, 0.235]]) put(G.eye, eye, x, y, z);
  const legs = [];
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.02, 0, 0.16 - i * 0.075);
    const base = s > 0 ? -0.75 + i * 0.5 : Math.PI + 0.75 - i * 0.5; // abertas em leque
    hip.rotation.y = base;
    put(G.leg, skin, 0, 0, 0, hip);
    body.add(hip);
    legs.push({ hip, base, s, i });
  }
  return { root, joints: { body, legs } };
}

export class Desovada extends BloodZombie {
  configFor() { return DESOVADA; }
  buildModel() { this.isMarionette = false; this.strong = false; this.side = Math.random() < 0.5 ? 1 : -1; this.cd = 0.8 + Math.random(); return buildDesovada(); }
  restY() { return 0; }
  bob() { return 0; }
  riseTime() { return 0.45; }
  // sai do escuro rente ao chão
  risePose(k) { const r = this.model.root; r.position.set(this.pos.x, -0.35 * (1 - k), this.pos.z); }
  // morta: encolhe as patas e vira uma poça de lodo (cânone)
  vanishPose(k) {
    const r = this.model.root;
    if (this.state !== 'die') { r.position.y = -0.5 * k; return; }
    r.position.y = this.pos.y * (1 - k) + 0.02;
    r.scale.set(1 + k * 0.7, Math.max(0.05, 1 - k), 1 + k * 0.7);
    if (this.melted) return;
    this.melted = true;
    this.world.fx.burst(new THREE.Vector3(this.pos.x, 0.15, this.pos.z), { count: 12, color: 0x15121a, speed: 1.6, up: 1.4, life: 0.5, size: 0.14, gravity: 8 });
  }
  get awake() { return this.alive && !['rise', 'leave', 'die'].includes(this.state); }

  get semFoco() { return true; } // pequena demais para puxar a câmera ou a mira
  // foge da luz? a que vai morder o gerador do pátio, não
  foge() { return !this.bold && this.act.patio?.sabota !== this && this.act.lit(this.pos); }
  release() { this.host = null; } // (a base solta quem segura ao morrer: aqui é ela que se solta)
  hitBy(attacker, dmg, info) {
    if (this.host && attacker === this.host && !info?.arranca) return; // quem está com ela no corpo não se acerta: tem de arrancar
    if (this.state === 'cling') { const h = this.host; super.hitBy(attacker, dmg, info); if (this.awake && h) this.cai(h); return; }
    super.hitBy(attacker, dmg, info);
  }
  // sai voando do corpo e cai de costas
  cai(h) {
    const a = h.yaw + Math.PI * (0.5 + (this.slot || 0) * 0.37);
    this.host = null;
    this.push = { x: Math.sin(a) * 6, z: Math.cos(a) * 6, t: 0.3 };
    this.fall(DESOVADA.dazed);
  }
  fall(t) { this.dazeT = t; this.cd = DESOVADA.again; this.setState('daze'); }

  update(dt) {
    if (!this.alive) return;
    if (this.frozen || !this.act || !this.awake) { super.update(dt); return; }
    const C = DESOVADA, A = this.act, px = this.pos.x, pz = this.pos.z;
    this.t += dt; this.stateT += dt;
    if (this.flash > 0) this.flash -= dt;
    this.cd = Math.max(0, this.cd - dt);
    if (this.state === 'cling') {
      const h = this.host;
      if (!h || h.state === 'ko') { if (h) this.cai(h); else this.setState('chase'); } else {
        const [x, y, z] = this.pega || PEGAS[this.slot % PEGAS.length], s = Math.sin(h.yaw), c = Math.cos(h.yaw), k = h.size || 1;
        this.pos.set(h.pos.x + (c * x + s * z) * k, h.pos.y + y * k, h.pos.z + (-s * x + c * z) * k);
        this.yaw = Math.atan2(h.pos.x - this.pos.x, h.pos.z - this.pos.z);
      }
      this.model.root.position.copy(this.pos);
      this.pose();
      return;
    }
    const tg = this.target = A.preyFor(this);
    if (tg && this.state === 'chase') this.ronda(dt, tg);
    else if (tg && this.state === 'crouch') {
      this.yaw = Math.atan2(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z);
      if (this.foge()) this.assusta();
      else if (this.stateT >= C.crouch) {
        const d = Math.max(0.1, Math.hypot(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z)), v = Math.min(13, (d + 0.2) / C.leap);
        this.jump = { x: Math.sin(this.yaw) * v + (tg.vel?.x || 0) * 0.7, z: Math.cos(this.yaw) * v + (tg.vel?.z || 0) * 0.7 };
        this.setState('leap');
      }
    } else if (this.state === 'leap') this.salta(dt, tg);
    else if (this.state === 'daze') {
      if (this.push) { this.pos.x += this.push.x * dt; this.pos.z += this.push.z * dt; if ((this.push.t -= dt) <= 0) this.push = null; }
      this.pos.y = Math.max(0, this.pos.y - 7 * dt);
      if (this.stateT >= this.dazeT) this.setState('chase');
    } else if (this.state !== 'chase') this.setState('chase');
    this.finishTick(px, pz);
    this.model.root.position.y = this.pos.y;
  }

  assusta() { if (!(this.fear > 0)) this.world.audio.at(this.pos, () => this.world.audio.play('skitter', { volume: 0.7, pitch: 1.2 })); this.fear = DESOVADA.fear; this.setState('chase'); }

  ronda(dt, tg) {
    const C = DESOVADA, A = this.act, dx = tg.pos.x - this.pos.x, dz = tg.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
    if (this.foge()) this.assusta();
    this.fear = Math.max(0, (this.fear || 0) - dt);
    let gx, gz, v = this.cfg.speed;
    if (this.fear > 0) { // foge para fora do facho: para o lado e para trás
      gx = -dx / d + (-dz / d) * this.side * 1.4; gz = -dz / d + (dx / d) * this.side * 1.4; v = C.flee;
      if (d > 13) this.fear = 0;
    } else {
      if (d < C.reach && this.cd <= 0 && A.podeSaltar(this)) {
        this.setState('crouch');
        this.world.audio.at(this.pos, () => this.world.audio.play('skitter', { volume: 1, pitch: 0.7 }));
        return;
      }
      // dá a volta por fora da luz: mira um ponto nas costas de quem ela caça
      const back = tg.yaw + Math.PI + this.side * 0.75, r = this.cd > 0 ? 4.4 : 1.8, lead = tg.vel ? 0.45 : 0; // mira onde a pessoa vai estar: quem corre reto também é alcançado
      gx = tg.pos.x + (tg.vel?.x || 0) * lead + Math.sin(back) * r - this.pos.x; gz = tg.pos.z + (tg.vel?.z || 0) * lead + Math.cos(back) * r - this.pos.z;
      if (Math.hypot(gx, gz) < 0.4) { this.yaw = Math.atan2(dx, dz); return; }
      if (this.bold || d > 3.6) v *= tg.vel && Math.hypot(tg.vel.x, tg.vel.z) > 3 ? 2.6 : 2.2; // quem foge não deixa para trás: elas disparam
      // o rumo que passaria por cima da pessoa vira contorno
      if (d < 3.2 && (gx * dx + gz * dz) / (Math.hypot(gx, gz) * d) > 0.75) { gx = -dz * this.side; gz = dx * this.side; }
    }
    // não anda em cima das outras
    for (const o of A.vivas()) if (o !== this && o.state === 'chase') { const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, q = Math.hypot(ox, oz); if (q < 0.9 && q > 0.01) { gx += (ox / q) * 1.2; gz += (oz / q) * 1.2; } }
    const l = Math.hypot(gx, gz) || 1;
    this.yaw = Math.atan2(gx, gz);
    this.pos.x += (gx / l) * v * dt;
    this.pos.z += (gz / l) * v * dt;
  }

  salta(dt, tg) {
    const C = DESOVADA, k = Math.min(1, this.stateT / C.leap);
    this.pos.x += this.jump.x * dt; this.pos.z += this.jump.z * dt;
    this.pos.y = Math.sin(k * Math.PI) * C.hop;
    if (tg && Math.hypot(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z) < 0.75 && Math.abs(tg.pos.y - this.pos.y) < 1.5) {
      const r = this.act.agarra(this, tg);
      if (r === 'pegou') { this.setState('cling'); return; }
      if (r === 'barrou') { this.push = { x: -this.jump.x * 0.5, z: -this.jump.z * 0.5, t: 0.25 }; this.fall(C.dazed); return; }
    }
    if (k >= 1) { this.pos.y = 0; this.fall(C.dazed * 0.6); }
  }

  pose() {
    const { root, joints: J } = this.model, st = this.state, t = this.t;
    if (this.model.spider) { this.posa3d(root, st, t); this.updateFlash(); return; }
    if (!J.legs) return;
    const cling = st === 'cling', daze = st === 'daze', leap = st === 'leap', low = st === 'crouch';
    root.rotation.set(cling ? -1.25 : daze ? Math.PI : 0, this.yaw, 0, 'YXZ');
    J.body.position.y = daze ? -0.12 : low ? 0.1 : cling ? 0.06 : 0.18 + Math.sin(this.gait * 9) * 0.012;
    J.body.rotation.x = low ? -0.3 : leap ? -0.35 : 0;
    for (const L of J.legs) {
      const ph = this.gait * 9 + (L.i % 2 ? 0 : Math.PI) + (L.s > 0 ? 0 : Math.PI);
      const walk = st === 'chase' || st === 'rise' ? 1 : 0;
      L.hip.rotation.y = L.base + Math.sin(ph) * 0.28 * walk + (daze ? Math.sin(t * 13 + L.i * 2 + L.s) * 0.2 : 0);
      L.hip.rotation.z = Math.max(0, Math.cos(ph)) * 0.35 * walk + (leap ? 0.55 : 0) + (cling ? -0.55 + Math.sin(t * 9 + L.i) * 0.08 : 0) + (daze ? 0.3 + Math.sin(t * 17 + L.i) * 0.25 : 0) + (low && L.i === 0 ? 0.7 : 0);
    }
    this.updateFlash();
  }
  // o modelo de verdade: no corpo de alguém ela se deita de barriga para a pessoa e fecha as mãozinhas em volta
  posa3d(root, st, t) {
    const cling = st === 'cling', daze = st === 'daze', leap = st === 'leap', low = st === 'crouch', S = this.model.spider;
    root.rotation.set(cling ? -1.25 : daze ? Math.PI : 0, this.yaw, 0, 'YXZ');
    S.scene.position.set(0, daze ? -0.5 : cling ? -0.24 : 0, cling ? 0.12 : 0);
    posar(S, {
      t: t + this.seed, ph: this.gait * 8, walk: st === 'chase' || st === 'rise' ? 1 : 0, low: low ? 0.5 : 0, tilt: leap ? -0.35 : low ? -0.25 : 0,
      jaw: leap || cling ? 0.75 : 0.35 + Math.sin(t * 5) * 0.1,
      legs: (l) => (cling ? { lift: -0.75 + Math.sin(t * 9 + l.i) * 0.08, k: 1 } : daze ? { lift: -0.5 + Math.sin(t * 17 + l.i * 2 + l.s) * 0.4, swing: Math.sin(t * 13 + l.i) * 0.3, k: 1 }
        : leap ? { lift: l.i < 2 ? 0.85 : -0.25, swing: l.i < 2 ? 0.35 : -0.35, k: 1 } : low && l.i === 0 ? { lift: 0.95, k: 1 } : null),
    });
  }
}
