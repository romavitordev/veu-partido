// AS MINAS DE SANTO BERÇO — o ATO 2 (docs/SANTO-BERCO-FASE.md D3, D10, D17–D20). O dono, 2026-12-13: "comece a
// produção da caverna e suas diferentes salas". Esta é a 1ª fatia: o MAPA inteiro andável, com as salas na ordem da
// série e do mapa de mesa da wiki (`Amanda-brotto-caverna-refeita.jpg`, página "Minas de Santo Berço"):
//  - a ENTRADA (a boca da caverna, ainda com a luz do dia atrás): picaretas, carrinhos, capacetes; a caverna faz uma
//    curva e começa a ESCADA, que desce para dentro de uma névoa grossa ("mal dá para ver o próximo degrau");
//  - a MINA DE CRISTAIS VERDES (a mais perto da entrada, luz verde fraca, fria);
//  - a MINA DE CRISTAIS VERMELHOS (luz vermelha forte, quente "como encostar em lava");
//  - a MINA DE CRISTAIS AZUIS (luz azul fraca, frio extremo);
//  - o TÚNEL até A PORTA (de metal, arranhada, com o painel e a entrada do cartão embaixo, à esquerda);
//  - a ÁREA DOS CRISTAIS PRETOS, no fundo, com a parede "reta demais para ser natural".
// O MINERADOR vai na frente com a luz vermelha do capacete (D17) e espera o grupo em cada trecho. Nesta fatia não há
// combate provisório: duas ondas de Toupeiras/Morcegosas e criaturas do Lodo por sala, um Succ de exemplo e a luta
// provisória contra o Minerador. A Labra, o enigma completo da Porta e o Porteiro ficam para implementação futura.
// Tudo é montado aqui (three.js, sem .glb), longe dos outros mapas. PROPOSTA: as medidas das salas, as falas curtas
// do Minerador (paráfrases do ep. 13, não citações) e as cores da névoa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blocksPointGeneric } from '../combat/positioning.js';
import { buildModel, isModelLoaded } from '../models/index.js';
import { disposeClonedRig } from '../models/glbRig.js';
import { Animator } from '../anim/Animator.js';
import { buildMinerPlaceholder } from './vilaInteriors.js';
import { markSprite, doorGlow } from './vila.js';

// as salas em metros, num canto do mundo só delas (x = leste, z = sul); a entrada fica em cima (y = UP) e o resto,
// depois da escada, no chão (y = 0)
const O = { x: 0, z: -400 };
const UP = 6;
const STAIR = { x0: 16, x1: 22, z0: 18, z1: 34, steps: 20 };
const ROOMS = [
  { zone: 'boca', x0: 0, x1: 20, z0: 0, z1: 10 },
  { zone: 'boca', x0: 14, x1: 24, z0: 6, z1: 19 }, // a curva
  // (as salas vizinhas se SOBREPÕEM pelo menos 1,5 m: só encostando, sobrava uma faixa onde o corpo não cabia em
  // nenhuma das duas e o jogador era empurrado de volta — o dono ficou preso no pé da escada)
  { zone: 'escada', x0: STAIR.x0, x1: STAIR.x1, z0: STAIR.z0 - 1, z1: STAIR.z1 + 1 },
  { zone: 'trilho', x0: 16, x1: 40, z0: 32.5, z1: 42 },
  { zone: 'verde', x0: 30, x1: 56, z0: 20, z1: 42 },
  { zone: 'verde', x0: 40, x1: 50, z0: 40, z1: 48 }, // a passagem para a vermelha
  { zone: 'vermelha', x0: 22, x1: 54, z0: 46, z1: 64 },
  { zone: 'vermelha', x0: 24, x1: 34, z0: 62, z1: 70 }, // a passagem para a azul
  { zone: 'azul', x0: 18, x1: 56, z0: 68, z1: 82 },
  { zone: 'porta', x0: 54, x1: 72, z0: 66, z1: 76 }, // o túnel da Porta
  { zone: 'subida', x0: 62, x1: 70, z0: 42, z1: 68 }, // o corredor para o fundo
  { zone: 'pretos', x0: 58, x1: 86, z0: 22, z1: 44 },
];
const DOOR = { x: 72, z: 71 }; // na parede leste do túnel, de frente para quem chega (−x)

// o que cada sala muda: a névoa (cor e densidade), a cor da rocha e do chão, e o que o Minerador diz ao chegar
const ZONES = {
  boca: { name: 'A ENTRADA DAS MINAS', fog: 0x2a2621, dens: 0.03, rock: 0x4d463d, floor: 0x3f3a33, say: 'Minerador: fiquem perto de mim. Lá embaixo, longe da luz do capacete, não se vê nada.' },
  escada: { name: 'A ESCADA', fog: 0x7c7b77, dens: 0.17, rock: 0x57534c, floor: 0x5c5850, say: 'Minerador: cuidado com os degraus. A névoa engole a escada.' },
  trilho: { fog: 0x1d1d1a, dens: 0.06, rock: 0x3e3a34, floor: 0x36322c },
  verde: { name: 'A MINA DE CRISTAIS VERDES', fog: 0x0e2112, dens: 0.05, rock: 0x34433a, floor: 0x2c3a30, light: 0x3dff72, say: 'Minerador: não encostem nos cristais. O verde cura, mas desse tamanho deixa a gente zonzo.' },
  vermelha: { name: 'A MINA DE CRISTAIS VERMELHOS', fog: 0x2b0c07, dens: 0.045, rock: 0x4c2f28, floor: 0x3d2722, light: 0xff3a22, say: 'Minerador: aqui é quente feito forno. Encostar num desses é encostar em brasa.' },
  azul: { name: 'A MINA DE CRISTAIS AZUIS', fog: 0x0a1a2c, dens: 0.05, rock: 0x2f3b4a, floor: 0x29323e, light: 0x4aa8ff, say: 'Minerador: o frio daqui deixa a gente lento. Fiquem perto da luz do capacete.' },
  porta: { name: 'A PORTA', fog: 0x151515, dens: 0.05, rock: 0x3b3b3b, floor: 0x33312e, say: 'Minerador: a Porta. O cartão do Velho Louco deve servir aqui.' },
  subida: { fog: 0x0e0d11, dens: 0.055, rock: 0x2b2a2e, floor: 0x252428 },
  pretos: { name: 'OS CRISTAIS PRETOS', fog: 0x08070b, dens: 0.05, rock: 0x1f1d23, floor: 0x1a191d, light: 0x7a4ac8, say: 'Minerador: os cristais pretos. Quem chega na vila encosta num destes antes da Provação.' },
};

// o caminho do Minerador (local): ele vai de ponto em ponto e espera o grupo chegar perto; para na Porta até ela
// ser vista
const ROUTE = [
  [10, 5], [19, 10], [19, 18.5], [19, 33], [22, 38], [34, 38], [42, 31], [45, 39], [45, 46], [38, 52], [31, 58],
  [29, 65], [31, 72], [40, 76], [54, 72], [64, 71], [69, 71.8], [66, 62], [66, 48], [66, 38],
];
const DOOR_STOP = 16;
// as PARADAS PARA CONVERSAR (o índice do ponto do caminho → a mina que ele explica): na entrada de cada uma
const TALKS = { 5: 'verde', 8: 'vermelha', 12: 'azul', 19: 'pretos' };

// OS MOBS de cada mina (dono, 2026-12-13: "coloque alguns mobs nessa caverna para serem derrotados"): saem depois da
// explicação do Minerador, e ele só segue com as duas ondas da sala limpas. Morcegosas e Succ usam modelos provisórios.
// A Labra segue representada por criaturas do Lodo (PROPOSTA). Os pontos são locais (x, z), longe dos cristais grandes.
const PACKS = {
  verde: { waves: [
    { name: 'MORCEGOSAS NA CAVERNA · 1/2', foes: [['morcegosa', 38, 30], ['morcegosa', 46, 27], ['toupeiraLodo', 50, 32]] },
    { name: 'TOUPEIRAS DE LODO · 2/2', foes: [['toupeiraLodo', 42, 37], ['toupeiraLodo', 36, 35], ['morcegosa', 51, 31]] },
  ] },
  vermelha: { waves: [
    { name: 'CRIATURAS DO LODO · 1/2', foes: [['cobraLodo', 34, 52], ['nidere', 42, 54], ['morcegosa', 50, 56]] },
    { name: 'CRIATURAS DO LODO · 2/2', foes: [['cobraLodo', 36, 60], ['morcegosa', 48, 60], ['nidere', 29, 55]] },
  ] },
  azul: { waves: [
    { name: 'VULTOS NO FRIO · 1/2', foes: [['vulto', 26, 78], ['vulto', 34, 72], ['succ', 44, 79]] },
    { name: 'VULTOS NO FRIO · 2/2', foes: [['vulto', 50, 74], ['vulto', 40, 70], ['morcegosa', 30, 75]] },
  ] },
};

