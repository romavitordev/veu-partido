// A FLORESTA DAS ARANHAS, a parte 1 de O Segredo na Floresta (docs/FLORESTA-DAS-ARANHAS.md). EM DESENVOLVIMENTO: a fase está escondida
// (dungeons.js `hidden`); abre só no `npm run dev`, em /?fase=floresta. Este arquivo tem a TRILHA e o TEIAL em blocos, para acertar o
// ritmo antes da arte: a lanterna, o barulho e as pequenas que agarram.
//  · LANTERNA: um facho para onde a pessoa olha. As pequenas fogem dele e dão a volta pelo escuro. Falha às vezes, nunca no meio de um bote.
//  · BARULHO (0..1, do grupo): andar não faz; correr, bater e pisar em teia fazem. Alto, chama as aranhas. Sem medidor na tela.
//  · AGARRADAS: cada uma deixa a pessoa mais lenta e tira vida; o botão da ESQUIVA, apertado sem parar, arranca. Com três, ajoelha.
// O barulho, a luz e as agarradas são da simulação (iguais nos dois computadores do online); a vinheta, os olhos e os sons são de cada tela.
import * as THREE from 'three';
import { angleDiff } from '../core/util.js';
import { localRandom } from '../core/localRandom.js';
import { gfxProfile } from '../config/settings.js';
import { blocksPointGeneric } from '../combat/positioning.js';
import { actionLabel, deviceOf } from '../ui/labels.js';
import { PEGAS } from '../combat/desovada.js';
import { FLO, TOTAL, noCaminho, ponto, teias, troncos } from './florestaMapa.js';
import { Tensao, juntar } from './tensao.js';

// PROPOSTA: todos os números
export const FL = {
  walk: 0.55,                             // o passo de quem anda com calma (× a velocidade da ficha); com aranha em cima, corre normal
  light: { reach: 12, half: 0.5, fail: [16, 14], out: 1.3 }, // o facho: alcance, meio ângulo; falha a cada 16..30 s de aperto, por 1,3 s
  noise: { run: 0.2, dash: 0.4, hit: 0.13, web: 0.55, calm: 0.17, mid: 0.4, high: 0.75, after: 0.5 },
  call: { mid: 2, high: 5, wait: [7, 11] }, // quantas vêm e quanto demora até poderem vir mais
  max: { easy: 6, normal: 8, hard: 10, superhard: 12, annihilation: 14 },
  cling: { slow: 0.2, dps: 0.012, presses: 3, many: 3, manyPresses: 2, each: 6 }, // por aranha: passo e vida máxima por segundo
  web: { slow: 0.4, time: 1.1 },
};

// ---------------------------------------------------------------- o cenário em blocos
export function createFloresta() {
  const T = troncos(), W = teias();
  const arena = {
    id: 'floresta_aranhas', name: 'A Floresta das Aranhas', radius: 400, bounds: null, terrain: null, movement: null, throwables: null, dressing: null,
    colliders: T.filter((t) => { const n = noCaminho(t.x, t.z); return n.d < n.hw + 1.4; }).map((t) => ({ x: t.x, z: t.z, r: t.r, h: 8 })),
    boxes: [], occluders: [], solids: [], fireZones: [], spawns: [{ x: 0, z: 1 }, { x: 1.2, z: 1 }],
    webs: W, webMesh: null,
    build(scene) {
      const g = arena.group = new THREE.Group();
      g.name = arena.id;
      scene.add(g);
      blocos(g, T, W, arena);
      scene.background = new THREE.Color(0x05070a);
      scene.fog = new THREE.FogExp2(0x05070a, 0.062);
    },
    update() {}, cheer() {}, crowdPoint() { return null; },
    blocksPoint(p, r = 0) { return blocksPointGeneric(arena, p, r); },
    clampCamera(p) { p.y = Math.max(0.5, p.y); },
    dispose(sc) {
      if (!arena.group) return;
      sc.remove(arena.group);
      arena.group.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
    },
  };
  return arena;
}

