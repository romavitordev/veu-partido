// OS INTERIORES DA VILA de Santo Berço (dono, 2026-12-13: "Ferreiro tem que ficar dentro da ferraria … pode ser outro
// mapa onde o player é teleportado ao clicar em Entrar na Ferraria" e "minerador fica dentro da taverna onde você
// poderá pegar as melhorias"). Cenários pequenos feitos aqui mesmo (caixas do three.js, sem .glb):
//  - a FERRARIA: sala de pedra, teto de vigas, a FORJA acesa no fundo (a luz pisca), a bigorna no toco, o barril de
//    têmpera, a parede de ferramentas e o cavalete de armas;
//  - a TAVERNA: salão de madeira, o BALCÃO com os três pratos da D16 (manteiga, água, sanduíche), mesas e bancos, a
//    lareira, barris e lampiões; o Minerador espera numa mesa do canto.
// Cada um fica longe do mapa da vila (origin): o gado, a Fazendeira e os marcadores lá de fora não aparecem aqui.
// O Dungeon troca world.arena pelo interior e volta para o da vila ao sair (Dungeon.enterPlace/leavePlace).
import * as THREE from 'three';
import { blocksPointGeneric } from '../combat/positioning.js';

// as salas, em coordenadas do mundo; a porta fica sempre na parede sul (z+), quem entra olha para dentro (−z)
const room = (ox, oz, w, d, h) => ({
  origin: { x: ox, z: oz }, w, d, h,
  entry: { x: ox, z: oz + d / 2 - 3.4, yaw: Math.PI }, // 3,4 m para dentro: a câmera cabe atrás, entre o jogador e a porta
  door: { x: ox, z: oz + d / 2 - 0.7 },
});
export const INTERIORS = {
  ferraria: { ...room(0, 400, 12, 9, 4.4), name: 'A FERRARIA', color: '#ffb070' },
  taverna: { ...room(60, 400, 14, 10, 4.2), name: 'A TAVERNA', color: '#ffd08a' },
};
const F = INTERIORS.ferraria;
const TV = INTERIORS.taverna;
// quem fica onde (mundo)
F.spots = {
  ferreiro: { x: F.origin.x + 1.6, z: F.origin.z - 1.2 }, // entre a bigorna e a forja
  forja: { x: F.origin.x - 2.4, z: F.origin.z - F.d / 2 + 2.6 }, // diante do braseiro, ao lado do fole (a tarefa da forja, pve/vila.js)
};
TV.spots = {
  minerador: { x: TV.origin.x + 4.2, z: TV.origin.z - 1.6 }, // na mesa do canto leste, perto da lareira apagada
  taverneiro: { x: TV.origin.x - 0.4, z: TV.origin.z - 3.95 }, // atrás do balcão, entre o balcão e a prateleira
  // os pratos no balcão (fundo): de frente para quem chega
  butter: { x: TV.origin.x - 2.2, z: TV.origin.z - 3.2 },
  water: { x: TV.origin.x - 0.4, z: TV.origin.z - 3.2 },
  sandwich: { x: TV.origin.x + 1.4, z: TV.origin.z - 3.2 },
};

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });

