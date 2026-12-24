// AS PLANTAS DA FAZENDEIRA (dono, 2026-12-23): "a fazendeira pedir algumas plantas das plantações, o player deve ir em diferentes
// hortas que já existem no mapa e puxar a planta da terra, segurando RT andando para trás e depois pedira para clicar Bolinha
// rapidamente até arrancar". As hortas: as duas plantações ao norte e o canteiro da estufa do Doutor. Em troca, a CESTA: +10% de
// vida até o fim da fase, para o grupo todo. PROPOSTA: as falas, o prêmio e quais plantas são.
import * as THREE from 'three';
import { tPhrase } from '../i18n/index.js';
import { actionLabel, deviceOf } from '../ui/labels.js';
import { resolveBody } from '../combat/positioning.js';

const tv = (text) => tPhrase('sb3.', text);
export const HORTA = {
  reach: 1.7,
  byDiff: { easy: 3, normal: 3, hard: 4, superhard: 5, annihilation: 5 },
  life: 1.1, // a cesta
  pull: 1.2, // s andando para trás até a raiz afrouxar
  slack: 0.9, // sem puxar, volta a este ritmo (fração/s)
  taps: 10, leak: 0.7, // apertos para arrancar, e quantos se perdem por segundo parado
  near: 0.95, far: 1.7, // a distância do corpo à planta no começo e no fim do puxão
};
// as três hortas primeiro; as extras das dificuldades altas voltam para as plantações grandes
export const HORTA_SPOTS = [
  { kind: 'milho', x: -20.5, z: -28.2 },
  { kind: 'trigo', x: -0.9, z: -29.2 },
  { kind: 'beterraba', x: -31.5, z: 27.5, bed: true },
  { kind: 'milho', x: -24.4, z: -28.2 },
  { kind: 'trigo', x: -1.7, z: -33 },
];
export const plantCount = (difficulty) => HORTA.byDiff[difficulty] || 3;

// O PUXÃO, sem tela (tests/hortas.test.js): 'puxar' (segurar e andar para trás) → 'arrancar' (apertar rápido) → 'saiu' | 'largou'
export class PullRules {
  constructor({ pull = HORTA.pull, taps = HORTA.taps } = {}) { Object.assign(this, { pull, taps, phase: 'puxar', k: 0, n: 0, idle: 0 }); }
  step(dt, { hold = false, back = 0, tap = false } = {}) {
    if (this.phase === 'puxar') {
      if (hold && back > 0.35) this.k = Math.min(1, this.k + (dt * Math.min(1, back)) / this.pull);
      else this.k = Math.max(0, this.k - dt * HORTA.slack);
      this.idle = hold ? 0 : this.idle + dt; // soltou o botão: um instante de tolerância
      if (this.k >= 1) { this.phase = 'arrancar'; this.idle = 0; } else if (this.idle > 0.35) this.phase = 'largou';
    } else if (this.phase === 'arrancar') {
      if (tap) { this.n += 1; this.idle = 0; } else { this.idle += dt; this.n = Math.max(0, this.n - dt * HORTA.leak); }
      if (this.n >= this.taps) this.phase = 'saiu';
      else if (this.idle > 4) this.phase = 'largou'; // foi embora do controle
    }
    return this.phase;
  }
}

// ---------------------------------------------------------------- as plantas (a raiz fica embaixo da terra até sair)
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
// uma folha comprida que sobe e cai para fora
function blade(len, w, droop, mat) {
  const g = new THREE.PlaneGeometry(w, len, 2, 7);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = (p.getY(i) + len / 2) / len, side = p.getX(i) / (w / 2);
    p.setXYZ(i, (side * w * Math.sin(Math.PI * (0.12 + 0.88 * v)) * 0.5), len * (v - droop * v * v * 0.75), len * droop * v * v + Math.abs(side) * w * 0.18);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}
