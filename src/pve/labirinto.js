// O LABIRINTO INFINITO (Santo Berço, Ato 3; docs/SANTO-BERCO-FASE.md D5, D22, D23 e o fluxograma).
// Cânone (wiki, "O Segredo na Floresta - Episódio 14"): com a rua deserta — os Luzidios foram ao Bosque ver a execução
// do Porteiro —, a Equipe E entra no Labirinto; quem tem o Símbolo "sente as direções" nas queimaduras das costas e só
// enxerga branco, com os amigos como única ligação com o mundo. Meia hora depois veem uma CAVERNA ESCURA no fim de um
// corredor, com um vento estranho saindo de dentro.
// No jogo (D23, aprovado): tudo branco e enevoado; o caminho só aparece para quem tem o Símbolo — a espiral vermelha
// acende no chão na direção certa e pulsa (som) quando ele se vira para ela; no SOLO com o Thiago portador (D26), ele vai
// na frente e o grupo segue; quem se afasta demais do portador vai ficando branco e é PUXADO de volta perdendo um pouco
// de vida (D22); o medo cresce perto da caverna (o coração bate mais rápido, as bordas escurecem). SEM MOBS (dono,
// 2026-12-21: "dentro do labirinto não tem mobs, é outro tipo de desafio, chegar ao final"); o que vai atrapalhar o
// jogador ainda está para decidir (TODO). Termina na boca da caverna central (Ato 4, ainda por fazer).
// Sorteado a cada entrada (um labirinto perfeito com alguns atalhos, pve/maze.js). PROPOSTA: tamanho e números de LAB.
import * as THREE from 'three';
import { generateMaze, mazeDistances } from './maze.js';
import { blocksPointGeneric, resolveBody } from '../combat/positioning.js';
import { tPhrase } from '../i18n/index.js';

const tb = (text) => tPhrase('sb3.', text);

export const LAB = {
  cols: 6,
  rows: 9,
  cell: 7,           // m por célula
  wallH: 4.2,
  wallT: 1.1,
  loops: 0.08,
  fog: 0.085,        // densidade da névoa (~12 m de vista)
  pull: 17,          // longe assim do portador…
  pullAfter: 1.6,    // …por este tempo (s): puxado de volta
  pullCost: 0.06,    // de vida (fração da máxima)
  mouth: 4.2,        // chegou a esta distância da boca da caverna: fim
};

const O = { x: 320, z: -700 };
const cellPos = (c, r) => new THREE.Vector3(O.x + (c - (LAB.cols - 1) / 2) * LAB.cell, 0, O.z + (r - (LAB.rows - 1) / 2) * LAB.cell);
const cellAt = (x, z) => [
  Math.max(0, Math.min(LAB.cols - 1, Math.round((x - O.x) / LAB.cell + (LAB.cols - 1) / 2))),
  Math.max(0, Math.min(LAB.rows - 1, Math.round((z - O.z) / LAB.cell + (LAB.rows - 1) / 2))),
];
export const LAB_ENTRY = { c: 2, r: LAB.rows - 1 };
export const LAB_EXIT = { c: 3, r: 0 };

// o labirinto e o caminho (sem tela; tests/labirinto.test.js)
export function labMaze(rng = Math.random) {
  const m = generateMaze(LAB.cols, LAB.rows, { loops: LAB.loops, rng });
  const dist = mazeDistances(m, LAB_EXIT.c, LAB_EXIT.r);
  return { m, dist, total: dist[LAB_ENTRY.r][LAB_ENTRY.c] };
}

// a próxima célula no rumo da saída (a vizinha aberta com a distância menor)
export function nextCell(M, c, r) {
  const { m, dist } = M;
  let best = null;
  const tryN = (nc, nr, open) => { if (open && (!best || dist[nr][nc] < dist[best[1]][best[0]])) best = [nc, nr]; };
  if (c + 1 < m.cols) tryN(c + 1, r, !m.v[r][c]);
  if (c > 0) tryN(c - 1, r, !m.v[r][c - 1]);
  if (r + 1 < m.rows) tryN(c, r + 1, !m.h[r][c]);
  if (r > 0) tryN(c, r - 1, !m.h[r - 1][c]);
  return best && dist[best[1]][best[0]] < dist[r][c] ? best : null;
}