export function createInterior(id) {
  const R = INTERIORS[id];
  const O = R.origin;
  const HW = R.w / 2;
  const HD = R.d / 2;
  const occluders = [];
  const boxes = [];
  const flicker = [];
  let time = 0;
  // colisão local (relativa à origem da sala)
  const solid = (x, z, hw, hd, h = 3) => boxes.push({ minX: O.x + x - hw, maxX: O.x + x + hw, minZ: O.z + z - hd, maxZ: O.z + z + hd, h });

  const arena = {
    id: `${id}_interior`,
    name: R.name,
    radius: Math.max(HW, HD),
    bounds: { rects: [{ minX: O.x - HW + 0.45, maxX: O.x + HW - 0.45, minZ: O.z - HD + 0.45, maxZ: O.z + HD - 0.45 }] },
    colliders: [],
    boxes,
    occluders,
    solids: [],
    spawns: [R.entry, R.entry],
    terrain: null,
    movement: null,
    throwables: null,
    fireZones: [],
    dressing: null,

    build(scene) {
      const g = new THREE.Group();
      g.name = arena.id;
      g.position.set(O.x, 0, O.z);
      scene.add(g);
      arena.group = g;
      const box = (w, h, d, m, x, y, z, ry = 0) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        b.rotation.y = ry;
        b.castShadow = b.receiveShadow = true;
        g.add(b);
        return b;
      };
      const cyl = (rt, rb, h, m, x, y, z, seg = 10) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
        c.position.set(x, y, z);
        c.castShadow = c.receiveShadow = true;
        g.add(c);
        return c;
      };
      const ctx = { g, box, cyl, solid, flicker, HW, HD, R };
      if (id === 'ferraria') buildFerraria(ctx);
      else buildTaverna(ctx);
      scene.background = new THREE.Color(0x0e0a08);
      scene.fog = new THREE.Fog(0x1a120c, 16, 34);
    },

    update(dt) {
      time += dt;
      for (const f of flicker) f(time);
    },

    cheer() {},
    crowdPoint() { return null; },
    blocksPoint(p, r = 0) { return blocksPointGeneric(arena, p, r); },
    // a câmera fica dentro da sala, abaixo das vigas
    clampCamera(p) {
      p.x = Math.max(O.x - HW + 0.5, Math.min(O.x + HW - 0.5, p.x));
      p.z = Math.max(O.z - HD + 0.5, Math.min(O.z + HD - 0.4, p.z));
      p.y = Math.max(0.6, Math.min(R.h - 0.7, p.y));
    },
    dispose(scene) {
      if (!arena.group) return;
      scene.remove(arena.group);
      arena.group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
    },
  };

  // paredes em fiadas (blocos de pedra ou tábuas): o que tampa a câmera fica transparente (CameraRig)
  arena.wall = (ctx, M, len, x, z, ry, nx, nz, skip, course = { rows: 8, step: 0.9, depth: 0.5 }) => {
    const H = R.h;
    const rh = H / course.rows;
    const wg = new THREE.Group();
    for (let r = 0; r < course.rows; r++) {
      const off = r % 2 ? course.step / 2 : 0;
      for (let u = -len / 2 - off; u < len / 2; u += course.step) {
        const a = Math.max(u, -len / 2);
        const b = Math.min(u + course.step, len / 2);
        if (b - a < 0.05) continue;
        const mid = (a + b) / 2;
        if (skip && skip(mid, r * rh)) continue;
        const s = new THREE.Mesh(new THREE.BoxGeometry(b - a - 0.04, rh - 0.04, course.depth), (r * 7 + Math.round(u * 3)) % 3 ? M.a : M.b);
        s.position.set(x + Math.cos(ry) * mid, r * rh + rh / 2, z - Math.sin(ry) * mid);
        s.rotation.y = ry;
        s.receiveShadow = true;
        wg.add(s);
      }
    }
    // o fundo atrás das fiadas (sem frestas para o vazio); nas paredes com vão (porta, janela) só as fiadas
    if (!skip) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(len, H, 0.3), M.back);
      back.position.set(x + nx * 0.3, H / 2, z + nz * 0.3);
      back.rotation.y = ry;
      wg.add(back);
    }
    ctx.g.add(wg);
    wg.traverse((o) => { if (o.isMesh) { o.userData.autoOcc = true; occluders.push(o); } });
  };
  // a porta da parede sul (aberta para fora), a luz do dia que entra e a placa do teto
  arena.doorway = (ctx, M) => {
    const { box, g, HD: hd } = ctx;
    box(0.2, 2.7, 0.6, M.beam, -1.05, 1.35, hd);
    box(0.2, 2.7, 0.6, M.beam, 1.05, 1.35, hd);
    box(2.3, 0.25, 0.6, M.beam, 0, 2.72, hd);
    box(1.0, 2.5, 0.08, M.door, 1.55, 1.25, hd + 0.55, 0.9);
    const day = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.6), new THREE.MeshBasicMaterial({ color: 0xfff1cf }));
    day.position.set(0, 1.3, hd + 0.3);
    day.rotation.y = Math.PI;
    g.add(day);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.02, 3.2), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.08, depthWrite: false }));
    shaft.position.set(0, 0.04, hd - 1.6);
    g.add(shaft);
    const doorLight = new THREE.PointLight(0xfff0d0, 6, 9, 1.4);
    doorLight.position.set(0, 2.4, hd - 0.8);
    g.add(doorLight);
  };
  arena.window = (ctx, M, x, z, ry) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({ color: 0xfff1cf }));
    win.position.set(x, 2.0, z);
    win.rotation.y = ry;
    ctx.g.add(win);
  };
  const buildFerraria = (ctx) => buildFerrariaRoom(ctx, arena);
  const buildTaverna = (ctx) => buildTavernaRoom(ctx, arena);
  return arena;
}

