// A CAVERNA CENTRAL (Santo Berço, Ato 4 e último; docs/SANTO-BERCO-FASE.md D6, D9, D11, D24, D25 e D27).
// Cânone (wiki, "O Segredo na Floresta", ep. 15 e 16): da boca enevoada do Labirinto a equipe chega a uma bifurcação com
// lodo escorrendo das paredes. Em frente, SEIS CELAS brancas e acolchoadas, com ralo e o Símbolo, onde ficam os Mananciais;
// numa delas está o KENAN, que entrou ali com a Mariana e o Miguel (o Ferreiro) e contou 36 anos num mês. Num labirinto
// pequeno ao lado está a MOCHILA de explosivos, guardada por Zumbis de Lodo. No fundo, a ÁREA DO SANTO: o Símbolo aceso no
// chão e um coração preto gigante suspenso por tentáculos. O Ferreiro implora pela vila, luta e morre; o lodo entra no
// corpo dele e levanta o DEUS DA MORTE, que se refaz de tudo; o Kenan enlouquece com os explosivos; quem tem o Símbolo fica
// com o detonador e é agarrado no tempo parado até os outros estarem longe. O Santo Berço acaba em chamas.
// No jogo (este arquivo: o cenário e o andamento; as lutas e o fim em pve/cavernaFights.js), em ETAPAS salvas:
//   celas → mochila → raiz → cargas → ferreiro → deus → fim
// Os DOIS FINAIS saem do que acontece, sem menu (D27): o Deus da Morte agarra o portador e ninguém solta = o sacrifício; o
// portador chega à boca da caverna = a explosão pega só o Deus. Nos dois o portador morre (a ligação com o Santo).
// PROPOSTA: a planta, os números de CAVERNA e todas as falas (paráfrases, não citações).
import { LodoScreen } from './lodoScreen.js';
import * as THREE from 'three';
import { blocksPointGeneric, inBounds, resolveBody } from '../combat/positioning.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { buildNpcModel } from '../models/npcRig.js';
import { Animator } from '../anim/Animator.js';
import { tPhrase } from '../i18n/index.js';
import { createGLBArena, isArenaLoaded, preloadArena } from '../arena/glbArena.js';
import { ThiagoAlly } from './thiago.js';
import { shrinkSanity } from './cristalPreto.js';
import { blackCrystals } from './cristaisCaverna.js';
import { DeusFight, FerreiroFight, runEnding } from './cavernaFights.js';
import { kenanMemory, preloadMemory, preloadVillageEnd } from './cavernaCenas.js';

const tb = (text) => tPhrase('sb3.', text);

const O = { x: 640, z: -700 }; // longe do bunker (0) e do Labirinto (320)
export const STAGES = ['celas', 'mochila', 'raiz', 'cargas', 'ferreiro', 'deus', 'fim'];
export const CAVERNA = {
  origin: O,
  start: { x: 0, z: 31.5, yaw: Math.PI }, // (em z 35 a câmera nascia dentro das pedras da boca)
  reach: 1.7,
  exitZ: 33.5,          // (local) o portador passou daqui: longe o bastante
  bars: 1.3,            // s segurando para forçar uma grade
  plant: 1.6,           // s para prender uma carga no tentáculo
  fuse: 3,              // s do pavio da raiz
  blast: { r: 5, dmg: 0.18 },
  wave: { every: 8, speed: 10, from: 3, to: 31, dmg: 0.09, first: 5 }, // a batida do coração que varre o chão: pule
  chests: [[-20.5, 31.4, Math.PI], [-21.4, 18.9, -Math.PI / 2], [-38.5, 23, Math.PI / 2], [20.5, -34, -2.24]], // os becos do labirinto, a câmara da mochila e a sala do Santo
  presses: 9,           // apertos para conter o Manancial (o parceiro ao lado conta como dois)
  mud: { drain: 0.11, heal: 0.05, slow: 0.72, life: 12 }, // POÇA: por segundo, a sanidade que some e a vida que volta (dono, 2026-12-23: "lodo do chão pode recuperar a vida em troca de sanidade"); zerada, o lodo prende o passo
  // a MOCHILA (dono, 2026-12-23: "ela pode ajudar durante a luta, kenan pode ir jogando explosivos"): dmg em fração da vida do chefe
  bomb: { first: 7, every: 13, range: 32, fly: 1.1, r: 3.4, dmg: 0.028 },
  hug: 0.025,           // de vida por meio segundo agarrado por ele
};
// quantos Zumbis de Lodo em cada emboscada, por dificuldade
export const PACKS = { easy: [1, 1, 2, 1], normal: [2, 2, 3, 2], hard: [2, 3, 4, 2], superhard: [3, 3, 4, 3], annihilation: [3, 4, 5, 3] };

// A ÁREA ANDÁVEL em retângulos [x0, x1, z0, z1] (as medidas de tools/blender/arena_santo_berco_caverna.py). Cada passagem
// entra um pouco no vizinho: um corpo de 1 m de raio (o Deus da Morte) precisa caber na emenda
export const RECTS = [
  [-7, 7, 22, 38], [-6, 6, 10, 26], [2.5, 12.6, 13, 17],
  [-18, -2.5, 13, 17], [-18, -14, 13, 27.5], [-28, -14, 23.5, 27.5], [-28, -24, 9.5, 27.5], [-27, -20, 17, 21],
  [-37, -24, 9.5, 13.5], [-31, -27, 3, 13.5], [-37, -33, 9.5, 25], [-22.5, -18.5, 23.5, 33], [-40, -30, 21, 31],
];
export const HALL = [-2.5, 2.5, -18, 14]; // o corredor das celas, até a raiz
export const PAST = [-2.5, 2.5, -29, -19.8]; // do outro lado dela
export const SANTO = [[-24, 24, -70, -31], [-17, 17, -77, -25]]; // 48 × 52 m (dono, 2026-12-23: "mais espaço para batalha")
export const CELLS = [
  { id: 'vazia', s: -1, z: 5 }, { id: 'jovem', s: 1, z: 5 },
  { id: 'velho', s: -1, z: -3.5 }, { id: 'catatonico', s: 1, z: -3.5 },
  { id: 'ataque', s: -1, z: -12 }, { id: 'kenan', s: 1, z: -12 },
];
// em cima de uma poça (locais). A borda desenhada treme uns 35%: conta um pouco para dentro
export const onPuddle = (x, z, list = PUDDLES) => list.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 0.92);
// dentro da cela ou no vão da grade (2 = o corredor menos o corpo de quem está encostado)
export const inCell = (i, x, z) => CELLS[i].s * x > 2 && CELLS[i].s * x < 8 && Math.abs(z - CELLS[i].z) < 2.4;
export const HEART = { x: 0, z: -50, k: 1.4 }; // k: a escala do modelo (tools/blender/npc_coracao_santo.py)
export const TENT = [[-10.5, -42.3], [10.5, -42.3], [-11.9, -57.7], [11.9, -57.7]]; // (±7,5; +5,5) e (±8,5; −5,5) × k
// as POÇAS DE LODO [x, z, raio x, raio z] (as mesmas de tools/blender/arena_santo_berco_caverna.py). Pisar tira SANIDADE
export const PUDDLES = [
  [-4.6, 30, 1.2, 0.7], [4.8, 12.2, 0.9, 0.7], [-1.7, 1, 0.6, 1.1], [1.7, -8, 0.6, 1.3], [-1.5, -16, 0.8, 1.2], [-15.4, 21, 0.9, 1.2],
  [-21, 25.4, 1.3, 0.8], [-25.8, 15, 0.9, 1.4], [-31, 11.4, 1.5, 0.8], [-35, 18, 0.9, 1.3], [-36, 25, 1.9, 1.5], [-32.4, 29, 1.2, 1],
  [-12.5, -33.5, 2.2, 1.5], [13.5, -35.5, 1.7, 2.3], [-20, -45, 1.8, 2.6], [20, -52, 2, 2.4], [-19.5, -61, 2.2, 1.8], [17.5, -65.5, 2.4, 1.7],
  [-7, -72.5, 2.3, 1.5], [8, -73.5, 1.9, 1.4], [4.5, -33, 1.5, 1], [-4.5, -60.5, 1.8, 1.3],
];
export const BAG = { x: -35.4, z: 28.2 };
// os CRISTAIS PRETOS [x, z, tamanho] (locais): encostar encolhe a sanidade máxima por um tempo (pve/cristalPreto.js)
export const BLACKS = [[-22.6, -52.5, 1.1], [22.6, -43.5, 1.2], [22.5, -60.5, 1], [-14.8, -75, 1.2], [-39, 29.9, 1], [-27.2, 10.2, 0.8]];
// as emboscadas do labirinto pequeno: [onde quem joga pisa: x, z, raio], [onde brotam]
const AMBUSH = [
  { at: [-20, 25.5, 4], from: [[-25.5, 21.5], [-25.5, 17.5], [-16, 25.5]] },
  { at: [-34.5, 13, 4], from: [[-34.5, 19.5], [-28.5, 7], [-34.5, 22.5], [-29, 11.5]] },
];