// a teia vista de cima: raios e voltas tortas
function teiaTex() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), N = 13;
  c.width = c.height = 256;
  x.strokeStyle = '#e8eef0'; x.lineWidth = 1.6;
  const R = Array.from({ length: N }, () => 104 + localRandom() * 22), a = (i) => (i / N) * Math.PI * 2;
  for (let i = 0; i < N; i++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a(i)) * R[i], 128 + Math.sin(a(i)) * R[i]); x.stroke(); }
  for (let q = 0.12; q < 0.98; q += 0.11) { x.beginPath(); for (let i = 0; i <= N; i++) { const r = R[i % N] * q, m = r * 0.86; if (!i) x.moveTo(128 + r, 128); else x.quadraticCurveTo(128 + Math.cos(a(i - 0.5)) * m, 128 + Math.sin(a(i - 0.5)) * m, 128 + Math.cos(a(i)) * r, 128 + Math.sin(a(i)) * r); } x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function blocos(g, T, W, arena) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const mid = ponto(TOTAL / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 270), new THREE.MeshStandardMaterial({ color: 0x4a4438, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(mid.x, 0, mid.z);
  floor.receiveShadow = true;
  g.add(floor);
  // os troncos e dois galhos secos em cada um
  const bark = new THREE.MeshStandardMaterial({ color: 0x6a5f50, roughness: 1 });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 1.15, 1, 7).translate(0, 0.5, 0), bark, T.length);
  const twigs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.07, 1, 4).translate(0, 0.5, 0), bark.clone(), T.length * 2);
  T.forEach((t, i) => {
    e.set(t.lean, t.a, t.lean * 0.6); q.setFromEuler(e);
    trunks.setMatrixAt(i, m4.compose(p.set(t.x, -0.1, t.z), q, s.set(t.r, t.h, t.r)));
    for (let k = 0; k < 2; k++) {
      e.set(1.15 + k * 0.2, t.a + k * 2.4, 0, 'YXZ'); q.setFromEuler(e);
      twigs.setMatrixAt(i * 2 + k, m4.compose(p.set(t.x, 1.9 + k * 1.1 + (t.a % 1), t.z), q, s.set(1, 1.3 + (t.a % 1.4), 1)));
    }
  });
  trunks.castShadow = true;
  g.add(trunks, twigs);
  // as teias no chão, uma malha só: a que foi pisada some (webMesh.setMatrixAt)
  const webs = arena.webMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: teiaTex(), transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), W.length);
  W.forEach((w, i) => { e.set(0, i * 1.7, 0); q.setFromEuler(e); webs.setMatrixAt(i, m4.compose(p.set(w.x, 0.03, w.z), q, s.set(w.r * 1.12, 1, w.r * 1.12))); });
  g.add(webs);
  // a noite: um azul fraco de cima, só para o vulto dos troncos existir
  g.add(new THREE.HemisphereLight(0x3d5270, 0x14120f, 1.3));
  const moon = new THREE.DirectionalLight(0x6a86b0, 0.22);
  moon.position.set(-20, 40, 10);
  g.add(moon);
}

// ---------------------------------------------------------------- o andamento
export class FlorestaAct {
  constructor(d) {
    this.d = d;
    this.w = d.world;
    this.t = 0;
    this.noise = 0;
    this.callT = 0;
    this.torn = new Set();
    this.who = new Map(); // por pessoa: { alert, web, presses, tick, last }
    this.stats = { t: 0, webs: 0, calls: 0, spiders: 0, grabs: 0, worst: 0 };
    this.light = { on: 1, next: FL.light.fail[0], k: 1 }; // k: o brilho na tela, que acompanha `on` sem saltar
    this.max = FL.max[d.run?.difficulty] || FL.max.normal;
    // a pressa e o peso no passo de cada um (Fighter.updateIdle pergunta ao mundo)
    const base = this.w.speedFactor;
    this.w.speedFactor = (f) => base.call(this.w, f) * this.pace(f);
    this.unpace = () => { delete this.w.speedFactor; };
    // os fachos: um por pessoa, criados já (uma luz nova no meio do jogo recompila tudo)
    this.spots = d.players.map((_, i) => {
      const L = new THREE.SpotLight(0xffe6b8, 90, 24, FL.light.half * 1.05, 0.55, 1.35);
      L.castShadow = i === 0 && !gfxProfile().lite;
      if (L.castShadow) { L.shadow.mapSize.set(1024, 1024); L.shadow.camera.near = 0.6; L.shadow.bias = -0.002; }
      this.w.scene.add(L, L.target);
      return L;
    });
    this.olhos = Array.from({ length: 9 }, () => this.novoOlhar());
    this.tensao = new Tensao(d, { ruidos: ['rustle', 'twig', 'skitter', 'skitter'], onde: () => this.noMato() });
  }

