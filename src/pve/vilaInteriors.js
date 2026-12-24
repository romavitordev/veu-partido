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
import { buildTorre, buildTorreAlto } from './torreSino.js';
import { buildHotel, buildHotelAlto, quartoX, QUARTOS } from './hotelSalas.js';
import { metricBox, mergeStatic, woodGrainMap, stoneMap, brickMap, metalMap, clothMap } from './marcenaria.js';

// as salas, em coordenadas do mundo; a porta fica sempre na parede sul (z+), quem entra olha para dentro (−z)
const room = (ox, oz, w, d, h) => ({
  origin: { x: ox, z: oz }, w, d, h,
  entry: { x: ox, z: oz + d / 2 - 3.4, yaw: Math.PI }, // 3,4 m para dentro: a câmera cabe atrás, entre o jogador e a porta
  door: { x: ox, z: oz + d / 2 - 0.7 },
});
export const INTERIORS = {
  ferraria: { ...room(0, 400, 12, 9, 4.4), name: 'A FERRARIA', color: '#ffb070' },
  taverna: { ...room(60, 400, 14, 10, 4.2), name: 'A TAVERNA', color: '#ffd08a' },
  // a TORRE (pve/torreSino.js): o quarto do Porteiro e, pela escada, o sino (aberto: céu claro e névoa em volta)
  torre: { ...room(120, 400, 8, 8, 4), name: 'A TORRE', color: '#c8b0ff' },
  torre_alto: { ...room(180, 400, 8, 8, 4.6), name: 'O SINO', color: '#c8b0ff', sky: 0x7f918f, fog: [16, 58] },
  // o HOTEL (pve/hotel.js): o saguão e, pela escada, o corredor com os quartos 101 a 105
  hotel: { ...room(240, 400, 16, 13, 4.2), name: 'O HOTEL', color: '#ffc890' },
  hotel_alto: { ...room(300, 400, 20, 10, 3.4), name: 'OS QUARTOS', color: '#ffc890' },
};
const F = INTERIORS.ferraria;
{
  const T = INTERIORS.torre, A = INTERIORS.torre_alto, at = (R, x, z) => ({ x: R.origin.x + x, z: R.origin.z + z });
  T.spots = { cama: at(T, -1.5, -2.2), sobe: at(T, 2.9, 2.3), volta: { ...at(T, 2.4, 2.6), yaw: -Math.PI / 2 } };
  A.spots = { desce: at(A, 2.0, 1.6), sino: at(A, 0, 0.9), papeis: at(A, -2.2, -1.9) };
  A.entry = { ...at(A, 0.7, 2.2), yaw: Math.PI };
  const S = INTERIORS.hotel, Q = INTERIORS.hotel_alto;
  S.spots = { hoteleiro: at(S, 5.75, -1.2), balcao: at(S, 0, -1.2), sobe: at(S, -2.3, -5.0), volta: { ...at(S, -2.6, -3.4), yaw: 0 }, bau: { ...at(S, 3.3, 2.7), yaw: -Math.PI / 2 } };
  Q.spots = { desce: at(Q, -8.0, 3.3) };
  for (const id of QUARTOS) { Q.spots[`cama_${id}`] = at(Q, quartoX(id) + 1.1, -2.6); Q.spots[`porta_${id}`] = at(Q, quartoX(id), 1.1); Q.spots[`acorda_${id}`] = { ...at(Q, quartoX(id) + 0.9, -0.9), yaw: 0 }; }
  Q.entry = { ...at(Q, -7.2, 3.3), yaw: Math.PI / 2 };
}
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
  soup: { x: TV.origin.x - 1.3, z: TV.origin.z - 3.2 },
};

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });
// as superfícies com textura (v7.7.0): o desenho é claro e a cor tinge, por isso a cor sobe um pouco
const lit = (color, k) => new THREE.Color(color).multiplyScalar(k);
const wood = (color, o) => mat(lit(color, 1.35), { map: woodGrainMap(), roughness: 0.75, ...o });
const stone = (color, o) => mat(lit(color, 1.4), { map: stoneMap(), ...o });
const metal = (color, o) => mat(lit(color, 1.3), { map: metalMap(), ...o });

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
        const b = new THREE.Mesh(metricBox(w, h, d, Math.min(w, h, d) > 0.05 ? 0.018 : 0), m);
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
      // peça torneada: pts = [raio, altura]…
      const lathe = (pts, m, x, y, z, seg = 12) => {
        const c = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), m);
        c.position.set(x, y, z);
        c.castShadow = c.receiveShadow = true;
        g.add(c);
        return c;
      };
      // o barril: aduelas abauladas, aros de ferro e a tampa
      const barrel = (x, z, r, h, m, hoop, lid = m) => {
        lathe([[0, 0], [r * 0.84, 0], [r * 0.96, h * 0.25], [r, h * 0.5], [r * 0.96, h * 0.75], [r * 0.84, h], [r * 0.76, h], [r * 0.76, h - 0.05]], m, x, 0, z, 14);
        cyl(r * 0.77, r * 0.77, 0.02, lid, x, h - 0.05, z, 14);
        for (const [y, k] of [[0.08, 0.89], [0.3, 0.985], [0.7, 0.985], [0.92, 0.89]]) lathe([[r * k + 0.004, -0.025], [r * k + 0.016, -0.02], [r * k + 0.016, 0.02], [r * k + 0.004, 0.025]], hoop, x, h * y, z, 14);
      };
      const ctx = { g, box, cyl, lathe, barrel, solid, flicker, HW, HD, R };
      const kit = { mat, wood, stone, metal, cloth: clothMap, mergeStatic };
      if (id === 'ferraria') buildFerraria(ctx);
      else if (id === 'torre') buildTorre(ctx, arena, kit);
      else if (id === 'torre_alto') buildTorreAlto(ctx, arena, kit);
      else if (id === 'hotel') buildHotel(ctx, arena, kit);
      else if (id === 'hotel_alto') buildHotelAlto(ctx, arena, kit);
      else buildTaverna(ctx);
      // uma malha por material: as centenas de caixas viram poucas chamadas de desenho (as paredes ficam: somem sozinhas)
      mergeStatic(g, (o) => o.userData.solo || o.userData.autoOcc);
      scene.background = new THREE.Color(R.sky ?? 0x0e0a08);
      scene.fog = R.sky ? new THREE.Fog(R.sky, ...R.fog) : new THREE.Fog(0x1a120c, 16, 34);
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
        const k = Math.abs(Math.round(Math.sin(u * 12.9 + r * 78.2) * 1000)); // cada pedra avança e varia um pouco
        const s = new THREE.Mesh(metricBox(b - a - 0.03, rh - 0.03, course.depth + (k % 5) * 0.012, 0.03), k % 3 ? M.a : M.b);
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
    for (const o of mergeStatic(wg)) { o.userData.autoOcc = true; occluders.push(o); }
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
    return { day, shaft, light: doorLight }; // (o Hotel anoitece)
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
  const { g, box, cyl, lathe, barrel, solid, flicker, HW, HD, R } = ctx;
  const W = R.w;
  const D = R.d;
  const H = R.h;
  const M = {
    stone: stone(0x6d6a66), stone2: stone(0x5a5753), mortar: mat(0x3b3936), floor: wood(0x4a3f36), plank: wood(0x5b4636),
    beam: wood(0x3a2818), wood: wood(0x7a5634), iron: metal(0x2f3134, { metalness: 0.6, roughness: 0.45 }),
    steel: metal(0x9aa0a6, { metalness: 0.8, roughness: 0.3 }), brick: mat(0xa8543a, { map: brickMap() }),
    coal: new THREE.MeshStandardMaterial({ color: 0x2a0c02, emissive: 0xff5a12, emissiveIntensity: 1.6, roughness: 1 }),
    leather: mat(0x8a4e2a, { map: clothMap(), roughness: 0.7 }), water: mat(0x1d2a2c, { roughness: 0.15, metalness: 0.2 }), door: wood(0x4e3420),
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
  // o FOLE: duas tábuas em gota, o couro sanfonado no meio, o bico na forja e a alavanca
  for (const [y, k] of [[0.72, 1], [1.12, 1]]) { box(0.95, 0.05, 0.62 * k, M.wood, fx + 2.05, y, fz + 0.1).rotation.z = y > 1 ? 0.2 : 0; }
  for (let i = 0; i < 5; i++) box(0.86 - (i % 2) * 0.08, 0.06, 0.56 - (i % 2) * 0.08, M.leather, fx + 2.07, 0.77 + i * 0.07, fz + 0.1).rotation.z = i * 0.04;
  { const n = cyl(0.045, 0.09, 0.5, M.iron, fx + 1.45, 0.85, fz + 0.1, 8); n.rotation.z = Math.PI / 2; }
  box(0.06, 0.06, 1.3, M.beam, fx + 2.45, 1.32, fz + 0.45);
  for (const dz of [-0.2, 0.4]) box(0.08, 0.7, 0.08, M.beam, fx + 2.35, 0.35, fz + dz);
  // o arco de pedra da boca da forja, as tenazes no beiral e o monte de cinza
  for (let i = 0; i < 9; i++) { const q = (i / 8) * Math.PI; box(0.26, 0.2, 0.2, M.stone2, fx - Math.cos(q) * 0.62, 0.18 + Math.sin(q) * 0.55, fz + 0.76).rotation.z = Math.PI / 2 - q; }
  for (const o of [-0.06, 0.06]) box(0.03, 0.03, 0.9, M.iron, fx + 1.1 + o, 1.15, fz + 0.45, o * 1.5);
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
  lathe([[0, 0], [0.54, 0], [0.5, 0.08], [0.46, 0.3], [0.47, 0.58], [0.44, 0.6], [0, 0.6]], M.wood, ax, 0, az, 14); // o toco, com os aros
  for (const y of [0.16, 0.48]) lathe([[0.49, -0.03], [0.51, -0.02], [0.51, 0.02], [0.49, 0.03]], M.iron, ax, y, az, 14);
  // a bigorna: pé aberto, cintura, mesa e o chifre
  box(0.42, 0.08, 0.6, M.iron, ax, 0.64, az);
  box(0.3, 0.08, 0.46, M.iron, ax, 0.71, az);
  box(0.18, 0.14, 0.3, M.iron, ax, 0.81, az);
  box(0.26, 0.08, 0.56, M.iron, ax, 0.9, az + 0.03);
  box(0.3, 0.12, 0.72, M.steel, ax, 0.98, az + 0.06);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 10), M.iron);
  horn.scale.set(1, 1, 0.8);
  horn.rotation.x = -Math.PI / 2;
  horn.position.set(ax, 0.97, az - 0.54);
  g.add(horn);
  box(0.05, 0.03, 0.5, M.coal, ax - 0.02, 1.055, az + 0.05, 0.12); // a lâmina em brasa que ele está batendo
  box(0.06, 0.05, 0.35, M.beam, ax + 0.1, 1.07, az + 0.15, 0.4); // o martelo
  box(0.16, 0.12, 0.1, M.iron, ax + 0.16, 1.09, az + 0.3, 0.4);
  solid(ax, az, 0.55, 0.75, 1.1);
  // o barril de têmpera
  barrel(-0.6, -HD + 1.2, 0.44, 0.88, M.wood, M.iron, M.water);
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
  for (const [x, z] of [[-HW + 0.8, -HD + 0.8], [-HW + 1.5, -HD + 0.7]]) lathe([[0, 0], [0.34, 0.02], [0.4, 0.2], [0.36, 0.46], [0.2, 0.6], [0.12, 0.64], [0.2, 0.74], [0.16, 0.76], [0, 0.68]], M.leather, x, 0, z, 10); // sacas de carvão amarradas
  solid(-HW + 1.0, -HD + 0.6, 0.95, 0.6, 0.8);
  box(0.9, 0.7, 0.9, M.wood, HW - 0.9, 0.35, -HD + 0.9, 0.2);
  solid(HW - 0.9, -HD + 0.9, 0.55, 0.55, 0.8);
  // as correntes com ganchos nas vigas, as ferraduras no portal e os escudos na parede leste
  for (const [x, z, n] of [[-2.2, 1.2, 9], [2.2, -1.6, 7], [2.2, 2.2, 11]]) {
    for (let i = 0; i < n; i++) box(0.05, 0.09, 0.02, M.iron, x, H - 0.66 - i * 0.08, z, (i % 2) * 1.57);
    box(0.03, 0.14, 0.03, M.iron, x + 0.03, H - 0.7 - n * 0.08, z);
  }
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 5, 10, Math.PI * 1.35), M.steel); t.rotation.z = Math.PI * 1.32; t.position.set(-1.7 - (i % 2) * 0.3, 1.7 + (i >> 1) * 0.35, HD - 0.3); g.add(t); }
  for (const [z, col] of [[-3.1, M.brick], [1.7, M.leather]]) {
    const sh = cyl(0.42, 0.42, 0.06, M.wood, HW - 0.32, 2.35, z, 18); sh.rotation.z = Math.PI / 2;
    const c2 = cyl(0.3, 0.3, 0.07, col, HW - 0.325, 2.35, z, 18); c2.rotation.z = Math.PI / 2;
    const bo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6), M.steel); bo.position.set(HW - 0.36, 2.35, z); g.add(bo);
    const rm = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.025, 6, 20), M.iron); rm.rotation.y = Math.PI / 2; rm.position.set(HW - 0.35, 2.35, z); g.add(rm);
  }
}

