import * as THREE from 'three';
import { gfxProfile } from '../config/settings.js';
import { blocksPointGeneric } from '../combat/positioning.js';
import { createTerrain, makeHeightfield } from './terrain.js';
import { gradientSky, makeMist, makeParticles, makeStars, createGLBArena, isArenaLoaded } from './glbArena.js';

// CAMPO DE BATALHA ABERTO montado em código (sem .glb): o chão com relevo e as superfícies (casas, telhados, rochedos,
// muros) a partir de um layout (ex.: arena/santoBercoCampo.js). É a versão EM BLOCOS, para medir pulo, escalada e
// câmera antes da arte no Blender — o mesmo layout vai alimentar o script do Blender depois.
// Devolve o mesmo formato de arena de glbArena.js (build, update, clampCamera, blocksPoint, occluders...), mais
// `terrain` (arena/terrain.js) e `movement` (as regras de movimentação do campo aberto).

// cores dos blocos (PROPOSTA: só para ler o mapa; a arte de verdade vem do Blender)
const MAT = {
  casa: 0xc9b89a, telhado: 0xa8442e, celeiro: 0xa8582e, hotel: 0x5a5466, pedra: 0x8a8478, estatua: 0x9a968c,
  sebe: 0x3c5a2a, madeira: 0x7a5434, feno: 0xd8b860, rocha: 0x6e6a66, escuro: 0x141216, tronco: 0x4e3a28, toco: 0x8a6a48,
};

function addSurfaceMesh(group, s, base, mats) {
  if (s.mat === 'oculto') return null;
  const mk = s.mat + (s.kind === 'gable' ? '_g' : '');
  const mat = mats[mk] || (mats[mk] = new THREE.MeshStandardMaterial({ color: MAT[s.mat] ?? 0xaaaaaa, roughness: 0.92, metalness: 0, side: s.kind === 'gable' ? THREE.DoubleSide : THREE.FrontSide }));
  const bottom = Math.max(base + (s.bottom ?? -50), base - 0.3);
  let geo;
  if (s.kind === 'gable') {
    // prisma: beiral (low) nas bordas ±hd, cumeeira (top) no meio, ao longo de u (hw)
    const w = s.hw;
    const d = s.hd;
    const lo = s.low - (s.bottom ?? s.low) + 0.05;
    const hi = s.top - (s.bottom ?? s.low);
    const p = [
      [-w, 0, -d], [w, 0, -d], [w, 0, d], [-w, 0, d], // base
      [-w, lo, -d], [w, lo, -d], [w, lo, d], [-w, lo, d], // beiral
      [-w, hi, 0], [w, hi, 0], // cumeeira
    ];
    const f = [[0, 2, 1], [0, 3, 2], [4, 5, 9], [4, 9, 8], [7, 8, 9], [7, 9, 6], [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2], [0, 4, 8], [0, 8, 7], [0, 7, 3], [1, 2, 6], [1, 6, 9], [1, 9, 5]];
    const pos = [];
    for (const t of f) for (const i of t) pos.push(...p[i]);
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo = geo.toNonIndexed();
    geo.computeVertexNormals();
  } else {
    const h = Math.max(0.05, base + s.top - bottom);
    geo = new THREE.BoxGeometry(s.hw * 2, h, s.hd * 2);
    geo.translate(0, h / 2, 0);
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(s.cx, s.kind === 'gable' ? base + (s.bottom ?? s.low) : bottom, s.cz);
  // a rotação do terreno: u = dx·cos − dz·sin → no Three, rotation.y = rot
  m.rotation.y = s.rot || 0;
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = s.name;
  group.add(m);
  return m;
}

// o chão: grade com o relevo, pintada (grama, terra das estradas, pedra no rochedo)
function terrainMesh(group, hf, cfg) {
  const { minX, minZ, step, w, h } = hf;
  const geo = new THREE.PlaneGeometry((w - 1) * step, (h - 1) * step, w - 1, h - 1);
  geo.rotateX(-Math.PI / 2);
  geo.translate(minX + ((w - 1) * step) / 2, 0, minZ + ((h - 1) * step) / 2);
  const P = geo.attributes.position;
  const col = new Float32Array(P.count * 3);
  const grass = new THREE.Color(0x4a6a2a);
  const grass2 = new THREE.Color(0x5e7a34);
  const dirt = new THREE.Color(0x7a5a3a);
  const c = new THREE.Color();
  const R = cfg.roads;
  const segDist = (x, z, a, b) => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i);
    const z = P.getZ(i);
    P.setY(i, hf.at(x, z));
    let road = 0;
    if (R) {
      const r = Math.hypot(x, z);
      if (r > R.ring.inner && r < R.ring.outer) road = 1;
      for (const path of R.paths) for (let k = 0; k < path.length - 1; k++) if (segDist(x, z, path[k], path[k + 1]) < 2.2) road = 1;
    }
    const n = (Math.sin(x * 0.9) * Math.sin(z * 1.1) + 1) / 2;
    c.copy(grass).lerp(grass2, n);
    if (road) c.copy(dirt).offsetHSL(0, 0, (n - 0.5) * 0.04);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  m.receiveShadow = true;
  m.name = 'GROUND_campo';
  group.add(m);
  // a mata em volta (fora da área de luta): troncos e copas simples, sem colisão — fecha a vista como no mapa oficial
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 4, 6);
  trunkGeo.translate(0, 2, 0);
  const crownGeo = new THREE.ConeGeometry(2.4, 6, 7);
  crownGeo.translate(0, 6.5, 0);
  const COLORS = [0x2e4a24, 0x3a5a2a, 0x6a3c7a, 0xb08a2a, 0x2a5a4a, 0x8a4a5a]; // as cores estranhas do Santo Berço
  let seed = 5;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const spots = [];
  const R0b = cfg.bounds.rects[0];
  for (let k = 0; k < 900; k++) {
    const x = R0b.minX - 30 + rnd() * (R0b.maxX - R0b.minX + 60);
    const z = R0b.minZ - 30 + rnd() * (R0b.maxZ - R0b.minZ + 60);
    if (x > R0b.minX - 0.5 && x < R0b.maxX + 0.5 && z > R0b.minZ - 0.5 && z < R0b.maxZ + 0.5) continue;
    spots.push([x, z, 0.8 + rnd() * 0.7, COLORS[Math.floor(rnd() * COLORS.length)]]);
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x3e2e20, roughness: 1 }), spots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ roughness: 1 }), spots.length);
  const M4 = new THREE.Matrix4();
  spots.forEach(([x, z, s, cc], i) => {
    M4.makeScale(s, s, s).setPosition(x, cfg.height ? cfg.height(x, z) : 0, z);
    trunks.setMatrixAt(i, M4);
    crowns.setMatrixAt(i, M4);
    crowns.setColorAt(i, new THREE.Color(cc));
  });
  trunks.raycast = () => {};
  crowns.raycast = () => {};
  group.add(trunks, crowns);
  // o chão de fora (até o horizonte)
  const out = new THREE.Mesh(new THREE.CircleGeometry(160, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2e4220, roughness: 1 }));
  out.position.y = -0.05;
  out.name = 'GROUND_fora';
  group.add(out);
}

