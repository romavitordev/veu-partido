// O LABIRINTO INFINITO (Santo Berço, Ato 3; docs/SANTO-BERCO-FASE.md D5, D22, D23 e o fluxograma).
// Cânone (wiki, "O Segredo na Floresta - Episódio 14"): com a rua deserta — os Luzidios foram ao Bosque ver a execução
// do Porteiro —, a Equipe E entra no Labirinto; quem tem o Símbolo "sente as direções" nas queimaduras das costas e só
// enxerga branco, com os amigos como única ligação com o mundo. Meia hora depois veem uma CAVERNA ESCURA no fim de um
// corredor, com um vento estranho saindo de dentro.
// No jogo (D23, aprovado): tudo branco e enevoado; o caminho só aparece para quem tem o Símbolo — a espiral vermelha
// acende no chão na direção certa e pulsa (som) quando ele se vira para ela; no SOLO com o Thiago portador (D26), ele vai
// na frente e o grupo segue; quem se afasta demais do portador vai ficando branco e é PUXADO de volta perdendo um pouco
// de vida (D22); o medo cresce perto da caverna (o coração bate mais rápido, as bordas escurecem). SEM MOBS (dono,
// 2026-12-21: "dentro do labirinto não tem mobs, é outro tipo de desafio, chegar ao final"). Termina na boca da
// caverna central (Ato 4, ainda por fazer).
// OS DESAFIOS (dono, 2026-12-21: "o labirinto precisa de desafios, está muito fácil. Veja o cânone"). Cânone (wiki,
// Santo Berço): o Labirinto é feito de PLANTAS VIVAS QUE CONSTROEM OS CAMINHOS e tem uma estrutura ilusória que
// redireciona quem entra; a equipe só entra porque os Luzidios foram ao Bosque ver a execução do Porteiro. No jogo
// (PROPOSTA ancorada nisso):
//  1) AS SEBES VIVAS: de tempos em tempos as sebes brotam (aviso: um broto claro sobe do chão) e crescem fechando um
//     corredor — de preferência o caminho à frente —, enquanto outra se abre noutro lugar. Sempre sobra caminho; a
//     espiral refaz o rumo. Uma sebe pode fechar entre você e o portador: aí é dar a volta antes de ser puxado.
//  2) A EXECUÇÃO DO PORTEIRO: um prazo. Acabou o tempo, os Luzidios voltam do Bosque — a névoa engrossa, as sebes se
//     mexem com o dobro da pressa e quem se afasta é puxado mais cedo (a tarefa opcional falha; a fase segue).
//  3) O TAMANHO e o ritmo crescem com a dificuldade (LAB_DIFF).
// A TENSÃO (dono, 2026-12-24; sem vulto e sem inimigo, só clima): pve/tensao.js. Aperta com o prazo que se esgota, com a
// caverna perto, com quem se afasta do portador e com cada sebe que se mexe; e a névoa respira.
// Sorteado a cada entrada (um labirinto perfeito com alguns atalhos, pve/maze.js). PROPOSTA: tamanho e números de LAB.
import * as THREE from 'three';
import { generateMaze, mazeDistances } from './maze.js';
import { localRandom } from '../core/localRandom.js';
import { blocksPointGeneric, resolveBody } from '../combat/positioning.js';
import { tPhrase } from '../i18n/index.js';
import { Tensao, juntar } from './tensao.js';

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
  losses: 3,         // na 3ª vez que alguém se perde do portador, cai ali mesmo (dono, 2026-12-24)
  mouth: 4.2,        // chegou a esta distância da boca da caverna: fim
};

// por dificuldade: o tamanho (células), de quantos em quantos segundos as sebes se mexem, quantas trocas por vez e o
// prazo até os Luzidios voltarem (s). PROPOSTA
export const LAB_DIFF = {
  // medido (normal, o portador andando sem parar e ninguém se perdendo): ~38 s; o prazo é ~4× isso
  // (dono, 2026-12-24: "deve ser difícil de perder esse tempo"; antes 85–100 s)
  easy: { cols: 6, rows: 9, every: 15, swaps: 1, time: 180, foes: 4, fakes: 1 },
  normal: { cols: 7, rows: 10, every: 11, swaps: 2, time: 165, foes: 5, fakes: 2 },
  hard: { cols: 8, rows: 11, every: 9, swaps: 2, time: 165, foes: 6, fakes: 2 },
  superhard: { cols: 8, rows: 12, every: 8, swaps: 3, time: 160, foes: 7, fakes: 3 },
  annihilation: { cols: 9, rows: 12, every: 6.5, swaps: 3, time: 160, foes: 8, fakes: 3 },
};
// OS LUZIDIOS DE VOLTA (dono, 2026-12-24): o prazo acabou, eles entram no Labirinto atrás do grupo. `foes` (acima) = quantos
// ao mesmo tempo; quem cai é trocado por outro. Dá para fugir: a boca da caverna fica aberta. PROPOSTA os números
export const LAB_FOES = { first: 2.5, every: 3.5, near: 10, path: 7 };
// OS SUSSURROS de quem leva o Símbolo (wiki: carregar o Símbolo arrisca a loucura; PROPOSTA as falas e os tempos):
// de tempos em tempos o portador diz em voz alta o que o Santo cochicha (some sozinho, não para o jogo)
export const LAB_WHISPER = {
  first: 9, every: 15, time: 5,
  lines: [
    'Tem alguém falando dentro da minha cabeça. Não é a minha voz.',
    'As paredes mudam, mas o fio não. Ele quer que eu chegue.',
    'Se eu paro de andar, ele fala mais alto.',
    'Se eu correr sozinho para o fundo, me segurem.',
  ],
};

