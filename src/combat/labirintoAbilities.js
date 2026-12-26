import * as THREE from 'three';
import { Timeline, yawTo, distXZ, forwardFromYaw, angleDiff, smooth, DEG } from '../core/util.js';
import { localRandom } from '../core/localRandom.js';
import { applyHit, npcDamage } from './damage.js';
import { inBounds } from './positioning.js';
import { cabo } from '../fx/cabo.js';
import { inkSplash } from '../fx/inkFx.js';

// LABIRINTO (Mascarados): os golpes da Antena. Cânone (wiki): a Antena GUARDA rituais e os dispara sem conjurar; o Mapa Sanguíneo é
// feito esticando arame farpado; o Capturar Momento usa um símbolo em espiral de lodo.
//  - RITUAL GUARDADO: □ segurado enche a parabólica em três camadas; solto, o raio em zigue-zague com coice;
//  - CAPTURAR MOMENTO: a espiral no chão abre um olho debaixo de quem pisa e estoura (uma por vez);
//  - MAPA SANGUÍNEO: o arame laça, arrasta e SÓ ENTÃO marca a vítima;
//  - APARAR COM A PARABÓLICA e FINCADA DO CABO são PROPOSTA, e todos os números também.
// O dano, o alcance e os tempos moram nas fichas (characters/labirinto.js e forms/labirinto_elmo.js).
const ROXO = 0x9a6aff, ROSA = 0xff4fc4, CLARO = 0xffd9f4, LODO = 0x120c18, FERRO = 0x6a6670, OSSO = 0xd8c8a8;
const RAIO = { speed: 62, coice: 1.2, k0: 0.3, tremor: 0.35 }; // k0: a partir de quanto da barra o □ vira o raio carregado
const PASSO = 1.5; // m: onde o arame deixa a vítima

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const chao = (world, x, z, y) => (world.arena && world.arena.terrain ? world.arena.terrain.groundAt(x, z, y + 0.6) : 0);
const presente = (o) => !!o && o.state !== 'ko' && o.visible !== false && !o.lurking;
const cor = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
const some = (o) => { o.removeFromParent(); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); };
// a cabeça da Antena (a parabólica com as varetas): é ela que tomba para a frente, gira e vibra
const cabeca = (f) => { const a = f.rig.props && f.rig.props.antenna; return (a && a.children && a.children.find((c) => c.isGroup)) || null; };
const prato = (f) => (cabeca(f) || f.rig.sockets.handR).getWorldPosition(V());
const pousa = (f) => { const h = cabeca(f); if (h) { h.rotation.set(0, 0, 0); h.scale.setScalar(1); } };

// golpe em volta de um ponto: o adversário e os inimigos comuns do Outro Lado. Com o dublê (pve/duble.js) atingido, é ele que
// reparte o dano pela área: bater também no bicho contaria duas vezes
function fere(world, f, a, c, R, o, ja = new Set()) {
  const opp = f.opponent;
  let pegou = false;
  if (!ja.has(opp) && presente(opp) && !opp.isInvulnerable() && distXZ(opp.pos, c) <= R + opp.radius && Math.abs(opp.pos.y - c.y) < 0.9) {
    ja.add(opp);
    const dir = V(opp.pos.x - c.x, 0, opp.pos.z - c.z);
    if (dir.lengthSq() < 1e-4) forwardFromYaw(f.yaw, dir);
    pegou = applyHit(world, f, opp, { damage: a.damage, kind: 'ability', element: a.element, color: a.color, dir: dir.normalize(), ...o }) !== 0;
  }
  if (pegou && opp.standIn) ja.dubbed = true;
  if (!ja.dubbed) for (const n of world.npcs || []) {
    if (ja.has(n) || !n.alive || n.owner === f || n.isCloset || !n.pos || distXZ(n.pos, c) > R + (n.radius ?? 0.5) || Math.abs((n.pos.y || 0) - c.y) > 2) continue;
    ja.add(n);
    pegou = true;
    n.hitBy(f, npcDamage(f, a.damage, 'ability', a.id), { kind: 'ability', element: a.element });
    n.stunT = Math.max(n.stunT || 0, 0.6);
  }
  return pegou;
}
const perto = (world, f, c, R) => {
  const opp = f.opponent;
  if (presente(opp) && opp.onGround && !opp.isInvulnerable() && distXZ(opp.pos, c) <= R) return opp;
  return (world.npcs || []).find((n) => n.alive && n.owner !== f && !n.isCloset && n.pos && distXZ(n.pos, c) <= R) || null;
};
// o ponto à frente, encurtado até caber no cenário
function ponto(world, f, dist) {
  const F = forwardFromYaw(f.yaw);
  for (let d = dist; d > 0.2; d -= 0.4) {
    const x = f.pos.x + F.x * d, z = f.pos.z + F.z * d;
    if (!inBounds(world.arena, x, z, 0.3) || (world.arena.blocksPoint && world.arena.blocksPoint(V(x, f.pos.y + 0.5, z), 0.3))) continue;
    return V(x, chao(world, x, z, f.pos.y), z);
  }
  return V(f.pos.x, chao(world, f.pos.x, f.pos.z, f.pos.y), f.pos.z);
}