function buildPlant(kind) {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; };
  const ring = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2, i); };
  const root = M(0x8a6a48);
  if (kind === 'milho') {
    const leaf = M(0x4fa878, { side: THREE.DoubleSide }), husk = M(0xa9bf5c);
    add(new THREE.CylinderGeometry(0.03, 0.05, 1.7, 7), M(0x5fb585), 0, 0.85, 0);
    ring(6, (a, i) => { const b = blade(0.85, 0.13, 0.75, leaf); b.position.y = 0.3 + i * 0.19; b.rotation.y = a * 2.4; g.add(b); });
    for (const s of [-1, 1]) { // as espigas
      add(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), M(0xf4c93a), s * 0.1, 1.02 + s * 0.12, 0.03, 0, -s * 0.35);
      add(new THREE.ConeGeometry(0.085, 0.22, 7), husk, s * 0.075, 0.92 + s * 0.12, 0.03, Math.PI, -s * 0.35);
    }
    ring(5, (a) => add(new THREE.CylinderGeometry(0.008, 0.014, 0.3, 4), M(0xd8b25a), Math.cos(a) * 0.05, 1.8, Math.sin(a) * 0.05, Math.sin(a) * 0.4, -Math.cos(a) * 0.4)); // o pendão
  } else if (kind === 'trigo') {
    const stem = M(0xcfa748), ear = M(0xe9c25a);
    ring(11, (a, i) => {
      const r = i % 2 ? 0.05 : 0.11, h = 0.85 + (i % 3) * 0.09, t = 0.16 + (i % 2 ? 0 : 0.12);
      add(new THREE.CylinderGeometry(0.01, 0.014, h, 4), stem, Math.cos(a) * (r + t * h * 0.5), h / 2, Math.sin(a) * (r + t * h * 0.5), Math.sin(a) * t, -Math.cos(a) * t);
      add(new THREE.CapsuleGeometry(0.032, 0.15, 3, 6), ear, Math.cos(a) * (r + t * h * 1.05), h + 0.06, Math.sin(a) * (r + t * h * 1.05), Math.sin(a) * t * 1.6, -Math.cos(a) * t * 1.6);
    });
    ring(4, (a) => { const b = blade(0.6, 0.06, 0.6, M(0xb7a748, { side: THREE.DoubleSide })); b.rotation.y = a; g.add(b); });
  } else {
    const leaf = M(0x3f7d3a, { side: THREE.DoubleSide }), vein = M(0xb02a5e);
    ring(8, (a, i) => {
      const b = blade(0.62 + (i % 3) * 0.08, 0.24, 0.5, leaf);
      b.rotation.y = a; b.position.set(Math.sin(a) * 0.05, 0.1, Math.cos(a) * 0.05); g.add(b);
      add(new THREE.CylinderGeometry(0.012, 0.02, 0.3, 5), vein, Math.sin(a) * 0.07, 0.14, Math.cos(a) * 0.07, 0.2 * Math.cos(a), -0.2 * Math.sin(a));
    });
    const bulb = add(new THREE.SphereGeometry(0.19, 14, 10), M(0x8a1f4a, { roughness: 0.6 }), 0, -0.13, 0);
    bulb.scale.set(1, 1.05, 1);
    add(new THREE.ConeGeometry(0.07, 0.34, 8), M(0x8a1f4a), 0, -0.42, 0, Math.PI);
  }
  if (kind !== 'beterraba') {
    add(new THREE.SphereGeometry(0.15, 9, 7), M(0x4a3222, { roughness: 1 }), 0, -0.12, 0).scale.set(1.15, 0.8, 1.15); // o torrão
    ring(9, (a, i) => add(new THREE.CylinderGeometry(0.014, 0.003, 0.3 + (i % 3) * 0.07, 4), root, Math.cos(a) * 0.11, -0.3, Math.sin(a) * 0.11, -Math.sin(a) * 0.45, Math.cos(a) * 0.45));
  }
  return g;
}