export const HEDGE = { stretch: 2, lateStretch: 1, warn: 1.8, grow: 0.8, late: 0.7, lateFog: 1.45, latePull: 0.75 };

const O = { x: 320, z: -700 };
const dims = (M) => (M ? M.m : LAB);
export const cellPos = (c, r, M) => { const D = dims(M); return new THREE.Vector3(O.x + (c - (D.cols - 1) / 2) * LAB.cell, 0, O.z + (r - (D.rows - 1) / 2) * LAB.cell); };
export const cellAt = (x, z, M) => {
  const D = dims(M);
  return [
    Math.max(0, Math.min(D.cols - 1, Math.round((x - O.x) / LAB.cell + (D.cols - 1) / 2))),
    Math.max(0, Math.min(D.rows - 1, Math.round((z - O.z) / LAB.cell + (D.rows - 1) / 2))),
  ];
};
const entryOf = (cols, rows) => ({ c: Math.floor((cols - 1) / 2), r: rows - 1 });
const exitOf = (cols) => ({ c: Math.ceil((cols - 1) / 2), r: 0 });
export const LAB_ENTRY = entryOf(LAB.cols, LAB.rows);
export const LAB_EXIT = exitOf(LAB.cols);

// o labirinto e o caminho (sem tela; tests/labirinto.test.js). Sem dificuldade: o tamanho de LAB
export function labMaze(rng = Math.random, difficulty = null) {
  const cfg = LAB_DIFF[difficulty] || null;
  const cols = cfg ? cfg.cols : LAB.cols;
  const rows = cfg ? cfg.rows : LAB.rows;
  const m = generateMaze(cols, rows, { loops: LAB.loops, rng });
  const entry = entryOf(cols, rows);
  const exit = exitOf(cols);
  const dist = mazeDistances(m, exit.c, exit.r);
  return { m, dist, total: dist[entry.r][entry.c], entry, exit, cfg: cfg || LAB_DIFF.easy };
}

// O BAÚ do Labirinto: num beco sem saída perto do caminho do portador (até 2 células: longe disso, quem vai buscar é
// puxado de volta — LAB.pull). O mais fundo dos que servem
export function labChests(M) {
  const { ends, near } = labEnds(M);
  return ends.length ? [endSpot(M, ends[0], near)] : [];
}

// AS DISTRAÇÕES (dono, 2026-12-24: "Podem ter distrações no labirinto como báus falsos"): os baús falsos (iguais ao de
// verdade, mas sem o brilho em volta) nos outros becos e, faltando beco, nos desvios até 2 células do caminho; e duas
// espirais falsas logo depois de uma bifurcação errada, que apagam quando alguém chega perto (PROPOSTA). Nunca dois na
// mesma célula
export function labDecoys(M, taken = []) {
  const { ends, near, side } = labEnds(M);
  const used = new Set(taken.map((q) => `${q.x},${q.z}`));
  const total = Math.max(1, M.total);
  const pick = (list, n) => {
    const out = [];
    for (const E of list) {
      if (out.length >= n) break;
      const s = endSpot(M, E, near);
      if (used.has(`${s.x},${s.z}`)) continue;
      used.add(`${s.x},${s.z}`);
      out.push(s);
    }
    return out;
  };
  // as espirais, uma na 1ª metade do caminho e outra na 2ª: as bifurcações mais perto de 1/3 e 2/3
  const forks = side.filter((E) => E.far === 1 && !ends.some((q) => q.c === E.c && q.r === E.r));
  const at = (E) => M.dist[E.r][E.c] / total;
  const spirals = [0.67, 0.33].flatMap((k) => pick([...forks].filter((E) => Math.abs(at(E) - k) < 0.25).sort((p, q) => Math.abs(at(p) - k) - Math.abs(at(q) - k)), 1));
  const deep = side.filter((E) => E.far === 2);
  return { chests: pick([...ends, ...deep], M.cfg.fakes ?? 2), spirals };
}

