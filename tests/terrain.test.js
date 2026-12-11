import test from 'node:test';
import assert from 'node:assert/strict';
import { createTerrain, makeHeightfield, makeSurface, TERRAIN } from '../src/arena/terrain.js';
import { resolveBody, isSpotFree, blocksPointGeneric } from '../src/combat/positioning.js';
import { SANTO_BERCO_CAMPO, campoHeight } from '../src/arena/santoBercoCampo.js';
import { COMBAT } from '../src/config/combat.js';

const box = (o) => ({ kind: 'box', rot: 0, ...o });

test('o chão é o terreno; em cima de um bloco, o topo do bloco', () => {
  const T = createTerrain({ surfaces: [box({ cx: 0, cz: 0, hw: 1, hd: 1, top: 1.5 })] });
  assert.equal(T.groundAt(5, 5, 0), 0);
  assert.equal(T.groundAt(0, 0, 2), 1.5); // caindo de cima
  assert.equal(T.groundAt(0, 0, 0), 0); // embaixo/encostado: não "sobe" no bloco
  assert.equal(T.groundAt(0, 0, 1.2), 1.5); // um degrau abaixo do topo: sobe
});

test('regra da pontinha: o estreito e o íngreme não sustentam', () => {
  assert.equal(makeSurface(box({ cx: 0, cz: 0, hw: 0.2, hd: 0.2, top: 5 })).standable, false); // a cruz
  assert.equal(makeSurface(box({ cx: 0, cz: 0, hw: 0.45, hd: 0.45, top: 1 })).standable, true); // o toco
  assert.equal(makeSurface({ kind: 'gable', cx: 0, cz: 0, hw: 3, hd: 2.5, low: 3, top: 4.3 }).standable, true); // ~27°
  assert.equal(makeSurface({ kind: 'gable', cx: 0, cz: 0, hw: 3, hd: 1, low: 3, top: 5 }).standable, false); // ~63°
  assert.equal(makeSurface(box({ cx: 0, cz: 0, hw: 2, hd: 2, top: 3, climb: false })).standable, false); // a sebe
});

test('telhado de duas águas: a altura sobe do beiral até a cumeeira', () => {
  const T = createTerrain({ surfaces: [{ kind: 'gable', cx: 0, cz: 0, hw: 3, hd: 2, low: 3, top: 4, rot: 0 }] });
  assert.ok(Math.abs(T.groundAt(0, 0, 10) - 4) < 1e-9);
  assert.ok(Math.abs(T.groundAt(0, 1, 10) - 3.5) < 1e-9);
});

test('parede alta empurra para fora; o bloco baixo é degrau', () => {
  const arena = { radius: 30, colliders: [], boxes: [], terrain: createTerrain({ surfaces: [box({ cx: 0, cz: 0, hw: 2, hd: 2, top: 3 }), box({ cx: 10, cz: 0, hw: 1, hd: 1, top: 0.3 })] }) };
  const p = { x: 1.8, y: 0, z: 0 };
  resolveBody(arena, p, 0.5);
  assert.ok(p.x >= 2.5 - 1e-9, 'saiu pela face mais perto');
  const q = { x: 10, y: 0, z: 0 };
  resolveBody(arena, q, 0.5);
  assert.deepEqual([q.x, q.z], [10, 0]); // 0,3 m: sobe andando
  const top = { x: 0, y: 3, z: 0 };
  resolveBody(arena, top, 0.5);
  assert.deepEqual([top.x, top.z], [0, 0]); // em cima do bloco: fica
});

test('passa por baixo da passarela; o projétil para no bloco', () => {
  const T = createTerrain({ surfaces: [box({ cx: 0, cz: 0, hw: 3, hd: 0.6, top: 5.4, bottom: 4.9 })] });
  const arena = { radius: 30, colliders: [], boxes: [], terrain: T };
  const p = { x: 0, y: 0, z: 0.2 };
  resolveBody(arena, p, 0.5);
  assert.deepEqual([p.x, p.z], [0, 0.2]);
  assert.equal(blocksPointGeneric(arena, { x: 0, y: 5.1, z: 0 }), true);
  assert.equal(blocksPointGeneric(arena, { x: 0, y: 2, z: 0 }), false);
});

test('beirada: agarra só o que está entre o mínimo e a altura do ombro', () => {
  const T = createTerrain({ surfaces: [box({ cx: 0, cz: 2, hw: 2, hd: 1, top: 3 })] });
  const L = T.ledge({ x: 0, y: 2, z: 0.6 }, 0, 1, { maxUp: 1.3 });
  assert.ok(L && Math.abs(L.y - 3) < 1e-9 && L.z > 1);
  assert.equal(T.ledge({ x: 0, y: 0, z: 0.6 }, 0, 1, { maxUp: 1.3 }), null); // do chão: alto demais
  assert.equal(T.ledge({ x: 0, y: 2, z: 0.6 }, 0, -1, { maxUp: 1.3 }), null); // de costas
});

test('mapa de altura: leitura bilinear', () => {
  const hf = makeHeightfield((x) => x, { minX: 0, maxX: 4, minZ: 0, maxZ: 4, step: 1 });
  assert.ok(Math.abs(hf.at(2.5, 1.3) - 2.5) < 1e-6);
});