export function createLabirinto(M) {
  const boxes = [];
  const flicker = [];
  let time = 0;
  const S = cellPos(LAB_ENTRY.c, LAB_ENTRY.r);
  const arena = {
    id: 'santo_berco_labirinto',
    name: 'O Labirinto Infinito',
    radius: 40,
    bounds: { rects: [{ minX: O.x - (LAB.cols * LAB.cell) / 2 + 0.6, maxX: O.x + (LAB.cols * LAB.cell) / 2 - 0.6, minZ: O.z - (LAB.rows * LAB.cell) / 2 - 5.2, maxZ: O.z + (LAB.rows * LAB.cell) / 2 - 0.6 }] }, // minZ: até a boca da caverna (fora da última sebe)
    colliders: [],
    boxes,
    occluders: [],
    solids: [],
    spawns: [{ x: S.x, z: S.z + 1.5 }, { x: S.x + 1, z: S.z + 1.5 }],
    terrain: null,
    movement: null,
    throwables: null,
    fireZones: [],
    dressing: null,
    mouth: null,

    build(scene) {
      const g = new THREE.Group();
      g.name = arena.id;
      scene.add(g);
      arena.group = g;
      buildMaze(g, M, boxes, flicker, arena);
      scene.background = new THREE.Color(0xe6e9ec);
      scene.fog = new THREE.FogExp2(0xe6e9ec, LAB.fog);
    },
    update(dt) {
      time += dt;
      for (const f of flicker) f(time);
    },
    cheer() {},
    crowdPoint() { return null; },
    blocksPoint(p, r = 0) { return blocksPointGeneric(arena, p, r); },
    // a câmera não atravessa a sebe: fica abaixo do topo e é puxada para o corredor
    clampCamera(p) {
      p.y = Math.max(0.8, Math.min(LAB.wallH + 2.6, p.y));
    },
    dispose(sc) {
      if (!arena.group) return;
      sc.remove(arena.group);
      arena.group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
    },
  };
  return arena;
}