// ---------------------------------------------------------------- RITUAL GUARDADO (Fighter.startHoldThrow, hold.antena)
// a parabólica tomba para o alvo e acende em três camadas, da borda para o centro; no fim, o miolo pulsa
export function antenaCarrega(f, color = ROXO) {
  const h = cabeca(f);
  if (!h) return { passo() {}, stop() {} };
  const g = new THREE.Group();
  const aros = [[0.34, 0.14, color], [0.25, 0.26, ROSA], [0.16, 0.38, CLARO]].map(([r, z, c]) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 28), cor(c));
    m.position.z = z;
    m.visible = false;
    g.add(m);
    return m;
  });
  const miolo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), cor(CLARO));
  miolo.position.z = 0.5;
  g.add(miolo);
  h.add(g);
  let t = 0;
  return {
    passo(k, dt) {
      t += dt;
      const abre = smooth(Math.min(1, t / 0.2));
      h.rotation.x = (Math.PI / 2) * abre;
      h.scale.setScalar(1 + 0.35 * abre + (k >= 1 ? Math.sin(t * 46) * 0.05 : 0));
      aros.forEach((m, i) => {
        const u = Math.max(0, Math.min(1, (k - i * 0.3) / 0.3));
        m.visible = u > 0;
        m.scale.setScalar(0.4 + 0.6 * u);
        m.rotation.set(Math.sin(t * 7 + i * 2) * 0.35, Math.cos(t * 6 + i) * 0.35, 0);
      });
      miolo.scale.setScalar(0.3 + k * 1.1 + Math.sin(t * 30) * 0.12 * k);
      miolo.rotation.y = t * 9;
    },
    stop() { some(g); pousa(f); },
  };
}

// o raio em zigue-zague: vareta por vareta, do prato até onde o tiro está; quando o tiro acaba, o clarão no alvo
function zigueZague(world, f, tiro) {
  const N = 15, g = new THREE.Group();
  const fios = [[0.13, ROSA, 0.75], [0.055, CLARO, 1]].map(([r, c, o]) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cor(c, o), N);
    m.frustumCulled = false;
    m.userData.r = r;
    g.add(m);
    return m;
  });
  const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), cor(CLARO, 0.9));
  bola.visible = false;
  g.add(bola);
  world.scene.add(g);
  const pts = Array.from({ length: N + 1 }, () => V());
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), D = V(), L = V(), Z = V(0, 0, 1), U = V(), W = V();
  let sorteio = 0, fim = 0, de;
  return {
    update(dt) {
      const voa = !fim && world.projectiles.list.includes(tiro);
      if (!voa) {
        if (!fim) {
          world.fx.burst(tiro.pos, { count: 26, color: ROSA, speed: 8, life: 0.35, size: 0.16 });
          world.fx.ring(tiro.pos.clone(), { color: ROSA, radius: 1.5, life: 0.28, vertical: true, yaw: Math.atan2(tiro.dir.x, tiro.dir.z) });
          world.cameraRig.shake(RAIO.tremor, 0.25);
          bola.visible = true;
          bola.position.copy(tiro.pos);
        }
        fim += dt;
        const u = Math.min(1, fim / 0.24);
        bola.scale.setScalar(0.3 + 0.55 * smooth(u));
        bola.material.opacity = 0.8 * (1 - u);
        for (const m of fios) m.material.opacity = Math.max(0, 1 - u * 1.4);
        if (u >= 1) return true;
      }
      sorteio -= dt;
      if (sorteio > 0 && voa) return false;
      sorteio = 0.035;
      de = prato(f); // preso no prato: no coice a ponta do raio sobe junto
      D.subVectors(tiro.pos, de);
      const len = Math.max(0.01, D.length());
      U.crossVectors(D, Z.set(0, 1, 0)).normalize();
      W.crossVectors(U, D).normalize();
      const amp = Math.min(0.42, len * 0.12);
      pts.forEach((p, i) => {
        p.copy(de).addScaledVector(D, i / N);
        if (i && i < N) p.addScaledVector(U, (i % 2 ? 1 : -1) * amp * (0.45 + localRandom() * 0.55)).addScaledVector(W, (localRandom() - 0.5) * amp);
      });
      Z.set(0, 0, 1);
      for (const m of fios) {
        const r = m.userData.r;
        for (let i = 0; i < N; i++) {
          L.subVectors(pts[i + 1], pts[i]);
          const l = Math.max(0.001, L.length());
          Q.setFromUnitVectors(Z, L.divideScalar(l));
          M.compose(V().lerpVectors(pts[i], pts[i + 1], 0.5), Q, V(r, r, l + r * 0.6));
          m.setMatrixAt(i, M);
        }
        m.instanceMatrix.needsUpdate = true;
      }
      return false;
    },
    dispose() { for (const m of fios) m.dispose(); some(g); },
  };
}