const LIT = 5;
const SPOTS = [ // [cor, força, alcance, x, y, z, queda]
  [0xdfe8ee, 26, 24, 0, 2.9, 36.5, 1.3], // a névoa de fora
  [0xc8b8a0, 9, 18, 0, 4.2, 20, 1.1], // a bifurcação
  [0xeaf0ff, 5.5, 11, 0, 2.7, 5, 1.2], [0xeaf0ff, 5.5, 11, 0, 2.7, -3.5, 1.2], [0xeaf0ff, 5.5, 11, 0, 2.7, -12, 1.2], // as celas
  [0x98a890, 8, 14, -15.5, 2.8, 19, 1.1], [0x98a890, 8, 14, -22, 2.8, 25.5, 1.1], [0x98a890, 8, 14, -25.5, 2.8, 15, 1.1], [0x98a890, 8, 14, -34.5, 2.8, 14, 1.1], // o labirinto pequeno
  [0xa8c89a, 14, 18, -35, 2.8, 26, 1.5], // a câmara da mochila
  [0xffa078, 22, 24, 0, 6.6, -38.5, 1.1], // recorta o coração contra o escuro
  [0xff8a60, 20, 26, -17, 5.5, -40, 1.1], [0xff8a60, 20, 26, 17, 5.5, -40, 1.1], [0xff7050, 20, 26, -17, 5.5, -62, 1.1], [0xff7050, 20, 26, 17, 5.5, -62, 1.1], // os cantos da sala
];
const GLB = { id: 'santo_berco_caverna', name: 'A Caverna Central', glb: 'arenas/santo_berco_caverna.glb', sky: 0x070504, bounds: {}, lights: [] };
export const preloadCaverna = () => preloadArena(GLB);
export const at = (x, z, y = 0) => new THREE.Vector3(O.x + x, y, O.z + z);
const rc = ([a, b, c, d]) => ({ minX: O.x + a, maxX: O.x + b, minZ: O.z + c, maxZ: O.z + d });
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });

// O CAMINHO dentro da caverna (sem tela; tests/caverna.test.js): largura em grade de 0,5 m a partir do destino
export function pathField(rects, goal, r = 0.5) {
  const S = 0.5, X0 = -41, Z0 = -78, W = 134, H = 236;
  const ok = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = X0 + i * S, z = Z0 + j * S;
    if (rects.some(([a, b, c, d]) => x >= a + r && x <= b - r && z >= c + r && z <= d - r)) ok[j * W + i] = 1;
  }
  const near = (x, z) => { // a casa livre mais perto
    const ci = Math.round((x - X0) / S), cj = Math.round((z - Z0) / S);
    let best = -1, bd = Infinity;
    for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) {
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= W || j >= H || !ok[j * W + i]) continue;
      const dd = di * di + dj * dj;
      if (dd < bd) { bd = dd; best = j * W + i; }
    }
    return best;
  };
  const dist = new Float32Array(W * H).fill(Infinity);
  const q = [near(goal.x, goal.z)];
  if (q[0] >= 0) dist[q[0]] = 0;
  for (let h = 0; h < q.length && q[0] >= 0; h++) {
    const c = q[h], i = c % W, j = (c / W) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (j + dj) * W + i + di;
      if (i + di < 0 || i + di >= W || j + dj < 0 || j + dj >= H || !ok[n] || dist[n] !== Infinity) continue;
      dist[n] = dist[c] + 1;
      q.push(n);
    }
  }
  return {
    length: (x, z) => { const c = near(x, z); return c < 0 ? Infinity : dist[c] * S; },
    // o ponto a `steps` casas dali no caminho (null: sem caminho)
    ahead(x, z, steps = 5) {
      let c = near(x, z);
      if (c < 0 || dist[c] === Infinity) return null;
      for (let k = 0; k < steps && dist[c] > 0; k++) {
        let b = c;
        for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (dist[c + d] < dist[b]) b = c + d;
        if (b === c) break;
        c = b;
      }
      return { x: X0 + (c % W) * S, z: Z0 + ((c / W) | 0) * S };
    },
  };
}
// linha reta livre entre dois pontos (locais)
export function clearLine(rects, a, b, r = 0.4) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 0.4));
  for (let k = 0; k <= n; k++) {
    const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n;
    if (!rects.some(([p, q, c, d]) => x >= p + r && x <= q - r && z >= c + r && z <= d - r)) return false;
  }
  return true;
}

// ================================================================================================== O CENÁRIO
export function createCaverna() {
  const arena = {
    id: 'santo_berco_caverna',
    name: 'A Caverna Central',
    radius: 60,
    bounds: { rects: [] },
    local: [], // os mesmos retângulos em coordenadas locais (o caminho)
    colliders: [...TENT.map(([x, z]) => ({ x: O.x + x, z: O.z + z, r: 1.15, h: 5 })), ...BLACKS.map(([x, z, s]) => ({ x: O.x + x, z: O.z + z, r: 0.55 * s, h: 3 }))],
    boxes: [],
    occluders: [],
    solids: [],
    spawns: [at(0, 31.5), at(1, 31.5)],
    camMargin: 0.1, // a câmera encosta mais na parede (camera/CameraRig.js keepInside)
    terrain: null, movement: null, throwables: null, fireZones: [], dressing: null,
    pulse: 0, // 1 = o coração acabou de bater (CavernaAct manda)
    open: { cells: new Set(), wall: false },

    // refaz a área andável: cada cela aberta e a raiz queimada entram nela (o objeto `bounds` é o mesmo que as criaturas guardam)
    area() {
      const L = RECTS.map((q) => q.slice());
      if (arena.open.wall) L.push([HALL[0], HALL[1], PAST[2], HALL[3]]);
      else L.push(HALL, PAST);
      L.push(...SANTO);
      CELLS.forEach((c, i) => {
        const X = (a, b) => (c.s > 0 ? [a, b] : [-b, -a]);
        L.push([...X(3.35, 7.6), c.z - 2.1, c.z + 2.1]);
        if (arena.open.cells.has(i)) L.push([...X(1, 5), c.z - 0.92, c.z + 0.92]);
      });
      arena.local = L;
      arena.bounds.rects = L.map(rc);
    },
    build(scene) {
      const g = new THREE.Group();
      g.name = arena.id;
      g.position.set(O.x, 0, O.z);
      scene.add(g);
      arena.group = g;
      buildCave(g, arena);
      scene.background = new THREE.Color(0x070504);
      scene.fog = new THREE.FogExp2(0x0c0807, 0.034);
    },
    update(dt) { arena.anim(dt); },
    cheer() {},
    crowdPoint() { return null; },
    blocksPoint(p, r = 0) { return blocksPointGeneric(arena, p, r); },
    clampCamera(p) {
      if (!inBounds(arena, p.x, p.z, 0.3)) resolveBody({ bounds: arena.bounds, colliders: [], boxes: [], radius: 60 }, p, 0.3);
      p.y = Math.max(0.5, Math.min(p.z < O.z - 26 ? 9 : p.z > O.z + 22 && p.x > O.x - 8 ? 3.6 : 2.75, p.y));
    },
    dispose(scene) {
      if (!arena.group) return;
      scene.remove(arena.group);
      const shared = arena.model?.group; // o .glb fica no cache
      arena.group.traverse((o) => {
        for (let p = o; p; p = p.parent) if (p === shared || p === arena.heart) return;
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); });
      });
    },
  };
  arena.area();
  return arena;
}