  st(p) { let q = this.who.get(p); if (!q) this.who.set(p, q = { alert: 0, web: 0, presses: 0, tick: 0, last: '' }); return q; }
  vivos() { return this.d.players.filter((p) => p.state !== 'ko'); }
  vivas() { return this.d.copias.filter((z) => z.foe === 'desovada' && z.awake); }
  presas(p) { return this.vivas().filter((z) => z.host === p); }
  objectiveText() { return this.done ? 'Fim do trecho de teste' : noCaminho(this.lead().x, this.lead().z).s < FLO.teial[0] - 4 ? 'Siga a trilha' : 'Atravesse as teias sem pisar nelas'; }
  lead() { return this.d.eye().p.pos; }

  pace(f) {
    const q = this.d.players.includes(f) ? this.st(f) : null;
    if (!q) return 1;
    const calm = f.input?.held?.dodge ? 1 : FL.walk;
    const n = this.presas(f).length;
    return (calm + (1 - calm) * q.alert) * (q.web > 0 ? FL.web.slow : 1) * (n >= FL.cling.many ? 0.08 : 1 - n * FL.cling.slow);
  }

  // dentro do facho de alguém (e com a lanterna acesa)
  lit(pos) {
    if (!this.light.on) return false;
    return this.vivos().some((p) => { const dx = pos.x - p.pos.x, dz = pos.z - p.pos.z, r = Math.hypot(dx, dz); return r < FL.light.reach && r > 0.3 && Math.abs(angleDiff(p.yaw, Math.atan2(dx, dz))) < FL.light.half; });
  }