// os becos sem saída até 2 células do caminho, o mais fundo primeiro
function labEnds(M) {
  const { m, dist } = M, near = (c, r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c + a, r + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < m.cols && b < m.rows && !wallOn(m, wallBetween([c, r], [a, b])));
  const route = new Set();
  for (let at = [M.entry.c, M.entry.r]; at; at = near(...at).find(([a, b]) => dist[b][a] < dist[at[1]][at[0]])) route.add(`${at}`);
  const ends = [], side = []; // side: todo desvio até 2 células do caminho, com ou sem saída
  for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
    if (route.has(`${[c, r]}`)) continue;
    const by = near(c, r), far = by.some((a) => route.has(`${a}`)) ? 1 : by.some((a) => near(...a).some((b) => route.has(`${b}`))) ? 2 : 9;
    if (far === 9) continue;
    side.push({ c, r, far });
    if (by.length === 1) ends.push({ c, r, far });
  }
  return { ends: ends.sort((a, b) => b.far - a.far || a.r - b.r || a.c - b.c), side, near };
}
function endSpot(M, E, near) {
  const [oc, or] = near(E.c, E.r)[0]; // de frente para a única entrada
  const P = cellPos(E.c, E.r, M);
  return { x: P.x, z: P.z, yaw: Math.atan2(oc - E.c, or - E.r) };
}

// todas as células alcançam a saída?
function connected(m, exit) {
  const d = mazeDistances(m, exit.c, exit.r);
  return d.every((row) => row.every(Number.isFinite));
}
const setWall = (m, w, on) => { if (w.k === 'v') m.v[w.r][w.c] = on; else m.h[w.r][w.c] = on; };
const wallOn = (m, w) => (w.k === 'v' ? m.v[w.r][w.c] : m.h[w.r][w.c]);
const wallCells = (w) => (w.k === 'v' ? [[w.c, w.r], [w.c + 1, w.r]] : [[w.c, w.r], [w.c, w.r + 1]]);
const wallBetween = (a, b) => (a[1] === b[1] ? { k: 'v', r: a[1], c: Math.min(a[0], b[0]) } : { k: 'h', r: Math.min(a[1], b[1]), c: a[0] });

// AS SEBES VIVAS (sem tela; tests/labirinto.test.js): `swaps` trocas — abre uma sebe fechada e fecha um corredor
// aberto, de preferência no caminho de `from` até a saída (o rumo muda), nunca encostado numa célula de `avoid`
// (onde há gente: ninguém fica preso dentro da sebe) e sem nunca separar uma célula da saída. Não mexe em M: devolve
// a lista { open: [...], close: [...] } para animar
// stretch: quanto (em células) cada troca pode alongar o caminho do portador; cap: o caminho nunca passa disso (o da
// entrada no começo). Sem esses limites as trocas iam empurrando a caverna para longe e o Labirinto não acabava
export function planShift(M, { rng = Math.random, swaps = 1, avoid = [], from = null, stretch = HEDGE.stretch, cap = M.total } = {}) {
  const m = { ...M.m, v: M.m.v.map((r) => r.slice()), h: M.m.h.map((r) => r.slice()) };
  const bad = new Set(avoid.map(([c, r]) => `${c},${r}`));
  const touches = (w) => wallCells(w).some(([c, r]) => bad.has(`${c},${r}`));
  const all = [];
  for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols - 1; c++) all.push({ k: 'v', r, c });
  for (let r = 0; r < m.rows - 1; r++) for (let c = 0; c < m.cols; c++) all.push({ k: 'h', r, c });
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const out = { open: [], close: [] };
  const same = (a, b) => a.k === b.k && a.r === b.r && a.c === b.c;
  let base = null;
  for (let s = 0; s < swaps; s++) {
    // o caminho de agora, do portador à saída (as passagens dele são as preferidas para fechar)
    const route = [];
    if (from) {
      const dist = mazeDistances(m, M.exit.c, M.exit.r);
      let [c, r] = from;
      for (let k = 0; k < 60 && Number.isFinite(dist[r][c]) && dist[r][c] > 0; k++) {
        const n = nextCell({ m, dist }, c, r);
        if (!n) break;
        if (k >= 1) route.push(wallBetween([c, r], n)); // não a passagem colada no portador
        [c, r] = n;
      }
    }
    const shut = shuffle(all.filter((w) => wallOn(m, w) && !out.close.some((q) => same(q, w))));
    // a que abre não pode virar atalho: entre as primeiras sorteadas, uma que não encurte o caminho do portador
    const far = (mm) => (from ? mazeDistances(mm, M.exit.c, M.exit.r)[from[1]][from[0]] : 0);
    const now = far(m);
    if (base === null) base = now; // o limite vale para a troca inteira (todas as passagens dela juntas)
    let opened = null;
    for (const w of shut.slice(0, 14)) {
      setWall(m, w, false);
      const ok = far(m) >= now;
      setWall(m, w, true);
      if (ok) { opened = w; break; }
    }
    opened = opened || shut[0];
    if (!opened) break;
    setWall(m, opened, false);
    const free = (w) => !wallOn(m, w) && !touches(w) && !same(w, opened) && !out.open.some((q) => same(q, w));
    const cands = [...shuffle(route.filter(free)), ...shuffle(all.filter(free))];
    let closed = null;
    const most = Math.min(base + stretch, Math.max(now, cap ?? Infinity));
    for (const w of cands) {
      setWall(m, w, true);
      if (connected(m, M.exit) && (!from || far(m) <= most)) { closed = w; break; }
      setWall(m, w, false);
    }
    if (!closed) { setWall(m, opened, true); continue; }
    out.open.push(opened);
    out.close.push(closed);
  }
  return out;
}