// ---------------------------------------------------------------- no vilarejo
export class Hortas {
  constructor(vila) {
    this.v = vila;
    this.d = vila.d;
    this.w = vila.w;
    const run = this.d.run || {};
    this.n = plantCount(run.difficulty);
    this.got = new Set(run.santoBercoPlantas || []); // quais já saíram (cada uma fica no seu lugar)
    this.done = !!run.santoBercoCesta;
    this.on = this.done || this.got.size > 0 || !!run.santoBercoPlantasPedidas;
    this.closed = vila.closed; // de luto, ela não pede nada
    this.flying = [];
    this.group = new THREE.Group();
    vila.group.add(this.group);
    this.plants = [];
    if (!this.done && !this.closed) this.build();
    this.askFarmer();
  }

  build() {
    this.haloM = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.5, depthWrite: false }); // sem aditivo (chão claro)
    HORTA_SPOTS.slice(0, this.n).forEach((q, i) => {
      const pos = new THREE.Vector3(q.x, this.v.groundAt(q.x, q.z), q.z);
      if (q.bed) this.bed(pos);
      const g = buildPlant(q.kind);
      g.position.copy(pos);
      g.scale.setScalar(q.kind === 'beterraba' ? 1.35 : 1.15);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), this.haloM);
      halo.rotation.x = -Math.PI / 2;
      halo.position.copy(pos).y += 0.09;
      this.group.add(g, halo);
      this.plants.push({ i, g, halo, pos, by: null, taken: this.got.has(i) });
    });
  }

  // o canteiro da estufa: a terra com a borda de madeira e as outras beterrabas da fileira
  bed(pos) {
    const b = new THREE.Group();
    const box = (w, h, dd, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), mat); o.position.set(x, y, z); o.receiveShadow = o.castShadow = true; b.add(o); };
    const soil = M(0x4a3222, { roughness: 1 }), wood = M(0x7a5632);
    box(3.6, 0.3, 1.2, soil, 0, -0.09, 0);
    for (const s of [-1, 1]) { box(3.76, 0.36, 0.09, wood, 0, -0.08, s * 0.64); box(0.09, 0.36, 1.3, wood, s * 1.84, -0.08, 0); }
    for (const x of [-1.4, -0.75, 0.75, 1.4]) { const p = buildPlant('beterraba'); p.position.set(x, 0.05, 0.12 * Math.sin(x * 9)); p.rotation.y = x * 5; p.scale.setScalar(0.95); b.add(p); }
    b.position.copy(pos);
    b.rotation.y = 0.615; // paralelo à parede da estufa
    this.group.add(b);
  }

  // o que a Fazendeira tem a dizer agora
  askFarmer() {
    const F = this.d.farm;
    if (!F) return;
    F.remind = F.say = null;
    if (this.closed || this.done) return;
    const id = !this.on ? 'pede' : this.ready() ? 'plantas' : null;
    F.say = id ? { scene: `santo_berco_vila_fazendeira_${id}`, main: false } : null;
    F.remind = this.on && !id ? 'santo_berco_vila_fazendeira_lembra' : null;
  }

  ready() { return this.on && !this.done && this.got.size >= this.n; }

  onTalked(scene) {
    if (scene === 'santo_berco_vila_fazendeira_pede') {
      this.on = true;
      this.save({ santoBercoPlantasPedidas: true });
      this.d.pveHud?.hint(tv('Perto da planta, segure o botão e ande para trás; quando a raiz afrouxar, aperte rápido'));
      this.d.hintT = 8;
    } else if (scene === 'santo_berco_vila_fazendeira_plantas') {
      this.done = true;
      this.save({ santoBercoCesta: true });
      this.d.applyPlayerMods?.(); // a vida a mais já vale (Dungeon.modsFor)
      this.d.hud.callout(tv('CESTA DA FAZENDA: +10% DE VIDA ATÉ O FIM DA FASE'), '#ffd36a');
      this.d.audio?.play('pickup');
      this.v.favorPaid('fazendeira'); // a sopa fica pronta na Taverna
    }
    this.askFarmer();
    this.task();
  }

  save(o) { if (this.d.run) { Object.assign(this.d.run, o); this.d.onCheckpoint?.(); } }

  task() {
    const T = this.v.tasks;
    if (!T || !this.on || this.closed) return;
    const find = tv('Arranque as plantas das hortas para a Fazendeira');
    const text = this.done ? find : this.ready() ? tv('Leve as plantas à Fazendeira') : `${find} (${this.got.size}/${this.n})`;
    const q = T.tasks.find((x) => x.id === 'sb_vila_plantas');
    if (q) q.text = text; else T.add({ id: 'sb_vila_plantas', text, kind: 'optional' });
    if (this.done) T.complete('sb_vila_plantas');
    T.render?.();
  }

  // perto de uma planta: o aviso; segurou o botão de defesa, o puxão começa (Dungeon.update, uma vez por jogador)
  input(V, able) {
    if (!this.on || this.done || V.busy || V.passing || !able) return;
    const p = V.p;
    const P = this.plants.find((q) => !q.taken && !q.by && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < HORTA.reach);
    if (!P) return;
    V.prompt.show(P.pos, P.pos.y + 2.1, `${this.key(V, 'block')}|${tv('Segure e ande para trás')}`);
    if (V.inp.held.block) this.start(V, P);
  }
  key(V, a) { return actionLabel(V.i, a, deviceOf(V.inp.source)); }

  start(V, P) {
    const p = V.p;
    P.by = p;
    P.phase = 'puxar';
    const R = new PullRules();
    const yaw = Math.atan2(P.pos.x - p.pos.x, P.pos.z - p.pos.z);
    p.cancelAction?.();
    p.setState('intro');
    p.anim.play('planta_puxa', { restart: true, blend: 0.18 });
    this.d.audio?.play('creak', { volume: 0.4, pitch: 1.2 });
    let phase = 'puxar', dist = Math.max(HORTA.near, Math.hypot(P.pos.x - p.pos.x, P.pos.z - p.pos.z)), jolt = 0;
    const end = () => { V.busy = null; P.by = null; V.prompt.hide(); };
    V.busy = (dt, inp) => {
      if (p.state !== 'intro') { end(); this.settle(P); return; } // apanhou ou caiu no meio
      const tap = !!inp.pressed.physical;
      const now = R.step(dt, { hold: !!inp.held.block, back: -inp.moveY, tap });
      if (tap && phase === 'arrancar') {
        jolt = 1;
        this.d.audio?.play('impact', { volume: 0.4, pitch: 0.7 + R.n * 0.05 });
        this.w.fx.burst(new THREE.Vector3(P.pos.x, P.pos.y + 0.1, P.pos.z), { count: 5, color: 0x5a3e2a, kind: 'smoke', speed: 1.4, up: 1.6, life: 0.5, size: 0.16 });
      }
      jolt = Math.max(0, jolt - dt * 6);
      if (now !== phase) {
        phase = P.phase = now;
        if (now === 'arrancar') { p.anim.play('planta_tranco', { blend: 0.15 }); this.d.audio?.play('confirm', { volume: 0.6 }); V.inp.pressed = {}; }
        if (now === 'saiu') { end(); this.take(P, V, yaw); return; }
        if (now === 'largou') { end(); this.settle(P); p.setState('idle'); p.anim.play('idle', { restart: true }); return; }
      }
      // o corpo recua com a planta esticada entre os dois, e a câmera fica atrás dele: para trás no analógico é para longe dela
      const k = phase === 'puxar' ? R.k : 1, up = phase === 'arrancar' ? R.n / R.taps : 0;
      const want = HORTA.near + (HORTA.far - HORTA.near) * (k * 0.6 + up * 0.4);
      dist += (want - dist) * Math.min(1, dt * 7);
      p.vel.set(0, 0, 0);
      p.pos.x = P.pos.x - Math.sin(yaw) * dist;
      p.pos.z = P.pos.z - Math.cos(yaw) * dist;
      if (this.w.arena) resolveBody(this.w.arena, p.pos, p.radius || 0.5);
      p.yaw = yaw;
      const t = yaw - Math.PI + 0.75 - V.rig.yaw; // um pouco de lado: por trás, o corpo tapava a planta
      V.rig.yaw += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 6);
      this.pose(P, yaw, k, up, jolt);
      V.prompt.show(P.pos, P.pos.y + 2.1, phase === 'puxar' ? `${this.key(V, 'block')}|${tv('Segure e ande para trás')}` : `${this.key(V, 'physical')}|${tv('Aperte rápido!')}`);
      V.prompt.progress(phase === 'puxar' ? R.k : up);
    };
  }

  // a planta deita para quem puxa e a raiz vai aparecendo
  pose(P, yaw, k, up, jolt) {
    const a = 0.45 * k + 0.12 * up + 0.12 * jolt;
    P.g.rotation.set(-Math.cos(yaw) * a, 0, Math.sin(yaw) * a);
    P.g.position.y = P.pos.y + 0.05 * k + 0.22 * up + 0.05 * jolt;
  }
  settle(P) { P.g.rotation.set(0, 0, 0); P.g.position.y = P.pos.y; }

  take(P, V, yaw) {
    const p = V.p;
    P.taken = true;
    P.halo.visible = false;
    this.got.add(P.i);
    this.save({ santoBercoPlantas: [...this.got] });
    p.anim.play('help_pull', { restart: true });
    this.w.after(0.5, () => { if (p.state === 'intro') { p.setState('idle'); p.anim.play('idle'); } });
    this.flying.push({ P, p, t: 0, yaw });
    this.w.fx.burst(new THREE.Vector3(P.pos.x, P.pos.y + 0.15, P.pos.z), { count: 26, color: 0x5a3e2a, kind: 'smoke', speed: 2.6, up: 2.4, life: 0.8, size: 0.3 });
    this.d.audio?.play('heavyPunch', { volume: 0.5, pitch: 1.3 });
    this.d.audio?.play('pickup');
    this.d.hud.callout(`${tv('PLANTA ARRANCADA')} ${this.got.size}/${this.n}`, '#ffd36a');
    this.askFarmer();
    this.task();
  }

  update(dt, t) {
    const on = this.on && !this.done;
    if (this.haloM) this.haloM.opacity = 0.45 + 0.25 * Math.sin(t * 3);
    for (const P of this.plants) { P.halo.visible = on && !P.taken && !P.by; if (P.taken && !this.flying.some((f) => f.P === P)) P.g.visible = false; }
    // saiu: a planta sobe num arco por cima de quem puxou e some na mão
    for (const f of [...this.flying]) {
      f.t += dt;
      const k = Math.min(1, f.t / 0.7), e = 1 - (1 - k) * (1 - k);
      f.P.g.position.set(f.P.pos.x + (f.p.pos.x - f.P.pos.x) * e, f.P.pos.y + 0.3 + Math.sin(k * Math.PI) * 1.1 + 1.1 * e, f.P.pos.z + (f.p.pos.z - f.P.pos.z) * e);
      f.P.g.rotation.set(-Math.cos(f.yaw) * (0.6 + k * 2.4), 0, Math.sin(f.yaw) * (0.6 + k * 2.4));
      f.P.g.scale.setScalar(1.15 * (1 - 0.6 * k));
      if (k >= 1) this.flying.splice(this.flying.indexOf(f), 1);
    }
  }

  dispose() {
    for (const V of this.d.views || []) if (V.busy && V.p.state === 'intro') { V.busy = null; V.p.setState('idle'); }
    this.group.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
    if (this.d.farm) this.d.farm.remind = null;
  }
}