// O QUE OS CRISTAIS FAZEM em quem chega perto demais (dono, 2026-12-13: "congelamento, queimadura, sensação de ser
// consumido e cura em troca de remover pouca sanidade máxima"). PROPOSTA: todos os números
export const CRYSTAL_FX = {
  reach: 4.2, // além do raio do cristal
  green: { heal: 0.15, sanity: 0.04, floor: 0.5, every: 1.6 }, // cura 15% da vida; tira 4% da sanidade máxima (até metade)
  red: { dps: 0.06, water: 0.35, time: 1.6 }, // queima 6% da vida por segundo; com "água na água", 35% disso
  blue: { rise: 0.55, fall: 0.35, warm: 3.5, slow: 0.55, freeze: 1.4, damage: 0.035, every: 2.5 }, // o frio sobe perto; a luz do capacete aquece
  black: { sanity: 0.1, hp: 0.02, pull: 1.3 }, // consome sanidade e vida e PUXA para o cristal
};

// os cristais grandes no meio das salas (local x, z, tamanho): têm colisão; os pequenos nascem das paredes
const FLOOR_CRYSTALS = {
  verde: [[36, 26, 1.3], [50, 25, 1.0], [52, 36, 1.1], [34, 31, 0.8]],
  vermelha: [[28, 50, 1.2], [48, 52, 1.4], [40, 60, 1.0], [26, 56, 0.9]],
  azul: [[24, 74, 1.2], [36, 79.5, 1.0], [48, 70.5, 1.3], [52, 79, 0.9]],
  pretos: [[64, 28, 1.8], [78, 30, 2.3], [74, 40, 1.5], [82, 37, 1.6], [69, 33, 1.1]],
};
const CRYSTAL_LOOK = {
  verde: { color: 0x2fd862, emissive: 0x13a53c, ei: 0.9 },
  vermelha: { color: 0xe8281c, emissive: 0xc0140a, ei: 1.0 },
  azul: { color: 0x58b4ff, emissive: 0x1d6fd0, ei: 0.85 },
  pretos: { color: 0x0c0b10, emissive: 0x1a0d2c, ei: 0.6, metalness: 0.55, roughness: 0.12 },
};
// as luzes de cada mina (local x, z)
const LIGHTS = {
  verde: [[38, 28], [50, 36]],
  vermelha: [[30, 54], [46, 58]],
  azul: [[28, 76], [46, 76]],
  pretos: [[72, 32]],
};
// os trilhos das vagonetas (local)
const RAILS = [
  [[19, 34.6], [24, 38], [36, 38], [42, 33], [50, 28]],
  [[44, 36], [45, 46], [38, 52], [32, 58], [29.5, 65], [31, 72], [40, 76], [54, 72], [62, 71]],
];

export const MINAS = {
  start: { x: O.x + 8, z: O.z + 3, yaw: 0.85 }, // na boca, olhando para a curva (sudeste), por onde se desce
  reach: 2.8,
  lead: 6.5, // o Minerador só segue quando alguém chega a esta distância dele
  speed: 3.3,
};

const W = (x, z) => ({ x: O.x + x, z: O.z + z });
const roomAt = (lx, lz) => ROOMS.find((r) => lx > r.x0 && lx < r.x1 && lz > r.z0 && lz < r.z1) || null;
// a altura do chão (local): a entrada em cima, a escada em rampa e o resto embaixo
function floorLocal(lx, lz) {
  if (lz < STAIR.z0) return UP;
  if (lz < STAIR.z1 && lx > STAIR.x0 - 1 && lx < STAIR.x1 + 1) return UP * (1 - (lz - STAIR.z0) / (STAIR.z1 - STAIR.z0));
  return 0;
}
export const minasZoneAt = (x, z) => { const r = roomAt(x - O.x, z - O.z); return r ? r.zone : null; };
export const minasFloor = (x, z) => floorLocal(x - O.x, z - O.z);