// ---------------------------------------------------------------- A FERRARIA
function buildFerrariaRoom(ctx, arena) {
  const { g, box, cyl, solid, flicker, HW, HD, R } = ctx;
  const W = R.w;
  const D = R.d;
  const H = R.h;
  const M = {
    stone: mat(0x6d6a66), stone2: mat(0x5a5753), mortar: mat(0x3b3936), floor: mat(0x4a3f36), plank: mat(0x5b4636),
    beam: mat(0x3a2818), wood: mat(0x7a5634), iron: mat(0x2f3134, { metalness: 0.6, roughness: 0.45 }),
    steel: mat(0x9aa0a6, { metalness: 0.8, roughness: 0.3 }), brick: mat(0x7c3b26),
    coal: new THREE.MeshStandardMaterial({ color: 0x2a0c02, emissive: 0xff5a12, emissiveIntensity: 1.6, roughness: 1 }),
    leather: mat(0x6b3a1e), water: mat(0x1d2a2c, { roughness: 0.15, metalness: 0.2 }), door: mat(0x4e3420),
  };
  // chão de tábuas largas (com lajes de pedra na frente da forja, onde cai a fagulha)
  box(W, 0.1, D, M.floor, 0, -0.05, 0);
  for (let i = 0; i < 12; i++) box(W - 0.1, 0.02, 0.7, i % 2 ? M.plank : M.floor, 0, 0.01, -HD + 0.4 + i * 0.75);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) box(1.15, 0.05, 1.0, (i + k) % 2 ? M.stone : M.stone2, -2.4 + i * 1.2, 0.03, -HD + 1.1 + k * 1.05);
  const S = { a: M.stone, b: M.stone2, back: M.mortar };
  arena.wall(ctx, S, W, 0, -HD, 0, 0, -1);
  arena.wall(ctx, S, D, -HW, 0, Math.PI / 2, -1, 0);
  arena.wall(ctx, S, D, HW, 0, Math.PI / 2, 1, 0, (u, y) => Math.abs(u - 0.5) < 0.9 && y > 1.3 && y < 2.7); // janela
  arena.wall(ctx, S, W, 0, HD, 0, 0, 1, (u, y) => Math.abs(u) < 0.95 && y < 2.6); // porta
  arena.doorway(ctx, M);
  arena.window(ctx, M, HW + 0.2, -0.5, -Math.PI / 2);
  box(0.1, 0.1, 1.9, M.beam, HW - 0.05, 2.0, -0.5);
  box(0.1, 1.5, 0.1, M.beam, HW - 0.05, 2.0, -0.5);
  // teto de tábuas e as vigas
  box(W, 0.12, D, M.beam, 0, H + 0.06, 0);
  for (let i = 0; i < 5; i++) box(W, 0.3, 0.3, M.beam, 0, H - 0.15, -HD + 0.9 + i * 1.8);
  box(0.3, 0.3, D, M.beam, -2.2, H - 0.45, 0);
  box(0.3, 0.3, D, M.beam, 2.2, H - 0.45, 0);

  // A FORJA no fundo: base de tijolo, o braseiro, a coifa e a chaminé saindo pelo teto
  const fx = -2.4;
  const fz = -HD + 1.0;
  box(3.0, 1.0, 1.5, M.brick, fx, 0.5, fz);
  box(3.2, 0.12, 1.7, M.stone2, fx, 1.06, fz);
  const coal = box(2.0, 0.1, 0.9, M.coal, fx, 1.17, fz + 0.1);
  for (let i = 0; i < 9; i++) box(0.22, 0.12, 0.2, M.coal, fx - 0.8 + (i % 5) * 0.4, 1.24, fz - 0.15 + Math.floor(i / 5) * 0.45, i);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.6, 1.3, 4, 1, true), M.brick);
  hood.position.set(fx, 2.6, fz);
  hood.rotation.y = Math.PI / 4;
  hood.scale.set(1.15, 1, 0.75);
  g.add(hood);
  box(0.9, H - 3.2, 0.7, M.brick, fx, 3.25 + (H - 3.2) / 2, fz);
  const bel = box(0.9, 0.25, 0.6, M.leather, fx + 2.0, 0.9, fz + 0.1); // o fole
  bel.rotation.z = 0.25;
  box(0.06, 0.06, 0.9, M.beam, fx + 2.45, 1.1, fz + 0.1);
  solid(fx, fz, 1.6, 0.9, 3);
  const fire = new THREE.PointLight(0xff7a2a, 14, 11, 1.6);
  fire.position.set(fx, 1.8, fz + 0.6);
  g.add(fire);
  flicker.push((t) => {
    fire.intensity = 13 + Math.sin(t * 11) * 1.6 + Math.sin(t * 4.3) * 2.2;
    coal.material.emissiveIntensity = 1.4 + Math.sin(t * 3.1) * 0.25;
  });
  g.add(new THREE.HemisphereLight(0xffe6c8, 0x2a1d14, 0.9));
  g.add(new THREE.AmbientLight(0x6a5444, 0.6));

  // a BIGORNA no toco, no meio da sala (onde o Ferreiro trabalha)
  const ax = 0.2;
  const az = -1.0;
  cyl(0.45, 0.5, 0.6, M.wood, ax, 0.3, az, 12);
  box(0.32, 0.28, 0.42, M.iron, ax, 0.74, az);
  box(0.45, 0.16, 0.95, M.iron, ax, 0.96, az);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 8), M.iron);
  horn.rotation.x = Math.PI / 2;
  horn.position.set(ax, 0.98, az - 0.7);
  g.add(horn);
  box(0.06, 0.05, 0.35, M.beam, ax + 0.1, 1.07, az + 0.15, 0.4); // o martelo
  box(0.16, 0.12, 0.1, M.iron, ax + 0.16, 1.09, az + 0.3, 0.4);
  solid(ax, az, 0.55, 0.75, 1.1);
  // o barril de têmpera
  cyl(0.42, 0.38, 0.85, M.wood, -0.6, 0.43, -HD + 1.2, 14);
  cyl(0.38, 0.38, 0.02, M.water, -0.6, 0.86, -HD + 1.2, 14);
  solid(-0.6, -HD + 1.2, 0.45, 0.45, 0.9);
  // a parede de ferramentas (oeste): pinças, martelos e espadas penduradas, e a bancada com o torno
  box(0.08, 1.6, 4.2, M.wood, -HW + 0.3, 1.9, 0.3);
  for (let i = 0; i < 7; i++) {
    const z = -1.4 + i * 0.6;
    if (i % 3 === 0) { box(0.06, 0.9, 0.08, M.steel, -HW + 0.38, 1.85, z); box(0.06, 0.06, 0.3, M.beam, -HW + 0.38, 2.35, z); }
    else if (i % 3 === 1) { box(0.05, 0.6, 0.05, M.beam, -HW + 0.38, 1.9, z); box(0.1, 0.12, 0.22, M.iron, -HW + 0.38, 2.22, z); }
    else { box(0.05, 0.7, 0.04, M.iron, -HW + 0.38, 1.85, z - 0.05, 0.1); box(0.05, 0.7, 0.04, M.iron, -HW + 0.38, 1.85, z + 0.05, -0.1); }
  }
  box(1.0, 0.9, 3.4, M.wood, -HW + 0.9, 0.45, 0.3);
  box(0.25, 0.2, 0.3, M.iron, -HW + 1.1, 1.0, -0.8);
  solid(-HW + 0.9, 0.3, 0.55, 1.75, 1);
  // o cavalete de armas prontas (leste), as barras de ferro, o carvão em sacas e um caixote
  box(0.1, 1.4, 2.2, M.wood, HW - 0.5, 0.7, 2.4);
  for (let i = 0; i < 5; i++) box(0.05, 1.1, 0.06, M.steel, HW - 0.62, 1.0, 1.5 + i * 0.45, 0.06);
  solid(HW - 0.55, 2.4, 0.35, 1.2, 1.4);
  for (let i = 0; i < 6; i++) box(1.6, 0.06, 0.06, M.iron, HW - 1.5, 0.05 + (i > 3 ? 0.06 : 0), -3.2 + (i % 4) * 0.1);
  for (const [x, z] of [[-HW + 0.8, -HD + 0.8], [-HW + 1.5, -HD + 0.7]]) cyl(0.32, 0.38, 0.7, M.leather, x, 0.35, z, 8);
  solid(-HW + 1.0, -HD + 0.6, 0.95, 0.6, 0.8);
  box(0.9, 0.7, 0.9, M.wood, HW - 0.9, 0.35, -HD + 0.9, 0.2);
  solid(HW - 0.9, -HD + 0.9, 0.55, 0.55, 0.8);
}