// a espiral do Símbolo em vermelho (desenhada com o cristal vermelho, cânone): o rastro que só o portador vê
function spiralGlow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.strokeStyle = '#ff4a3a';
  x.lineWidth = 6;
  x.shadowColor = '#ff2a1a';
  x.shadowBlur = 12;
  x.beginPath();
  for (let a = 0; a < Math.PI * 6; a += 0.08) {
    const r = 3 + a * 2.8;
    const px = 64 + Math.cos(a) * r;
    const py = 64 + Math.sin(a) * r;
    if (a === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildMaze(g, M, boxes, flicker, arena) {
  const { m } = M;
  const C = LAB.cell;
  const T = LAB.wallT;
  const Wd = LAB.cols * C;
  const Dd = LAB.rows * C;
  // o chão: grama clara e pisada (a névoa apaga o resto)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wd + 20, Dd + 30), new THREE.MeshStandardMaterial({ color: 0xaab4a2, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(O.x, 0, O.z - 6);
  floor.receiveShadow = true;
  g.add(floor);
  // AS SEBES: cada parede é um bloco (uma malha instanciada só); a colisão vai para arena.boxes
  const segs = [];
  const seg = (x, z, w, d) => segs.push([x, z, w, d]);
  const x0 = O.x - Wd / 2;
  const z0 = O.z - Dd / 2;
  // a borda (com a entrada ao sul e a saída ao norte abertas)
  for (let c = 0; c < m.cols; c++) {
    if (c !== LAB_EXIT.c) seg(x0 + c * C + C / 2, z0, C + T, T);
    if (c !== LAB_ENTRY.c) seg(x0 + c * C + C / 2, z0 + Dd, C + T, T);
  }
  for (let r = 0; r < m.rows; r++) {
    seg(x0, z0 + r * C + C / 2, T, C + T);
    seg(x0 + Wd, z0 + r * C + C / 2, T, C + T);
  }
  for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols - 1; c++) if (m.v[r][c]) seg(x0 + (c + 1) * C, z0 + r * C + C / 2, T, C + T);
  for (let r = 0; r < m.rows - 1; r++) for (let c = 0; c < m.cols; c++) if (m.h[r][c]) seg(x0 + c * C + C / 2, z0 + (r + 1) * C, C + T, T);
  const hedge = new THREE.MeshStandardMaterial({ color: 0x7e9a78, roughness: 1 });
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hedge, segs.length);
  const mtx = new THREE.Matrix4();
  segs.forEach(([x, z, w, d], i) => {
    const h = LAB.wallH * (0.92 + ((i * 37) % 10) / 60);
    mtx.compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
    inst.setMatrixAt(i, mtx);
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: 10 });
  });
  inst.castShadow = inst.receiveShadow = true;
  g.add(inst);
  // as entradas: dois pilares de pedra na entrada (as estátuas ficam lá fora, no Campo)
  const stone = new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.9 });
  const E = cellPos(LAB_ENTRY.c, LAB_ENTRY.r);
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5, 1.2), stone);
    p.position.set(E.x + sx * (C / 2), 2.5, E.z + C / 2);
    p.castShadow = true;
    g.add(p);
  }

  // A BOCA DA CAVERNA no fim do corredor norte: rochas escuras em arco, o breu lá dentro, o lodo preto escorrendo e
  // o vento que sai (partículas claras puxadas para fora)
  const X = cellPos(LAB_EXIT.c, LAB_EXIT.r);
  const mz = z0 - 6;
  const rock = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.95 });
  for (let k = 0; k <= 10; k++) {
    const a = Math.PI * (k / 10);
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + ((k * 7) % 5) * 0.18, 0), rock);
    r.position.set(X.x + Math.cos(a) * 3.4, Math.sin(a) * 4.2, mz);
    r.rotation.set(k, k * 2, k * 3);
    r.castShadow = true;
    g.add(r);
  }
  const mound = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), rock);
  mound.scale.set(1.2, 0.85, 0.7);
  mound.position.set(X.x, 0, mz - 3.4);
  g.add(mound);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(3.1, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
  dark.position.set(X.x, 0.02, mz + 0.2);
  g.add(dark);
  const lodo = new THREE.MeshStandardMaterial({ color: 0x0a0e08, roughness: 0.2 });
  for (let k = 0; k < 6; k++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1 + (k % 3) * 0.6, 6), lodo);
    s.position.set(X.x - 2.4 + k * 0.95, 3.4 - (k % 3) * 0.3, mz + 0.6);
    g.add(s);
    flicker.push((t) => { s.scale.y = 1 + Math.sin(t * 1.3 + k) * 0.25; });
  }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), lodo);
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.3, 0.8, 1);
  pool.position.set(X.x, 0.015, mz + 2);
  g.add(pool);
  // o VENTO: poeira clara saindo da boca
  const N = 60;
  const pos = new Float32Array(N * 3);
  const seeds = Array.from({ length: N }, () => Math.random());
  const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false }));
  dust.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(dust);
  flicker.push((t) => {
    for (let i = 0; i < N; i++) {
      const k = (t * 0.35 + seeds[i]) % 1;
      pos[i * 3] = X.x + (seeds[(i + 7) % N] - 0.5) * 5 + Math.sin(t + i) * 0.3;
      pos[i * 3 + 1] = 0.3 + seeds[(i + 13) % N] * 3.2;
      pos[i * 3 + 2] = mz + k * 14;
    }
    dust.geometry.attributes.position.needsUpdate = true;
  });
  arena.mouth = new THREE.Vector3(X.x, 0, mz + 1.6);
  // a luz: branca e chapada (tudo é névoa); um pouco mais escuro perto da caverna
  g.add(new THREE.HemisphereLight(0xffffff, 0x9aa090, 1.25));
  g.add(new THREE.AmbientLight(0xffffff, 0.35));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(O.x - 10, 30, O.z + 20);
  sun.target.position.set(O.x, 0, O.z);
  g.add(sun, sun.target);
  const cold = new THREE.PointLight(0x6a5a8a, 3, 10, 1.5);
  cold.position.set(X.x, 2, mz + 1);
  g.add(cold);
}

// ---------------------------------------------------------------- o andamento
export class LabirintoAct {
  constructor(d, M) {
    this.d = d;
    this.w = d.world;
    this.M = M;
    this.departing = false;
    this.ended = false;
    this.far = new Map(); // quem está longe do portador há quanto tempo
    this.pulls = 0;
    this.beat = 0;
    this.pulse = 0;
    this.lastRight = false;
    const tex = spiralGlow();
    this.trail = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.trail.rotation.x = -Math.PI / 2;
    this.trail.renderOrder = 3;
    this.w.scene.add(this.trail);
    // a tela que fica BRANCA para quem se afasta (D22) e a borda escura do medo (D23)
    this.white = document.createElement('div');
    this.white.className = 'sb-lab-white';
    this.fear = document.createElement('div');
    this.fear.className = 'sb-lab-fear';
    const host = d.pveHud?.root || document.body;
    host.appendChild(this.white);
    host.appendChild(this.fear);
    // o Thiago vai na frente quando é ele quem tem o Símbolo (ThiagoAlly.update lê d.thiagoGuide)
    d.thiagoGuide = (T) => (this.carrierIsThiago() ? this.guideFor(T) : null);
  }