// o que muda no disparo quando a parabólica estava carregada (null = o toque rápido: a Rajada Caótica de sempre)
export const antenaSolta = (k) => (k < RAIO.k0 ? null : {
  speed: RAIO.speed, recovery: 0.42, color: ROSA, element: 'energia', motion: [{ t: [0.1, 0.3], back: RAIO.coice }],
  afterFire(f, r, origin) {
    const world = f.world, tiro = world.projectiles.list[world.projectiles.list.length - 1];
    if (tiro && tiro.owner === f) world.addTicker(zigueZague(world, f, tiro));
    world.cameraRig.shake(0.18 + 0.2 * k, 0.16);
    world.audio.play('explosion', { volume: 0.35 + 0.3 * k, pitch: 1.6 });
    world.fx.burst(origin, { count: 12, color: 0x4a4452, kind: 'smoke', speed: 2.4, life: 0.45, size: 0.4, dir: forwardFromYaw(f.yaw).negate() });
  },
});

// ---------------------------------------------------------------- APARAR COM A PARABÓLICA (a postura é o arenaCounterStance)
// a parabólica tomba para a frente e gira; as pás mostram até onde ela cobre
const TOMBA = 2.3; // rad: com a haste na diagonal, é o quanto o prato vira para encarar quem bate
function pratoGira(f, a) {
  const h = cabeca(f);
  if (!h) return { passo() {}, stop() {} };
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.52, 12, 1, (i / 4) * Math.PI * 2, 0.95), cor(i % 2 ? a.color : OSSO, 0.8));
    m.position.z = 0.16;
    g.add(m);
  }
  h.add(g);
  let giro = 0, t = 0;
  return {
    passo(dt, ativo) {
      t += dt;
      const abre = smooth(Math.min(1, t / 0.1));
      giro += dt * (ativo ? 34 : 7);
      h.rotation.set(TOMBA * abre, 0, giro);
      h.scale.setScalar(1 + 0.5 * abre);
      g.visible = !!ativo;
    },
    stop() { some(g); pousa(f); },
  };
}

// ---------------------------------------------------------------- CAPTURAR MOMENTO: a espiral de lodo
const VOLTAS = 2.7;
function espiral(R, folga = 0) { // da borda para o centro: começa onde a ponta de ferro toca o chão
  const N = 110, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = 1 - i / N, a = u * VOLTAS * Math.PI * 2, r = R * (0.24 + 0.72 * u), w = (0.05 + 0.1 * Math.sin(u * Math.PI)) * (R / 1.5) + folga;
    for (const s of [-1, 1]) pos.push(Math.cos(a) * (r + s * w), 0, Math.sin(a) * (r + s * w));
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
function olho(color) {
  const g = new THREE.Group();
  const globo = new THREE.Group();
  globo.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), cor(0xb5a893)));
  for (const [r, z, c] of [[0.24, 0.36, color], [0.2, 0.385, 0x2a1440], [0.1, 0.415, 0x050308]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), cor(c));
    m.position.z = z;
    globo.add(m);
  }
  g.add(globo);
  // as pálpebras de lodo: duas metades que se afastam
  const palpebra = [1, -1].map((s) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.47, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), cor(LODO));
    m.scale.y = s;
    g.add(m);
    return m;
  });
  g.userData = { globo, abre: (u) => { palpebra[0].rotation.x = -1.3 * u; palpebra[1].rotation.x = 1.3 * u; } };
  g.userData.abre(0);
  return g;
}