// as células do caminho de `a` até `b` (as duas inclusive) pelo labirinto de agora
export function pathCells(m, a, b) {
  const dist = mazeDistances(m, b[0], b[1]);
  const out = [a];
  let [c, r] = a;
  for (let k = 0; k < 200 && Number.isFinite(dist[r]?.[c]) && dist[r][c] > 0; k++) {
    const n = nextCell({ m, dist }, c, r);
    if (!n) break;
    out.push(n);
    [c, r] = n;
  }
  return out;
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
  const S = cellPos(M.entry.c, M.entry.r, M);
  const Wd = M.m.cols * LAB.cell;
  const Dd = M.m.rows * LAB.cell;
  const arena = {
    id: 'santo_berco_labirinto',
    name: 'O Labirinto Infinito',
    radius: 40,
    bounds: { rects: [{ minX: O.x - Wd / 2 + 0.6, maxX: O.x + Wd / 2 - 0.6, minZ: O.z - Dd / 2 - 5.2, maxZ: O.z + Dd / 2 - 0.6 }] }, // minZ: até a boca da caverna (fora da última sebe)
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
    hedges: null, // as sebes de dentro, uma por parede possível (LabirintoAct.shift as faz crescer e abrir)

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
      if (arena.hedges) arena.hedges.update(dt);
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
  const Wd = m.cols * C;
  const Dd = m.rows * C;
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
    if (c !== M.exit.c) seg(x0 + c * C + C / 2, z0, C + T, T);
    if (c !== M.entry.c) seg(x0 + c * C + C / 2, z0 + Dd, C + T, T);
  }
  for (let r = 0; r < m.rows; r++) {
    seg(x0, z0 + r * C + C / 2, T, C + T);
    seg(x0 + Wd, z0 + r * C + C / 2, T, C + T);
  }
  // as de dentro: TODA parede possível tem a sua sebe (as abertas ficam no chão), para crescer e abrir (as sebes vivas)
  const inner = [];
  for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols - 1; c++) inner.push({ k: 'v', r, c, x: x0 + (c + 1) * C, z: z0 + r * C + C / 2, w: T, d: C + T });
  for (let r = 0; r < m.rows - 1; r++) for (let c = 0; c < m.cols; c++) inner.push({ k: 'h', r, c, x: x0 + c * C + C / 2, z: z0 + (r + 1) * C, w: C + T, d: T });
  const hedge = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hedge, segs.length + inner.length);
  const mtx = new THREE.Matrix4();
  const q0 = new THREE.Quaternion();
  const GREEN = new THREE.Color(0x7e9a78);
  const SPROUT = new THREE.Color(0xc2d98a); // o broto novo, claro: o aviso de que ali vai fechar
  const put = (i, x, z, w, d, h) => {
    mtx.compose(new THREE.Vector3(x, Math.max(0.001, h) / 2, z), q0, new THREE.Vector3(h > 0.01 ? w : 0.001, Math.max(0.001, h), h > 0.01 ? d : 0.001));
    inst.setMatrixAt(i, mtx);
  };
  segs.forEach(([x, z, w, d], i) => {
    const h = LAB.wallH * (0.92 + ((i * 37) % 10) / 60);
    put(i, x, z, w, d, h);
    inst.setColorAt(i, GREEN);
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: 10 });
  });
  inner.forEach((W, k) => {
    W.i = segs.length + k;
    W.full = LAB.wallH * (0.92 + ((W.i * 37) % 10) / 60);
    W.box = { minX: W.x - W.w / 2, maxX: W.x + W.w / 2, minZ: W.z - W.d / 2, maxZ: W.z + W.d / 2, h: 10 };
    const on = W.k === 'v' ? m.v[W.r][W.c] : m.h[W.r][W.c];
    W.cur = W.goal = on ? 1 : 0;
    W.sprout = false;
    if (on) boxes.push(W.box);
    put(W.i, W.x, W.z, W.w, W.d, W.full * W.cur);
    inst.setColorAt(W.i, GREEN);
  });
  inst.castShadow = inst.receiveShadow = true;
  g.add(inst);
  const col = new THREE.Color();
  arena.hedges = {
    list: inner,
    find: (w) => inner.find((W) => W.k === w.k && W.r === w.r && W.c === w.c),
    // o aviso: o broto claro sobe até ~1/4 da altura (sem colisão ainda)
    sprout(W) { W.sprout = true; W.goal = 0.24; },
    // fecha de vez: a colisão entra agora (quem estiver em cima é empurrado pelo LabirintoAct)
    close(W) { W.sprout = false; W.goal = 1; if (!boxes.includes(W.box)) boxes.push(W.box); },
    open(W) { W.goal = 0; const i = boxes.indexOf(W.box); if (i >= 0) boxes.splice(i, 1); },
    update(dt) {
      let dirty = false;
      for (const W of inner) {
        if (W.cur === W.goal) continue;
        const step = dt / HEDGE.grow;
        W.cur = W.cur < W.goal ? Math.min(W.goal, W.cur + step) : Math.max(W.goal, W.cur - step);
        put(W.i, W.x, W.z, W.w, W.d, W.full * W.cur);
        col.copy(GREEN).lerp(SPROUT, W.sprout ? 1 : Math.max(0, 1 - W.cur) * 0.6);
        inst.setColorAt(W.i, col);
        dirty = true;
      }
      if (dirty) { inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; inst.computeBoundingSphere(); }
    },
  };
  // as entradas: dois pilares de pedra na entrada (as estátuas ficam lá fora, no Campo)
  const stone = new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.9 });
  const E = cellPos(M.entry.c, M.entry.r, M);
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5, 1.2), stone);
    p.position.set(E.x + sx * (C / 2), 2.5, E.z + C / 2);
    p.castShadow = true;
    g.add(p);
  }

  // A BOCA DA CAVERNA no fim do corredor norte: rochas escuras em arco, o breu lá dentro, o lodo preto escorrendo e
  // o vento que sai (partículas claras puxadas para fora)
  const X = cellPos(M.exit.c, M.exit.r, M);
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
    this.losses = new Map(); // quantas vezes cada um se perdeu do portador
    this.ways = new Map(); // os mapas de distância até cada célula (steer); apagados quando as sebes mudam
    this.foeT = LAB_FOES.first;
    this.decoys = [];
    this.cfg = M.cfg || LAB_DIFF.normal;
    this.shiftT = Math.min(this.cfg.every, 6); // a 1ª troca das sebes logo no começo (ensina o que vai acontecer)
    this.pending = null; // a troca anunciada (os brotos subindo): { open, close, t }
    this.timeLeft = this.cfg.time; // a execução do Porteiro: o prazo até os Luzidios voltarem
    this.late = false;
    this.shownSec = -1;
    this.pulse = 0;
    this.lastRight = false;
    const tex = spiralGlow();
    this.trail = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.trail.rotation.x = -Math.PI / 2;
    this.trail.renderOrder = 3;
    this.w.scene.add(this.trail);
    // a tela que fica BRANCA para quem se afasta (D22)
    this.white = document.createElement('div');
    this.white.className = 'sb-lab-white';
    const host = d.pveHud?.root || document.body;
    host.appendChild(this.white);
    // o MEDO (D23): a vinheta, o coração e os ruídos atrás das sebes (só tela e som)
    this.tensao = new Tensao(d, { onde: () => this.behindHedge() });
    this.susto = 0; // a sebe que se mexeu agora há pouco
    this.fogBase = this.w.scene.fog?.density || 0;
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
    this.mainThiago = this.carrierIsThiago();
    T.setMain('sb_lab_atravessar', this.carrierIsThiago() ? tb('Siga o Thiago pelo Labirinto') : tb('Siga a espiral até o fim do Labirinto'));
    T.add({ id: 'sb_lab_junto', text: tb('Atravesse sem ninguém se perder') });
    T.add({ id: 'sb_lab_tempo', text: tb('Chegue antes de os Luzidios voltarem do Bosque') });
  }

  saveState() { return {}; }

  // o quanto do caminho já foi andado pelo portador (0 na entrada, 1 na saída)
  progress() {
    const c = this.carrier();
    if (!c) return 0;
    const [cc, cr] = cellAt(c.pos.x, c.pos.z, this.M);
    const d = this.M.dist[cr][cc];
    return Number.isFinite(d) ? 1 - d / Math.max(1, this.M.total) : 0;
  }

  // o próximo ponto do caminho a partir de `pos` (o centro da próxima célula; no fim, a boca da caverna)
  nextPoint(pos) {
    const M = this.M;
    const [c, r] = cellAt(pos.x, pos.z, M);
    if (c === M.exit.c && r === M.exit.r) return this.w.arena.mouth.clone();
    const n = nextCell(M, c, r);
    if (!n) return cellPos(c, r, M);
    const here = cellPos(c, r, M);
    // ainda longe do centro da célula atual numa curva: primeiro vai para o centro (não corta a quina da sebe)
    const to = cellPos(n[0], n[1], M);
    const side = Math.abs(to.x - here.x) > 0.1 ? Math.abs(pos.z - here.z) : Math.abs(pos.x - here.x);
    return side > 1.2 ? here : to;
  }

  // o próximo ponto de `from` até `to` pelos corredores (null: estão na mesma célula ou de frente um para o outro)
  steer(from, to) {
    const M = this.M;
    const [c, r] = cellAt(from.x, from.z, M);
    const [tc, tr] = cellAt(to.x, to.z, M);
    if (c === tc && r === tr) return null;
    const key = tr * 100 + tc;
    let dist = this.ways.get(key);
    if (!dist) { if (this.ways.size > 40) this.ways.clear(); this.ways.set(key, dist = mazeDistances(M.m, tc, tr)); }
    const n = nextCell({ m: M.m, dist }, c, r);
    if (!n) return null;
    const here = cellPos(c, r, M), there = cellPos(n[0], n[1], M);
    const side = Math.abs(there.x - here.x) > 0.1 ? Math.abs(from.z - here.z) : Math.abs(from.x - here.x);
    if (side > 1.6) return here; // primeiro o meio do corredor: não raspa na quina
    return dist[r][c] === 1 ? null : there;
  }

  // ---------------------------------------------------------------- as distrações
  placeDecoys({ chests, spirals }) {
    for (const s of chests) {
      const c = this.d.spawnChest(s, 0, { fixed: true });
      c.fake = true;
      c.glow.visible = false; // a dica: o baú de verdade brilha
    }
    for (const s of spirals) {
      const m = this.trail.clone();
      m.material = this.trail.material.clone();
      m.position.set(s.x, 0.05, s.z); // no meio do desvio: quem está na bifurcação enxerga
      this.w.scene.add(m);
      this.decoys.push({ m, o: 0.6, out: false });
    }
  }

  updateDecoys(dt) {
    for (const D of this.decoys) {
      if (!D.out && this.d.players.some((p) => p.state !== 'ko' && Math.hypot(p.pos.x - D.m.position.x, p.pos.z - D.m.position.z) < 2.6)) {
        D.out = true;
        this.w.audio.play('drain', { volume: 0.35, pitch: 0.6 });
        this.d.hud.callout(tb('ERA SÓ A MARCA CHAMANDO'), '#e6e9ec');
      }
      if (D.out) D.o = Math.max(0, D.o - dt * 0.8);
      D.m.visible = D.o > 0;
      D.m.rotation.z = -this.pulse * 1.5; // gira ao contrário da verdadeira: quem repara não cai
      D.m.material.opacity = D.o * (0.85 + Math.sin(this.pulse * 5) * 0.15);
    }
  }

  // abriu um baú falso: nada dentro, só a névoa — e, fora do Fácil, um Luzidio que ficou para trás
  fakeOpened(c) {
    this.w.fx.burst(new THREE.Vector3(c.pos.x, 0.6, c.pos.z), { count: 26, color: 0xe6e9ec, kind: 'smoke', speed: 2.4, up: 1.4, life: 1.2, size: 1.1, grow: 1.4 });
    this.w.audio.play('fearGaze', { volume: 0.5, pitch: 1.3 });
    this.d.hud.callout(tb('BAÚ FALSO'), '#e6e9ec');
    if (this.d.run?.difficulty !== 'easy') this.d.spawnFoe('luzidio', new THREE.Vector3(c.pos.x + Math.sin(c.group.rotation.y) * 1.4, 0, c.pos.z + Math.cos(c.group.rotation.y) * 1.4));
    return [];
  }

  // ---------------------------------------------------------------- os Luzidios de volta
  updateFoes(dt) {
    if (!this.late || (this.foeT -= dt) > 0) return;
    this.foeT = LAB_FOES.every;
    const d = this.d;
    const alive = d.copias.filter((z) => z.alive && z.foe === 'luzidio' && z.state !== 'die').length;
    const n = Math.min(2, this.cfg.foes - alive);
    if (n <= 0) return;
    const group = d.players.filter((p) => p.state !== 'ko');
    if (!group.length) return;
    // células fora da vista (a névoa esconde a ~10 m), mas a poucos corredores de alguém
    const { m } = this.M;
    const spots = [];
    const from = group.map((p) => { const [c, r] = cellAt(p.pos.x, p.pos.z, this.M); return mazeDistances(m, c, r); });
    for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
      const P = cellPos(c, r, this.M);
      if (Math.min(...from.map((D) => D[r][c])) > LAB_FOES.path) continue;
      if (Math.min(...group.map((p) => Math.hypot(p.pos.x - P.x, p.pos.z - P.z))) < LAB_FOES.near) continue;
      spots.push(P);
    }
    for (let i = 0; i < n && spots.length; i++) d.spawnFoe('luzidio', spots.splice(Math.floor(Math.random() * spots.length), 1)[0]);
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
  hideMarks() { this.trail.visible = false; for (const D of this.decoys) D.m.visible = false; }

  objectiveText() {
    const base = this.carrierIsThiago() ? tb('Siga o Thiago pelo Labirinto') : tb('Siga a espiral até o fim do Labirinto');
    if (this.late) return `${base} · ${tb('os Luzidios voltaram')}`;
    const s = Math.max(0, Math.ceil(this.timeLeft));
    return `${base} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // a seta amarela: o Thiago portador (ou nada: o caminho é a espiral, só de quem tem o Símbolo)
  target() { return this.carrierIsThiago() ? this.d.thiago.pos : null; }

  update(dt) {
    if (this.ended) return;
    const d = this.d;
    const C = this.carrier();
    if (!C) return;
    // o Thiago só entra depois da montagem da fase: a tarefa troca para "Siga o Thiago" quando ele chega
    if (this.tasks && this.mainThiago !== this.carrierIsThiago()) {
      this.mainThiago = this.carrierIsThiago();
      this.tasks.setMain('sb_lab_atravessar', this.mainThiago ? tb('Siga o Thiago pelo Labirinto') : tb('Siga a espiral até o fim do Labirinto'));
    }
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
    this.updateTensao(dt, talking);
    if (talking) return;

    this.whisperT = (this.whisperT ?? LAB_WHISPER.first) - dt;
    if (this.whisperT <= 0) {
      this.whisperT = LAB_WHISPER.every;
      const L = LAB_WHISPER.lines;
      this.whisperN = ((this.whisperN ?? -1) + 1) % L.length;
      d.bark(this.carrierIsThiago() ? 'thiago' : 'bearer', tb(L[this.whisperN]), LAB_WHISPER.time);
    }

    this.updateClock(dt);
    this.updateHedges(dt, C);
    this.updateDecoys(dt);
    this.updateFoes(dt);

    // QUEM SE AFASTA do portador vai ficando branco e é puxado de volta (D22)
    let worst = 0;
    const pull = LAB.pull * (this.late ? HEDGE.latePull : 1);
    for (const p of d.players) {
      if (p === C || p.state === 'ko') continue;
      const dd = Math.hypot(p.pos.x - C.pos.x, p.pos.z - C.pos.z);
      let t = this.far.get(p) || 0;
      t = dd > pull ? t + dt : Math.max(0, t - dt * 2);
      this.far.set(p, t);
      worst = Math.max(worst, Math.min(1, dd / pull - 0.55) * 1.6, t / LAB.pullAfter);
      if (t >= LAB.pullAfter) this.pullBack(p, C);
    }
    this.longe = worst;
    this.white.style.opacity = Math.max(0, Math.min(0.85, worst * 0.85)).toFixed(3);

    // A BOCA DA CAVERNA
    const mouth = this.w.arena.mouth;
    const near = (q) => q && Math.hypot(q.pos.x - mouth.x, q.pos.z - mouth.z) < LAB.mouth;
    if (mouth && (near(C) || d.players.some((p) => p.state !== 'ko' && near(p)))) this.reachCave();
  }

  // o quanto aperta: o caminho andado, o prazo, a distância do portador e a sebe que acabou de se mexer
  updateTensao(dt, talking) {
    this.susto = Math.max(0, this.susto - dt * 0.35);
    const gone = 1 - this.timeLeft / this.cfg.time;
    const k = juntar(0.14, Math.max(0, (this.progress() - 0.35) / 0.65) * 0.62, this.late ? 0.7 : Math.max(0, (gone - 0.25) / 0.75) * 0.6, (this.longe || 0) * 0.5, this.susto * 0.35);
    this.tensao.update(dt, k, talking);
    // a névoa respira (devagar) e fecha depois do prazo
    const fog = this.w.scene.fog;
    if (!fog || !this.fogBase) return;
    this.fogK = (this.fogK ?? 1) + ((this.late ? HEDGE.lateFog : 1) - (this.fogK ?? 1)) * Math.min(1, dt * 0.5);
    fog.density = this.fogBase * this.fogK * (1 + Math.sin(this.age * 0.55) * 0.1 * this.tensao.k);
  }

  // de onde vem um ruído: o corredor do outro lado de uma sebe, perto de quem está olhando
  behindHedge() {
    const p = this.d.eye()?.p;
    if (!p) return null;
    const { m } = this.M, [c, r] = cellAt(p.pos.x, p.pos.z, this.M);
    const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c + a, r + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < m.cols && b < m.rows && wallOn(m, wallBetween([c, r], [a, b])));
    if (!side.length) return null;
    const P = cellPos(...side[Math.floor(localRandom() * side.length)], this.M);
    P.y = 1.2;
    return P;
  }

  // A EXECUÇÃO DO PORTEIRO: o prazo (o relógio no objetivo, um toque por segundo nos últimos 10)
  updateClock(dt) {
    if (this.late) return;
    this.timeLeft -= dt;
    const s = Math.max(0, Math.ceil(this.timeLeft));
    if (s !== this.shownSec) {
      this.shownSec = s;
      this.d.waveObjective();
      if (s <= 10 && s > 0) this.w.audio.play('select', { volume: 0.4, pitch: 0.7 });
    }
    if (this.timeLeft > 0) return;
    this.late = true;
    if (this.tasks) this.tasks.fail('sb_lab_tempo');
    this.d.hud.callout(tb('OS LUZIDIOS VOLTARAM DO BOSQUE'), '#ffffff');
    this.w.audio.play('creak', { volume: 1, pitch: 0.45 });
    this.shiftT = Math.min(this.shiftT, 2);
    this.d.waveObjective();
  }

  // AS SEBES VIVAS: anuncia (brotos claros + o farfalhar), e depois fecha e abre de verdade
  updateHedges(dt, C) {
    const H = this.w.arena.hedges;
    if (!H) return;
    const d = this.d;
    if (this.pending) {
      if ((this.pending.t -= dt) > 0) return;
      const P = this.pending;
      this.pending = null;
      for (const w of P.open) { const W = H.find(w); if (W) H.open(W); if (w.k === 'v') this.M.m.v[w.r][w.c] = false; else this.M.m.h[w.r][w.c] = false; }
      for (const w of P.close) { const W = H.find(w); if (W) H.close(W); if (w.k === 'v') this.M.m.v[w.r][w.c] = true; else this.M.m.h[w.r][w.c] = true; }
      this.M.dist = mazeDistances(this.M.m, this.M.exit.c, this.M.exit.r);
      this.ways.clear();
      // ninguém fica dentro da sebe nova
      for (const q of [...d.players, ...(d.thiago ? [d.thiago] : []), ...d.copias]) if (q?.pos) resolveBody(this.w.arena, q.pos, 0.5);
      this.w.audio.play('creak', { volume: 0.55, pitch: 0.55 });
      return;
    }
    if ((this.shiftT -= dt) > 0) return;
    this.shiftT = this.cfg.every * (this.late ? HEDGE.late : 1);
    const bodies = [...d.players.filter((q) => q.state !== 'ko'), ...(d.thiago ? [d.thiago] : [])];
    const avoid = bodies.map((q) => cellAt(q.pos.x, q.pos.z, this.M));
    // a sebe nunca corta quem vem atrás do portador (seria puxado de volta sem culpa): o caminho de cada um até ele fica
    const cc = cellAt(C.pos.x, C.pos.z, this.M);
    for (const q of bodies) if (q !== C) avoid.push(...pathCells(this.M.m, cellAt(q.pos.x, q.pos.z, this.M), cc));
    const plan = planShift(this.M, { swaps: this.cfg.swaps, avoid, from: cc, stretch: this.late ? HEDGE.lateStretch : HEDGE.stretch });
    if (!plan.close.length) return;
    for (const w of plan.close) { const W = H.find(w); if (W) H.sprout(W); }
    this.pending = { ...plan, t: HEDGE.warn };
    this.susto = 1;
    if (!this.warned) { this.warned = true; d.hud.callout(tb('AS SEBES ESTÃO SE MEXENDO'), '#c2d98a'); }
    this.w.audio.play('wind', { volume: 0.35, pitch: 1.4 });
  }

  pullBack(p, C) {
    this.far.set(p, 0);
    this.pulls++;
    if (this.tasks) this.tasks.fail('sb_lab_junto');
    const n = (this.losses.get(p) || 0) + 1;
    this.losses.set(p, n);
    // a 3ª vez: ninguém puxa. Cai onde está (no coop o parceiro ainda chega para levantar: pve/coopRescue.js)
    if (n >= LAB.losses) {
      this.losses.set(p, 0); // quem voltar à vida recomeça a conta
      p.health = 0;
      p.knockOut();
      this.d.hud.callout(tb('PERDIDO NO LABIRINTO'), '#ff4a3a'); // depois da queda: é este aviso que fica na tela
      return;
    }
    const back = (C.yaw || 0) + Math.PI;
    const to = new THREE.Vector3(C.pos.x + Math.sin(back) * 1.6, 0, C.pos.z + Math.cos(back) * 1.6);
    resolveBody(this.w.arena, to, 0.5);
    p.pos.copy(to);
    p.vel?.set(0, 0, 0);
    p.health = Math.max(1, p.health - p.maxHealth * LAB.pullCost);
    this.d.hud.callout(`${tb('PUXADO DE VOLTA')} · ${n}/${LAB.losses}`, n === LAB.losses - 1 ? '#ff8a6a' : '#ffffff');
    if (n === LAB.losses - 1) { this.d.hint(tb('Mais uma vez longe do Símbolo e você não volta')); this.d.hintT = 5; }
    this.w.audio.play('teleport', { volume: 0.6, pitch: 0.7 });
  }

  reachCave() {
    if (this.ended) return;
    this.ended = true;
    this.hideMarks();
    for (const z of this.d.copias) if (z.alive && z.state !== 'die') z.setState('leave'); // a névoa os leva
    if (this.tasks) {
      this.tasks.complete('sb_lab_atravessar');
      if (!this.pulls) this.tasks.complete('sb_lab_junto');
      if (!this.late) this.tasks.complete('sb_lab_tempo');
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
    for (const D of this.decoys) { this.w.scene.remove(D.m); D.m.material.dispose(); }
    this.white.remove();
    this.tensao.dispose();
    if (this.d.thiagoGuide) this.d.thiagoGuide = null;
  }
}