// o SÍMBOLO do Santo no chão, aceso: a espiral grossa, com o brilho em volta
function spiralFloor() {
  const N = 1024, c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  const path = () => {
    x.beginPath();
    for (let a = 0; a < Math.PI * 7; a += 0.04) {
      const r = 14 + a * 21.4 + Math.sin(a * 5) * 2.5;
      const px = N / 2 + Math.cos(a) * r, py = N / 2 + Math.sin(a) * r;
      if (a) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.stroke();
  };
  x.lineCap = 'round';
  for (const [w, s] of [[44, 'rgba(150,14,8,0.10)'], [30, 'rgba(190,20,10,0.18)'], [16, 'rgba(226,34,16,0.85)'], [6, 'rgba(255,120,80,0.9)']]) { x.lineWidth = w; x.strokeStyle = s; path(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// a pedra mais clara que as luzes (o corpo dos lutadores, em toon, estourava de branco com luz bastante para a rocha) e o
// LODO com relevo: preto liso lia como um buraco na parede. O .glb fica no cache: uma vez só
export function lodoBump() {
  const N = 128, c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d'), im = x.createImageData(N, N), w = (2 * Math.PI) / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = 128 + 52 * Math.sin(w * (2 * i + 9 * Math.sin(w * j * 2))) * Math.cos(w * (3 * j + 7 * Math.sin(w * i))) + 34 * Math.sin(w * (5 * i + 4 * j)) + 22 * Math.sin(w * (7 * j - 3 * i));
    im.data.set([v, v, v, 255], (j * N + i) * 4);
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function wetLodo(m) {
  m.color.setHex(0x1c1f26);
  m.roughness = 0.58; // (0,4 estourava de branco com a lanterna a 1 m: nos túneis a parede era um clarão)
  m.metalness = 0.05;
  m.bumpMap = lodoBump();
  m.bumpMap.repeat.set(0.22, 0.22);
  m.bumpScale = 2.2;
  m.needsUpdate = true;
}
function dressCave(root) {
  const seen = new Set();
  root.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) seen.add(m); });
  for (const m of seen) {
    if (m.userData.caverna || !m.color) continue;
    m.userData.caverna = true;
    if (/lodo/.test(m.name)) wetLodo(m);
    else if (/^cave/.test(m.name)) m.color.multiplyScalar(2.3);
    else if (/^cela/.test(m.name)) m.color.multiplyScalar(1.25);
  }
}

function buildCave(g, arena) {
  if (isArenaLoaded(GLB)) {
    const A = createGLBArena(GLB);
    A.build({ add: (o) => g.add(o) });
    arena.model = A;
    dressCave(A.group);
  } else { // sem o .glb (rede caiu): o chão e as paredes de cada retângulo; dá para jogar
    const f = mat(0x4a3a2c);
    for (const [a, b, c, d] of [...RECTS, HALL, PAST, ...SANTO]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, d - c), f);
      m.rotation.x = -Math.PI / 2;
      m.position.set((a + b) / 2, 0, (c + d) / 2);
      g.add(m);
    }
  }
  const iron = mat(0x3c4042, { metalness: 0.6, roughness: 0.4 });
  const lodo = mat(0x08090a);
  wetLodo(lodo);
  // AS GRADES: uma folha de ferro por cela, com a dobradiça num lado
  arena.bars = CELLS.map((c) => {
    const G = new THREE.Group();
    G.position.set(c.s * 2.62, 0, c.z - 0.9);
    const put = (geo, x, y, z) => { const m = new THREE.Mesh(geo, iron); m.position.set(x, y, z); m.castShadow = true; G.add(m); return m; };
    const bar = new THREE.CylinderGeometry(0.028, 0.028, 2.26, 8);
    for (let k = 0; k < 8; k++) put(bar, 0, 1.15, 0.08 + k * 0.235);
    const rail = new THREE.BoxGeometry(0.05, 0.07, 1.78);
    for (const y of [0.12, 1.15, 2.2]) put(rail, 0, y, 0.9);
    put(new THREE.BoxGeometry(0.12, 0.26, 0.18), -c.s * 0.05, 1.15, 1.7);
    g.add(G);
    return { G, s: c.s, open: 0, goal: 0, shake: 0 };
  });
  // A RAIZ que fecha o corredor antes do Santo: lodo grosso trançado
  const wall = new THREE.Group();
  for (let k = 0; k < 11; k++) {
    const x = -2.7 + k * 0.54, sw = Math.sin(k * 2.3);
    const curve = new THREE.CatmullRomCurve3([[x, -0.1, 0], [x + sw * 0.35, 1.1, 0.12 * sw], [x - sw * 0.4, 2.3, -0.1], [x + sw * 0.2, 4.1, 0.05]].map((q) => new THREE.Vector3(...q)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.26 + 0.1 * Math.abs(sw), 9), lodo);
    m.castShadow = true;
    wall.add(m);
  }
  wall.position.set(0, 0, -18.9);
  g.add(wall);
  arena.wall = wall;
  // O CORAÇÃO (tools/blender/npc_coracao_santo.py) e o Símbolo no chão
  const H = buildNpcModel('coracao_santo', { outline: 0, noOutline: [] });
  if (H) {
    H.root.position.set(HEART.x, 0, HEART.z);
    H.root.scale.setScalar(HEART.k);
    g.add(H.root);
    arena.heart = H.root;
    arena.muscle = H.joint('heart');
    arena.veins = [...new Set(H.meshes.filter((m) => /glow/.test(m.material.name)).map((m) => m.material))];
  }
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: spiralFloor(), transparent: true, opacity: 0.8, depthWrite: false }));
  sp.rotation.x = -Math.PI / 2;
  sp.position.set(HEART.x, 0.055, HEART.z);
  sp.renderOrder = 1;
  g.add(sp);
  arena.spiral = sp;
  g.add(blackCrystals(BLACKS));
  // AS LUZES: a caverna tem doze pontos de luz, mas só os LIT mais perto de quem joga acendem (cada luz pesa em toda a tela)
  const point = (c, i, d, x, y, z, k = 1.5) => { const L = new THREE.PointLight(c, i, d, k); L.position.set(x, y, z); g.add(L); return L; };
  const pool = Array.from({ length: LIT }, () => point(0xffffff, 0, 1, 0, 2, 0));
  const spots = [...SPOTS];
  arena.light = (x, z) => {
    const near = (q) => Math.hypot(q[3] - x, q[5] - z);
    spots.sort((a, b) => near(a) - near(b));
    pool.forEach((L, i) => {
      const [c, int, dist, px, py, pz, k] = spots[i];
      L.color.setHex(c); L.intensity = int; L.distance = dist; L.decay = k; L.position.set(px, py, pz);
    });
  };
  arena.light(0, 34);
  arena.red = point(0xff3a20, 60, 46, HEART.x, 3.2, HEART.z, 1.25);
  arena.lamp = point(0xffd2a0, 3, 17, 0, 2.9, 34, 0.6); // a lanterna do grupo: anda com quem joga
  g.add(new THREE.AmbientLight(0x8a7c74, 0.9));
  g.add(new THREE.HemisphereLight(0xb8aca4, 0x2a1e18, 0.9));
  let time = 0;
  arena.anim = (dt) => {
    time += dt;
    arena.pulse = Math.max(0, arena.pulse - dt * 1.7);
    const p = arena.pulse;
    if (arena.muscle) arena.muscle.scale.set(1 + p * 0.09, 1 + p * 0.06, 1 + p * 0.09);
    for (const m of arena.veins || []) m.emissiveIntensity = 0.7 + p * 2.6;
    arena.red.intensity = 70 + p * 80;
    sp.material.opacity = 0.62 + p * 0.38;
    for (const B of arena.bars) {
      B.open += (B.goal - B.open) * Math.min(1, dt * 6);
      B.G.rotation.y = B.s * -1.9 * B.open + (B.shake > 0 ? Math.sin(time * 60) * 0.03 * B.shake : 0);
    }
  };
}