  // ------------------------------------------------ o que as pequenas perguntam
  preyFor(z) {
    let best = null, bd = 1e9;
    for (const p of this.vivos()) { const r = Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) + this.presas(p).length * 3; if (r < bd) { bd = r; best = p; } }
    return best;
  }
  podeSaltar(z) { return z.bold || this.vivas().filter((o) => o.state === 'crouch' || o.state === 'leap').length < 2; }
  agarra(z, p) {
    if (p.isInvulnerable() || this.d.world.cinematic) return 'passou';
    const front = Math.abs(angleDiff(p.yaw, Math.atan2(z.pos.x - p.pos.x, z.pos.z - p.pos.z))) < 1.2;
    if (p.state === 'block' && front) { this.w.audio.at(p.pos, () => this.w.audio.play('block', { volume: 0.8 })); return 'barrou'; }
    const on = this.presas(p);
    if (on.length >= PEGAS.length) return 'passou';
    z.slot = PEGAS.findIndex((_, i) => !on.some((o) => o.slot === i));
    z.host = p; z.bold = false;
    if (!on.length) this.st(p).presses = 0;
    this.stats.grabs++;
    this.stats.worst = Math.max(this.stats.worst, on.length + 1);
    this.w.audio.at(p.pos, () => this.w.audio.play('scream', { volume: 0.55, pitch: 1.7 }));
    this.tremor(p, 0.12);
    this.aviso(p);
    return 'pegou';
  }
  tremor(p, a) { const V = this.d.views.find((v) => v.p === p); V?.rig?.shake?.(a, 0.2); }
  aviso(p) {
    const V = this.d.views.find((v) => v.p === p);
    if (!V || (this.d.local !== null && this.d.eye() !== V)) return;
    this.d.pveHud.hint(`${actionLabel(this.d.views.indexOf(V), 'dodge', deviceOf(p.input?.source))} sem parar para arrancar`);
    this.d.hintT = 2.5;
  }

  // antes do mundo andar: com aranha no corpo, o botão da esquiva arranca (e não esquiva)
  input(V) {
    const p = V.p, inp = V.inp;
    if (!inp?.pressed?.dodge || p.state === 'ko') return;
    const on = this.presas(p);
    if (!on.length) return;
    inp.pressed.dodge = false;
    const q = this.st(p), C = FL.cling;
    q.presses++;
    this.w.audio.at(p.pos, () => this.w.audio.play('swing', { volume: 0.4, pitch: 1.3 }));
    this.tremor(p, 0.05);
    this.aviso(p);
    if (q.presses < (on.length >= C.many ? C.manyPresses : C.presses)) return;
    q.presses = 0;
    const z = on[on.length - 1];
    z.cai(p);
    z.hitBy(p, z.maxHp * 0.55, { kind: 'melee', arranca: true });
    this.w.audio.at(p.pos, () => this.w.audio.play('punch', { volume: 0.7, pitch: 1.4 }));
    if (on.length === 1) { this.d.hintT = 0.01; p.invuln = Math.max(p.invuln, 0.8); }
  }

  // ------------------------------------------------ o barulho
  ruido(k) { this.noise = Math.min(1, this.noise + k); }
  escuta(dt) {
    const N = FL.noise;
    let loud = 0;
    for (const p of this.vivos()) {
      const q = this.st(p), v = Math.hypot(p.vel.x, p.vel.z);
      if (p.state === 'dashing') loud += N.dash;
      else if (p.input?.held?.dodge && v > 2 && q.alert < 0.5) loud += N.run;
      if (p.state !== q.last && ['attack', 'special', 'ability', 'ranged'].includes(p.state)) this.ruido(N.hit);
      q.last = p.state;
    }
    this.noise = Math.max(0, Math.min(1, this.noise + (loud || -N.calm) * dt));
    this.callT = Math.max(0, this.callT - dt);
    if (this.callT > 0 || this.noise < N.mid || this.done) return;
    const high = this.noise >= N.high;
    this.noise *= N.after;
    this.callT = FL.call.wait[high ? 1 : 0];
    this.chama(high ? FL.call.high : FL.call.mid);
  }
  // saem do escuro, pelas costas e pelos lados de alguém
  chama(n, o = {}) {
    const group = this.vivos();
    if (!group.length) return;
    const p = group[Math.floor(Math.random() * group.length)];
    const room = this.max - this.vivas().length;
    let made = 0;
    for (let i = 0; i < Math.min(n, room); i++) {
      const a = p.yaw + Math.PI + (n > 1 ? (i / (n - 1) - 0.5) * 2.6 : 0) + (Math.random() - 0.5) * 0.4, r = (o.r || 8.5) + Math.random() * 2.5;
      const z = this.d.spawnFoe('desovada', new THREE.Vector3(p.pos.x + Math.sin(a) * r, 0, p.pos.z + Math.cos(a) * r));
      if (o.bold) { z.bold = true; z.cd = 0; }
      made++;
    }
    if (!made) return;
    this.stats.calls++; this.stats.spiders += made;
    this.w.audio.at({ x: p.pos.x - Math.sin(p.yaw) * 7, y: 0.3, z: p.pos.z - Math.cos(p.yaw) * 7 }, () => this.w.audio.play('skitter', { volume: 1.2, pitch: 0.85 }));
  }

  update(dt) {
    const d = this.d, busy = !!(d.dialogue || d.sceneQ || d.partSwap || d.phase === 'intro');
    this.t += dt;
    const group = this.vivos(), vivas = this.vivas();
    let far = 0;
    for (const p of group) {
      const n = noCaminho(p.pos.x, p.pos.z), over = n.d - (n.hw + 0.35);
      far = Math.max(far, n.s);
      if (over > 0) { p.pos.x += ((n.x - p.pos.x) / n.d) * over; p.pos.z += ((n.z - p.pos.z) / n.d) * over; } // a mata fechada segura
      this.corpo(dt, p, vivas);
    }
    if (!busy && group.length) {
      this.stats.t += dt;
      this.escuta(dt);
      if (!this.first && far > FLO.first) { this.first = true; this.chama(1, { bold: true, r: 5 }); }
      if (far > TOTAL - 9 && !this.done) this.fim();
    }
    this.lanterna(dt, vivas);
    // o quanto aperta: o lugar, o barulho, quantas por perto e quem está agarrado
    const near = vivas.filter((z) => group.some((p) => Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < 11)).length;
    const held = Math.max(0, ...group.map((p) => this.presas(p).length));
    this.apuro = this.done ? 0 : juntar(0.12 + 0.2 * (far / TOTAL), far > FLO.teial[0] ? 0.2 : 0, this.noise * 0.6, near * 0.13, held * 0.3);
    this.tensao.update(dt, this.apuro, busy);
    this.olhar(dt);
    if (this.d.lamp) this.d.lamp.intensity = 2.4; // a luz que anda com a pessoa quase some: quem ilumina é a lanterna
    const o = this.objectiveText();
    if (o !== this.shown) { this.shown = o; d.waveObjective(); }
  }

  // o corpo de cada um: a teia no pé, as aranhas agarradas e a pressa
  corpo(dt, p, vivas) {
    const q = this.st(p), C = FL.cling;
    q.web = Math.max(0, q.web - dt);
    const alert = vivas.some((z) => !(z.fear > 0 && z.host !== p) && Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < 8) ? 1 : 0;
    q.alert += Math.max(-dt * 0.6, Math.min(dt * 4, alert - q.alert));
    if (p.onGround && p.pos.y < 0.25) this.w.arena.webs.forEach((w, i) => {
      if (this.torn.has(i) || Math.hypot(p.pos.x - w.x, p.pos.z - w.z) > w.r) return;
      this.torn.add(i);
      this.w.arena.webMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      this.w.arena.webMesh.instanceMatrix.needsUpdate = true;
      q.web = FL.web.time;
      this.stats.webs++;
      this.ruido(FL.noise.web);
      this.w.audio.at(p.pos, () => this.w.audio.play('rustle', { volume: 1.3, pitch: 1.5 }));
      this.w.fx.burst(new THREE.Vector3(p.pos.x, 0.2, p.pos.z), { count: 14, color: 0xcfd6d8, kind: 'smoke', speed: 1.6, up: 1.2, life: 0.6, size: 0.25 });
    });
    const n = this.presas(p).length;
    if (!n) { q.tick = 0; return; }
    if (n >= C.many && !['stun', 'ko'].includes(p.state) && !p.isInvulnerable()) { p.cancelAction?.(); p.stun(0.6, 'fear'); }
    if ((q.tick += dt) < 0.5) return;
    q.tick -= 0.5;
    p.takeDamage(Math.max(1, Math.round(p.maxHealth * C.dps * 0.5 * n * this.d.scale.dealt)));
    if (p.health <= 0 && p.state !== 'ko') p.knockOut();
  }

  lanterna(dt, vivas) {
    const L = this.light, F = FL.light;
    // falha quando está apertado, nunca com um bote armado; o tempo é da simulação (as pequenas se aproveitam)
    if (L.on) { if (this.apuro > 0.35) L.next -= dt; if (L.next <= 0 && !vivas.some((z) => ['crouch', 'leap', 'cling'].includes(z.state))) { L.on = 0; L.back = F.out; this.w.audio.play('select', { volume: 0.25, pitch: 0.5 }); } } else if ((L.back -= dt) <= 0) { L.on = 1; L.next = F.fail[0] + Math.random() * F.fail[1]; this.w.audio.play('select', { volume: 0.25, pitch: 0.8 }); }
    L.k += (L.on - L.k) * Math.min(1, dt * 7); // uma queda suave: nada de estroboscópio
    this.d.players.forEach((p, i) => {
      const S = this.spots[i], s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      S.position.set(p.pos.x + s * 0.55 - c * 0.3, p.pos.y + 1.45, p.pos.z + c * 0.55 + s * 0.3);
      S.target.position.set(p.pos.x + s * 9, p.pos.y + 0.55, p.pos.z + c * 9);
      S.intensity = p.state === 'ko' ? 0 : 90 * L.k * (1 + Math.sin(this.t * 2.1) * 0.03);
    });
  }

  // ------------------------------------------------ só desenho: os olhos no escuro, que somem quando a luz chega
  novoOlhar() {
    if (!this.eyeGeo) {
      this.eyeGeo = new THREE.BufferGeometry();
      const v = [], ball = new THREE.SphereGeometry(1, 6, 4).toNonIndexed().attributes.position.array;
      for (const [x, y, r] of [[-0.05, 0, 0.026], [0.05, 0, 0.026], [-0.13, 0.05, 0.017], [0.13, 0.05, 0.017], [-0.07, 0.1, 0.012], [0.07, 0.1, 0.012]]) for (let i = 0; i < ball.length; i += 3) v.push(x + ball[i] * r, y + ball[i + 1] * r, ball[i + 2] * r);
      this.eyeGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    }
    const m = new THREE.Mesh(this.eyeGeo, new THREE.MeshBasicMaterial({ color: 0xc01c2c, transparent: true, opacity: 0, fog: false }));
    m.visible = false;
    this.w.scene.add(m);
    return { m, k: 0, wait: localRandom() * 8 };
  }
  olhar(dt) {
    const p = this.d.eye().p, cam = this.d.eye().rig?.camera || this.w.camera, s0 = noCaminho(p.pos.x, p.pos.z).s;
    for (const O of this.olhos) {
      if (!O.on) {
        O.k = Math.max(0, O.k - dt * 6);
        if ((O.wait -= dt) <= 0 && O.k <= 0) {
          const s = s0 + 5 + localRandom() * 17, q = ponto(s), side = localRandom() < 0.5 ? -1 : 1, w = ponto(s, side * (q.hw + 1.6 + localRandom() * 5));
          O.m.position.set(w.x, 0.25 + localRandom() * localRandom() * 3.4, w.z); // umas no chão, outras nos troncos
          O.m.scale.setScalar(0.8 + localRandom() * 0.7);
          O.on = true; O.life = 5 + localRandom() * 9;
        }
      } else {
        O.k = Math.min(1, O.k + dt * 0.8);
        if ((O.life -= dt) <= 0 || this.lit(O.m.position) || Math.hypot(p.pos.x - O.m.position.x, p.pos.z - O.m.position.z) < 3.2) { O.on = false; O.wait = 3 + localRandom() * 9; }
      }
      O.m.visible = O.k > 0.01;
      O.m.material.opacity = O.k * 0.85;
      O.m.lookAt(cam.position);
    }
  }
  noMato() {
    const p = this.d.eye().p, q = noCaminho(p.pos.x, p.pos.z), w = ponto(Math.max(0, q.s - 3 + localRandom() * 5), (localRandom() < 0.5 ? -1 : 1) * (q.hw + 2.5));
    return { x: w.x, y: 0.6, z: w.z };
  }

  // o fim do trecho de teste: mostra os números e volta ao começo (o ritmo se acerta jogando várias vezes)
  fim() {
    this.done = true;
    const S = this.stats, min = `${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}`;
    for (const z of this.vivas()) z.setState('leave');
    this.d.hud.callout('FIM DO TRECHO DE TESTE', '#ffd84a');
    this.d.pveHud.hint(`Tempo ${min} · teias pisadas ${S.webs} · aranhas chamadas ${S.spiders} · agarradas ${S.grabs}`);
    this.d.hintT = 9;
    this.w.after(9, () => {
      if (this.off || this.d.phase === 'dead') return;
      this.d.placePlayers(0, 0, 1, Math.PI);
      this.d.revivePlayers();
      const A = this.w.arena;
      A.webMesh.removeFromParent(); // as teias de volta
      const q = new THREE.Quaternion(), e = new THREE.Euler();
      A.webs.forEach((w, i) => { e.set(0, i * 1.7, 0); A.webMesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(w.x, 0.03, w.z), q.setFromEuler(e), new THREE.Vector3(w.r * 1.12, 1, w.r * 1.12))); });
      A.webMesh.instanceMatrix.needsUpdate = true;
      A.group.add(A.webMesh);
      this.torn.clear();
      this.stats = { t: 0, webs: 0, calls: 0, spiders: 0, grabs: 0, worst: 0 };
      this.noise = 0; this.first = false; this.done = false;
    });
  }

  dispose() {
    this.off = true;
    this.unpace();
    for (const L of this.spots) { this.w.scene.remove(L, L.target); L.dispose(); }
    for (const O of this.olhos) { this.w.scene.remove(O.m); O.m.material.dispose(); }
    this.eyeGeo.dispose();
    this.tensao.dispose();
  }
}