  // quem tem o Símbolo: o Thiago (se ele anda junto), ou o jogador escolhido
  carrierIsThiago() { return this.d.run?.simbolo === 'thiago' && !!this.d.thiago; }
  carrier() {
    if (this.carrierIsThiago()) return this.d.thiago;
    const id = this.d.run?.simbolo;
    const p = id === 'p2' && this.d.players[1] ? this.d.players[1] : this.d.players[0];
    return p && p.state !== 'ko' ? p : this.d.players.find((q) => q.state !== 'ko') || this.d.player;
  }

  setupTasks(T) {
    this.tasks = T;
    if (!T) return;
    T.tasks = T.tasks.filter((q) => q.done && q.kind !== 'main' && q.kind !== 'past');
    T.setMain('sb_lab_atravessar', this.carrierIsThiago() ? tb('Siga o Thiago pelo Labirinto') : tb('Siga a espiral até o fim do Labirinto'));
    T.add({ id: 'sb_lab_junto', text: tb('Atravesse sem ninguém se perder') });
  }

  saveState() { return {}; }

  // o quanto do caminho já foi andado pelo portador (0 na entrada, 1 na saída)
  progress() {
    const c = this.carrier();
    if (!c) return 0;
    const [cc, cr] = cellAt(c.pos.x, c.pos.z);
    const d = this.M.dist[cr][cc];
    return Number.isFinite(d) ? 1 - d / Math.max(1, this.M.total) : 0;
  }

  // o próximo ponto do caminho a partir de `pos` (o centro da próxima célula; no fim, a boca da caverna)
  nextPoint(pos) {
    const [c, r] = cellAt(pos.x, pos.z);
    if (c === LAB_EXIT.c && r === LAB_EXIT.r) return this.w.arena.mouth.clone();
    const n = nextCell(this.M, c, r);
    if (!n) return cellPos(c, r);
    const here = cellPos(c, r);
    // ainda longe do centro da célula atual numa curva: primeiro vai para o centro (não corta a quina da sebe)
    const to = cellPos(n[0], n[1]);
    const side = Math.abs(to.x - here.x) > 0.1 ? Math.abs(pos.z - here.z) : Math.abs(pos.x - here.x);
    return side > 1.2 ? here : to;
  }

  // o Thiago portador: anda o caminho, mas espera o grupo (não some na névoa)
  guideFor(T) {
    const lead = this.d.players.filter((p) => p.state !== 'ko');
    const near = Math.min(...lead.map((p) => Math.hypot(p.pos.x - T.pos.x, p.pos.z - T.pos.z)));
    if (near > 7.5) return T.pos.clone();
    if (this.w.arena.mouth && Math.hypot(this.w.arena.mouth.x - T.pos.x, this.w.arena.mouth.z - T.pos.z) < 3) return T.pos.clone();
    return this.nextPoint(T.pos);
  }

  talkers() { return []; }
  verb() { return ''; }
  talkScene() { return null; }
  onTalked() {}
  hideMarks() { this.trail.visible = false; }

  objectiveText() {
    return this.carrierIsThiago() ? tb('Siga o Thiago pelo Labirinto') : tb('Siga a espiral até o fim do Labirinto');
  }

  // a seta amarela: o Thiago portador (ou nada: o caminho é a espiral, só de quem tem o Símbolo)
  target() { return this.carrierIsThiago() ? this.d.thiago.pos : null; }