// o chão e as superfícies do layout (alturas relativas ao chão no centro de cada peça → absolutas)
export function battlefieldTerrain(cfg) {
  const R0 = cfg.bounds.rects[0];
  const hf = makeHeightfield(cfg.height || (() => 0), { minX: R0.minX - 4, maxX: R0.maxX + 4, minZ: R0.minZ - 4, maxZ: R0.maxZ + 4, step: 1 });
  const absolute = (cfg.surfaces || []).map((s) => {
    const base = hf.at(s.cx, s.cz);
    return { ...s, top: base + s.top, low: s.low !== undefined ? base + s.low : undefined, bottom: s.bottom !== undefined ? base + s.bottom : undefined, base };
  });
  return { hf, absolute, terrain: createTerrain({ height: hf, surfaces: absolute }) };
}

// COM O .glb (tools/blender/arena_santo_berco_campo.py: casas, árvores e peças do Kenney nas medidas do layout):
// a arena é a mesma de todo cenário do Blender (texturas, transparência na frente da câmera, luzes, névoa), mais o
// terreno e as regras de movimentação. SEM o .glb: os blocos cinza abaixo, com a MESMA colisão.
export function createBattlefieldArena(cfg) {
  const T = battlefieldTerrain(cfg);
  const { hf, terrain } = T;
  if (isArenaLoaded(cfg)) {
    const arena = createGLBArena(cfg);
    arena.terrain = terrain;
    arena.movement = cfg.movement || null;
    arena.throwables = cfg.throwables || null;
    const clamp = arena.clampCamera;
    arena.clampCamera = (p, fighters) => {
      clamp(p, fighters);
      const floor = hf.at(p.x, p.z) + 0.6;
      if (p.y < floor) p.y = floor;
    };
    return arena;
  }
  console.warn('Campo de Batalha sem o .glb carregado: usando os blocos', cfg.id);
  return createBlockArena(cfg, T);
}