function plantaMomento(world, f, a, c) {
  if (f.momento) f.momento.remove();
  const g = new THREE.Group();
  g.position.copy(c).setY(c.y + 0.06);
  // o lodo é preto; a borda roxa é o que aparece no chão escuro
  const lodo = new THREE.Mesh(espiral(a.radius), cor(LODO)), borda = new THREE.Mesh(espiral(a.radius, 0.035), cor(a.color));
  const total = lodo.geometry.index.count;
  borda.position.y = -0.01;
  const disco = new THREE.Group();
  disco.rotation.y = VOLTAS * Math.PI * 2 - Math.atan2(f.pos.z - c.z, f.pos.x - c.x); // a ponta de fora virada para ele
  disco.add(borda, lodo);
  g.add(disco);
  const bolhas = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cor(LODO));
    const w = i * 2.4;
    m.position.set(Math.cos(w) * a.radius * (0.3 + i * 0.13), 0, Math.sin(w) * a.radius * (0.3 + i * 0.13));
    g.add(m);
    return m;
  });
  const O = olho(a.color);
  O.visible = false;
  g.add(O);
  world.scene.add(g);
  let t = 0, abriu = -1, vitima = null, done = false;
  const self = {
    update(dt) {
      t += dt;
      if (done) return true;
      const k = Math.min(1, t / a.arm);
      for (const m of [lodo, borda]) m.geometry.setDrawRange(0, Math.floor((total * k) / 6) * 6);
      if (k >= 1) disco.rotation.y -= dt * (abriu >= 0 ? 9 : 0.7);
      bolhas.forEach((m, i) => { const u = (t * 0.7 + i * 0.37) % 1; m.scale.setScalar(k * Math.sin(u * Math.PI) * (abriu >= 0 ? 1.8 : 1)); });
      if (abriu < 0) {
        if (t > a.life) return true;
        if (k < 1) return false;
        vitima = perto(world, f, c, a.radius);
        if (!vitima) return false;
        abriu = 0;
        O.visible = true;
        world.audio.play('fearGaze', { volume: 0.8, pitch: 0.7, pos: c });
        world.fx.burst(c.clone().setY(c.y + 0.3), { count: 14, color: LODO, speed: 3, up: 2, life: 0.5, size: 0.16, gravity: 10 });
        return false;
      }
      // o olho sobe do lodo, abre e encara quem pisou; dá tempo de esquivar para fora
      abriu += dt;
      const u = Math.min(1, abriu / a.open);
      O.position.y = -0.35 + 0.95 * smooth(Math.min(1, u * 1.6));
      O.userData.abre(smooth(Math.max(0, Math.min(1, u * 1.8 - 0.35))));
      // encara quem pisou, um pouco virado para a câmera: de perfil a íris não aparecia
      const y = yawTo(c, vitima.pos), cam = world.camera ? angleDiff(y, yawTo(c, world.camera.position)) : 0;
      O.rotation.y = y + Math.max(-1, Math.min(1, cam));
      O.userData.globo.rotation.x = -0.25 + Math.sin(abriu * 40) * 0.08;
      if (u < 1) return false;
      const R = a.radius + 0.2;
      fere(world, f, a, c, R, { knockback: 3.5, hitstun: 0.7, launch: true, lowLaunch: true, sound: 'heavyPunch', color: 0x4a2f78, scale: 1.2 });
      inkSplash(world, c.clone().setY(c.y + 0.6), { size: 1.6, color: LODO, puddle: false });
      world.fx.burst(c.clone().setY(c.y + 0.5), { count: 30, color: a.color, speed: 7, up: 2.5, life: 0.45, size: 0.2 });
      world.fx.ring(c.clone().setY(c.y + 0.06), { color: a.color, radius: R, life: 0.35 });
      world.audio.play('explosion', { volume: 0.75, pitch: 0.8, pos: c });
      world.cameraRig.shake(0.35, 0.22);
      return true;
    },
    dispose() { done = true; some(g); if (f.momento === self) f.momento = null; },
    remove() { done = true; },
  };
  f.momento = self;
  world.addTicker(self);
}