// um número fixo por posição (o mapa sai sempre igual)
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function createMinas() {
  const colliders = [];
  const flicker = [];
  let time = 0;
  const terrain = {
    heightAt: (x, z) => minasFloor(x, z),
    groundAt: (x, z) => minasFloor(x, z),
    blocks: () => false,
    resolve: () => {},
  };
  const arena = {
    id: 'santo_berco_minas',
    name: 'As Minas de Santo Berço',
    radius: 70,
    bounds: { rects: ROOMS.map((r) => ({ minX: O.x + r.x0, maxX: O.x + r.x1, minZ: O.z + r.z0, maxZ: O.z + r.z1 })) },
    colliders,
    boxes: [],
    occluders: [],
    solids: [],
    spawns: [MINAS.start, MINAS.start],
    terrain,
    movement: null,
    throwables: null,
    fireZones: [],
    dressing: null,
    crystals: [], // { x, z, r, zone } — para os perigos das próximas fatias (D17)
    door: { ...W(DOOR.x - 1.4, DOOR.z), y: 0 },
    panel: null,

    build(scene) {
      const g = new THREE.Group();
      g.name = arena.id;
      scene.add(g);
      arena.group = g;
      buildCave(g, arena, flicker);
      scene.background = new THREE.Color(ZONES.boca.fog);
      scene.fog = new THREE.FogExp2(ZONES.boca.fog, ZONES.boca.dens);
    },

    update(dt) {
      time += dt;
      for (const f of flicker) f(time);
    },

    cheer() {},
    crowdPoint() { return null; },
    blocksPoint(p, r = 0) { return blocksPointGeneric(arena, p, r); },
    // a câmera fica abaixo do teto (a caverna é baixa) e acima do chão da escada
    clampCamera(p) {
      const f = minasFloor(p.x, p.z);
      p.y = Math.max(f + 0.6, Math.min(f + 3.7, p.y)); // o teto desce até ~4 m
    },
    // O PAINEL DA PORTA: o cartão preto acende o Símbolo Espiral em verde (cânone, ep. 13; o enigma é a D20)
    lightPanel() {
      const P = arena.panel;
      if (!P || P.lit) return;
      P.lit = true;
      P.screen.material.map = spiralTexture();
      P.screen.material.color.setHex(0xffffff);
      P.screen.material.needsUpdate = true;
      P.light.intensity = 3;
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

// ---------------------------------------------------------------- o cenário
function buildCave(g, arena, flicker) {
  const GW = 90;
  const GD = 86;
  const zoneGrid = new Array(GW * GD).fill(null);
  for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) { const r = roomAt(i + 0.5, j + 0.5); if (r) zoneGrid[j * GW + i] = r.zone; }
  const zoneOf = (i, j) => (i < 0 || j < 0 || i >= GW || j >= GD ? null : zoneGrid[j * GW + i]);
  const col = new THREE.Color();

  // O CHÃO: um quadrado por metro, na cor da sala (com variação); a escada tem degraus de verdade
  {
    const pos = [];
    const cols = [];
    const fuv = [];
    for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) {
      const z = zoneOf(i, j);
      if (!z || z === 'escada') continue;
      const y = floorLocal(i + 0.5, j + 0.5);
      const x0 = O.x + i, x1 = x0 + 1, z0 = O.z + j, z1 = z0 + 1;
      pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
      for (const [u, v] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) fuv.push(u * 0.35, v * 0.35);
      col.setHex(ZONES[z].floor).multiplyScalar(1.35 + rnd(i * 31 + j * 7) * 0.45);
      for (let k = 0; k < 6; k++) cols.push(col.r, col.g, col.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
    geo.computeVertexNormals();
    const floor = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: rockTexture(), roughness: 0.96 }));
    floor.receiveShadow = true;
    floor.name = 'GROUND_minas';
    g.add(floor);
  }
  // a escada: degraus de pedra, cada um com o topo na altura da rampa no meio dele, e o corrimão de madeira
  {
    const S = STAIR;
    const n = S.steps;
    const depth = (S.z1 - S.z0) / n;
    const rise = UP / n;
    const mA = new THREE.MeshStandardMaterial({ color: 0x625d55, roughness: 0.95 });
    const mB = new THREE.MeshStandardMaterial({ color: 0x57524b, roughness: 0.95 });
    for (let k = 0; k < n; k++) {
      const top = UP - (k + 0.5) * rise;
      const b = new THREE.Mesh(new THREE.BoxGeometry(S.x1 - S.x0, top + 0.3, depth), k % 2 ? mA : mB);
      b.position.set(O.x + (S.x0 + S.x1) / 2, (top - 0.3) / 2, O.z + S.z0 + (k + 0.5) * depth);
      b.receiveShadow = true;
      g.add(b);
    }
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a3d24, roughness: 0.9 });
    const rx = O.x + S.x0 + 0.35;
    for (let z = S.z0 + 0.5; z <= S.z1; z += 2.5) {
      const f = floorLocal(S.x0 + 1, z);
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), wood);
      p.position.set(rx, f + 0.5, O.z + z);
      g.add(p);
    }
    const len = Math.hypot(S.z1 - S.z0, UP);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), wood);
    rail.position.set(rx, UP / 2 + 0.98, O.z + (S.z0 + S.z1) / 2);
    rail.rotation.x = Math.atan2(UP, S.z1 - S.z0);
    g.add(rail);
  }

  // AS PAREDES DE ROCHA: em cada beirada do chão andável, uma pedra (e outra mais alta atrás, para não sobrar vão).
  // Uma malha instanciada só (uma chamada de desenho para a caverna inteira)
  const edges = [];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) {
    const z = zoneOf(i, j);
    if (!z) continue;
    for (const [dx, dz] of DIRS) {
      if (zoneOf(i + dx, j + dz)) continue;
      const ex = i + 0.5 + dx * 0.5;
      const ez = j + 0.5 + dz * 0.5;
      // a boca: a abertura para fora fica livre (a luz do dia entra por ela)
      if (z === 'boca' && dz === -1 && ex > 5.5 && ex < 14.5) continue;
      // a Porta: a parede lisa de concreto no lugar da rocha
      if (z === 'porta' && dx === 1 && Math.abs(ez - DOOR.z) < 3.6) continue;
      // a parede "reta demais para ser natural" dos cristais pretos (a leste)
      if (z === 'pretos' && dx === 1) continue;
      edges.push({ x: ex, z: ez, dx, dz, zone: z, y: floorLocal(i + 0.5, j + 0.5), k: i * 977 + j * 131 + dx * 7 + dz * 13 });
    }
  }
  // A CASCA DA CAVERNA (dono, 2026-12-13: "as paredes e teto da caverna não parecem uma caverna e nem pedras"): em
  // vez de pedras soltas, uma superfície CONTÍNUA de rocha — cada beirada do chão vira uma faixa de parede, os
  // vértices são compartilhados entre as faixas e empurrados por um ruído 3D (paredes tortas, com saliências e
  // reentrâncias), e por cima o TETO baixo, irregular, com estalactites. A textura de pedra (rachaduras e manchas)
  // vem de um canvas; a cor de cada sala pinta os vértices
  const rockTex = rockTexture();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rockTex, bumpMap: rockTex, bumpScale: 2.2, vertexColors: true, roughness: 0.93 });
  const rockInst = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rockTex, bumpMap: rockTex, bumpScale: 2.2, roughness: 0.93 }); // as instâncias (cor por instância)
  {
    const ROWS = 14; // de 0,5 em 0,5 m: 7 m de parede (passa do teto, que esconde a sobra)
    const verts = new Map(); // chave (x, z, linha) → { x, y, z, nx, nz, zone }
    const quads = [];
    const vkey = (x, z, r) => `${Math.round(x * 100)}|${Math.round(z * 100)}|${r}`;
    const vert = (x, z, r, E) => {
      const k = vkey(x, z, r);
      let v = verts.get(k);
      if (!v) {
        const yb = Math.min(floorLocal(x - E.dx * 0.5, z - E.dz * 0.5), floorLocal(x - E.dx * 0.1, z - E.dz * 0.1)) - 0.3;
        v = { x, z, y: yb + r * 0.5, nx: 0, nz: 0, zone: E.zone, r, i: -1 };
        verts.set(k, v);
      }
      v.nx += E.dx;
      v.nz += E.dz;
      return v;
    };
    for (const E of edges) {
      // o segmento da beirada (perpendicular à normal), em 2 pedaços
      const tx = E.dz !== 0 ? 1 : 0;
      const tz = E.dx !== 0 ? 1 : 0;
      const pts = [-0.5, 0, 0.5].map((t) => [E.x + tx * t, E.z + tz * t]);
      for (let sgi = 0; sgi < 2; sgi++) {
        for (let r = 0; r < ROWS; r++) {
          const a = vert(pts[sgi][0], pts[sgi][1], r, E);
          const b = vert(pts[sgi + 1][0], pts[sgi + 1][1], r, E);
          const c = vert(pts[sgi + 1][0], pts[sgi + 1][1], r + 1, E);
          const d = vert(pts[sgi][0], pts[sgi][1], r + 1, E);
          quads.push([a, b, c, d, E]);
        }
      }
    }
    const pos = [];
    const cols = [];
    const uvs = [];
    const list = [...verts.values()];
    list.forEach((v, i) => {
      v.i = i;
      const L = Math.hypot(v.nx, v.nz) || 1;
      const nx = v.nx / L;
      const nz = v.nz / L;
      // para FORA (para dentro da rocha) quase sempre; para dentro da sala no máximo ~0,3 m. Em cima a parede curva
      // para dentro, como o começo de uma abóbada
      const h = v.r * 0.5;
      const n1 = fbm(v.x * 0.35, h * 0.35, v.z * 0.35);
      const n2 = fbm(v.x * 1.1 + 7, h * 1.1, v.z * 1.1 - 3);
      const out = 0.45 + n1 * 0.9 + n2 * 0.25 - Math.max(0, h - 3.2) * 0.35;
      const px = O.x + v.x + nx * out;
      const pz = O.z + v.z + nz * out;
      const py = v.y + n2 * 0.18;
      pos.push(px, py, pz);
      uvs.push((v.x * Math.abs(nz) + v.z * Math.abs(nx)) * 0.32 + n1 * 0.2, py * 0.32);
      col.setHex(ZONES[v.zone].rock).multiplyScalar(1.25 + n2 * 0.35 - (h < 0.6 ? 0.15 : 0));
      cols.push(col.r, col.g, col.b);
    });
    const idx = [];
    for (const [a, b, c, d, E] of quads) {
      // a face olha para dentro da sala (o contrário da normal da beirada)
      if (E.dx > 0 || E.dz < 0) idx.push(a.i, b.i, c.i, a.i, c.i, d.i);
      else idx.push(a.i, c.i, b.i, a.i, d.i, c.i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const wall = new THREE.Mesh(geo, rockMat);
    wall.name = 'minas_paredes';
    wall.receiveShadow = true;
    g.add(wall);
  }
  // O TETO: uma grade sobre o chão (e duas células além dele, para encontrar a parede), 5 m acima do chão de cada
  // ponto, descendo em bolsões pelo ruído; as ESTALACTITES penduradas nos pontos mais baixos
  {
    const near = (i, j, R) => { for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (zoneOf(i + a, j + b)) return zoneOf(i + a, j + b); return null; };
    const pos = [];
    const cols = [];
    const uvs = [];
    const idx = [];
    const id = new Map();
    const ceil = (x, z) => {
      const fl = floorLocal(x, z) + (x > STAIR.x0 - 3 && x < STAIR.x1 + 3 && z > STAIR.z0 - 1 && z < STAIR.z1 + 2 ? 0.6 : 0);
      const n = fbm(x * 0.22, 3.1, z * 0.22);
      const n2 = fbm(x * 0.9, 9.4, z * 0.9);
      return fl + 5.3 - Math.max(0, n) * 1.1 - n2 * 0.25;
    };
    const corner = (i, j) => {
      const k = j * (GW + 1) + i;
      if (id.has(k)) return id.get(k);
      const y = ceil(i, j);
      pos.push(O.x + i, y, O.z + j);
      uvs.push(i * 0.3, j * 0.3);
      const z = near(i, j, 2) || 'trilho';
      col.setHex(ZONES[z].rock).multiplyScalar(0.95 + fbm(i * 0.6, 1, j * 0.6) * 0.3);
      cols.push(col.r, col.g, col.b);
      id.set(k, pos.length / 3 - 1);
      return pos.length / 3 - 1;
    };
    for (let j = -2; j < GD + 2; j++) for (let i = -2; i < GW + 2; i++) {
      if (!near(i, j, 2)) continue;
      const a = corner(i, j), b = corner(i + 1, j), c = corner(i + 1, j + 1), d = corner(i, j + 1);
      idx.push(a, b, c, a, c, d); // olhando para baixo
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const roof = new THREE.Mesh(geo, rockMat);
    roof.name = 'minas_teto';
    g.add(roof);
    // estalactites (pontas para baixo), longe dos degraus
    const cone = new THREE.ConeGeometry(1, 1, 7);
    cone.rotateX(Math.PI);
    cone.translate(0, -0.5, 0);
    const spots = [];
    for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) {
      const z = zoneOf(i, j);
      if (!z || z === 'escada' || rnd(i * 13.7 + j * 3.1) > 0.07) continue;
      spots.push([i + rnd(i + j) , j + rnd(i * 2 + j), z]);
    }
    const im = new THREE.InstancedMesh(cone, rockInst, spots.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    spots.forEach(([x, z, zone], i) => {
      const r = 0.18 + rnd(x * 7 + z) * 0.3;
      const h = 0.5 + rnd(x + z * 5) * 1.3;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(x * z) * 6.28);
      m4.compose(new THREE.Vector3(O.x + x, ceil(x, z) + 0.15, O.z + z), q, new THREE.Vector3(r, h, r));
      im.setMatrixAt(i, m4);
      col.setHex(ZONES[zone].rock).multiplyScalar(1.1);
      im.setColorAt(i, col);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    g.add(im);
  }
  // o ENTULHO no pé da parede (pedras pequenas, não a parede)
  {
    const base = new THREE.IcosahedronGeometry(1, 1);
    const p = base.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const s2 = 0.8 + rnd(v * 3.7) * 0.4;
      p.setXYZ(v, p.getX(v) * s2, p.getY(v) * s2, p.getZ(v) * s2);
    }
    base.computeVertexNormals();
    const pick = edges.filter((E) => rnd(E.k * 0.71) < 0.3);
    const rocks = new THREE.InstancedMesh(base, rockInst, pick.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    pick.forEach((E, n) => {
      const r1 = rnd(E.k + 17);
      const r2 = rnd(E.k * 1.3 + 5);
      const sxz = 0.3 + r1 * 0.45;
      const y = Math.min(E.y, floorLocal(E.x + E.dx * 0.6, E.z + E.dz * 0.6));
      e.set(r1 * 3, r2 * 6.28, r2 * 2);
      q.setFromEuler(e);
      m4.compose(new THREE.Vector3(O.x + E.x + E.dx * 0.15, y + sxz * 0.3, O.z + E.z + E.dz * 0.15), q, new THREE.Vector3(sxz, sxz * (0.6 + r2 * 0.4), sxz));
      rocks.setMatrixAt(n, m4);
      col.setHex(ZONES[E.zone].rock).multiplyScalar(1.0 + r1 * 0.4);
      rocks.setColorAt(n, col);
    });
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.name = 'minas_entulho';
    rocks.frustumCulled = false;
    g.add(rocks);
  }

  // OS CANTOS E AS ESTALAGMITES: as salas são retângulos para andar, mas não podem PARECER caixas — pedras grandes
  // arredondam os cantos de cada sala grande e algumas estalagmites saem do chão (todas com colisão)
  {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.attributes.position;
    for (let v = 0; v < p.count; v++) { const s2 = 0.8 + rnd(v * 5.3) * 0.4; p.setXYZ(v, p.getX(v) * s2, p.getY(v) * s2, p.getZ(v) * s2); }
    geo.computeVertexNormals();
    const cone = new THREE.ConeGeometry(1, 1, 7);
    cone.translate(0, 0.5, 0);
    const mat = rockInst;
    const items = [];
    // longe do caminho do Minerador (os trechos entre os pontos, não só os pontos) e dos cristais grandes
    const segD = (px, pz, [ax, az], [bx, bz]) => { const vx = bx - ax, vz = bz - az; const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(px - ax - vx * t, pz - az - vz * t); };
    const free = (lx, lz, r) => ROUTE.every((pt, i) => i === 0 || segD(lx, lz, ROUTE[i - 1], pt) > r + 2.2)
      && Object.values(FLOOR_CRYSTALS).every((L) => L.every(([cx, cz, cs]) => Math.hypot(cx - lx, cz - lz) > r + cs + 1.2));
    ROOMS.forEach((R, ri) => {
      const w = R.x1 - R.x0;
      const d = R.z1 - R.z0;
      if (w < 12 || d < 12 || R.zone === 'escada') return;
      const y = floorLocal((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2);
      for (const [cx, cz, sx, sz] of [[R.x0, R.z0, 1, 1], [R.x1, R.z0, -1, 1], [R.x0, R.z1, 1, -1], [R.x1, R.z1, -1, -1]]) {
        const k = ri * 31 + cx * 3 + cz;
        const r = 1.8 + rnd(k) * 1.2;
        const lx = cx + sx * r * 0.55;
        const lz = cz + sz * r * 0.55;
        if (!free(lx, lz, r)) continue;
        // é canto de verdade? (os dois vizinhos de fora não são chão)
        if (roomAt(cx - sx * 0.5, cz + sz * 0.5) || roomAt(cx + sx * 0.5, cz - sz * 0.5)) continue;
        items.push({ kind: 'rock', lx, lz, y, r, h: r * 1.4, zone: R.zone, k });
      }
      // estalagmites espalhadas (uma a cada ~80 m²)
      const n = Math.floor((w * d) / 80);
      for (let i = 0; i < n; i++) {
        const k = ri * 97 + i * 13;
        const lx = R.x0 + 2 + rnd(k) * (w - 4);
        const lz = R.z0 + 2 + rnd(k + 1) * (d - 4);
        const r = 0.35 + rnd(k + 2) * 0.45;
        if (!free(lx, lz, r) || roomAt(lx, lz) !== R) continue;
        items.push({ kind: 'spike', lx, lz, y, r, h: 1.4 + rnd(k + 3) * 2.2, zone: R.zone, k });
      }
    });
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (const kind of ['rock', 'spike']) {
      const list = items.filter((it) => it.kind === kind);
      const im = new THREE.InstancedMesh(kind === 'rock' ? geo : cone, mat, list.length);
      list.forEach((it, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(it.k) * 6.28);
        m4.compose(new THREE.Vector3(O.x + it.lx, it.y + (kind === 'rock' ? it.h * 0.45 : -0.05), O.z + it.lz), q, new THREE.Vector3(it.r, it.h, it.r));
        im.setMatrixAt(i, m4);
        col.setHex(ZONES[it.zone].rock).multiplyScalar(0.85 + rnd(it.k + 9) * 0.35);
        im.setColorAt(i, col);
        arena.colliders.push({ x: O.x + it.lx, z: O.z + it.lz, r: it.r * (kind === 'rock' ? 0.9 : 1), h: it.h });
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false;
      g.add(im);
    }
  }

  // A LUZ: pouca no geral (é caverna); a do dia na boca, a de cada mina na cor dos cristais
  g.add(new THREE.AmbientLight(0x8a8076, 1.0));
  g.add(new THREE.HemisphereLight(0x9a9284, 0x2a2018, 0.9));
  const day = new THREE.PointLight(0xfff0d8, 14, 20, 1.4);
  day.position.set(O.x + 10, UP + 3.2, O.z - 0.5);
  g.add(day);
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ color: 0xdfe6e4, fog: false }));
  mouth.position.set(O.x + 10, UP + 2.4, O.z - 2.6);
  g.add(mouth);
  for (const [zone, list] of Object.entries(LIGHTS)) {
    for (const [lx, lz] of list) {
      const L = new THREE.PointLight(ZONES[zone].light, zone === 'pretos' ? 9 : 24, zone === 'pretos' ? 16 : 20, 1.4);
      L.position.set(O.x + lx, 2.6, O.z + lz);
      g.add(L);
      const base = L.intensity;
      const ph = lx * 0.7 + lz;
      flicker.push((t) => { L.intensity = base * (0.9 + 0.1 * Math.sin(t * 1.3 + ph) * Math.sin(t * 0.7 + ph * 2)); });
    }
  }

  // OS CRISTAIS: prisma de seis faces com ponta, numa malha instanciada por cor
  const crystalGeo = (() => {
    const body = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
    body.translate(0, 0.5, 0);
    const tip = new THREE.ConeGeometry(1, 0.7, 6);
    tip.translate(0, 1.35, 0);
    const m = mergeGeometries([body.toNonIndexed(), tip.toNonIndexed()]);
    m.computeVertexNormals();
    return m;
  })();
  const shards = { verde: [], vermelha: [], azul: [], pretos: [] };
  const cluster = (zone, lx, lz, y, size, lean, k) => {
    const n = 3 + Math.floor(rnd(k) * 4);
    for (let c = 0; c < n; c++) {
      const a = rnd(k + c * 3.1) * 6.28;
      const d = c === 0 ? 0 : 0.15 + rnd(k + c) * 0.45 * size;
      const h = (c === 0 ? 1.4 : 0.6 + rnd(k + c * 7) * 0.8) * size;
      const r = (c === 0 ? 0.3 : 0.14 + rnd(k + c * 5) * 0.14) * size;
      shards[zone].push({ x: O.x + lx + Math.cos(a) * d, y, z: O.z + lz + Math.sin(a) * d, h, r, rx: lean[0] + (rnd(k + c * 11) - 0.5) * 0.7, rz: lean[1] + (rnd(k + c * 13) - 0.5) * 0.7, ry: rnd(k + c * 17) * 6.28 });
    }
  };
  // nas paredes (inclinados para dentro da sala)
  edges.forEach((E) => {
    if (!shards[E.zone] || rnd(E.k * 0.37) > (E.zone === 'pretos' ? 0.22 : 0.38)) return;
    const size = 0.7 + rnd(E.k) * 0.6;
    cluster(E.zone, E.x + E.dx * 0.15, E.z + E.dz * 0.15, E.y - 0.05, size, [-E.dz * 0.55, E.dx * 0.55], E.k);
    const P = W(E.x, E.z);
    arena.crystals.push({ x: P.x, z: P.z, r: 0.35 * size, zone: E.zone });
  });
  // no meio (com colisão)
  for (const [zone, list] of Object.entries(FLOOR_CRYSTALS)) {
    list.forEach(([lx, lz, s], i) => {
      cluster(zone, lx, lz, 0, s * 1.5, [0, 0], i * 101 + lx * 13);
      const P = W(lx, lz);
      const r = 0.55 * s + 0.35;
      arena.colliders.push({ x: P.x, z: P.z, r, h: 3 });
      arena.crystals.push({ x: P.x, z: P.z, r, zone });
    });
  }
  {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (const [zone, list] of Object.entries(shards)) {
      if (!list.length) continue;
      const L = CRYSTAL_LOOK[zone];
      const mat = new THREE.MeshStandardMaterial({ color: L.color, emissive: L.emissive, emissiveIntensity: L.ei, roughness: L.roughness ?? 0.28, metalness: L.metalness ?? 0.05, flatShading: true });
      const im = new THREE.InstancedMesh(crystalGeo.clone(), mat, list.length);
      list.forEach((s, i) => {
        e.set(s.rx, s.ry, s.rz);
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.r, s.h, s.r));
        im.setMatrixAt(i, m4);
      });
      im.instanceMatrix.needsUpdate = true;
      im.name = `minas_cristais_${zone}`;
      im.frustumCulled = false;
      g.add(im);
      if (zone !== 'pretos') {
        const base = L.ei;
        flicker.push((t) => { mat.emissiveIntensity = base * (0.85 + 0.15 * Math.sin(t * 1.7 + base * 9)); });
      }
    }
    crystalGeo.dispose();
  }

  // OS TRILHOS das vagonetas: dormentes de madeira e dois trilhos de ferro
  {
    const wood = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.95 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x5b5650, roughness: 0.5, metalness: 0.7 });
    const sleepers = [];
    const bars = [];
    for (const line of RAILS) {
      for (let s = 0; s < line.length - 1; s++) {
        const [ax, az] = line[s];
        const [bx, bz] = line[s + 1];
        const len = Math.hypot(bx - ax, bz - az);
        const ry = Math.atan2(bx - ax, bz - az);
        for (let u = 0.35; u < len; u += 0.75) sleepers.push({ x: ax + ((bx - ax) * u) / len, z: az + ((bz - az) * u) / len, ry });
        for (const side of [-0.5, 0.5]) bars.push({ x: (ax + bx) / 2 + Math.cos(ry) * side, z: (az + bz) / 2 - Math.sin(ry) * side, ry, len: len + 0.1 });
      }
    }
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(1.45, 0.08, 0.24), wood, sleepers.length);
    sleepers.forEach((s, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.ry); m4.compose(new THREE.Vector3(O.x + s.x, 0.04, O.z + s.z), q, new THREE.Vector3(1, 1, 1)); sl.setMatrixAt(i, m4); });
    sl.frustumCulled = false;
    g.add(sl);
    for (const b of bars) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, b.len), iron);
      m.position.set(O.x + b.x, 0.12, O.z + b.z);
      m.rotation.y = b.ry;
      g.add(m);
    }
  }

  // OS ESCORAMENTOS de madeira nas passagens (local x, z, largura, ao longo de x?)
  {
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a3e26, roughness: 0.92 });
    const frames = [[19, 18.6, 6, false], [19, 33.8, 6, false], [45, 42.5, 10, false], [29, 65.5, 10, false], [57, 71, 10, true], [66, 63, 8, false], [66, 45, 8, false]];
    for (const [lx, lz, wdt, alongX] of frames) {
      const y = floorLocal(lx, lz + (alongX ? 0 : 0.6));
      const h = 3.3;
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.3), wood);
        p.position.set(O.x + lx + (alongX ? 0 : s * (wdt / 2 - 0.2)), y + h / 2, O.z + lz + (alongX ? s * (wdt / 2 - 0.2) : 0));
        p.userData.autoOcc = true; // na frente da câmera, fica transparente (CameraRig.updateOcclusion)
        arena.occluders.push(p);
        g.add(p);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 0.34 : wdt, 0.34, alongX ? wdt : 0.34), wood);
      top.position.set(O.x + lx, y + h, O.z + lz);
      top.userData.autoOcc = true;
      arena.occluders.push(top);
      g.add(top);
    }
  }

  // A ENTRADA: vagonetas (uma tombada), picaretas encostadas, capacetes num caixote, barris e um lampião
  {
    const wood = new THREE.MeshStandardMaterial({ color: 0x5d4128, roughness: 0.92 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.55, metalness: 0.65 });
    const ore = new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 1, flatShading: true });
    const cart = (lx, lz, ry, tipped, y = UP) => {
      const c = new THREE.Group();
      const tub = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 1.5), iron);
      tub.position.y = 0.6;
      c.add(tub);
      if (!tipped) {
        const rocks = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), ore);
        rocks.scale.set(1, 0.5, 1.4);
        rocks.position.y = 0.98;
        c.add(rocks);
      }
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.5, 0.5]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12), iron);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(sx, 0.2, sz);
        c.add(wh);
      }
      c.position.set(O.x + lx, y, O.z + lz);
      c.rotation.y = ry;
      if (tipped) { c.rotation.z = 1.35; c.position.y += 0.5; }
      g.add(c);
      arena.colliders.push({ x: O.x + lx, z: O.z + lz, r: 0.95, h: 1.4 });
    };
    cart(3.5, 6.5, 0.3, false);
    cart(16.5, 3.2, -0.6, true);
    cart(27, 40.6, Math.PI / 2, false, 0); // embaixo, ao lado do trilho (fora do caminho)
    // picaretas encostadas na parede oeste
    for (let k = 0; k < 4; k++) {
      const p = new THREE.Group();
      const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.1, 6), wood);
      cabo.position.y = 0.55;
      p.add(cabo);
      const ferro = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.07), iron);
      ferro.position.y = 1.08;
      p.add(ferro);
      p.position.set(O.x + 0.55, UP, O.z + 2 + k * 0.55);
      p.rotation.z = -0.28;
      p.rotation.y = rnd(k) * 0.6;
      g.add(p);
    }
    // o caixote com os capacetes (amarelos, cada um com a pedrinha vermelha na frente)
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.9), wood);
    crate.position.set(O.x + 3.2, UP + 0.375, O.z + 1.4);
    g.add(crate);
    arena.colliders.push({ x: O.x + 3.2, z: O.z + 1.4, r: 0.75, h: 0.8 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0xc8a032, roughness: 0.55 });
    const gem = new THREE.MeshStandardMaterial({ color: 0xa00806, emissive: 0xd00804, emissiveIntensity: 0.8 });
    for (let k = 0; k < 3; k++) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), helmetMat);
      h.position.set(O.x + 2.85 + k * 0.33, UP + 0.75, O.z + 1.4 + (k % 2 ? 0.15 : -0.12));
      g.add(h);
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), gem);
      s.position.set(h.position.x, h.position.y + 0.1, h.position.z + 0.19);
      g.add(s);
    }
    // barris
    for (const [lx, lz] of [[18.4, 8.2], [19.3, 8.6]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.95, 12), wood);
      b.position.set(O.x + lx, UP + 0.475, O.z + lz);
      g.add(b);
      arena.colliders.push({ x: O.x + lx, z: O.z + lz, r: 0.45, h: 1 });
    }
    // o lampião no escoramento do alto da escada (a última luz quente antes da névoa)
    const lamp = new THREE.PointLight(0xffb060, 4, 9, 1.6);
    lamp.position.set(O.x + 19, UP + 2.9, O.z + 18.2);
    g.add(lamp);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd08a }));
    glass.position.copy(lamp.position);
    g.add(glass);
    flicker.push((t) => { lamp.intensity = 4 * (0.86 + 0.14 * Math.sin(t * 9.1) * Math.sin(t * 5.3)); });
  }

  // A PORTA: concreto liso no lugar da rocha, a porta de metal riscada e o painel com a entrada do cartão embaixo,
  // à ESQUERDA de quem olha para ela (ao norte)
  {
    const conc = new THREE.MeshStandardMaterial({ color: 0x55534f, roughness: 0.85 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x6b6e70, roughness: 0.42, metalness: 0.75 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x232323, roughness: 0.6, metalness: 0.4 });
    const X = O.x + DOOR.x;
    const Z = O.z + DOOR.z;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 7.6), conc);
    wall.position.set(X + 0.4, 2.5, Z);
    g.add(wall);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 3.6), dark);
    frame.position.set(X - 0.05, 1.9, Z);
    g.add(frame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 3.0), steel);
    door.position.set(X - 0.22, 1.7, Z);
    g.add(door);
    // os arranhões (riscos escuros na diagonal)
    for (let k = 0; k < 9; k++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.5 + rnd(k) * 0.9), dark);
      s.position.set(X - 0.32, 0.7 + rnd(k * 3) * 2.2, Z + (rnd(k * 5) - 0.5) * 2.2);
      s.rotation.x = 0.6 + (rnd(k * 7) - 0.5) * 0.5;
      g.add(s);
    }
    // as travas
    for (const dz of [-1.1, 1.1]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10), dark);
      t.rotation.z = Math.PI / 2;
      t.position.set(X - 0.34, 1.7, Z + dz);
      g.add(t);
    }
    // o painel
    const pz = Z - 2.25;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.6), dark);
    box.position.set(X - 0.08, 1.35, pz);
    g.add(box);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshBasicMaterial({ color: 0x0c2414 }));
    screen.rotation.y = -Math.PI / 2;
    screen.position.set(X - 0.16, 1.48, pz);
    g.add(screen);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.3), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    slot.position.set(X - 0.16, 1.08, pz);
    g.add(slot);
    const light = new THREE.PointLight(0x5aff8a, 0, 4, 1.5);
    light.position.set(X - 0.6, 1.5, pz);
    g.add(light);
    arena.panel = { screen, light, lit: false };
    // uma luz fria em cima da porta (a única luz "feita por gente" lá embaixo)
    const bulb = new THREE.PointLight(0xd8e4ff, 3.5, 9, 1.6);
    bulb.position.set(X - 0.6, 3.9, Z);
    g.add(bulb);
  }

  // A PAREDE RETA DOS CRISTAIS PRETOS: lisa demais, como se alguém a tivesse feito à mão (do outro lado fica a caverna
  // do centro do Labirinto)
  {
    const R = ROOMS.find((r) => r.zone === 'pretos');
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8, R.z1 - R.z0 + 1.5), new THREE.MeshStandardMaterial({ color: 0x1b1a20, roughness: 0.32, metalness: 0.25 }));
    slab.position.set(O.x + R.x1 + 0.45, 4, O.z + (R.z0 + R.z1) / 2);
    g.add(slab);
  }
}