// ---------------------------------------------------------------- A TAVERNA
function buildTavernaRoom(ctx, arena) {
  const { g, box, cyl, solid, flicker, HW, HD, R } = ctx;
  const W = R.w;
  const D = R.d;
  const H = R.h;
  const M = {
    plank: mat(0x7b5232), plank2: mat(0x6a4529), backing: mat(0x3a2617), floor: mat(0x5a3b24), floor2: mat(0x4c321f),
    beam: mat(0x2e1d10), wood: mat(0x8a5c36), top: mat(0x9b6a40), door: mat(0x4e3420), stone: mat(0x6d6a66), stone2: mat(0x55524e),
    iron: mat(0x2f3134, { metalness: 0.6, roughness: 0.45 }), cloth: mat(0x7a2e22), plaster: mat(0xc9b48e),
    ember: new THREE.MeshStandardMaterial({ color: 0x2a0c02, emissive: 0xff6a1a, emissiveIntensity: 1.4, roughness: 1 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffd48a, emissive: 0xffb84a, emissiveIntensity: 1.8 }),
    butter: mat(0xf2d36b, { roughness: 0.5 }), plate: mat(0xe8e2d2, { roughness: 0.4 }), water: mat(0x6fb6d6, { roughness: 0.1, transparent: true, opacity: 0.8 }),
    glass: mat(0xd8eef4, { roughness: 0.05, transparent: true, opacity: 0.45 }), bread: mat(0xc98a44), ham: mat(0xd77a7a), lettuce: mat(0x6aa84a),
  };
  // chão de tábuas
  box(W, 0.1, D, M.floor, 0, -0.05, 0);
  for (let i = 0; i < 13; i++) box(W - 0.1, 0.02, 0.72, i % 2 ? M.floor2 : M.floor, 0, 0.01, -HD + 0.4 + i * 0.75);
  // paredes de tábuas na vertical com rodapé de pedra (enxaimel por dentro)
  const P = { a: M.plank, b: M.plank2, back: M.backing };
  const plankCourse = { rows: 1, step: 0.35, depth: 0.3 };
  arena.wall(ctx, P, W, 0, -HD, 0, 0, -1, null, plankCourse);
  arena.wall(ctx, P, D, -HW, 0, Math.PI / 2, -1, 0, null, plankCourse);
  arena.wall(ctx, P, D, HW, 0, Math.PI / 2, 1, 0, null, plankCourse);
  arena.wall(ctx, P, W, 0, HD, 0, 0, 1, (u) => Math.abs(u) < 0.95, plankCourse);
  box(2.3, H - 2.6, 0.3, M.plank, 0, 2.6 + (H - 2.6) / 2, HD); // sobre a porta
  for (const [w, x, z, ry] of [[W, 0, -HD + 0.2, 0], [D, -HW + 0.2, 0, Math.PI / 2], [D, HW - 0.2, 0, Math.PI / 2]]) {
    box(w, 0.5, 0.12, M.stone2, x, 0.25, z, ry);
    box(w, 0.16, 0.16, M.beam, x, 2.4, z, ry); // a viga do meio da parede
  }
  arena.doorway(ctx, M);
  // janelas (luz do dia) nas laterais
  for (const z of [-1.5, 2.2]) {
    arena.window(ctx, M, -HW - 0.05, z, Math.PI / 2);
    arena.window(ctx, M, HW + 0.05, z, -Math.PI / 2);
  }
  // teto e vigas
  box(W, 0.12, D, M.beam, 0, H + 0.06, 0);
  for (let i = 0; i < 6; i++) box(W, 0.28, 0.28, M.beam, 0, H - 0.14, -HD + 0.8 + i * 1.7);

  // O BALCÃO no fundo, com a prateleira de garrafas e barris atrás
  const bz = -HD + 1.9;
  box(7.2, 1.05, 0.7, M.wood, -0.4, 0.52, bz);
  box(7.4, 0.08, 0.85, M.top, -0.4, 1.09, bz);
  solid(-0.4, bz, 3.7, 0.45, 1.2);
  box(7.0, 0.06, 0.4, M.beam, -0.4, 1.9, -HD + 0.35);
  box(7.0, 0.06, 0.4, M.beam, -0.4, 2.6, -HD + 0.35);
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.32, 8), i % 3 ? M.glass : M.cloth);
    c.position.set(-3.6 + i * 0.42, 1.93 + (i % 2) * 0.7 + 0.16, -HD + 0.35);
    g.add(c);
  }
  for (const x of [3.8, 4.8]) { const b = cyl(0.42, 0.42, 0.9, M.wood, x, 0.45, -HD + 0.7, 14); b.rotation.z = Math.PI / 2; b.position.y = 0.45; }
  solid(4.3, -HD + 0.7, 1.0, 0.5, 1);
  // OS TRÊS PRATOS da D16 no balcão (cada um some quando é pego: arena.takeDish)
  const dish = {};
  const plate = (x) => cyl(0.24, 0.2, 0.04, M.plate, x, 1.15, bz + 0.15, 16);
  const tvO = R.origin;
  const at = (k) => INTERIORS.taverna.spots[k].x - tvO.x;
  { // manteiga na manteiga: o tablete amarelo e a faca
    const x = at('butter');
    const grp = [plate(x), box(0.22, 0.1, 0.14, M.butter, x, 1.22, bz + 0.15), box(0.03, 0.01, 0.22, M.iron, x + 0.16, 1.18, bz + 0.15, 0.3)];
    dish.butter = grp;
  }
  { // água na água: a jarra e o copo
    const x = at('water');
    const jar = cyl(0.1, 0.12, 0.3, M.glass, x - 0.06, 1.3, bz + 0.15, 12);
    const wat = cyl(0.09, 0.11, 0.22, M.water, x - 0.06, 1.26, bz + 0.15, 12);
    const cup = cyl(0.05, 0.045, 0.12, M.glass, x + 0.14, 1.21, bz + 0.2, 10);
    dish.water = [plate(x), jar, wat, cup];
  }
  { // sanduíche no sanduíche: pão, presunto, alface, pão
    const x = at('sandwich');
    dish.sandwich = [plate(x), box(0.3, 0.05, 0.2, M.bread, x, 1.2, bz + 0.15), box(0.31, 0.03, 0.21, M.lettuce, x, 1.24, bz + 0.15), box(0.29, 0.04, 0.19, M.ham, x, 1.275, bz + 0.15), box(0.3, 0.06, 0.2, M.bread, x, 1.32, bz + 0.15)];
  }
  arena.takeDish = (k) => { for (const o of dish[k] || []) o.visible = false; };

  // A LAREIRA (oeste), acesa: pedra, brasa e a luz que pisca
  const lz = 0.6;
  box(0.8, 1.4, 2.2, M.stone, -HW + 0.4, 0.7, lz);
  box(0.6, H - 1.4, 1.4, M.stone2, -HW + 0.3, 1.4 + (H - 1.4) / 2, lz);
  const ember = box(0.3, 0.12, 1.1, M.ember, -HW + 0.75, 0.3, lz);
  box(0.25, 0.7, 1.3, M.beam, -HW + 0.95, 0.35, lz);
  solid(-HW + 0.45, lz, 0.6, 1.15, 1.6);
  const fire = new THREE.PointLight(0xff8a3a, 10, 10, 1.6);
  fire.position.set(-HW + 1.3, 1.0, lz);
  g.add(fire);
  // os lampiões pendurados (luz quente) e as luzes gerais
  const lamps = [];
  for (const [x, z] of [[-3, 0], [2.5, 0], [-0.4, -2.6], [4.2, 2.4]]) {
    box(0.02, 0.6, 0.02, M.iron, x, H - 0.4, z);
    box(0.22, 0.26, 0.22, M.lamp, x, H - 0.85, z);
    const L = new THREE.PointLight(0xffc070, 3.2, 7, 1.6);
    L.position.set(x, H - 1.0, z);
    g.add(L);
    lamps.push(L);
  }
  flicker.push((t) => {
    fire.intensity = 9.5 + Math.sin(t * 9) * 1.4 + Math.sin(t * 3.7) * 1.8;
    ember.material.emissiveIntensity = 1.2 + Math.sin(t * 2.6) * 0.25;
  });
  g.add(new THREE.HemisphereLight(0xffe6c8, 0x2a1d14, 1.0));
  g.add(new THREE.AmbientLight(0x6a5444, 0.6));

  // as MESAS redondas com bancos (a do canto leste é a do Minerador: caneca, capacete na mesa não — ele usa)
  const table = (x, z, mug) => {
    cyl(0.75, 0.75, 0.08, M.top, x, 0.8, z, 16);
    cyl(0.1, 0.14, 0.78, M.beam, x, 0.39, z, 8);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      cyl(0.22, 0.22, 0.06, M.wood, x + Math.sin(a) * 1.05, 0.46, z + Math.cos(a) * 1.05, 10);
      cyl(0.05, 0.05, 0.44, M.beam, x + Math.sin(a) * 1.05, 0.22, z + Math.cos(a) * 1.05, 6);
    }
    if (mug) { cyl(0.07, 0.07, 0.16, M.wood, x + 0.2, 0.92, z - 0.1, 10); cyl(0.07, 0.07, 0.16, M.wood, x - 0.25, 0.92, z + 0.15, 10); }
    solid(x, z, 0.75, 0.75, 0.9);
  };
  table(-3.2, 1.0, true);
  table(-3.6, 3.4, false);
  table(2.6, 0.9, true);
  const mn = INTERIORS.taverna.spots.minerador;
  table(mn.x - tvO.x, mn.z - tvO.z + 1.45, true); // a mesa do Minerador, na frente dele (ele olha a porta, z+), com folga para o corpo em pé
  // barris e caixotes nos cantos
  for (const [x, z] of [[-HW + 0.7, HD - 0.8], [-HW + 1.5, HD - 0.7], [HW - 0.7, HD - 0.8]]) cyl(0.38, 0.38, 0.9, M.wood, x, 0.45, z, 12);
  solid(-HW + 1.1, HD - 0.75, 0.8, 0.45, 1);
  solid(HW - 0.7, HD - 0.8, 0.4, 0.4, 1);
  // o tapete na frente da lareira
  box(2.0, 0.015, 3.0, M.cloth, -HW + 2.2, 0.02, lz);
}