// ---------------- o layout de Santo Berço — Campo de Batalha
const R = SANTO_BERCO_CAMPO.bounds.rects[0];
const abs = SANTO_BERCO_CAMPO.surfaces.map((s) => {
  const b = campoHeight(s.cx, s.cz);
  return { ...s, top: b + s.top, low: s.low !== undefined ? b + s.low : undefined, bottom: s.bottom !== undefined ? b + s.bottom : undefined, base: b };
});
const terrain = createTerrain({ height: { at: campoHeight }, surfaces: abs });
const arena = { bounds: { rects: [R] }, colliders: [], boxes: [], terrain };

test('campo: tudo dentro do retângulo; nascimentos livres; chão nunca abaixo de 0', () => {
  for (const s of abs) assert.ok(s.cx > R.minX && s.cx < R.maxX && s.cz > R.minZ && s.cz < R.maxZ, s.name);
  for (const sp of SANTO_BERCO_CAMPO.spawns) assert.ok(isSpotFree(arena, sp.x, sp.z, 0.5), `nascimento ${sp.x},${sp.z}`);
  for (let x = R.minX; x <= R.maxX; x += 2.5) for (let z = R.minZ; z <= R.maxZ; z += 2.5) assert.ok(campoHeight(x, z) >= 0);
});

test('campo: todo telhado, rochedo e plataforma alcançável a partir do chão (pulo duplo + escalada)', () => {
  const g = COMBAT.gravity;
  const apex = (COMBAT.jumpVelocity ** 2 + COMBAT.doubleJumpVelocity ** 2) / (2 * g); // pulo duplo no alto do primeiro
  const climb = apex + SANTO_BERCO_CAMPO.movement.mantleReach;
  const GAP = 4.5; // vão horizontal que se vence correndo e pulando
  const plats = terrain.surfaces.filter((s) => s.standable && !/_corpo$/.test(s.name));
  // pontos da borda de cada plataforma
  const edge = (s) => {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = -1 + (2 * i) / 6;
      for (const [u, v] of [[t * s.hw, -s.hd], [t * s.hw, s.hd], [-s.hw, t * s.hd], [s.hw, t * s.hd]]) pts.push([s.cx + u * s.cos + v * s.sin, s.cz - u * s.sin + v * s.cos]);
    }
    return pts;
  };
  const E = new Map(plats.map((s) => [s, edge(s)]));
  const gap = (a, b) => { let d = Infinity; for (const p of E.get(a)) for (const q of E.get(b)) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); return d; };
  const height = (s) => Math.max(s.top, s.low ?? -Infinity);
  const lowEdge = (s) => (s.kind === 'gable' ? s.low : s.top); // telhado: agarra pelo beiral
  const reached = new Set(plats.filter((s) => lowEdge(s) - s.base <= climb)); // do chão em volta
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of plats) {
      if (reached.has(s)) continue;
      for (const r of reached) if (lowEdge(s) - height(r) <= climb && gap(r, s) <= GAP) { reached.add(s); grew = true; break; }
    }
  }
  const missing = plats.filter((s) => !reached.has(s)).map((s) => s.name);
  assert.deepEqual(missing.filter((n) => n !== 'torre_corpo'), []);
  // o segundo andar não se alcança do chão sem apoio (rota pelos vizinhos)
  assert.ok(5.6 > climb, `escalada máxima ${climb.toFixed(2)} m`);
  assert.ok(TERRAIN.minFoot <= 0.9);
});

test('campo: construções não se atropelam nem invadem a estrada em anel', () => {
  // SAT simples entre retângulos girados
  const corners = (s) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
    const u = a * s.hw, v = b * s.hd;
    return [s.cx + u * Math.cos(s.rot) + v * Math.sin(s.rot), s.cz - u * Math.sin(s.rot) + v * Math.cos(s.rot)];
  });
  const overlap = (A, B) => {
    const ca = corners(A), cb = corners(B);
    for (const P of [ca, cb]) for (let i = 0; i < 4; i++) {
      const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % 4];
      const nx = -(z2 - z1), nz = x2 - x1;
      const pa = ca.map(([x, z]) => x * nx + z * nz), pb = cb.map(([x, z]) => x * nx + z * nz);
      if (Math.max(...pa) <= Math.min(...pb) + 1e-6 || Math.max(...pb) <= Math.min(...pa) + 1e-6) return false;
    }
    return true;
  };
  const big = SANTO_BERCO_CAMPO.surfaces.filter((s) => /_corpo$|^rocha_|^caverna/.test(s.name));
  const bad = [];
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) if (overlap(big[i], big[j]) && !(/^rocha/.test(big[i].name) && /^rocha/.test(big[j].name))) bad.push(`${big[i].name} × ${big[j].name}`);
  assert.deepEqual(bad, []);
  const ring = SANTO_BERCO_CAMPO.roads.ring.outer;
  for (const s of big) for (const [x, z] of corners(s)) assert.ok(Math.hypot(x, z) > ring - 0.01, `${s.name} invade o anel`);
});