// ================================================================================================== O KENAN AO LADO DO GRUPO
class KenanAlly extends ThiagoAlly {
  constructor(d) {
    super(d);
    this.who = { id: 'kenan', name: 'Kenan', pos: this.pos, notify: () => {} };
    this.side = 1.22; // do outro lado do Thiago
    if (this.rig) { this.anim.animMap = { ...this.anim.animMap, idle: 'idle_hunch' }; this.anim.play('idle', { blend: 0, restart: true }); }
  }
  body(m) { return super.body(m.startsWith('thiago') ? 'kenan' : m); }
  target() { return null; } // não luta: 36 anos numa cela
  update(dt) {
    super.update(dt);
    this.bomb(dt);
    const o = this.d.thiago; // não fica dentro do Thiago (os dois seguem a mesma pessoa e aparecem no mesmo ponto)
    if (!this.rig || !o?.rig) return;
    const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, r = Math.hypot(dx, dz), gap = 0.95 - r;
    if (gap <= 0) return;
    const k = Math.min(gap, dt * 3);
    this.pos.x += (r > 0.01 ? dx / r : Math.cos(o.yaw)) * k;
    this.pos.z += (r > 0.01 ? dz / r : -Math.sin(o.yaw)) * k;
    resolveBody(this.w.arena, this.pos, 0.35);
    this.rig.root.position.copy(this.pos);
  }
  // OS EXPLOSIVOS DA MOCHILA: na luta, de tempos em tempos, uma banana de dinamite voa até o chefe. Não machuca o grupo
  bomb(dt) {
    const act = this.d.caverna, F = act?.fight, B = F?.boss, X = CAVERNA.bomb, S = this.shot;
    if (S) {
      S.t += dt;
      const k = Math.min(1, S.t / X.fly), P = S.m.position;
      if (S.B.alive) { S.x = S.B.pos.x; S.z = S.B.pos.z; }
      P.set(S.from.x + (S.x - S.from.x) * k, 1.5 - 0.7 * k + Math.sin(k * Math.PI) * 3.4, S.from.z + (S.z - S.from.z) * k);
      S.m.rotation.x += dt * 11;
      if (Math.random() < 0.6) this.w.fx.burst(P.clone(), { count: 2, color: 0xffc060, speed: 1, life: 0.25, size: 0.08 });
      if (k < 1) return;
      act.group.remove(S.m);
      this.shot = null;
      act.boom(P.clone(), X.r, 0, 0.75);
      for (const z of [...(this.d.copias || [])]) {
        if (!z.alive || z.state === 'die' || Math.hypot(z.pos.x - P.x, z.pos.z - P.z) > X.r) continue;
        z.hitBy(this.who, z === S.B ? F?.max * X.dmg || 0 : 60, { kind: 'assist', fire: true, blast: true });
      }
      return;
    }
    if (!this.bag || !B?.alive || (F.phase && F.phase !== 'luta') || this.d.dialogue || this.aid.pl) { if (!B) this.bombT = X.first; return; }
    this.bombT = (this.bombT ?? X.first) - dt;
    if (this.bombT > 0 || this.slash > 0 || Math.hypot(B.pos.x - this.pos.x, B.pos.z - this.pos.z) > X.range) return;
    this.bombT = X.every;
    this.yaw = Math.atan2(B.pos.x - this.pos.x, B.pos.z - this.pos.z);
    this.anim.play('throw_r', { restart: true, blend: 0.08 });
    this.slash = 0.5;
    this.w.audio.play('swing', { volume: 0.6, pitch: 0.8 });
    this.shot = { m: act.stick(this.pos.clone().setY(1.5)), from: this.pos.clone(), B, x: B.pos.x, z: B.pos.z, t: 0 };
    this.bombs = (this.bombs || 0) + 1;
    if (this.bombs % 3 === 1) act.say('kenan', tb('Sai de perto dele! Vai explodir!'), 3);
  }
  wear(bag) { // a mochila nas costas
    if (!this.rig || !bag || this.bag) return;
    this.bag = bag;
    bag.position.set(0, 0.02, -0.14);
    bag.rotation.y = Math.PI;
    bag.scale.setScalar(1.15);
    this.rig.sockets.chest ? this.rig.sockets.chest.add(bag) : this.rig.root.add(bag);
  }
}

// ================================================================================================== O ANDAMENTO
const NPC_ANIMS = { idle: 'idle_hunch' };
const TASK = {
  celas: ['sb_cav_celas', 'Encontre quem está preso nas celas'],
  mochila: ['sb_cav_mochila', 'Pegue a mochila de explosivos no labirinto pequeno'],
  raiz: ['sb_cav_raiz', 'Exploda a raiz de lodo no fim do corredor das celas'],
  cargas: ['sb_cav_cargas', 'Prenda uma carga em cada tentáculo do coração'],
  ferreiro: ['sb_cav_ferreiro', 'Derrote o Ferreiro'],
  deus: ['sb_cav_deus', 'Resista ao Deus da Morte'],
  fim: ['sb_cav_fim', 'Leve o detonador até a boca da caverna'],
};

export class CavernaAct {
  constructor(d) {
    this.d = d;
    this.w = d.world;
    this.A = d.world.arena;
    this.group = new THREE.Group(); // as marcas no chão (coordenadas do mundo)
    this.w.scene.add(this.group);
    this.t = 0;
    this.stage = 'celas';
    this.opened = new Set(); // as celas já forçadas
    this.charges = new Set();
    this.sprung = new Set(); // as emboscadas que já saíram
    this.beatT = 1;
    this.mud = []; // as poças que os chefes deixam (somem sozinhas)
    this.fields = new Map();
    this.fight = null;
    this.guide = null; // o corpo do chefe da vez (as cenas de minasFights.js MinasCutscene o animam)
    this.kenan = null;
    preloadMemory(); // a lembrança do Kenan (pve/cavernaCenas.js)
    this.departing = false;
    this.folk = CELLS.map((c) => (c.id === 'vazia' || (c.id === 'kenan' && this.d.kenanPlays) ? null : this.person(c.id === 'kenan' ? 'kenan' : 'manancial', at(c.s * 6.2, c.z + (c.id === 'velho' ? 0.9 : 0)), Math.atan2(-c.s, 0), c)));
    this.cellItems = CELLS.map((c, i) => this.hold(at(c.s * 1.75, c.z), tb('Segure: forçar a grade'), CAVERNA.bars, () => this.forceBars(i), (k) => { this.A.bars[i].shake = k; }));
    this.talkItems = CELLS.map((c, i) => ({ id: c.id, cell: i, name: c.id, isTalker: true, host: this, reach: 2.3, pos: at(c.s * 6.2, c.z) }));
    this.bag = this.piece('mochila_kenan');
    if (this.bag) { this.bag.position.copy(at(BAG.x, BAG.z, 0.86)); this.bag.rotation.set(-0.5, 2.2, 0); this.w.scene.add(this.bag); }
    this.bagItem = this.hold(at(BAG.x + 1.4, BAG.z - 1.1), tb('Segure: puxar a mochila do lodo'), 1.2, () => this.takeBag());
    this.rootItem = this.hold(at(0, -16.9), tb('Segure: prender a dinamite na raiz'), CAVERNA.plant, () => this.blowRoot());
    this.tentItems = TENT.map(([x, z], i) => this.hold(at(x + (x < 0 ? 1.75 : -1.75), z + (z > HEART.z ? -0.5 : 0.5)), tb('Segure: prender a carga no tentáculo'), CAVERNA.plant, () => this.plant(i)));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.7, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    this.mark = ring;
    this.w.scene.add(ring);
    d.thiagoGuide = (T) => this.guideFor(T); // quem acompanha não corta a quina da rocha (pve/thiago.js)
    this.dropCeiling(true);
  }

  dropCeiling(on) { this.w.camCeiling = on ? 9.5 : null; } // o limite de verdade é o clampCamera de cada zona

  piece(id) { const m = buildNpcModel(id, { outline: 0.006 }); return m ? m.root : null; }

  // um item de SEGURAR (o mesmo caminho do altar: Dungeon.updateInteract / interact)
  hold(pos, name, holdTime, fire, charge = () => {}) { return { pos, name, isAltar: true, holdTime, fire, charge, reach: 1.7 }; }

  person(model, pos, yaw, c) {
    const P = { pos: pos.clone(), yaw, rig: null, anim: null, clip: 'idle', c };
    try {
      if (isModelLoaded(model)) {
        P.rig = buildModel(model);
        P.anim = new Animator(P.rig, NPC_ANIMS);
        P.anim.play(c.id === 'catatonico' ? 'forced_kneel' : c.id === 'velho' ? 'madness_kneel' : 'idle', { blend: 0 });
        for (let k = 0; k < 14; k++) P.anim.update(0.1); // já na pose (os que se ajoelham)
        P.rig.root.position.copy(P.pos);
        P.rig.root.rotation.y = yaw;
        P.rig.root.scale.multiplyScalar(c.id === 'jovem' ? 0.93 : 1);
        this.w.scene.add(P.rig.root);
      }
    } catch (e) { console.warn('Caverna: o modelo', model, e); }
    return P;
  }