// ---------------------------------------------------------------- A TAVERNA
function buildTavernaRoom(ctx, arena) {
  const { g, box, cyl, lathe, barrel, solid, flicker, HW, HD, R } = ctx;
  const W = R.w;
  const D = R.d;
  const H = R.h;
  const M = {
    plank: wood(0x7b5232), plank2: wood(0x6a4529), backing: wood(0x3a2617), floor: wood(0x5a3b24), floor2: wood(0x4c321f),
    beam: wood(0x2e1d10), wood: wood(0x8a5c36), top: wood(0x9b6a40), door: wood(0x4e3420), stone: stone(0x6d6a66), stone2: stone(0x55524e),
    iron: metal(0x2f3134, { metalness: 0.6, roughness: 0.45 }), cloth: mat(0xa04030, { map: clothMap() }), copper: metal(0xb06a3a, { metalness: 0.5, roughness: 0.4 }), green: mat(0x2f6a48, { roughness: 0.15, transparent: true, opacity: 0.8 }), amber: mat(0xa8641c, { roughness: 0.15, transparent: true, opacity: 0.85 }), wax: mat(0xe8dcc0), plaster: mat(0xc9b48e),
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
  for (let i = 0; i < 30; i++) { // garrafas, jarros de barro e canecas nas duas prateleiras
    const x = -3.7 + (i % 15) * 0.46 + (i % 3) * 0.05;
    const y = i < 15 ? 1.93 : 2.63;
    const k = (i * 7) % 5;
    if (k < 3) lathe([[0, 0], [0.055, 0], [0.06, 0.02], [0.058, 0.17], [0.022, 0.24], [0.02, 0.3], [0.026, 0.31], [0, 0.32]], [M.green, M.amber, M.glass][k], x, y, -HD + 0.35, 8);
    else if (k === 3) lathe([[0, 0], [0.06, 0], [0.095, 0.09], [0.08, 0.17], [0.045, 0.21], [0.06, 0.25]], M.copper, x, y, -HD + 0.35, 10);
    else lathe([[0, 0], [0.055, 0], [0.05, 0.14], [0.042, 0.14], [0.042, 0.03]], M.wood, x, y, -HD + 0.35, 8);
  }
  // as almofadas da frente do balcão, o apoio de latão para os pés e as torneiras dos barris
  for (let i = 0; i < 6; i++) { box(1.02, 0.7, 0.05, M.plank, -3.4 + i * 1.2, 0.55, bz + 0.37); box(0.82, 0.5, 0.05, M.top, -3.4 + i * 1.2, 0.55, bz + 0.4); }
  { const t = cyl(0.03, 0.03, 7.0, M.copper, -0.4, 0.2, bz + 0.55, 8); t.rotation.z = Math.PI / 2; }
  for (let i = 0; i < 4; i++) box(0.05, 0.2, 0.18, M.copper, -3.6 + i * 2.13, 0.16, bz + 0.47);
  for (const x of [3.8, 4.8]) { // os dois tonéis deitados no cavalete, com a torneira
    const t = lathe([[0, -0.45], [0.35, -0.45], [0.41, -0.2], [0.43, 0], [0.41, 0.2], [0.35, 0.45], [0, 0.45]], M.wood, x, 0.6, -HD + 0.75, 16);
    t.rotation.x = Math.PI / 2;
    for (const dz of [-0.32, -0.15, 0.15, 0.32]) { const h = new THREE.Mesh(new THREE.TorusGeometry(dz * dz > 0.05 ? 0.395 : 0.425, 0.014, 5, 18), M.iron); h.position.set(x, 0.6, -HD + 0.75 + dz); g.add(h); }
    for (const s of [-0.3, 0.3]) box(0.12, 0.3, 0.8, M.beam, x + s, 0.15, -HD + 0.75);
    box(0.05, 0.05, 0.16, M.copper, x, 0.38, -HD + 1.25); box(0.03, 0.1, 0.03, M.copper, x, 0.43, -HD + 1.28);
  }
  solid(4.3, -HD + 0.7, 1.0, 0.5, 1);
  // OS QUATRO PRATOS (D16 e a sopa da Fazendeira) no balcão (cada um some quando é pego: arena.takeDish)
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
  { // sopa na sopa: a tigela funda, o caldo cor de beterraba com milho por cima e a colher
    const x = at('soup');
    const bowl = lathe([[0, 0], [0.1, 0], [0.19, 0.09], [0.21, 0.16], [0.185, 0.155], [0.17, 0.1]], M.wood, x, 1.165, bz + 0.15, 18);
    const broth = cyl(0.178, 0.17, 0.02, mat(0xa8324a, { roughness: 0.35 }), x, 1.285, bz + 0.15, 18);
    const bits = [[0.06, 0.03], [-0.07, 0.05], [0.0, -0.08], [-0.03, 0.0], [0.09, -0.05]].map(([dx, dz]) => box(0.03, 0.02, 0.03, M.butter, x + dx, 1.3, bz + 0.15 + dz, dx * 9));
    dish.soup = [plate(x), bowl, broth, ...bits, box(0.03, 0.012, 0.26, M.iron, x + 0.2, 1.31, bz + 0.2, 0.5)];
  }
  arena.takeDish = (k) => { for (const o of dish[k] || []) o.visible = false; };

  // A LAREIRA (oeste), acesa: pedra, brasa e a luz que pisca
  const lz = 0.6;
  box(0.8, 1.4, 2.2, M.stone, -HW + 0.4, 0.7, lz);
  box(0.6, H - 1.4, 1.4, M.stone2, -HW + 0.3, 1.4 + (H - 1.4) / 2, lz);
  const ember = box(0.3, 0.12, 1.1, M.ember, -HW + 0.88, 0.2, lz);
  const soot = mat(0x0c0908);
  box(0.06, 0.86, 1.36, soot, -HW + 0.8, 0.55, lz);
  for (let i = 0; i < 11; i++) { const q = (i / 10) * Math.PI; box(0.14, 0.24, 0.22, M.stone2, -HW + 0.86, 0.5 + Math.sin(q) * 0.62, lz - Math.cos(q) * 0.8).rotation.x = Math.PI / 2 - q; } // o arco
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(0.14, 0.18, 0.24, i % 2 ? M.stone : M.stone2, -HW + 0.86, 0.1 + i * 0.19, lz + s * 0.8);
  box(1.05, 0.12, 2.5, M.beam, -HW + 0.5, 1.46, lz); // a prateleira, com velas, um prato e o relógio de bolso
  for (const [dz, h] of [[-1, 0.2], [-0.85, 0.12], [0.95, 0.16]]) lathe([[0, 0], [0.05, 0], [0.05, 0.015], [0.026, 0.02], [0.024, h], [0, h]], M.wax, -HW + 0.75, 1.52, lz + dz, 8);
  for (let i = 0; i < 4; i++) { const t = cyl(0.07, 0.07, 1.0, M.wood, -HW + 0.98, 0.16 + (i > 1 ? 0.12 : 0), lz + (i % 2) * 0.03, 8); t.rotation.x = Math.PI / 2; t.rotation.z = (i - 1.5) * 0.12; t.position.x += (i % 2) * 0.13; }
  lathe([[0, 0], [0.12, 0], [0.19, 0.08], [0.2, 0.2], [0.16, 0.26], [0.18, 0.28], [0.15, 0.28], [0.14, 0.24]], M.iron, -HW + 1.02, 0.5, lz, 12); // o caldeirão no gancho
  box(0.02, 0.5, 0.02, M.iron, -HW + 1.02, 1.0, lz);
  solid(-HW + 0.45, lz, 0.6, 1.15, 1.6);
  const fire = new THREE.PointLight(0xff8a3a, 10, 10, 1.6);
  fire.position.set(-HW + 1.3, 1.0, lz);
  g.add(fire);
  // os lampiões pendurados (luz quente) e as luzes gerais
  const lamps = [];
  for (const [x, z] of [[-3, 0], [2.5, 0], [-0.4, -2.6], [4.2, 2.4]]) {
    box(0.02, 0.6, 0.02, M.iron, x, H - 0.4, z);
    lathe([[0, 0.3], [0.05, 0.28], [0.16, 0.2], [0.17, 0.18], [0, 0.18]], M.iron, x, H - 0.98, z, 8); // o lampião: chapéu, vidro, grade e base
    lathe([[0, 0], [0.08, 0.01], [0.1, 0.09], [0.08, 0.18], [0, 0.18]], M.lamp, x, H - 0.98, z, 8);
    lathe([[0, -0.06], [0.1, -0.05], [0.12, 0], [0, 0.01]], M.iron, x, H - 0.98, z, 8);
    for (let k = 0; k < 4; k++) { const a = k * 1.571; box(0.012, 0.2, 0.012, M.iron, x + Math.sin(a) * 0.115, H - 0.88, z + Math.cos(a) * 0.115); }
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
    lathe([[0, 0], [0.7, 0], [0.75, 0.02], [0.75, 0.06], [0.73, 0.075], [0, 0.075]], M.top, x, 0.765, z, 20);
    for (let k = -2; k <= 2; k++) box(0.012, 0.004, 1.44 * Math.cos(Math.asin(k * 0.28 / 0.75)), M.beam, x + k * 0.28, 0.842, z); // as juntas das tábuas
    lathe([[0.3, 0], [0.32, 0.03], [0.12, 0.1], [0.09, 0.2], [0.13, 0.36], [0.08, 0.5], [0.1, 0.62], [0.28, 0.76]], M.beam, x, 0, z, 10);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      const sx = x + Math.sin(a) * 1.05;
      const sz = z + Math.cos(a) * 1.05;
      lathe([[0, 0], [0.2, 0], [0.23, 0.02], [0.22, 0.05], [0, 0.04]], M.wood, sx, 0.44, sz, 12); // o banco de três pernas
      for (let q = 0; q < 3; q++) { const b = q * 2.094 + k; const l = cyl(0.022, 0.028, 0.46, M.beam, sx + Math.sin(b) * 0.15, 0.22, sz + Math.cos(b) * 0.15, 6); l.rotation.set(-Math.cos(b) * 0.2, 0, Math.sin(b) * 0.2); }
    }
    lathe([[0, 0], [0.06, 0], [0.06, 0.012], [0.025, 0.02], [0.022, 0.1], [0, 0.1]], M.wax, x + 0.02, 0.842, z + 0.02, 8);
    if (mug) for (const [dx, dz] of [[0.2, -0.1], [-0.25, 0.15]]) { // canecas de aduela com aro e asa
      lathe([[0, 0], [0.075, 0], [0.066, 0.17], [0.056, 0.17], [0.056, 0.13], [0, 0.13]], M.wood, x + dx, 0.842, z + dz, 10);
      for (const y of [0.035, 0.13]) lathe([[0.072, -0.01], [0.077, 0], [0.072, 0.01]], M.iron, x + dx, 0.842 + y, z + dz, 10);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 5, 8), M.wood); h.position.set(x + dx + 0.09, 0.93, z + dz); g.add(h);
    }
    solid(x, z, 0.75, 0.75, 0.9);
  };
  table(-3.2, 1.0, true);
  table(-3.6, 3.4, false);
  table(2.6, 0.9, true);
  const mn = INTERIORS.taverna.spots.minerador;
  table(mn.x - tvO.x, mn.z - tvO.z + 1.45, true); // a mesa do Minerador, na frente dele (ele olha a porta, z+), com folga para o corpo em pé
  // barris e caixotes nos cantos
  for (const [x, z] of [[-HW + 0.7, HD - 0.8], [-HW + 1.5, HD - 0.7], [HW - 0.7, HD - 0.8]]) barrel(x, z, 0.4, 0.92, M.wood, M.iron);
  solid(-HW + 1.1, HD - 0.75, 0.8, 0.45, 1);
  solid(HW - 0.7, HD - 0.8, 0.4, 0.4, 1);
  // o tapete na frente da lareira
  box(2.0, 0.015, 3.0, M.cloth, -HW + 2.2, 0.02, lz);
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) box(0.04, 0.01, 0.1, M.wax, -HW + 1.25 + i * 0.127, 0.02, lz + s * 1.54); // a franja do tapete
  // o que se pendura numa taverna: réstias de alho e salames na viga do balcão, os chifres e o quadro de avisos
  for (let i = 0; i < 7; i++) {
    const x = -3.4 + i * 1.0;
    if (i % 2) for (let k = 0; k < 6; k++) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 5), M.wax); a.position.set(x + (k % 2) * 0.05, H - 0.5 - k * 0.06, bz + 0.1); g.add(a); }
    else for (const d of [0, 0.12]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.24, 3, 8), M.cloth); a.position.set(x + d, H - 0.6 - d, bz + 0.1); g.add(a); box(0.008, 0.2, 0.008, M.beam, x + d, H - 0.36 - d, bz + 0.1); }
  }
  box(0.05, 1.0, 1.4, M.beam, HW - 0.32, 1.75, 0.3);
  box(0.05, 0.86, 1.26, M.backing, HW - 0.34, 1.75, 0.3);
  for (const [y, z, w, h, r] of [[1.95, 0.0, 0.3, 0.36, 0.05], [1.62, 0.05, 0.34, 0.26, -0.08], [1.85, 0.55, 0.36, 0.44, 0.03]]) { const n = box(0.008, h, w, M.wax, HW - 0.375, y, z); n.rotation.x = r; }
  // quem some é a comida (takeDish) e quem brilha a brasa: ficam fora da fusão
  for (const k of Object.keys(dish)) for (const o of dish[k]) o.userData.solo = true;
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