// RUÍDO 3D (valor, suave) e fbm de 3 oitavas, em −1..1
const hash3 = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return (h - Math.floor(h)) * 2 - 1; };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
function fbm(x, y, z) { return vnoise(x, y, z) * 0.57 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.29 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.14; }

// a TEXTURA DE PEDRA: manchas claras e escuras, veios e rachaduras finas (cinza: a cor vem da sala)
function rockTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    // ruído periódico (a textura repete sem emenda)
    const a = (i / S) * Math.PI * 2, b = (j / S) * Math.PI * 2;
    const n = fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + Math.cos(b) * 2, Math.sin(b) * 2);
    const m = fbm(Math.cos(a) * 6, Math.sin(a) * 6 + Math.cos(b) * 6, Math.sin(b) * 6 + 3);
    const g = 150 + n * 70 + m * 35;
    const k = (j * S + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.max(40, Math.min(235, g));
    img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // rachaduras
  x.strokeStyle = 'rgba(20,18,16,0.55)';
  x.lineWidth = 1.4;
  for (let n = 0; n < 14; n++) {
    let px = rnd(n * 3.3) * S, py = rnd(n * 7.7) * S;
    x.beginPath();
    x.moveTo(px, py);
    for (let s2 = 0; s2 < 7; s2++) { px += (rnd(n * 11 + s2) - 0.5) * 50; py += (rnd(n * 13 + s2 * 3) - 0.5) * 50; x.lineTo(px, py); }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// o Símbolo Espiral em LED verde (o painel da Porta aceso)
function spiralTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#04140a';
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#6dff9a';
  x.lineWidth = 5;
  x.shadowColor = '#6dff9a';
  x.shadowBlur = 8;
  x.beginPath();
  for (let a = 0; a < Math.PI * 7; a += 0.08) {
    const r = 4 + a * 2.6;
    const px = 64 + Math.cos(a) * r;
    const py = 64 + Math.sin(a) * r;
    if (a === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.stroke();
  return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------- o andamento (o Minerador guia, as salas, a Porta)
export class MinasAct {
  constructor(d) {
    this.d = d;
    this.w = d.world;
    this.t = 0;
    this.A = d.world.arena;
    this.zone = null;
    this.seen = new Set();
    this.doorSeen = false;
    this.ended = false;
    this.talked = new Set();
    this.packs = {}; // mina → os mobs dela
    this.pending = null;
    this.warned = new Set();
    this.departing = false; // (o Dungeon trata a vila e as Minas igual: quem parte não mostra placas)
    this.group = new THREE.Group();
    this.w.scene.add(this.group);
    this.vignette = document.createElement('div');
    this.vignette.className = 'minas-suspense-vignette';
    Object.assign(this.vignette.style, { position: 'fixed', inset: '0', zIndex: '4', pointerEvents: 'none', opacity: '0.22', background: 'radial-gradient(ellipse at center, transparent 48%, rgba(9,7,14,.22) 78%, rgba(5,4,9,.6) 100%)', transition: 'opacity 1.5s ease' });
    document.getElementById('hud')?.appendChild(this.vignette);
    this.fogCol = new THREE.Color(ZONES.boca.fog);
    this.fogDens = ZONES.boca.dens;
    // o MINERADOR, que vai na frente
    const S = W(ROUTE[0][0], ROUTE[0][1]);
    this.guide = { pos: new THREE.Vector3(S.x, UP, S.z), wi: 0, yaw: 0, moving: false, rig: null, anim: null };
    this.buildGuide();
    this.guideT = { id: 'minerador', name: 'o Minerador', pos: this.guide.pos, host: this };
    this.roomRuns = {};
    // a sanidade máxima que os cristais verdes já levaram nesta tentativa (volta no "continuar")
    const lost = (d.run && d.run.minasSanLost) || [];
    d.players.forEach((p, i) => { p.minasBaseSan = p.maxEnergy; if (lost[i]) { p.maxEnergy = Math.max(p.maxEnergy * CRYSTAL_FX.green.floor, p.maxEnergy * (1 - lost[i])); p.energy = Math.min(p.energy, p.maxEnergy); } });
    // a Porta (o ponto de examinar)
    const Dp = this.A.door || { ...W(DOOR.x - 1.4, DOOR.z), y: 0 };
    this.door = { id: 'porta', name: 'a Porta', pos: new THREE.Vector3(Dp.x, 0, Dp.z), isTalker: true, host: this, reach: 2.6 };
    this.door.mark = markSprite();
    this.door.glow = doorGlow();
    this.door.glow.rotation.x = -Math.PI / 2;
    this.group.add(this.door.mark, this.door.glow);
  }

  buildGuide() {
    const G = this.guide;
    try {
      if (isModelLoaded('minerador')) {
        G.rig = buildModel('minerador');
        G.anim = new Animator(G.rig);
        G.anim.play('idle', { blend: 0 });
      }
    } catch (e) {
      console.warn('Minas: o modelo do Minerador', e);
      G.rig = null;
    }
    if (!G.rig) G.rig = { root: buildMinerPlaceholder(), placeholder: true };
    G.rig.root.position.copy(G.pos);
    this.group.add(G.rig.root);
    // a LUZ DO CAPACETE (D17: "a luz é o cristal vermelho no capacete do Minerador"): anda com ele
    // (um pouco à frente e acima do capacete: dentro da cabeça a luz estourava o rosto dele em branco)
    this.helmet = new THREE.PointLight(0xff6a48, 16, 14, 1.4);
    this.helmet.position.set(0, 2.9, 1.1);
    G.rig.root.add(this.helmet);
  }

  setupTasks(T) {
    this.tasks = T;
    if (!T) return;
    // a lista recomeça na caverna: o que ficou por fazer na Fazenda e na vila (a Jennifer, os pratos) sai
    T.tasks = T.tasks.filter((q) => q.done && q.kind !== 'main' && q.kind !== 'past');
    T.setMain('sb_minas_porta', 'Siga o Minerador pela caverna até a Porta');
  }

  // a Porta só enquanto não foi vista; o Minerador conversa sozinho, nas paradas (TALKS)
  talkers() { return !this.doorSeen && !this.ended ? [this.door] : []; }
  verb() { return 'Examinar a Porta'; }
  action(n) { return n === this.door ? () => this.examineDoor() : null; }
  talkScene(n) { return n === this.guideT && this.pending ? `santo_berco_minas_${this.pending}` : null; }

  // a conversa da parada: o Dungeon abre a cena (talkTo); sem cena (no coop em rede), segue sem parar
  startTalk(id) {
    this.pending = id;
    if (!this.d.net) this.d.talkTo(this.guideT);
    if (!this.d.dialogue && !this.d.sceneQ) { this.talked.add(id); this.pending = null; }
  }

  onTalked(id, n) {
    if (n !== this.guideT || !this.pending) return;
    const done = this.pending;
    this.talked.add(done);
    this.pending = null;
    if (PACKS[done]) this.spawnPack(done);
    // O FIM DESTA FATIA: a explicação dos cristais pretos (a traição do Minerador, D19, entra aqui depois)
    if (done === 'pretos' && !this.ended) {
      this.ended = true;
      this.departing = true;
      this.startMineradorBoss();
    }
  }

  // os mobs da mina saem do chão e das sombras
  spawnPack(zone) {
    const P = PACKS[zone];
    const run = this.roomRuns[zone] || (this.roomRuns[zone] = { wave: 0, nextAt: 0, complete: false });
    const wave = P.waves[run.wave];
    if (!wave) { run.complete = true; return; }
    run.wave++;
    this.packs[zone] = wave.foes.map(([type, lx, lz]) => {
      const p = W(lx, lz);
      return this.d.spawnFoe(type, new THREE.Vector3(p.x, minasFloor(p.x, p.z), p.z));
    });
    this.d.hud.callout(wave.name, '#ff6a3a');
    this.d.waveObjective();
  }

  updateRoomWaves() {
    for (const [zone, run] of Object.entries(this.roomRuns)) {
      if (run.complete || this.fighting(zone)) continue;
      if (!run.nextAt) { run.nextAt = this.t + 2.4; continue; }
      if (this.t < run.nextAt) continue;
      run.nextAt = 0;
      if (run.wave < PACKS[zone].waves.length) this.spawnPack(zone);
      else { run.complete = true; this.d.waveObjective(); }
    }
  }

  startMineradorBoss() {
    const p = this.d.player?.pos || this.guide.pos;
    const boss = this.d.spawnFoe('mineradorProvisorio', new THREE.Vector3(p.x + 4, p.y, p.z + 3), { hpMul: 0.7 });
    boss.name = 'MINERADOR (EXEMPLO)';
    // O Succ fica como base de IA/ataques; sua malha é trocada pelo boneco do Minerador até o modelo de combate existir.
    boss.model.root.traverse((o) => { if (o.isMesh || o.isLight) o.visible = false; });
    const standIn = buildMinerPlaceholder();
    standIn.position.y = 0;
    boss.model.root.add(standIn);
    const destroyed = boss.onDestroyed;
    boss.onDestroyed = () => { destroyed(); this.d.world.after(1.5, () => this.d.finishMinas && this.d.finishMinas()); };
    this.d.hud.callout('O MINERADOR SE VOLTA CONTRA VOCÊ · EXEMPLO', '#b48aff');
    if (this.tasks) this.tasks.setMain('sb_minas_boss', 'Derrote o Minerador');
    this.d.waveObjective();
  }

  // a mina ainda tem mob vivo?
  fighting(zone = null) {
    const list = zone ? [this.packs[zone] || []] : Object.values(this.packs);
    return list.some((L) => L.some((z) => z.alive));
  }

  // o plano da conversa: por cima do ombro de quem joga, olhando o Minerador (sem entrar na rocha)
  talkShot(p, n) {
    const px = p ? p.pos.x : n.pos.x;
    const pz = p ? p.pos.z : n.pos.z + 2;
    const base = Math.atan2(px - n.pos.x, pz - n.pos.z);
    const probe = new THREE.Vector3();
    let pos = null;
    for (const da of [0.4, -0.4, 0.9, -0.9, 1.4, -1.4]) {
      for (const dist of [2.4, 1.7]) {
        const x = px + Math.sin(base + da) * dist;
        const z = pz + Math.cos(base + da) * dist;
        probe.set(x, minasFloor(x, z) + 1.8, z);
        if (this.A.blocksPoint && this.A.blocksPoint(probe, 0.5)) continue;
        pos = probe.clone();
        break;
      }
      if (pos) break;
    }
    if (!pos) pos = new THREE.Vector3(px, minasFloor(px, pz) + 2.6, pz);
    return { pos, look: new THREE.Vector3(n.pos.x, n.pos.y + 1.5, n.pos.z), fov: 46 };
  }

  // O CARTÃO PRETO na Porta: o painel acende o Símbolo Espiral, mas falta a combinação (o enigma é a D20); o
  // Minerador chama para ver os cristais pretos antes (cânone, ep. 13)
  examineDoor() {
    if (this.doorSeen) return;
    this.doorSeen = true;
    if (this.A.lightPanel) this.A.lightPanel();
    this.d.hud.callout('O CARTÃO ACENDE O SÍMBOLO ESPIRAL', '#6dff9a');
    this.say('Falta a combinação. Minerador: antes de abrir isso, venham ver uma coisa. Os cristais pretos ficam logo ali.', 9);
    if (this.tasks) { this.tasks.complete('sb_minas_porta'); this.tasks.setMain('sb_minas_pretos', 'Siga o Minerador até os cristais pretos'); }
    this.d.waveObjective();
  }

  objectiveText() {
    if (this.fighting() || Object.values(this.roomRuns).some((run) => !run.complete)) return 'Derrote as criaturas da mina';
    return this.doorSeen ? 'Siga o Minerador até os cristais pretos' : 'Siga o Minerador pela caverna até a Porta';
  }

  // a seta amarela: o Minerador (ou a Porta, quando ele está esperando nela)
  target() {
    if (!this.doorSeen && this.guide.wi >= DOOR_STOP) return this.door.pos;
    return this.guide.pos;
  }

  say(text, t = 7) {
    if (!this.d.pveHud) return;
    this.d.pveHud.hint(text);
    this.d.hintT = t;
  }

  nearestPlayer(from) {
    let best = null;
    let bd = Infinity;
    for (const p of this.d.players) {
      if (p.state === 'ko') continue;
      const dd = Math.hypot(p.pos.x - from.x, p.pos.z - from.z);
      if (dd < bd) { bd = dd; best = p; }
    }
    return { p: best, d: bd };
  }

  updateGuide(dt) {
    const G = this.guide;
    const near = this.nearestPlayer(G.pos);
    const last = this.doorSeen ? ROUTE.length - 1 : DOOR_STOP;
    const goal = W(ROUTE[G.wi][0], ROUTE[G.wi][1]);
    let dx = goal.x - G.pos.x;
    let dz = goal.z - G.pos.z;
    let dist = Math.hypot(dx, dz);
    // chegou numa PARADA: espera o grupo e conversa antes de seguir
    const stop = TALKS[G.wi];
    const waiting = dist < 0.25 && stop && (!this.talked.has(stop) || !this.roomRuns[stop]?.complete);
    if (waiting && !this.talked.has(stop) && near.d < 4.5 && !this.pending && !this.d.dialogue && !this.d.sceneQ && !this.d.partSwap) this.startTalk(stop);
    // chegou no ponto: segue para o próximo só com o grupo perto
    if (dist < 0.25 && !waiting && G.wi < last && near.d < MINAS.lead) {
      G.wi++;
      const nx = W(ROUTE[G.wi][0], ROUTE[G.wi][1]);
      dx = nx.x - G.pos.x;
      dz = nx.z - G.pos.z;
      dist = Math.hypot(dx, dz);
    }
    const moving = dist > 0.25;
    if (moving) this.waitT = 0;
    else if (near.d > MINAS.lead && !this.fighting() && !this.pending && !this.d.dialogue && !this.d.sceneQ) {
      this.waitT = (this.waitT || 0) + dt;
      if (this.waitT > 12) { this.waitT = 0; this.say(['Vai ficar por aí mesmo?', 'Temos que ir.', 'Vamos, não dá para ficar parado.'][Math.floor(Math.random() * 3)], 3); }
    } else this.waitT = 0;
    if (moving) {
      const step = Math.min(dist, MINAS.speed * dt);
      G.pos.x += (dx / dist) * step;
      G.pos.z += (dz / dist) * step;
      G.yaw = turn(G.yaw, Math.atan2(dx, dz), dt * 8);
    } else if (near.p) {
      G.yaw = turn(G.yaw, Math.atan2(near.p.pos.x - G.pos.x, near.p.pos.z - G.pos.z), dt * 5);
    }
    G.pos.y = minasFloor(G.pos.x, G.pos.z);
    if (moving !== G.moving && G.anim) G.anim.play(moving ? 'walk' : 'idle', { blend: 0.2 });
    G.moving = moving;
    if (G.anim) { G.anim.speed = moving ? 1 : 0; G.anim.update(dt); }
    G.rig.root.position.copy(G.pos);
    G.rig.root.rotation.y = G.yaw;
  }

  // a sala de quem joga: o nome na tela (uma vez), a fala do Minerador e a névoa daquela sala
  updateZone(dt) {
    const p = this.d.player;
    if (!p) return;
    const z = minasZoneAt(p.pos.x, p.pos.z) || this.zone;
    if (z && z !== this.zone) {
      this.zone = z;
      const Z = ZONES[z];
      if (!this.seen.has(z)) {
        this.seen.add(z);
        if (Z.name) this.d.hud.callout(Z.name, Z.light ? `#${Z.light.toString(16).padStart(6, '0')}` : '#ffd84a');
        if (Z.say && !Object.values(TALKS).includes(z)) this.say(Z.say, 8); // nas minas quem explica é a conversa da parada
      }
      if (z === 'pretos' && !this.doorSeen) this.say('Minerador: a Porta primeiro. Ela fica no fim do túnel, para trás.', 6);
    }
    // a névoa vai trocando de cor e de densidade devagar
    const Z = ZONES[this.zone || 'boca'];
    const k = 1 - Math.exp(-dt * 1.6);
    this.fogCol.lerp(new THREE.Color(Z.fog), k);
    this.fogDens += (Z.dens - this.fogDens) * k;
    const sc = this.w.scene;
    if (sc.fog && sc.fog.isFogExp2) { sc.fog.color.copy(this.fogCol); sc.fog.density = this.fogDens; }
    if (sc.background && sc.background.isColor) sc.background.copy(this.fogCol);
  }

  update(dt) {
    this.t += dt;
    this.updateGuide(dt);
    this.updateRoomWaves();
    this.updateMineradorAssist(dt);
    this.updateZone(dt);
    const D = this.door;
    const on = !this.doorSeen && !this.d.dialogue;
    D.mark.visible = on && this.guide.wi >= DOOR_STOP - 1;
    D.glow.visible = on;
    if (on) {
      const k = 0.5 + 0.5 * Math.sin(this.t * 2.6);
      D.glow.position.set(D.pos.x, 0.05, D.pos.z);
      D.glow.material.color.setHex(0x6dff9a);
      D.glow.material.opacity = 0.7 + 0.25 * k;
      D.mark.material.color.setHex(0xffd84a);
      D.mark.position.set(D.pos.x, 2.9 + Math.sin(this.t * 3) * 0.08, D.pos.z);
    }
    if (!this.d.dialogue) this.updateCrystals(dt);
    const fight = this.fighting();
    if (fight !== this.wasFighting) {
      if (this.wasFighting && !fight && Object.values(this.roomRuns).every((run) => run.complete)) { this.d.hud.callout('A MINA ESTÁ LIMPA', '#7dffb0'); this.say('Minerador: por aqui. Fiquem perto.', 4); }
      this.wasFighting = fight;
      this.d.waveObjective();
    }
  }

  updateMineradorAssist(dt) {
    if (!this.fighting() || this.d.dialogue || this.d.partSwap) return;
    this.assistT = (this.assistT || 0) + dt;
    if (this.assistT < 4.5) return;
    this.assistT = 0;
    const enemies = this.d.copias.filter((foe) => foe.alive && foe.state !== 'die' && foe.state !== 'leave');
    if (!enemies.length) return;
    enemies.sort((a, b) => Math.hypot(a.pos.x - this.guide.pos.x, a.pos.z - this.guide.pos.z) - Math.hypot(b.pos.x - this.guide.pos.x, b.pos.z - this.guide.pos.z));
    const foe = enemies[0];
    if (Math.hypot(foe.pos.x - this.guide.pos.x, foe.pos.z - this.guide.pos.z) > 13) return;
    foe.hitBy(this.guideT, 7, { kind: 'assist', element: 'fisico', knockback: 0.3 });
    this.w.fx.burst(foe.chestPos(), { count: 5, color: 0xff6844, speed: 1.3, life: 0.3, size: 0.16 });
  }

  // OS CRISTAIS em quem chega perto demais (o mais próximo de cada cor manda)
  updateCrystals(dt) {
    const X = CRYSTAL_FX;
    const G = this.guide;
    const food = new Set((this.d.run && this.d.run.santoBercoFood) || []);
    this.d.players.forEach((p, idx) => {
      if (p.state === 'ko') return;
      const near = {};
      for (const c of this.A.crystals) {
        const dd = Math.hypot(p.pos.x - c.x, p.pos.z - c.z) - c.r;
        if (dd < (c.zone === 'azul' ? 9 : X.reach) && (!near[c.zone] || dd < near[c.zone].dd)) near[c.zone] = { c, dd };
      }
      // VERDE: cura quem está ferido e leva um pouco da sanidade máxima
      if (near.verde && p.health < p.maxHealth && this.t >= (p.minasGreenAt || 0)) {
        p.minasGreenAt = this.t + X.green.every;
        const base = p.minasBaseSan || p.maxEnergy;
        p.heal(p.maxHealth * X.green.heal);
        p.maxEnergy = Math.max(base * X.green.floor, p.maxEnergy - base * X.green.sanity);
        p.energy = Math.min(p.energy, p.maxEnergy);
        p.notify('CURADO · −SANIDADE MÁXIMA');
        if (this.d.run) { const L = this.d.run.minasSanLost || (this.d.run.minasSanLost = []); L[idx] = 1 - p.maxEnergy / base; }
        this.warn('verde', 'O cristal verde fecha as feridas, mas leva um pouco da sua sanidade máxima.');
      }
      // VERMELHO: queima (a "água na água" da Taverna protege)
      if (near.vermelha) {
        let b = p.findBuff('minasBurn');
        if (!b) {
          b = { type: 'minasBurn', name: 'QUEIMANDO', time: X.red.time, duration: X.red.time, acc: 0 };
          b.onTick = (t) => {
            if (p.state === 'ko') return;
            b.acc += p.maxHealth * X.red.dps * (food.has('water') ? X.red.water : 1) * t;
            if (b.acc >= 1) { const n = Math.floor(b.acc); b.acc -= n; p.takeDamage(n); if (Math.random() < 0.4) this.w.fx.burst(p.chestPos(), { count: 3, color: 0xff6a2a, speed: 1, up: 2.2, life: 0.35, size: 0.22 }); }
          };
          p.addBuff(b);
          this.warn('vermelha', food.has('water') ? 'Os cristais vermelhos queimam, mas a água da Taverna segura o pior.' : 'Os cristais vermelhos queimam quem encosta.');
        }
        b.time = X.red.time;
      }
      // AZUL: o frio sobe perto deles e desce longe; a luz do capacete aquece. Cheio, CONGELA um instante
      const warm = Math.hypot(p.pos.x - G.pos.x, p.pos.z - G.pos.z) < X.blue.warm;
      if (near.azul && !warm && this.t >= (p.minasBlueHitAt || 0)) {
        p.minasBlueHitAt = this.t + X.blue.every;
        p.takeDamage(Math.max(1, Math.round(p.maxHealth * X.blue.damage)));
        this.w.fx.burst(p.chestPos(), { count: 8, color: 0x9bdcff, speed: 1.5, life: 0.45, size: 0.2 });
      }
      p.minasCold = Math.max(0, Math.min(1, (p.minasCold || 0) + (near.azul && !warm ? X.blue.rise : -X.blue.fall * (warm ? 3 : 1)) * dt));
      let cold = p.findBuff('minasCold');
      if (p.minasCold > 0.02) {
        if (!cold) { cold = { type: 'minasCold', name: 'FRIO', time: 0.3, duration: 0.3 }; p.addBuff(cold); }
        cold.time = 0.3;
        cold.speedMult = 1 - X.blue.slow * p.minasCold;
        if (p.minasCold >= 1 && !p.findBuff('minasFrozen')) {
          p.addBuff({ type: 'minasFrozen', name: 'CONGELADO', time: X.blue.freeze, duration: X.blue.freeze, speedMult: 0.03 });
          p.minasCold = 0.45;
          p.notify('CONGELADO');
          this.w.fx.burst(p.chestPos(), { count: 16, color: 0xbfe6ff, speed: 2.5, life: 0.6, size: 0.25 });
        }
        if (near.azul && Math.random() < dt * 6) this.w.fx.burst(p.chestPos(), { count: 2, color: 0xbfe6ff, speed: 0.6, up: 0.8, life: 0.5, size: 0.16 });
        this.warn('azul', 'O frio dos cristais azuis deixa lento e acaba congelando. Perto da luz do capacete ele passa.');
      }
      // PRETO: a sensação de ser CONSUMIDO — a sanidade e a vida escorrem e o cristal puxa para si
      if (near.preto || near.pretos) {
        const c = (near.pretos || near.preto).c;
        p.addEnergy(-p.maxEnergy * X.black.sanity * dt);
        p.takeDamage(Math.max(0, p.maxHealth * X.black.hp * dt));
        const dx = c.x - p.pos.x, dz = c.z - p.pos.z, L = Math.hypot(dx, dz) || 1;
        if (L > c.r + 0.45) { p.pos.x += (dx / L) * X.black.pull * dt; p.pos.z += (dz / L) * X.black.pull * dt; }
        if (Math.random() < dt * 8) this.w.fx.burst(p.chestPos(), { count: 3, color: 0x2a1840, speed: 1.4, up: -0.5, life: 0.6, size: 0.3 });
        if (!p.minasConsumed) p.notify('O CRISTAL TE CONSOME');
        p.minasConsumed = true;
        this.warn('pretos', 'O cristal preto consome quem chega perto: afaste-se antes que ele puxe você.');
      } else p.minasConsumed = false;
    });
  }

  // a 1ª vez de cada cor: uma linha dizendo o que aconteceu
  warn(zone, text) {
    if (this.warned.has(zone)) return;
    this.warned.add(zone);
    this.say(text, 6);
  }

  hideMarks() { this.door.mark.visible = false; }

  dispose() {
    const G = this.guide;
    if (G.rig && !G.rig.placeholder) { try { disposeClonedRig(G.rig.root); } catch { /* já liberado */ } }
    this.door.mark.material.map.dispose();
    this.door.mark.material.dispose();
    this.door.glow.geometry.dispose();
    this.door.glow.material.dispose();
    this.w.scene.remove(this.group);
    this.vignette?.remove();
  }
}

function turn(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, k);
}