  // ------------------------------------------------------------------ o que as lutas e as cenas pedem (minasFights.js)
  floorAt() { return 0; }
  inside(x, z) { return inBounds(this.A, x, z, 0.35); }
  say(who, text, t = 4) { this.d.bark(who, text, t); }
  callout(text, color = '#ffd84a') { this.d.hud.callout(tb(text), color); }
  hint(text, t = 6) { if (this.d.pveHud) { this.d.pveHud.hint(tb(text)); this.d.hintT = t; } }
  playGuide(name) { const G = this.guide; if (G?.anim) { G.clip = name; G.anim.play(name, { blend: 0.12, restart: true }); } }
  nearestPlayer(pos) {
    let p = null, d = Infinity;
    for (const q of this.d.players) { if (q.state === 'ko') continue; const dd = Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z); if (dd < d) { d = dd; p = q; } }
    return { p, d };
  }

  // quem leva o Símbolo (D31): o Thiago que acompanha ou um dos jogadores
  carrierIsThiago() { return this.d.run?.simbolo === 'thiago' && !!this.d.thiago; }
  carrier() {
    if (this.carrierIsThiago()) return this.d.thiago;
    return (this.d.run?.simbolo === 'p2' && this.d.players[1]) || this.d.players[0];
  }

  // ------------------------------------------------------------------ o caminho
  // o próximo ponto de `from` até `to` (posições do mundo); null = pode ir reto
  steer(from, to, r = 0.5) {
    const a = { x: from.x - O.x, z: from.z - O.z }, b = { x: to.x - O.x, z: to.z - O.z };
    if (clearLine(this.A.local, a, b)) return null;
    const key = `${Math.round(b.x)},${Math.round(b.z)},${this.opened.size},${this.A.open.wall}`;
    let F = this.fields.get(key);
    if (!F) {
      F = pathField(this.A.local, b, r);
      this.fields.set(key, F);
      if (this.fields.size > 12) this.fields.delete(this.fields.keys().next().value);
    }
    const n = F.ahead(a.x, a.z, 6);
    return n ? at(n.x, n.z) : null;
  }

  // o ponto do caminho que fica a `leave` m do destino (o salto no tempo do Deus da Morte)
  along(from, to, leave) {
    const a = { x: from.x - O.x, z: from.z - O.z };
    const F = pathField(this.A.local, { x: to.x - O.x, z: to.z - O.z }, 0.8);
    const L = F.length(a.x, a.z);
    if (!Number.isFinite(L) || L <= leave + 1) return null;
    const n = F.ahead(a.x, a.z, Math.round((L - leave) / 0.5));
    return n ? at(n.x, n.z) : null;
  }

  guideFor(T) {
    if (this.fight?.guideFor) { const g = this.fight.guideFor(T); if (g) return g; }
    // o Kenan vai na frente até a mochila, "quase lembrando" o caminho, e espera o grupo
    if (T === this.kenan && this.stage === 'mochila' && !this.fighting()) {
      if (this.nearestPlayer(T.pos).d > 6) return T.pos.clone();
      const goal = this.bagItem.pos;
      return this.steer(T.pos, goal) || goal;
    }
    const lead = T.leader();
    return lead ? this.steer(T.pos, lead.pos) : null;
  }

  fighting() { return (this.d.copias || []).some((z) => z.alive && z.state !== 'die'); }

  // ------------------------------------------------------------------ tarefas, retomada
  setupTasks(T) {
    this.tasks = T;
    if (!T) return;
    T.tasks = T.tasks.filter((q) => q.done && q.kind !== 'main' && q.kind !== 'past');
    T.setMain(TASK.celas[0], tb(TASK.celas[1]));
    T.add({ id: 'sb_cav_seis', text: tb('Abra as seis celas') });
  }

  setStage(s, quiet = false) {
    if (!quiet && s === this.stage) return; // o "continuar" já entra nela
    if (this.tasks && quiet) this.tasks.tasks = this.tasks.tasks.filter((q) => !String(q.id).startsWith('sb_cav_')); // retomando: sem anunciar o que já foi
    else if (this.tasks) this.tasks.complete(TASK[this.stage][0]);
    this.stage = s;
    if (this.tasks) this.tasks.setMain(TASK[s][0], tb(TASK[s][1]));
    if (!quiet) this.d.checkpoint('caverna');
    this.d.waveObjective();
  }

  saveState() { return { stage: this.stage === 'fim' ? 'deus' : this.stage, opened: [...this.opened], charges: [...this.charges] }; }

  // devolve onde o grupo recomeça
  restore(S) {
    if (!S) return null;
    if (S.stage === 'celas' && this.d.kenanPlays && (S.opened || []).includes(5)) S = { ...S, stage: 'mochila' }; // saiu no meio da lembrança
    for (const i of S.opened || []) this.openCell(i, true);
    for (const i of S.charges || []) this.putCharge(i);
    const n = STAGES.indexOf(S.stage);
    if (n >= 1) this.joinKenan();
    if (n >= 2) this.wearBag();
    if (n >= 3) this.openRoot();
    this.setStage(S.stage || 'celas', true);
    if (n >= 4) return { x: 0, z: -30, yaw: Math.PI, after: () => (S.stage === 'ferreiro' ? this.startFerreiro() : this.startDeus(true)) };
    if (n >= 3) return { x: 0, z: -22, yaw: Math.PI };
    return n >= 1 ? { x: 0, z: -9, yaw: n === 1 ? 0 : Math.PI } : null;
  }

  objectiveText() {
    if (this.fight?.objective) return this.fight.objective();
    const s = tb(TASK[this.stage][1]);
    return this.stage === 'cargas' ? `${s} · ${this.charges.size}/${TENT.length}` : s;
  }

  // a seta amarela: o próximo passo do caminho até o que falta
  goal() {
    if (this.fight) return this.fight.target?.() || null;
    if (this.stage === 'celas') return this.opened.has(5) ? this.talkItems[5].pos : this.cellItems[5].pos;
    if (this.stage === 'mochila') return this.bagItem.pos;
    if (this.stage === 'raiz') return this.fuse ? null : this.rootItem.pos;
    if (this.stage === 'cargas') { const i = TENT.findIndex((_, k) => !this.charges.has(k)); return i < 0 ? null : this.tentItems[i].pos; }
    return null;
  }
  target(from = this.d.player.pos) {
    const g = this.goal();
    return g ? this.steer(from, g) || g : null;
  }

  // ------------------------------------------------------------------ interagir
  talkers(p) {
    if (this.departing || this.hug) return [];
    if (this.fight) return this.fight.items ? this.fight.items(p) : [];
    const out = [];
    CELLS.forEach((c, i) => {
      if (!this.opened.has(i)) out.push(this.cellItems[i]);
      else if (this.folk[i] && !this.folk[i].said && !this.folk[i].gone && !this.folk[i].moving) out.push(this.talkItems[i]);
    });
    if (this.stage === 'mochila') out.push(this.bagItem);
    if (this.stage === 'raiz' && !this.fuse) out.push(this.rootItem);
    if (this.stage === 'cargas') this.tentItems.forEach((T, i) => { if (!this.charges.has(i)) out.push(T); });
    return out;
  }
  verb(T) { return T.isAltar ? T.name : tb('Falar com quem está preso'); }
  action() { return null; }
  talkScene(T) { return `santo_berco_cela_${T.id}`; }
  talkShot(p, T) { return CELLS[T.cell] ? this.cellShot(T.cell) : null; }
  // da porta para dentro da cela `i`: quem está preso, ou o fundo, na vazia
  cellShot(i) {
    const c = CELLS[i], P = this.folk[i];
    const low = c.id === 'catatonico' || c.id === 'velho';
    return { pos: at(c.s * 3.9, c.z + 1.05, 1.65), look: P ? new THREE.Vector3(P.pos.x, low ? 0.95 : 1.4, P.pos.z) : at(c.s * 6.4, c.z, 1.1) };
  }
  onTalked(id, T) {
    const P = this.folk[T.cell];
    P.said = true;
    if (T.id === 'jovem') this.runAway(P);
    if (T.id === 'kenan') { this.kenanTells(); return; }
    this.d.checkpoint('caverna');
    this.d.waveObjective();
  }

  // ------------------------------------------------------------------ AS CELAS (D24)
  openCell(i, quiet = false) {
    this.opened.add(i);
    const B = this.A.bars[i];
    B.goal = 1;
    B.shake = 0;
    if (quiet) { B.open = 1; const P = this.folk[i]; if (P && i !== 5) { P.said = true; if (CELLS[i].id === 'jovem') this.vanish(P); } }
    this.A.open.cells.add(i);
    this.A.area();
    if (this.tasks && !quiet && this.opened.size === CELLS.length) this.tasks.complete('sb_cav_seis');
  }

  forceBars(i) {
    this.openCell(i);
    this.w.audio.play('axeHit', { volume: 0.7, pitch: 0.7 });
    this.w.audio.play('creak', { volume: 0.9, pitch: 0.55 });
    this.w.cameraRig?.shake?.(0.12, 0.25);
    const c = CELLS[i];
    this.w.fx.burst(at(c.s * 2.6, c.z, 1.2), { count: 16, color: 0xffc070, speed: 2.6, life: 0.35, size: 0.08, gravity: 8 });
    this.d.checkpoint('caverna');
    this.d.waveObjective();
    if (c.id === 'vazia') this.w.after(0.6, () => this.d.playSceneById('santo_berco_cela_vazia', null, this.cellShot(i)));
    if (c.id === 'kenan' && this.d.kenanPlays) this.w.after(0.6, () => this.kenanTells());
    // o que ATACA: a fala e o bote; contê-lo sem matar (D24)
    if (c.id === 'ataque') this.w.after(0.5, () => this.d.playSceneById('santo_berco_cela_ataque', () => { const P = this.folk[i]; P.said = true; P.moving = 'lunge'; P.play = 'run'; }, this.cellShot(i)));
  }

  vanish(P) { P.gone = true; P.moving = null; if (P.rig) P.rig.root.visible = false; }

  // o jovem foge pela boca da caverna e some na névoa do Labirinto
  runAway(P) { P.moving = 'flee'; P.play = 'run'; this.w.audio.play('steps', { volume: 0.7 }); }

  moveBody(P, to, speed, dt) {
    const g = this.steer(P.pos, to) || to;
    const dx = g.x - P.pos.x, dz = g.z - P.pos.z, L = Math.hypot(dx, dz) || 1;
    const s = Math.min(L, speed * dt);
    P.pos.x += (dx / L) * s;
    P.pos.z += (dz / L) * s;
    P.yaw = Math.atan2(dx, dz);
    return Math.hypot(to.x - P.pos.x, to.z - P.pos.z);
  }

  updateFolk(dt) {
    for (const P of this.folk) {
      if (!P || !P.rig || P.gone) continue;
      if (P.moving === 'flee' && this.moveBody(P, at(0, 37.4), 5.6, dt) < 0.8) { this.w.fx.burst(P.pos.clone().setY(1), { count: 24, color: 0xdfe4e6, kind: 'smoke', speed: 1.2, life: 0.9, size: 0.7 }); this.vanish(P); continue; }
      if (P.moving === 'lunge') {
        const n = this.nearestPlayer(P.pos);
        if (n.p && this.moveBody(P, n.p.pos, 6.2, dt) < 1.15) this.grab(P, n.p);
      }
      if (P.moving === 'back' && this.moveBody(P, at(P.c.s * 6.4, P.c.z), 4.5, dt) < 0.4) {
        P.moving = null;
        P.play = 'fear';
        P.yaw = Math.atan2(-P.c.s, 0);
        this.closing = CELLS.indexOf(P.c);
      }
      if (P.play && P.play !== P.clip) { P.clip = P.play; P.anim.play(P.play, { blend: 0.15, restart: true }); }
      P.anim.update(dt);
      P.rig.root.position.copy(P.pos);
      P.rig.root.rotation.y = P.yaw;
    }
    if (this.hug) this.stepHug(dt);
    this.closeCell();
  }

  // a grade volta a fechar com ele dentro, vivo, mas só depois que TODOS saíram (dono, 2026-12-23: "quando eu contive o
  // manancial fiquei preso na cela com ele"). O caixão e quem está caído também seguram a grade aberta
  closeCell() {
    const i = this.closing;
    if (i === undefined || [...this.d.players, this.d.thiago, this.kenan].some((q) => q && inCell(i, q.pos.x - O.x, q.pos.z - O.z))) return;
    this.closing = undefined;
    this.A.bars[i].goal = 0;
    this.w.audio.play('axeHit', { volume: 0.5, pitch: 0.6 });
    this.A.open.cells.delete(i);
    this.A.area();
  }

  // AGARROU: quem está preso aperta golpe e pulo; o parceiro ao lado ajuda em dobro. Ninguém morre
  grab(P, p) {
    P.moving = null;
    P.play = 'grab';
    const buff = { type: 'cavernaHug', name: tb('AGARRADO'), time: 30, duration: 30, speedMult: 0.02 };
    p.addBuff(buff);
    this.hug = { P, p, buff, n: 0, tick: 0, t: 0 };
    this.w.audio.play('scream', { volume: 0.6, pitch: 1.2 });
    this.callout('CONTENHA SEM MACHUCAR', '#ffd84a');
    this.hint('Aperte golpe e pulo sem parar para segurá-lo', 8);
  }
  stepHug(dt) {
    const H = this.hug;
    H.t += dt;
    H.tick += dt;
    H.P.yaw = Math.atan2(H.p.pos.x - H.P.pos.x, H.p.pos.z - H.P.pos.z);
    H.p.yaw = H.P.yaw + Math.PI;
    if (H.tick >= 0.5) { H.tick = 0; if (H.p.health > H.p.maxHealth * 0.15) H.p.takeDamage(Math.max(1, Math.round(H.p.maxHealth * CAVERNA.hug))); }
    for (const q of this.d.players) {
      const pr = q.input?.pressed || {};
      if (q.state === 'ko' || (q !== H.p && Math.hypot(q.pos.x - H.p.pos.x, q.pos.z - H.p.pos.z) > 3)) continue;
      if (pr.jump || pr.physical || pr.interact || pr.ranged) { H.n += q === H.p ? 1 : 2; this.w.audio.play('swing', { volume: 0.4 }); }
    }
    if (H.n < CAVERNA.presses && H.t < 12 && H.p.state !== 'ko') return;
    H.buff.time = 0;
    H.P.moving = 'back';
    H.P.play = 'stagger';
    this.hug = null;
    this.w.audio.play('punch', { volume: 0.6 });
    this.callout('CONTIDO', '#7dffb0');
    this.d.waveObjective();
  }

  // ------------------------------------------------------------------ O KENAN
  // ele conta do Miguel e da Mariana: a lembrança (pve/cavernaCenas.js) e o resto da conversa; só então fica livre e salva
  kenanTells() {
    const { d } = this;
    if (d.kenanPlays) { kenanMemory(this, () => this.freeKenan()); return; } // é ele quem lembra, de pé na cela que foi dele
    kenanMemory(this, () => d.playSceneById('santo_berco_cela_kenan_volta', () => {
      this.freeKenan();
      d.checkpoint('caverna');
      d.waveObjective();
    }, this.cellShot(5)));
  }
  freeKenan() {
    this.joinKenan();
    this.setStage('mochila');
    if (this.kenan) this.callout('KENAN SE JUNTOU A VOCÊS');
  }
  joinKenan() {
    const P = this.folk[5];
    if (!P) { if (!this.opened.has(5)) this.openCell(5, true); return; } // alguém joga com o Kenan
    P.said = true;
    if (this.kenan) return;
    this.kenan = new KenanAlly(this.d);
    this.kenan.pos.copy(P.pos);
    this.kenan.yaw = P.yaw;
    this.vanish(P);
    if (!this.opened.has(5)) this.openCell(5, true);
  }

  // ------------------------------------------------------------------ O LABIRINTO PEQUENO E A MOCHILA
  pack(k, spots) {
    const n = (PACKS[this.d.run?.difficulty] || PACKS.normal)[k] + (this.d.players.length > 1 ? 1 : 0);
    this.w.audio.play('fearGaze', { volume: 0.6, pitch: 0.6 });
    for (let i = 0; i < n; i++) { const [x, z] = spots[i % spots.length]; this.d.spawnFoe('zumbiLodo', at(x + (i >= spots.length ? 1 : 0), z)); }
  }
  updateAmbush() {
    if (this.stage !== 'mochila') return;
    AMBUSH.forEach((E, i) => {
      if (this.sprung.has(i) || !this.d.players.some((p) => p.state !== 'ko' && Math.hypot(p.pos.x - O.x - E.at[0], p.pos.z - O.z - E.at[1]) < E.at[2])) return;
      this.sprung.add(i);
      this.pack(i, E.from);
      if (!i) this.callout('ZUMBIS DE LODO', '#ff4a3a');
      if (i) this.say('kenan', tb('Direita. Não, esquerda. Eu juro que essa parede não estava aqui.'), 5);
    });
  }
  wearBag() {
    if (!this.bag) return;
    this.w.scene.remove(this.bag);
    this.bag.rotation.set(0, 0, 0);
    this.kenan?.wear(this.bag);
  }
  takeBag() {
    this.w.audio.play('drain', { volume: 0.7, pitch: 0.8 });
    this.w.fx.burst(at(BAG.x, BAG.z, 0.9), { count: 26, color: 0x0a0a0c, speed: 2.4, up: 1.4, life: 0.6, size: 0.14, gravity: 9 });
    this.d.playSceneById('santo_berco_caverna_mochila', () => {
      this.wearBag();
      this.setStage('raiz');
      this.pack(2, [[-33.5, 23], [-37.5, 24], [-32.5, 28.5], [-38, 29], [-34.5, 20]]);
      this.say('kenan', tb('Eles sentiram o cheiro da pólvora! Corre, corre!'), 4);
    });
  }

  // ------------------------------------------------------------------ A RAIZ
  blowRoot() {
    const s = this.stick(at(0, -18.2, 1));
    this.fuse = { t: CAVERNA.fuse, s, beep: 0 };
    this.callout('AFASTE-SE', '#ff8a3a');
  }
  stick(pos) {
    const G = new THREE.Group();
    const red = mat(0x9a2c1c, { roughness: 0.6 });
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 9), red); m.position.x = (k - 1) * 0.075; G.add(m); }
    const L = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a30 }));
    L.position.y = 0.2;
    G.add(L);
    G.position.copy(pos);
    this.group.add(G);
    return G;
  }
  boom(pos, r, dmg, size = 1) {
    this.w.audio.play('explosion', { volume: 1 });
    this.w.cameraRig?.shake?.(0.5 * size, 0.6);
    this.w.fx.burst(pos, { count: Math.round(46 * size), color: 0xff8a30, speed: 7 * size, life: 0.55, size: 0.5 * size });
    this.w.fx.burst(pos, { count: Math.round(34 * size), color: 0x2a221e, kind: 'smoke', speed: 3.4 * size, up: 1.4, life: 1.5, size: 1.1 * size, grow: 1 });
    this.w.fx.ring(pos, { color: 0xffb060, radius: r, life: 0.5 });
    if (dmg) for (const p of this.d.players) {
      if (p.state === 'ko' || p.isInvulnerable?.() || Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) > r) continue;
      p.takeDamage(Math.round(p.maxHealth * dmg));
      if (p.stun) p.stun(0.6, 'stagger');
    }
  }
  updateFuse(dt) {
    const F = this.fuse;
    if (!F) return;
    F.t -= dt;
    F.beep -= dt;
    if (F.beep <= 0) { F.beep = 0.35; this.w.audio.play('select', { volume: 0.35, pitch: 1.6 }); this.w.fx.burst(F.s.position.clone(), { count: 4, color: 0xffc060, speed: 1.4, life: 0.25, size: 0.07 }); }
    if (F.t > 0) return;
    this.group.remove(F.s);
    this.fuse = null;
    this.boom(at(0, -18.6, 1.2), CAVERNA.blast.r, CAVERNA.blast.dmg);
    this.openRoot();
    this.setStage('cargas');
    this.pack(3, [[-1.2, -21], [1.2, -22], [0, -23.5]]);
  }
  openRoot() {
    this.A.wall.visible = false;
    this.A.open.wall = true;
    this.A.area();
  }

  // ------------------------------------------------------------------ AS CARGAS NO CORAÇÃO
  putCharge(i) {
    this.charges.add(i);
    const [x, z] = TENT[i];
    this.stick(at(x + (x < 0 ? 0.85 : -0.85), z, 1.3));
  }
  plant(i) {
    this.putCharge(i);
    this.w.audio.play('select', { volume: 0.7, pitch: 0.7 });
    this.A.pulse = 1;
    this.w.audio.play('scream', { volume: 0.45, pitch: 0.4 });
    this.w.cameraRig?.shake?.(0.2, 0.4);
    if (this.charges.size === TENT.length) { this.endWave(); this.setStage('ferreiro'); this.w.after(1.2, () => this.startFerreiro()); return; }
    this.d.checkpoint('caverna');
    this.d.waveObjective();
    if (this.charges.size === 2) this.pack(0, [[-5, -36], [6, -63], [6, -36]]);
    if (this.charges.size === 3) this.pack(1, [[-7, -63], [8, -37], [0, -66]]);
  }

  // ------------------------------------------------------------------ O LODO NO CHÃO
  // pisar tira SANIDADE (dono, 2026-12-23; cânone: encostar no lodo hipnotiza). No ar não conta. Sem sanidade, o passo pesa
  splat(x, z, r = 1.7, life = CAVERNA.mud.life) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.4, metalness: 0.1 }));
    m.position.set(x, 0.05, z);
    m.scale.setScalar(0.01);
    this.group.add(m);
    this.mud.push({ x, z, r, life, t: 0, m });
    if (this.mud.length > 14) this.mud[0].life = Math.min(this.mud[0].life, this.mud[0].t + 0.4);
  }
  dropMud(M) { this.group.remove(M.m); M.m.geometry.dispose(); M.m.material.dispose(); this.mud.splice(this.mud.indexOf(M), 1); }
  updateMud(dt) {
    for (const M of [...this.mud]) {
      M.t += dt;
      const k = Math.min(1, M.t / 0.35, Math.max(0.01, (M.life - M.t) / 0.6));
      M.m.scale.set(M.r * k, 1, M.r * 0.9 * k);
      if (M.t >= M.life) this.dropMud(M);
    }
    const X = CAVERNA.mud;
    for (const p of this.d.players) {
      const S = (p.mudS ||= { t: 0, buff: null });
      const wet = p.state !== 'ko' && !p.coffin && p.state !== 'grabbed' && p.pos.y < 0.15
        && (onPuddle(p.pos.x - O.x, p.pos.z - O.z) || this.mud.some((M) => M.t > 0.3 && Math.hypot(p.pos.x - M.x, (p.pos.z - M.z) / 0.9) < M.r * 0.95));
      if (!wet) { if (S.buff) { S.buff.time = 0; S.buff = null; } S.t = Math.max(0, S.t - dt); continue; }
      // em troca, fecha as feridas (só enquanto houver sanidade para pagar)
      const paid = p.drainEnergy(p.maxEnergy * X.drain * dt);
      const heals = paid > 0 && p.health < p.maxHealth && !p.findBuff('noHeal');
      if (heals) {
        S.heal = (S.heal || 0) + p.maxHealth * X.heal * dt;
        if (S.heal >= 1) { const n = Math.floor(S.heal); S.heal -= n; p.heal(n); }
      }
      if (p.energy <= 0 && !S.buff && !(p.def.passives || []).some((q) => q.type === 'noSanity')) { S.buff = { type: 'cavernaLodo', name: tb('PRESO NO LODO'), time: 999, duration: 999, speedMult: X.slow }; p.addBuff(S.buff); }
      S.t -= dt;
      if (S.t > 0) continue;
      S.t = 1.1;
      this.w.audio.play('drain', { volume: 0.35, pitch: 1.25 });
      this.w.fx.burst(new THREE.Vector3(p.pos.x, 0.15, p.pos.z), { count: 14, color: 0x101216, speed: 1.3, up: 1.6, life: 0.7, size: 0.13, gravity: 3 });
      this.w.fx.burst(p.chestPos(), { count: 8, color: 0xb48aff, speed: 0.7, up: 1.2, life: 0.6, size: 0.12 });
      if (heals) this.w.fx.burst(p.chestPos(), { count: 10, color: 0x7dffb0, speed: 0.8, up: 1.4, life: 0.6, size: 0.12 });
      this.d.popup(this.d.players.indexOf(p), heals ? tb('O LODO CURA E LEVA SANIDADE') : tb('O LODO TIRA SANIDADE'), heals ? '#7dffb0' : '#b48aff');
    }
  }

  // ENCOSTAR NO CRISTAL PRETO encolhe a barra de sanidade por um tempo
  touchBlacks() {
    for (const p of this.d.players) {
      if (p.state === 'ko' || p.coffin) continue;
      const c = BLACKS.find(([x, z, s]) => Math.hypot(p.pos.x - O.x - x, p.pos.z - O.z - z) < 0.55 * s + (p.radius || 0.5) + 0.2);
      if (!c || !shrinkSanity(p)) continue;
      this.w.audio.play('ritual', { volume: 0.7, pitch: 0.5 });
      this.w.fx.burst(p.chestPos(), { count: 22, color: 0x2a1840, kind: 'smoke', speed: 1.6, life: 0.9, size: 0.5, grow: 1 });
    }
  }

  // A BATIDA que varre o chão: um anel sai de baixo do coração; quem está no ar passa por cima
  updateWave(dt) {
    // na luta também (dono, 2026-12-23: "coração deve continuar soltando aquelas pulsações mesmo no meio da batalha")
    const fight = !!this.fight?.boss && !this.fight.calm;
    if (!fight && (this.stage !== 'cargas' || !this.seenHeart)) { this.endWave(); return; }
    const X = CAVERNA.wave;
    const was = this.waveT ?? X.first;
    this.waveT = was - dt;
    if (was > 0.9 && this.waveT <= 0.9) { this.A.pulse = 0.85; this.w.audio.play('heartbeat', { volume: 0.9, pitch: 0.6 }); } // o músculo incha antes
    if (!this.pulseRing && this.waveT <= 0) {
      this.waveT = X.every;
      const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({ color: 0xff3018, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      m.position.copy(at(HEART.x, HEART.z, 0.09));
      this.group.add(m);
      this.pulseRing = { m, r: X.from, hit: new Set() };
      this.A.pulse = 1;
      this.w.audio.play('shockwave', { volume: 0.6, pitch: 0.7 });
    }
    const R = this.pulseRing;
    if (!R) return;
    R.r += X.speed * dt;
    R.m.scale.setScalar(R.r);
    R.m.material.opacity = 0.85 * (1 - R.r / X.to * 0.6);
    for (const p of this.d.players) {
      if (p.state === 'ko' || R.hit.has(p)) continue;
      const dd = Math.hypot(p.pos.x - O.x - HEART.x, p.pos.z - O.z - HEART.z);
      if (Math.abs(dd - R.r) > 0.45) continue;
      R.hit.add(p);
      if (p.pos.y > 0.3 || p.isInvulnerable?.()) continue;
      p.takeDamage(Math.round(p.maxHealth * X.dmg));
      if (p.stun) p.stun(0.35, 'stagger');
    }
    if (R.r > X.to) this.endWave();
  }
  endWave() {
    if (!this.pulseRing) return;
    this.group.remove(this.pulseRing.m);
    this.pulseRing.m.geometry.dispose();
    this.pulseRing.m.material.dispose();
    this.pulseRing = null;
  }

  // ------------------------------------------------------------------ OS CHEFES (pve/cavernaFights.js)
  startFerreiro() { if (!this.fight) this.fight = new FerreiroFight(this); }
  startDeus(resumed = false) {
    preloadVillageEnd(); // o fim de quem está só (pve/cavernaCenas.js)
    this.fight?.dispose?.();
    this.fight = null;
    this.setStage('deus');
    this.fight = new DeusFight(this, { resumed });
  }
  // o Santo Berço em chamas do lado de fora: a boca da caverna acesa, e o fundo desabado
  burning() {
    this.stage = 'fim';
    this.A.red.color.setHex(0x000000);
    this.fire = new THREE.PointLight(0xff7a28, 60, 26, 1.3);
    this.fire.position.copy(at(0, 37.4, 2));
    this.w.scene.add(this.fire);
    if (this.w.scene.fog) this.w.scene.fog.color.setHex(0x3a1808);
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ color: 0xe8702a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    mouth.position.copy(at(0, 39.3, 2.4));
    this.group.add(mouth);
    this.mouth = mouth;
  }
  end(kind) {
    if (this.departing) return;
    this.departing = true;
    if (this.tasks) {
      this.tasks.complete('sb_cav_fim');
      if (kind === 'saida') { this.tasks.add({ id: 'sb_cav_saida', text: tb('Chegue à boca da caverna com o detonador') }); this.tasks.complete('sb_cav_saida'); }
    }
    runEnding(this, kind);
  }

  // ------------------------------------------------------------------
  // quem acompanha chega junto com o grupo
  gather(S) {
    let k = 0;
    for (const T of [this.d.thiago, this.kenan]) if (T) { k++; T.pos.copy(at(S.x + (k > 1 ? 1.2 : -1.2), S.z + (S.yaw ? 1.4 : -1.4))); T.yaw = S.yaw; }
  }
  // sem carta de nível no meio do agarrão, da fuga ou do fim
  busy() { return !!this.hug || this.departing || (!!this.fight && this.stage !== 'ferreiro'); }
  // o lodo e os tentáculos nas laterais da tela (pve/lodoScreen.js): 0..1
  infect(k) { if (k > 0 || this.lodoTela) (this.lodoTela ||= new LodoScreen(this.d.hud.root)).set(k); }
  hideMarks() { this.mark.visible = false; }
  // a lamparina e as luzes mais próximas de quem está olhando
  relight(p, near = true) {
    this.A.lamp.position.set(p.x - O.x, 2.9, p.z - O.z);
    if (near) { this.lightT = 0.3; this.A.light(p.x - O.x, p.z - O.z); }
  }

  update(dt) {
    this.t += dt;
    const d = this.d;
    if (d.phase === 'dead') return;
    // o coração bate a fase inteira: mais alto e mais depressa perto dele
    const lead = d.eye().p.pos; // só luz e som: cada computador usa o seu jogador
    const far = Math.min(1, Math.hypot(lead.x - O.x - HEART.x, lead.z - O.z - HEART.z) / 88);
    this.beatT -= dt;
    if (this.beatT <= 0) {
      this.beatT = (this.stage === 'fim' ? 0.55 : 0.85) + far * 0.9;
      this.A.pulse = Math.max(this.A.pulse, 0.7);
      this.w.audio.play('heartbeat', { volume: 0.18 + (1 - far) * 0.5, pitch: 0.8 });
    }
    if (this.fire) this.fire.intensity = 55 + Math.sin(this.t * 11) * 9 + Math.sin(this.t * 17.3) * 6;
    this.lightT = (this.lightT || 0) - dt;
    this.relight(lead, this.lightT <= 0);
    this.updateFolk(dt);
    if (this.kenan) this.kenan.update(dt);
    this.updateAmbush();
    this.updateFuse(dt);
    this.updateWave(dt);
    this.updateMud(dt);
    this.touchBlacks();
    if (this.fight) this.fight.update(dt);
    // as cenas de chegar a cada lugar
    const walk = d.players.filter((p) => p.state !== 'ko').map((p) => p.pos.z - O.z); // qualquer um dos dois abre a cena
    const free = !d.dialogue && !d.sceneQ && !d.partSwap && !this.hug && !this.fight;
    if (free && this.stage === 'celas' && !this.seenCells && walk.some((z) => z < 11)) { this.seenCells = true; if (!this.opened.size) d.playSceneById('santo_berco_caverna_celas', () => !d.kenanPlays && this.say('kenan', tb('Ei! Aqui no fundo! Última porta à direita! Quem tem juízo vira as costas e vai embora!'), 6)); }
    if (free && this.stage === 'cargas' && !this.seenHeart && walk.some((z) => z < -27.5) && !this.fighting()) {
      this.seenHeart = true;
      if (!this.charges.size) d.playSceneById('santo_berco_caverna_coracao', () => this.hint('Quando o anel vermelho vier pelo chão, pule por cima', 7));
    }
    const T = d.dialogue || this.hug ? null : this.goal();
    this.mark.visible = !!T && !this.departing;
    if (T) { this.mark.position.set(T.x, 0.06, T.z); this.mark.scale.setScalar(1 + Math.sin(this.t * 4) * 0.12); }
  }

  dispose() {
    this.dropCeiling(false);
    this.d.thiagoGuide = null;
    this.flash?.remove();
    this.fimVila?.close();
    for (const e of document.querySelectorAll('.sb-cena')) e.remove();
    this.nasce?.dispose();
    if (this.fire) this.w.scene.remove(this.fire);
    this.fallen?.dispose();
    this.fight?.dispose?.();
    this.lodoTela?.dispose();
    this.lodoTela = null;
    this.endWave();
    for (const p of this.d.players) if (p.mudS?.buff) { p.mudS.buff.time = 0; p.mudS = null; }
    if (this.hug) this.hug.buff.time = 0;
    for (const P of this.folk) if (P?.rig) this.w.scene.remove(P.rig.root);
    this.kenan?.dispose();
    if (this.bag) this.w.scene.remove(this.bag);
    this.w.scene.remove(this.group, this.mark);
    this.group.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
    this.mark.geometry.dispose();
    this.mark.material.dispose();
  }
}