  update(dt) {
    if (this.ended) return;
    const d = this.d;
    const C = this.carrier();
    if (!C) return;
    this.age = (this.age || 0) + dt;
    const talking = !!(d.dialogue || d.sceneQ || d.partSwap);
    // A ESPIRAL no chão: na frente do portador, no rumo certo; acende mais quando ele está virado para lá
    const nxt = this.nextPoint(C.pos);
    const dir = new THREE.Vector3(nxt.x - C.pos.x, 0, nxt.z - C.pos.z);
    const dl = dir.length();
    this.pulse += dt;
    if (dl > 0.3 && !talking) {
      dir.multiplyScalar(1 / dl);
      const k = Math.min(2.4, dl);
      this.trail.visible = true;
      this.trail.position.set(C.pos.x + dir.x * k, 0.05, C.pos.z + dir.z * k);
      this.trail.rotation.z = this.pulse * 1.5;
      const face = C.yaw ?? 0;
      const right = Math.cos(Math.atan2(dir.x, dir.z) - face) > 0.82;
      const base = this.carrierIsThiago() ? 0.35 : 0.55;
      this.trail.material.opacity = base + (right ? 0.35 : 0) + Math.sin(this.pulse * 5) * 0.1;
      // virou para o lado certo: a marca nas costas queima (um pulso de som, não mais que 1 a cada 1,2 s)
      if (right && !this.lastRight && !this.carrierIsThiago() && (this.pulseCd || 0) <= 0) {
        this.w.audio.play('heartbeat', { volume: 0.35, pitch: 1.6 });
        this.pulseCd = 1.2;
      }
      this.lastRight = right;
    } else this.trail.visible = false;
    this.pulseCd = (this.pulseCd || 0) - dt;
    if (talking) return;

    // O MEDO: perto da caverna o coração bate mais rápido e a borda escurece
    const prog = this.progress();
    const fear = Math.max(0, (prog - 0.45) / 0.55);
    this.fear.style.opacity = (fear * 0.85).toFixed(3);
    this.beat -= dt;
    if (fear > 0 && this.beat <= 0) {
      this.beat = 1.8 - fear * 1.1;
      this.w.audio.play('heartbeat', { volume: 0.25 + fear * 0.45 });
    }

    // QUEM SE AFASTA do portador vai ficando branco e é puxado de volta (D22)
    let worst = 0;
    for (const p of d.players) {
      if (p === C || p.state === 'ko') continue;
      const dd = Math.hypot(p.pos.x - C.pos.x, p.pos.z - C.pos.z);
      let t = this.far.get(p) || 0;
      t = dd > LAB.pull ? t + dt : Math.max(0, t - dt * 2);
      this.far.set(p, t);
      worst = Math.max(worst, Math.min(1, dd / LAB.pull - 0.55) * 1.6, t / LAB.pullAfter);
      if (t >= LAB.pullAfter) this.pullBack(p, C);
    }
    this.white.style.opacity = Math.max(0, Math.min(0.85, worst * 0.85)).toFixed(3);

    // A BOCA DA CAVERNA
    const mouth = this.w.arena.mouth;
    const alive = (d.copias || []).some((z) => z.alive && z.state !== 'die');
    const near = (q) => q && Math.hypot(q.pos.x - mouth.x, q.pos.z - mouth.z) < LAB.mouth;
    if (mouth && !alive && (near(C) || d.players.some((p) => p.state !== 'ko' && near(p)))) this.reachCave();
  }

  pullBack(p, C) {
    this.far.set(p, 0);
    this.pulls++;
    if (this.tasks) this.tasks.fail('sb_lab_junto');
    const back = (C.yaw || 0) + Math.PI;
    const to = new THREE.Vector3(C.pos.x + Math.sin(back) * 1.6, 0, C.pos.z + Math.cos(back) * 1.6);
    resolveBody(this.w.arena, to, 0.5);
    p.pos.copy(to);
    p.vel?.set(0, 0, 0);
    p.health = Math.max(1, p.health - p.maxHealth * LAB.pullCost);
    this.d.hud.callout(tb('PUXADO DE VOLTA'), '#ffffff');
    this.w.audio.play('teleport', { volume: 0.6, pitch: 0.7 });
  }

  reachCave() {
    if (this.ended) return;
    this.ended = true;
    this.trail.visible = false;
    if (this.tasks) {
      this.tasks.complete('sb_lab_atravessar');
      if (!this.pulls) this.tasks.complete('sb_lab_junto');
    }
    this.w.audio.play('wind', { volume: 0.8 });
    const scene = 'santo_berco_labirinto_caverna';
    this.d.playSceneById ? this.d.playSceneById(scene, () => this.d.finishLabirinto()) : this.d.finishLabirinto();
  }

  dispose() {
    this.w.scene.remove(this.trail);
    this.trail.geometry.dispose();
    this.trail.material.map?.dispose();
    this.trail.material.dispose();
    this.white.remove();
    this.fear.remove();
    if (this.d.thiagoGuide) this.d.thiagoGuide = null;
  }
}