function createBlockArena(cfg, { hf, absolute, terrain }) {
  const R0 = cfg.bounds.rects[0];
  const occluders = [];
  let time = 0;
  let particles = [];
  let mist = null;

  const arena = {
    id: cfg.id,
    name: cfg.name,
    radius: Math.max(R0.maxX - R0.minX, R0.maxZ - R0.minZ) / 2,
    bounds: { rects: cfg.bounds.rects },
    colliders: [],
    boxes: [],
    occluders,
    solids: [],
    spawns: cfg.spawns,
    terrain,
    movement: cfg.movement || null,
    throwables: cfg.throwables || null,
    fireZones: [],
    dressing: null,

    build(scene) {
      const group = new THREE.Group();
      group.name = `battlefield_${cfg.id}`;
      scene.add(group);
      arena.group = group;
      terrainMesh(group, hf, cfg);
      const mats = {};
      absolute.forEach((s) => {
        const m = addSurfaceMesh(group, { ...s, top: s.top - s.base, low: s.low !== undefined ? s.low - s.base : undefined, bottom: s.bottom !== undefined ? s.bottom - s.base : undefined }, s.base, mats);
        // o que é alto e fica entre a câmera e a luta some (CameraRig.updateOcclusion)
        if (m && s.top - s.base > 1.2) { m.userData.autoOcc = true; occluders.push(m); }
      });
      scene.background = cfg.skyGradient ? gradientSky(cfg.skyGradient) : new THREE.Color(cfg.sky);
      scene.fog = cfg.fog ? new THREE.FogExp2(cfg.fog.color, cfg.fog.density) : null;
      const G = gfxProfile();
      const points = cfg.lights.filter((L) => L.type === 'point').sort((a, b) => b.intensity - a.intensity).slice(0, G.pointLights);
      for (const L of cfg.lights) {
        let light = null;
        if (L.type === 'hemi') light = new THREE.HemisphereLight(L.sky, L.ground, L.intensity);
        else if (L.type === 'ambient') light = new THREE.AmbientLight(L.color, L.intensity);
        else if (L.type === 'point' && points.includes(L)) {
          light = new THREE.PointLight(L.color, L.intensity, L.distance ?? 15, L.decay ?? 2);
          light.position.set(...L.pos);
        } else if (L.type === 'dir') {
          light = new THREE.DirectionalLight(L.color, L.intensity);
          light.position.set(...L.pos);
          if (L.shadow) {
            light.castShadow = true;
            light.shadow.mapSize.set(G.shadowSize, G.shadowSize);
            const sArea = L.area ?? 46;
            const c = light.shadow.camera;
            c.left = c.bottom = -sArea; c.right = c.top = sArea; c.near = 1; c.far = 160;
            light.shadow.bias = -0.0006;
          }
        }
        if (light) group.add(light);
      }
      particles = [].concat(cfg.particles || []).map((o) => makeParticles(group, o));
      if (cfg.stars) makeStars(group, cfg.stars);
      if (cfg.mist) mist = makeMist(group, cfg.mist);
    },

    update(dt) {
      time += dt;
      for (const p of particles) p.update(dt);
      if (mist) mist.update(dt);
    },

    cheer() {},
    crowdPoint() { return null; },

    blocksPoint(p, r = 0) {
      return blocksPointGeneric(arena, p, r);
    },

    // câmera: dentro do retângulo do campo, abaixo do teto e nunca embaixo do chão
    clampCamera(p) {
      const cb = cfg.camera || {};
      if (cb.rect) {
        p.x = Math.max(cb.rect.minX, Math.min(cb.rect.maxX, p.x));
        p.z = Math.max(cb.rect.minZ, Math.min(cb.rect.maxZ, p.z));
      }
      if (cb.maxY !== undefined) p.y = Math.min(cb.maxY, p.y);
      const floor = hf.at(p.x, p.z) + 0.6;
      if (p.y < floor) p.y = floor;
    },

    dispose(scene) {
      if (arena.group) scene.remove(arena.group);
    },
  };
  return arena;
}