// O MINERADOR, provisório (dono, 2026-12-13: o personagem ainda não tem modelo — "Modelos a melhorar" no TODO): um
// boneco simples de mineiro, sentado à mesa, com o capacete e a luz acesa. Sai quando o modelo pelo Blender MCP vier.
export function buildMinerPlaceholder() {
  const g = new THREE.Group();
  const M = {
    shirt: mat(0x6b5a3e), pants: mat(0x3d3a36), skin: mat(0xc99a72), beard: mat(0x5a4530), boot: mat(0x2a1d14),
    helmet: mat(0xd9a520, { roughness: 0.5 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xfff0b0, emissiveIntensity: 2.2 }),
  };
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(0.5, 0.55, 0.3), M.shirt, 0, 1.15, 0); // tronco (sentado: bacia a 0,5 m)
  add(new THREE.BoxGeometry(0.46, 0.2, 0.5), M.pants, 0, 0.55, 0.12); // coxas para a frente
  for (const s of [-0.12, 0.12]) {
    add(new THREE.BoxGeometry(0.16, 0.48, 0.16), M.pants, s, 0.27, 0.36);
    add(new THREE.BoxGeometry(0.18, 0.1, 0.26), M.boot, s, 0.05, 0.42);
    add(new THREE.BoxGeometry(0.14, 0.45, 0.14), M.shirt, s * 2.4, 1.1, 0.1).rotation.x = -0.7; // braços na mesa
  }
  add(new THREE.SphereGeometry(0.17, 12, 10), M.skin, 0, 1.62, 0.02);
  add(new THREE.BoxGeometry(0.26, 0.2, 0.12), M.beard, 0, 1.52, 0.12);
  const hat = add(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.helmet, 0, 1.7, 0);
  hat.scale.set(1, 0.85, 1.05);
  add(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 16), M.helmet, 0, 1.7, 0.03);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), M.lamp, 0, 1.8, 0.2).rotation.x = Math.PI / 2;
  const L = new THREE.SpotLight(0xfff0c0, 6, 6, 0.5, 0.6, 1.5);
  L.position.set(0, 1.8, 0.24);
  L.target.position.set(0, 0.8, 1.6);
  g.add(L, L.target);
  return g;
}