// ---------------------------------------------------------------- MAPA SANGUÍNEO: o arame farpado
// um cabo fino de ferro com as farpas cruzadas ao longo dele (cilindro e caixas: aparece no chão claro e no escuro)
function arameFarpado(world, de, ate, N = 12) {
  const fio = cabo(world, de, ate, { r: 0.016, color: FERRO, garra: false });
  const farpas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.15, 0.018), cor(0x8d2a2f), N * 2);
  farpas.frustumCulled = false;
  fio.obj.add(farpas);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = V(), B = V(), P = V(), S = V(1, 1, 1);
  let k = 0;
  const sai = fio.sai, update = fio.update, stop = fio.stop;
  return Object.assign(fio, {
    sai(v) { k = v; sai(v); },
    update() {
      update();
      A.copy(de());
      B.copy(ate()).sub(A).multiplyScalar(k);
      for (let i = 0; i < N * 2; i++) {
        P.copy(A).addScaledVector(B, ((i >> 1) + 0.5) / N);
        Q.setFromEuler(E.set(i * 1.3, i * 0.7, i % 2 ? 0.8 : -0.8));
        farpas.setMatrixAt(i, M.compose(P, Q, S));
      }
      farpas.instanceMatrix.needsUpdate = true;
    },
    stop() { farpas.dispose(); stop(); },
  });
}
// as voltas do arame apertando o corpo de quem foi laçado
function voltas(world, alvo, time) {
  const g = new THREE.Group();
  const aros = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 5, 22), cor(FERRO));
    m.rotation.set(Math.PI / 2 + (i - 1) * 0.35, (i - 1) * 0.3, 0);
    m.position.y = (i - 1) * 0.2;
    for (let j = 0; j < 7; j++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.02), cor(0x8d2a2f));
      p.position.set(Math.cos(j * 0.9) * 0.42, Math.sin(j * 0.9) * 0.42, 0);
      p.rotation.z = j;
      m.add(p);
    }
    g.add(m);
    return m;
  });
  world.scene.add(g);
  let t = 0;
  world.addTicker({
    update(dt) {
      t += dt;
      alvo.chestPos(g.position);
      g.rotation.y += dt * 5;
      const s = t < 0.1 ? 1.7 - 7 * t : t > time - 0.15 ? 1 + (t - time + 0.15) * 3 : 1;
      for (const m of aros) m.scale.setScalar(Math.max(0.7, s));
      return t >= time || alvo.state === 'ko';
    },
    dispose() { some(g); },
  });
}

// ---------------------------------------------------------------- FINCADA DO CABO: o labirinto que corre pelo chão
// muretas de verdade que sobem quando a frente passa e afundam em seguida; o dano é a frente encostando
function labirintoNoChao(world, f, a, c) {
  const R = a.radius, aneis = Math.max(3, Math.round(R / 0.55)), S = [];
  for (let i = 1; i <= aneis; i++) {
    const r = (R * i) / aneis, n = Math.max(8, Math.round((r * Math.PI * 2) / 0.42)), porta = i * 2.1;
    for (let j = 0; j < n; j++) {
      const w = (j / n) * Math.PI * 2;
      if (Math.abs(angleDiff(w, porta)) < 0.45 / Math.sqrt(r) || Math.abs(angleDiff(w, porta + Math.PI)) < 0.3 / Math.sqrt(r)) continue;
      S.push({ r, w, yaw: -w, len: (r * Math.PI * 2) / n + 0.03 });
    }
    if (i < aneis) for (let j = 0; j < i + 2; j++) S.push({ r: r + R / aneis / 2, w: i * 1.3 + (j / (i + 2)) * Math.PI * 2, yaw: null, len: R / aneis });
  }
  const g = new THREE.Group();
  const muro = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cor(0x2c2238), S.length), topo = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cor(a.color), S.length);
  for (const m of [muro, topo]) { m.frustumCulled = false; g.add(m); }
  world.scene.add(g);
  for (const s of S) {
    s.x = c.x + Math.cos(s.w) * s.r; s.z = c.z + Math.sin(s.w) * s.r; s.y = chao(world, s.x, s.z, c.y);
    if (s.yaw === null) s.yaw = Math.PI / 2 - s.w;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), ja = new Set();
  const vel = R / a.run;
  let t = 0;
  const mostra = () => S.forEach((s, i) => {
    const u = t - s.r / vel;
    const h = u <= 0 ? 0.001 : a.wall * (u < 0.07 ? u / 0.07 : Math.max(0.001, 1 - Math.max(0, u - 0.3) / 0.25));
    Q.setFromAxisAngle(Y, s.yaw);
    muro.setMatrixAt(i, M.compose(V(s.x, s.y + h / 2, s.z), Q, V(0.07, h, s.len)));
    topo.setMatrixAt(i, M.compose(V(s.x, s.y + h + 0.015, s.z), Q, V(0.09, h > 0.01 ? 0.03 : 0.001, s.len)));
    muro.instanceMatrix.needsUpdate = topo.instanceMatrix.needsUpdate = true;
  });
  mostra();
  world.addTicker({
    update(dt) {
      t += dt;
      mostra();
      if (t <= a.run + 0.04) fere(world, f, a, c, Math.min(R, vel * t), { knockback: a.knockback ?? 3, hitstun: 0.8, launch: true, lowLaunch: true, sound: 'heavyPunch', scale: 1.2 }, ja);
      return t > a.run + 0.6;
    },
    dispose() { muro.dispose(); topo.dispose(); some(g); },
  });
}

// o rastro da haste subindo (o fx.slash do jogo é aditivo e estoura no chão claro)
function rastro(world, f) {
  const m = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.62, 26, 1, -1.25, 2.1), cor(OSSO, 0.8));
  const total = m.geometry.index.count;
  m.position.set(f.pos.x, f.pos.y + 1.1, f.pos.z);
  m.rotation.y = f.yaw - Math.PI / 2;
  world.fx._addMesh(m, 0.24, (k) => {
    m.geometry.setDrawRange(0, Math.floor((total * Math.min(1, (1 - k) / 0.35)) / 6) * 6);
    m.material.opacity = 0.8 * Math.min(1, k * 1.6);
  });
}

export const LABIRINTO_TYPES = {
  // a resposta do Aparar: a parabólica vai para trás e a ponta de ferro sobe por baixo
  hasteDevolve: {
    start(f, a, world, quem) {
      const C = a.devolve;
      const tl = new Timeline();
      const h = cabeca(f);
      f.vel.set(0, 0, 0);
      f.anim.play('lab_haste', { restart: true, duration: C.time });
      world.fx.burst(prato(f), { count: 18, color: 0xffd9a0, kind: 'spark', speed: 7, life: 0.35, size: 0.1, gravity: 9 });
      world.cameraRig.shake(0.25, 0.16);
      if (quem && quem.stun && quem.state !== 'ko') quem.stun(C.hit + 0.25, 'stagger');
      tl.each((t, dt) => {
        f.vel.x = 0;
        f.vel.z = 0;
        if (h && t < C.hit) h.rotation.z += dt * 26 * (1 - t / C.hit); // o prato ainda freando
      });
      tl.add(C.hit, () => {
        rastro(world, f);
        world.audio.play('slashFinal', { volume: 0.7, pitch: 0.8 });
        if (!quem || quem.state === 'ko' || distXZ(f.pos, quem.pos) > a.reach + 1) return;
        applyHit(world, f, quem, { damage: C.damage, kind: 'ability', knockback: 5.5, hitstun: 0.7, launch: true, lowLaunch: true, unblockable: true, color: 0x8a7a60, sound: 'bladeHit', scale: 1.2, hitstop: 0.12, dir: forwardFromYaw(f.yaw) });
        world.cameraRig.shake(0.35, 0.2);
      });
      tl.end(C.time);
      return { update: (dt) => { const done = tl.update(dt); if (done) pousa(f); return done; }, cancel: () => pousa(f) };
    },
  },

  // △ + L2 — agacha, risca o símbolo com a ponta de ferro e já vê o que vem (as esquivas)
  momentoPlantado: {
    start(f, a, world) {
      const tl = new Timeline();
      const M = a.momento;
      const c = ponto(world, f, M.distance);
      f.vel.set(0, 0, 0);
      f.anim.play('lab_desenha', { restart: true, duration: M.time });
      world.audio.play('ritual', { volume: 0.6, pitch: 0.7 });
      tl.each(() => { f.vel.x = 0; f.vel.z = 0; });
      tl.add(M.time * 0.25, () => {
        plantaMomento(world, f, { ...a, ...M }, c);
        world.fx.burst(c.clone().setY(c.y + 0.1), { count: 10, color: LODO, speed: 2, up: 1.5, life: 0.4, size: 0.12, gravity: 9 });
      });
      tl.add(M.time * 0.75, () => {
        f.dodges = Math.max(f.dodges, a.dodges);
        f.addBuff({ type: 'blessing', name: a.name.toUpperCase(), time: a.duration, duration: a.duration, mult: a.damageMult, affects: ['melee', 'ranged', 'ability'] });
        f.notify(a.name.toUpperCase(), true);
        world.fx.ring(f.chestPos(), { color: a.color, radius: 0.9, life: 0.35, vertical: true, yaw: f.yaw });
      });
      tl.end(M.time);
      return { update: (dt) => tl.update(dt), cancel() {} };
    },
  },

  // △ + ○ — puxa o arame da haste como um arco, laça, arrasta e só então a vítima está no mapa
  arameLaca: {
    start(f, a, world) {
      const A = a.arame, opp = f.opponent;
      const tl = new Timeline();
      const mao = () => f.rig.sockets.handL.getWorldPosition(V());
      const ponta = V();
      const fios = [arameFarpado(world, () => prato(f), mao, 7), arameFarpado(world, () => f.rig.sockets.handR.getWorldPosition(V()), mao, 5)];
      const solta = () => { for (const x of fios.splice(0)) x.stop(); };
      const voo = A.cast + A.fly;
      let laco = false;
      f.vel.set(0, 0, 0);
      if (presente(opp)) f.yaw = yawTo(f.pos, opp.pos);
      f.anim.play('lab_estica', { restart: true, duration: voo + 0.12 });
      world.audio.play('chainThrow', { volume: 0.5, pitch: 1.5 });
      tl.each((t) => {
        f.vel.x = 0;
        f.vel.z = 0;
        if (presente(opp) && t < A.cast) f.yaw = yawTo(f.pos, opp.pos);
        if (t < A.cast) for (const x of fios) x.sai(Math.min(1, t / 0.12));
        else if (fios[0] && !laco) fios[0].sai(Math.min(1, (t - A.cast) / A.fly));
        if (laco) opp.chestPos(ponta);
        for (const x of fios) x.update();
      });
      tl.add(A.cast, () => {
        solta();
        // o alvo é travado no lançamento: quem sai de lado escapa do arame
        const alcance = presente(opp) ? Math.min(a.range, distXZ(f.pos, opp.pos)) : a.range;
        ponta.copy(f.chestPos()).addScaledVector(forwardFromYaw(f.yaw), alcance);
        if (presente(opp)) ponta.y = opp.chestPos().y;
        fios.push(arameFarpado(world, () => prato(f), () => ponta, 22));
        world.audio.play('chainThrow', { volume: 0.9, pitch: 1.1 });
      });
      tl.add(voo, () => {
        const livre = !world.projectiles || !world.projectiles.clearLine || world.projectiles.clearLine(f.chestPos(), ponta, 0.1);
        if (!presente(opp) || !livre || opp.isInvulnerable() || distXZ(opp.pos, ponta) > opp.radius + 0.4 || distXZ(f.pos, opp.pos) > a.range + opp.radius || Math.abs(angleDiff(f.yaw, yawTo(f.pos, opp.pos))) > 50 * DEG) { world.after(0.12, solta); return; }
        const F = forwardFromYaw(yawTo(f.pos, opp.pos));
        const res = applyHit(world, f, opp, { damage: A.damage, kind: 'ability', element: a.element, knockback: 0, hitstun: 0.3, reaction: false, color: a.color, sound: 'bladeHit', scale: 1.3, dir: F });
        if (typeof res !== 'number' || opp.state === 'ko') { world.after(0.12, solta); return; }
        laco = true;
        voltas(world, opp, 0.75);
        world.fx.burst(opp.chestPos(), { count: 22, color: 0x9a0010, speed: 4, up: 1, life: 0.5, size: 0.16, gravity: 8 });
        f.anim.play('lab_puxa', { restart: true, duration: 0.5 });
        world.audio.play('chainPull', { volume: 0.9 });
        world.cameraRig.shake(0.25, 0.18);
        if (distXZ(f.pos, opp.pos) > PASSO) opp.pullTo(V(f.pos.x + F.x * PASSO, opp.pos.y, f.pos.z + F.z * PASSO), { time: A.drag, after: 0.5 });
        else opp.stun(0.45, 'stagger');
        opp.applyBleed(A.bleed, f);
      });
      tl.add(voo + A.drag + 0.05, () => {
        solta();
        if (!laco || opp.state === 'ko') return;
        // o mapa: a vítima marcada (o mesmo efeito de antes)
        const antes = f.findBuff('scent');
        if (antes) antes.time = 0;
        const trilha = world.fx.emitter({ rate: 10, follow: () => opp.chestPos(), particle: { color: a.color, speed: 0.2, spread: 0.3, life: 1.2, size: 0.16, gravity: 2 } });
        world.fx.ring(opp.chestPos(), { color: a.color, radius: 1.2, life: 0.5, vertical: true, yaw: f.yaw });
        world.audio.play('heartbeat', { volume: 0.8 });
        f.addBuff({
          type: 'scent', name: a.name.toUpperCase(), time: a.duration, duration: a.duration, mult: a.damageMult, affects: ['melee', 'ranged', 'ability'], speedMult: a.speedMult,
          onEnd() { trilha.stop(); },
        });
        opp.notify('FAREJADO', true);
      });
      tl.end(voo + A.drag + 0.22);
      return { update: (dt) => tl.update(dt), cancel: solta };
    },
  },

  // ← + □ — no ar desce direto; do chão, salta primeiro. O ferro entra e o prato treme no alto
  fincadaCabo: {
    start(f, a, world) {
      const opp = f.opponent;
      const h = cabeca(f);
      let t = 0, fase = f.onGround ? 'pega' : 'cai', tCrava = 0;
      if (presente(opp) && distXZ(f.pos, opp.pos) < 6) f.yaw = yawTo(f.pos, opp.pos);
      f.vel.set(0, 0, 0);
      f.anim.play('lab_crava_ar', { restart: true, duration: 0.24 });
      const cai = () => { fase = 'cai'; f.onGround = false; f.vel.y = Math.min(f.vel.y, -a.drop); };
      const segue = () => { // no ar, corrige um pouco para cima do alvo
        const F = forwardFromYaw(f.yaw), falta = presente(opp) ? Math.max(0, distXZ(f.pos, opp.pos) - 0.9) : 0;
        const v = Math.min(a.step, falta / 0.25);
        f.vel.x = F.x * v;
        f.vel.z = F.z * v;
      };
      return {
        update(dt) {
          t += dt;
          if (fase === 'pega') {
            f.vel.x = f.vel.z = 0;
            if (t < 0.08) return false;
            fase = 'sobe';
            f.vel.y = a.hop;
            f.onGround = false;
            world.audio.play('jump', { volume: 0.8, pitch: 0.8 });
          }
          if (fase === 'sobe') { segue(); if (f.vel.y > 1.5) return false; cai(); }
          if (fase === 'cai') {
            if (t < 0.12 && f.pos.y - (f.groundY || 0) > 0.6) f.vel.y = 0; // no ar: um instante parado com o ferro erguido
            else if (!f.onGround) f.vel.y = Math.min(f.vel.y, -a.drop);
            segue();
            if (!f.onGround && t < 1.6) return false;
            fase = 'crava';
            f.vel.set(0, 0, 0);
            const F = forwardFromYaw(f.yaw);
            const c = V(f.pos.x + F.x * 0.45, chao(world, f.pos.x + F.x * 0.45, f.pos.z + F.z * 0.45, f.pos.y), f.pos.z + F.z * 0.45);
            f.anim.play('lab_crava', { restart: true, duration: a.recovery });
            labirintoNoChao(world, f, a, c);
            world.fx.play('FX_DUST', c, { scale: 1.2 }); // poeira, não o clarão: no chão claro ele apagava as muretas
            world.fx.burst(c.clone().setY(c.y + 0.15), { count: 20, color: 0x5a5260, kind: 'debris', speed: 5, up: 3, life: 0.6, size: 0.12, gravity: 13 });
            world.audio.play('heavyPunch', { volume: 1, pitch: 0.6 });
            world.audio.play('shockwave', { volume: 0.6, pitch: 0.8 });
            world.cameraRig.shake(0.5, 0.3);
            return false;
          }
          tCrava += dt;
          f.vel.x = f.vel.z = 0;
          if (h) h.rotation.z = Math.sin(tCrava * 85) * 0.35 * Math.max(0, 1 - tCrava / 0.4); // a parabólica vibra
          if (tCrava < a.recovery) return false;
          pousa(f);
          return true;
        },
        cancel: () => pousa(f),
      };
    },
  },
};

// O Aparar, o Capturar Momento e o Mapa Sanguíneo continuam com os tipos que a CPU, o Outro Lado e a ficha já conhecem
// (arenaCounterStance, blessing, predatorScent): quem tem a peça da Antena na ficha usa a versão daqui, os outros nada mudam
export function linkLabirinto(TYPES) {
  const troca = (tipo, novo) => { const velho = TYPES[tipo].start; TYPES[tipo] = { ...TYPES[tipo], start: (f, a, world, ...r) => novo(f, a, world, () => velho(f, a, world, ...r)) }; };
  troca('blessing', (f, a, world, velho) => (a.momento ? TYPES.momentoPlantado.start(f, a, world) : velho()));
  troca('predatorScent', (f, a, world, velho) => (a.arame ? TYPES.arameLaca.start(f, a, world) : velho()));
  troca('arenaCounterStance', (f, a, world, velho) => {
    const seq = velho();
    if (!a.prato || !seq) return seq;
    const P = pratoGira(f, a), st = f.counterStance;
    return {
      update(dt) { P.passo(dt, st.active); const done = seq.update(dt); if (done) P.stop(); return done; },
      cancel() { seq.cancel(); P.stop(); },
    };
  });
}
